// File: src/components/jobs/JobsView.tsx
// Purpose: The Job search tab. Paste a posting (or its link) and Claude
// reads it against your resume: a match score, what fits, what is missing,
// and how to pitch for it. It can search the web for open positions, and
// write a cover letter for any tracked one, which you can then edit. The
// resume and what you are looking for are typed in here and kept in your
// private record.
// Data: /api/dashboard/jobs for the records, /api/dashboard/jobs/ai for
// requests to Claude, which answer as a stream so this screen can say what
// is happening while it waits. Same look as the Independence tab.
'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Chakra_Petch } from 'next/font/google';
import { ChevronDown, Copy, ExternalLink, Search, Trash2 } from 'lucide-react';
import { byStage, counts, EMPTY_PROFILE, PROFILE_MAX, STATUS_LABEL, STATUSES, type AiEvent, type Found, type Position, type Profile, type Status } from '@/lib/jobs/types';
import s from '../independence/system.module.css';

const chakra = Chakra_Petch({ subsets: ['latin'], weight: ['400', '500', '600', '700'] });
const API = '/api/dashboard/jobs';

type State = { profile: Profile; positions: Position[]; found: Found[]; foundAt: number | null; ai: boolean };
// The one request to Claude in flight: which control started it, and the latest word on it
type Job = { key: string; status: string; started: number };

