// File: src/components/museum/Doors.tsx
// Purpose: The museum's loading screen: its front doors. Two concrete
// doors, closed, with the name set across them as it is on the lobby wall.
// A seam of light between them climbs from the floor as the museum loads
// (the seam is the progress bar). The doors are in the page's own HTML and
// the seam starts to climb at once, in CSS, before any script has run: it
// creeps a quarter of the way up on its own, and the real progress takes
// over when it passes that. When the museum is ready the doors swing
// inward onto the lobby itself, already drawn behind them. The home page
// sends visitors in through a door; this is the other side of it.
// Styles: globals.css (.museum-doors). With reduced motion the doors fade.
'use client';
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Orbitron } from 'next/font/google';

const orbitron = Orbitron({ subsets: ['latin'], weight: ['900'] });

// How long the doors take to swing clear, after which they are taken away
const SWING_MS = 1700;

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
  if (gone) return null;

  const p = failed ? 0 : Math.min(1, Math.max(0, progress));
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
      {!failed && <div className="museum-doors-seam museum-doors-creep" aria-hidden="true" />}
      {!failed && <div className="museum-doors-seam" aria-hidden="true" />}
      <div className="museum-doors-note">
        <p>{failed ? 'This browser can’t open the museum' : 'Opening the museum'}</p>
        {failed && <Link href="/">Go to the classic site</Link>}
      </div>
    </div>
  );
}
