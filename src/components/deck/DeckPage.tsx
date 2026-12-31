'use client';
// File: src/components/deck/DeckPage.tsx
// Purpose: The Deck, the site's home page. Every project is a card:
// the deck deals itself onto the table, cards lean toward the pointer, and
// picking one docks it on the left while its project page slides in.
//
// React renders the cards once; DeckEngine (engine.ts) moves them.

/* eslint-disable @next/next/no-img-element -- card art is layered and
   transformed in 3D; the plain element keeps those layers simple */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Unbounded, Instrument_Sans, Orbitron } from 'next/font/google';
import { Bot, FileText, Github, Linkedin, ShieldCheck } from 'lucide-react';
import type { ThemeName } from '@/config/themes';
import { ResumeModal } from '@/components/modals/ResumeModal';
import { CertsModal } from '@/components/modals/CertsModal';
import { AIModal } from '@/components/modals/AIModal';
import { projects, type ProjectDetailSection, type ProjectImage } from '@/data/projects';
import { AccessibilityMenu } from '@/components/AccessibilityMenu';
import { AmberSwitch } from '@/components/ui/AmberSwitch';
import { SmokeBackgroundLazy } from '@/components/ui/SmokeBackgroundLazy';
import { FeatureMedia } from '@/components/ui/FeatureMedia';
import { deck, projectCount, suits, suitCount, type DeckCard, type Suit } from './deckData';
import { DeckEngine } from './engine';
import { MeCard, type MeStat } from './MeCard';
import { services } from '@/data/services';
import { CommitYear } from './CommitYear';
import { DeckContact } from './DeckContact';
import type { ContributionYear } from '@/lib/github-calendar';
import { PrivacyModal } from '@/components/modals/PrivacyModal';
import { SpinningMarkLazy } from '@/components/ui/SpinningMarkLazy';
import { getDeviceType, getVisitorId, trackEvent, trackModalOpen } from '@/lib/track-utils';
import type { PortraitGaze } from '@/components/ui/LivingPortrait';
import styles from './deck.module.css';

const display = Unbounded({ subsets: ['latin'], weight: ['500', '700', '800'], variable: '--deck-display' });
// The SeanMunley wordmark keeps the home page's own face and gradient
const orbitron = Orbitron({ subsets: ['latin'], weight: ['900'] });
const body = Instrument_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--deck-body' });

const GLYPH: Record<string, React.ReactNode> = {
  ai: <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />,
  sport: (<><path d="M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M12 14v4M8 21h8M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4" /></>),
  world: (<><path d="M12 2 3 7v10l9 5 9-5V7z" /><path d="M3 7l9 5 9-5M12 12v10" /></>),
  lab: <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3" />,
  special: <path d="M12 3l2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.8 6.7 19.6l1.1-6L3.4 9.400l6-.8z" />,
  bot: (<><rect x="4" y="8" width="16" height="12" rx="2" /><path d="M12 8V4M8 4h8M2 13v3M22 13v3" /><circle cx="9" cy="14" r="1" /><circle cx="15" cy="14" r="1" /></>),
  plus: <path d="M12 4v16M4 12h16" />,
  spark: <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />,
};

// The blank card's pencil strip: [path, how far into the hover it starts drawing]
const SKETCH: [string, number][] = [
  ['M28 78a16 16 0 1 1 20 0c-2 2-3 4-3 7H31c0-3-1-5-3-7z', 0],
  ['M32 90h12M34 95h8', 0.1],
  ['M38 44v-6M18 62l-5-3M58 62l5-3M22 46l-4-4M54 46l4-4', 0.16],
  ['M64 72c6-4 12-4 18 0M78 68l5 4-6 3', 0.26],
  ['M92 48h36a4 4 0 0 1 4 4v44a4 4 0 0 1-4 4H92a4 4 0 0 1-4-4V52a4 4 0 0 1 4-4z', 0.34],
  ['M94 56h32v18H94zM94 82h24M94 89h16', 0.44],
  ['M136 72c6-4 12-4 18 0M150 68l5 4-6 3', 0.54],
  ['M176 56l3.4 12.6L192 72l-12.6 3.4L176 88l-3.4-12.6L160 72l12.6-3.4z', 0.62],
];

function Glyph({ name }: { name: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round">
      {GLYPH[name] ?? GLYPH.spark}
    </svg>
  );
}

