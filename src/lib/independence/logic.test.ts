// Run with: npm test
import { describe, expect, it } from 'vitest';
import { incomeProgress, bodyRecords, lifted, est1rm, focusMinutes, focusTotal, outreachCount, priority, daysLeftInMonth, outcomeXp, rank, stats, tally, weekStart, addDays, dayState, dayXp, isDate, level, localDate, scheduled, streaks, totalXp, weekday, type Day, type Outcome, type QuestDef } from './logic';

const quest = (id: string, xp: number, extra: Partial<QuestDef> = {}): QuestDef => ({
  id, title: id, criterion: '', xp, days: null, order: 0, createdOn: '2026-12-01', archivedOn: null, ...extra,
});
const QUESTS = [quest('a', 30), quest('b', 20)];
const done = (xp: number) => ({ status: 'done' as const, title: '', xp, at: 0 });
const skipped = { status: 'skipped' as const, title: '', xp: 0, at: 0, reason: 'travel' };
const day = (date: string, entries: Day['entries'], rest = false): Day => ({ date, rest, entries });
const full = (date: string) => day(date, { a: done(30), b: done(20) });

describe('local dates', () => {
  it('turns over at local midnight, not UTC', () => {
    expect(localDate(new Date('2026-12-07T04:59:00Z'), 'America/New_York')).toBe('2026-12-06');
    expect(localDate(new Date('2026-12-07T05:00:00Z'), 'America/New_York')).toBe('2026-12-07');
  });
  it('follows daylight saving in both directions', () => {
    // spring forward, 14 March 2027: midnight is 05:00Z before and 04:00Z after
    expect(localDate(new Date('2027-03-14T04:30:00Z'), 'America/New_York')).toBe('2027-03-13');
    expect(localDate(new Date('2027-03-15T04:30:00Z'), 'America/New_York')).toBe('2027-03-15');
    // fall back, 7 November 2027
    expect(localDate(new Date('2027-11-07T04:30:00Z'), 'America/New_York')).toBe('2027-11-07');
    expect(localDate(new Date('2027-11-08T04:30:00Z'), 'America/New_York')).toBe('2027-11-07');
  });
  it('adds days across months, years and clock changes', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-14', 1)).toBe('2027-03-15');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
    expect(weekday('2026-12-06')).toBe(0); // a Sunday
  });
  it('accepts only real dates', () => {
    expect(isDate('2026-12-06')).toBe(true);
    expect(isDate('2026-02-30')).toBe(false);
    expect(isDate('2026-12-6')).toBe(false);
    expect(isDate(20261206)).toBe(false);
  });
});

describe('scheduled quests', () => {
  it('leaves out quests not yet created, archived, or on another weekday', () => {
    const quests = [
      quest('later', 10, { createdOn: '2026-12-10' }),
      quest('gone', 10, { archivedOn: '2026-12-05' }),
      quest('weekdays', 10, { days: [1, 2, 3, 4, 5] }),
      quest('always', 10),
    ];
    expect(scheduled(quests, '2026-12-06').map((q) => q.id)).toEqual(['always']); // Sunday
    expect(scheduled(quests, '2026-12-04').map((q) => q.id)).toEqual(['gone', 'weekdays', 'always']);
    expect(scheduled(quests, '2026-12-10').map((q) => q.id)).toEqual(['later', 'weekdays', 'always']);
  });
});

describe('xp and level', () => {
  it('counts only completed quests, at what they earned that day', () => {
    expect(dayXp(day('2026-12-06', { a: done(30), b: skipped }))).toBe(30);
    expect(dayXp(undefined)).toBe(0);
    expect(totalXp([full('2026-12-05'), full('2026-12-06')])).toBe(100);
  });
  it('levels every 500', () => {
    expect(level(0)).toEqual({ level: 1, into: 0, per: 500 });
    expect(level(499).level).toBe(1);
    expect(level(500)).toEqual({ level: 2, into: 0, per: 500 });
    expect(level(1230)).toEqual({ level: 3, into: 230, per: 500 });
  });
});

