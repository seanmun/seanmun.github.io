// File: src/components/museum/Sound.tsx
// Purpose: Music for the walk. An experiment: one looping track, played
// from speakers in the rooms and heard from where you stand (acoustics.ts),
// with a button in the top bar to turn it off. Browsers only let sound
// start after the visitor has touched the page, so it tries on arrival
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

export function MuseumSound({ ear, className = '' }: { ear: () => Ear | null; className?: string }) {
  const audio = useRef<HTMLAudioElement | null>(null);
  const room = useRef<RoomSound | null>(null);
  const pausing = useRef(0);
  const earRef = useRef(ear);
  useEffect(() => { earRef.current = ear; }, [ear]);
  // What the visitor wants, and whether it is actually sounding
  const [wanted, setWanted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const wantedRef = useRef(true);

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
      if (localStorage.getItem(PREF_KEY) === 'off') {
        wantedRef.current = false;
        setWanted(false);
      }
    } catch {
      // no storage: sound stays on by default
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

  const toggle = () => {
    const next = !wantedRef.current;
    wantedRef.current = next;
    setWanted(next);
    try { localStorage.setItem(PREF_KEY, next ? 'on' : 'off'); } catch { /* not remembered */ }
    if (next) void start();
    else stop();
  };

  const on = wanted && playing;
  return (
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
  );
}
