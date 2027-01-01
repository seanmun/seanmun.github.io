'use client';
// File: src/components/deck/CardBust.tsx
// Purpose: The 3D bust on card 00, fixed to the card like a head leaning out
// of a window. It is drawn on a flat canvas laid over the card, but the scene
// copies the card's own tilt and flip every frame (same perspective as the
// CSS), so the head turns with the card: face on at the front, in profile as
// the card turns, and from behind, over the top edge, once it is face down.
// - The bust stands upright with its shoulders inside the art window, behind the card
//   face, showing only through it; the head rises past the window's top.
// - Face down, only what clears the card's top edge shows.
// - The head still glances at the pointer while the card is face up.

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { PORTRAIT_MODEL, type PortraitGaze } from '@/components/ui/LivingPortrait';

const PERSPECTIVE = 1100; // px, the same as .me in deck.module.css
const CARD_W = 270; // the size the numbers below were tuned at; everything scales from the real width
const UNIT = 192; // px per model unit
const SILL = 62; // px from the card's bottom edge to the bottom of the art window
const SIDE = 10; // px from the card's side edges to the window's
// The bust stands upright inside the window, its shoulders behind the card face and its
// face level with it. No forward lean: that made the head look down.
const BACK = 0.3; // how far behind the card face the bust's middle stands, as a share of its depth
const LEAN = 0; // radians
const MAX_YAW = 0.42;
const MAX_PITCH = 0.2;
const IDLE_AFTER_MS = 3500;

interface CardBustProps {
  className?: string;
  card: React.RefObject<HTMLDivElement | null>; // the .me element: carries --rx --ry --h and holds the flipping part
  gaze?: React.RefObject<PortraitGaze | null>;
}

