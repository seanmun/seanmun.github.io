'use client';
// File: src/components/independence/IndependenceView.tsx
// Purpose: Project Independence as a game "system" screen: a rank and six
// stats, the daily quest (one tap to complete, one to undo; the workout and
// the outreach are completed by logging them), the results
// log (leads, customers won and the rest: one tap on + to
// log one), the month's gate, the income mission, and the last two weeks,
// any day of which can be opened and corrected. Built for a phone first.
//
// All data comes from /api/dashboard/independence, which checks the
// dashboard session; nothing is kept in the browser. A tap shows at once
// and is then confirmed by the server. If the save fails the tap is taken
// back and the failure is said plainly, and the system only announces a
// result once the server has confirmed it. Totals are worked out with the
// same rules the server uses (lib/independence/logic).

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chakra_Petch } from 'next/font/google';
import { Check, ChevronDown, Eye, EyeOff, Moon, Plus, RotateCcw } from 'lucide-react';
import {
  addDays, bodyRecords, dayState, est1rm, FOCUS_ID, FOCUS_MINUTES, focusMinutes, focusTotal, lifted, outreachCount, PLAN_ID, priority, REACH_ID, TRAIN_ID, dayXp, daysLeftInMonth, GATES, incomeProgress, level, OUTCOMES, OUTCOME_TYPES, outcomeXp, rank, scheduled, stats, streaks, tally, totalXp,
  type Body, type Day, type Entry, type Income, type Outcome, type OutcomeType, type QuestDef, type Session, type Settings,
} from '@/lib/independence/logic';
import s from './system.module.css';

const chakra = Chakra_Petch({ subsets: ['latin'], weight: ['400', '500', '600', '700'] });

type State = { settings: Settings; quests: QuestDef[]; days: Day[]; outcomes: Outcome[]; today: string };
type Action =
  | { type: 'complete'; date: string; questId: string; note?: string; minutes?: number }
  | { type: 'skip'; date: string; questId: string; reason: string }
  | { type: 'undo'; date: string; questId: string }
  | { type: 'rest'; date: string; on: boolean }
  | ({ type: 'body'; date: string } & Body)
  | { type: 'outreach'; date: string; id: string; text: string }
  | { type: 'focus'; date: string; id: string; minutes: number; text?: string }
  | { type: 'focus-remove'; date: string; id: string }
  | { type: 'plan'; date: string; text: string }
  | { type: 'outreach-remove'; date: string; id: string };

// What a quest row can ask for; the day and the quest are added by the view
type QuestAct = { type: 'complete'; note?: string; minutes?: number } | { type: 'skip'; reason: string } | { type: 'undo' };
type LogInput = { kind: OutcomeType; date: string; qty: number; project?: string; note?: string };

const API = '/api/dashboard/independence';

const longDate = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long', month: 'long', day: 'numeric' });
const shortDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });
const monthName = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'long' });

// December 2026 is the prologue; 2027 is the campaign
const chapter = (date: string) => (date < '2027-01-01' ? 'Prologue' : date < '2028-01-01' ? `2027 · ${monthName(date)}` : 'After the campaign');

// What a day would be after an action, before the server confirms it
function preview(day: Day, a: Action, quests: QuestDef[]): Day {
  const next: Day = { ...day, entries: { ...day.entries } };
  if (a.type === 'rest') next.rest = a.on;
  else if (a.type === 'focus' || a.type === 'focus-remove' || a.type === 'plan') {
    const questId = a.type === 'plan' ? PLAN_ID : FOCUS_ID;
    const met = (d: Day) => (questId === PLAN_ID ? !!d.plan : focusMinutes(d) >= FOCUS_MINUTES);
    if (a.type === 'plan') next.plan = a.text.trim() || undefined;
    else if (a.type === 'focus') next.focus = [...(day.focus ?? []), { id: a.id, minutes: a.minutes, text: a.text || undefined, at: Date.now() }];
    else { const left = (day.focus ?? []).filter((x) => x.id !== a.id); next.focus = left.length ? left : undefined; }
    const quest = quests.find((x) => x.id === questId), entry = day.entries[questId];
    if (met(next) && !day.rest && entry?.status !== 'done' && quest) next.entries[questId] = { status: 'done', title: quest.title, xp: quest.xp, at: Date.now() };
    else if (!met(next) && met(day) && entry?.status === 'done') delete next.entries[questId];
  }
  else if (a.type === 'outreach' || a.type === 'outreach-remove') {
    const list = day.outreach ?? [], reach = day.entries[REACH_ID];
    const quest = quests.find((x) => x.id === REACH_ID);
    if (a.type === 'outreach') {
      next.outreach = list.some((r) => r.id === a.id) ? list : [...list, { id: a.id, text: a.text, at: Date.now() }];
      if (!day.rest && reach?.status !== 'done' && quest) next.entries[REACH_ID] = { status: 'done', title: quest.title, xp: quest.xp, at: Date.now() };
    } else {
      const left = list.filter((r) => r.id !== a.id);
      next.outreach = left.length ? left : undefined;
      if (list.length > 0 && left.length === 0 && reach?.status === 'done') delete next.entries[REACH_ID];
    }
  }
  else if (a.type === 'body') {
    const { type: _t, date: _d, ...body } = a;
    void _t; void _d;
    next.body = body;
    const quest = quests.find((x) => x.id === TRAIN_ID);
    const train = day.entries[TRAIN_ID];
    if (lifted(body) && !day.rest && train?.status !== 'done' && quest) next.entries[TRAIN_ID] = { status: 'done', title: quest.title, xp: quest.xp, at: Date.now() };
    else if (!lifted(body) && lifted(day.body) && train?.status === 'done') delete next.entries[TRAIN_ID];
  } else if (a.type === 'undo') {
    delete next.entries[a.questId];
    if (a.questId === TRAIN_ID && day.body) next.body = day.body.weight === undefined ? undefined : { weight: day.body.weight };
    if (a.questId === REACH_ID) next.outreach = undefined;
    if (a.questId === FOCUS_ID) next.focus = undefined;
    if (a.questId === PLAN_ID) next.plan = undefined;
  }
  else {
    const q = quests.find((x) => x.id === a.questId)!;
    const was = day.entries[a.questId];
    next.entries[a.questId] = a.type === 'skip'
      ? { status: 'skipped', title: q.title, xp: 0, at: Date.now(), reason: a.reason }
      : { status: 'done', title: q.title, xp: was?.status === 'done' ? was.xp : q.xp, at: Date.now(), note: a.note ?? was?.note, minutes: a.minutes ?? was?.minutes };
  }
  return next;
}

const usd = (cents: number) => (cents / 100).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const toCents = (v: string) => Math.round(Number(v.replace(/[^0-9.]/g, '')) * 100);

