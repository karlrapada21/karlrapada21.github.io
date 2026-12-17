/* ============================================================
   Mosslight Isle — living details: koi in the river, butterflies
   dancing over the flowers, and birds circling the sky.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import { Batch, makeSmoothMaterial } from './build.js';
import { TAU, rr, clamp, mulberry32 } from './core.js';
import { RIVER_Y, riverZ, riverHalf, terrainHeight } from './world.js';

/* ---------------- koi ---------------- */

function buildKoiMesh(bodyColor, patchColor, material) {
  const b = new Batch();
  /* plump body, nose toward +Z */
  b.sphere(0.22, 14, 10, bodyColor, 0, 0, 0, { sx: 0.72, sy: 0.56, sz: 1.72 });
  b.sphere(0.15, 12, 9, bodyColor, 0, 0.005, 0.26, { sx: 0.78, sy: 0.62, sz: 0.9 });
  /* colour patches */
  b.sphere(0.12, 10, 8, patchColor, 0.075, 0.055, 0.08, { sx: 0.85, sy: 0.45, sz: 1.15 });
  b.sphere(0.1, 10, 8, patchColor, -0.06, 0.055, -0.14, { sx: 0.8, sy: 0.42, sz: 1.0 });
  /* pectoral fins */
  b.sphere(0.09, 8, 6, patchColor, 0.15, -0.02, 0.14, { sx: 1.2, sy: 0.25, sz: 0.62, rz: -0.5, ry: 0.6 });
  b.sphere(0.09, 8, 6, patchColor, -0.15, -0.02, 0.14, { sx: 1.2, sy: 0.25, sz: 0.62, rz: 0.5, ry: -0.6 });
  /* dorsal ridge */
  b.sphere(0.08, 8, 5, bodyColor, 0, 0.11, -0.02, { sx: 0.32, sy: 0.85, sz: 1.4 });
  /* tiny eyes */
  b.sphere(0.022, 6, 5, 0x2a221d, 0.08, 0.04, 0.35);
  b.sphere(0.022, 6, 5, 0x2a221d, -0.08, 0.04, 0.35);
  return b.build(material, { cast: false, receive: false, name: 'koi-body' });
}

function buildKoiTail(bodyColor, patchColor, material) {
  const b = new Batch();
  b.sphere(0.13, 10, 8, bodyColor, 0.06, 0, -0.1, { sx: 0.42, sy: 0.55, sz: 1.35, rz: -0.42 });
  b.sphere(0.13, 10, 8, patchColor, -0.06, 0, -0.1, { sx: 0.42, sy: 0.55, sz: 1.35, rz: 0.42 });
  return b.build(material, { cast: false, receive: false, name: 'koi-tail' });
}

function createKoi(scene) {
  const material = makeSmoothMaterial({ roughness: 0.5 });
  const configs = [
    { cx: -4.2, amp: 4.4, side: -0.85, speed: 0.22, phase: 0.2, size: 1.05, body: 0xf07a3a, patch: 0xfff3e2 },
    { cx: 1.6, amp: 3.0, side: 0.8, speed: 0.19, phase: 2.1, size: 0.86, body: 0xfff4e6, patch: 0xe0502f },
    { cx: 5.6, amp: 2.4, side: -0.5, speed: 0.27, phase: 4.0, size: 0.78, body: 0xffc24a, patch: 0xf58a3c },
    { cx: -1.4, amp: 3.4, side: 0.3, speed: 0.21, phase: 1.1, size: 0.94, body: 0xf26b3f, patch: 0xfff2dc },
    { cx: 4.6, amp: 3.6, side: 0.85, speed: 0.16, phase: 5.3, size: 0.82, body: 0xffe8cc, patch: 0xd94b35 },
  ];

  const fishes = configs.map((cfg) => {
    const group = new THREE.Group();
    const body = buildKoiMesh(cfg.body, cfg.patch, material);
    body.scale.setScalar(cfg.size);
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, 0, -0.31 * cfg.size);
    const tail = buildKoiTail(cfg.body, cfg.patch, material);
    tail.scale.setScalar(cfg.size);
    tailPivot.add(tail);
    group.add(body, tailPivot);
    scene.add(group);
    return { cfg, group, tailPivot };
  });

  return {
    update(dt, t) {
      for (const f of fishes) {
        const { cfg } = f;
        const w = t * cfg.speed + cfg.phase;
        const x = cfg.cx + Math.sin(w) * cfg.amp;
        const dx = Math.cos(w) * cfg.amp * cfg.speed;
        const wob = t * 0.7 + cfg.phase * 1.7;
        const sw = Math.sin(wob) * 0.32;
        const z = riverZ(x) + cfg.side + sw;
        const dz = Math.cos(wob) * 0.7 * 0.32;
        f.group.position.set(x, RIVER_Y - 0.115, z);
        f.group.rotation.y = Math.atan2(dx, dz);
        f.group.rotation.z = Math.sin(t * 2.1 + cfg.phase) * 0.06;
        f.tailPivot.rotation.y = Math.sin(t * 6.4 + cfg.phase) * 0.55 + 0.15;
      }
    },
  };
}

