// Run with: npm test
import { describe, expect, it } from 'vitest';
import { byStage, counts, isId, isLink, onlyLink, type Position } from './types';

const pos = (id: string, status: Position['status'], score?: number, addedOn = 0): Position => ({
  id, company: '', title: '', location: '', pay: '', url: '', posting: '', status, notes: '', source: 'pasted', addedOn,
  ...(score === undefined ? {} : { fit: { score, verdict: '', strengths: [], gaps: [], flags: [], angle: '', at: 0 } }),
});

describe('job search', () => {
  it('accepts only http links, and spots a paste that is nothing but one', () => {
    expect(isLink('https://boards.greenhouse.io/acme/jobs/1')).toBe(true);
    expect(isLink('javascript:alert(1)')).toBe(false);
    expect(isLink('not a link')).toBe(false);
    expect(onlyLink('  https://jobs.lever.co/acme/1\n')).toBe('https://jobs.lever.co/acme/1');
    expect(onlyLink('Engineer at Acme https://acme.com/jobs/1')).toBeNull();
    expect(onlyLink('Senior Engineer')).toBeNull();
  });
  it('accepts only ids the browser could have made', () => {
    expect(isId('3f2a9c1e-aaaa-bbbb')).toBe(true);
    expect(isId('short')).toBe(false);
    expect(isId('../../owner')).toBe(false);
  });
  it('lists the furthest along first, then the best match, then the newest', () => {
    const list = [pos('a', 'new', 90), pos('b', 'closed', 99), pos('c', 'applied', 50), pos('d', 'new'), pos('e', 'interview'), pos('f', 'new', 90, 5)];
    expect([...list].sort(byStage).map((p) => p.id).join('')).toBe('ecfadb');
  });
  it('counts what is open, applied to and in interviews', () => {
    expect(counts([pos('a', 'new'), pos('b', 'applied'), pos('c', 'interview'), pos('d', 'offer'), pos('e', 'closed')])).toEqual({ open: 4, applied: 3, interviewing: 2 });
  });
});