// The point of all of it: annual personal income against the target. The
// figures are the owner's own, typed in here and kept in the database.
// They stay covered until asked for, on every visit, so the screen can be
// shown to someone else; the bar still shows how far along it is
function Mission({ income, save }: { income: Income | undefined; save: (i: { base: number; target: number; estimate: number }) => Promise<string | null> }) {
  const [editing, setEditing] = useState(false);
  const [base, setBase] = useState(''), [target, setTarget] = useState(''), [estimate, setEstimate] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [shown, setShown] = useState(false);
  const open = () => {
    setBase(income ? String(income.base / 100) : '');
    setTarget(income ? String(income.target / 100) : '250000');
    setEstimate(income ? String(income.estimate / 100) : '');
    setError('');
    setEditing(true);
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    // with no separate estimate, what you earn now is your salary
    const failed = await save({ base: toCents(base), target: toCents(target), estimate: toCents(estimate || base) });
    setSaving(false);
    if (failed) setError(failed); else setEditing(false);
  };
  const money = (label: string, value: string, set: (v: string) => void, hint: string) => (
    <label>
      <span className={s.label}>{label}</span>
      <input className={s.input} inputMode="decimal" placeholder={hint} value={value} onChange={(e) => set(e.target.value.replace(/[^0-9.,$]/g, ''))} />
    </label>
  );

  if (editing || !income) {
    return (
      <section className={s.win} aria-label="Income mission">
        <p className={s.tag}>Mission</p>
        {!editing ? (
          <>
            <p className={s.big} style={{ marginTop: 6 }}>Set where you are and where you are going.</p>
            <p className={s.sub}>Your salary and target stay in your private record. They are never in the site&apos;s code.</p>
            <button type="button" onClick={open} className={`${s.btn} ${s.btnFill}`} style={{ marginTop: 10 }}>Set income and target</button>
          </>
        ) : (
          <form onSubmit={submit} className={s.fields}>
            {money('Current base salary, per year', base, setBase, '$')}
            {money('Target personal income, per year', target, setTarget, '$')}
            {money('What you earn now from everything, per year', estimate, setEstimate, 'Same as salary')}
            {error && <p role="alert" className={s.alert}>{error}</p>}
            <div style={{ display: 'flex', gap: 8 }}>
              <button type="submit" className={`${s.btn} ${s.btnFill}`}>{saving ? 'Saving…' : 'Save'}</button>
              <button type="button" onClick={() => setEditing(false)} className={s.btn}>Cancel</button>
            </div>
          </form>
        )}
      </section>
    );
  }

  const p = incomeProgress(income);
  const amount = (cents: number) => (shown ? usd(cents) : <span aria-label="Hidden">$•••,•••</span>);
  return (
    <section className={s.win} aria-label="Income mission">
      <div className={s.row}>
        <p className={s.tag}>Mission · income per year</p>
        <span style={{ display: 'inline-flex', gap: 16 }}>
          {shown && <button type="button" onClick={open} className={s.link}>Edit</button>}
          <button type="button" onClick={() => setShown(!shown)} aria-pressed={shown} className={s.link}>
            {shown ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}{shown ? 'Hide' : 'Show'}
          </button>
        </span>
      </div>
      <p style={{ margin: '4px 0 0' }}>
        <span className={s.money}>{amount(income.estimate)}</span> <span className={s.sub}>of {amount(income.target)}</span>
      </p>
      <div className={s.track}>
        <div className={s.bar} style={{ marginTop: 0 }} role="progressbar" aria-label="Income against target" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(p.share * 100)}>
          <i style={{ width: `${p.share * 100}%` }} />
        </div>
        {/* where the salary alone sits */}
        <span aria-hidden="true" className={s.mark} style={{ left: `calc(${p.base * 100}% - 1px)` }} />
      </div>
      <dl className={s.trio}>
        <div><dt>Salary</dt><dd>{amount(income.base)}</dd></div>
        <div><dt>Gap to target</dt><dd>{amount(p.gap)}</dd></div>
        <div><dt>Beyond salary</dt><dd>{amount(Math.max(0, income.estimate - income.base))}</dd></div>
      </dl>
      <p className={s.sub} style={{ marginTop: 8 }}>Your own estimate, entered {longDate(income.asOf)}.</p>
    </section>
  );
}

function QuestRow({ quest, entry, flagship, busy, act }: {
  quest: QuestDef; entry: Entry | undefined; flagship: string; busy: boolean;
  act: (a: QuestAct) => void;
}) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(entry?.note ?? '');
  const [minutes, setMinutes] = useState(entry?.minutes ? String(entry.minutes) : '');
  const [reason, setReason] = useState('');
  const done = entry?.status === 'done', skipped = entry?.status === 'skipped';
  const criterion = quest.id === 'flagship' ? quest.criterion.replace('the flagship business', flagship) : quest.criterion;

  return (
    <li className={done ? s.done : skipped ? s.skipped : undefined}>
      <div className={s.line}>
        <button
          type="button"
          aria-disabled={busy}
          aria-pressed={done}
          onClick={() => { if (!busy) act(done || skipped ? { type: 'undo' } : { type: 'complete' }); }}
          className={s.quest}
        >
          <span aria-hidden="true" className={s.box}>{done ? <Check size={16} strokeWidth={3.5} /> : skipped ? '–' : null}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className={s.title}>{quest.title}</span>
            <span className={s.hint}>
              {skipped ? `Skipped: ${entry!.reason}` : done && (entry!.note || entry!.minutes) ? [entry!.minutes && `${entry!.minutes} min`, entry!.note].filter(Boolean).join(' · ') : criterion}
            </span>
          </span>
          <span className={s.xp}>{skipped ? 'excused' : `+${done ? entry!.xp : quest.xp}`}</span>
        </button>
        <button type="button" aria-expanded={open} aria-label={`Note, time or skip: ${quest.title}`} onClick={() => setOpen(!open)} className={s.more}>
          <ChevronDown size={18} style={open ? { transform: 'rotate(180deg)' } : undefined} />
        </button>
      </div>
      {open && (
        <div className={s.detail}>
          <form className={s.grid2} onSubmit={(e) => { e.preventDefault(); if (busy) return; act({ type: 'complete', note, minutes: Number(minutes) || 0 }); setOpen(false); }}>
            <label style={{ minWidth: 0 }}>
              <span className={s.label}>Note or evidence</span>
              <input className={s.input} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
            </label>
            <label>
              <span className={s.label}>Minutes</span>
              <input className={s.input} inputMode="numeric" pattern="[0-9]*" value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, '').slice(0, 4))} />
            </label>
            <button type="submit" className={`${s.btn} ${s.btnFill}`} style={{ gridColumn: '1 / -1', justifyContent: 'center' }}>{done ? 'Save' : 'Complete with these details'}</button>
          </form>
          {!done && !skipped && (
            <form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); if (!busy && reason.trim()) { act({ type: 'skip', reason }); setOpen(false); } }}>
              <label style={{ flex: 1, minWidth: 0 }}>
                <span className="sr-only">Reason for skipping</span>
                <input className={s.input} placeholder="Skip today because…" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
              </label>
              <button type="submit" aria-disabled={!reason.trim()} className={`${s.btn} ${reason.trim() ? '' : s.dim}`}>Skip</button>
            </form>
          )}
        </div>
      )}
    </li>
  );
}