const newId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`);
const day = (at: number) => new Date(at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'link'; } };

function Score({ value }: { value: number | undefined }) {
  return (
    <span className={`${s.score} ${value === undefined ? '' : value >= 80 ? s.scoreHigh : value >= 60 ? s.scoreMid : ''}`} role="img" aria-label={value === undefined ? 'Not reviewed yet' : `Match ${value} out of 100`}>
      {value ?? '–'}
    </span>
  );
}

// What Claude is doing right now, with a running clock so it is never still
function Live({ job }: { job: Job }) {
  const [secs, setSecs] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setSecs(Math.max(0, Math.round((Date.now() - job.started) / 1000))), 500);
    return () => window.clearInterval(t);
  }, [job.started]);
  return <p className={s.live} role="status">{job.status} <span className={s.num} style={{ color: 'var(--sub)' }}>{secs}s</span></p>;
}

function Points({ title, items, tone }: { title: string; items: string[]; tone?: string }) {
  if (!items.length) return null;
  return (
    <div>
      <p className={s.head} style={tone ? { color: tone } : undefined}>{title}</p>
      <ul className={s.points}>{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
    </div>
  );
}

function PositionRow({ p, job, why, draft, change, review, write }: {
  p: Position; job: Job | null; why: string; draft: string | null;
  change: (body: Record<string, unknown>) => Promise<boolean>; review: () => void; write: (steer: string) => void;
}) {
  const blocked = !!why; // why says what the buttons are waiting on, next to them
  const [open, setOpen] = useState(false);
  const [letter, setLetter] = useState(p.letter ?? '');
  const [notes, setNotes] = useState(p.notes);
  const [steer, setSteer] = useState('');
  const [sure, setSure] = useState(false);
  const [copied, setCopied] = useState(false);
  // a letter written or rewritten by Claude replaces what is in the box
  const [seen, setSeen] = useState(p.letterAt);
  if (p.letterAt !== seen) { setSeen(p.letterAt); setLetter(p.letter ?? ''); }
  const writing = job?.key === `letter:${p.id}`, reviewing = job?.key === `review:${p.id}`;
  const shown = writing && draft !== null ? draft : letter;
  const edited = !writing && letter !== (p.letter ?? '');
  const copy = async () => {
    try { await navigator.clipboard.writeText(shown); setCopied(true); window.setTimeout(() => setCopied(false), 1500); } catch { /* clipboard refused: the text can still be selected */ }
  };

  return (
    <li>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={s.quest} style={{ width: '100%' }}>
        <Score value={p.fit?.score} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span className={s.title}>{p.title || (p.url ? host(p.url) : 'Untitled position')}</span>
          <span className={s.hint}>{p.company || (p.fit ? '' : 'Not reviewed yet')}</span>
        </span>
        <span className={s.xp} style={p.status === 'closed' ? { color: 'var(--sub)' } : undefined}>{STATUS_LABEL[p.status]}</span>
        <span className={s.more} aria-hidden="true"><ChevronDown size={18} style={open ? { transform: 'rotate(180deg)' } : undefined} /></span>
      </button>
      {open && (
        <div className={s.detail}>
          <div className={s.acts}>
            <label>
              <span className="sr-only">Status</span>
              <select className={s.input} style={{ width: 'auto' }} value={p.status} onChange={(e) => change({ type: 'status', id: p.id, status: e.target.value as Status })}>
                {STATUSES.map((x) => <option key={x} value={x}>{STATUS_LABEL[x]}</option>)}
              </select>
            </label>
            {p.url && <a href={p.url} target="_blank" rel="noopener noreferrer" className={s.link}><ExternalLink size={15} aria-hidden="true" />{host(p.url)}</a>}
            <span className={s.sub}>Added {day(p.addedOn)}</span>
          </div>
          {(p.location || p.pay) && <p className={s.sub}>{[p.location, p.pay].filter(Boolean).join(' · ')}</p>}

          {reviewing && job ? <Live job={job} /> : p.fit ? (
            <>
              <p className={s.lead} style={{ margin: 0, fontSize: 15 }}>{p.fit.verdict}</p>
              <Points title="Where you match" items={p.fit.strengths} tone="var(--good)" />
              <Points title="Gaps" items={p.fit.gaps} tone="var(--warn)" />
              <Points title="Watch for" items={p.fit.flags} tone="var(--hot)" />
              <div><p className={s.head}>How to pitch it</p><p style={{ margin: '2px 0 0', fontSize: 14 }}>{p.fit.angle}</p></div>
            </>
          ) : <p className={s.sub}>Not reviewed against your resume yet.</p>}
          {!reviewing && (p.posting || p.url) && (
            <div className={s.acts}><button type="button" onClick={() => { if (!blocked) review(); }} aria-disabled={blocked} className={`${s.btn} ${blocked ? s.dim : ''}`}>{p.fit ? 'Review again' : 'Review it'}</button>{why && <span className={s.warn} style={{ margin: 0 }}>{why}</span>}</div>
          )}

          <div>
            <p className={s.head} style={{ marginBottom: 4 }}>Cover letter{p.letterAt ? ` · ${day(p.letterAt)}` : ''}</p>
            {(shown || writing) && (
              <label>
                <span className="sr-only">Cover letter</span>
                <textarea className={`${s.input} ${s.tall}`} value={shown} readOnly={writing} onChange={(e) => setLetter(e.target.value)} />
              </label>
            )}
            {writing && job && <div style={{ marginTop: 8 }}><Live job={job} /></div>}
            {!writing && (
              <form style={{ display: 'grid', gap: 8, marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); if (!blocked) { write(steer); setSteer(''); } }}>
                <label>
                  <span className="sr-only">Direction for the letter</span>
                  <input className={s.input} value={steer} maxLength={1000} onChange={(e) => setSteer(e.target.value)} placeholder={p.letter ? 'What to change: shorter, lead with the agency work…' : 'Anything to steer it (optional)'} />
                </label>
                <div className={s.acts}>
                  <button type="submit" aria-disabled={blocked} className={`${s.btn} ${s.btnFill} ${blocked ? s.dim : ''}`}>{p.letter ? 'Rewrite' : 'Write the letter'}</button>
                  {why && <span className={s.warn} style={{ margin: 0 }}>{why}</span>}
                  {edited && <button type="button" onClick={() => change({ type: 'letter', id: p.id, letter })} className={s.btn}>Save my edits</button>}
                  {shown && <button type="button" onClick={copy} className={s.link}><Copy size={15} aria-hidden="true" />{copied ? 'Copied' : 'Copy'}</button>}
                </div>
              </form>
            )}
          </div>

          <label>
            <span className={s.label}>Notes</span>
            <textarea className={s.input} style={{ minHeight: '4rem' }} value={notes} maxLength={4000} onChange={(e) => setNotes(e.target.value)} onBlur={() => { if (notes.trim() !== p.notes) change({ type: 'notes', id: p.id, notes }); }} placeholder="Who you spoke to, when to follow up…" />
          </label>

          <div className={s.acts}>
            {sure ? (
              <>
                <button type="button" onClick={() => change({ type: 'remove', id: p.id })} className={s.btn} style={{ borderColor: 'var(--hot)', color: 'var(--hot)' }}>Yes, remove it</button>
                <button type="button" onClick={() => setSure(false)} className={s.link}>Keep it</button>
              </>
            ) : <button type="button" onClick={() => setSure(true)} className={s.link} style={{ color: 'var(--sub)' }}><Trash2 size={15} aria-hidden="true" />Remove</button>}
          </div>
        </div>
      )}
    </li>
  );
}

// The resume and what you are looking for: what every request to Claude starts from
function Context({ profile, save }: { profile: Profile; save: (p: Profile) => Promise<boolean> }) {
  const [open, setOpen] = useState(!profile.resume);
  const [form, setForm] = useState(profile);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const dirty = form.resume !== profile.resume || form.projects !== profile.projects || form.targets !== profile.targets || form.voice !== profile.voice;
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const ok = await save(form);
    setSaving(false);
    if (ok) { setSaved(true); window.setTimeout(() => setSaved(false), 2000); }
  };
  const area = (key: keyof Profile, label: string, hint: string, tall = false) => (
    <label>
      <span className={s.label}>{label}</span>
      <textarea className={`${s.input} ${tall ? s.tall : ''}`} value={form[key]} maxLength={PROFILE_MAX[key]} placeholder={hint} onChange={(e) => setForm({ ...form, [key]: e.target.value })} />
    </label>
  );
  return (
    <section className={`${s.win} ${s.wide}`} aria-label="Your context">
      <div className={s.row}>
        <h2 className={s.tag}>Your context</h2>
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className={s.link}>{open ? 'Close' : profile.resume ? 'Edit' : 'Add'}</button>
      </div>
      {!open ? (
        <p className={s.sub} style={{ marginTop: 4 }}>{profile.resume ? `Resume saved (${profile.resume.length.toLocaleString('en-US')} characters)${profile.targets ? ', with what you are looking for' : '. Nothing saved yet about what you are looking for'}.` : 'No resume yet. Claude needs it before it can review or write anything.'}</p>
      ) : (
        <form onSubmit={submit} className={s.fields}>
          <p className={s.sub}>Kept in your private record and sent to Claude with each request. Never in the site&apos;s code.</p>
          {area('resume', 'Resume, as plain text', 'Paste the whole thing: roles, dates, what you built, results, skills', true)}
          {area('projects', 'Other projects (optional)', 'What the resume leaves out: products you built on your own, side projects, with what each one is and what it shows', true)}
          {area('targets', 'What you are looking for', 'Titles, level, remote or where, pay floor, kinds of company, what to avoid')}
          {area('voice', 'How to pitch you, and how letters should sound (optional)', 'What to lead with, the argument for hiring you, and the tone. For example: lead with my own product, keep agency work to one paragraph, blunt and plain')}
          <div className={s.acts}>
            <button type="submit" aria-disabled={!dirty} className={`${s.btn} ${s.btnFill} ${dirty ? '' : s.dim}`}>{saving ? 'Saving…' : 'Save'}</button>
            {saved && <span className={`${s.sub} ${s.ok}`} role="status">Saved</span>}
          </div>
        </form>
      )}
    </section>
  );
}

export default function JobsView() {
  const [state, setState] = useState<State | null>(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [job, setJob] = useState<Job | null>(null);
  const [draft, setDraft] = useState<string | null>(null); // the letter being written, as it arrives
  const [posting, setPosting] = useState('');
  const [focus, setFocus] = useState('');
  const [tracking, setTracking] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch(API, { cache: 'no-store' });
      if (res.status === 401) { window.location.reload(); return; } // session ended: back to the login form
      if (!res.ok) throw new Error();
      setState(await res.json());
      setLoadError('');
    } catch {
      setLoadError('Could not load the job search. Check the connection and try again.');
    }
  }, []);
  useEffect(() => { load(); }, [load]);

  const put = (p: Position) => setState((st) => st && { ...st, positions: [...st.positions.filter((x) => x.id !== p.id), p] });

  // A change to the records. True once the server has it
  const post = useCallback(async (body: Record<string, unknown>) => {
    setError('');
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (res.status === 401) { window.location.reload(); return false; }
      const data = await res.json().catch(() => null);
      if (!res.ok || !data) throw new Error(data?.error);
      if (data.profile) setState((st) => st && { ...st, profile: data.profile });
      if (data.position) put(data.position);
      if (data.removed) setState((st) => st && { ...st, positions: st.positions.filter((x) => x.id !== data.removed) });
      return true;
    } catch (err) {
      setError(`Not saved. ${err instanceof Error && err.message ? err.message : 'Check the connection and try again.'}`);
      return false;
    }
  }, []);

  // A request to Claude: one at a time, with its progress shown where it was started
  const ask = useCallback(async (key: string, first: string, body: Record<string, unknown>) => {
    if (job) return false;
    setError('');
    setJob({ key, status: first, started: Date.now() });
    if (body.op === 'letter') setDraft('');
    let finished = false;
    try {
      const res = await fetch(`${API}/ai`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (res.status === 401) { window.location.reload(); return false; }
      if (!res.ok || !res.body) throw new Error((await res.json().catch(() => null))?.error);
      const reader = res.body.getReader(), decoder = new TextDecoder();
      let buffer = '';
      const handle = (e: AiEvent) => {
        if (e.t === 'status') setJob((j) => j && { ...j, status: e.text });
        else if (e.t === 'text') setDraft((d) => (d ?? '') + e.delta);
        else if (e.t === 'error') throw new Error(e.message);
        else {
          finished = true;
          if (e.position) put(e.position);
          if (e.found) setState((st) => st && { ...st, found: e.found!, foundAt: Date.now() });
        }
      };
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        for (let i = buffer.indexOf('\n'); i >= 0; i = buffer.indexOf('\n')) {
          const line = buffer.slice(0, i);
          buffer = buffer.slice(i + 1);
          if (line) handle(JSON.parse(line) as AiEvent);
        }
      }
      if (!finished) throw new Error('The connection dropped before Claude finished. Try again.');
      return true;
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Something went wrong. Try again.');
      // a posting that was saved before the request failed should still show
      if (body.op === 'review') load();
      return false;
    } finally {
      setJob(null);
      setDraft(null);
    }
  }, [job, load]);

  const sorted = useMemo(() => [...(state?.positions ?? [])].sort(byStage), [state?.positions]);

  if (!state) {
    return (
      <div className={`${s.sys} ${chakra.className}`}>
        {loadError ? (
          <div className={s.win} role="alert"><p>{loadError}</p><button type="button" onClick={load} className={s.btn} style={{ marginTop: 10 }}>Try again</button></div>
        ) : <p className={s.sub} role="status">Loading…</p>}
      </div>
    );
  }

  const c = counts(state.positions);
  // What the Claude buttons are waiting on, shown beside each one so a dim button never goes unexplained
  const why = !state.ai ? 'Claude is not connected.' : !state.profile.resume ? 'Add your resume under Your context first.' : job ? 'Waiting for the request that is running.' : '';
  const blocked = !!why;
  const addWhy = why || (posting.trim() ? '' : 'Paste a posting or a link first.');
  const tracked = new Set(state.positions.map((p) => p.url).filter(Boolean));
  const addPosting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (blocked || !posting.trim()) return;
    if (await ask('add', 'Saving the posting', { op: 'review', id: newId(), text: posting })) setPosting('');
  };
  const track = async (f: Found) => {
    if (tracking) return;
    setTracking(f.url);
    await post({ type: 'track', id: newId(), url: f.url });
    setTracking(null);
  };

  return (
    <div className={`${s.sys} ${s.one} ${chakra.className}`}>
      {error && <p role="alert" className={s.alert} style={{ position: 'sticky', top: 8, zIndex: 5, background: '#2a1016' }}>{error}</p>}

      <section className={s.win} aria-label="Job search">
        <h1 className={s.tag}>Job search</h1>
        <dl className={s.trio}>
          <div><dt>Open</dt><dd>{c.open}</dd></div>
          <div><dt>Applied</dt><dd>{c.applied}</dd></div>
          <div><dt>Interviewing</dt><dd>{c.interviewing}</dd></div>
        </dl>
        {!state.ai && <p className={s.warn}>Claude is not connected yet: ANTHROPIC_API_KEY is not set on the server. Reviews, letters and search wait on it.</p>}
        {state.ai && !state.profile.resume && <p className={s.warn}>Add your resume under Your context, below. Claude needs it before it can review or write anything.</p>}
      </section>

      <section className={s.win} aria-label="Add a position">
        <h2 className={s.tag}>Add a position</h2>
        <form onSubmit={addPosting} className={s.fields}>
          <label>
            <span className={s.label}>Paste the posting, or just a link to it</span>
            <textarea className={s.input} value={posting} maxLength={40000} onChange={(e) => setPosting(e.target.value)} placeholder="The full text reads most reliably. Some job sites block links." />
          </label>
          {job?.key === 'add' ? <Live job={job} /> : (
            <div className={s.acts}><button type="submit" aria-disabled={!!addWhy} className={`${s.btn} ${s.btnFill} ${addWhy ? s.dim : ''}`}>Review it</button>{addWhy && <span className={s.warn} style={{ margin: 0 }}>{addWhy}</span>}</div>
          )}
        </form>
      </section>

      <section className={s.win} aria-label="Find positions">
        <div className={s.row}>
          <h2 className={s.tag}>Find positions</h2>
          {state.foundAt && <span className={s.sub}>Last searched {day(state.foundAt)}</span>}
        </div>
        <form className={s.fields} onSubmit={(e) => { e.preventDefault(); if (!blocked) ask('search', 'Starting the search', { op: 'search', focus }); }}>
          <label>
            <span className={s.label}>Focus for this search (optional)</span>
            <input className={s.input} value={focus} maxLength={500} onChange={(e) => setFocus(e.target.value)} placeholder="Leave empty to use what you are looking for" />
          </label>
          {job?.key === 'search' ? (
            <>
              <Live job={job} />
              <p className={s.sub}>A search runs several queries and usually takes a minute or two.</p>
            </>
          ) : (
            <div className={s.acts}><button type="submit" aria-disabled={blocked} className={`${s.btn} ${s.btnFill} ${blocked ? s.dim : ''}`}><Search size={16} aria-hidden="true" />Search the web</button>{why && <span className={s.warn} style={{ margin: 0 }}>{why}</span>}</div>
          )}
        </form>
        {state.foundAt && state.found.length === 0 && job?.key !== 'search' && <p className={s.sub} style={{ marginTop: 10 }}>The last search found nothing it could stand behind. Try a different focus.</p>}
        {state.found.length > 0 && (
          <ul className={s.list} style={{ marginTop: 10 }}>
            {state.found.map((f) => (
              <li key={f.url} style={{ display: 'flex', gap: 10, padding: '10px 0', alignItems: 'flex-start' }}>
                <Score value={f.score} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <span className={s.title}>{f.title}</span>
                  <span className={s.hint}>{[f.company, f.location, f.pay].filter(Boolean).join(' · ')}</span>
                  <p style={{ margin: '4px 0', fontSize: 14 }}>{f.why}</p>
                  <div className={s.acts}>
                    <a href={f.url} target="_blank" rel="noopener noreferrer" className={s.link}><ExternalLink size={15} aria-hidden="true" />{host(f.url)}</a>
                    {tracked.has(f.url) ? <span className={`${s.sub} ${s.ok}`}>Tracked</span> : (
                      <button type="button" onClick={() => track(f)} className={s.btn} style={{ minHeight: 36 }}>{tracking === f.url ? 'Adding…' : 'Track'}</button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={s.win} aria-label="Positions">
        <div className={s.row}>
          <h2 className={s.tag}>Positions</h2>
          <span className={`${s.sub} ${s.num}`}>{state.positions.length}</span>
        </div>
        {sorted.length === 0 ? <p className={s.sub} style={{ marginTop: 6 }}>Nothing tracked yet. Paste a posting above, or search.</p> : (
          <ul className={s.list}>
            {sorted.map((p) => (
              <PositionRow
                key={p.id} p={p} job={job} why={why} draft={job?.key === `letter:${p.id}` ? draft : null}
                change={post}
                review={() => ask(`review:${p.id}`, 'Reading the posting', { op: 'review', id: p.id })}
                write={(steer) => ask(`letter:${p.id}`, 'Starting the letter', { op: 'letter', id: p.id, steer })}
              />
            ))}
          </ul>
        )}
      </section>

      <Context key={JSON.stringify(state.profile) === JSON.stringify(EMPTY_PROFILE) ? 'empty' : 'set'} profile={state.profile} save={(p) => post({ type: 'profile', ...p })} />
    </div>
  );
}
