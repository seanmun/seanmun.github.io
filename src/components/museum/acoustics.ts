// File: src/components/museum/acoustics.ts
// Purpose: The museum's sound, as a place. The music comes out of a pair of
// speakers on the wall of whichever room you are in, heard from where the
// camera stands and the way it faces, and each room answers with its own
// reverb. The reverb is not a preset: its length comes from the room's
// real size and what it is made of (Sabine's formula), and its first
// echoes from how far away the walls are.

import { COURSE, GALLERY, LOBBY, ROOM_SLUGS, VAULT, roomBounds, vaultPoint, type V3 } from './layout';

const SOUND_SPEED = 343; // m/s
// A bare concrete hall rings for five seconds, which turns music to mud:
// the longest any room is allowed to ring
const RT_MAX = 2.6;
// How far either side of a doorway you hear both rooms
const DOOR_BLEND = 2.5;
// Reverb loudness against the direct sound, before each room's own share
const WET = 5;

interface Space {
  id: string;
  // metres: across, along the walk, floor to ceiling
  w: number; l: number; h: number;
  // average share of sound the surfaces soak up (0 mirror, 1 open window)
  absorb: number;
  // how much faster the highs die than the lows: soft rooms are duller
  damp: number;
  speakers: [V3, V3];
  outdoors?: boolean;
  muffle?: number; // Hz: a low-pass on everything, for the bunker underground
}

function indoor(id: string, b: { x0: number; x1: number; z0: number; z1: number; h: number }, absorb: number, damp: number, mid = false): Space {
  const y = Math.min(b.h - 1, 4.6);
  // Up on the far wall, a pair either side; in the long gallery, half way down
  const z = mid ? (b.z0 + b.z1) / 2 : b.z1 + 1.2;
  const inset = mid ? 0.6 : 3;
  return {
    id, w: b.x1 - b.x0, l: b.z0 - b.z1, h: b.h, absorb, damp,
    speakers: [[b.x0 + inset, y, z], [b.x1 - inset, y, z]],
  };
}

// What each room is made of, as the share of sound its surfaces absorb
const ROOM_SURFACES: Record<string, [absorb: number, damp: number]> = {
  'kinetic-email': [0.26, 0.55], // salon: parquet, rugs, drapes, plaster, furniture
  'money-never-sleeps': [0.13, 0.3], // a court: hardwood and hard walls
  outlooksucks: [0.42, 0.75], // office: carpet, ceiling tile, cubicle fabric
  'rocket-pool-tour': [0.3, 0.6], // pool hall: felt, carpet, wood panel
  'human-diet': [0.17, 0.4], // a museum hall: stone, glass cases, painted backdrops
};

// In walking order, front door to back
const INDOORS: Space[] = [
  indoor('lobby', LOBBY, 0.09, 0.2), // raw concrete and skylights
  indoor('gallery', GALLERY, 0.14, 0.3, true), // plaster and a hard floor
  ...ROOM_SLUGS.slice(0, -1).map((slug, i) => indoor(slug, roomBounds(i), ...ROOM_SURFACES[slug])),
];
// The course: the speakers are on the museum's back wall, so the music
// falls behind you as you walk out onto the grass. Nothing to echo off.
const OUTDOORS: Space = {
  id: 'course', w: 60, l: 60, h: 30, absorb: 1, damp: 0, outdoors: true,
  speakers: [[-7, 5.5, COURSE.z0 - 0.6], [7, 5.5, COURSE.z0 - 0.6]],
};
// The bunker under the bunker: a tight concrete corridor, with the music
// coming down the hatch
const BUNKER: Space = {
  id: 'vault', w: VAULT.half * 2, l: VAULT.end - VAULT.open[0], h: VAULT.ceil - VAULT.floor, absorb: 0.05, damp: 0.25,
  speakers: [vaultPoint(0, -0.5, 0.4), vaultPoint(0, 0.5, 0.4)],
  muffle: 900,
};
const SPACES = [...INDOORS, OUTDOORS, BUNKER];
// The cross walls between the spaces along the walk, front to back
const WALLS = INDOORS.map((_, i) => (i === 0 ? LOBBY.z1 : i === 1 ? GALLERY.z1 : roomBounds(i - 2).z1));

// Sabine: a room rings for 0.161 x volume / absorption. Absorption is every
// surface times what it soaks up, plus a little lost to the air itself.
export function sabine(s: Space) {
  const volume = s.w * s.l * s.h;
  const surface = 2 * (s.w * s.l + s.w * s.h + s.l * s.h);
  const absorption = surface * s.absorb + 4 * 0.002 * volume;
  return { volume, absorption, rt60: (0.161 * volume) / absorption };
}