// The Train quest: one set to failure of pull-ups, push-ups and deadlift,
// every day, plus body weight. It has no tick-box: logging at least one
// lift is what completes it. Open until done; afterwards it folds to a
// summary that can be opened again to correct the numbers
function TrainRow({ quest, entry, body, days, date, busy, save, skip, undo }: {
  quest: QuestDef; entry: Entry | undefined; body: Body | undefined; days: Day[]; date: string; busy: boolean;
  save: (b: Body) => void; skip: (reason: string) => void; undo: () => void;
}) {
  const done = entry?.status === 'done', skipped = entry?.status === 'skipped';
  const str = (n: number | undefined) => (n === undefined ? '' : String(n));
  const [open, setOpen] = useState(!done && !skipped);
  const [weight, setWeight] = useState(str(body?.weight)), [pullups, setPullups] = useState(str(body?.pullups)), [pushups, setPushups] = useState(str(body?.pushups));
  const [deadLb, setDeadLb] = useState(str(body?.deadLb)), [deadReps, setDeadReps] = useState(str(body?.deadReps)), [hang, setHang] = useState(str(body?.hang));
  const [reason, setReason] = useState('');
  const rec = bodyRecords(days);
  // the last numbers before this day, shown faintly as what to beat
  const last = [...days].filter((d) => d.date < date && d.body).sort((x, y) => y.date.localeCompare(x.date));
  const prev = <K extends keyof Body>(k: K) => last.find((d) => d.body![k] !== undefined)?.body![k];
  const num = (v: string) => (v === '' ? undefined : Number(v));
  const field = (label: string, value: string, set: (v: string) => void, hint: number | undefined, decimal = false) => (
    <label style={{ minWidth: 0 }}>
      <span className={s.label}>{label}</span>
      <input
        className={s.input} inputMode={decimal ? 'decimal' : 'numeric'} placeholder={hint === undefined ? '' : String(hint)} value={value}
        onChange={(e) => set(decimal ? e.target.value.replace(/[^0-9.]/g, '').slice(0, 6) : e.target.value.replace(/\D/g, '').slice(0, 4))}
      />
    </label>
  );
  const delta = rec.first && rec.latest && rec.first.date !== rec.latest.date ? Math.round((rec.latest.value - rec.first.value) * 10) / 10 : null;
  const summary = [
    body?.pullups !== undefined && `${body.pullups} pull-ups`,
    body?.pushups !== undefined && `${body.pushups} push-ups`,
    body?.deadLb !== undefined && body.deadReps !== undefined && `deadlift ${body.deadLb} × ${body.deadReps}`,
    body?.hang !== undefined && `hang ${body.hang}s`,
    body?.weight !== undefined && `${body.weight} lb`,
  ].filter(Boolean).join(' · ');
  const anyLift = [pullups, pushups, deadReps, hang].some((v) => Number(v) > 0);

  return (
    <li className={done ? s.done : skipped ? s.skipped : undefined}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={s.quest} style={{ width: '100%' }}>
        <span aria-hidden="true" className={s.box}>{done ? <Check size={16} strokeWidth={3.5} /> : skipped ? '–' : null}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className={s.title}>{quest.title}<span className="sr-only">{done ? ': done' : skipped ? ': skipped' : ': not done'}</span></span>
          <span className={s.hint}>{skipped ? `Skipped: ${entry!.reason}` : done ? summary || 'Done' : 'One set to failure of each. Logging a lift completes it'}</span>
        </span>
        <span className={s.xp}>{skipped ? 'excused' : `+${done ? entry!.xp : quest.xp}`}</span>
        <span className={s.more} aria-hidden="true"><ChevronDown size={18} style={open ? { transform: 'rotate(180deg)' } : undefined} /></span>
      </button>
      {open && (
        <div className={s.detail}>
          {skipped ? (
            <button type="button" onClick={() => { if (!busy) undo(); }} className={s.btn} style={{ justifyContent: 'center' }}>Undo the skip</button>
          ) : (
            <form
              style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}
              onSubmit={(e) => { e.preventDefault(); if (!busy) save({ weight: num(weight), pullups: num(pullups), pushups: num(pushups), deadLb: num(deadLb), deadReps: num(deadReps), hang: num(hang) }); }}
            >
              {field('Pull-ups, reps', pullups, setPullups, prev('pullups'))}
              {field('Push-ups, reps', pushups, setPushups, prev('pushups'))}
              {field('Deadlift, lb', deadLb, setDeadLb, prev('deadLb'), true)}
              {field('Deadlift, reps', deadReps, setDeadReps, prev('deadReps'))}
              {field('Dead hang, seconds', hang, setHang, prev('hang'))}
              {field('Body weight, lb', weight, setWeight, prev('weight'), true)}
              <button type="submit" className={`${s.btn} ${s.btnFill}`} style={{ gridColumn: '1 / -1', justifyContent: 'center' }}>{done ? 'Update' : anyLift ? 'Log set' : 'Save'}</button>
            </form>
          )}
          <dl className={s.stats} style={{ marginTop: 0 }}>
            <div><dt>Best pull-ups</dt><dd>{rec.pullups?.value ?? '–'}</dd></div>
            <div><dt>Best push-ups</dt><dd>{rec.pushups?.value ?? '–'}</dd></div>
            <div><dt>Best deadlift</dt><dd>{rec.dead ? `${rec.dead.lb} × ${rec.dead.reps}` : '–'}</dd></div>
            <div><dt>Best dead hang</dt><dd>{rec.hang ? `${rec.hang.value}s` : '–'}</dd></div>
            <div><dt>Weight</dt><dd>{rec.latest?.value ?? '–'}{delta !== null && delta !== 0 && <em>{delta > 0 ? '+' : '−'}{Math.abs(delta)}</em>}</dd></div>
          </dl>
          {!done && !skipped && (
            <form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); if (!busy && reason.trim()) skip(reason); }}>
              <label style={{ flex: 1, minWidth: 0 }}>
                <span className="sr-only">Reason for skipping</span>
                <input className={s.input} placeholder="Skip today because…" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
              </label>
              <button type="submit" aria-disabled={!reason.trim()} className={`${s.btn} ${reason.trim() ? '' : s.dim}`}>Skip</button>
            </form>
          )}
        </div>
      )}
    </li>
  );
}

