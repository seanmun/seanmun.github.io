// File: src/app/api/dashboard/jobs/ai/route.ts
// Purpose: The job search's requests to Claude: review a posting, write a
// cover letter, search the web for positions. Same gate as the records
// route. The answer is a stream of JSON lines (see AiEvent) so the screen
// can show what is happening while it waits; whatever Claude produces is
// saved here, on the server, before the last line is sent.

import { NextResponse } from 'next/server';
import { hasDashboardSession } from '@/lib/dashboard-auth';
import { explain, letter, review, search } from '@/lib/jobs/claude';
import { addPosition, blankPosition, readPosition, readProfile, readState, Refused, saveFit, saveFound, saveLetter, spend } from '@/lib/jobs/store';
import { isId, onlyLink, POSTING_MAX, type AiEvent } from '@/lib/jobs/types';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
// A web search across several queries can take a few minutes
export const maxDuration = 300;

const PRIVATE = { 'Cache-Control': 'private, no-store' };
const deny = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE });

async function run(body: Record<string, unknown>, emit: (e: AiEvent) => void) {
  const profile = await readProfile();
  if (!profile.resume) throw new Refused('Add your resume first, under Your context: Claude has nothing to go on without it');

  if (body.op === 'review') {
    // a new posting (pasted text, or just its link), or a tracked one read again
    let position;
    if (typeof body.text === 'string') {
      if (!isId(body.id)) throw new Refused('Unknown position');
      const text = body.text.trim();
      if (!text) throw new Refused('Paste the posting, or a link to it');
      if (text.length > POSTING_MAX) throw new Refused('That is too long for one posting');
      const link = onlyLink(text);
      position = await addPosition(blankPosition(body.id, link ? '' : text, link ?? ''));
    } else position = await readPosition(body.id);
    if (!position.posting && !position.url) throw new Refused('There is no posting or link to read for this one');
    await spend();
    const { fit, details } = await review(profile, position, emit);
    emit({ t: 'done', position: await saveFit(position.id, fit, details) });
  } else if (body.op === 'letter') {
    const position = await readPosition(body.id);
    const steer = typeof body.steer === 'string' ? body.steer.trim().slice(0, 1000) : '';
    await spend();
    const text = await letter(profile, position, steer, emit);
    emit({ t: 'done', position: await saveLetter(position.id, text) });
  } else if (body.op === 'search') {
    const focus = typeof body.focus === 'string' ? body.focus.trim().slice(0, 500) : '';
    const { positions } = await readState();
    await spend();
    const found = await search(profile, focus, positions, new Date().toISOString().slice(0, 10), emit);
    await saveFound(found);
    emit({ t: 'done', found });
  } else throw new Refused('Unknown request');
}

export async function POST(request: Request) {
  if (!(await hasDashboardSession())) return deny();
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== request.headers.get('host')) return deny();
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: 'Bad request' }, { status: 400, headers: PRIVATE });

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let open = true;
      const emit = (e: AiEvent) => { if (open) try { controller.enqueue(encoder.encode(`${JSON.stringify(e)}\n`)); } catch { open = false; } };
      try {
        await run(body, emit);
      } catch (err) {
        if (!(err instanceof Refused)) console.error('Jobs: Claude request failed:', err);
        emit({ t: 'error', message: explain(err) });
      }
      open = false;
      try { controller.close(); } catch { /* the browser already left */ }
    },
  });
  return new Response(stream, { headers: { ...PRIVATE, 'Content-Type': 'application/x-ndjson; charset=utf-8', 'X-Accel-Buffering': 'no' } });
}