// The room's answer to a clap. Discrete echoes first, at the delays the
// walls, floor and ceiling really give; then a dense tail of noise that
// dies away over the room's ring time, its highs sooner than its lows.
function impulse(ctx: BaseAudioContext, s: Space, rt: number) {
  const rate = ctx.sampleRate;
  const length = Math.ceil(rate * (rt * 1.15 + 0.1));
  const buffer = ctx.createBuffer(2, length, rate);
  const first = Math.min(s.w, s.l, s.h) / SOUND_SPEED; // nearest surface and back
  const paths = [s.h, s.w, s.l, Math.hypot(s.w, s.h), Math.hypot(s.l, s.h), Math.hypot(s.w, s.l), 2 * s.h, 2 * s.w];
  let energy = 0;
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    let low = 0;
    for (let i = Math.floor(first * rate); i < length; i++) {
      const t = i / rate;
      const rise = Math.min(1, (t - first) / 0.03);
      // a one-pole low-pass that closes as the tail goes on
      const open = 1 - s.damp * Math.min(1, t / rt);
      low += open * (Math.random() * 2 - 1 - low);
      data[i] = low * rise * Math.exp((-6.908 * t) / rt);
    }
    paths.forEach((d, k) => {
      const at = Math.floor((d / SOUND_SPEED) * rate * (1 + 0.013 * (c ? k : -k)));
      if (at < length) data[at] += ((k % 2 ? -1 : 1) * (1 - s.absorb) * 2.4) / (1 + d / 5) * ((k + c) % 2 ? 0.7 : 1);
    });
    for (let i = 0; i < length; i++) energy += data[i] * data[i];
  }
  // Same loudness from every room's reverb; how much of it you hear is set
  // by the room (wet) and not by how long its tail happens to be
  const norm = 1 / Math.sqrt(energy / 2);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < length; i++) data[i] *= norm;
  }
  return buffer;
}

// Which rooms you can hear from here, and how much of each: the one you are
// in, plus the next one as you come up to its doorway
export function hearing(x: number, y: number, z: number): { id: string; share: number }[] {
  let k = 0;
  while (k < WALLS.length && z < WALLS[k]) k++;
  const along = [...INDOORS, OUTDOORS];
  const shares = new Map<string, number>();
  const before = k > 0 ? WALLS[k - 1] - z : Infinity; // distance to the wall behind (toward the front door)
  const after = k < WALLS.length ? z - WALLS[k] : Infinity;
  const near = Math.min(before, after);
  const other = near < DOOR_BLEND ? 0.5 * (1 - near / DOOR_BLEND) : 0;
  shares.set(along[k].id, 1 - other);
  if (other > 0) shares.set(along[before < after ? k - 1 : k + 1].id, other);
  // Going down the hatch: the open air gives way to the corridor
  const under = Math.min(1, Math.max(0, (0.2 - y) / 2));
  if (under > 0) {
    shares.forEach((v, id) => shares.set(id, v * (1 - under)));
    shares.set(BUNKER.id, under);
  }
  return [...shares].map(([id, share]) => ({ id, share }));
}

export interface RoomSound {
  resume(): Promise<boolean>;
  // 0..1 over so many milliseconds
  level(to: number, ms: number): void;
  // Call every frame with where the visitor's head is and how it faces
  hear(ear: [number, number, number, number, number, number]): void;
  debug(): unknown;
  dispose(): void;
}

interface Rig { space: Space; gains: GainNode[]; rt: number; wet: number; share: number }