// The frame shared by quests that are completed by logging something
// rather than ticking a box: the header (state, title, what was logged,
// XP), and when open the quest's own form (children), then skipping
function LogRow({ quest, entry, hint, busy, skip, undo, children }: {
  quest: QuestDef; entry: Entry | undefined; hint: React.ReactNode; busy: boolean;
  skip: (reason: string) => void; undo: () => void; children: React.ReactNode;
}) {
  const done = entry?.status === 'done', skipped = entry?.status === 'skipped';
  const [open, setOpen] = useState(!done && !skipped);
  const [reason, setReason] = useState('');
  return (
    <li className={done ? s.done : skipped ? s.skipped : undefined}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={s.quest} style={{ width: '100%' }}>
        <span aria-hidden="true" className={s.box}>{done ? <Check size={16} strokeWidth={3.5} /> : skipped ? '–' : null}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className={s.title}>{quest.title}<span className="sr-only">{done ? ': done' : skipped ? ': skipped' : ': not done'}</span></span>
          <span className={s.hint}>{skipped ? `Skipped: ${entry!.reason}` : hint}</span>
        </span>
        <span className={s.xp}>{skipped ? 'excused' : `+${done ? entry!.xp : quest.xp}`}</span>
        <span className={s.more} aria-hidden="true"><ChevronDown size={18} style={open ? { transform: 'rotate(180deg)' } : undefined} /></span>
      </button>
      {open && (
        <div className={s.detail}>
          {skipped ? <button type="button" onClick={() => { if (!busy) undo(); }} className={s.btn} style={{ justifyContent: 'center' }}>Undo the skip</button> : children}
          {!done && !skipped && (
            <form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); if (!busy && reason.trim()) skip(reason); }}>
              <label style={{ flex: 1, minWidth: 0 }}>
                <span className="sr-only">Reason for skipping</span>
                <input className={s.input} placeholder="Skip today because…" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
              </label>
              <button type="submit" aria-disabled={!reason.trim()} className={`${s.btn} ${reason.trim() ? '' : s.dim}`}>Skip</button>
            </form>
          )}
        </div>
      )}
    </li>
  );
}

// Flagship focus: log minutes of focused work and what it was on. The quest
// is done once the day's sessions reach 90 minutes; shorter ones are kept
// and count toward it and toward the running total of hours
function FocusRow({ flagship, sessions, total, busy, add, remove, ...frame }: {
  quest: QuestDef; entry: Entry | undefined; flagship: string; sessions: Session[]; total: number; busy: boolean;
  add: (minutes: number, text: string) => void; remove: (id: string) => void; skip: (reason: string) => void; undo: () => void;
}) {
  const [minutes, setMinutes] = useState('');
  const [what, setWhat] = useState('');
  const today = sessions.reduce((n, x) => n + x.minutes, 0);
  const valid = Number(minutes) > 0;
  const hours = Math.round(total / 6) / 10;
  const hint = sessions.length
    ? `${today} of ${FOCUS_MINUTES} min${sessions.some((x) => x.text) ? ` · ${sessions.map((x) => x.text).filter(Boolean).join(' · ')}` : ''}`
    : frame.entry?.status === 'done' ? (frame.entry.minutes ? `${frame.entry.minutes} min` : 'Done') : `${FOCUS_MINUTES} minutes of focused work on ${flagship}. Logging them completes it`;
  return (
    <LogRow {...frame} busy={busy} hint={hint}>
      <form style={{ display: 'grid', gridTemplateColumns: '5.5rem minmax(0, 1fr)', gap: 8 }} onSubmit={(e) => { e.preventDefault(); if (!busy && valid) { add(Number(minutes), what.trim()); setMinutes(''); setWhat(''); } }}>
        <label>
          <span className={s.label}>Minutes</span>
          <input className={s.input} inputMode="numeric" pattern="[0-9]*" placeholder={String(Math.max(FOCUS_MINUTES - today, 0) || '')} value={minutes} onChange={(e) => setMinutes(e.target.value.replace(/\D/g, '').slice(0, 4))} />
        </label>
        <label style={{ minWidth: 0 }}>
          <span className={s.label}>What you worked on</span>
          <input className={s.input} placeholder="Pricing page" value={what} maxLength={300} onChange={(e) => setWhat(e.target.value)} />
        </label>
        <button type="submit" aria-disabled={!valid} className={`${s.btn} ${s.btnFill} ${valid ? '' : s.dim}`} style={{ gridColumn: '1 / -1', justifyContent: 'center' }}>Log session</button>
      </form>
      {sessions.length > 0 && (
        <ul className={s.recent} aria-label="Sessions on this day">
          {sessions.map((x) => (
            <li key={x.id}>
              <span style={{ minWidth: 0 }}><span className={s.num}>{x.minutes} min</span>{x.text ? ` · ${x.text}` : ''}</span>
              <button type="button" onClick={() => { if (!busy) remove(x.id); }} aria-label={`Remove the ${x.minutes} minute session`} className={s.link}>Remove</button>
            </li>
          ))}
        </ul>
      )}
      <dl className={s.stats} style={{ marginTop: 0 }}>
        <div><dt>This day</dt><dd>{today} / {FOCUS_MINUTES} min</dd></div>
        <div><dt>Hours in total</dt><dd>{hours}</dd></div>
      </dl>
    </LogRow>
  );
}

// Plan tomorrow: write the next day's single most important action. Writing
// it completes the quest, and the next day it leads the screen
function PlanRow({ plan, busy, save, ...frame }: {
  quest: QuestDef; entry: Entry | undefined; plan: string | undefined; busy: boolean;
  save: (text: string) => void; skip: (reason: string) => void; undo: () => void;
}) {
  const [text, setText] = useState(plan ?? '');
  const changed = text.trim() !== (plan ?? '');
  const hint = plan ?? (frame.entry?.status === 'done' ? 'Done' : "Tomorrow's single most important action. Writing it completes this");
  return (
    <LogRow {...frame} busy={busy} hint={hint}>
      <form className={s.fields} style={{ marginTop: 0 }} onSubmit={(e) => { e.preventDefault(); if (!busy && changed) save(text.trim()); }}>
        <label>
          <span className={s.label}>Tomorrow&apos;s most important action</span>
          <input className={s.input} placeholder="Send the proposal" value={text} maxLength={300} onChange={(e) => setText(e.target.value)} />
        </label>
        <button type="submit" aria-disabled={!changed} className={`${s.btn} ${s.btnFill} ${changed ? '' : s.dim}`} style={{ justifyContent: 'center' }}>{plan ? 'Change the plan' : 'Set the plan'}</button>
      </form>
    </LogRow>
  );
}