/* ---------------- butterflies ---------------- */

function createButterflies(scene) {
  const wingMat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
  const bodyMat = new THREE.MeshBasicMaterial({ color: 0x4b3a2e });
  const bodyGeo = new THREE.CylinderGeometry(0.024, 0.03, 0.22, 6);
  bodyGeo.rotateX(Math.PI / 2);

  const pairs = [
    [0xffd35e, 0xf0a93a],
    [0x8ec9f5, 0x62a6dd],
    [0xf7a8bd, 0xe884a1],
    [0xfff3dc, 0xf1d5a9],
    [0xc9aaf0, 0xa583dc],
    [0xf4a45e, 0xde8038],
    [0xaed782, 0x8cbb64],
  ];
  const anchors = [
    [-5.6, -22.4, 2.6, 1.6],
    [6.8, -15.1, 2.8, 1.5],
    [-10.8, -12.4, 3.2, 1.9],
    [14.4, 13.4, 2.5, 1.9],
    [-6.4, 29.8, 3.8, 2.3],
    [8.6, 37.2, 3.6, 2.2],
    [-13.2, 18.2, 3.4, 2.0],
  ];

  const makeWing = (dir, fore, hind) => {
    const b = new Batch();
    const g1 = new THREE.PlaneGeometry(0.34, 0.26);
    g1.rotateX(-Math.PI / 2);
    g1.translate(dir * 0.17, 0, 0.035);
    const g2 = new THREE.PlaneGeometry(0.22, 0.18);
    g2.rotateX(-Math.PI / 2);
    g2.translate(dir * 0.11, 0, -0.125);
    b.add(g1, fore, 0, 0, 0);
    b.add(g2, hind, 0, 0, 0);
    return b.build(wingMat, { cast: false, receive: false });
  };

  const list = anchors.map(([ax, az, rx, rz], i) => {
    const [fore, hind] = pairs[i % pairs.length];
    const baseY = terrainHeight(ax, az);
    const g = new THREE.Group();
    const pL = new THREE.Group();
    const pR = new THREE.Group();
    pL.add(makeWing(1, fore, hind));
    pR.add(makeWing(-1, fore, hind));
    g.add(pL, pR, new THREE.Mesh(bodyGeo, bodyMat));
    scene.add(g);
    return {
      g,
      pL,
      pR,
      ax,
      az,
      rx,
      rz,
      baseY,
      ph: i * 1.73 + 0.4,
      speed: 0.85 + (i % 3) * 0.15,
    };
  });

  return {
    update(dt, t) {
      for (const b of list) {
        const ph = b.ph;
        const w = t * 0.44 * b.speed + ph;
        const x = b.ax + Math.sin(w) * b.rx + Math.sin(t * 1.25 + ph) * 0.45;
        const z = b.az + Math.cos(w * 0.8 + ph * 1.3) * b.rz;
        const dx = Math.cos(w) * b.rx * 0.44 * b.speed + Math.cos(t * 1.25 + ph) * 0.56;
        const dz = -Math.sin(w * 0.8 + ph * 1.3) * b.rz * 0.8 * 0.44 * b.speed;
        const y = b.baseY + 1.25 + Math.sin(t * 0.9 + ph) * 0.38 + Math.sin(t * 2.3 + ph) * 0.1;
        b.g.position.set(x, y, z);
        b.g.rotation.y = Math.atan2(dx, dz);
        b.g.rotation.z = Math.sin(t * 1.7 + ph) * 0.16;
        const flap = 0.42 + Math.sin(t * 16 * b.speed + ph) * 0.62;
        b.pL.rotation.z = flap + 0.12;
        b.pR.rotation.z = -(flap + 0.12);
      }
    },
  };
}

