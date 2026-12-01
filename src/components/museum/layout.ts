// File: src/components/museum/layout.ts
// Purpose: The museum floor plan and the camera's route through it. Shared
// by the 3D engine (to build walls and fly the camera) and the HTML overlay
// (captions and the room map), so the two can never disagree.
//
// World units are meters. The visitor walks toward -Z: lobby, then the
// gallery, then one room per project, each opening onto the next.

export type V3 = [number, number, number];

export interface MuseumProject {
  slug: string;
  title: string;
  description: string;
  status: string;
  techStack: string[];
  link: string;
}

export interface Station {
  id: string;
  label: string; // shown in the caption and the room map
  sub: string;
  artist?: string; // credit for a recreated artwork
  panel?: number; // tour stops: index into that room's hologram panels
  place?: V3; // where the panel floats: [right, up, distance] from the camera
  group: string; // room map heading this station belongs to
  slug?: string; // project rooms: opens that project's placard
  pos: V3;
  look: V3;
  narrow?: { pos: V3; look: V3 }; // a different view on tall, narrow screens
  fog?: string; // fog color and range here, when not the room's
  fogRange?: [number, number];
  knock?: boolean; // the classified door: the caption offers a knock
  about?: boolean; // the front desk: the caption offers the links about Sean
}

// ---------- room tours ----------
// A room with a tour walks the visitor through its project in a few stops,
// each with a hologram panel tied to something in the room. Panel content
// is built on the server from the project's case study (see museum/page).

export interface PanelContent {
  kicker: string;
  title: string;
  body: string;
  bullets: string[];
  chips: string[];
  stats: { label: string; value: string }[];
  links: { label: string; href: string; external?: boolean }[];
  figure?: PanelFigure;
}

// A device drawn into a panel beside its text (sample data only)
export type PanelFigure = 'watch-score';

// A panel's copy comes from the case study section with this heading.
// `bullets` replaces the section's bullets when they're too long to read
// standing up, or when the stop shows something the section doesn't cover.
// `line` is the stop's narration: one short sentence, written to be said
// aloud, about what the visitor is looking at (see TOUR_LINES). When a stop
// has one, the panel shows just its heading and that sentence; the detail
// stays in the case study. `title` replaces the heading on the panel.
export type TourPanel = (
  | { kind: 'overview' }
  | { kind: 'section'; heading: string; bullets?: string[] }
  | { kind: 'finale'; heading?: string; bullets?: string[]; link?: { label: string; href: string }; figure?: PanelFigure }
) & { line?: string; title?: string };

// The narration, stop by stop, in each room's tour order. Three stops a
// room, each in front of one of its displays and about the one thing that
// display shows. One sentence a
// stop, short enough to read in a few seconds (and the script for a voice
// guide later). A stop's entry is its line, or [title, line] to rename its
// panel too.
const TOUR_LINES: Record<string, (string | [string, string])[]> = {
  'kinetic-email': [
    'Most emails are static brochures. Describe one to Kinetic.email and it builds it interactive, twice, so every inbox gets the best version it can run.',
    ['Three ways in', 'Describe an email to the AI, watch the AMP build run live in Gmail, or bring an old email to life.'],
    ['Bolt', 'The ad is a game: Bolt is free in your browser, and every level teaches a real email idea.'],
  ],
  'money-never-sleeps': [
    ['Real money problems', 'A dynasty league on real NBA salary cap rules: every player costs what his contract pays, and the prize pot is held in crypto.'],
    ['Bump', 'Bump is your AI general manager: tap the mic, ask out loud, and he answers with the facts on screen.'],
    ['One login. Every game.', "Five games now share one app: NBA and WNBA dynasty, NFL pick'em, PGA golf and March Madness."],
  ],
  outlooksucks: [
    ['The problem', "Classic Outlook draws email with Microsoft Word's engine. The ticker runs through about 200 web features it breaks."],
    ['Build it visually', 'Build the email from brand-approved blocks, click any text to edit it, and download a real Outlook template.'],
    ['AI that edits', 'Describe the email or attach a design, and Claude drafts it from those same blocks. It never writes HTML.'],
  ],
  'rocket-pool-tour': [
    'The Rocket Pool Tour is a pro billiards league built around a new game, Rocket Run-Out, from Hall of Famer Rodney Morris.',
    ['Every rack, rated', 'The score tracker rates each rack from four taps: the break, ball-in-hand, balls pocketed and the 8.'],
    ['A deck for every partner', 'Every brand the league pitches gets its own deck, generated from one record and an industry template.'],
  ],
  'human-diet': [
    ['300,000 years', 'We ate one broadly stable diet for nearly all of history. Scroll, and three people walk 300,000 years of how it changed.'],
    ['Bodies that follow the data', "The walkers' height and weight follow the evidence for each era, down to what they wear."],
    ['Modelled in Blender', 'Its world is more than 80 objects modelled in Blender, from the rigged walkers to the woolly mammoth.'],
  ],
  'buddy-cup': [
    'Buddy Cup runs a Ryder-Cup-style golf trip from one phone: players, tee times, matchups and a live leaderboard.',
    ['Real match play', "It scores real match play, with handicap strokes hole by hole, and reads a course's scorecard from a photo."],
    ['On the course', 'On the course, enter scores from the iPhone app or straight from your Apple Watch.'],
  ],
};

