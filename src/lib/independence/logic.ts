// File: src/lib/independence/logic.ts
// Purpose: The rules of Project Independence, as pure functions with no
// database and no clock of their own: which calendar day it is in the
// owner's timezone, which quests a day asks for, what a day earned, the
// level, and the streak. The server and the browser both use these, so the
// two can never disagree; the tests are in logic.test.ts.
//
// XP is never stored as a running total. Each completed quest keeps the XP
// it was worth when it was done, and every total is added up from those
// records, so a retry, a second device or an undo cannot double-count, and
// changing a quest's XP later leaves history as it was.

export type QuestDef = {
  id: string;
  title: string;
  criterion: string;
  xp: number;
  days: number[] | null; // weekdays it is asked for (0 = Sunday); null = every day
  order: number;
  createdOn: string; // local date it starts from
  archivedOn: string | null; // local date it stops being asked for
};

export type Entry = {
  status: 'done' | 'skipped';
  title: string; // as it was that day
  xp: number; // what it earned (0 when skipped)
  at: number; // when it was recorded, ms
  note?: string;
  minutes?: number;
  reason?: string; // why it was skipped
};

export type Day = {
  date: string; // YYYY-MM-DD in the owner's timezone
  rest: boolean; // a planned rest day
  entries: Record<string, Entry>; // by quest id
  body?: Body; // that day's weigh-in and one set of each lift
  outreach?: Reach[]; // that day's outward actions: who and what
  focus?: Session[]; // that day's focused work on the flagship business
  plan?: string; // the next day's single most important action
};

// A stretch of focused work on the flagship business. The Flagship focus
// quest is done once a day's sessions add up to FOCUS_MINUTES
export type Session = { id: string; minutes: number; text?: string; at: number };
export const FOCUS_ID = 'flagship';
export const FOCUS_MINUTES = 90;
export const focusMinutes = (d: Day | undefined) => (d?.focus ?? []).reduce((n, x) => n + x.minutes, 0);
// All focused minutes so far. A day completed before sessions were logged
// counts the minutes noted on its entry, if any
export const focusTotal = (days: Day[]) =>
  days.reduce((n, d) => n + (d.focus ? focusMinutes(d) : d.entries[FOCUS_ID]?.status === 'done' ? d.entries[FOCUS_ID].minutes ?? 0 : 0), 0);

// The Plan tomorrow quest: writing the plan completes it, and the latest
// plan written before a date is that date's priority
export const PLAN_ID = 'plan';
export function priority(days: Day[], date: string): { text: string; from: string } | null {
  let best: Day | null = null;
  for (const d of days) if (d.plan && d.date < date && (!best || d.date > best.date)) best = d;
  return best ? { text: best.plan!, from: best.date } : null;
}

// One outward action: an email to a prospect, an application, a follow-up.
// The attempt, which is in the owner's control; a lead (in OUTCOMES) is the
// response, which is not. The id is made by the browser, so a retry adds nothing
export type Reach = { id: string; text: string; at: number };

// The quest that is the outreach. Like Train it has no tick-box: logging
// who and what is what completes it
export const REACH_ID = 'opportunity';
export const outreachCount = (days: Day[]) => days.reduce((n, d) => n + (d.outreach?.length ?? 0), 0);

// The daily workout: one set to failure of each lift, every day, plus body
// weight, and a dead hang held as long as it lasts. Pounds, reps and
// seconds; any of them can be left out
export type Body = { weight?: number; pullups?: number; pushups?: number; deadLb?: number; deadReps?: number; hang?: number };

// The quest that is the workout. It has no tick-box: logging at least one
// lift for the day is what completes it (a weigh-in alone does not)
export const TRAIN_ID = 'activity';
export const lifted = (b: Body | undefined) => !!b && ((b.pullups ?? 0) > 0 || (b.pushups ?? 0) > 0 || (b.deadReps ?? 0) > 0 || (b.hang ?? 0) > 0);

// A set's strength as one number, so 225 x 8 and 245 x 5 can be compared
// (the Epley estimate of the one-rep max)
export const est1rm = (lb: number, reps: number) => lb * (1 + reps / 30);