// The Reach out quest: one real outward action a day. No tick-box: saying
// who and what is what completes it, and every one is counted, so attempts
// can be read against the leads that came back
function ReachRow({ quest, entry, list, sent, leads, busy, add, remove, skip, undo }: {
  quest: QuestDef; entry: Entry | undefined; list: { id: string; text: string }[]; sent: number; leads: number; busy: boolean;
  add: (text: string) => void; remove: (id: string) => void; skip: (reason: string) => void; undo: () => void;
}) {
  const done = entry?.status === 'done', skipped = entry?.status === 'skipped';
  const [open, setOpen] = useState(!done && !skipped);
  const [what, setWhat] = useState('');
  const [reason, setReason] = useState('');

  return (
    <li className={done ? s.done : skipped ? s.skipped : undefined}>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={s.quest} style={{ width: '100%' }}>
        <span aria-hidden="true" className={s.box}>{done ? <Check size={16} strokeWidth={3.5} /> : skipped ? '–' : null}</span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className={s.title}>{quest.title}<span className="sr-only">{done ? ': done' : skipped ? ': skipped' : ': not done'}</span></span>
          <span className={s.hint}>
            {skipped ? `Skipped: ${entry!.reason}` : list.length ? list.map((r) => r.text).join(' · ') : done ? 'Done' : 'One real outward action. Logging who and what completes it'}
          </span>
        </span>
        <span className={s.xp}>{skipped ? 'excused' : `+${done ? entry!.xp : quest.xp}`}</span>
        <span className={s.more} aria-hidden="true"><ChevronDown size={18} style={open ? { transform: 'rotate(180deg)' } : undefined} /></span>
      </button>
      {open && (
        <div className={s.detail}>
          {skipped ? (
            <button type="button" onClick={() => { if (!busy) undo(); }} className={s.btn} style={{ justifyContent: 'center' }}>Undo the skip</button>
          ) : (
            <form className={s.fields} style={{ marginTop: 0 }} onSubmit={(e) => { e.preventDefault(); if (!busy && what.trim()) { add(what.trim()); setWhat(''); } }}>
              <label>
                <span className={s.label}>Who, and what about</span>
                <input className={s.input} placeholder="Emailed a prospect about a demo" value={what} maxLength={300} onChange={(e) => setWhat(e.target.value)} />
              </label>
              <button type="submit" aria-disabled={!what.trim()} className={`${s.btn} ${s.btnFill} ${what.trim() ? '' : s.dim}`} style={{ justifyContent: 'center' }}>{done ? 'Log another' : 'Log outreach'}</button>
            </form>
          )}
          {list.length > 0 && (
            <ul className={s.recent} aria-label="Outreach on this day">
              {list.map((r) => (
                <li key={r.id}>
                  <span style={{ minWidth: 0 }}>{r.text}</span>
                  <button type="button" onClick={() => { if (!busy) remove(r.id); }} aria-label={`Remove: ${r.text}`} className={s.link}>Remove</button>
                </li>
              ))}
            </ul>
          )}
          <dl className={s.stats} style={{ marginTop: 0 }}>
            <div><dt>Outreach sent</dt><dd>{sent}</dd></div>
            <div><dt>Leads back</dt><dd>{leads}</dd></div>
          </dl>
          {!done && !skipped && (
            <form style={{ display: 'flex', gap: 8 }} onSubmit={(e) => { e.preventDefault(); if (!busy && reason.trim()) skip(reason); }}>
              <label style={{ flex: 1, minWidth: 0 }}>
                <span className="sr-only">Reason for skipping</span>
                <input className={s.input} placeholder="Skip today because…" value={reason} maxLength={200} onChange={(e) => setReason(e.target.value)} />
              </label>
              <button type="submit" aria-disabled={!reason.trim()} className={`${s.btn} ${reason.trim() ? '' : s.dim}`}>Skip</button>
            </form>
          )}
        </div>
      )}
    </li>
  );
}

