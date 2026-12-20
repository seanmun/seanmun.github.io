// File: src/lib/jobs/store.ts
// Purpose: The job search's records in Firestore, read and written only
// here, on the server, with the Admin SDK. Callers must have checked the
// dashboard session first: the API routes do.
//
// Layout, under one owner document:
//   jobsearch/owner              the profile (resume, targets, voice) and the last web search
//   jobsearch/owner/positions/*  one document per tracked position
//   jobsearch/owner/usage/DATE   how many Claude requests were made that day
// Anything other than the production deployment (local dev, previews)
// uses jobsearch_dev instead, so testing never lands in the real record.
import 'server-only';
import { db } from '@/lib/firebase-admin';
import { EMPTY_PROFILE, isId, isLink, LETTER_MAX, NOTES_MAX, POSTING_MAX, PROFILE_MAX, STATUSES, type Fit, type Found, type Position, type Profile, type Status } from './types';

const ROOT = process.env.VERCEL_ENV === 'production' ? 'jobsearch' : 'jobsearch_dev';
const owner = () => db.collection(ROOT).doc('owner');
const positions = () => owner().collection('positions');

export class Refused extends Error {}

export type State = { profile: Profile; positions: Position[]; found: Found[]; foundAt: number | null; ai: boolean };

export async function readProfile(): Promise<Profile> {
  const data = (await owner().get()).data();
  return { ...EMPTY_PROFILE, ...(data?.profile as Partial<Profile> | undefined) };
}

export async function readState(): Promise<State> {
  const [snap, list] = await Promise.all([owner().get(), positions().get()]);
  const data = snap.data();
  return {
    profile: { ...EMPTY_PROFILE, ...(data?.profile as Partial<Profile> | undefined) },
    positions: list.docs.map((d) => d.data() as Position),
    found: (data?.found as Found[] | undefined) ?? [],
    foundAt: (data?.foundAt as number | undefined) ?? null,
    // whether Claude can be reached at all, so the screen can say so up front
    ai: !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN),
  };
}

const text = (v: unknown, name: string, max: number) => {
  if (typeof v !== 'string') throw new Refused(`${name} must be text`);
  if (v.length > max) throw new Refused(`${name} is too long (${max.toLocaleString('en-US')} characters at most)`);
  return v.trim();
};

export async function saveProfile(raw: unknown): Promise<Profile> {
  const a = (raw ?? {}) as Record<string, unknown>;
  const profile: Profile = {
    resume: text(a.resume, 'The resume', PROFILE_MAX.resume),
    projects: text(a.projects ?? '', 'Other projects', PROFILE_MAX.projects),
    targets: text(a.targets, 'What you are looking for', PROFILE_MAX.targets),
    voice: text(a.voice, 'The letter voice', PROFILE_MAX.voice),
  };
  await owner().set({ profile }, { merge: true });
  return profile;
}

export async function readPosition(id: unknown): Promise<Position> {
  if (!isId(id)) throw new Refused('Unknown position');
  const snap = await positions().doc(id).get();
  if (!snap.exists) throw new Refused('That position is no longer tracked');
  return snap.data() as Position;
}

// A new position, from a pasted posting or a search result. The id is made
// by the browser, so sending the same one twice changes nothing
export async function addPosition(p: Position): Promise<Position> {
  if (!isId(p.id)) throw new Refused('Unknown position');
  const ref = positions().doc(p.id);
  return db.runTransaction(async (tx) => {
    const had = await tx.get(ref);
    if (had.exists) return had.data() as Position;
    tx.set(ref, p);
    return p;
  });
}

export async function saveFit(id: string, fit: Fit, details: Partial<Pick<Position, 'company' | 'title' | 'location' | 'pay' | 'posting'>>): Promise<Position> {
  const ref = positions().doc(id);
  // only what the reading actually found: a blank never wipes what is there
  const known = Object.fromEntries(Object.entries(details).filter(([, v]) => typeof v === 'string' && v.trim()));
  await ref.set({ fit, ...known }, { merge: true });
  return (await ref.get()).data() as Position;
}

export async function saveLetter(id: string, letter: string, now = Date.now()): Promise<Position> {
  const ref = positions().doc(id);
  await ref.set({ letter: letter.slice(0, LETTER_MAX), letterAt: now }, { merge: true });
  return (await ref.get()).data() as Position;
}

// The owner's own changes to a position: where it stands, notes, the
// letter as edited by hand, or taking it off the list
export async function changePosition(raw: unknown): Promise<{ position?: Position; removed?: string }> {
  const a = (raw ?? {}) as Record<string, unknown>;
  const current = await readPosition(a.id);
  const ref = positions().doc(current.id);
  if (a.type === 'remove') { await ref.delete(); return { removed: current.id }; }
  const patch: Partial<Position> = {};
  if (a.type === 'status') {
    if (!STATUSES.includes(a.status as Status)) throw new Refused('Unknown status');
    patch.status = a.status as Status;
  } else if (a.type === 'notes') patch.notes = text(a.notes, 'The notes', NOTES_MAX);
  else if (a.type === 'letter') { patch.letter = text(a.letter, 'The letter', LETTER_MAX); patch.letterAt = Date.now(); }
  else if (a.type === 'link') {
    if (a.url !== '' && !isLink(a.url)) throw new Refused('That is not a link');
    patch.url = a.url as string;
  } else throw new Refused('Unknown change');
  await ref.set(patch, { merge: true });
  return { position: { ...current, ...patch } };
}

// A listing from the last search, tracked. Only what that search really
// returned can be tracked this way, matched by its link
export async function trackFound(raw: unknown): Promise<Position> {
  const a = (raw ?? {}) as Record<string, unknown>;
  if (!isId(a.id)) throw new Refused('Unknown position');
  const found = ((await owner().get()).data()?.found as Found[] | undefined) ?? [];
  const f = found.find((x) => x.url === a.url);
  if (!f) throw new Refused('That listing is not in the last search');
  return addPosition({
    id: a.id, company: f.company, title: f.title, location: f.location, pay: f.pay, url: f.url,
    posting: '', status: 'new', notes: f.why, source: 'search', addedOn: Date.now(),
  });
}

export async function saveFound(found: Found[], now = Date.now()) {
  await owner().set({ found, foundAt: now }, { merge: true });
}

export const blankPosition = (id: string, posting: string, url: string): Position => ({
  id, company: '', title: '', location: '', pay: '', url, posting: posting.slice(0, POSTING_MAX), status: 'new', notes: '', source: 'pasted', addedOn: Date.now(),
});

// A ceiling on Claude requests per day, counted before each one is made:
// a stuck button or a loop cannot run up a bill
const DAILY_MAX = 80;
export async function spend(now = new Date()) {
  const ref = owner().collection('usage').doc(now.toISOString().slice(0, 10));
  await db.runTransaction(async (tx) => {
    const used = ((await tx.get(ref)).data()?.count as number | undefined) ?? 0;
    if (used >= DAILY_MAX) throw new Refused(`That is ${DAILY_MAX} Claude requests today, the daily ceiling. It resets at midnight UTC`);
    tx.set(ref, { count: used + 1 });
  });
}