/* ---------------- birds wheeling overhead ---------------- */

function createBirds(scene) {
  const wingMat = new THREE.MeshBasicMaterial({ color: 0x567080, side: THREE.DoubleSide });
  const bodyMat = new THREE.MeshBasicMaterial({ color: 0x4c6472 });

  const makeWing = (dir) => {
    const g = new THREE.PlaneGeometry(1.0, 0.28);
    g.rotateX(-Math.PI / 2);
    g.translate(dir * 0.5, 0, 0.02);
    const m = new THREE.Mesh(g, wingMat);
    return m;
  };
  const bodyGeo = new THREE.SphereGeometry(0.12, 8, 6);
  bodyGeo.scale(0.8, 0.8, 2.4);

  const routes = [
    { cx: -2, cy: 18.5, cz: 6, r: 22, speed: 0.16, ph: 0.0, dir: 1, s: 1.0 },
    { cx: -2, cy: 21.0, cz: 6, r: 17, speed: 0.2, ph: 2.2, dir: 1, s: 0.85 },
    { cx: 6, cy: 23.0, cz: 20, r: 14, speed: 0.22, ph: 4.1, dir: -1, s: 0.9 },
    { cx: -14, cy: 17.5, cz: -16, r: 16, speed: 0.18, ph: 1.2, dir: 1, s: 0.95 },
    { cx: 12, cy: 25.0, cz: 16, r: 12, speed: 0.24, ph: 3.3, dir: -1, s: 0.8 },
    { cx: 0, cy: 27.0, cz: -4, r: 26, speed: 0.14, ph: 5.0, dir: 1, s: 0.9 },
  ];

  const list = routes.map((r) => {
    const g = new THREE.Group();
    const pL = new THREE.Group();
    const pR = new THREE.Group();
    pL.add(makeWing(1));
    pR.add(makeWing(-1));
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    g.add(pL, pR, body);
    g.scale.setScalar(r.s);
    scene.add(g);
    return { g, pL, pR, ...r };
  });

  return {
    update(dt, t) {
      for (const b of list) {
        const w = t * b.speed * b.dir + b.ph;
        const x = b.cx + Math.cos(w) * b.r;
        const z = b.cz + Math.sin(w) * b.r;
        const y = b.cy + Math.sin(t * 0.42 + b.ph) * 1.1;
        const dx = -Math.sin(w) * b.r * b.speed * b.dir;
        const dz = Math.cos(w) * b.r * b.speed * b.dir;
        b.g.position.set(x, y, z);
        b.g.rotation.y = Math.atan2(dx, dz);
        b.g.rotation.z = Math.sin(w) * 0.18 * b.dir;
        const glide = 0.55 + 0.45 * Math.sin(t * 0.45 + b.ph);
        const flap = (0.18 + Math.sin(t * 6.8 + b.ph) * 0.5) * glide;
        b.pL.rotation.z = flap;
        b.pR.rotation.z = -flap;
      }
    },
  };
}

/* ---------------- public builder ---------------- */

export function buildCritters(scene) {
  const koi = createKoi(scene);
  const butterflies = createButterflies(scene);
  const birds = createBirds(scene);
  return {
    update(dt, t) {
      koi.update(dt, t);
      butterflies.update(dt, t);
      birds.update(dt, t);
    },
  };
}