const STAGE = { Prod: 3, MVP: 2, Dev: 1 } as const;

function CardFront({ card }: { card: DeckCard }) {
  if (card.kind === 'classified') {
    return (
      <span className={`${styles.face} ${styles.front}`} data-kind="classified" data-suit="special">
        <span className={styles.info}><span className={styles.kind}>CLASSIFIED · KNOCK TO ENTER</span></span>
      </span>
    );
  }
  if (card.kind === 'blank') {
    return (
      <span className={`${styles.face} ${styles.front}`} data-kind="blank" data-suit="special">
        <span className={styles.blankGrid} />
        <span className={styles.top}><Glyph name="plus" /><span className={styles.no}>{card.no}</span></span>
        {/* Idea, sketch, shipped: the strip draws itself as the card is hovered (or on a loop on touch screens) */}
        <span className={styles.sketch}>
          <svg aria-hidden="true" viewBox="6 30 192 76" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            {SKETCH.map(([d, at], i) => <path key={i} d={d} pathLength={1} style={{ '--d': at } as React.CSSProperties} />)}
          </svg>
          <span className={styles.sketchLabels}><b>IDEA</b><b>SKETCH</b><b>SHIPPED</b></span>
        </span>
        <span className={styles.info}>
          <span className={styles.kind}>BLANK CARD · {card.no}</span>
          <span className={styles.title}>{card.title}</span>
          <span className={styles.line}>{card.line}</span>
        </span>
      </span>
    );
  }
  return (
    <span className={`${styles.face} ${styles.front}`} data-kind={card.kind} data-suit={card.suit} data-mode={card.mode} data-stage={card.status.toLowerCase()}>
      <span className={styles.art}>
        {card.mode === 'glyph' ? (
          <>
            <span className={styles.artWord} aria-hidden="true">{card.title.replace(/\.com$/, '')}</span>
            <Glyph name={card.art} />
          </>
        ) : (
          <>
            <img className={styles.artBg} src={card.art} alt="" />
            {card.mode === 'screen' && <img className={styles.artScreen} src={card.art} alt="" />}
          </>
        )}
      </span>
      <span className={styles.scrim} />
      <span className={styles.foil} />
      <span className={styles.glare} />
      <span className={styles.frame} />
      <span className={styles.top}><Glyph name={card.suit} /><span className={styles.no}>{card.no}</span></span>
      <span className={styles.info}>
        <span className={styles.kind}>{card.tag}</span>
        <span className={`${styles.title} ${card.title.length > 15 ? styles.titleLong : ''}`}>{card.title}</span>
        <span className={styles.line}>{card.line}</span>
        {card.kind === 'project' && (
          <span className={styles.stage}>
            {[0, 1, 2].map((i) => <i key={i} data-on={i < STAGE[card.status] ? '1' : '0'} />)}
            <b>{card.status.toUpperCase()}</b>
          </span>
        )}
      </span>
    </span>
  );
}

