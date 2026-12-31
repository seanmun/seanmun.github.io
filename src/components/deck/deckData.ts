// File: src/components/deck/deckData.ts
// Purpose: What the Deck reskin adds on top of src/data/projects.ts: each
// project's suit, the short line on the card face, and the art it shows.

import { projects, type Project } from '@/data/projects';

export type Suit = 'ai' | 'sport' | 'world' | 'lab' | 'special';
// screen: a site screenshot floating over a blurred copy of itself.
// full: art that fills the card. glyph: a drawn symbol, for cards with no art.
export type ArtMode = 'screen' | 'full' | 'glyph';
export type CardKind = 'project' | 'museum' | 'classified' | 'blank';

interface DeckMeta {
  suit: Suit;
  tag: string;
  line: string;
  mode: ArtMode;
  art: string;
}

const meta: Record<string, DeckMeta> = {
  'kinetic-email': { suit: 'ai', tag: 'PLATFORM · EMAIL', line: 'Describe an email in plain English. Get two production builds back.', mode: 'full', art: '/media/deck/kinetic-scope.jpg' },
  'bolt': { suit: 'world', tag: 'GAME · MARKETING', line: 'A 3D game that carries one email from Deploy to the click, and sells Kinetic on the way.', mode: 'screen', art: '/media/bolt/title.jpg' },
  'money-never-sleeps': { suit: 'sport', tag: 'FANTASY · DYNASTY', line: 'Fantasy sports on real contracts, for groups who take it seriously.', mode: 'screen', art: '/media/mns/front-office.jpg' },
  'outlooksucks': { suit: 'ai', tag: 'BUILDER · EMAIL', line: "An email builder for the one inbox that still renders like it's 2007.", mode: 'screen', art: '/media/outlooksucks/hero.jpg' },
  'buddy-cup': { suit: 'sport', tag: 'GOLF · MATCH PLAY', line: 'Ryder-Cup-style match play for the buddy golf trip.', mode: 'screen', art: '/media/buddycup/arcade-matchup.jpg' },
  'human-diet': { suit: 'world', tag: '3D · TIMELINE', line: 'Walk through 300,000 years of eating.', mode: 'full', art: '/media/humandiet/walk.jpg' },
  'lansdale-96': { suit: 'world', tag: 'MULTIPLAYER · VR', line: 'A multiplayer snow day in the neighborhood I grew up in.', mode: 'full', art: '/media/lansdale/deli.jpg' },
  'agent-army': { suit: 'ai', tag: 'BOTS · AGENTS', line: 'A fleet of bots and agents, each with one job it does relentlessly.', mode: 'glyph', art: 'bot' },
  'to-posterity': { suit: 'ai', tag: 'VOICE · LEGACY', line: 'Answer out loud. It becomes a letter, then a film in your own voice.', mode: 'screen', art: '/media/posterity/home.jpg' },
  'rocket-pool-tour': { suit: 'sport', tag: 'LEAGUE · CRM', line: 'The full stack for a new pro billiards league.', mode: 'screen', art: '/media/rocket/home.jpg' },
  'amber-mode': { suit: 'lab', tag: 'THEME · SLEEP', line: 'A warm screen theme that cuts blue light in the evening.', mode: 'screen', art: '/media/deck/amber.jpg' },
  'ordinalframe': { suit: 'lab', tag: 'HARDWARE · BITCOIN', line: 'A Raspberry Pi turned into a living frame for Bitcoin Ordinals.', mode: 'full', art: '/media/ordinalframe/display.jpg' },
  'rumbleraffle': { suit: 'sport', tag: 'WRESTLING · POOLS', line: 'Royal Rumble pools with random entrant numbers and live eliminations.', mode: 'screen', art: '/media/deck/rumble.jpg' },
  'draftdaytrades': { suit: 'sport', tag: 'DRAFTS · POOLS', line: 'Confidence-point prediction pools for every major draft.', mode: 'screen', art: '/media/deck/ddt.jpg' },
};

export interface DeckCard extends DeckMeta {
  key: string;
  no: string;
  title: string;
  kind: CardKind;
  status: Project['status'];
  project?: Project;
  // Special cards have no project entry: their page is these few fields
  blurb?: string;
  cta?: { label: string; url: string };
}

const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);

export const projectCount = projects.length;

export const deck: DeckCard[] = [
  ...projects.map((project, i): DeckCard => {
    const m = meta[project.slug] ?? {
      suit: 'lab' as Suit, tag: 'PROJECT', line: project.description.split('. ')[0] + '.', mode: 'glyph' as ArtMode, art: 'spark',
    };
    return { ...m, key: project.slug, no: pad(i + 1), title: project.title, kind: 'project', status: project.status, project };
  }),
  {
    key: 'museum', no: 'M', title: 'The Museum', kind: 'museum', status: 'Prod', suit: 'world',
    tag: '3D WALK-THROUGH', line: 'The same work, hung in a museum you can walk around.', mode: 'full', art: '/media/museum/door.jpg',
    blurb: 'A 3D museum of the work. Walk in, look around, and find the projects on the walls.',
    cta: { label: 'Walk in', url: '/museum' },
  },
  {
    key: 'classified', no: '?', title: 'Classified', kind: 'classified', status: 'Prod', suit: 'special',
    tag: 'KNOCK TO ENTER', line: '', mode: 'full', art: '',
    blurb: 'This one stays face down. The back room has a door, and the door has a password.',
    cta: { label: 'Knock on the door', url: '/projects/classified' },
  },
  {
    key: 'blank', no: pad(projects.length + 1), title: 'Your idea here', kind: 'blank', status: 'Dev', suit: 'special',
    tag: 'BLANK CARD', line: "A rough idea is enough. I'll reply within a day.", mode: 'full', art: '',
    blurb: "A rough idea is enough. I'll reply within a day, usually with questions, sometimes with a sketch.",
    cta: { label: 'Start an inquiry', url: '/#work-with-me' },
  },
];

export const suits: { id: Suit | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'ai', label: 'AI' },
  { id: 'sport', label: 'Sport' },
  { id: 'world', label: 'World' },
  { id: 'lab', label: 'Lab' },
];

export const suitCount = (id: Suit | 'all') =>
  id === 'all' ? projectCount : deck.filter((c) => c.suit === id).length;
