'use client';
// File: src/components/deck/MeCard.tsx
// Purpose: Card 00, the one rare card in the deck. The portrait is the 3D
// bust from the home page: it turns to whatever the visitor points at, watches
// cards being dealt, and stands a little proud of the card so the head clears
// the top edge when the card tilts. Clicking turns it over to the stat sheet
// and the links. On a phone it sits small in the hero; a tap picks it up to
// full size, where a finger tilts it and it turns over the same way.

/* eslint-disable @next/next/no-img-element -- the flat photo is only the
   stand-in until the 3D bust loads */

import React, { useEffect, useRef, useState } from 'react';
import { Bot, FileText, Github, Linkedin, RotateCcw, ShieldCheck } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useDeferredMount } from '@/hooks/useDeferredMount';
import type { PortraitGaze } from '@/components/ui/LivingPortrait';
import styles from './deck.module.css';

// three.js loads once the page is idle; the flat photo stands in until then
const CardBust = dynamic(() => import('./CardBust'), { ssr: false });

export interface MeStat { value: string; label: string }

interface MeCardProps {
  gaze: React.MutableRefObject<PortraitGaze | null>;
  stats: MeStat[];
  onModal: (name: 'resume' | 'skills' | 'ai') => void;
}

export function MeCard({ gaze, stats, onModal }: MeCardProps) {
  const card = useRef<HTMLDivElement>(null);
  const bustSlot = useRef<HTMLDivElement>(null);
  const bustOn = useDeferredMount(bustSlot);
  const [flipped, setFlipped] = useState(false);
  // Wide screens show the card full size in the hero. On phones it is small
  // until tapped, then `big` holds it up in the middle of the screen
  const [roomy, setRoomy] = useState(false);
  const [big, setBig] = useState(false);
  const bigRef = useRef(false);
  // Face down, the card holds nearly still so its links stay where they are
  const turnedRef = useRef(false);

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 761px)');
    const sync = () => { setRoomy(wide.matches); if (wide.matches) setBig(false); };
    sync();
    wide.addEventListener('change', sync);
    return () => wide.removeEventListener('change', sync);
  }, []);

  // Leans toward the pointer like every other card; most when it is under it
  useEffect(() => {
    const el = card.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let rx = 0, ry = 0, h = 0, mx = 0.5, my = 0.5;
    let trx = 0, tryy = 0, th = 0, tmx = 0.5, tmy = 0.5;
    let raf = 0;
    const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
    const frame = () => {
      raf = 0;
      rx += (trx - rx) * 0.14; ry += (tryy - ry) * 0.14; h += (th - h) * 0.16;
      mx += (tmx - mx) * 0.2; my += (tmy - my) * 0.2;
      el.style.setProperty('--rx', rx.toFixed(2));
      el.style.setProperty('--ry', ry.toFixed(2));
      el.style.setProperty('--h', h.toFixed(3));
      el.style.setProperty('--mx', mx.toFixed(3));
      el.style.setProperty('--my', my.toFixed(3));
      if (Math.abs(trx - rx) + Math.abs(tryy - ry) + Math.abs(th - h) > 0.01) raf = requestAnimationFrame(frame);
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        // A finger steers the head anywhere, and the card only while held up
        gaze.current = { x: e.clientX, y: e.clientY, until: performance.now() + 1400 };
        if (!bigRef.current) return;
      }
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) / r.width;
      const dy = (e.clientY - (r.top + r.height / 2)) / r.height;
      if (Math.abs(dx) <= 0.5 && Math.abs(dy) <= 0.5) {
        const k = turnedRef.current ? 0.18 : 1;
        trx = -dy * 22 * k; tryy = dx * 22 * k; th = 1; tmx = dx + 0.5; tmy = dy + 0.5;
      } else {
        const f = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 3);
        trx = -clamp(dy, -1, 1) * 10 * f; tryy = clamp(dx, -1, 1) * 10 * f; th = 0;
        tmx = clamp(dx + 0.5, 0, 1); tmy = clamp(dy + 0.5, 0, 1);
      }
      if (!raf) raf = requestAnimationFrame(frame);
    };
    const onRest = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      trx = 0; tryy = 0; th = bigRef.current ? 0.35 : 0; tmx = 0.5; tmy = 0.5;
      if (!raf) raf = requestAnimationFrame(frame);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onMove, { passive: true });
    window.addEventListener('pointerup', onRest, { passive: true });
    window.addEventListener('pointercancel', onRest, { passive: true });
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onMove);
      window.removeEventListener('pointerup', onRest);
      window.removeEventListener('pointercancel', onRest);
      cancelAnimationFrame(raf);
    };
  }, [gaze]);

  // Phone: fly the card from its corner of the hero to the middle of the screen
  useEffect(() => {
    bigRef.current = big;
    const el = card.current;
    const home = el?.parentElement;
    if (!el || !home) return;
    if (!big) {
      el.style.removeProperty('--tx'); el.style.removeProperty('--ty'); el.style.removeProperty('--s');
      return;
    }
    const place = () => {
      const r = home.getBoundingClientRect();
      const w = el.offsetWidth, h = el.offsetHeight;
      const s = Math.min(1.12, (window.innerWidth - 48) / w, (window.innerHeight - 150) / h);
      // The card scales about its top right corner, which sits at the hero slot's
      el.style.setProperty('--tx', `${window.innerWidth / 2 - r.right + (w * s) / 2}px`);
      el.style.setProperty('--ty', `${window.innerHeight / 2 - r.top - (h * s) / 2 + 14}px`);
      el.style.setProperty('--s', String(s));
    };
    place();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setBig(false); setFlipped(false); } };
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = 'hidden';
    window.addEventListener('resize', place);
    window.addEventListener('keydown', onKey);
    return () => {
      html.style.overflow = before;
      window.removeEventListener('resize', place);
      window.removeEventListener('keydown', onKey);
    };
  }, [big]);

  const held = roomy || big;
  const turned = flipped && held;
  useEffect(() => { turnedRef.current = turned; }, [turned]);
  const putDown = () => { setBig(false); setFlipped(false); };
  // The modals open over the page, so a held-up card goes back down first
  const openModal = (name: 'resume' | 'skills' | 'ai') => { if (big) putDown(); onModal(name); };

  return (
    <>
    {!roomy && <div className={styles.meShade} data-on={big ? '1' : '0'} onClick={putDown} aria-hidden="true" />}
    {/* The rest of the deck stays on the table; card 00 is the one on top */}
    <div className={styles.meStack} aria-hidden="true"><i /><i /><i /><i /><i /></div>
    <div className={styles.me} ref={card} data-big={big ? '1' : '0'}>
      <div className={styles.meTilt}>
        <div className={styles.meFlip} data-flipped={turned ? '1' : '0'}>
          <div className={styles.meFront} aria-hidden={turned}>
            <div className={styles.meArt}><img src="/profile/sean-2026.jpg" alt="Sean Munley, in glasses and a navy polo" /></div>
            <div className={styles.meFoil} />
            <div className={styles.meGlare} />
            <div className={styles.meInfo}>
              <span className={styles.meNo}>00</span>
              <span className={styles.meName}>Sean Munley</span>
              <span className={styles.meTag}>AI MAESTRO</span>
            </div>
            <button
              type="button"
              className={styles.meTurn}
              tabIndex={turned ? -1 : 0}
              onClick={() => (held ? setFlipped(true) : setBig(true))}
              aria-label={held ? "Turn Sean's card over" : "Pick up Sean's card"}
            >
              <span><RotateCcw aria-hidden="true" />Flip</span>
            </button>
          </div>
          <div className={styles.meBack} aria-hidden={!turned}>
            {/* The whole header turns the card face up again; a missed link below it does nothing */}
            <div className={styles.meBackHead} onClick={() => setFlipped(false)}>
              <div>
                <div className={styles.meTag}>CARD 00 · AI MAESTRO</div>
                <div className={styles.meBackName}>Sean Munley</div>
              </div>
              <button type="button" className={styles.meBackTurn} tabIndex={turned ? 0 : -1} onClick={() => setFlipped(false)} aria-label="Turn the card back">
                <RotateCcw aria-hidden="true" />
              </button>
            </div>
            <dl className={styles.meStats}>
              {stats.map((s) => (<div key={s.label}><dt>{s.label}</dt><dd>{s.value}</dd></div>))}
            </dl>
            <nav className={styles.meLinks} aria-label="About Sean">
              <a href="https://github.com/seanmun" target="_blank" rel="noopener noreferrer" tabIndex={turned ? 0 : -1}><Github aria-hidden="true" />GitHub</a>
              <a href="https://www.linkedin.com/in/sean-munley/" target="_blank" rel="noopener noreferrer" tabIndex={turned ? 0 : -1}><Linkedin aria-hidden="true" />LinkedIn</a>
              <button type="button" tabIndex={turned ? 0 : -1} onClick={() => openModal('resume')}><FileText aria-hidden="true" />Resume</button>
              <button type="button" tabIndex={turned ? 0 : -1} onClick={() => openModal('skills')}><ShieldCheck aria-hidden="true" />Skills</button>
              <button type="button" tabIndex={turned ? 0 : -1} onClick={() => openModal('ai')}><Bot aria-hidden="true" />AI philosophy</button>
            </nav>
          </div>
        </div>
      </div>
      {/* Laid flat over the card; the scene inside follows the card's tilt and flip */}
      {bustOn ? <CardBust className={styles.meBust} card={card} gaze={gaze} /> : <div ref={bustSlot} className="hidden" aria-hidden="true" />}
      {big && (
        <button type="button" className={styles.meDown} onClick={putDown}>Put the card down</button>
      )}
    </div>
    </>
  );
}
