// File: src/components/museum/Sound.tsx
// Purpose: Music for the walk. An experiment: one looping track, played
// from speakers in the rooms and heard from where you stand (acoustics.ts),
// with a button in the top bar to turn it on and off. It starts off: a
// visitor who has never chosen is asked once, at the first stop, and the
// answer is remembered. For someone who chose sound before, browsers only
// let it start after they have touched the page, so it tries on arrival
// (which works when they came in through the door on the home page) and
// otherwise waits for the first tap, click or key.
//   ?flat  plays the track as it is, with no rooms, to compare
'use client';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { acousticsTable, createRoomSound, hearing, measureReverbs, type RoomSound } from './acoustics';

// "Vibing Over Venus" Kevin MacLeod (incompetech.com)
// Licensed under Creative Commons: By Attribution 4.0
// http://creativecommons.org/licenses/by/4.0/
// The licence asks for that credit where visitors can see it: MusicCredit
const TRACK = '/media/museum/vibing-over-venus.mp3';
const TRACK_NAME = 'Vibing Over Venus, Kevin MacLeod';
// The recording is a quiet one, so it is turned up to sit where a
// louder master would
const LEVEL = 1.9;
const PREF_KEY = 'museum:sound';

type Ear = [number, number, number, number, number, number];

export function MusicCredit({ className = '' }: { className?: string }) {
  const link = 'underline decoration-white/30 hover:decoration-white';
  return (
    <p className={className}>
      Music: “Vibing Over Venus” by{' '}
      <a href="https://incompetech.com" target="_blank" rel="noopener noreferrer" className={link}>Kevin MacLeod</a>
      {' '}(incompetech.com),{' '}
      <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer" className={link}>CC BY 4.0</a>
    </p>
  );
}

export function MuseumSound({ ear, invite = false, className = '' }: {
  ear: () => Ear | null;
  // A good moment to ask: the museum is open and the visitor is at the door
  invite?: boolean;
  className?: string;
}) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const room = useRef<RoomSound | null>(null);
  const pausing = useRef(0);
  const earRef = useRef(ear);
  useEffect(() => { earRef.current = ear; }, [ear]);
  // What the visitor wants, and whether it is actually sounding
  const [wanted, setWanted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const wantedRef = useRef(false);
  // Nobody has answered yet on this browser
  const [undecided, setUndecided] = useState(false);

  const start = useCallback(async () => {
    if (!wantedRef.current || document.hidden) return false;
    let el = audio.current;
    if (!el) {
      el = new Audio(TRACK);
      el.loop = true;
      el.preload = 'auto';
      el.addEventListener('playing', () => setPlaying(true));
      el.addEventListener('pause', () => setPlaying(false));
      audio.current = el;
      // From here on the element is only heard through the rooms
      const query = new URLSearchParams(window.location.search);
      room.current = createRoomSound(el, query.has('flat'));
      if (query.has('bake')) {
        (window as unknown as { __museumSound?: unknown }).__museumSound = {
          debug: () => room.current?.debug(), table: acousticsTable, measure: measureReverbs, hearing,
        };
      }
    }
    window.clearTimeout(pausing.current);
    try {
      if (el.paused) await el.play();
      // The track can be allowed to play while the sound engine is still
      // held back: only count it as started once it can be heard
      if (!(await room.current?.resume())) return false;
      room.current?.level(LEVEL, 1800);
      return true;
    } catch {
      return false; // not allowed yet: the first touch will try again
    }
  }, []);

  const stop = useCallback((ms = 450) => {
    const el = audio.current;
    if (!el || el.paused) return;
    room.current?.level(0, ms);
    window.clearTimeout(pausing.current);
    pausing.current = window.setTimeout(() => el.pause(), ms + 40);
  }, []);

  useEffect(() => {
    try {
      const pref = localStorage.getItem(PREF_KEY);
      if (pref === 'on') {
        wantedRef.current = true;
        setWanted(true);
      } else if (pref !== 'off') {
        setUndecided(true);
      }
    } catch {
      setUndecided(true); // no storage: ask, and it stays off unless they say yes
    }

    const unlock = () => { void start().then((ok) => { if (ok) release(); }); };
    const events = ['pointerdown', 'keydown', 'touchend'] as const;
    const release = () => events.forEach((e) => window.removeEventListener(e, unlock));
    events.forEach((e) => window.addEventListener(e, unlock, { passive: true }));
    void start().then((ok) => { if (ok) release(); });

    // Quiet in a background tab, back when they return
    const onVisibility = () => { if (document.hidden) stop(200); else void start(); };
    document.addEventListener('visibilitychange', onVisibility);

    // The listener walks with the camera
    let frame = 0;
    const follow = () => {
      frame = requestAnimationFrame(follow);
      const at = room.current && earRef.current();
      if (at) room.current?.hear(at);
    };
    frame = requestAnimationFrame(follow);

    return () => {
      release();
      document.removeEventListener('visibilitychange', onVisibility);
      cancelAnimationFrame(frame);
      window.clearTimeout(pausing.current);
      const el = audio.current;
      audio.current = null;
      room.current?.dispose();
      room.current = null;
      if (el) {
        el.pause();
        el.removeAttribute('src');
        el.load();
      }
    };
  }, [start, stop]);

  const choose = (next: boolean) => {
    wantedRef.current = next;
    setWanted(next);
    setUndecided(false);
    try { localStorage.setItem(PREF_KEY, next ? 'on' : 'off'); } catch { /* not remembered */ }
    if (next) void start();
    else stop();
  };
  const toggle = () => choose(!wantedRef.current);

  const on = wanted && playing;
  return (
    <>
      {invite && undecided && (
        <div
          role="region"
          aria-label="Sound"
          className="fixed top-16 right-4 sm:right-6 z-20 w-64 rounded-2xl bg-black/75 backdrop-blur p-4 text-white shadow-2xl animate-[museumIn_.5s_ease-out]"
        >
          <p className="flex items-center gap-2 text-sm font-semibold">
            <Volume2 className="w-4 h-4" aria-hidden="true" />
            Walk with sound?
          </p>
          <p className="mt-1.5 text-[13px] leading-snug text-white/75">
            The music is spatial: it plays from speakers in each room, and every room has its own echo as you walk through. Best with headphones.
          </p>
          <div className="mt-3 flex gap-2">
            <button
              onClick={() => choose(true)}
              data-track="Museum sound prompt: play"
              className="rounded-full bg-white text-black px-4 py-1.5 text-sm font-medium hover:bg-white/85"
            >
              Play music
            </button>
            <button
              onClick={() => choose(false)}
              data-track="Museum sound prompt: not now"
              className="rounded-full border border-white/40 px-4 py-1.5 text-sm hover:bg-white/10"
            >
              Not now
            </button>
          </div>
        </div>
      )}
    <button
      onClick={toggle}
      aria-pressed={wanted}
      aria-label={wanted ? 'Turn the music off' : 'Turn the music on'}
      title={wanted ? `Playing: ${TRACK_NAME}` : 'Music off'}
      data-track={wanted ? 'Museum sound: off' : 'Museum sound: on'}
      className={`rounded-full bg-black/55 backdrop-blur p-2 text-white hover:bg-black/70 ${className}`}
    >
      {on ? <Volume2 className="w-4 h-4" /> : <VolumeX className={`w-4 h-4 ${wanted ? 'opacity-60' : ''}`} />}
    </button>
    </>
  );
}
