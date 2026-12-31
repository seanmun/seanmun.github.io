'use client';
// File: src/components/deck/CommitYear.tsx
// Purpose: A year of GitHub activity as a wall of small tiles, one per day.
// They turn face up in a wave when scrolled to; hovering or tapping a day
// reads it out above the wall.

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { ContributionYear } from '@/lib/github-calendar';
import styles from './deck.module.css';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const utc = (date: string) => new Date(`${date}T00:00:00Z`);
const longDate = (date: string) => utc(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const plural = (n: number) => `${n.toLocaleString('en-US')} contribution${n === 1 ? '' : 's'}`;

export function CommitYear({ year }: { year: ContributionYear }) {
  const wall = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  const [at, setAt] = useState<number | null>(null);

  // Weeks run Sunday to Saturday; the first one may start part-way through
  const lead = utc(year.days[0].date).getUTCDay();
  const weeks = Math.ceil((lead + year.days.length) / 7);
  const months = useMemo(() => {
    const out: { label: string; week: number }[] = [];
    year.days.forEach((d, i) => {
      if (d.date.endsWith('-01')) out.push({ label: MONTHS[Number(d.date.slice(5, 7)) - 1], week: Math.floor((lead + i) / 7) });
    });
    return out;
  }, [year.days, lead]);

  useEffect(() => {
    const el = wall.current;
    if (!el) return;
    // Where the wall is wider than the screen, start at the most recent weeks
    const scroller = el.parentElement;
    if (scroller) scroller.scrollLeft = scroller.scrollWidth;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const pick = (e: React.PointerEvent) => {
    const i = (e.target as HTMLElement).dataset?.i;
    if (i !== undefined) setAt(Number(i));
  };
  const shown = at !== null ? year.days[at] : null;

  return (
    <section className={styles.year} aria-labelledby="deck-year-title">
      <div className={styles.yearHead}>
        <div>
          <p className={styles.yearKicker}>The last 12 months on GitHub</p>
          <h2 id="deck-year-title" className={styles.yearTitle}>{year.total.toLocaleString('en-US')} contributions</h2>
        </div>
        <dl className={styles.yearStats}>
          <div><dt>Active days</dt><dd>{year.activeDays} of {year.days.length}</dd></div>
          <div><dt>Biggest day</dt><dd>{year.best.count}</dd></div>
        </dl>
      </div>
      <p className={styles.yearRead} aria-live="polite">
        {shown ? <><strong>{plural(shown.count)}</strong> · {longDate(shown.date)}</> : <>Hover or tap a day. The biggest was <strong>{longDate(year.best.date)}</strong>.</>}
      </p>
      <div className={styles.yearScroll}>
        <div className={styles.yearMonths} style={{ '--weeks': weeks } as React.CSSProperties} aria-hidden="true">
          {months.map((m) => <span key={`${m.label}${m.week}`} style={{ gridColumn: m.week + 1 }}>{m.label}</span>)}
        </div>
        <div
          ref={wall}
          className={styles.yearWall}
          data-seen={seen ? '1' : undefined}
          style={{ '--weeks': weeks } as React.CSSProperties}
          onPointerOver={pick}
          onPointerDown={pick}
          onPointerLeave={(e) => { if (e.pointerType === 'mouse') setAt(null); }}
          role="img"
          aria-label={`${plural(year.total)} in the last year, on ${year.activeDays} of ${year.days.length} days. Biggest day: ${year.best.count} on ${longDate(year.best.date)}.`}
        >
          {year.days.map((d, i) => (
            <i
              key={d.date}
              data-i={i}
              data-level={d.level}
              data-on={at === i ? '1' : undefined}
              style={{ gridRow: ((lead + i) % 7) + 1, gridColumn: Math.floor((lead + i) / 7) + 1, '--w': Math.floor((lead + i) / 7) } as React.CSSProperties}
            />
          ))}
        </div>
      </div>
      <div className={styles.yearKey} aria-hidden="true"><span>Less</span>{[0, 1, 2, 3, 4].map((l) => <i key={l} data-level={l} />)}<span>More</span></div>
    </section>
  );
}
