/* ============================================================
   Mosslight Isle — the hilltop windmill, path lanterns and the
   overlook pier with its bench at the southern edge of the island.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import { Batch, addBeam, makeGlowTexture } from './build.js';
import { TAU } from './core.js';
import { WINDMILL, PIER, terrainHeight, BRIDGE } from './world.js';

/* ---------------- hilltop windmill with turning sails ---------------- */

function buildWindmill(ctx) {
  const { solid, scene, solidMat, colliders } = ctx;
  const { x, z } = WINDMILL;
  const gy = terrainHeight(x, z);

  /* stone base, plaster tower, timber bands */
  solid.cyl(2.0, 2.46, 1.9, 10, 0xa9a294, x, gy + 0.95, z);
  solid.cyl(1.55, 1.98, 0.24, 10, 0xbbb4a5, x, gy + 1.98, z);
  solid.cyl(1.15, 1.72, 4.6, 10, 0xf0e3c8, x, gy + 4.35, z);
  solid.cyl(1.5, 1.56, 0.14, 10, 0x7a5638, x, gy + 3.2, z);
  solid.cyl(1.2, 1.26, 0.14, 10, 0x7a5638, x, gy + 5.85, z);
  solid.ico(0.32, 0, 0x9b968b, x - 1.3, gy + 0.95, z + 1.1, { sy: 0.6 });
  solid.ico(0.26, 0, 0x8f8a80, x + 1.45, gy + 0.9, z - 0.8, { sy: 0.6 });

  /* terracotta cap */
  solid.cone(1.52, 1.38, 10, 0xb5583f, x, gy + 7.32, z);
  solid.cyl(1.5, 1.56, 0.12, 10, 0x6f4a34, x, gy + 6.68, z);
  solid.ico(0.17, 1, 0xe7bb5c, x, gy + 8.12, z);
  solid.cyl(0.035, 0.035, 0.55, 6, 0x6f5438, x, gy + 7.92, z);

  /* door + little windows on the face toward the play area */
  solid.box(0.78, 1.35, 0.12, 0x3f7466, x + 0.12, gy + 2.74, z + 1.6);
  solid.box(0.95, 0.14, 0.2, 0x7a5638, x + 0.12, gy + 3.48, z + 1.6);
  solid.box(0.46, 0.62, 0.1, 0xffd889, x + 0.05, gy + 4.72, z + 1.32);
  solid.box(0.58, 0.1, 0.16, 0x7a5638, x + 0.05, gy + 4.36, z + 1.33);
  solid.box(0.34, 0.46, 0.1, 0xffd889, x - 1.12, gy + 3.9, z + 0.7, { ry: -0.9 });

  /* hub faces the cottage & bridge */
  const yaw = Math.atan2(BRIDGE.x - x, (BRIDGE.z0 + BRIDGE.z1) / 2 - z);
  const hub = new THREE.Group();
  const hubOff = 1.42;
  hub.position.set(x + Math.sin(yaw) * hubOff, gy + 5.2, z + Math.cos(yaw) * hubOff);
  hub.rotation.y = yaw;

  const b = new Batch();
  b.add(new THREE.CylinderGeometry(0.3, 0.36, 0.5, 12), 0x6a4b35, 0, 0, -0.12, { rx: Math.PI / 2 });
  b.sphere(0.28, 12, 8, 0x5c4130, 0, 0, 0.18, { sz: 0.6 });
  b.ico(0.08, 0, 0xe7bb5c, 0, 0, 0.38);

  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + 0.26;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    addBeam(b, [ux * 0.28, uy * 0.28, 0.05], [ux * 3.55, uy * 3.55, 0.05], 0.12, 0x7a5638, { round: true, segments: 5 });
    b.box(0.82, 2.25, 0.045, 0xf3e6c9, ux * 2.25, uy * 2.25, -0.015, { rz: a });
    for (const s of [1.35, 2.2, 3.05, 3.42]) {
      b.box(0.95, 0.065, 0.065, 0x8a6242, ux * s, uy * s, 0.07, { rz: a });
    }
    for (const off of [-0.43, 0.43]) {
      b.box(0.06, 2.3, 0.06, 0x8a6242, ux * 2.25 - uy * off, uy * 2.25 + ux * off, 0.075, { rz: a });
    }
  }
  hub.add(b.build(solidMat, { cast: true, receive: true, name: 'windmill-sails' }));
  scene.add(hub);

  colliders.push({ type: 'circle', x, z, r: 2.35 });
  return hub;
}

/* ---------------- lanterns along the paths ---------------- */