describe('income', () => {
  it('measures the estimate against the target, in cents', () => {
    const p = incomeProgress({ base: 10_000_000, target: 25_000_000, estimate: 12_500_000, asOf: '2026-12-06' });
    expect(p).toEqual({ share: 0.5, gap: 12_500_000, base: 0.4 });
  });
  it('never runs past the target or below nothing', () => {
    expect(incomeProgress({ base: 0, target: 100, estimate: 250, asOf: '' })).toEqual({ share: 1, gap: 0, base: 0 });
    expect(incomeProgress({ base: 0, target: 0, estimate: 5, asOf: '' }).share).toBe(0);
  });
});

describe('day state', () => {
  it('is full when everything asked for is done, with skips excused', () => {
    expect(dayState(QUESTS, full('2026-12-06'), '2026-12-06')).toBe('full');
    expect(dayState(QUESTS, day('2026-12-06', { a: done(30), b: skipped }), '2026-12-06')).toBe('full');
  });
  it('is open while anything is neither done nor skipped', () => {
    expect(dayState(QUESTS, day('2026-12-06', { a: done(30) }), '2026-12-06')).toBe('open');
    expect(dayState(QUESTS, undefined, '2026-12-06')).toBe('open');
  });
  it('is rest on a planned rest day or when everything was skipped', () => {
    expect(dayState(QUESTS, day('2026-12-06', {}, true), '2026-12-06')).toBe('rest');
    expect(dayState(QUESTS, day('2026-12-06', { a: skipped, b: skipped }), '2026-12-06')).toBe('rest');
  });
});

describe('streaks', () => {
  it('counts full days in a row and is not broken by today being unfinished', () => {
    const days = [full('2026-12-04'), full('2026-12-05')];
    expect(streaks(QUESTS, days, '2026-12-04', '2026-12-06')).toEqual({ current: 2, best: 2 });
  });
  it('a rest day keeps the streak without adding to it', () => {
    const days = [full('2026-12-03'), day('2026-12-04', {}, true), full('2026-12-05')];
    expect(streaks(QUESTS, days, '2026-12-03', '2026-12-05')).toEqual({ current: 2, best: 2 });
  });
  it('a missed day ends the streak but the best is kept', () => {
    const days = [full('2026-12-01'), full('2026-12-02'), full('2026-12-03'), full('2026-12-05')];
    expect(streaks(QUESTS, days, '2026-12-01', '2026-12-05')).toEqual({ current: 1, best: 3 });
  });
  it('is zero before anything is done', () => {
    expect(streaks(QUESTS, [], '2026-12-06', '2026-12-06')).toEqual({ current: 0, best: 0 });
  });
});

describe('outcomes', () => {
  const o = (type: Outcome['type'], date: string, qty = 1, xp = 0): Outcome => ({ id: `${type}${date}${qty}`, type, date, qty, xp, at: 0 });
  const LOG = [o('opportunity', '2026-11-30', 2, 50), o('opportunity', '2026-12-07', 1, 25), o('opportunity', '2026-12-09', 3, 75), o('customer', '2026-12-06', 1, 150), o('release', '2026-12-08', 1, 50)];
  it('weeks start on Monday', () => {
    expect(weekStart('2026-12-07')).toBe('2026-12-07'); // a Monday
    expect(weekStart('2026-12-13')).toBe('2026-12-07'); // the Sunday after
    expect(weekStart('2027-01-01')).toBe('2026-12-28'); // across the year
  });
  it('counts by type for all time, this week and this month', () => {
    const t = tally(LOG, '2026-12-09');
    expect(t.all.opportunity).toBe(6);
    expect(t.week.opportunity).toBe(4); // the 7th and the 9th; the 30th was last month's week
    expect(t.month.opportunity).toBe(4);
    expect(t.week.customer).toBe(0); // Sunday the 6th belongs to the week before
    expect(t.month.customer).toBe(1);
    expect(t.all.interview).toBe(0);
  });
  it('adds up the XP each record earned', () => {
    expect(outcomeXp(LOG)).toBe(350);
    expect(outcomeXp([])).toBe(0);
  });
  it('ranks by level', () => {
    expect([1, 2, 3, 5, 6, 10, 15, 25, 90].map(rank).join('')).toBe('EEDDCBASS');
  });
  it('builds the stats from records only', () => {
    const days = [day('2026-12-05', { flagship: done(30), activity: done(20) }), full('2026-12-06')];
    const s = stats(QUESTS, days, LOG, { base: 100, target: 200, estimate: 125, asOf: '' }, '2026-12-09');
    expect(s).toEqual({ revenue: 1, reach: 6, craft: 2, health: 1, discipline: 1, freedom: 25 });
    expect(stats(QUESTS, [], [], undefined, '2026-12-09').freedom).toBeNull();
  });
  it('counts the days left in a month', () => {
    expect(daysLeftInMonth('2026-12-07')).toBe(24);
    expect(daysLeftInMonth('2027-02-28')).toBe(0);
  });
});