// One kind of result: its count, a + that logs one for today in a tap, and
// (opened) a form for more than one, another day or a note, with the most
// recent logs of that kind, each of which can be taken back
function ResultRow({ kind, total, week, recent, today, projects, busy, log, remove }: {
  kind: OutcomeType; total: number; week: number; recent: Outcome[]; today: string; projects: string[]; busy: boolean;
  log: (o: LogInput) => void; remove: (id: string) => void;
}) {
  const def = OUTCOMES[kind];
  const [open, setOpen] = useState(false);
  const [qty, setQty] = useState('1');
  const [date, setDate] = useState(today);
  const [project, setProject] = useState(kind === 'interview' ? 'Career' : projects[0]);
  const [note, setNote] = useState('');

  return (
    <li>
      <div className={s.line}>
        <button type="button" aria-expanded={open} aria-label={`${def.label}: ${total}. Details and history`} onClick={() => setOpen(!open)} className={s.result}>
          <span className={s.count}>{total}</span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span className={s.title}>{def.label}</span>
            <span className={s.hint}>{week > 0 ? <span className={s.week}>+{week} this week</span> : 'None this week'} · {def.xp} XP each</span>
          </span>
          <ChevronDown size={18} aria-hidden="true" style={{ flex: 'none', color: '#8fb7d0', transform: open ? 'rotate(180deg)' : undefined }} />
        </button>
        <button type="button" aria-disabled={busy} aria-label={`Log one: ${def.one}`} onClick={() => { if (!busy) log({ kind, date: today, qty: 1, project: kind === 'interview' ? 'Career' : projects[0] }); }} className={s.plus}>
          <Plus size={22} strokeWidth={2.5} aria-hidden="true" />
        </button>
      </div>
      {open && (
        <div className={s.detail}>
          <form
            className={s.fields}
            style={{ marginTop: 0 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (busy) return;
              log({ kind, date, qty: Math.min(50, Math.max(1, Number(qty) || 1)), project, note });
              setNote(''); setQty('1');
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: '4.5rem minmax(0, 1fr)', gap: 8 }}>
              <label>
                <span className={s.label}>How many</span>
                <input className={s.input} inputMode="numeric" pattern="[0-9]*" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, '').slice(0, 2))} />
              </label>
              <label style={{ minWidth: 0 }}>
                <span className={s.label}>When</span>
                <input className={s.input} type="date" max={today} value={date} onChange={(e) => setDate(e.target.value || today)} />
              </label>
              <label style={{ minWidth: 0, gridColumn: '1 / -1' }}>
                <span className={s.label}>For</span>
                <select className={s.input} value={project} onChange={(e) => setProject(e.target.value)}>
                  {projects.map((p) => <option key={p}>{p}</option>)}
                </select>
              </label>
            </div>
            <label>
              <span className={s.label}>Who or what (optional)</span>
              <input className={s.input} value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
            </label>
            <button type="submit" className={`${s.btn} ${s.btnFill}`} style={{ justifyContent: 'center' }}>Log it</button>
          </form>
          {recent.length > 0 && (
            <ul className={s.recent} aria-label={`Recent: ${def.label}`}>
              {recent.map((o) => (
                <li key={o.id}>
                  <span style={{ minWidth: 0 }}>
                    <span className={s.num}>{shortDate(o.date)}</span>{o.qty > 1 ? ` · ×${o.qty}` : ''}{o.project ? ` · ${o.project}` : ''}{o.note ? ` · ${o.note}` : ''} <span className={s.xp}>+{o.xp}</span>
                  </span>
                  <button type="button" onClick={() => remove(o.id)} aria-label={`Remove the ${shortDate(o.date)} log`} className={s.link}>Remove</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </li>
  );
}

export default function IndependenceView() {
  const [state, setState] = useState<State | null>(null);
  const [loadError, setLoadError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [busy, setBusy] = useState<Set<string>>(new Set());
  const [picked, setPicked] = useState<string | null>(null); // a past day opened for correction
  const [flash, setFlash] = useState<{ text: string; small?: string; on: boolean }>({ text: '', on: false });
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const announce = useCallback((text: string, small?: string) => {
    setFlash({ text, small, on: true });
    if (flashTimer.current) clearTimeout(flashTimer.current);
    flashTimer.current = setTimeout(() => setFlash((f) => ({ ...f, on: false })), 1300);
  }, []);
  useEffect(() => () => { if (flashTimer.current) clearTimeout(flashTimer.current); }, []);

  const load = useCallback(async () => {
    try {
      const res = await fetch(API, { cache: 'no-store' });
      if (res.status === 401) { window.location.reload(); return; } // session ended: back to the login form
      if (!res.ok) throw new Error();
      setState(await res.json());
      setLoadError('');
    } catch {
      setLoadError('Could not load your progress. Check the connection and try again.');
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  // Back on the tab (another device may have changed things, or the day turned over)
  useEffect(() => {
    const onShow = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [load]);

  const lock = (key: string, on: boolean) => setBusy((b) => { const n = new Set(b); if (on) n.add(key); else n.delete(key); return n; });
  const post = async (body: unknown) => {
    const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    if (res.status === 401) { window.location.reload(); return null; }
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new Error(data?.error);
    return data;
  };
  const failed = (err: unknown) => setSaveError(`Not saved. ${err instanceof Error && err.message ? err.message : 'Check the connection and try again.'}`);

  // What the system says once a gain of XP is confirmed: a level or rank
  // reached outranks the plain message
  const gained = useCallback((before: number, after: number, text: string, small?: string) => {
    const a = level(before).level, b = level(after).level;
    if (b > a) announce(rank(b) !== rank(a) ? `Rank up · ${rank(b)}` : 'Level up', `Level ${b}`);
    else announce(text, small);
  }, [announce]);

  const send = useCallback(async (action: Action) => {
    if (!state) return;
    const key = action.type === 'rest' || action.type === 'body' || action.type === 'plan' ? action.type
      : action.type === 'outreach' || action.type === 'outreach-remove' ? 'outreach'
      : action.type === 'focus' || action.type === 'focus-remove' ? 'focus' : action.questId;
    if (busy.has(key)) return;
    const before = state.days.find((d) => d.date === action.date) ?? { date: action.date, rest: false, entries: {} };
    const put = (day: Day) => setState((st) => st && { ...st, days: [...st.days.filter((d) => d.date !== day.date), day].sort((a, b) => a.date.localeCompare(b.date)) });
    put(preview(before, action, state.quests));
    lock(key, true);
    setSaveError('');
    try {
      const body = await post(action);
      if (!body) return;
      if (!body.day) throw new Error();
      const day = body.day as Day;
      put(day);
      const earned = dayXp(day) - dayXp(before);
      if (action.type === 'body') {
        // a record is measured against every day as it stood before this save
        const was = bodyRecords(state.days), b = day.body ?? {};
        const record = b.deadLb !== undefined && b.deadReps !== undefined && was.dead && est1rm(b.deadLb, b.deadReps) > was.dead.est ? `Deadlift ${b.deadLb} × ${b.deadReps}`
          : b.pullups !== undefined && was.pullups && b.pullups > was.pullups.value ? `Pull-ups ${b.pullups}`
          : b.pushups !== undefined && was.pushups && b.pushups > was.pushups.value ? `Push-ups ${b.pushups}`
          : b.hang !== undefined && was.hang && b.hang > was.hang.value ? `Dead hang ${b.hang}s` : null;
        const total = totalXp(state.days) + outcomeXp(state.outcomes);
        if (record) announce('New record', record);
        else gained(total, total + Math.max(0, earned), 'Set logged', earned > 0 ? `+${earned} XP` : undefined);
      } else if (earned > 0) {
        const total = totalXp(state.days) + outcomeXp(state.outcomes);
        const full = dayState(state.quests, day, action.date) === 'full';
        gained(total, total + earned, full ? 'Daily quest complete' : 'Quest cleared', `+${earned} XP`);
      } else if (action.type === 'outreach') {
        announce('Outreach logged');
      } else if (action.type === 'focus') {
        announce('Session logged', `${focusMinutes(day)} of ${FOCUS_MINUTES} min`);
      } else if (action.type === 'plan' && day.plan) {
        announce('Plan saved');
      }
    } catch (err) {
      put(before); // take the tap back: it was not saved
      failed(err);
    } finally {
      lock(key, false);
    }
  }, [state, busy, gained, announce]);

  const logOutcome = useCallback(async (o: LogInput) => {
    if (!state) return;
    const key = `o:${o.kind}`;
    if (busy.has(key)) return;
    const id = crypto.randomUUID();
    const put = (list: (was: Outcome[]) => Outcome[]) => setState((st) => st && { ...st, outcomes: list(st.outcomes) });
    const guess: Outcome = { id, type: o.kind, date: o.date, qty: o.qty, xp: OUTCOMES[o.kind].xp * o.qty, at: Date.now(), project: o.project, note: o.note };
    put((was) => [...was, guess]);
    lock(key, true);
    setSaveError('');
    try {
      const body = await post({ type: 'outcome', id, ...o });
      if (!body) return;
      if (!body.outcome) throw new Error();
      const saved = body.outcome as Outcome;
      put((was) => was.map((x) => (x.id === id ? saved : x)));
      const total = totalXp(state.days) + outcomeXp(state.outcomes);
      gained(total, total + saved.xp, OUTCOMES[o.kind].one, `+${saved.xp} XP`);
    } catch (err) {
      put((was) => was.filter((x) => x.id !== id));
      failed(err);
    } finally {
      lock(key, false);
    }
  }, [state, busy, gained]);

  const removeOutcome = useCallback(async (id: string) => {
    if (!state) return;
    const was = state.outcomes.find((x) => x.id === id);
    if (!was || busy.has(id)) return;
    setState((st) => st && { ...st, outcomes: st.outcomes.filter((x) => x.id !== id) });
    lock(id, true);
    setSaveError('');
    try {
      const body = await post({ type: 'outcome-remove', id });
      if (body && body.removed !== id) throw new Error();
    } catch (err) {
      setState((st) => st && { ...st, outcomes: [...st.outcomes, was].sort((a, b) => a.date.localeCompare(b.date) || a.at - b.at) });
      failed(err);
    } finally {
      lock(id, false);
    }
  }, [state, busy]);

  // Returns what went wrong, or null when it saved
  const saveIncome = useCallback(async (i: { base: number; target: number; estimate: number }) => {
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'income', ...i }) });
      if (res.status === 401) { window.location.reload(); return 'Session ended'; }
      const body = await res.json().catch(() => null);
      if (!res.ok || !body?.settings) return `Not saved. ${body?.error ?? 'Check the connection and try again.'}`;
      setState((st) => st && { ...st, settings: body.settings });
      return null;
    } catch {
      return 'Not saved. Check the connection and try again.';
    }
  }, []);

  const view = useMemo(() => {
    if (!state) return null;
    const { quests, days, outcomes, settings, today } = state;
    const date = picked ?? today;
    const day = days.find((d) => d.date === date);
    const asked = scheduled(quests, date);
    const doneCount = asked.filter((q) => day?.entries[q.id]?.status === 'done').length;
    const open = asked.filter((q) => !day?.entries[q.id]);
    const xp = totalXp(days) + outcomeXp(outcomes);
    const strip = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)).filter((d) => d >= settings.startedOn || days.some((x) => x.date === d));
    return {
      date, day, asked, doneCount, open, xp, lvl: level(xp), strip,
      streak: streaks(quests, days, settings.startedOn, today),
      counts: tally(outcomes, today),
      sheet: stats(quests, days, outcomes, settings.income, today),
    };
  }, [state, picked]);

  if (loadError && !state) {
    return (
      <div className={`${s.sys} ${chakra.className}`}>
        <div className={`${s.win} ${s.wide}`} role="alert">
          <p className={s.big}>{loadError}</p>
          <button type="button" onClick={load} className={`${s.btn} ${s.btnFill}`} style={{ marginTop: 10 }}>Try again</button>
        </div>
      </div>
    );
  }
  if (!state || !view) return <div className={`${s.sys} ${chakra.className}`}><p className={`${s.tag} ${s.wide}`} role="status">System loading…</p></div>;

  const { settings, quests, days, outcomes, today } = state;
  const { date, day, asked, doneCount, open, xp, lvl, streak, strip, counts, sheet } = view;
  const isToday = date === today;
  const rest = !!day?.rest;
  const projects = [settings.flagship, ...(settings.second ? [settings.second] : []), 'Career', 'Other'];
  const lead = priority(days, today);
  const gate = GATES[today.slice(0, 7)];
  const gateHave = gate ? counts.month[gate.type] : 0;
  const left = daysLeftInMonth(today);
  const statRows: [string, number | null, number][] = [
    ['Revenue', sheet.revenue, counts.week.customer + counts.week.engagement],
    ['Reach', sheet.reach, counts.week.opportunity + counts.week.interview],
    ['Craft', sheet.craft, 0],
    ['Health', sheet.health, 0],
    ['Discipline', sheet.discipline, 0],
    ['Freedom', sheet.freedom, 0],
  ];

  return (
    <div className={`${s.sys} ${chakra.className}`}>
      <div className={`${s.flash} ${flash.on ? s.flashOn : ''}`} role="status" aria-live="polite">
        {flash.on && <span>{flash.text}{flash.small && <small>{flash.small}</small>}</span>}
      </div>

      {saveError && <p role="alert" className={`${s.alert} ${s.wide}`}>{saveError}</p>}

      <div className={s.col}>
        <section className={s.win} aria-label="Status">
          <div className={s.row}>
            <h1 className={s.tag}>Project Independence · {chapter(today)}</h1>
          </div>
          <div className={s.top}>
            <div className={s.rank} role="img" aria-label={`Rank ${rank(lvl.level)}`}><b>{rank(lvl.level)}</b></div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <p className={s.name}>THE BUILDER</p>
              <p className={s.sub} style={{ fontVariantNumeric: 'tabular-nums' }}>Level {lvl.level} · {lvl.into} / {lvl.per} XP · Streak {streak.current} (best {streak.best})</p>
              <div className={s.bar} role="progressbar" aria-label={`Progress to level ${lvl.level + 1}`} aria-valuemin={0} aria-valuemax={lvl.per} aria-valuenow={lvl.into}>
                <i style={{ width: `${(lvl.into / lvl.per) * 100}%` }} />
              </div>
            </div>
          </div>
          <dl className={s.stats}>
            {statRows.map(([name, value, week]) => (
              <div key={name}><dt>{name}</dt><dd>{value ?? '–'}{week > 0 && <em>+{week}</em>}</dd></div>
            ))}
          </dl>
          <p className={s.sub} style={{ marginTop: 8, fontVariantNumeric: 'tabular-nums' }}>{xp.toLocaleString('en-US')} XP in total · {longDate(today)}</p>
        </section>

        <section className={s.win} aria-label={isToday ? 'Daily quest' : `Quests for ${longDate(date)}`}>
          <div className={s.row}>
            <p className={s.tag}>{isToday ? 'Daily quest · resets at midnight' : longDate(date)}</p>
            <span className={s.num} aria-label={`${doneCount} of ${asked.length} quests done`}>{doneCount} / {asked.length}</span>
          </div>
          {isToday && lead && (
            <p className={s.lead}>
              <span className={s.label} style={{ marginBottom: 2 }}>Today&apos;s priority{lead.from === addDays(today, -1) ? '' : ` · set ${shortDate(lead.from)}`}</span>
              {lead.text}
            </p>
          )}
          {!isToday && (
            <button type="button" onClick={() => setPicked(null)} className={s.link} style={{ marginTop: 4 }}>
              <RotateCcw size={14} aria-hidden="true" /> Back to today
            </button>
          )}
          <ul className={`${s.list} ${rest ? s.dim : ''}`}>
            {asked.map((q) => q.id === TRAIN_ID ? (
              <TrainRow
                key={`${date}:${q.id}:${day?.entries[q.id]?.status ?? ''}:${JSON.stringify(day?.body ?? null)}`}
                quest={q}
                entry={day?.entries[q.id]}
                body={day?.body}
                days={days}
                date={date}
                busy={busy.has('body') || busy.has(q.id) || rest}
                save={(b) => send({ type: 'body', date, ...b })}
                skip={(reason) => send({ type: 'skip', date, questId: q.id, reason })}
                undo={() => send({ type: 'undo', date, questId: q.id })}
              />
            ) : q.id === FOCUS_ID ? (
              <FocusRow
                key={`${date}:${q.id}:${day?.entries[q.id]?.status ?? ''}`}
                quest={q}
                entry={day?.entries[q.id]}
                flagship={settings.flagship}
                sessions={day?.focus ?? []}
                total={focusTotal(days)}
                busy={busy.has('focus') || busy.has(q.id) || rest}
                add={(minutes, text) => send({ type: 'focus', date, id: crypto.randomUUID(), minutes, text })}
                remove={(id) => send({ type: 'focus-remove', date, id })}
                skip={(reason) => send({ type: 'skip', date, questId: q.id, reason })}
                undo={() => send({ type: 'undo', date, questId: q.id })}
              />
            ) : q.id === PLAN_ID ? (
              <PlanRow
                key={`${date}:${q.id}:${day?.entries[q.id]?.status ?? ''}:${day?.plan ?? ''}`}
                quest={q}
                entry={day?.entries[q.id]}
                plan={day?.plan}
                busy={busy.has('plan') || busy.has(q.id) || rest}
                save={(text) => send({ type: 'plan', date, text })}
                skip={(reason) => send({ type: 'skip', date, questId: q.id, reason })}
                undo={() => send({ type: 'undo', date, questId: q.id })}
              />
            ) : q.id === REACH_ID ? (
              <ReachRow
                key={`${date}:${q.id}:${day?.entries[q.id]?.status ?? ''}`}
                quest={q}
                entry={day?.entries[q.id]}
                list={day?.outreach ?? []}
                sent={outreachCount(days)}
                leads={counts.all.opportunity}
                busy={busy.has('outreach') || busy.has(q.id) || rest}
                add={(text) => send({ type: 'outreach', date, id: crypto.randomUUID(), text })}
                remove={(id) => send({ type: 'outreach-remove', date, id })}
                skip={(reason) => send({ type: 'skip', date, questId: q.id, reason })}
                undo={() => send({ type: 'undo', date, questId: q.id })}
              />
            ) : (
              <QuestRow
                key={`${date}:${q.id}`}
                quest={q}
                entry={day?.entries[q.id]}
                flagship={settings.flagship}
                busy={busy.has(q.id) || rest}
                act={(a) => send({ ...a, date, questId: q.id } as Action)}
              />
            ))}
          </ul>
          <p className={`${s.warn} ${rest || open.length === 0 ? s.ok : ''}`}>
            {rest ? 'Planned rest day. Your streak is safe.'
              : asked.length === 0 ? 'Nothing asked for on this day.'
              : open.length === 0 ? (doneCount ? `Daily quest complete. +${dayXp(day)} XP.` : 'Everything excused.')
              : isToday ? (streak.current > 0 ? `Incomplete at midnight: streak of ${streak.current} resets to 0.` : `Next: ${open[0].title}.`)
              : `${open.length} not recorded.`}
          </p>
          <button type="button" aria-pressed={rest} onClick={() => send({ type: 'rest', date, on: !rest })} className={s.btn} style={{ marginTop: 10 }}>
            <Moon size={16} aria-hidden="true" /> {rest ? 'Cancel rest day' : 'Make this a rest day'}
          </button>
        </section>
      </div>

      <div className={s.col}>
        <section className={s.win} aria-label="Results">
          <p className={s.tag}>Results · tap + to log one</p>
          <ul className={s.list}>
            {OUTCOME_TYPES.map((kind) => (
              <ResultRow
                key={kind}
                kind={kind}
                total={counts.all[kind]}
                week={counts.week[kind]}
                recent={outcomes.filter((o) => o.type === kind).slice(-5).reverse()}
                today={today}
                projects={projects}
                busy={busy.has(`o:${kind}`)}
                log={logOutcome}
                remove={removeOutcome}
              />
            ))}
          </ul>
        </section>

        {gate && (
          <section className={s.win} aria-label="This month's gate">
            <div className={s.row}>
              <p className={s.tag}>Gate · {monthName(today)}</p>
              <span className={`${s.sub} ${s.num}`}>{left === 0 ? 'Last day' : `${left} day${left === 1 ? '' : 's'} left`}</span>
            </div>
            <div className={s.row} style={{ marginTop: 4 }}>
              <p className={s.big}>{gate.title}</p>
              <span className={s.num}>{Math.min(gateHave, gate.target)} / {gate.target}</span>
            </div>
            <div className={s.hp} role="progressbar" aria-label="Gate remaining" aria-valuemin={0} aria-valuemax={gate.target} aria-valuenow={Math.max(0, gate.target - gateHave)}>
              <i style={{ width: `${Math.max(0, 1 - gateHave / gate.target) * 100}%` }} />
            </div>
            <p className={`${s.warn} ${gateHave >= gate.target ? s.ok : ''}`}>{gateHave >= gate.target ? 'Gate cleared.' : `Only a logged ${OUTCOMES[gate.type].one.toLowerCase()} breaks it.`}</p>
          </section>
        )}

        <Mission income={settings.income} save={saveIncome} />
      </div>

      <section className={`${s.win} ${s.wide}`} aria-label="Last 14 days">
        <div className={s.row}>
          <p className={s.tag}>Last 14 days</p>
          <span className={s.sub}>Tap a day to correct it</span>
        </div>
        <ol className={s.strip}>
          {strip.map((d) => {
            const rec = days.find((x) => x.date === d);
            const st = dayState(quests, rec, d);
            const n = scheduled(quests, d).filter((q) => rec?.entries[q.id]?.status === 'done').length;
            const of = scheduled(quests, d).length;
            const label = st === 'full' ? 'all quests done' : st === 'rest' ? 'rest day' : `${n} of ${of} done`;
            return (
              <li key={d}>
                <button
                  type="button"
                  aria-label={`${longDate(d)}: ${label}`}
                  aria-current={d === date ? 'date' : undefined}
                  title={`${longDate(d)}: ${label}`}
                  onClick={() => setPicked(d === today ? null : d)}
                  className={s.dayBtn}
                >
                  <span>{new Date(`${d}T12:00:00Z`).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'narrow' })}</span>
                  <span className={`${s.cell} ${st === 'full' ? s.cellFull : st === 'rest' ? s.cellRest : ''}`}>
                    {st === 'full' ? <Check size={15} strokeWidth={3.5} aria-hidden="true" /> : st === 'rest' ? <Moon size={12} aria-hidden="true" /> : n}
                  </span>
                  <span className={s.num}>{Number(d.slice(8))}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