function SheetSection({ section, label, compact = false }: { section: ProjectDetailSection; label?: string; compact?: boolean }) {
  const body = (
    <>
      {section.body && <p>{section.body}</p>}
      {section.media && section.media.length > 1 ? (
        <div className={styles.mediaPair}>
          {section.media.map((m, i) => <FeatureMedia key={i} media={m} inGrid />)}
        </div>
      ) : (
        section.media?.map((m, i) => <FeatureMedia key={i} media={m} />)
      )}
      {section.bullets && section.bullets.length > 0 && (
        <ul>{section.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul>
      )}
      {section.footer && <p>{section.footer}</p>}
      {section.links && section.links.length > 0 && (
        <p className={styles.sectionLinks}>
          {section.links.map((l) => <a key={l.url} href={l.url} target="_blank" rel="noopener noreferrer">{l.label} →</a>)}
        </p>
      )}
    </>
  );
  if (compact) return (<div><h4 className={styles.subTitle}>{section.heading}</h4>{body}</div>);
  return (
    <section className={styles.section}>
      {label && <div className={styles.move}>{label}</div>}
      <h3 className={styles.sectionTitle}>{section.heading}</h3>
      {body}
    </section>
  );
}

// Plain screenshots and photos that belong to a project or a bot, not to one section
function Gallery({ images }: { images: ProjectImage[] }) {
  return (
    <div className={styles.gallery} data-count={Math.min(images.length, 3)}>
      {images.map((img) => (
        <figure key={img.src}>
          <img src={img.src} alt={img.alt} loading="lazy" />
          {img.caption && <figcaption>{img.caption}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

const MODAL_NAMES = { resume: 'Resume', skills: 'Certifications', ai: 'AI Philosophy' } as const;

// A card opened on the table is the same read as its /projects page, so it is
// recorded the same way (and once per session, sharing that page's marker)
function recordProjectView(card: DeckCard) {
  const project = card.project;
  if (card.kind !== 'project' || !project) return;
  const cookieId = getVisitorId();
  if (!cookieId) return;
  try {
    const key = `tracked-project-${project.slug}`;
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, '1');
  } catch { return; }
  trackEvent({ cookieId, eventType: 'pageview', path: `/projects/${project.slug}`, projectName: project.title, deviceType: getDeviceType(), referrer: document.referrer || 'direct' });
}

const SERVICE_MS = 6000;

// What I do for clients, one at a time. All four sit in the same grid cell so
// the hero never changes height; the rotation stops while it is hovered or focused.
function Services() {
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (held || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const id = window.setTimeout(() => setAt((n) => (n + 1) % services.length), SERVICE_MS);
    return () => window.clearTimeout(id);
  }, [at, held]);
  return (
    <div
      className={styles.services}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <div className={styles.serviceStack}>
        {services.map((s, i) => (
          <p key={s.title} className={styles.service} data-on={i === at ? '1' : undefined} aria-hidden={i !== at}>
            <strong>{s.title}</strong>
            <span>{s.blurb}</span>
          </p>
        ))}
      </div>
      <div className={styles.servicePips}>
        {services.map((s, i) => (
          <button key={s.title} type="button" className={styles.servicePip} aria-label={s.title} aria-pressed={i === at} onClick={() => setAt(i)}>
            <s.icon aria-hidden="true" />
          </button>
        ))}
      </div>
    </div>
  );
}

const SUIT_VAR: Record<Suit, string> = { ai: 'var(--ai)', sport: 'var(--sport)', world: 'var(--world)', lab: 'var(--lab)', special: 'var(--ink)' };
const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

function Sheet({ card, onContact }: { card: DeckCard; onContact: () => void }) {
  const p = card.project;
  const content = p?.modalContent;
  const cta = content?.callToAction;
  const primary = card.cta ?? cta?.primary ?? (p?.link ? { label: `Visit ${p.title}`, url: p.link } : undefined);
  const lead = card.blurb ?? content?.overview ?? p?.description ?? '';
  return (
    <div className={styles.sheetBody} key={card.key}>
      <div className={styles.eyebrow} style={{ '--c': SUIT_VAR[card.suit] } as React.CSSProperties}>
        <span className={styles.dot} />
        <span>{card.kind === 'project' ? `CARD ${card.no} OF ${pad(projectCount)}` : 'SPECIAL CARD'}</span>
        <span>{card.tag}</span>
        {card.kind === 'project' && <span>{card.status.toUpperCase()}</span>}
      </div>
      <h2 className={styles.sheetTitle}>{card.title}</h2>
      <p className={styles.lead}>{lead}</p>
      <div className={styles.cta}>
        {p?.triggerAmberModal && <AmberSwitch className={`${styles.btn} ${styles.solid}`} />}
        {primary && (primary.url.endsWith('#work-with-me') ? (
          <button className={`${styles.btn} ${styles.solid}`} type="button" onClick={onContact}>{primary.label}</button>
        ) : primary.url.startsWith('/') ? (
          <Link className={`${styles.btn} ${styles.solid}`} href={primary.url}>{primary.label}</Link>
        ) : (
          <a className={`${styles.btn} ${styles.solid}`} href={primary.url} target="_blank" rel="noopener noreferrer">{primary.label}</a>
        ))}
        {card.kind === 'project' && (
          <button className={`${styles.btn} ${styles.ghost}`} type="button" onClick={onContact}>Work with me</button>
        )}
      </div>
      {content?.heroMedia && <FeatureMedia media={content.heroMedia} eager />}
      {content?.overview && p && content.overview !== p.description && !content.detailSections?.length && (
        <p className={styles.prose}>{p.description}</p>
      )}
      {content?.images && content.images.length > 0 && !content.heroMedia && <Gallery images={content.images} />}
      {content?.detailSections?.map((s, i) => <SheetSection key={i} section={s} label={`MOVE ${pad(i + 1)}`} />)}
      {content?.roster?.map((bot) => (
        <section className={styles.section} key={bot.name}>
          <div className={styles.move}>{bot.status ? bot.status.toUpperCase() : 'AGENT'}</div>
          <h3 className={styles.sectionTitle}>{bot.name}</h3>
          <p>{bot.tagline}</p>
          {bot.images && bot.images.length > 0 && <Gallery images={bot.images} />}
          {bot.sections.map((s, i) => <SheetSection key={i} section={s} compact />)}
        </section>
      ))}
      {content?.keyFeatures && content.keyFeatures.length > 0 && (
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Key features</h3>
          <ul>{content.keyFeatures.map((f, i) => <li key={i}>{f}</li>)}</ul>
        </section>
      )}
      {content?.specialSections?.map((s, i) => (
        <section className={styles.section} key={i}>
          <h3 className={styles.sectionTitle}>{s.title}</h3>
          <p>{s.content}</p>
          {s.image && <Gallery images={[s.image]} />}
        </section>
      ))}
      {content?.plannedFeatures && content.plannedFeatures.length > 0 && (
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>Planned</h3>
          <ul>{content.plannedFeatures.map((f, i) => <li key={i}>{f}</li>)}</ul>
        </section>
      )}
      {p && (
        <section className={styles.section}>
          <h3 className={styles.sectionTitle}>The stack</h3>
          {content?.technicalDetails && <p>{content.technicalDetails}</p>}
          <div className={styles.chips}>{p.techStack.map((t) => <span key={t}>{t}</span>)}</div>
        </section>
      )}
    </div>
  );
}

export default function DeckPage({ stats, year }: { stats: MeStat[]; year?: ContributionYear | null }) {
  const slotRefs = useRef<(HTMLDivElement | null)[]>([]);
  const pileHome = useRef<HTMLDivElement>(null);
  const pileDetail = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLElement>(null);
  const engine = useRef<DeckEngine | null>(null);
  // Where card 00 should be looking: set as each card is dealt
  const gaze = useRef<PortraitGaze | null>(null);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  // The sheet keeps showing the last card while it slides away
  const [shownIndex, setShownIndex] = useState<number | null>(null);
  const [filter, setFilter] = useState<Suit | 'all'>('all');
  const [modal, setModalState] = useState<'resume' | 'skills' | 'ai' | null>(null);
  const [privacy, setPrivacy] = useState(false);

  // Old shared links from the previous home page: /?section=resume and friends
  // open the same thing here, and project names go to their page
  useEffect(() => {
    const section = new URLSearchParams(window.location.search).get('section');
    if (!section) return;
    if (section === 'resume' || section === 'skills' || section === 'ai') setModalState(section);
    else if (section === 'privacy') setPrivacy(true);
    else {
      const slug = section === 'amber' ? 'amber-mode' : section === 'ordinal' ? 'ordinalframe'
        : projects.find((p) => p.slug === section || p.title.toLowerCase().replace(/\s+/g, '-') === section)?.slug;
      if (slug) window.location.replace(`/projects/${slug}`);
    }
  }, []);
  // Every "Work with me" on the page lands on the form: put any open card back first
  const goContact = useCallback(async () => {
    // Put an open card back first; the engine then leaves focus alone so the form can have it
    await engine.current?.close(false);
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('work-with-me')?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    window.setTimeout(() => document.getElementById('deck-contact-name')?.focus({ preventScroll: true }), calm ? 0 : 700);
  }, []);
  const setModal = useCallback((m: 'resume' | 'skills' | 'ai' | null) => {
    if (m) trackModalOpen(getVisitorId(), MODAL_NAMES[m]);
    setModalState(m);
  }, []);

  // The visit itself, as the home page records it: once per session on arrival,
  // and how long they stayed when they leave
  useEffect(() => {
    const cookieId = getVisitorId();
    if (!cookieId) return;
    const arrived = Date.now();
    const base = { cookieId, eventType: 'pageview' as const, deviceType: getDeviceType(), referrer: document.referrer || 'direct' };
    try {
      if (!sessionStorage.getItem('hasTrackedPageview')) {
        sessionStorage.setItem('hasTrackedPageview', 'true');
        trackEvent(base);
      }
    } catch { /* storage blocked */ }
    const leaving = () => { trackEvent({ ...base, timeOnSite: Math.floor((Date.now() - arrived) / 1000) }); };
    window.addEventListener('beforeunload', leaving);
    return () => window.removeEventListener('beforeunload', leaving);
  }, []);
  // The modals style themselves from the theme name. The settings menu owns
  // the theme, so read what it put on <html> instead of running a second copy
  const [theme, setTheme] = useState<ThemeName>('default');

  useEffect(() => {
    const root = document.documentElement;
    const read = () => setTheme((root.getAttribute('data-theme') as ThemeName) || 'default');
    read();
    const watch = new MutationObserver(read);
    watch.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const e = new DeckEngine({
      slots: slotRefs.current.filter((s): s is HTMLDivElement => !!s),
      suits: deck.map((c) => c.suit),
      isProject: deck.map((c) => c.kind === 'project'),
      pileHome: pileHome.current!,
      pileDetail: pileDetail.current!,
      dock: dock.current!,
      onWatch: (x, y) => { gaze.current = { x, y, until: performance.now() + 420 }; },
      onOpenChange: (i) => {
        setOpenIndex(i);
        if (i !== null) {
          recordProjectView(deck[i]);
          setShownIndex(i);
          if (sheet.current) sheet.current.scrollTop = 0;
        }
      },
    });
    engine.current = e;
    return () => { e.destroy(); engine.current = null; };
  }, []);

  useEffect(() => {
    if (openIndex !== null) sheet.current?.focus({ preventScroll: true });
  }, [openIndex]);

  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') engine.current?.close();
      if (ev.key === 'ArrowRight') engine.current?.next(1);
      if (ev.key === 'ArrowLeft') engine.current?.next(-1);
    };
    if (openIndex === null) return;
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [openIndex]);

  // The browser's Back button (and the back swipe on a phone) puts an open
  // card back on the table instead of leaving the site. Opening a card adds
  // one history entry; drawing the next card reuses it; closing the card any
  // other way removes it again.
  const isOpen = openIndex !== null;
  const held = useRef(false); // true while our history entry is on the stack
  useEffect(() => {
    if (isOpen && !held.current) {
      window.history.pushState(null, '', window.location.href);
      held.current = true;
    } else if (!isOpen && held.current) {
      held.current = false;
      window.history.back();
    }
  }, [isOpen]);
  useEffect(() => {
    const onPop = () => {
      if (!held.current) return;
      held.current = false;
      // The engine refuses to close mid-animation, so keep asking until it does
      let tries = 0;
      const shut = async () => {
        const e = engine.current;
        if (!e || (await e.close()) || ++tries > 20) return;
        if (document.querySelector(`.${styles.open}`)) window.setTimeout(shut, 120);
      };
      shut();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const pickSuit = useCallback((id: Suit | 'all') => {
    if (engine.current?.setFilter(id)) setFilter(id);
  }, []);

  const open = openIndex !== null;
  const shown = shownIndex !== null ? deck[shownIndex] : null;

  return (
    <div className={`${styles.root} ${display.variable} ${body.variable} ${open ? styles.open : ''}`}>
      <SmokeBackgroundLazy />
      <div style={{ visibility: open ? 'hidden' : 'visible' }}><AccessibilityMenu /></div>

      <header className={styles.hero}>
        <div className={styles.heroCopy}>
          <div className={`${styles.wordmark} ${orbitron.className}`}>
            <span className="name-bright bg-gradient-to-r bg-clip-text text-transparent">SeanMun</span><span className="name-dull bg-gradient-to-r bg-clip-text text-transparent">ley</span>
          </div>
          <p className={styles.roles}>Product builder · AI systems · CRM &amp; martech</p>
          <h1 className={styles.h1}>I turn wild ideas into working products.</h1>
          <Services />
          <div className={styles.heroCta}>
            <button className={`${styles.btn} ${styles.solid}`} type="button" onClick={goContact}>Work with me</button>
            <button className={`${styles.btn} ${styles.ghost}`} type="button" onClick={() => engine.current?.shuffle()}>Shuffle the deck</button>
          </div>
          <nav className={styles.links} aria-label="About Sean">
            <a className={styles.link} href="https://github.com/seanmun" target="_blank" rel="noopener noreferrer"><Github aria-hidden="true" />GitHub</a>
            <a className={styles.link} href="https://www.linkedin.com/in/sean-munley/" target="_blank" rel="noopener noreferrer"><Linkedin aria-hidden="true" />LinkedIn</a>
            <button className={styles.link} type="button" onClick={() => setModal('resume')}><FileText aria-hidden="true" />Resume</button>
            <button className={styles.link} type="button" onClick={() => setModal('skills')}><ShieldCheck aria-hidden="true" />Skills</button>
            <button className={styles.link} type="button" onClick={() => setModal('ai')}><Bot aria-hidden="true" />AI philosophy</button>
          </nav>
        </div>
        <div className={styles.heroTable}>
          <MeCard gaze={gaze} stats={stats} onModal={setModal} />
          <div className={styles.pileHome} ref={pileHome} aria-hidden="true" />
        </div>
      </header>

      <nav className={styles.suits} aria-label="Filter the deck by suit">
        {suits.map((s) => (
          <button
            key={s.id}
            type="button"
            className={styles.suit}
            data-track={`Deck filter: ${s.label}`}
            aria-pressed={filter === s.id}
            style={{ '--c': s.id === 'all' ? 'transparent' : `var(--${s.id})` } as React.CSSProperties}
            onClick={() => pickSuit(s.id)}
          >
            {s.id !== 'all' && <Glyph name={s.id} />}
            {s.label} · {suitCount(s.id)}
          </button>
        ))}
      </nav>

      <main className={styles.table} aria-label="Projects">
        {deck.map((card, i) => (
          <div className={styles.slot} key={card.key} ref={(el) => { slotRefs.current[i] = el; }} data-place="pile">
            <button
              type="button"
              className={styles.mover}
              data-mover
              data-track={`${card.title} card`}
              aria-label={card.kind === 'classified' ? 'Classified card, face down' : `Open ${card.title}`}
              onClick={() => engine.current?.press(i)}
            >
              <span className={styles.shadow} />
              <span className={styles.tilt}>
                <span className={styles.flip} data-flip data-down="1">
                  <CardFront card={card} />
                  <span className={`${styles.face} ${styles.back}`} />
                </span>
              </span>
            </button>
          </div>
        ))}
      </main>

      <DeckContact />

      {year && <CommitYear year={year} />}

      <footer className={styles.foot}>
        <div className={styles.footMark}>
          <SpinningMarkLazy decorative whenVisible className={styles.footS} />
          <span>&copy; 2026 seanmun.com</span>
          <span className={styles.footDot} aria-hidden="true">·</span>
          <span>Designed and built by Sean Munley</span>
        </div>
        <div className={styles.footLinks}>
          <button type="button" onClick={() => { trackModalOpen(getVisitorId(), 'Privacy Policy'); setPrivacy(true); }}>Privacy Policy</button>
          <a href="https://github.com/seanmun" target="_blank" rel="noopener noreferrer" aria-label="Visit Sean's GitHub Profile" data-track="GitHub Footer"><Github aria-hidden="true" /></a>
          <a href="https://www.linkedin.com/in/sean-munley/" target="_blank" rel="noopener noreferrer" aria-label="Visit Sean's LinkedIn" data-track="LinkedIn Footer"><Linkedin aria-hidden="true" /></a>
        </div>
      </footer>

      <div className={styles.detail} aria-hidden={!open}>
        <div className={styles.detailLeft}>
          <div className={styles.dock} ref={dock} />
          <div className={styles.detailNav}>
            <div className={styles.pileDetail} ref={pileDetail} />
            <div className={styles.detailBtns}>
              <button className={`${styles.btn} ${styles.solid}`} type="button" tabIndex={open ? 0 : -1} onClick={() => engine.current?.next(1)}>Draw the next card</button>
              <button className={`${styles.btn} ${styles.ghost}`} type="button" tabIndex={open ? 0 : -1} onClick={() => engine.current?.close()}>Back to the table</button>
            </div>
          </div>
        </div>
        <article className={styles.sheet} ref={sheet} tabIndex={-1} aria-label={shown ? shown.title : undefined}>
          {shown && <Sheet card={shown} onContact={goContact} />}
        </article>
      </div>

      <ResumeModal isOpen={modal === 'resume'} onClose={() => setModal(null)} settings={{ theme }} />
      <CertsModal isOpen={modal === 'skills'} onClose={() => setModal(null)} settings={{ theme }} />
      <PrivacyModal isOpen={privacy} onClose={() => setPrivacy(false)} theme={theme} />
      <AIModal isOpen={modal === 'ai'} onClose={() => setModal(null)} settings={{ theme }} />
    </div>
  );
}