function buildPathLanterns(ctx) {
  const { solid, scene, foliage } = ctx;
  const glowTex = makeGlowTexture(
    [
      [0, 'rgba(255,236,180,0.95)'],
      [0.35, 'rgba(255,205,120,0.4)'],
      [1, 'rgba(255,205,120,0)'],
    ],
    96
  );
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf9a, toneMapped: false });
  const spots = [
    [-2.5, -17.2],
    [2.35, -10.4],
    [-2.3, 9.6],
    [2.5, 13.2],
    [-3.1, 16.55],
    [3.5, 18.1],
  ];
  for (const [x, z] of spots) {
    const y = terrainHeight(x, z);
    solid.box(0.16, 0.2, 0.16, 0x9d998d, x, y + 0.1, z);
    solid.box(0.12, 2.25, 0.12, 0x7d5a3d, x, y + 1.25, z);
    solid.box(0.3, 0.08, 0.3, 0x5a3e2e, x, y + 2.42, z);
    solid.box(0.3, 0.07, 0.3, 0x5a3e2e, x, y + 2.66, z);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.25, 0.24), bulbMat);
    bulb.position.set(x, y + 2.54, z);
    scene.add(bulb);
    solid.add(new THREE.ConeGeometry(0.25, 0.2, 4), 0x5a3e2e, x, y + 2.8, z, { ry: Math.PI / 4 });
    solid.ico(0.06, 0, 0x5a3e2e, x, y + 2.94, z);
    const glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    glow.position.set(x, y + 2.54, z);
    glow.scale.setScalar(1.5);
    scene.add(glow);
    foliage.ico(0.17, 1, 0x67974e, x + 0.12, y + 0.2, z + 0.08, { sx: 1.0, sy: 0.7, sz: 0.9, ry: x, sway: 0.25 });
    foliage.ico(0.07, 0, x < 0 ? 0xf6a8be : 0xffd15c, x + 0.19, y + 0.33, z + 0.12, { sway: 0.32 });
    ctx.colliders.push({ type: 'circle', x, z, r: 0.22 });
  }
}

/* ---------------- overlook bench at the south trail's end ---------------- */