export default function CardBust({ className = '', card, gaze }: CardBustProps) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const el = card.current;
    const flipEl = el?.querySelector<HTMLElement>('[data-flipped]');
    if (!host || !el || !flipEl) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = PORTRAIT_MODEL.exposure;
    renderer.localClippingEnabled = true;
    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    host.appendChild(canvas);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = environment;
    const key = new THREE.DirectionalLight(0xffffff, 1.1);
    key.position.set(-1.5, 1.8, 2.5);
    scene.add(key);

    // One scene unit is one CSS pixel and the camera stands where the CSS
    // perspective puts the eye, so the bust and the card agree at every angle
    const camera = new THREE.PerspectiveCamera(30, 1, 50, 4000);
    camera.position.set(0, 0, PERSPECTIVE);

    const W = el.offsetWidth, H = el.offsetHeight, k = W / CARD_W;
    const tilt = new THREE.Group();
    const lift = new THREE.Group();
    const flip = new THREE.Group();
    const lean = new THREE.Group(); // hinged at the bust's foot
    const bust = new THREE.Group();
    scene.add(tilt); tilt.add(lift); lift.add(flip); flip.add(lean); lean.add(bust);

    // Unseen shapes that only fill the depth buffer, so the card hides what it should.
    const unseen = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
    const sheet = (w: number, h: number, x: number, y: number) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), unseen);
      m.position.set(x, y, 0);
      m.renderOrder = -1;
      return m;
    };
    const winHalf = W / 2 - SIDE * k, winFoot = -H / 2 + SILL * k;
    // Face up: the card face around the window, carried on far past the card's edges. What
    // is behind the face shows only through the window; the slot is open at the top, so the
    // head is never cut by the card's top border, and nothing is hidden above the card
    const surround = new THREE.Group();
    surround.add(
      sheet(3000, 3000, -winHalf - 1500, H / 2 - 1500), // up to the card's top edge and no higher:
      sheet(3000, 3000, winHalf + 1500, H / 2 - 1500), // above it the whole head shows
      sheet(winHalf * 2, 3000, 0, winFoot - 1500),
    );
    // Face down: a wall as wide as the page, up to the card's top edge, so of everything
    // on the far side only the head above that edge shows
    const wall = sheet(6000, 3000, 0, H / 2 - 1500);
    wall.position.z = -2; // a hair on the viewer's side, so the cut edge of the bust cannot show through
    // Face down, a lid just clear of the part of the bust on the viewer's side, hiding it
    // where it would lie over the card's back. Being nearer the eye it looms larger than
    // the card, so it is made that much smaller and covers the card exactly.
    const lid = sheet(W, H, 0, 0);
    flip.add(surround, wall, lid);

    // The art window's bottom and sides, as cuts in the card's own space, moved with it each frame
    const edges = [
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -winFoot),
      new THREE.Plane(new THREE.Vector3(1, 0, 0), winHalf),
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), winHalf),
    ];
    const cuts = edges.map((p) => p.clone());
    let sideDown = winHalf; // face down the sides come in, so the nearer shoulders stay within the card's outline
    let faceUp: boolean | null = null;

    const resize = () => {
      const w = host.offsetWidth, h = host.offsetHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(h / 2 / PERSPECTIVE));
      camera.updateProjectionMatrix();
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(host);
    resize();

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    let disposed = false;
    loader.load(PORTRAIT_MODEL.url, (gltf) => {
      if (disposed) return;
      const model = gltf.scene;
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      model.position.sub(box.getCenter(new THREE.Vector3()));
      model.traverse((o) => {
        const mesh = o as THREE.Mesh;
        const list = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        list.forEach((m) => { m.clippingPlanes = cuts; });
      });
      bust.add(model);
      bust.scale.setScalar(UNIT * k);
      // Stood on the bottom of the art window (a little below it, so the cut is hidden)
      const tall = size.y * UNIT * k, deep = size.z * UNIT * k;
      lean.position.set(0, winFoot - 6 * k, -deep * BACK);
      lean.rotation.x = LEAN;
      bust.position.y = tall / 2;
      const near = deep * (0.5 + BACK) + 6 * k; // how far the bust reaches on the viewer's side when face down
      const shrink = (PERSPECTIVE - near) / PERSPECTIVE;
      lid.scale.set(shrink, shrink, 1);
      sideDown = (W / 2) * shrink - 6 * k;
      lid.position.z = -near;
      host.dataset.loaded = 'true';
    });

    let targetYaw = 0, targetPitch = 0, lastPointerAt = -Infinity;
    const lookAt = (x: number, y: number) => {
      const rect = el.getBoundingClientRect();
      const dx = x - (rect.left + rect.width / 2);
      const dy = y - (rect.top + rect.height / 2);
      targetYaw = THREE.MathUtils.clamp((dx / (window.innerWidth * 0.5)) * MAX_YAW, -MAX_YAW, MAX_YAW);
      targetPitch = THREE.MathUtils.clamp((dy / (window.innerHeight * 0.5)) * MAX_PITCH, -MAX_PITCH, MAX_PITCH);
      lastPointerAt = performance.now();
    };
    const onPointerMove = (e: PointerEvent) => { if (e.pointerType === 'mouse') lookAt(e.clientX, e.clientY); };
    if (canHover && !reduceMotion) window.addEventListener('pointermove', onPointerMove, { passive: true });

    let visible = true;
    const intersection = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    intersection.observe(host);

    const num = (name: string) => parseFloat(el.style.getPropertyValue(name)) || 0;
    const rad = THREE.MathUtils.degToRad;
    let yaw = 0, pitch = 0, frame = 0, last = performance.now();
    const tick = (now: number) => {
      const dt = THREE.MathUtils.clamp((now - last) / 1000, 0, 0.05);
      last = now;
      if (visible) {
        // Where the card is right now, straight from the CSS that moves it
        tilt.rotation.set(-rad(num('--rx')), rad(num('--ry')), 0);
        lift.position.z = num('--h') * 20;
        const m = getComputedStyle(flipEl).transform;
        let turn = 0;
        if (m.startsWith('matrix3d(')) {
          const n = m.slice(9, -1).split(',').map(Number);
          turn = Math.atan2(-n[2], n[0]);
        }
        flip.rotation.y = turn;

        if (!reduceMotion) {
          const t = now / 1000;
          const point = gaze?.current;
          if (point && now < point.until) lookAt(point.x, point.y);
          if (now - lastPointerAt > IDLE_AFTER_MS) {
            targetYaw = 0.2 * Math.sin(t * 0.35) + 0.06 * Math.sin(t * 0.9);
            targetPitch = 0.05 * Math.sin(t * 0.27);
          }
          const ease = 1 - Math.exp(-dt * 4);
          yaw += (targetYaw - yaw) * ease;
          pitch += (targetPitch - pitch) * ease;
          // Glances only while face up; turned away, the head holds still with the card
          const facing = Math.max(0, Math.cos(turn));
          bust.rotation.set(pitch * facing, yaw * facing, 0);
        }
        const up = Math.cos(turn) >= 0;
        if (up !== faceUp) {
          faceUp = up;
          surround.visible = up;
          wall.visible = !up;
          lid.visible = !up;
        }
        scene.updateMatrixWorld();
        edges[1].constant = edges[2].constant = up ? winHalf : sideDown;
        cuts.forEach((p, i) => p.copy(edges[i]).applyMatrix4(flip.matrixWorld));
        renderer.render(scene, camera);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', onPointerMove);
      resizeObserver.disconnect();
      intersection.disconnect();
      scene.traverse((object) => {
        const mesh = object as THREE.Mesh;
        mesh.geometry?.dispose();
        const materials = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
        materials.forEach((material) => {
          Object.values(material).forEach((value) => { if (value instanceof THREE.Texture) value.dispose(); });
          material.dispose();
        });
      });
      environment.dispose();
      pmrem.dispose();
      renderer.dispose();
      canvas.remove();
    };
  }, [card, gaze]);

  return <div ref={hostRef} aria-hidden="true" className={className} />;
}