// The best of each lift so far, and where the weight started and stands
export function bodyRecords(days: Day[]) {
  type Rec = { value: number; date: string };
  let pullups: Rec | null = null, pushups: Rec | null = null, hang: Rec | null = null;
  let dead: { lb: number; reps: number; est: number; date: string } | null = null;
  let first: Rec | null = null, latest: Rec | null = null;
  for (const d of [...days].sort((a, b) => a.date.localeCompare(b.date))) {
    const b = d.body;
    if (!b) continue;
    if (b.pullups !== undefined && (!pullups || b.pullups > pullups.value)) pullups = { value: b.pullups, date: d.date };
    if (b.pushups !== undefined && (!pushups || b.pushups > pushups.value)) pushups = { value: b.pushups, date: d.date };
    if (b.hang !== undefined && (!hang || b.hang > hang.value)) hang = { value: b.hang, date: d.date };
    if (b.deadLb !== undefined && b.deadReps !== undefined) {
      const est = est1rm(b.deadLb, b.deadReps);
      if (!dead || est > dead.est) dead = { lb: b.deadLb, reps: b.deadReps, est, date: d.date };
    }
    if (b.weight !== undefined) { first ??= { value: b.weight, date: d.date }; latest = { value: b.weight, date: d.date }; }
  }
  return { pullups, pushups, hang, dead, first, latest };
}

export type Settings = {
  timezone: string;
  flagship: string; // the business the flagship quest is about
  second?: string; // the second priority
  startedOn: string; // the local date the dashboard was first opened
  income?: Income; // entered by the owner in the dashboard; never in code
};

// Annual personal income, in whole cents. `estimate` is the owner's own
// stated figure for what they earn now from everything, as of `asOf`; it is
// never worked out from business revenue
export type Income = { base: number; target: number; estimate: number; asOf: string };

// Where the estimate stands between nothing and the target
export function incomeProgress(i: Income) {
  const share = i.target > 0 ? Math.min(1, Math.max(0, i.estimate / i.target)) : 0;
  return { share, gap: Math.max(0, i.target - i.estimate), base: i.target > 0 ? Math.min(1, Math.max(0, i.base / i.target)) : 0 };
}

// A real result, logged by hand: an opportunity created, a customer won.
// These are the scoreboard; quests are only the practice. Each record keeps
// the XP it earned, like a quest entry does
export const OUTCOMES = {
  opportunity: { label: 'Leads', one: 'New lead', xp: 25, stat: 'reach' }, // someone came back with real interest
  interview: { label: 'Interviews secured', one: 'Interview secured', xp: 75, stat: 'reach' },
  customer: { label: 'Paying customers', one: 'New paying customer', xp: 150, stat: 'revenue' },
  engagement: { label: 'Paid engagements', one: 'Paid engagement', xp: 100, stat: 'revenue' },
  release: { label: 'Releases shipped', one: 'Release shipped', xp: 50, stat: 'craft' },
} as const;
export type OutcomeType = keyof typeof OUTCOMES;
export const OUTCOME_TYPES = Object.keys(OUTCOMES) as OutcomeType[];

export type Outcome = {
  id: string; // made by the browser, so a retry writes the same record
  type: OutcomeType;
  date: string; // local date it happened
  qty: number;
  xp: number; // what it earned: the type's XP then, times qty
  at: number;
  project?: string;
  note?: string;
};

export const outcomeXp = (outcomes: Outcome[]) => outcomes.reduce((sum, o) => sum + o.xp, 0);

// The Monday of a date's week (weeks run Monday to Sunday)
export const weekStart = (date: string) => addDays(date, -((weekday(date) + 6) % 7));

// How many of each result: all time, this week (from the Monday), this month
export function tally(outcomes: Outcome[], today: string) {
  const zero = () => Object.fromEntries(OUTCOME_TYPES.map((t) => [t, 0])) as Record<OutcomeType, number>;
  const all = zero(), week = zero(), month = zero();
  const monday = weekStart(today);
  for (const o of outcomes) {
    all[o.type] += o.qty;
    if (o.date >= monday && o.date <= today) week[o.type] += o.qty;
    if (o.date.slice(0, 7) === today.slice(0, 7)) month[o.type] += o.qty;
  }
  return { all, week, month };
}

// The rank letter, from the level
const RANKS: [number, string][] = [[25, 'S'], [15, 'A'], [10, 'B'], [6, 'C'], [3, 'D'], [1, 'E']];
export const rank = (lvl: number) => RANKS.find(([from]) => lvl >= from)![1];

