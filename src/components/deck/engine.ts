// File: src/components/deck/engine.ts
// Purpose: Everything that moves in the Deck reskin. Hand-rolled: the Web
// Animations API carries cards between the table, the pile and the dock, and
// one requestAnimationFrame loop leans them toward the pointer (or, on touch,
// stands each one up as it crosses the middle of the screen).
//
// React renders the cards once and never moves them; this owns their
// transforms from then on and reports back through the callbacks.

import type { Suit } from './deckData';

type Place = 'grid' | 'pile' | 'dock';
interface Pose { x: number; y: number; r: number; s: number }
interface TravelOpts {
  instant?: boolean; delay?: number; dur?: number; arc?: number; spin?: number; stagger?: number; order?: number;
}

interface EngineCard {
  i: number;
  suit: Suit;
  isProject: boolean;
  slot: HTMLElement;
  mover: HTMLElement;
  flip: HTMLElement;
  place: Place;
  pos: number;
  order: number;
  pileIndex: number;
  jitter: number;
  pose: Pose | null;
  anim: Animation | null;
  rx: number; ry: number; h: number; mx: number; my: number;
}

export interface DeckEngineOptions {
  slots: HTMLElement[];
  suits: Suit[];
  isProject: boolean[];
  pileHome: HTMLElement;
  pileDetail: HTMLElement;
  dock: HTMLElement;
  onOpenChange: (index: number | null) => void;
  /** A card is leaving for this point on the table (viewport coordinates). */
  onWatch?: (x: number, y: number) => void;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export class DeckEngine {
  private cards: EngineCard[];
  private mode: 'home' | 'detail' = 'home';
  private filter: Suit | 'all' | 'none' = 'none';
  private current: EngineCard | null = null;
  private busy = false;
  private dead = false;
  private px = -1;
  private py = -1;
  private live = false; // true once a mouse has moved; touch leaves it false
  private raf = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  private o: DeckEngineOptions;

  constructor(options: DeckEngineOptions) {
    this.o = options;
    this.cards = options.slots.map((slot, i) => ({
      i,
      suit: options.suits[i],
      isProject: options.isProject[i],
      slot,
      mover: slot.querySelector<HTMLElement>('[data-mover]')!,
      flip: slot.querySelector<HTMLElement>('[data-flip]')!,
      place: 'pile' as Place,
      pos: i, order: i, pileIndex: i,
      jitter: (Math.random() - 0.5) * 9,
      pose: null, anim: null,
      rx: 0, ry: 0, h: 0, mx: 0.5, my: 0.5,
    }));
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    window.addEventListener('touchstart', this.onTouch, { passive: true });
    window.addEventListener('scroll', this.kick, { passive: true });
    window.addEventListener('resize', this.onResize);
    document.documentElement.addEventListener('pointerleave', this.onLeave);
    // Everything starts face down in the pile, then is dealt
    this.layout({ instant: true });
    this.filter = 'all';
    this.timers.push(setTimeout(() => this.lock(this.layout({ stagger: 85, arc: 120, spin: 10, dur: 820 })), 350));
  }

  destroy() {
    this.dead = true;
    this.timers.forEach(clearTimeout);
    cancelAnimationFrame(this.raf);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('touchstart', this.onTouch);
    window.removeEventListener('scroll', this.kick);
    window.removeEventListener('resize', this.onResize);
    document.documentElement.removeEventListener('pointerleave', this.onLeave);
    document.documentElement.style.overflow = '';
    this.cards.forEach((c) => { c.anim?.cancel(); c.mover.style.transform = ''; });
  }

  // ---------- geometry + travel ----------

  private target(c: EngineCard): Pose {
    const from = c.slot.getBoundingClientRect();
    let to: DOMRect;
    let r = 0;
    let lift = 0;
    if (c.place === 'grid') to = this.cards[c.pos].slot.getBoundingClientRect();
    else if (c.place === 'dock') to = this.o.dock.getBoundingClientRect();
    else {
      to = (this.mode === 'detail' ? this.o.pileDetail : this.o.pileHome).getBoundingClientRect();
      r = c.jitter;
      lift = -c.pileIndex * (this.mode === 'detail' ? 0.5 : 1.3);
    }
    return {
      x: to.left + to.width / 2 - from.left - from.width / 2,
      y: to.top + to.height / 2 - from.top - from.height / 2 + lift,
      r,
      s: to.width / from.width,
    };
  }

  private css(p: Pose, extra = 1) {
    return `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) rotate(${p.r.toFixed(2)}deg) scale(${(p.s * extra).toFixed(4)})`;
  }

  private settle(c: EngineCard) {
    c.flip.dataset.down = c.place === 'pile' ? '1' : '0';
    c.slot.dataset.place = c.place;
    c.mover.tabIndex = this.mode === 'home' && c.place === 'grid' ? 0 : -1;
  }

  private send(c: EngineCard, opts: TravelOpts): Promise<void> {
    const from = c.pose ?? { x: 0, y: 0, r: 0, s: 1 };
    const to = this.target(c);
    const z = c.place === 'dock' ? 60 : c.place === 'pile' ? 44 + c.pileIndex : 1;
    c.pose = to;
    c.anim?.cancel();
    if (opts.instant || this.reduce.matches) {
      c.mover.style.transform = this.css(to);
      c.slot.style.setProperty('--z', String(z));
      this.settle(c);
      return Promise.resolve();
    }
    const delay = opts.delay ?? 0;
    const dur = opts.dur ?? 760;
    const mid: Pose = {
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2 - (opts.arc ?? 60),
      r: (from.r + to.r) / 2 + (opts.spin ?? 0),
      s: (from.s + to.s) / 2,
    };
    c.mover.style.transform = this.css(from);
    c.slot.style.setProperty('--z', String(70 + (opts.order ?? 0)));
    this.timers.push(setTimeout(() => this.settle(c), delay + dur * 0.18));
    if (c.place === 'grid' && this.o.onWatch) {
      this.timers.push(setTimeout(() => {
        const r = this.cards[c.pos].slot.getBoundingClientRect();
        this.o.onWatch?.(r.left + r.width / 2, r.top + r.height / 2);
      }, delay));
    }
    const anim = c.mover.animate(
      [{ transform: this.css(from) }, { transform: this.css(mid, 1.14), offset: 0.5 }, { transform: this.css(to) }],
      { duration: dur, delay, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'both' }
    );
    c.anim = anim;
    return anim.finished.then(
      () => {
        if (c.anim !== anim) return;
        c.mover.style.transform = this.css(to);
        anim.cancel();
        c.anim = null;
        c.slot.style.setProperty('--z', String(z));
      },
      () => {}
    );
  }

  private ordered() {
    return this.cards.slice().sort((a, b) => a.order - b.order);
  }

  /** Decide every card's place from the mode and the filter, then send it there. */
  private layout(opts: TravelOpts = {}): Promise<unknown> {
    const shown = this.ordered().filter(
      (c) => this.mode === 'home' && (this.filter === 'all' || c.suit === this.filter)
    );
    let pile = 0;
    this.cards.forEach((c) => {
      const k = shown.indexOf(c);
      if (this.mode === 'detail' && c === this.current) c.place = 'dock';
      else if (k >= 0) { c.place = 'grid'; c.pos = k; }
      else { c.place = 'pile'; c.pileIndex = pile++; }
    });
    let n = 0;
    return Promise.all(
      this.ordered().map((c) => {
        const o: TravelOpts = { ...opts };
        if (!o.instant) {
          o.delay = (o.delay ?? 0) + (o.stagger ?? 55) * n;
          o.order = n;
          n++;
        }
        return this.send(c, o);
      })
    );
  }

  private lock(p: Promise<unknown>) {
    this.busy = true;
    return p.then(() => {
      if (this.dead) return;
      this.busy = false;
      this.kick();
    });
  }

  // ---------- actions ----------

  setFilter(suit: Suit | 'all') {
    if (this.busy || this.mode !== 'home') return false;
    this.filter = suit;
    this.lock(this.layout({ stagger: 28, arc: 40 }));
    return true;
  }

  shuffle() {
    if (this.busy || this.mode !== 'home') return;
    const saved = this.filter;
    this.filter = 'none';
    this.lock(
      this.layout({ stagger: 16, arc: 90, dur: 520 }).then(() => {
        if (this.dead) return;
        const proj = this.cards.filter((c) => c.isProject);
        const orders = proj.map((c) => c.order);
        for (let i = orders.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [orders[i], orders[j]] = [orders[j], orders[i]];
        }
        proj.forEach((c, k) => { c.order = orders[k]; c.jitter = (Math.random() - 0.5) * 14; });
        this.filter = saved;
        return this.layout({ stagger: 60, arc: 110, spin: 8 });
      })
    );
  }

  /** A card was clicked: on the table it opens, in the detail pile it draws the next one. */
  press(index: number) {
    const c = this.cards[index];
    if (this.busy) return;
    if (this.mode === 'home' && c.place === 'grid') this.open(index);
    else if (this.mode === 'detail' && c.place === 'pile') this.next();
  }

  open(index: number) {
    if (this.busy || this.mode !== 'home') return;
    const c = this.cards[index];
    this.current = c;
    this.mode = 'detail';
    document.documentElement.style.overflow = 'hidden';
    this.o.onOpenChange(index);
    this.px = this.py = -1;
    // The picked card spins once on its way to the dock; the rest are swept into the pile
    if (!this.reduce.matches) {
      c.flip.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(360deg)' }], {
        duration: 900, easing: 'cubic-bezier(.3,.7,.2,1)',
      });
    }
    // One frame so React has put the detail layout (and the dock) on screen
    requestAnimationFrame(() => { if (!this.dead) this.lock(this.layout({ stagger: 22, arc: 70 })); });
    this.busy = true;
  }

  /** Resolves true once the open card is back on the table; false if nothing was open to close.
   *  refocus: false leaves focus alone, for callers that are about to send it somewhere else. */
  close(refocus = true): Promise<boolean> {
    if (this.busy || this.mode !== 'detail') return Promise.resolve(false);
    const was = this.current;
    this.current = null;
    this.mode = 'home';
    this.o.onOpenChange(null);
    const done = this.layout({ stagger: 40, arc: 80 }).then(() => {
      document.documentElement.style.overflow = '';
      if (refocus) was?.mover.focus({ preventScroll: true });
    });
    this.lock(done);
    return done.then(() => true);
  }

  next(step = 1) {
    if (this.busy || this.mode !== 'detail' || !this.current) return;
    const list = this.ordered();
    const nx = list[(list.indexOf(this.current) + step + list.length) % list.length];
    this.current = nx;
    this.o.onOpenChange(nx.i);
    this.px = this.py = -1;
    this.lock(this.layout({ stagger: 0, arc: 50, dur: 620 }));
  }

  // ---------- tilt ----------

  private onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === 'touch') return;
    this.live = true;
    this.px = e.clientX;
    this.py = e.clientY;
    this.kick();
  };
  private onTouch = () => { this.live = false; this.kick(); };
  private onLeave = () => { this.px = this.py = -1; this.kick(); };
  private onResize = () => { this.layout({ instant: true }); this.kick(); };

  private kick = () => {
    if (!this.raf && !this.dead && !this.reduce.matches) this.raf = requestAnimationFrame(this.frame);
  };

  private frame = () => {
    this.raf = 0;
    let moving = false;
    const vh = window.innerHeight;
    for (const c of this.cards) {
      let trx = 0, tryy = 0, th = 0, tmx = 0.5, tmy = 0.5;
      const onTable = c.place === 'grid' || c.place === 'dock';
      if (!this.live && !this.busy && this.mode === 'home' && c.place === 'grid') {
        // Touch: no pointer, so the scroll does it. The card crossing the middle of
        // the screen stands up and catches the light, then lies back down.
        const r = this.cards[c.pos].slot.getBoundingClientRect();
        const off = (r.top + r.height / 2 - vh * 0.48) / vh;
        if (off > -1.2 && off < 1.2) {
          const near = Math.max(0, 1 - Math.abs(off) * 2.1);
          trx = clamp(off * 1.6, -1, 1) * 20;
          tryy = Math.sin(off * 5 + c.i) * 4 * (1 - near);
          th = near;
          tmx = 0.5 + off * 1.4;
          tmy = 0.5 - off * 1.2;
        }
      } else if (this.live && this.px >= 0 && !this.busy && onTable) {
        const r = (c.place === 'dock' ? this.o.dock : this.cards[c.pos].slot).getBoundingClientRect();
        const dx = (this.px - (r.left + r.width / 2)) / r.width;
        const dy = (this.py - (r.top + r.height / 2)) / r.height;
        if (Math.abs(dx) <= 0.5 && Math.abs(dy) <= 0.5) {
          trx = -dy * 26; tryy = dx * 26; th = 1; tmx = dx + 0.5; tmy = dy + 0.5;
        } else {
          // Not under the pointer: still lean toward it, less the further away it is
          const f = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / 2.6);
          trx = -clamp(dy, -1, 1) * 9 * f;
          tryy = clamp(dx, -1, 1) * 9 * f;
          tmx = clamp(dx + 0.5, 0, 1);
          tmy = clamp(dy + 0.5, 0, 1);
        }
      }
      c.rx += (trx - c.rx) * 0.14;
      c.ry += (tryy - c.ry) * 0.14;
      c.h += (th - c.h) * 0.16;
      c.mx += (tmx - c.mx) * 0.2;
      c.my += (tmy - c.my) * 0.2;
      if (Math.abs(trx - c.rx) + Math.abs(tryy - c.ry) + Math.abs(th - c.h) > 0.01) moving = true;
      const st = c.mover.style;
      st.setProperty('--rx', c.rx.toFixed(2));
      st.setProperty('--ry', c.ry.toFixed(2));
      st.setProperty('--h', c.h.toFixed(3));
      st.setProperty('--mx', c.mx.toFixed(3));
      st.setProperty('--my', c.my.toFixed(3));
    }
    if (moving) this.kick();
  };
}
