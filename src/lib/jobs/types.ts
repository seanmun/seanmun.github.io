// File: src/lib/jobs/types.ts
// Purpose: The shapes and small rules of the job search, shared by the
// server and the screen. Nothing here touches the database or Claude.

// What Claude is told about the owner. Typed in on the screen and kept only
// in the private record: none of it is in the site's code
export type Profile = {
  resume: string; // the full resume, as text
  projects: string; // work the resume leaves out: independent products, side projects
  targets: string; // roles, places, pay floor, what to avoid
  voice: string; // how the letters should sound
};
export const EMPTY_PROFILE: Profile = { resume: '', projects: '', targets: '', voice: '' };
export const PROFILE_MAX = { resume: 40_000, projects: 20_000, targets: 4_000, voice: 2_000 } as const;

// Where a position stands. Closed covers rejected, withdrawn and expired
export const STATUSES = ['new', 'applied', 'interview', 'offer', 'closed'] as const;
export type Status = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<Status, string> = { new: 'To review', applied: 'Applied', interview: 'Interviewing', offer: 'Offer', closed: 'Closed' };

// Claude's reading of one posting against the resume
export type Fit = {
  score: number; // 0 to 100
  verdict: string; // one or two sentences: apply or not, and why
  strengths: string[]; // where the resume answers the posting
  gaps: string[]; // what the posting asks for that the resume does not show
  flags: string[]; // anything to be wary of in the posting itself
  angle: string; // the strongest way to pitch for it
  at: number;
};

export type Position = {
  id: string;
  company: string;
  title: string;
  location: string;
  pay: string; // as the posting states it, or ''
  url: string;
  posting: string; // the posting's text, or the summary a search found
  status: Status;
  notes: string;
  source: 'pasted' | 'search';
  addedOn: number;
  fit?: Fit;
  letter?: string;
  letterAt?: number;
};
export const POSTING_MAX = 40_000;
export const LETTER_MAX = 12_000;
export const NOTES_MAX = 4_000;

// One listing found by a web search, before it is tracked
export type Found = { company: string; title: string; url: string; location: string; pay: string; why: string; score: number };

export const isId = (v: unknown): v is string => typeof v === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(v);
// A link someone can be sent to: http or https only
export const isLink = (v: unknown): v is string => {
  if (typeof v !== 'string' || v.length > 2000) return false;
  try { return ['http:', 'https:'].includes(new URL(v).protocol); } catch { return false; }
};
// Pasted text that is nothing but a link is a request to go and read it
export const onlyLink = (text: string) => { const t = text.trim(); return !/\s/.test(t) && isLink(t) ? t : null; };

const ORDER: Record<Status, number> = { offer: 0, interview: 1, applied: 2, new: 3, closed: 4 };
// Furthest along first; within a stage the best match, then the newest
export const byStage = (a: Position, b: Position) =>
  ORDER[a.status] - ORDER[b.status] || (b.fit?.score ?? -1) - (a.fit?.score ?? -1) || b.addedOn - a.addedOn;

export const counts = (list: Position[]) => ({
  open: list.filter((p) => p.status !== 'closed').length,
  applied: list.filter((p) => p.status !== 'new' && p.status !== 'closed').length,
  interviewing: list.filter((p) => p.status === 'interview' || p.status === 'offer').length,
});

// The events the AI route sends, one JSON object per line
export type AiEvent =
  | { t: 'status'; text: string }
  | { t: 'text'; delta: string }
  | { t: 'done'; position?: Position; found?: Found[] }
  | { t: 'error'; message: string };