// The six stats. Every one is a plain count of something recorded:
//   revenue: paying customers and paid engagements
//   reach: leads and interviews secured
//   craft: flagship focus sessions done, plus releases shipped
//   health: days trained (the Train quest done)
//   discipline: days on which every quest asked for was done
//   freedom: how far income has moved from salary to the target, out of 100
//            (null until income is entered)
export function stats(quests: QuestDef[], days: Day[], outcomes: Outcome[], income: Income | undefined, today: string) {
  const t = tally(outcomes, today).all;
  const doneOf = (id: string) => days.filter((d) => d.entries[id]?.status === 'done').length;
  const span = income ? income.target - income.base : 0;
  return {
    revenue: t.customer + t.engagement,
    reach: t.opportunity + t.interview,
    craft: doneOf(FOCUS_ID) + t.release,
    health: doneOf(TRAIN_ID),
    discipline: days.filter((d) => dayState(quests, d, d.date) === 'full').length,
    freedom: income ? (span > 0 ? Math.round(Math.min(1, Math.max(0, (income.estimate - income.base) / span)) * 100) : 100) : null,
  };
}

// The month's gate: one result that has to exist by the end of the month.
// Months without one here show no gate
export const GATES: Record<string, { title: string; type: OutcomeType; target: number }> = {
  '2026-12': { title: 'First paying customer', type: 'customer', target: 1 },
};
export function daysLeftInMonth(date: string) {
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate() - d;
}

export const LEVEL_XP = 500;

const pad = (n: number) => String(n).padStart(2, '0');

// The calendar date at this instant in a timezone. Days turn over at local
// midnight, daylight saving included, not every 24 hours
export function localDate(at: Date, timezone: string): string {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: timezone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(at);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function isDate(s: unknown): s is string {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

// Calendar arithmetic on dates alone (in UTC, so no timezone can shift it)
export function addDays(date: string, n: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
}

export const weekday = (date: string) => new Date(`${date}T00:00:00Z`).getUTCDay();

// The quests a date asks for: those that existed then and fall on its weekday
export function scheduled(quests: QuestDef[], date: string): QuestDef[] {
  return quests
    .filter((q) => q.createdOn <= date && (!q.archivedOn || q.archivedOn > date) && (!q.days || q.days.includes(weekday(date))))
    .sort((a, b) => a.order - b.order);
}

export const dayXp = (day: Day | undefined) =>
  day ? Object.values(day.entries).reduce((sum, e) => sum + (e.status === 'done' ? e.xp : 0), 0) : 0;

export const totalXp = (days: Day[]) => days.reduce((sum, d) => sum + dayXp(d), 0);

export function level(xp: number) {
  return { level: 1 + Math.floor(xp / LEVEL_XP), into: xp % LEVEL_XP, per: LEVEL_XP };
}

// How a day stands against its quests.
//   full: every quest asked for was done (skipped ones are excused), at least one
//   rest: a planned rest day, or every quest excused: keeps a streak, doesn't add to it
//   open: something asked for is neither done nor excused
export type DayState = 'full' | 'rest' | 'open';
export function dayState(quests: QuestDef[], day: Day | undefined, date: string): DayState {
  const asked = scheduled(quests, date);
  if (day?.rest || asked.length === 0) return 'rest';
  const status = (q: QuestDef) => day?.entries[q.id]?.status;
  if (asked.some((q) => !status(q))) return 'open';
  return asked.some((q) => status(q) === 'done') ? 'full' : 'rest';
}

// The current streak (full days in a row up to today, where today still
// open doesn't break it) and the best there has been
export function streaks(quests: QuestDef[], days: Day[], startedOn: string, today: string) {
  const byDate = new Map(days.map((d) => [d.date, d]));
  let first = startedOn;
  for (const d of days) if (d.date < first) first = d.date;
  let run = 0, best = 0, current = 0;
  for (let date = first; date <= today; date = addDays(date, 1)) {
    const state = dayState(quests, byDate.get(date), date);
    if (state === 'full') run++;
    else if (state === 'open' && date !== today) run = 0;
    best = Math.max(best, run);
    if (date === today) current = run;
  }
  return { current, best };
}
