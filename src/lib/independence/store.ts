// File: src/lib/independence/store.ts
// Purpose: Project Independence's records in Firestore, read and written
// only here, on the server, with the Admin SDK (the database denies every
// browser; see firestore.rules). Callers must have checked the dashboard
// session first: the API route does.
//
// Layout, under one owner document:
//   independence/owner            settings
//   independence/owner/quests/*   quest definitions (archived, never deleted)
//   independence/owner/days/DATE  one document per local calendar day
//   independence/owner/outcomes/* real results logged by hand, one each
// Anything other than the production deployment (local dev, previews)
// uses independence_dev instead, so testing never lands in the real record.
//
// One document per day, changed inside a transaction, is what makes a
// completion safe to repeat: a retry or a second device sets the same
// entry again rather than adding another.
import 'server-only';
import { db } from '@/lib/firebase-admin';
import { FOCUS_ID, FOCUS_MINUTES, focusMinutes, isDate, lifted, localDate, OUTCOMES, PLAN_ID, REACH_ID, scheduled, TRAIN_ID, type Body, type Day, type Entry, type Income, type Outcome, type OutcomeType, type QuestDef, type Settings } from './logic';

const ROOT = process.env.VERCEL_ENV === 'production' ? 'independence' : 'independence_dev';
const owner = () => db.collection(ROOT).doc('owner');

const DEFAULT_TIMEZONE = 'America/New_York';
// The four daily quests the campaign starts with; all editable later
const SEED: Omit<QuestDef, 'createdOn' | 'archivedOn' | 'days'>[] = [
  { id: FOCUS_ID, order: 0, xp: 30, title: 'Flagship focus', criterion: '90 minutes of focused work on the flagship business. Logging the minutes completes it' },
  { id: REACH_ID, order: 1, xp: 30, title: 'Reach out', criterion: 'One real outward action: email a prospect, apply, follow up, talk to a customer. Logging who and what completes it' },
  { id: TRAIN_ID, order: 2, xp: 20, title: 'Train', criterion: 'One set to failure: pull-ups, push-ups, deadlift. Logging it completes this' },
  { id: PLAN_ID, order: 3, xp: 20, title: 'Plan tomorrow', criterion: "Tomorrow's single most important action. Writing it completes this" },
];

export type State = { settings: Settings; quests: QuestDef[]; days: Day[]; outcomes: Outcome[]; today: string };

export class Refused extends Error {}

// Everything the dashboard shows. The first call ever creates the settings
// and the starting quests (once: the transaction checks before it writes)
export async function readState(now = new Date()): Promise<State> {
  let snap = await owner().get();
  if (!snap.exists) {
    await db.runTransaction(async (tx) => {
      if ((await tx.get(owner())).exists) return;
      const startedOn = localDate(now, DEFAULT_TIMEZONE);
      tx.set(owner(), { timezone: DEFAULT_TIMEZONE, flagship: 'Kinetic.email', second: 'Money Never Sleeps', startedOn });
      for (const q of SEED) tx.set(owner().collection('quests').doc(q.id), { ...q, days: null, createdOn: startedOn, archivedOn: null });
    });
    snap = await owner().get();
  }
  const settings = snap.data() as Settings;
  const [quests, days, outcomes] = await Promise.all([owner().collection('quests').get(), owner().collection('days').get(), owner().collection('outcomes').get()]);
  return {
    settings,
    quests: quests.docs.map((d) => d.data() as QuestDef),
    days: days.docs.map((d) => d.data() as Day).sort((a, b) => a.date.localeCompare(b.date)),
    outcomes: outcomes.docs.map((d) => d.data() as Outcome).sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at),
    today: localDate(now, settings.timezone),
  };
}

export type Action =
  | { type: 'complete'; date: string; questId: string; note?: string; minutes?: number }
  | { type: 'skip'; date: string; questId: string; reason: string }
  | { type: 'undo'; date: string; questId: string }
  | { type: 'rest'; date: string; on: boolean }
  | { type: 'focus'; date: string; id: string; minutes: number; text?: string }
  | { type: 'focus-remove'; date: string; id: string }
  | { type: 'plan'; date: string; text: string }
  | { type: 'outreach'; date: string; id: string; text: string }
  | { type: 'outreach-remove'; date: string; id: string }
  | { type: 'body'; date: string; weight?: number; pullups?: number; pushups?: number; deadLb?: number; deadReps?: number; hang?: number };