export interface TourStop {
  id: string;
  label: string;
  panel: TourPanel;
  pos: V3;
  look: V3;
  place: V3;
  narrow?: { pos: V3; look: V3 };
}

export function roomTour(slug: string, index: number): TourStop[] | null {
  const stops = tourStops(slug, index);
  const lines = TOUR_LINES[slug];
  if (!stops || !lines) return stops;
  return stops.map((stop, i) => {
    const entry = lines[i];
    if (!entry) return stop;
    const [title, line] = typeof entry === 'string' ? [undefined, entry] : entry;
    return { ...stop, panel: { ...stop.panel, line, ...(title ? { title } : {}) } };
  });
}

// Where each room's tour stops, and what its panel draws on
function tourStops(slug: string, index: number): TourStop[] | null {
  const r = roomBounds(index);
  // Shared viewpoints: the screen on the left wall, seen at an angle so the
  // panel can float to its right, and the way out by the far doorway
  const screen = (heading: string, label = 'The screen'): TourStop => ({
    id: 'screen', label, panel: { kind: 'section', heading },
    // framed from the wall it hangs on (x0), so it holds whatever the room's width
    pos: [r.x0 + 6.4, 1.8, r.zc + 3.6], look: [r.x0, 2.4, r.zc - 1.6], place: [1.0, -0.05, 2.4],
    // phones: square on to it, far enough back to see it whole
    narrow: { pos: [r.x0 + 11.6, 1.75, r.zc + 0.4], look: [r.x0, 1.9, r.zc + 0.4] },
  });
  const finale = (heading: string): TourStop => ({
    id: 'finale', label: 'Before you go', panel: { kind: 'finale', heading },
    pos: [-1.6, 1.7, r.z1 + 5.2], look: [-2.5, 1.9, r.z1], place: [0.75, -0.1, 2.5],
  });
  const arrive = (look: V3, place: V3 = [-0.6, 0.12, 2.5]): TourStop => ({
    id: 'arrive', label: 'Arrive', panel: { kind: 'overview' }, pos: [ROOM.doorX, 1.75, r.z0 - 1.5], look, place,
  });
  switch (slug) {
    case 'kinetic-email':
      return [
        // straight to the film on the left wall, over the fireplace, the card
        // floating to its right. It hangs high: phones step back across the room
        { ...screen('Interactive email, without the hacks', 'The film'), id: 'arrive', panel: { kind: 'overview' },
          pos: [r.x0 + 7.8, 1.8, r.zc + 3.2], look: [r.x0, 2.5, r.zc - 0.5], // its screen is the widest: stand back to see it whole
          narrow: { pos: [2.6, 1.75, r.zc + 0.4], look: [r.x0, 2.4, r.zc + 0.4] } },
        { id: 'atwork', label: 'The app at work', panel: { kind: 'section', heading: 'Interactive email, without the hacks', bullets: [
          'Describe it: the AI Playground turns a plain-English prompt into an interactive build',
          'Live in the inbox: the AMP version runs right in Gmail, carousels and forms included',
          'Kineticize: drop in an old email and pick the part that should come alive',
        ] },
          // Desktop: the three screens on the back wall, left of the panel's
          // spot on the right. Phones: back far enough to see all three
          pos: [-1.88, 1.75, r.z1 + 7.5], look: [-1.88, 2.05, r.z1], place: [0.95, -0.05, 2.4],
          narrow: { pos: [-4.5, 1.75, r.z1 + 13.6], look: [-4.5, 1.15, r.z1] } },
        { id: 'finale', label: 'Bolt', panel: { kind: 'finale', heading: 'Bolt: the game that markets it', link: { label: 'Play Bolt', href: 'https://bolt.kinetic.email/' } },
          pos: [4.0, 1.75, r.z1 + 5.8], look: [SALON.phoneX, 2.1, r.z1], place: [-1.05, -0.05, 2.5],
          narrow: { pos: [SALON.phoneX, 1.75, r.z1 + 9.6], look: [SALON.phoneX, 2.1, r.z1] } },
      ];
    case 'outlooksucks':
      return [
        { id: 'crt', label: 'The cubicle', panel: { kind: 'section', heading: 'The problem, in one ticker' }, pos: [3.2, 1.5, r.zc + 0.6], look: [4.0, 1.0, r.zc - 2.1], place: [-0.55, 0.25, 2.2],
          // phones: square on to the monitor, on the right of the desk
          narrow: { pos: [4.25, 1.5, r.zc + 0.8], look: [4.45, 1.0, r.zc - 2.1] } },
        screen('Edit on the email itself'),
        { id: 'ai', label: 'The AI', panel: { kind: 'finale', heading: 'AI that edits, not generates' }, pos: [-1.2, 1.75, r.z1 + 5.6], look: [-3.9, 2.3, r.z1], place: [1.05, -0.05, 2.5] },
      ];
    case 'buddy-cup': {
      // Outdoors: out the back door onto the hole
      const C = COURSE;
      return [
        { id: 'arrive', label: 'Out on the course', panel: { kind: 'overview' }, pos: [C.doorX, 1.75, C.z0 - 1.6], look: [C.green.x - 1, 0.9, C.green.z], place: [0.95, 0.05, 2.5] },
        // on the green, facing the cup standings on a phone by the flag; the card
        // floats to its right, clear of the screen
        { id: 'green', label: 'The green', panel: { kind: 'section', heading: 'Signature features' },
          pos: [C.standings.x + 1.0, 1.7, C.standings.z + 6.7], look: [C.standings.x + 1.8, 2.0, C.standings.z - 0.3], place: [1.05, -0.05, 2.5],
          // phones: square on to the standings
          narrow: { pos: [C.standings.x + 1.2, 1.75, C.standings.z + 8.0], look: [C.standings.x, 2.1, C.standings.z] } },
        { id: 'finale', label: 'Before you go', panel: { kind: 'finale', heading: 'On the course: iPhone and Apple Watch', figure: 'watch-score' }, pos: [C.phone.x - 4.4, 1.75, C.phone.z + 6.2], look: [C.phone.x, 2.0, C.phone.z], place: [-0.95, -0.05, 2.5] },
      ];
    }
    case 'rocket-pool-tour':
      return [
        arrive([3.2, 0.9, r.zc - 1]),
        { id: 'rro', label: 'The RRO app', panel: { kind: 'section', heading: 'The RRO app: every rack, rated' }, pos: [-2.4, 1.75, r.z1 + 5.8], look: [-4.2, 2.1, r.z1], place: [1.05, -0.05, 2.5],
          narrow: { pos: [-4.2, 1.75, r.z1 + 9.6], look: [-4.2, 2.1, r.z1] } },
        { ...screen('A pitch deck for every partner'), id: 'finale', label: 'Before you go',
          // phones: back as far as the pool table allows, not standing in it
          narrow: { pos: [r.x0 + 10.1, 1.75, r.zc + 0.4], look: [r.x0, 1.9, r.zc + 0.4] },
          panel: { kind: 'finale', heading: 'A pitch deck for every partner', bullets: [
          'More than two dozen bespoke decks across ten industries, all from one slide system',
          'Each deck feeds the team CRM: deal status, contacts, and every call, email and meeting logged',
        ] } },
      ];
    case 'human-diet':
      return [
        // phones: clear of the diorama's rocks
        { ...screen('A walk through 300,000 years'), narrow: { pos: [r.x0 + 10.6, 1.75, r.zc + 1.6], look: [r.x0, 1.9, r.zc + 0.4] } },
        { id: 'diorama', label: 'The diorama', panel: { kind: 'section', heading: 'Bodies that follow the data' }, pos: [0.2, 1.7, r.zc + 2.6], look: [3.6, 0.9, r.zc - 1], place: [-0.6, 0.2, 2.4] },
        { id: 'finale', label: 'Before you go', panel: { kind: 'finale', heading: 'Next: a photorealistic world built in Blender' }, pos: [-1.2, 1.7, r.zc - 3.5], look: [3.6, 1.2, r.zc - 1.5], place: [-0.55, 0.0, 2.5] },
      ];
    case 'money-never-sleeps':
      return [
        { id: 'ribbon', label: 'The ribbon board', panel: { kind: 'section', heading: 'A real league, with real money problems' }, pos: [1.4, 1.75, r.zc + 1.0], look: [r.x1, 2.7, r.zc - 1.9], place: [1.05, -0.15, 2.5] },
        { id: 'bump', label: 'Bump', panel: { kind: 'section', heading: 'Bump, your AI general manager' }, pos: [r.x0 + 4.8, 1.8, r.zc + 0.8], look: [r.x0, 2.35, r.zc + 0.4], place: [1.0, -0.05, 2.4] },
        { id: 'hoop', label: 'Every game', panel: { kind: 'finale', heading: 'One login. Every game.' }, pos: [-1.7, 1.7, r.z1 + 6.0], look: [-1.75, 2.45, r.z1 + 0.2], place: [1.1, -0.1, 2.5],
          narrow: { pos: [-3.5, 1.8, r.z1 + 8.8], look: [-3.5, 2.95, r.z1 + 0.2] } },
      ];
    default:
      return null;
  }
}

