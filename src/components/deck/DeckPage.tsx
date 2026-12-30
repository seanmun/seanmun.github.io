'use client';
// File: src/components/deck/DeckPage.tsx
// Purpose: The Deck reskin, on trial at /reskin. Every project is a card:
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
import type { ProjectDetailSection } from '@/data/projects';
import { AccessibilityMenu } from '@/components/AccessibilityMenu';
import { SmokeBackgroundLazy } from '@/components/ui/SmokeBackgroundLazy';
import { FeatureMedia } from '@/components/ui/FeatureMedia';
import { deck, projectCount, suits, suitCount, type DeckCard, type Suit } from './deckData';
import { DeckEngine } from './engine';
import { MeCard, type MeStat } from './MeCard';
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
  spark: <path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z" />,
};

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

const SUIT_VAR: Record<Suit, string> = { ai: 'var(--ai)', sport: 'var(--sport)', world: 'var(--world)', lab: 'var(--lab)', special: 'var(--ink)' };
const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

function Sheet({ card }: { card: DeckCard }) {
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
        {primary && (primary.url.startsWith('/') ? (
          <Link className={`${styles.btn} ${styles.solid}`} href={primary.url}>{primary.label}</Link>
        ) : (
          <a className={`${styles.btn} ${styles.solid}`} href={primary.url} target="_blank" rel="noopener noreferrer">{primary.label}</a>
        ))}
        {card.kind === 'project' && (
          <Link className={`${styles.btn} ${styles.ghost}`} href="/#work-with-me">Work with me</Link>
        )}
      </div>
      {content?.heroMedia && <FeatureMedia media={content.heroMedia} eager />}
      {content?.overview && p && content.overview !== p.description && !content.detailSections?.length && (
        <p className={styles.prose}>{p.description}</p>
      )}
      {content?.detailSections?.map((s, i) => <SheetSection key={i} section={s} label={`MOVE ${pad(i + 1)}`} />)}
      {content?.roster?.map((bot) => (
        <section className={styles.section} key={bot.name}>
          <div className={styles.move}>{bot.status ? bot.status.toUpperCase() : 'AGENT'}</div>
          <h3 className={styles.sectionTitle}>{bot.name}</h3>
          <p>{bot.tagline}</p>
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

export default function DeckPage({ stats }: { stats: MeStat[] }) {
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
  const [modal, setModal] = useState<'resume' | 'skills' | 'ai' | null>(null);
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
          <p className={styles.lede}>Thirteen of them are on the table. Pick a card.</p>
          <div className={styles.heroCta}>
            <Link className={`${styles.btn} ${styles.solid}`} href="/#work-with-me">Work with me</Link>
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
            aria-pressed={filter === s.id}
            style={{ '--c': s.id === 'all' ? 'transparent' : `var(--${s.id})` } as React.CSSProperties}
            onClick={() => pickSuit(s.id)}
          >
            {s.id !== 'all' && <i />}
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

      <footer className={styles.foot}>A trial of the reskin. The live site is unchanged.</footer>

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
          {shown && <Sheet card={shown} />}
        </article>
      </div>

      <ResumeModal isOpen={modal === 'resume'} onClose={() => setModal(null)} settings={{ theme }} />
      <CertsModal isOpen={modal === 'skills'} onClose={() => setModal(null)} settings={{ theme }} />
      <AIModal isOpen={modal === 'ai'} onClose={() => setModal(null)} settings={{ theme }} />
    </div>
  );
}