function buildBench(ctx) {
  const { solid, foliage, colliders } = ctx;
  const wood = 0xa27348;
  const P = PIER;

  /* ---------------- timber pier out over the southern water ---------------- */

  const plankCols = [0xb98a5b, 0xa7784d, 0xc19364, 0x9e7046, 0xb28155, 0xac7d51];
  const nPlanks = 34;
  const deckLen = P.z1 - P.z0;
  const seg = deckLen / nPlanks;
  for (let i = 0; i < nPlanks; i++) {
    const pz = P.z0 + (i + 0.5) * seg;
    solid.box(P.half * 2 - 0.12, 0.11, seg * 0.88, plankCols[i % plankCols.length], P.x, P.y - 0.055, pz);
  }
  /* side fascia boards hide the ends of the planks */
  for (const s of [-1, 1]) {
    solid.box(0.1, 0.17, deckLen, 0x6b4a32, P.x + s * (P.half - 0.05), P.y - 0.14, (P.z0 + P.z1) / 2);
  }
  /* longitudinal stringers under the deck */
  for (const sx of [-1.45, 0, 1.45]) {
    solid.box(0.16, 0.2, deckLen - 0.2, 0x6f4b32, P.x + sx, P.y - 0.21, (P.z0 + P.z1) / 2);
  }

  /* trestle bents: piled posts rise through the deck to carry the railings */
  const railX = P.half - 0.14;
  const postTop = P.y + 1.02;
  const bents = [P.z0 + 0.26, 42.3, 44.35, 46.4, 48.45, P.z1 - 0.16];
  for (const bzBent of bents) {
    for (const s of [-1, 1]) {
      const px = P.x + s * railX;
      const bottom = Math.min(terrainHeight(px, bzBent) - 0.3, P.y - 0.45);
      solid.box(0.24, postTop - bottom, 0.24, 0x7b583b, px, (postTop + bottom) / 2, bzBent);
      solid.box(0.31, 0.075, 0.31, 0x5f422d, px, postTop + 0.0375, bzBent);
    }
    solid.box(railX * 2 + 0.34, 0.16, 0.2, 0x684930, P.x, P.y - 0.38, bzBent);
    /* crossed bracing below the deck, disappearing into the shallows */
    addBeam(solid, [P.x - railX, P.y - 0.52, bzBent], [P.x + railX, P.y - 1.5, bzBent], 0.11, 0x6b4a32, {
      depth: 0.09,
    });
    addBeam(solid, [P.x + railX, P.y - 0.52, bzBent], [P.x - railX, P.y - 1.5, bzBent], 0.11, 0x6b4a32, {
      depth: 0.09,
    });
  }

  /* railings along both sides, open at the shore and at the seaward end */
  const railZ0 = P.z0 + 0.14;
  const railZ1 = P.z1 - 0.14;
  const railLen = railZ1 - railZ0;
  const railMid = (railZ0 + railZ1) / 2;
  for (const s of [-1, 1]) {
    const rx = P.x + s * railX;
    solid.box(0.11, 0.09, railLen, 0x8c6444, rx, P.y + 0.86, railMid);
    solid.box(0.08, 0.07, railLen, 0x7b583b, rx, P.y + 0.44, railMid);
  }

  /* ---------------- bench on the seaward end of the pier ---------------- */

  const bx = P.x - 0.16;
  const bz = P.z1 - 1.35;
  const y = P.y;

  /* seat planks */
  for (let i = 0; i < 3; i++) {
    solid.box(2.0, 0.09, 0.17, i % 2 ? wood : 0xb08256, bx, y + 0.55, bz - 0.2 + i * 0.2);
  }
  /* backrest planks */
  for (let i = 0; i < 2; i++) {
    solid.box(2.0, 0.17, 0.08, i % 2 ? 0xb08256 : wood, bx, y + 0.93 + i * 0.24, bz - 0.3);
  }
  /* frame */
  for (const sx of [-0.88, 0.88]) {
    solid.box(0.1, 0.55, 0.1, 0x5d4634, bx + sx, y + 0.275, bz - 0.1);
    solid.box(0.1, 1.0, 0.1, 0x5d4634, bx + sx, y + 0.67, bz - 0.33);
    solid.box(0.1, 0.55, 0.1, 0x5d4634, bx + sx, y + 0.4, bz + 0.22, { rx: -0.3 });
    solid.box(0.12, 0.12, 0.7, 0x5d4634, bx + sx, y + 0.68, bz - 0.12);
  }
  solid.box(1.75, 0.07, 0.07, 0x5d4634, bx, y + 0.32, bz + 0.13);
  colliders.push({ type: 'rect', x0: bx - 1.02, x1: bx + 1.02, z0: bz - 0.38, z1: bz + 0.34 });

  /* little view plaque on a post at the rail beside the bench */
  const vx = P.x + 1.34;
  const vz = bz + 0.12;
  const plaqueY = y + 1.16;
  const signWood = 0x7c5b3c;
  const signWoodDark = 0x62462f;
  const plaquePostTop = plaqueY - 0.19;
  const plaquePostBottom = y - 0.02;
  solid.box(0.1, plaquePostTop - plaquePostBottom, 0.1, signWood, vx, (plaquePostTop + plaquePostBottom) / 2, vz);
  solid.box(0.24, 0.055, 0.24, signWoodDark, vx, y + 0.0275, vz);
  solid.box(0.64, 0.34, 0.06, 0xf1e3c6, vx, plaqueY, vz);
  solid.box(0.7, 0.07, 0.14, signWood, vx, plaqueY + 0.19, vz);
  solid.box(0.7, 0.07, 0.14, signWood, vx, plaqueY - 0.19, vz);
  solid.box(0.78, 0.045, 0.18, signWoodDark, vx, plaqueY + 0.2475, vz);
  /* tiny painted sun-over-waves motif on both faces */
  for (const side of [-1, 1]) {
    const mz = vz + side * 0.034;
    solid.sphere(0.052, 10, 6, 0xe2b25a, vx, plaqueY + 0.06, mz, { sz: 0.25 });
    solid.box(0.26, 0.024, 0.014, 0x6d96a0, vx, plaqueY - 0.02, mz);
    solid.box(0.2, 0.024, 0.014, 0x6d96a0, vx + 0.03, plaqueY - 0.07, mz);
  }
  colliders.push({ type: 'circle', x: vx, z: vz, r: 0.24 });

  /* flower pots tucked onto the deck beside the bench */
  for (const [dx, dz, col] of [
    [-1.58, 0.52, 0xf6a8be],
    [-1.18, 0.54, 0xffd15c],
  ]) {
    const px = P.x + dx;
    const pz = bz + dz;
    solid.cyl(0.2, 0.15, 0.3, 9, 0xc57a52, px, y + 0.15, pz);
    solid.ico(0.22, 1, 0x5d9150, px, y + 0.38, pz, { sy: 0.8 });
    foliage.ico(0.09, 0, col, px - 0.06, y + 0.52, pz + 0.05, { sway: 0.35 });
    foliage.ico(0.08, 0, 0xfff4de, px + 0.09, y + 0.5, pz - 0.01, { sway: 0.35 });
    colliders.push({ type: 'circle', x: px, z: pz, r: 0.16 });
  }
}

/* ---------------- public builder ---------------- */

export function buildLandmarks(ctx) {
  const sails = buildWindmill(ctx);
  buildPathLanterns(ctx);
  buildBench(ctx);

  return {
    update(dt) {
      sails.rotation.z += dt * 0.42;
    },
  };
}
