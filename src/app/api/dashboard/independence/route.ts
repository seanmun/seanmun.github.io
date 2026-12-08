// File: src/app/api/dashboard/independence/route.ts
// Purpose: Project Independence's only door to its data. Every request,
// read or write, needs the dashboard session (the signed httpOnly cookie
// from /api/dashboard/auth); without it nothing is read and nothing is
// said about what exists. Writes must also come from this site's own
// pages. Nothing here is cached.

import { NextResponse } from 'next/server';
import { hasDashboardSession } from '@/lib/dashboard-auth';
import { applyAction, logOutcome, readState, Refused, removeOutcome, saveIncome } from '@/lib/independence/store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PRIVATE = { 'Cache-Control': 'private, no-store' };
const deny = () => NextResponse.json({ error: 'Unauthorized' }, { status: 401, headers: PRIVATE });

export async function GET() {
  if (!(await hasDashboardSession())) return deny();
  try {
    return NextResponse.json(await readState(), { headers: PRIVATE });
  } catch (err) {
    console.error('Independence: read failed:', err);
    return NextResponse.json({ error: 'Could not load your progress' }, { status: 500, headers: PRIVATE });
  }
}

export async function POST(request: Request) {
  if (!(await hasDashboardSession())) return deny();
  // The cookie is SameSite=Lax, which already keeps it off cross-site
  // POSTs; this refuses them outright as well
  const origin = request.headers.get('origin');
  if (origin && new URL(origin).host !== request.headers.get('host')) return deny();

  const body = await request.json().catch(() => null);
  try {
    if (body?.type === 'income') return NextResponse.json({ settings: await saveIncome(body) }, { headers: PRIVATE });
    if (body?.type === 'outcome') return NextResponse.json({ outcome: await logOutcome(body) }, { headers: PRIVATE });
    if (body?.type === 'outcome-remove') return NextResponse.json({ removed: await removeOutcome(body) }, { headers: PRIVATE });
    return NextResponse.json({ day: await applyAction(body) }, { headers: PRIVATE });
  } catch (err) {
    if (err instanceof Refused) return NextResponse.json({ error: err.message }, { status: 400, headers: PRIVATE });
    console.error('Independence: write failed:', err);
    return NextResponse.json({ error: 'Could not save that' }, { status: 500, headers: PRIVATE });
  }
}