// One number of a day's workout: left out when empty, refused when it isn't a sane figure
function measure(v: unknown, name: string, max: number, whole: boolean): number | undefined {
  if (v === undefined || v === null || v === '') return undefined;
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > max || (whole && !Number.isInteger(v))) throw new Refused(`${name} is not a valid number`);
  return whole ? v : Math.round(v * 10) / 10;
}

// The owner's income figures: whole cents, and dated the day they were entered
const MAX_CENTS = 100_000_000_00; // $100M: anything above is a typing mistake
export async function saveIncome(raw: unknown, now = new Date()): Promise<Settings> {
  const a = (raw ?? {}) as Record<string, unknown>;
  const cents = (v: unknown, name: string) => {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > MAX_CENTS) throw new Refused(`${name} must be a dollar amount`);
    return v;
  };
  const base = cents(a.base, 'Current salary'), target = cents(a.target, 'Target income'), estimate = cents(a.estimate, 'Income estimate');
  if (target === 0) throw new Refused('Target income cannot be zero');
  return db.runTransaction(async (tx) => {
    const settings = (await tx.get(owner())).data() as Settings | undefined;
    if (!settings) throw new Refused('The dashboard has not been set up yet');
    const income: Income = { base, target, estimate, asOf: localDate(now, settings.timezone) };
    tx.set(owner(), { income }, { merge: true });
    return { ...settings, income };
  });
}

const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