export const LOBBY = { x0: -9, x1: 9, z0: 6, z1: -14, h: 12 };
export const LOBBY_DOOR = { x: 0, w: 4.2, h: 5.2 }; // into the gallery
// The front desk, right of the gallery door: who built all this. Four
// things on it, one per link (the home page's hero links, less Skills:
// the rooms show those). Resume and AI Philosophy have no href: they open
// over the walk, in place.
export const DESK = { x: 5.6, z: -12.4, w: 2.9, d: 0.75, h: 1.0 };
export type AboutId = 'github' | 'linkedin' | 'resume' | 'ai';
export const ABOUT_LINKS: { id: AboutId; label: string; href?: string }[] = [
  { id: 'github', label: 'GitHub', href: 'https://github.com/seanmun' },
  { id: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/sean-munley/' },
  { id: 'resume', label: 'Resume' },
  { id: 'ai', label: 'AI Philosophy' },
];
export const GALLERY = { x0: -6, x1: 6, z0: -14, z1: -48, h: 8 };
// 18 m square: room to stand back from the work, so walls don't stream past
export const ROOM = { width: 18, depth: 18, h: 6, doorX: 1.8, doorW: 3.2, doorH: 3.6 };

// The Kinetic room is a Haussmann salon (haussmann.ts): a taller ceiling,
// and the right wall opened into a French window, centered on the room.
// win.open is how far its leaves swing in (180 would lie flat on the wall).
export const SALON = {
  h: 7.5,
  win: { w: 4.0, h: 5.2, leaf: 4.2, open: 172 },
  chandelier: { y: 5.1 },
  // the app screens along the back wall, left of the door (centers, x)
  screens: [-6.79, -4.585, -2.295],
  screenY: 2.25,
  phoneX: 6.3, // Bolt, in the bay right of the door
  tvY: 2.95, // the room's own screen, over the fireplace
};
// The coast: the course's grass rolls down the museum's right side to a
// beach, and the ocean beyond. coastX(z) is where the grass ends; the sea
// starts at SEA_X. Seen from the salon's window and from the golf hole.
export const SEA_X = 104;
export const SEA_Y = -9; // the land falls away to the beach: from the museum you see over the water
export const coastX = (z: number) => 86 + 10 * Math.sin(z * 0.025) + 5 * Math.sin(z * 0.061 + 1);

// Room order follows the project grid on the home page, except Buddy Cup:
// its room is outdoors, so it comes last, out the museum's back door
export const ROOM_SLUGS = [
  'kinetic-email',
  'money-never-sleeps',
  'outlooksucks',
  'rocket-pool-tour',
  'human-diet',
  'buddy-cup',
] as const;
export const OUTDOOR_SLUG = 'buddy-cup';

// Buddy Cup's hole, out the back door (world coordinates). z0 is the
// building's back wall; the course runs away from it toward -z.
const COURSE_Z0 = GALLERY.z1 - ROOM.depth * ROOM_SLUGS.indexOf(OUTDOOR_SLUG);
export const COURSE = {
  z0: COURSE_Z0,
  doorX: ROOM.doorX,
  green: { x: -1.5, z: COURSE_Z0 - 19, rx: 9.5, rz: 7, rot: 0.15 },
  cup: { x: 0.6, z: COURSE_Z0 - 20 },
  bunker: { x: -11.4, z: COURSE_Z0 - 12.2, rx: 5.4, rz: 2.6, rot: 0.45 },
  tree: { x: -15, z: COURSE_Z0 - 50 },
  phone: { x: 9.2, z: COURSE_Z0 - 14.5, rotY: -0.5 },
  // a second phone on the green, left of the flag: the cup standings. From
  // the door it stands between the tree and the arrival card, hidden by neither
  standings: { x: -1.7, z: COURSE_Z0 - 17.6, rotY: 0.15 },
};

// The bunker under the bunker: a steel hatch open in the sand trap, stairs
// down, and a short concrete corridor to a door. Laid out in its own frame:
// u runs down the stairs (along the trap's long axis, the way you walk in
// from the green), v across, origin at the trap's center.
export const VAULT = {
  theta: Math.PI - COURSE.bunker.rot, // the frame's turn about y
  half: 0.8, // half the stairwell's width
  open: [-2.2, 2.4] as const, // the hatch opening, in u
  end: 6.8, // the door's wall
  floor: -4.2,
  ceil: -1.6, // the corridor's ceiling
};
export function vaultPoint(u: number, v: number, y: number): V3 {
  const c = Math.cos(VAULT.theta), s = Math.sin(VAULT.theta);
  return [COURSE.bunker.x + u * c + v * s, y, COURSE.bunker.z - u * s + v * c];
}

// OrdinalFrame closes the gallery: on the end wall, left of the doorway
// into the rooms, the last piece of art before the projects. z is the
// wall's face (the partition is 0.4 thick); it faces back down the hall.
export const ORDINAL = { slug: 'ordinalframe', x: -3, z: GALLERY.z1 + 0.2, y: 1.95, src: '/models/museum/gold-frame.glb' };

// Every project the museum shows a placard for
export const PLACARD_SLUGS: readonly string[] = [...ROOM_SLUGS, ORDINAL.slug];

export function roomBounds(index: number) {
  const z0 = GALLERY.z1 - ROOM.depth * index;
  const z1 = z0 - ROOM.depth;
  return { x0: -ROOM.width / 2, x1: ROOM.width / 2, z0, z1, zc: (z0 + z1) / 2, h: ROOM_SLUGS[index] === 'kinetic-email' ? SALON.h : ROOM.h };
}

// ---------- speakers ----------
// The music plays from a pair of speakers in each space, and each pair is
// a real thing in the room, of a kind that belongs there. One list, read by
// the sound (acoustics.ts: where each channel comes from) and by the scene
// (speakers.ts: what stands there), so what you hear is what you see.
// The first of a pair plays the left channel.
export type SpeakerKind =
  | 'column' // lobby: slim line arrays on the concrete, either side of the door
  | 'monitor' // gallery: small white boxes on arms, between the prints
  | 'cabinet' // salon: walnut hi-fi cabinets on legs, flanking the fireplace
  | 'horn' // the court: arena horns under the ribbon board
  | 'ceiling' // the office: round grilles in the ceiling tiles
  | 'wedge' // pool hall: black bar-room boxes up in the corners
  | 'pendant' // natural history hall: bronze cans hung over the floor
  | 'weather'; // the course: white outdoor horns on the clubhouse wall
export interface Speaker {
  kind: SpeakerKind;
  at: V3; // the middle of its grille: where the sound leaves it
  aim: V3; // the point it faces
  mount?: V3; // where its arm meets the wall, or its cord the ceiling
}

const FACE = 0.2; // a cross wall's face stands this far into the room (half its thickness)
function speakerPlan(): Record<string, [Speaker, Speaker]> {
  const room = (slug: (typeof ROOM_SLUGS)[number]) => roomBounds(ROOM_SLUGS.indexOf(slug));
  // A pair mirrored about the room's centre line; x is the right-hand one's
  const mirrored = (kind: SpeakerKind, at: V3, aim: V3, mount?: V3): [Speaker, Speaker] => [
    { kind, at: [-at[0], at[1], at[2]], aim: [-aim[0], aim[1], aim[2]], mount: mount && [-mount[0], mount[1], mount[2]] },
    { kind, at, aim, mount },
  ];
  const salon = room('kinetic-email'), court = room('money-never-sleeps'), office = room('outlooksucks'),
    hall = room('rocket-pool-tour'), diet = room('human-diet');
  const lobbyWall = LOBBY.z1 + FACE, galleryZ = [-30.5, -33.3]; // the gaps between prints, left wall and right
  const fire = salon.zc + 0.4; // the fireplace, under the room's screen
  const back = COURSE.z0 - FACE; // the building's back wall, from outside
  return {
    lobby: mirrored('column', [4.5, 3.3, lobbyWall + 0.14], [4.5, 3.3, 0]),
    gallery: [
      { kind: 'monitor', at: [GALLERY.x0 + 0.42, 3.7, galleryZ[0]], aim: [0, 1.7, galleryZ[0]], mount: [GALLERY.x0, 3.85, galleryZ[0]] },
      { kind: 'monitor', at: [GALLERY.x1 - 0.42, 3.7, galleryZ[1]], aim: [0, 1.7, galleryZ[1]], mount: [GALLERY.x1, 3.85, galleryZ[1]] },
    ],
    // Facing the film over the fireplace, the left channel is on your left
    'kinetic-email': [
      { kind: 'cabinet', at: [salon.x0 + 0.5, 0.68, fire + 1.95], aim: [0, 0.68, fire + 1.95] },
      { kind: 'cabinet', at: [salon.x0 + 0.5, 0.68, fire - 1.95], aim: [0, 0.68, fire - 1.95] },
    ],
    'money-never-sleeps': mirrored('horn', [6.7, 4.05, court.z1 + FACE + 0.8], [2.2, 1.7, court.zc], [6.7, 4.25, court.z1 + FACE]),
    // one tile each, in line with the middle row of lights
    outlooksucks: mirrored('ceiling', [5.7, office.h - 0.012, office.zc - 0.3], [5.7, 0, office.zc - 0.3]),
    'rocket-pool-tour': mirrored('wedge', [8.2, 4.3, hall.z1 + FACE + 0.62], [3, 1.5, hall.zc], [8.2, 4.5, hall.z1 + FACE]),
    'human-diet': mirrored('pendant', [4, 4.1, diet.zc + 2.6], [4, 0, diet.zc + 2.6], [4, diet.h, diet.zc + 2.6]),
    course: mirrored('weather', [7, 4.5, back - 0.75], [3, 1.7, back - 14], [7, 4.7, back]),
  };
}
export const SPEAKERS = speakerPlan();

// Wall pieces in the gallery. side -1 hangs on the left wall, 1 on the right.
export interface GalleryPiece {
  id: string;
  kind: 'model' | 'photo';
  src: string;
  side: -1 | 1;
  z: number;
  title: string;
  note: string;
  y?: number; // bottom edge for models, center for photos
  size?: number; // photos: the longer edge, meters
  artist?: string; // sculptures recreate real artworks: credit the artist
  width?: number; // sculptures: meters, to place the wall label beside them
  labelY?: number; // wall label height, when two pieces share one wall
}

// Photos only. Each wall hangs a print every
// 5.6 m, the right wall offset half a step, so walking down the middle the
// eye moves left, right, left.
const PITCH = 5.6;
const L = (k: number) => -16.5 - PITCH * k;
const R = (k: number) => -16.5 - PITCH / 2 - PITCH * k;

export const GALLERY_PIECES: GalleryPiece[] = [
  // Left wall
  { id: 'moto', kind: 'photo', src: '/media/museum/photos/motoDeath.jpg', side: -1, z: L(0), y: 2.0, size: 1.6, title: 'Last Ride', note: 'Wall mural' },
  { id: 'hoody', kind: 'photo', src: '/media/museum/photos/hoody.jpg', side: -1, z: L(1), y: 2.0, size: 1.6, title: 'Hoody', note: 'Hoodie and flag, in paint' },
  { id: 'surfing', kind: 'photo', src: '/media/museum/photos/surfingEvolution.jpg', side: -1, z: L(2), y: 2.0, size: 1.7, title: 'Surfing Evolution', note: 'A painted wall by the beach' },
  { id: 'vibe', kind: 'photo', src: '/media/museum/photos/vibe.jpg', side: -1, z: L(3), y: 2.0, size: 1.7, title: 'Vibe', note: 'Building mural' },
  { id: 'hang11', kind: 'photo', src: '/media/museum/photos/hang11.jpg', side: -1, z: L(4), y: 2.0, size: 1.5, title: 'Hang 11', note: 'A sneaker on the line' },
  // Right wall
  { id: 'aj1', kind: 'photo', src: '/media/museum/photos/aj1hanging.jpg', side: 1, z: R(0), y: 2.0, size: 1.5, title: 'Hung Up', note: 'Jordan 1s on a sconce' },
  { id: 'love', kind: 'photo', src: '/media/museum/photos/love.jpg', side: 1, z: R(1), y: 2.0, size: 1.6, title: 'Love', note: 'Mural on a city wall' },
  { id: 'framehoop', kind: 'photo', src: '/media/museum/photos/framehoop.jpg', side: 1, z: R(2), y: 2.0, size: 1.5, title: 'Frame Hoop', note: 'A hoop through the print' },
  { id: 'chandelier', kind: 'photo', src: '/media/museum/photos/chandelier.jpg', side: 1, z: R(3), y: 2.0, size: 1.6, title: 'Chandelier', note: 'Shoes hung from crystal' },
  { id: 'beached', kind: 'photo', src: '/media/museum/photos/beachedhoop.jpg', side: 1, z: R(4), y: 2.0, size: 1.5, title: 'Beached Hoop', note: 'Framed print' },
];

// ---------- the walk ----------
// The visitor walks like a person: between two stops the route never cuts
// through a wall, it goes by the doorway. Every wall that crosses the
// building, and the opening in it:
export function doorways(): { z: number; x: number; w: number }[] {
  const indoor = ROOM_SLUGS.filter((slug) => slug !== OUTDOOR_SLUG);
  return [
    { z: LOBBY.z1, x: LOBBY_DOOR.x, w: LOBBY_DOOR.w },
    { z: GALLERY.z1, x: ROOM.doorX, w: ROOM.doorW },
    ...indoor.map((_, i) => ({ z: roomBounds(i).z1, x: ROOM.doorX, w: ROOM.doorW })),
  ];
}

const DOOR_STEP = 1.1; // squared up to a doorway this far before it, and held this far past
const DOOR_SHOULDER = 0.95; // how close to a jamb the walk will pass

// The points to walk through between two stops: for each wall between
// them, one just before its doorway and one just past it. Within the
// opening the walk keeps to the side it was heading for, as people do.
export function walkVia(a: V3, b: V3): V3[] {
  const dir = Math.sign(b[2] - a[2]);
  if (!dir) return [];
  const walls = doorways()
    .filter((d) => (d.z - a[2]) * dir > 0 && (b[2] - d.z) * dir > 0)
    .sort((p, q) => (p.z - q.z) * dir);
  const out: V3[] = [];
  walls.forEach((d) => {
    const t = (d.z - a[2]) / (b[2] - a[2]);
    const slack = Math.max(0, d.w / 2 - DOOR_SHOULDER);
    const x = Math.min(d.x + slack, Math.max(d.x - slack, a[0] + (b[0] - a[0]) * t));
    const y = a[1] + (b[1] - a[1]) * t;
    // a stop that already stands in the doorway is its own waypoint
    if ((d.z - a[2]) * dir > DOOR_STEP + 0.3) out.push([x, y, d.z - dir * DOOR_STEP]);
    if ((b[2] - d.z) * dir > DOOR_STEP + 0.3) out.push([x, y, d.z + dir * DOOR_STEP]);
  });
  return out;
}

// Scroll per stop, in screen heights: room to linger at each piece
export const STEP = 1.35;

const EYE = 1.7;

// A bay seen from the middle of the hall, a little before it, so the view
// angles down the hall rather than square onto the wall.
// Phones see a narrow slice: an angled view down the wall fits both prints.
function bayView(side: -1 | 1, z: number, y = 1.8): Pick<Station, 'pos' | 'look' | 'narrow'> {
  return { pos: [side * 2.0, EYE, z + 1.9], look: [side * 6, y, z], narrow: { pos: [-side * 2.5, EYE, z + 9.3], look: [side * 6, y + 0.1, z + 0.45] } };
}

function piece(id: string) {
  return GALLERY_PIECES.find((p) => p.id === id)!;
}

export function buildStations(projects: MuseumProject[], tours: Record<string, PanelContent[]> = {}): Station[] {
  const stations: Station[] = [
    { id: 'entrance', group: 'Lobby', label: 'Sean Munley', sub: 'Selected works. Scroll to walk in.', pos: [0, EYE, 4.5], look: [0, 4.2, -14] },
    { id: 'mark', group: 'Lobby', label: 'The S', sub: 'Porcelain and gold leaf, on a marble plinth', pos: [0, 2.0, -4.2], look: [0, 1.9, -8.5] },
    { id: 'desk', group: 'Lobby', label: 'The front desk', sub: 'Before you go in: who built all this.', about: true,
      pos: [DESK.x - 1.5, EYE, DESK.z + 3.3], look: [DESK.x - 0.1, 1.15, DESK.z],
      narrow: { pos: [DESK.x - 2.0, EYE, DESK.z + 7.4], look: [DESK.x, 0.9, DESK.z] } },
    { id: 'gallery', group: 'Gallery', label: 'The Gallery', sub: 'Prints from the mood board, under a glass roof', pos: [0, EYE, -11.5], look: [0, 3.1, -32] },
  ];
  stations.push(
    { id: 'prints-right', group: 'Gallery', label: 'Prints', sub: 'Love and Frame Hoop', ...bayView(1, (piece('love').z + piece('framehoop').z) / 2, 1.95) },
    { id: 'prints-left', group: 'Gallery', label: 'Prints', sub: 'Vibe and Hang 11', ...bayView(-1, (piece('vibe').z + piece('hang11').z) / 2, 1.95) },
    ...ordinalStop(projects),
  );

  ROOM_SLUGS.forEach((slug, i) => {
    const p = projects.find((x) => x.slug === slug);
    if (!p) return;
    const r = roomBounds(i);
    const tour = roomTour(slug, i);
    if (tour && tours[slug]?.length === tour.length) {
      tour.forEach((t, k) => {
        stations.push({
          id: `${slug}-${t.id}`, group: p.title, label: p.title, sub: t.label, slug,
          pos: t.pos, look: t.look, panel: k, place: t.place, narrow: t.narrow,
        });
      });
      return;
    }
    stations.push(
      { id: `${slug}-enter`, group: p.title, label: p.title, sub: ROOM_NOTES[slug] ?? '', slug, pos: [ROOM.doorX, 1.75, r.z0 - 1.5], look: enterLook(slug, r.zc) },
      { id: `${slug}-screen`, group: p.title, label: p.title, sub: 'Open the placard to read about it', slug, pos: [r.x0 + 4.8, 1.8, r.zc + 0.8], look: [r.x0, 2.35, r.zc + 0.4] },
    );
  });
  // Past the last room, in the trap beside the green: the hatch, then down
  // the stairs to the door of the classified projects
  if (stations.some((st) => st.slug === OUTDOOR_SLUG)) {
    stations.push(
      { id: 'bunker-hatch', group: 'Classified', label: 'The bunker', sub: 'Every course has one. This one goes down.',
        pos: vaultPoint(-3.7, 0.15, 1.85), look: vaultPoint(1.2, 0, -2.6), fog: '#c3d0da', fogRange: [32, 185],
        narrow: { pos: vaultPoint(-5.4, 0.1, 2.5), look: vaultPoint(1.0, 0, -2.6) } },
      { id: 'bunker-door', group: 'Classified', label: 'Classified', sub: 'Members only. Knock, and have the password ready.',
        pos: vaultPoint(3.3, 0, VAULT.floor + 1.7), look: vaultPoint(VAULT.end, 0, VAULT.floor + 1.25), fog: '#17130f', fogRange: [6, 32], knock: true },
    );
  }
  return stations;
}

function ordinalStop(projects: MuseumProject[]): Station[] {
  const p = projects.find((x) => x.slug === ORDINAL.slug);
  if (!p) return [];
  return [{
    id: 'ordinalframe', group: 'Gallery', label: p.title, slug: p.slug,
    sub: 'Bitcoin Ordinals on a Raspberry Pi, in a gold frame',
    // centered on the frame, far enough back that a phone fits it whole
    pos: [ORDINAL.x + 0.2, 1.75, ORDINAL.z + 5.2], look: [ORDINAL.x + 0.2, ORDINAL.y - 0.15, ORDINAL.z],
  }];
}

// Where each room's entrance view points: at the thing that makes the room
function enterLook(slug: string, zc: number): V3 {
  switch (slug) {
    case 'kinetic-email': return [7, 2.7, zc - 0.4]; // the French window
    case 'money-never-sleeps': return [-3, 2.4, zc - 4]; // the hoop and ribbon board
    case 'outlooksucks': return [3.6, 1.1, zc - 2.2]; // into the cubicle
    case 'rocket-pool-tour': return [3.2, 0.9, zc - 1]; // the table
    case 'human-diet': return [3.6, 1.0, zc - 1.2]; // the diorama
    default: return [-3, 2.0, zc - 2];
  }
}

export const ROOM_NOTES: Record<string, string> = {
  'kinetic-email': 'A Paris salon, with interactive email at work on the wall',
  'money-never-sleeps': 'Center court, with the market on the ribbon board',
  outlooksucks: 'A cubicle, circa 2007. Outlook is still rendering.',
  'buddy-cup': 'Out the back door, onto the course. Match play, scored live.',
  'rocket-pool-tour': 'The pool hall: a pro billiards league, start to finish',
  'human-diet': 'A natural history diorama, 300,000 years of eating',
};
