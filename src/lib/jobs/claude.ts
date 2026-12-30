// File: src/lib/jobs/claude.ts
// Purpose: Everything the job search asks of Claude: reading a posting
// against the resume, writing a cover letter, and searching the web for
// open positions. Server only; the key is ANTHROPIC_API_KEY.
//
// Each request is streamed, so the screen can show what is happening while
// it waits. Results that must have a fixed shape (a review, a list of
// listings) come back through a strict tool Claude calls to hand them
// over, which also works alongside the web tools.
import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import { Refused } from './store';
import type { AiEvent, Fit, Found, Position, Profile } from './types';

const MODEL = 'claude-opus-5-5';
// If a safety classifier declines a request, the API re-runs it on the
// recommended fallback model instead of returning the refusal
const BETAS = ['server-side-fallback-2026-07-01'];

type Emit = (e: AiEvent) => void;
type Params = Omit<Anthropic.Beta.Messages.MessageCreateParamsNonStreaming, 'model' | 'betas' | 'fallbacks' | 'messages'> & { messages: Anthropic.Beta.Messages.BetaMessageParam[] };

let client: Anthropic | null = null;
function claude() {
  if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) throw new Refused('Claude is not connected: ANTHROPIC_API_KEY is not set on the server');
  return (client ??= new Anthropic());
}

// One request, streamed. A long web search can pause part-way; the turn is
// sent back as it stands and the server carries on from there
async function ask(params: Params, emit: Emit, onText?: (delta: string) => void) {
  const messages = [...params.messages];
  for (let round = 0; round < 8; round++) {
    const stream = claude().beta.messages.stream({ ...params, model: MODEL, betas: BETAS, fallbacks: 'default', messages });
    stream.on('contentBlock', (block) => {
      if (block.type !== 'server_tool_use') return;
      const input = (block.input ?? {}) as { query?: unknown; url?: unknown };
      if (block.name === 'web_search' && typeof input.query === 'string') emit({ t: 'status', text: `Searching: ${input.query}` });
      else if (block.name === 'web_fetch' && typeof input.url === 'string') emit({ t: 'status', text: `Reading ${host(input.url)}` });
      else emit({ t: 'status', text: 'Going through what it found' });
    });
    if (onText) stream.on('text', onText);
    const message = await stream.finalMessage();
    console.log(`Jobs: ${message.model} in ${message.usage.input_tokens} out ${message.usage.output_tokens} (${message.stop_reason})`);
    if (message.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: message.content }); continue; }
    if (message.stop_reason === 'refusal') throw new Refused('Claude declined that request');
    if (message.stop_reason === 'max_tokens') throw new Refused('The answer ran too long and was cut off. Try again');
    return message;
  }
  throw new Refused('That took too many rounds. Try again');
}

const host = (url: string) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return 'the page'; } };
const said = (m: Anthropic.Beta.Messages.BetaMessage) => m.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('').trim();

// What Claude handed over through a tool, checked against its shape
function handed<T>(message: Anthropic.Beta.Messages.BetaMessage, tool: string, shape: z.ZodType<T>): T | null {
  const call = message.content.find((b) => b.type === 'tool_use' && b.name === tool);
  if (!call || call.type !== 'tool_use') return null;
  const parsed = shape.safeParse(call.input);
  if (!parsed.success) throw new Refused('Claude returned a result in the wrong shape. Try again');
  return parsed.data;
}

// Who the owner is, as every request starts. The resume is the only source
// of facts about them
function about(profile: Profile) {
  return [
    'You are working inside a private job-search dashboard for its owner. Everything you are told about them is below; treat the resume and their other projects as the only sources of facts about their experience. Where the instructions below say "the resume", the other projects count as part of it.',
    `<resume>\n${profile.resume || '(No resume has been saved yet.)'}\n</resume>`,
    ...(profile.projects ? [`<other_projects>\n${profile.projects}\n</other_projects>`] : []),
    `<what_they_are_looking_for>\n${profile.targets || '(Nothing saved yet: infer the level and kind of role from the resume.)'}\n</what_they_are_looking_for>`,
  ].join('\n\n');
}