// Apply one change to one day and return that day as it now stands. What a
// quest is called and worth comes from its definition here, never from the
// browser. Throws Refused for anything that isn't a valid request
export async function applyAction(raw: unknown, now = new Date()): Promise<Day> {
  const a = raw as Partial<Action> & Record<string, unknown>;
  if (!a || typeof a !== 'object' || !isDate(a.date)) throw new Refused('That date is not valid');
  if (!['complete', 'skip', 'undo', 'rest', 'body', 'outreach', 'outreach-remove', 'focus', 'focus-remove', 'plan'].includes(a.type as string)) throw new Refused('Unknown action');
  const date = a.date;

  return db.runTransaction(async (tx) => {
    const settings = (await tx.get(owner())).data() as Settings | undefined;
    if (!settings) throw new Refused('The dashboard has not been set up yet');
    if (date > localDate(now, settings.timezone)) throw new Refused('That day has not happened yet');
    const ref = owner().collection('days').doc(date);
    const day = ((await tx.get(ref)).data() as Day | undefined) ?? { date, rest: false, entries: {} };

    if (a.type === 'rest') {
      day.rest = a.on === true;
    } else if (a.type === 'focus' || a.type === 'focus-remove' || a.type === 'plan') {
      // These quests have no tick-box: what is logged decides. `met` after
      // the change completes the quest; no longer met, having been met by
      // what was logged, un-completes it (a day ticked before logging
      // existed had nothing logged, so it stands)
      const questId = a.type === 'plan' ? PLAN_ID : FOCUS_ID;
      const isMet = () => (questId === PLAN_ID ? !!day.plan : focusMinutes(day) >= FOCUS_MINUTES);
      const was = isMet();
      if (a.type === 'plan') {
        const plan = text(a.text, 300);
        if (plan) day.plan = plan; else delete day.plan;
      } else {
        const id = typeof a.id === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(a.id) ? a.id : null;
        if (!id) throw new Refused('That log has no valid id');
        const list = day.focus ?? [];
        if (a.type === 'focus') {
          const minutes = a.minutes;
          if (typeof minutes !== 'number' || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) throw new Refused('Minutes must be a whole number from 1 to 1440');
          if (!list.some((x) => x.id === id)) {
            if (list.length >= 30) throw new Refused('That is enough sessions for one day');
            if (focusMinutes(day) + minutes > 1440) throw new Refused('A day has only 1440 minutes');
            const what = text(a.text, 300);
            list.push({ id, minutes, at: now.getTime(), ...(what ? { text: what } : {}) });
          }
          day.focus = list;
        } else {
          const left = list.filter((x) => x.id !== id);
          if (left.length) day.focus = left; else delete day.focus;
        }
      }
      const entry = day.entries[questId];
      if (isMet() && !day.rest && entry?.status !== 'done') {
        const defs = (await tx.get(owner().collection('quests'))).docs.map((d) => d.data() as QuestDef);
        const quest = scheduled(defs, date).find((q) => q.id === questId);
        if (quest) day.entries[questId] = { status: 'done', title: quest.title, xp: quest.xp, at: now.getTime() };
      } else if (!isMet() && was && entry?.status === 'done') {
        delete day.entries[questId];
      }
    } else if (a.type === 'outreach' || a.type === 'outreach-remove') {
      const id = typeof a.id === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(a.id) ? a.id : null;
      if (!id) throw new Refused('That log has no valid id');
      const list = day.outreach ?? [];
      const reach = day.entries[REACH_ID];
      if (a.type === 'outreach') {
        const what = text(a.text, 300);
        if (!what) throw new Refused('Say who you reached out to and what about');
        if (!list.some((r) => r.id === id)) {
          if (list.length >= 50) throw new Refused('That is enough outreach for one day');
          list.push({ id, text: what, at: now.getTime() });
        }
        // the outreach is the Reach out quest: the first of the day completes it
        if (!day.rest && reach?.status !== 'done') {
          const defs = (await tx.get(owner().collection('quests'))).docs.map((d) => d.data() as QuestDef);
          const quest = scheduled(defs, date).find((q) => q.id === REACH_ID);
          if (quest) day.entries[REACH_ID] = { status: 'done', title: quest.title, xp: quest.xp, at: now.getTime() };
        }
        day.outreach = list;
      } else {
        const rest = list.filter((r) => r.id !== id);
        // taking back the last one un-completes the quest (a day ticked
        // before outreach was logged had none to take back, so it stands)
        if (list.length > 0 && rest.length === 0 && reach?.status === 'done') delete day.entries[REACH_ID];
        if (rest.length) day.outreach = rest; else delete day.outreach;
      }
    } else if (a.type === 'body') {
      const hadLifts = lifted(day.body);
      const body: Body = {};
      const put = (k: keyof Body, v: number | undefined) => { if (v !== undefined) body[k] = v; };
      put('weight', measure(a.weight, 'Weight', 1000, false));
      put('pullups', measure(a.pullups, 'Pull-ups', 500, true));
      put('pushups', measure(a.pushups, 'Push-ups', 1000, true));
      put('deadLb', measure(a.deadLb, 'Deadlift weight', 1500, false));
      put('deadReps', measure(a.deadReps, 'Deadlift reps', 200, true));
      put('hang', measure(a.hang, 'Dead hang', 3600, true));
      if ((body.deadLb === undefined) !== (body.deadReps === undefined)) throw new Refused('A deadlift needs both the weight and the reps');
      if (body.weight === 0 || body.deadLb === 0) throw new Refused('A weight cannot be zero');
      if (Object.keys(body).length) day.body = body; else delete day.body;
      // The set is the Train quest: a lift logged completes it, and taking
      // the lifts back out un-completes it (a day ticked before lifts were
      // tracked had none to take out, so it stands)
      const train = day.entries[TRAIN_ID];
      if (lifted(body) && !day.rest && train?.status !== 'done') {
        const defs = (await tx.get(owner().collection('quests'))).docs.map((d) => d.data() as QuestDef);
        const quest = scheduled(defs, date).find((q) => q.id === TRAIN_ID);
        if (quest) day.entries[TRAIN_ID] = { status: 'done', title: quest.title, xp: quest.xp, at: now.getTime() };
      } else if (!lifted(body) && hadLifts && train?.status === 'done') {
        delete day.entries[TRAIN_ID];
      }
    } else {
      const questId = text(a.questId, 64);
      const defs = (await tx.get(owner().collection('quests'))).docs.map((d) => d.data() as QuestDef);
      const quest = scheduled(defs, date).find((q) => q.id === questId);
      // An entry already recorded can always be undone, even if its quest has since changed
      if (!quest && !(a.type === 'undo' && day.entries[questId])) throw new Refused('That quest is not asked for on that day');
      if (questId === TRAIN_ID && a.type === 'complete' && !lifted(day.body)) throw new Refused('Log a set to complete Train');
      if (questId === FOCUS_ID && a.type === 'complete' && focusMinutes(day) < FOCUS_MINUTES) throw new Refused(`Log ${FOCUS_MINUTES} minutes to complete Flagship focus`);
      if (questId === PLAN_ID && a.type === 'complete' && !day.plan) throw new Refused("Write tomorrow's action to complete Plan tomorrow");
      if (questId === REACH_ID && a.type === 'complete' && !day.outreach?.length) throw new Refused('Log who you reached out to, to complete Reach out');
      if (a.type === 'undo') {
        delete day.entries[questId];
        // undoing Train takes its lifts with it (the weigh-in stays)
        if (questId === TRAIN_ID && day.body) {
          const { weight } = day.body;
          if (weight === undefined) delete day.body; else day.body = { weight };
        }
        if (questId === REACH_ID) delete day.outreach; // and undoing Reach out takes its outreach
        if (questId === FOCUS_ID) delete day.focus;
        if (questId === PLAN_ID) delete day.plan;
      } else if (a.type === 'skip') {
        const reason = text(a.reason, 200);
        if (!reason) throw new Refused('A skipped quest needs a reason');
        day.entries[questId] = { status: 'skipped', title: quest!.title, xp: 0, at: now.getTime(), reason };
      } else {
        // Done again (a retry, another device, or adding a note): the XP it
        // first earned and the time it was first done both stand
        const was = day.entries[questId]?.status === 'done' ? day.entries[questId] : undefined;
        const entry: Entry = { status: 'done', title: quest!.title, xp: was?.xp ?? quest!.xp, at: was?.at ?? now.getTime() };
        const note = a.note === undefined ? was?.note : text(a.note, 500);
        if (note) entry.note = note;
        const minutes = a.minutes === undefined ? was?.minutes : Number(a.minutes);
        if (minutes !== undefined && minutes !== 0) {
          if (!Number.isInteger(minutes) || minutes < 0 || minutes > 1440) throw new Refused('Minutes must be a whole number up to 1440');
          entry.minutes = minutes;
        }
        day.entries[questId] = entry;
      }
    }
    tx.set(ref, day);
    return day;
  });
}

