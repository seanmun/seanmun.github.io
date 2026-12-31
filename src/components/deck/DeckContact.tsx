'use client';
// File: src/components/deck/DeckContact.tsx
// Purpose: Work with me, as the Deck's blank card at full size: a sheet of
// graph paper you fill in. Sending it turns the card over. Posts to
// /api/contact, the same endpoint as the home page's form.

import React, { useState } from 'react';
import { Cpu, MailPlus, Plus, Rocket, Send, Sparkles } from 'lucide-react';
import styles from './deck.module.css';

// Same wording the home page form sends, so inquiries read the same in the inbox
const TYPES = [
  { value: 'AI systems & consulting', label: 'AI systems', icon: Sparkles },
  { value: 'Product / MVP build', label: 'Product or MVP', icon: Rocket },
  { value: 'CRM & email systems', label: 'CRM & email', icon: MailPlus },
  { value: 'Device / hardware', label: 'Device', icon: Cpu },
  { value: 'Something else entirely', label: 'Something else', icon: Plus },
];

type Status = 'idle' | 'sending' | 'success' | 'error';

export function DeckContact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [projectType, setProjectType] = useState('');
  const [message, setMessage] = useState('');
  const [company, setCompany] = useState(''); // honeypot
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState('');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'sending') return;
    setStatus('sending');
    setError('');
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, projectType, message, company }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(data?.error || 'Something went wrong');
      }
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setError(err instanceof Error ? err.message : 'Something went wrong');
    }
  };

  const sent = status === 'success';

  return (
    <section id="work-with-me" className={styles.contact} aria-labelledby="deck-contact-title">
      <div className={styles.contactCopy}>
        <p className={styles.yearKicker}>Work with me</p>
        <h2 id="deck-contact-title" className={styles.contactTitle}>Got an idea? Put it on the table.</h2>
        <p className={styles.contactLede}>
          I take on client work. If you can describe it, I can probably build it. A rough idea is enough: I&rsquo;ll reply
          within a day, usually with questions, sometimes with a sketch.
        </p>
      </div>

      <div className={styles.contactCard} data-sent={sent ? '1' : undefined}>
        <div className={styles.contactFlip}>
          <form className={styles.contactFront} onSubmit={submit} aria-hidden={sent} inert={sent}>
            <div className={styles.contactTop}><Plus aria-hidden="true" /><span>Your idea here</span></div>

            <div className={styles.contactRow}>
              <label className={styles.field}>
                <span>Name</span>
                <input id="deck-contact-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" required maxLength={100} autoComplete="name" />
              </label>
              <label className={styles.field}>
                <span>Email</span>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" required maxLength={200} autoComplete="email" />
              </label>
            </div>

            <fieldset className={styles.kinds}>
              <legend>What are you building? <i>Optional</i></legend>
              <div>
                {TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    className={styles.kindChip}
                    aria-pressed={projectType === t.value}
                    onClick={() => setProjectType(projectType === t.value ? '' : t.value)}
                  >
                    <t.icon aria-hidden="true" />{t.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <label className={styles.field}>
              <span>Tell me about it</span>
              <textarea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="The idea, the problem, the timeline. Whatever you've got. Rough is fine." required maxLength={5000} rows={5} />
            </label>

            {/* Honeypot: hidden from real visitors */}
            <div className={styles.contactTrap} aria-hidden="true">
              <label>Company<input type="text" value={company} onChange={(e) => setCompany(e.target.value)} tabIndex={-1} autoComplete="off" /></label>
            </div>

            {status === 'error' && (
              <p className={styles.contactError} role="alert">
                {error} <a href="mailto:sean.munley@protonmail.com">Or email me directly.</a>
              </p>
            )}

            <button type="submit" className={`${styles.btn} ${styles.solid} ${styles.contactSend}`} disabled={status === 'sending'}>
              <Send aria-hidden="true" />{status === 'sending' ? 'Sending…' : 'Deal me in'}
            </button>
          </form>

          <div className={styles.contactBack} aria-hidden={!sent} role="status">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/media/deck/s.png" alt="" />
            {sent && (
              <>
                <strong>Got it. Talk soon.</strong>
                <span>Your message is in my inbox. I usually reply within a day.</span>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
