// File: src/app/api/dashboard/jobs/route.ts
// Purpose: The job search's records: read everything, save the profile,
// change or remove a position, track a listing from the last search. Every
// request needs the dashboard session, writes must come from this site's
// own pages, and nothing is cached. Requests to Claude are in ./ai.

import { NextResponse } from 'next/server';
import { hasDashboardSession } from '@/lib/dashboard-auth';
import { changePosition, readState, Refused, saveProfile, trackFound } from '@/lib/jobs/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PRIVATE = { 'Cache-Control': 'private, no-store' };
const deny = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE });

export async function GET() {
  if (!(await hasDashboardSession())) return deny();
  try {
    return NextResponse.json(await readState(), { headers: PRIVATE });
  } catch (err) {
    console.error('Jobs: read failed:', err);
    return NextResponse.json({ error: 'Could not load the job search' }, { status: 500, headers: PRIVATE });
  }
}

export async function POST(request: Request) {
  if (!(await hasDashboardSession())) return deny();
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== request.headers.get('host')) return deny();

  const body = await request.json().catch(() => null);
  try {
    if (body?.type === 'profile') return NextResponse.json({ profile: await saveProfile(body) }, { headers: PRIVATE });
    if (body?.type === 'track') return NextResponse.json({ position: await trackFound(body) }, { headers: PRIVATE });
    return NextResponse.json(await changePosition(body), { headers: PRIVATE });
  } catch (err) {
    if (err instanceof Refused) return NextResponse.json({ error: err.message }, { status: 400, headers: PRIVATE });
    console.error('Jobs: write failed:', err);
    return NextResponse.json({ error: 'Could not save that' }, { status: 500, headers: PRIVATE });
  }
}