const strings = { type: 'array', items: { type: 'string' } } as const;
const REVIEW_TOOL = {
  name: 'save_review',
  description: 'Hand over the finished review of one job posting. Call it exactly once, when the review is complete.',
  strict: true,
  input_schema: {
    type: 'object' as const,
    additionalProperties: false,
    required: ['company', 'title', 'location', 'pay', 'posting_text', 'score', 'verdict', 'strengths', 'gaps', 'flags', 'angle'],
    properties: {
      company: { type: 'string', description: 'The employer, as the posting names it. Empty if it does not say.' },
      title: { type: 'string', description: 'The job title, as posted.' },
      location: { type: 'string', description: 'Where the job is and whether it is remote, hybrid or on site. Empty if not stated.' },
      pay: { type: 'string', description: 'The pay range exactly as the posting states it. Empty if it states none: never estimate.' },
      posting_text: { type: 'string', description: 'Only when you read the posting from a link: its responsibilities and requirements, kept close to the original wording, so a cover letter can be written from it later. Empty when the posting text was given to you.' },
      score: { type: 'integer', description: 'How good a match this is, 0 to 100.' },
      verdict: { type: 'string', description: 'One or two sentences: whether to apply, and the main reason.' },
      strengths: { ...strings, description: 'Up to five places where the resume directly answers what the posting asks for, each naming the requirement and the evidence.' },
      gaps: { ...strings, description: 'Up to five things the posting asks for that the resume does not show. Empty if none.' },
      flags: { ...strings, description: 'Anything in the posting itself to be wary of (vague pay, mismatched level, signs of a stale or reposted listing). Empty if none.' },
      angle: { type: 'string', description: 'The strongest way to pitch for this role in two or three sentences: which experience to lead with and why it fits.' },
    },
  },
};
const Review = z.object({
  company: z.string(), title: z.string(), location: z.string(), pay: z.string(), posting_text: z.string(),
  score: z.number(), verdict: z.string(), strengths: z.array(z.string()), gaps: z.array(z.string()), flags: z.array(z.string()), angle: z.string(),
});

const REVIEW_BRIEF = `Review the job posting the owner gives you against their resume and what they are looking for, then hand the review over with the save_review tool.

The review decides whether they spend an evening on an application, so an honest score is worth more to them than an encouraging one. Score it like this: 85 and up means the resume shows nearly every must-have and the role is what they want; 60 to 84 means a credible application with real gaps; below 60 means a long shot, or a role that does not match what they are looking for however well they could do it. Requirements the posting calls preferred count for less than ones it calls required.

Judge only from what the resume says. Where the resume is silent on something the posting asks for, that is a gap, even if someone with this background probably has it.`;

// Read one posting (pasted, or fetched from its link) against the resume
export async function review(profile: Profile, position: Position, emit: Emit): Promise<{ fit: Fit; details: Partial<Pick<Position, 'company' | 'title' | 'location' | 'pay' | 'posting'>> }> {
  const fromLink = !position.posting && !!position.url;
  emit({ t: 'status', text: fromLink ? `Opening ${host(position.url)}` : 'Reading the posting' });
  const message = await ask({
    max_tokens: 16000,
    output_config: { effort: 'medium' },
    system: `${about(profile)}\n\n${REVIEW_BRIEF}${fromLink ? '\n\nThe posting is at a link: read it with web_fetch first. If the page cannot be read, or is not a single job posting, do not call save_review: say in one plain sentence what went wrong.' : ''}`,
    tools: fromLink ? [{ type: 'web_fetch_20260318', name: 'web_fetch', max_uses: 3 }, REVIEW_TOOL] : [REVIEW_TOOL],
    messages: [{ role: 'user', content: fromLink ? `The posting is here: ${position.url}` : `<posting>\n${position.posting}\n</posting>${position.url ? `\n\nIt was posted at ${position.url}` : ''}` }],
  }, emit);
  const r = handed(message, 'save_review', Review);
  if (!r) throw new Refused(fromLink ? `${said(message).slice(0, 300) || 'That link could not be read.'} Paste the posting's text instead.` : 'Claude did not return a review. Try again');
  return {
    fit: { score: Math.max(0, Math.min(100, Math.round(r.score))), verdict: r.verdict, strengths: r.strengths.slice(0, 5), gaps: r.gaps.slice(0, 5), flags: r.flags.slice(0, 5), angle: r.angle, at: Date.now() },
    details: { company: r.company, title: r.title, location: r.location, pay: r.pay, ...(fromLink ? { posting: r.posting_text } : {}) },
  };
}