export function createRoomSound(el: HTMLAudioElement, flat = false): RoomSound {
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctor();
  const source = ctx.createMediaElementSource(el);
  const master = ctx.createGain();
  master.gain.value = 0;
  // Catches the peaks when two rooms and their reverbs add up in a doorway
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -9;
  limiter.ratio.value = 6;
  limiter.attack.value = 0.005;
  limiter.release.value = 0.2;
  master.connect(limiter).connect(ctx.destination);

  // What actually reaches each ear, for checking the result
  const taps = [ctx.createAnalyser(), ctx.createAnalyser()];
  const ears = ctx.createChannelSplitter(2);
  limiter.connect(ears);
  taps.forEach((tap, c) => { tap.fftSize = 2048; ears.connect(tap, c); });

  const split = ctx.createChannelSplitter(2);
  source.connect(split);
  if (flat) source.connect(master);

  // A room's speakers and reverb are only built the first time it is heard
  const rigs = new Map<string, Rig>();
  const rigFor = (id: string) => {
    const made = rigs.get(id);
    if (made) return made;
    const space = SPACES.find((s) => s.id === id)!;
    const { absorption, rt60 } = sabine(space);
    const rt = Math.min(RT_MAX, rt60);
    // Everything this room plays goes through its share: 0 when you are
    // elsewhere, so its speakers and reverb fall silent and cost nothing
    const share = [ctx.createGain(), ctx.createGain()];
    const through = (node: AudioNode) => {
      if (!space.muffle) return node;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = space.muffle;
      return node.connect(filter);
    };
    const rig: Rig = { space, gains: share, rt, wet: 0, share: 0 };

    let reverb: ConvolverNode | null = null;
    if (!space.outdoors) {
      rig.wet = Math.min(0.6, WET / Math.sqrt(absorption));
      reverb = ctx.createConvolver();
      reverb.normalize = false;
      reverb.buffer = impulse(ctx, space, rt);
      const wet = ctx.createGain();
      wet.gain.value = rig.wet;
      reverb.connect(wet).connect(master);
    }

    share.forEach((gain, c) => {
      gain.gain.value = 0;
      split.connect(gain, c);
      const feed = through(gain);
      // The left channel from the left speaker, the right from the right
      const speaker = ctx.createPanner();
      speaker.panningModel = 'HRTF';
      speaker.distanceModel = 'inverse';
      speaker.refDistance = 6;
      speaker.rolloffFactor = 0.6;
      speaker.maxDistance = 80;
      const [x, y, z] = space.speakers[c];
      if (speaker.positionX) { speaker.positionX.value = x; speaker.positionY.value = y; speaker.positionZ.value = z; }
      else speaker.setPosition(x, y, z);
      feed.connect(speaker).connect(master);
      // and both into the room: reverb comes from everywhere, not from a spot
      if (reverb) feed.connect(reverb);
    });
    rigs.set(id, rig);
    return rig;
  };

  let last: [number, number, number, number, number, number] | null = null;

  return {
    // A browser that is still waiting for a touch leaves resume() pending
    // for good, so give it a moment and report whether sound is running
    async resume() {
      if (ctx.state === 'running') return true;
      await Promise.race([ctx.resume().catch(() => undefined), new Promise((done) => setTimeout(done, 300))]);
      return (ctx.state as AudioContextState) === 'running';
    },
    level(to, ms) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setValueAtTime(master.gain.value, now);
      master.gain.linearRampToValueAtTime(to, now + ms / 1000);
    },
    hear(ear) {
      last = ear;
      if (flat) return;
      const [x, y, z, fx, fy, fz] = ear;
      const L = ctx.listener;
      if (L.positionX) {
        L.positionX.value = x; L.positionY.value = y; L.positionZ.value = z;
        L.forwardX.value = fx; L.forwardY.value = fy; L.forwardZ.value = fz;
        L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0;
      } else {
        L.setPosition(x, y, z);
        L.setOrientation(fx, fy, fz, 0, 1, 0);
      }
      const heard = hearing(x, y, z);
      heard.forEach(({ id }) => rigFor(id));
      const now = ctx.currentTime;
      rigs.forEach((rig, id) => {
        const share = heard.find((h) => h.id === id)?.share ?? 0;
        if (share === rig.share) return;
        rig.share = share;
        // equal power, so a doorway is no louder or quieter than a room
        rig.gains.forEach((gain) => gain.gain.setTargetAtTime(Math.sqrt(share), now, 0.06));
      });
    },
    debug() {
      const rms = taps.map((tap) => {
        const data = new Float32Array(tap.fftSize);
        tap.getFloatTimeDomainData(data);
        return Math.sqrt(data.reduce((sum, v) => sum + v * v, 0) / data.length);
      });
      return {
        state: ctx.state, flat, ear: last, level: master.gain.value,
        left: +rms[0].toFixed(4), right: +rms[1].toFixed(4),
        rooms: [...rigs.values()].map((r) => ({ id: r.space.id, share: +r.share.toFixed(2), rt: +r.rt.toFixed(2), wet: +r.wet.toFixed(2) })),
      };
    },
    dispose() {
      void ctx.close();
    },
  };
}

// Every room's numbers, for the record and for checking the reverbs
export function acousticsTable() {
  return SPACES.map((s) => {
    const { volume, absorption, rt60 } = sabine(s);
    return { id: s.id, size: [s.w, s.l, s.h], volume: Math.round(volume), absorption: +absorption.toFixed(1), sabine: +rt60.toFixed(2), rt: s.outdoors ? 0 : +Math.min(RT_MAX, rt60).toFixed(2) };
  });
}

// Measures how long a generated reverb really rings (Schroeder's method:
// the time to fall from -5 to -35 dB, doubled), to check it against Sabine
export function measureReverbs() {
  const ctx = new OfflineAudioContext(2, 1, 48000);
  return SPACES.filter((s) => !s.outdoors).map((s) => {
    const rt = Math.min(RT_MAX, sabine(s).rt60);
    const data = impulse(ctx, s, rt).getChannelData(0);
    const tail = new Float64Array(data.length);
    let sum = 0;
    for (let i = data.length - 1; i >= 0; i--) { sum += data[i] * data[i]; tail[i] = sum; }
    const db = (i: number) => 10 * Math.log10(tail[i] / tail[0]);
    let a = 0, b = 0;
    for (let i = 0; i < data.length; i++) { if (!a && db(i) <= -5) a = i; if (!b && db(i) <= -35) { b = i; break; } }
    return { id: s.id, target: +rt.toFixed(2), measured: +(((b - a) / 48000) * 2).toFixed(2) };
  });
}
