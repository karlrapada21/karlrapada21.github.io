/* ============================================================
   Mosslight Isle — the hilltop windmill, path lanterns and the
   overlook bench at the southern edge of the island.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import { Batch, addBeam, makeGlowTexture } from './build.js';
import { TAU } from './core.js';
import { WINDMILL, PLAZA, terrainHeight, BRIDGE } from './world.js';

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
  const bx = PLAZA.x + 0.64;
  const bz = 40.7;
  const y = terrainHeight(bx, bz);
  const wood = 0xa27348;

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
  colliders.push({ type: 'circle', x: bx, z: bz - 0.05, r: 0.95 });

  /* little view plaque on a post, planted into the slope beside the bench */
  const vx = bx + 1.44;
  const vz = bz - 0.16;
  const vy = terrainHeight(vx, vz);
  const plaqueY = y + 1.16;
  const signWood = 0x7c5b3c;
  const signWoodDark = 0x62462f;
  const postTop = plaqueY - 0.19;
  const postBottom = vy - 0.55;
  solid.box(0.1, postTop - postBottom, 0.1, signWood, vx, (postTop + postBottom) / 2, vz);
  solid.box(0.64, 0.34, 0.06, 0xf1e3c6, vx, plaqueY, vz);
  solid.box(0.7, 0.07, 0.14, signWood, vx, plaqueY + 0.19, vz);
  solid.box(0.7, 0.07, 0.14, signWood, vx, plaqueY - 0.19, vz);
  solid.box(0.78, 0.045, 0.18, signWoodDark, vx, plaqueY + 0.2475, vz);
  /* tiny painted sun-over-waves motif on the path-facing side */
  solid.sphere(0.052, 10, 6, 0xe2b25a, vx, plaqueY + 0.06, vz - 0.034, { sz: 0.25 });
  solid.box(0.26, 0.024, 0.014, 0x6d96a0, vx, plaqueY - 0.02, vz - 0.034);
  solid.box(0.2, 0.024, 0.014, 0x6d96a0, vx + 0.03, plaqueY - 0.07, vz - 0.034);
  for (const [rx, rz, r] of [
    [vx - 0.14, vz + 0.04, 0.11],
    [vx + 0.13, vz - 0.03, 0.085],
  ]) {
    solid.ico(r, 0, 0x9d998d, rx, terrainHeight(rx, rz) - r * 0.18, rz, { sx: 1.2, sy: 0.6, sz: 1.0 });
  }
  colliders.push({ type: 'circle', x: vx, z: vz, r: 0.24 });

  /* flower pots beside the bench */
  for (const [dx, col] of [
    [-1.42, 0xf6a8be],
    [-1.72, 0xffd15c],
  ]) {
    solid.cyl(0.2, 0.15, 0.3, 9, 0xc57a52, bx + dx, y + 0.15, bz + 0.05);
    solid.ico(0.22, 1, 0x5d9150, bx + dx, y + 0.38, bz + 0.05, { sy: 0.8 });
    foliage.ico(0.09, 0, col, bx + dx - 0.06, y + 0.52, bz + 0.1, { sway: 0.35 });
    foliage.ico(0.08, 0, 0xfff4de, bx + dx + 0.09, y + 0.5, bz + 0.04, { sway: 0.35 });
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