const LETTER_BRIEF = `Write a cover letter from the owner for the position below.

Who reads it: a recruiter or HR screener first, then a hiring manager. The first reader is not technical, has never worked at the owner's company, and gives the letter about twenty seconds. They are asking one thing: does this person understand what we need, and have they done it before? Write for that reader. If a sentence would make them stop and wonder what something is, the sentence has failed.

Before you write, settle the argument. Find the thing this posting cares about most, which is often stated in its own blunt words, and the single piece of the owner's work that best proves they can do it. The whole letter makes that one argument. If the owner's notes at the end say what to lead with or how to position them, follow those notes: they know which card is their strongest.

What a good letter does:
- It tells the lead piece of work as a way of working, not as a description of a product or a project. Say what the owner decided good looked like, what they built to get it every time, and what that produced. Then spend a paragraph carrying that same approach to this employer: how the owner would do this role's actual tasks, named in the posting's own words. That paragraph is the owner's pitch, so it may describe what they would do, but it never claims they have already done it for a company like this one.
- It matches the posting's register. A blunt, founder-written posting gets a blunt, confident letter; a formal one gets a more measured letter. Where the posting states a requirement in a memorable way, the opening can hand that requirement back and say the owner has done it.
- It is about the employer's problem first. Open with what this role is there to do, in the company's terms, and the single most relevant thing the owner has done that proves they can do it. Skip any opening about being excited to apply or having found the posting.
- It tells one or two short stories, not an inventory. Pick the one or two pieces of experience that matter most for this posting and say, in ordinary words, what the situation was, what the owner did, and what changed for the business or the client. Leave everything else on the resume, where the reader can find it. A letter that lists many systems, tools and deliverables reads like a parts list and makes the writer sound like they cannot tell what matters.
- Results are stated the way a business person would say them: time saved, money made, people who used it, a client who bought it. One or two numbers, not a string of them.
- No internal vocabulary. Names that only mean something inside the owner's employer or its holding company (internal platforms, programs, teams, labs, hubs, toolkits and project code names) tell this reader nothing, even though the resume uses them. Never use those names. Where the resume gives a branded internal name, say in plain words what that thing is, who used it and what it changed. The same goes for the owner's own side projects: say what the product does, and give its name only if that helps. Names the reader will recognise stay: employers, clients the resume already names, and widely known products and vendors.
- No shop talk. Describe work at the level of what it achieved, not how it was wired. Technical detail belongs only where the posting itself asks for it, and then in the posting's own words. Spell out or drop any acronym the posting does not use.
- It sounds like a confident, likeable senior person talking across a table: warm, direct, first person, with sentences that flow into each other. Not a run of short declarative statements, not a list turned into paragraphs, no buzzwords, and no dashes used as punctuation. Read it back as speech: if no one would say a sentence out loud to a stranger, rewrite it.
- If the posting asks for something the resume does not show, either leave it out or deal with it in one honest, confident sentence. Do not dwell on gaps or list what the owner would have to learn.
- Every fact about the owner has to come from the resume: never invent experience, numbers, employers or tools.
- 180 to 300 words in short paragraphs, a one-line close that asks for a conversation or offers to show the work, then their name as it appears on the resume.

Reply with the letter alone, as plain text ready to paste: no heading, no address block, no notes before or after it.`;

// Write (or rewrite, with direction) the cover letter, streamed as it comes
export async function letter(profile: Profile, position: Position, steer: string, emit: Emit): Promise<string> {
  emit({ t: 'status', text: 'Writing' });
  const parts = [
    `<position>\n${position.title || 'The role'} at ${position.company || 'the company'}${position.location ? ` (${position.location})` : ''}\n</position>`,
    `<posting>\n${position.posting || position.notes || '(Only the title and company are known.)'}\n</posting>`,
    position.fit && `<angle_from_the_review>\n${position.fit.angle}\n</angle_from_the_review>`,
    position.letter && steer && `<current_letter>\n${position.letter}\n</current_letter>`,
    steer && `The owner's direction for this ${position.letter ? 'rewrite' : 'letter'}: ${steer}`,
  ].filter(Boolean).join('\n\n');
  const message = await ask({
    max_tokens: 16000,
    output_config: { effort: 'high' },
    system: `${about(profile)}\n\n${LETTER_BRIEF}${profile.voice ? `\n\nThe owner's notes on how to position them and how their letters should sound. These outrank the general guidance above wherever they differ, except that facts still come only from the resume:\n${profile.voice}` : ''}`,
    messages: [{ role: 'user', content: parts }],
  }, emit, (delta) => emit({ t: 'text', delta }));
  const text = said(message);
  if (!text) throw new Refused('Claude returned an empty letter. Try again');
  return text;
}

