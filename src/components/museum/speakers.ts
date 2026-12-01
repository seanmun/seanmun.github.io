// File: src/components/museum/speakers.ts
// Purpose: The speakers you can see. The music is heard from a pair of
// points in each space (acoustics.ts); this builds the thing that stands at
// each of those points, of a kind that belongs in its room: line arrays in
// the concrete lobby, walnut cabinets in the salon, arena horns on the
// court, grilles in the office ceiling. Both read the same list
// (layout.ts, SPEAKERS), so a speaker is always where its sound is.
//
// Weight: each kind is modelled once, facing +z from the middle of its
// grille, as one merged mesh per material; a pair shares it.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as T from './textures';
import { SPEAKERS, type SpeakerKind } from './layout';

type Track = <X extends { dispose(): void }>(x: X) => X;
type Model = {
  parts: { geo: THREE.BufferGeometry; mat: THREE.Material }[];
  back: number; // how far behind the grille its arm or cord fixes
  arm?: { r: number; mat: THREE.Material };
  shadow: boolean;
};

const GRILLE_TILE = 0.11; // metres across one tile of the punched-hole texture (16 holes)

export function buildSpeakers(o: { scene: THREE.Scene; track: Track }) {
  const { scene, track } = o;
  const holes = track(T.perforated());
  const cloth = track(T.weave());
  const wood = track(T.grain('#5d3b22', 61, 0.22));
  const mat = (color: string, p: THREE.MeshStandardMaterialParameters = {}) =>
    track(new THREE.MeshStandardMaterial({ color, roughness: 0.6, ...p }));

  // A model is gathered as loose pieces, then merged by material
  const gather = () => {
    const by = new Map<THREE.Material, THREE.BufferGeometry[]>();
    const add = (m: THREE.Material, g: THREE.BufferGeometry, x = 0, y = 0, z = 0) => {
      g.translate(x, y, z);
      by.set(m, [...(by.get(m) ?? []), g]);
    };
    const done = () => [...by].map(([m, geos]) => {
      const flat = geos.map((g) => (g.index ? g.toNonIndexed() : g));
      const geo = track(mergeGeometries(flat, false));
      [...geos, ...flat].forEach((g) => g.dispose());
      return { geo, mat: m };
    });
    return { add, done };
  };
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  // A round part whose axis runs front to back (r0 at the front)
  const barrel = (r0: number, r1: number, len: number, seg = 28) => new THREE.CylinderGeometry(r0, r1, len, seg).rotateX(Math.PI / 2);
  // Grille faces: the hole pattern laid at its true size
  const tiled = (g: THREE.BufferGeometry, w: number, h: number, tile = GRILLE_TILE) => {
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile);
    return g;
  };
  const face = (w: number, h: number, tile?: number) => tiled(new THREE.PlaneGeometry(w, h), w, h, tile);
  const disc = (r: number) => tiled(new THREE.CircleGeometry(r, 40), 2 * r, 2 * r);

  const flare = (matOut: THREE.Material, rim: THREE.Material = matOut): Model => {
    // A reflex horn: an exponential flare, a rolled rim, the driver behind
    const m = gather();
    const LEN = 0.36, THROAT = 0.035, MOUTH = 0.28;
    const prof = Array.from({ length: 15 }, (_, i) => {
      const t = i / 14;
      return new THREE.Vector2(THROAT * Math.exp(Math.log(MOUTH / THROAT) * t), -LEN * (1 - t));
    });
    m.add(matOut, new THREE.LatheGeometry(prof, 40).rotateX(Math.PI / 2));
    m.add(rim, new THREE.TorusGeometry(MOUTH, 0.012, 8, 40));
    m.add(matOut, barrel(0.05, 0.078, 0.05), 0, 0, -LEN - 0.02);
    m.add(matOut, barrel(0.078, 0.078, 0.12), 0, 0, -LEN - 0.1);
    m.add(matOut, barrel(0.078, 0.05, 0.03), 0, 0, -LEN - 0.175);
    return { parts: m.done(), back: LEN + 0.19, arm: { r: 0.02, mat: matOut }, shadow: true };
  };

  const MODELS: Record<SpeakerKind, () => Model> = {
    // A slim line array, flat on the concrete
    column() {
      const m = gather();
      const body = mat('#27282b', { roughness: 0.45, metalness: 0.35 });
      m.add(body, box(0.2, 2.0, 0.13), 0, 0, -0.065);
      m.add(mat('#6c6f75', { map: holes, roughness: 0.4, metalness: 0.5 }), face(0.16, 1.9), 0, 0, 0.002);
      for (const y of [-0.985, 0.985]) m.add(mat('#3d3f44', { roughness: 0.35, metalness: 0.6 }), box(0.21, 0.03, 0.14), 0, y, -0.065);
      return { parts: m.done(), back: 0.13, shadow: true };
    },
    // A small white gallery speaker on a ball-jointed arm
    monitor() {
      const m = gather();
      const body = mat('#efede8', { roughness: 0.55 });
      m.add(body, box(0.2, 0.32, 0.17), 0, 0, -0.085);
      m.add(mat('#d6d5d0', { map: holes, roughness: 0.5 }), face(0.17, 0.29), 0, 0, 0.002);
      return { parts: m.done(), back: 0.17, arm: { r: 0.012, mat: body }, shadow: true };
    },
    // A walnut hi-fi cabinet on four tapered legs, a cloth front in a frame
    cabinet() {
      const m = gather();
      const W = 0.52, H = 0.96, D = 0.36;
      const walnut = mat('#ffffff', { map: wood, roughness: 0.42 });
      const dark = mat('#2c1b10', { roughness: 0.5 });
      m.add(walnut, box(W, H, D), 0, 0, -D / 2);
      m.add(mat('#c2a878', { map: cloth, roughness: 1 }), face(W - 0.08, H - 0.1, 0.05), 0, 0, 0.004);
      for (const y of [-(H - 0.05) / 2, (H - 0.05) / 2]) m.add(walnut, box(W, 0.05, 0.014), 0, y, 0.007);
      for (const x of [-(W - 0.04) / 2, (W - 0.04) / 2]) m.add(walnut, box(0.04, H, 0.014), x, 0, 0.007);
      for (const x of [-0.2, 0.2]) for (const z of [-0.06, -D + 0.06]) m.add(dark, new THREE.CylinderGeometry(0.024, 0.014, 0.2, 10), x, -H / 2 - 0.1, z);
      m.add(mat('#b48a3c', { roughness: 0.32, metalness: 0.85 }), box(0.07, 0.02, 0.006), 0, -H / 2 + 0.11, 0.008);
      return { parts: m.done(), back: D, shadow: true };
    },
    // Arena horns: dark metal, the mouth rimmed in the court's cyan light
    horn: () => flare(mat('#59606a', { roughness: 0.3, metalness: 0.7, side: THREE.DoubleSide }),
      track(new THREE.MeshBasicMaterial({ color: new THREE.Color('#00e5ff').multiplyScalar(1.3), toneMapped: false }))),
    // The same horn in weatherproof white, for the clubhouse wall
    weather: () => flare(mat('#e6e5df', { roughness: 0.5, metalness: 0.05, side: THREE.DoubleSide })),
    // A round grille set in a ceiling tile (it faces down)
    ceiling() {
      const m = gather();
      m.add(mat('#f4f3ee', { roughness: 0.5 }), barrel(0.15, 0.165, 0.012, 48), 0, 0, -0.006);
      m.add(mat('#deddd7', { map: holes, roughness: 0.6 }), disc(0.132), 0, 0, 0.001);
      return { parts: m.done(), back: 0, shadow: false };
    },
    // A bar-room PA box: black vinyl, chrome corners, a woofer and a horn slot
    wedge() {
      const m = gather();
      const W = 0.38, H = 0.6, D = 0.3;
      const vinyl = mat('#131315', { roughness: 0.95 });
      const chrome = mat('#b9bcc2', { roughness: 0.25, metalness: 0.9 });
      const steel = mat('#55585e', { roughness: 0.4, metalness: 0.7 });
      m.add(vinyl, box(W, H, D), 0, 0, -D / 2);
      m.add(mat('#232427', { roughness: 0.8 }), new THREE.PlaneGeometry(W - 0.04, H - 0.04), 0, 0, 0.001);
      // the woofer: a paper cone in a steel ring, a dust cap in its middle
      m.add(mat('#2f2f31', { roughness: 0.9 }), new THREE.CircleGeometry(0.128, 36), 0, -0.1, 0.003);
      m.add(steel, new THREE.TorusGeometry(0.135, 0.014, 8, 36), 0, -0.1, 0.006);
      m.add(vinyl, new THREE.SphereGeometry(0.045, 16, 10).scale(1, 1, 0.4), 0, -0.1, 0.004);
      // the horn: a dark slot in a steel frame
      m.add(mat('#070708', { roughness: 0.6 }), new THREE.PlaneGeometry(0.25, 0.1), 0, 0.18, 0.004);
      for (const y of [0.125, 0.235]) m.add(steel, box(0.27, 0.012, 0.014), 0, y, 0.006);
      for (const x of [-0.13, 0.13]) m.add(steel, box(0.012, 0.122, 0.014), x, 0.18, 0.006);
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [0, 1]) {
        m.add(chrome, box(0.05, 0.05, 0.05), x * (W / 2 - 0.02), y * (H / 2 - 0.02), z ? -D + 0.02 : -0.02);
      }
      return { parts: m.done(), back: D, arm: { r: 0.022, mat: steel }, shadow: true };
    },
    // A bronze can hung on a cord, its grille facing the floor
    pendant() {
      const m = gather();
      const bronze = mat('#4d3b29', { roughness: 0.42, metalness: 0.6 });
      m.add(bronze, barrel(0.12, 0.12, 0.26, 36), 0, 0, -0.13);
      m.add(bronze, barrel(0.12, 0.03, 0.1, 36), 0, 0, -0.31);
      m.add(bronze, new THREE.TorusGeometry(0.115, 0.008, 8, 36));
      m.add(mat('#9a8463', { map: holes, roughness: 0.5, metalness: 0.3 }), disc(0.108), 0, 0, 0.002);
      return { parts: m.done(), back: 0.36, arm: { r: 0.006, mat: mat('#1c1a18', { roughness: 0.7 }) }, shadow: true };
    },
  };

  const built = new Map<SpeakerKind, Model>();
  const dir = new THREE.Vector3(), from = new THREE.Vector3(), to = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (const pair of Object.values(SPEAKERS)) {
    for (const s of pair) {
      const model = built.get(s.kind) ?? built.set(s.kind, MODELS[s.kind]()).get(s.kind)!;
      const g = new THREE.Group();
      g.position.set(...s.at);
      dir.set(...s.aim).sub(g.position).normalize();
      // (straight down has no "up" to look along)
      if (Math.abs(dir.y) > 0.99) g.rotation.x = dir.y < 0 ? Math.PI / 2 : -Math.PI / 2;
      else g.lookAt(...s.aim);
      for (const p of model.parts) {
        const mesh = new THREE.Mesh(p.geo, p.mat);
        mesh.castShadow = model.shadow;
        mesh.receiveShadow = true;
        g.add(mesh);
      }
      scene.add(g);
      // Its arm to the wall, or its cord to the ceiling, with a boss where it fixes
      if (s.mount && model.arm) {
        from.set(...s.mount);
        to.copy(g.position).addScaledVector(dir, -model.back);
        const len = from.distanceTo(to);
        const arm = new THREE.Mesh(track(new THREE.CylinderGeometry(model.arm.r, model.arm.r, len, 10)), model.arm.mat);
        arm.position.copy(from).add(to).multiplyScalar(0.5);
        arm.quaternion.setFromUnitVectors(up, to.clone().sub(from).normalize());
        const boss = new THREE.Mesh(track(new THREE.SphereGeometry(model.arm.r * 2.4, 14, 10)), model.arm.mat);
        boss.position.copy(from);
        scene.add(arm, boss);
      }
    }
  }
}