describe('focus and plan', () => {
  const blank = (date: string, extra: Partial<Day> = {}): Day => ({ date, rest: false, entries: {}, ...extra });
  const ses = (minutes: number) => ({ id: `s${minutes}`, minutes, at: 0 });
  it('adds up a day of sessions, and all days', () => {
    const a = blank('2026-12-01', { focus: [ses(45), ses(50)] });
    const legacy = blank('2026-12-02', { entries: { flagship: { ...done(30), minutes: 120 } } });
    const none = blank('2026-12-03', { entries: { flagship: done(30) } });
    expect(focusMinutes(a)).toBe(95);
    expect(focusMinutes(undefined)).toBe(0);
    expect(focusTotal([a, legacy, none])).toBe(215);
  });
  it('takes the latest plan written before the date as its priority', () => {
    const days = [blank('2026-12-01', { plan: 'old' }), blank('2026-12-04', { plan: 'ship pricing' }), blank('2026-12-05'), blank('2026-12-06', { plan: 'for the 7th' })];
    expect(priority(days, '2026-12-06')).toEqual({ text: 'ship pricing', from: '2026-12-04' });
    expect(priority(days, '2026-12-07')).toEqual({ text: 'for the 7th', from: '2026-12-06' });
    expect(priority(days, '2026-12-01')).toBeNull();
  });
});

describe('body', () => {
  const b = (date: string, body: Day['body']): Day => ({ date, rest: false, entries: {}, body });
  it('keeps the best of each lift and the first and latest weight', () => {
    const r = bodyRecords([
      b('2026-12-03', { weight: 204, pullups: 8, pushups: 30, deadLb: 225, deadReps: 5, hang: 61 }),
      b('2026-12-01', { weight: 206.4, pullups: 6, pushups: 34 }),
      b('2026-12-02', { pullups: 8, deadLb: 205, deadReps: 10, hang: 75 }),
      b('2026-12-04', {}),
    ]);
    expect(r.pullups).toEqual({ value: 8, date: '2026-12-02' }); // the first day it was reached
    expect(r.pushups).toEqual({ value: 34, date: '2026-12-01' });
    expect(r.hang).toEqual({ value: 75, date: '2026-12-02' });
    expect(lifted({ hang: 40 })).toBe(true);
    expect(lifted({ weight: 200 })).toBe(false);
    expect(r.dead).toMatchObject({ lb: 205, reps: 10, date: '2026-12-02' }); // 273 est beats 225 x 5 = 262
    expect(r.first).toEqual({ value: 206.4, date: '2026-12-01' });
    expect(r.latest).toEqual({ value: 204, date: '2026-12-03' });
  });
  it('counts every outreach across days', () => {
    const r = (id: string) => ({ id, text: 'x', at: 0 });
    expect(outreachCount([{ date: '2026-12-01', rest: false, entries: {}, outreach: [r('a'), r('b')] }, b('2026-12-02', {}), { date: '2026-12-03', rest: false, entries: {}, outreach: [r('c')] }])).toBe(3);
    expect(outreachCount([])).toBe(0);
  });
  it('is empty before anything is logged', () => {
    expect(bodyRecords([])).toEqual({ pullups: null, pushups: null, hang: null, dead: null, first: null, latest: null });
    expect(est1rm(200, 0)).toBe(200);
  });
});