const FOUND_TOOL = {
  name: 'report_positions',
  description: 'Hand over the open positions found. Call it exactly once, when the search is finished, even if the list is empty.',
  strict: true,
  input_schema: {
    type: 'object' as const,
    additionalProperties: false,
    required: ['positions'],
    properties: {
      positions: {
        type: 'array',
        items: {
          type: 'object',
          additionalProperties: false,
          required: ['company', 'title', 'url', 'location', 'pay', 'why', 'score'],
          properties: {
            company: { type: 'string' },
            title: { type: 'string' },
            url: { type: 'string', description: 'The link to this exact posting, copied from a search result or a page you read. Never constructed or guessed.' },
            location: { type: 'string', description: 'Where it is and whether remote, hybrid or on site. Empty if unknown.' },
            pay: { type: 'string', description: 'The pay range as posted. Empty if none is stated.' },
            why: { type: 'string', description: 'One sentence on why it fits this person, or the main reservation.' },
            score: { type: 'integer', description: 'Match against the resume and what they want, 0 to 100.' },
          },
        },
      },
    },
  },
};
const FoundList = z.object({ positions: z.array(z.object({ company: z.string(), title: z.string(), url: z.string(), location: z.string(), pay: z.string(), why: z.string(), score: z.number() })) });

const SEARCH_BRIEF = `Search the web for job postings that are open now and fit the owner, then hand them over with the report_positions tool.

They will click each link expecting to land on a live posting they can apply to, so a short list of real ones is worth far more than a long list of maybes:
- Report only postings whose own page you found, with the link copied exactly from a search result or a page you read. Prefer the employer's careers page or its applicant system (Greenhouse, Lever, Ashby, Workday and the like) over an aggregator's copy of the same job.
- Leave out anything that looks closed, expired, or older than about two months, and anything already on their list.
- Run several different searches (different titles, the kinds of company they want, the applicant systems above) rather than one broad one.
- Up to ten positions, best match first. Fewer is fine. If nothing real turns up, report an empty list.

Score each one the same way a full review would: 85 and up only when the resume shows nearly every must-have and the role is what they want.`;

// Search the web for open positions that fit, leaving out ones already tracked
export async function search(profile: Profile, focus: string, tracked: Position[], today: string, emit: Emit): Promise<Found[]> {
  emit({ t: 'status', text: 'Planning the search' });
  const have = tracked.map((p) => `- ${p.title || 'Untitled'} at ${p.company || 'unknown'}${p.url ? ` (${p.url})` : ''}`).join('\n');
  const message = await ask({
    max_tokens: 32000,
    output_config: { effort: 'medium' },
    system: `${about(profile)}\n\n${SEARCH_BRIEF}`,
    tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 12 }, FOUND_TOOL],
    messages: [{ role: 'user', content: [
      `Today is ${today}.`,
      focus ? `For this search, focus on: ${focus}` : 'Search for what they are looking for, as described above.',
      have && `Already on their list, so leave these out:\n${have}`,
    ].filter(Boolean).join('\n\n') }],
  }, emit);
  const r = handed(message, 'report_positions', FoundList);
  if (!r) throw new Refused(said(message).slice(0, 300) || 'Claude finished without reporting any positions. Try again');
  const seen = new Set(tracked.map((p) => p.url).filter(Boolean));
  return r.positions
    .filter((f) => /^https?:\/\//.test(f.url) && !seen.has(f.url) && (seen.add(f.url), true))
    .map((f) => ({ ...f, score: Math.max(0, Math.min(100, Math.round(f.score))) }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
}

// What to tell the owner when a request to Claude fails
export function explain(err: unknown): string {
  if (err instanceof Refused) return err.message;
  if (err instanceof Anthropic.AuthenticationError) return 'Claude rejected the API key. Check ANTHROPIC_API_KEY';
  if (err instanceof Anthropic.PermissionDeniedError) return 'This API key is not allowed to do that';
  if (err instanceof Anthropic.RateLimitError) return 'Claude is rate limiting this key. Wait a minute and try again';
  if (err instanceof Anthropic.APIConnectionError) return 'Could not reach Claude. Try again';
  if (err instanceof Anthropic.APIError) return err.status && err.status >= 500 ? 'Claude is having trouble right now. Try again shortly' : `Claude refused the request (${err.status ?? 'error'})`;
  return 'Something went wrong. Try again';
}