// Record one result. The browser makes the id, so sending the same log
// twice (a retry, a double tap) finds the record already there and returns
// it unchanged: one result, one award. What it is worth comes from here
export async function logOutcome(raw: unknown, now = new Date()): Promise<Outcome> {
  const a = (raw ?? {}) as Record<string, unknown>;
  const id = typeof a.id === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(a.id) ? a.id : null;
  if (!id) throw new Refused('That log has no valid id');
  if (typeof a.kind !== 'string' || !Object.hasOwn(OUTCOMES, a.kind)) throw new Refused('Unknown kind of result');
  const type = a.kind as OutcomeType;
  if (!isDate(a.date)) throw new Refused('That date is not valid');
  const date = a.date;
  const qty = a.qty === undefined ? 1 : a.qty;
  if (typeof qty !== 'number' || !Number.isInteger(qty) || qty < 1 || qty > 50) throw new Refused('Quantity must be a whole number from 1 to 50');

  return db.runTransaction(async (tx) => {
    const settings = (await tx.get(owner())).data() as Settings | undefined;
    if (!settings) throw new Refused('The dashboard has not been set up yet');
    if (date > localDate(now, settings.timezone)) throw new Refused('That day has not happened yet');
    const ref = owner().collection('outcomes').doc(id);
    const was = (await tx.get(ref)).data() as Outcome | undefined;
    if (was) return was;
    const outcome: Outcome = { id, type, date, qty, xp: OUTCOMES[type].xp * qty, at: now.getTime() };
    const project = text(a.project, 80), note = text(a.note, 500);
    if (project) outcome.project = project;
    if (note) outcome.note = note;
    tx.set(ref, outcome);
    return outcome;
  });
}

// Take a result back (logged by mistake). Removing one that is already gone is fine
export async function removeOutcome(raw: unknown): Promise<string> {
  const id = (raw as Record<string, unknown> | null)?.id;
  if (typeof id !== 'string' || !/^[A-Za-z0-9-]{8,64}$/.test(id)) throw new Refused('That log has no valid id');
  await owner().collection('outcomes').doc(id).delete();
  return id;
}
