// File: src/components/museum/Doors.tsx
// Purpose: The museum's loading screen: its front doors. Two concrete
// doors, closed, with the name set across them as it is on the lobby wall.
// A seam of light between them climbs from the floor as the museum loads
// (the seam is the progress bar). The doors are in the page's own HTML and
// the seam starts to climb at once, in CSS, before any script has run: it
// creeps a quarter of the way up quickly, then keeps inching. The seam
// never stands still: files arrive in lumps (one large model can take many
// seconds with nothing to count), so between them it keeps climbing a
// little at a time toward a ceiling just short of the top, and jumps ahead
// whenever the real progress passes it. When the museum is ready the doors swing
// inward onto the lobby itself, already drawn behind them. The home page
// sends visitors in through a door; this is the other side of it.
// Styles: globals.css (.museum-doors). With reduced motion the doors fade.
'use client';
import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Orbitron } from 'next/font/google';

const orbitron = Orbitron({ subsets: ['latin'], weight: ['900'] });

// How long the doors take to swing clear, after which they are taken away
const SWING_MS = 1700;
// The seam's own climb while nothing is arriving: each second it covers a
// small share of what is left below the ceiling, so it slows but never
// stops. Measured by the clock, not by ticks: a page busy building the
// museum runs its timers late, and the seam makes the distance up
const TICK_MS = 250;
const CEILING = 0.96;
const INCH = 0.02; // of the distance left, per second
const CHASE = 1.5; // of the gap to the real progress, per second

export type DoorsState = {
  progress: number; // 0 to 1
  ready: boolean; // everything the lobby needs has arrived
  failed: boolean;
};

export function MuseumDoors({ progress, ready, failed }: DoorsState) {
  // Once they start to open they finish: a late file never shuts them again
  const [opening, setOpening] = useState(false);
  const [gone, setGone] = useState(false);
  if (ready && !failed && !opening) setOpening(true);
  useEffect(() => {
    if (!opening) return;
    const done = window.setTimeout(() => setGone(true), SWING_MS);
    return () => window.clearTimeout(done);
  }, [opening]);

  // What the seam shows: it chases the real progress, and inches on by
  // itself when that has not moved. It starts from wherever the CSS creep
  // has reached, so the two never part
  const real = useRef(0);
  const creep = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  useEffect(() => { real.current = Math.min(1, Math.max(0, progress)); }, [progress]);
  useEffect(() => {
    if (failed || opening) return;
    let then = performance.now();
    const tick = window.setInterval(() => {
      const now = performance.now(), dt = (now - then) / 1000;
      then = now;
      const share = (rate: number) => 1 - Math.exp(-rate * dt);
      const el = creep.current;
      const crept = el?.parentElement ? el.offsetHeight / Math.max(1, el.parentElement.offsetHeight) : 0;
      setShown((was) => {
        const v = Math.max(was, crept);
        const inch = Math.max(0, CEILING - v) * share(INCH);
        const chase = Math.max(0, real.current - v) * share(CHASE);
        return Math.min(1, v + Math.max(inch, chase));
      });
    }, TICK_MS);
    return () => window.clearInterval(tick);
  }, [failed, opening]);
  if (gone) return null;

  const p = failed ? 0 : shown;
  return (
    <div
      className={`museum-doors ${opening ? 'is-open' : ''}`}
      style={{ '--p': p } as React.CSSProperties}
      role="status"
      aria-live="polite"
    >
      {(['l', 'r'] as const).map((side) => (
        <div key={side} className={`museum-doors-leaf museum-doors-${side}`} aria-hidden="true">
          <span className={orbitron.className}>SeanMunley</span>
        </div>
      ))}
      {!failed && <div ref={creep} className="museum-doors-seam museum-doors-creep" aria-hidden="true" />}
      {!failed && <div className="museum-doors-seam" aria-hidden="true" />}
      <div className="museum-doors-note">
        <p>{failed ? 'This browser can’t open the museum' : 'Opening the museum'}</p>
        {failed && <Link href="/">Go to the classic site</Link>}
      </div>
    </div>
  );
}
