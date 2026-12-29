/* ============================================================
   Willow Bridge — a storybook arched bridge with lanterns,
   plus the old waterwheel, riverside reeds, lily pads and signs.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import { Batch, addBeam, makeCanvasTexture, makeBoardMesh, makeGlowTexture, roundRectPath, fitText } from './build.js';
import { TAU, clamp, rr, pick, mulberry32, lerp } from './core.js';
import { BRIDGE, WATERWHEEL, RIVER_Y, bridgeHeight, riverZ, riverHalf, terrainHeight } from './world.js';

const _c = new THREE.Color();

function gradPaint(lo, hi, minY = -1, maxY = 1) {
  const a = new THREE.Color(lo);
  const b = new THREE.Color(hi);
  return (lx, ly) => _c.copy(a).lerp(b, clamp((ly - minY) / (maxY - minY), 0, 1));
}

/* ---------------- wooden direction signs ---------------- */

function makeSignTexture(title, subtitle) {
  return makeCanvasTexture(560, 250, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    /* wooden backing */
    g.fillStyle = '#6f4c34';
    roundRectPath(g, 8, 10, w - 16, h - 20, 30);
    g.fill();
    g.strokeStyle = '#48301f';
    g.lineWidth = 8;
    g.stroke();
    g.fillStyle = '#f7ebd3';
    roundRectPath(g, 26, 28, w - 52, h - 56, 20);
    g.fill();
    g.strokeStyle = 'rgba(120,92,62,0.4)';
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = '#4f6b4c';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const size = fitText(g, title, w - 110, 78, "'Fraunces', Georgia, serif", '700');
    g.fillText(title, w / 2, h / 2 - 24);
    g.fillStyle = '#8a7354';
    g.font = `600 ${Math.max(20, Math.round(size * 0.42))}px 'Nunito', 'Trebuchet MS', sans-serif`;
    g.fillText(subtitle, w / 2, h / 2 + 48);
    /* little leaf sprigs */
    g.fillStyle = '#7ca65e';
    for (const s of [-1, 1]) {
      g.save();
      g.translate(w / 2 + s * (w / 2 - 62), h / 2 + 2);
      g.rotate(s * 0.7);
      g.beginPath();
      g.ellipse(0, 0, 22, 9, 0, 0, TAU);
      g.fill();
      g.restore();
    }
    g.fillStyle = '#3f2b1f';
    for (const [x, y] of [
      [40, 42],
      [w - 40, 42],
      [40, h - 42],
      [w - 40, h - 42],
    ]) {
      g.beginPath();
      g.arc(x, y, 5, 0, TAU);
      g.fill();
    }
  });
}

function addSignPost(ctx, x, z, title, subtitle, width, height, boardLift) {
  const { solid, scene } = ctx;
  const y = terrainHeight(x, z);
  const boardY = y + boardLift;

  /* lowest opaque row of paint inside the texture's transparent margin */
  const visibleBottom = boardY - height / 2 + height * (6 / 250);
  const ledgeTop = visibleBottom + 0.018;
  const ledgeH = 0.085;
  const postTop = ledgeTop - 0.04;
  const postBottom = y - 0.18;

  /* single post planted into the turf, ending inside the ledge under the board */
  solid.box(0.14, postTop - postBottom, 0.14, 0x7c573b, x, (postTop + postBottom) / 2, z);
  /* little shelf + collar that carry the board, with two angled braces */
  solid.box(1.24, ledgeH, 0.17, 0x6f4d34, x, ledgeTop - ledgeH / 2, z);
  solid.box(0.2, 0.07, 0.2, 0x664630, x, ledgeTop - ledgeH - 0.025, z);
  for (const s of [-1, 1]) {
    addBeam(solid, [x + s * 0.06, ledgeTop - 0.33, z], [x + s * 0.42, ledgeTop - ledgeH + 0.01, z], 0.052, 0x6b4a32, {
      depth: 0.075,
    });
  }
  /* mossy stone footing */
  solid.ico(0.21, 0, 0x9d998d, x, y + 0.06, z, { sx: 1.3, sy: 0.55, sz: 1.1 });
  solid.ico(0.12, 0, 0xa8a396, x + 0.22, y + 0.03, z + 0.05, { sx: 1.1, sy: 0.55, sz: 0.95 });
  solid.ico(0.1, 0, 0x8f8b80, x - 0.2, y + 0.02, z - 0.07, { sx: 1.1, sy: 0.5, sz: 1.0 });

  const board = makeBoardMesh(makeSignTexture(title, subtitle), width, height);
  board.position.set(x, boardY, z);
  board.rotation.y = Math.PI;
  scene.add(board);
  ctx.colliders.push({ type: 'circle', x, z, r: 0.22 });
}

/* ---------------- bridge structure ---------------- */

function buildBridgeStructure(ctx) {
  const { solid, foliage } = ctx;
  const x = BRIDGE.x;
  const h = BRIDGE.z1 - BRIDGE.z0;
  const plankCols = [0xb98a5b, 0xa7784d, 0xc19364, 0x9e7046, 0xb28155, 0xac7d51];
  const planks = 28;
  const seg = h / planks;

  for (let i = 0; i < planks; i++) {
    const z = BRIDGE.z0 + (i + 0.5) * seg;
    const y = bridgeHeight(z);
    const t = (z - BRIDGE.z0) / h;
    const slope = ((BRIDGE.rise * Math.PI) / h) * Math.cos(Math.PI * t);
    solid.box(3.52, 0.12, seg * 0.9, plankCols[i % plankCols.length], x, y - 0.06, z, {
      rx: -Math.atan(slope),
    });
  }

  /* under-deck stringers following the arch */
  for (const sx of [-1.16, 1.16]) {
    for (let i = 0; i < 12; i++) {
      const z0 = BRIDGE.z0 + (i / 12) * h;
      const z1 = BRIDGE.z0 + ((i + 1) / 12) * h;
      addBeam(solid, [x + sx, bridgeHeight(z0) - 0.2, z0], [x + sx, bridgeHeight(z1) - 0.2, z1], 0.16, 0x785335, {
        depth: 0.24,
      });
    }
  }
  for (let i = 1; i < 8; i++) {
    const z = BRIDGE.z0 + (i / 8) * h;
    solid.box(2.6, 0.12, 0.16, 0x6d4a31, x, bridgeHeight(z) - 0.22, z);
  }

  /* stone abutments at both ends */
  for (const [az, dir] of [
    [BRIDGE.z0 - 0.25, -1],
    [BRIDGE.z1 + 0.25, 1],
  ]) {
    solid.box(4.3, 1.25, 1.15, 0xa9a294, x, 0.56, az);
    solid.box(4.55, 0.24, 1.35, 0xbcb5a6, x, 1.16, az);
    solid.box(1.15, 0.6, 0.9, 0x8f897c, x + 1.45 * dir, 0.8, az + 0.78 * dir);
    solid.box(1.15, 0.6, 0.9, 0x8f897c, x - 1.45 * dir, 0.8, az + 0.78 * dir);
    for (let k = 0; k < 4; k++) {
      foliage.ico(0.26 + (k % 2) * 0.08, 1, 0xffffff, x - 1.9 + k * 1.25, 1.32 + (k % 2) * 0.03, az, {
        sx: 1.2,
        sy: 0.55,
        sz: 0.9,
        ry: k * 1.3,
        paint: gradPaint(0x527c45, 0x8bb45f),
        sway: 0.3,
      });
    }
  }

  /* stone piers standing in the river */
  for (const pz of [-2.5, 2.5]) {
    for (const sx of [-1.15, 1.15]) {
      solid.box(0.4, 2.15, 0.4, 0x9c9588, x + sx, 0.52, pz);
      solid.box(0.56, 0.2, 0.56, 0xb3ac9e, x + sx, 1.62, pz);
    }
    solid.box(2.7, 0.18, 0.32, 0x8e887c, x, 0.4, pz);
  }
}

/* ---------------- railings, posts & glowing lanterns ---------------- */

function buildBridgeRailings(ctx, scene) {
  const { solid, foliage } = ctx;
  const rand = mulberry32(1919);
  const x = BRIDGE.x;
  const zs = [BRIDGE.z0 + 0.14, BRIDGE.z0 + 1.72, BRIDGE.z0 + 3.46, (BRIDGE.z0 + BRIDGE.z1) / 2, BRIDGE.z1 - 3.46, BRIDGE.z1 - 1.72, BRIDGE.z1 - 0.14];
  const mainIdx = new Set([0, 3, 6]);
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xffdf9a, toneMapped: false });
  const glowTex = makeGlowTexture(
    [
      [0, 'rgba(255,236,180,0.95)'],
      [0.35, 'rgba(255,205,120,0.4)'],
      [1, 'rgba(255,205,120,0)'],
    ],
    96
  );

  for (const sx of [-1, 1]) {
    for (let i = 0; i < zs.length; i++) {
      const z = zs[i];
      const y = bridgeHeight(z);
      const main = mainIdx.has(i);
      const px = x + sx * 1.6;
      const ph = main ? 1.5 : 1.04;
      const w = main ? 0.22 : 0.15;
      solid.box(w, ph, w, main ? 0x7d583a : 0x91664a, px, y + ph / 2 - 0.03, z);
      solid.box(w + 0.09, 0.08, w + 0.09, 0x6b4a32, px, y + ph - 0.03, z);

      if (main) {
        solid.box(0.28, 0.07, 0.28, 0x5a3e2e, px, y + ph + 0.045, z);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.28, 0.21), bulbMat);
        bulb.position.set(px, y + ph + 0.2, z);
        scene.add(bulb);
        solid.add(new THREE.ConeGeometry(0.22, 0.2, 4), 0x5a3e2e, px, y + ph + 0.44, z, { ry: Math.PI / 4 });
        solid.ico(0.05, 0, 0x5a3e2e, px, y + ph + 0.57, z);
        const glow = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending })
        );
        glow.position.set(px, y + ph + 0.2, z);
        glow.scale.setScalar(1.35);
        scene.add(glow);
      } else {
        solid.ico(0.105, 0, 0x7a5639, px, y + ph + 0.08, z);
      }

      if (i === 1 || i === 5) {
        foliage.ico(0.19, 1, 0xffffff, px + sx * 0.04, y + 0.98, z, {
          sx: 0.95,
          sy: 0.8,
          sz: 0.78,
          ry: i * 1.7 + sx,
          paint: gradPaint(0x4d7d43, 0x8eb964),
          sway: 0.35,
        });
        const cols = [0xf6a8be, 0xfff4de, 0xffd15c];
        for (let k = 0; k < 3; k++) {
          foliage.ico(0.065, 0, cols[k], px + rr(rand, -0.12, 0.12), y + 1.0 + rr(rand, 0, 0.22), z + rr(rand, -0.1, 0.1), {
            sway: 0.42,
          });
        }
      }
    }

    /* sweeping handrails between the posts */
    for (let i = 0; i < zs.length - 1; i++) {
      const za = zs[i];
      const zb = zs[i + 1];
      const ya = bridgeHeight(za);
      const yb = bridgeHeight(zb);
      addBeam(solid, [x + sx * 1.6, ya + 0.92, za], [x + sx * 1.6, yb + 0.92, zb], 0.1, 0x9d724a, { depth: 0.14 });
      addBeam(solid, [x + sx * 1.6, ya + 0.52, za], [x + sx * 1.6, yb + 0.52, zb], 0.075, 0x8a623f, { depth: 0.11 });
    }
  }

  /* trailing vine + blossoms along the west rail */
  const vineZ = [-4.2, -3.5, -2.8, -2.1, -1.4, 1.4, 2.1, 2.8, 3.5, 4.2];
  for (let i = 0; i < vineZ.length; i++) {
    const z = vineZ[i] + rr(rand, -0.15, 0.15);
    const y = bridgeHeight(z) + 0.86;
    foliage.ico(0.16 + rand() * 0.05, 1, 0xffffff, x + 1.68, y, z, {
      sx: 0.72,
      sy: 0.72,
      sz: 1.05,
      ry: rand() * TAU,
      paint: gradPaint(0x4c7c42, 0x8bb765),
      sway: 0.36,
    });
    if (i % 2 === 0) {
      foliage.ico(0.066, 0, i % 4 === 0 ? 0xf6a8be : 0xfff4de, x + 1.76, y + 0.06, z + 0.12, { sway: 0.45 });
    }
  }
}

/* ---------------- old waterwheel beside the bridge ---------------- */

function buildWaterwheel(ctx) {
  const { solid, scene, solidMat } = ctx;
  const { x, z, y, r } = WATERWHEEL;

  for (const dx of [-1.72, 1.72]) {
    solid.box(0.2, 3.0, 0.2, 0x7c5a3c, x + dx, 1.15, z + 0.06);
    solid.ico(0.24, 0, 0x9d998d, x + dx, -0.12, z + 0.06, { sy: 0.5 });
    addBeam(solid, [x + dx, 2.5, z + 0.06], [x + dx * 0.55, y + 0.28, z + 0.06], 0.14, 0x6f5036, { depth: 0.18 });
  }
  solid.add(new THREE.CylinderGeometry(0.085, 0.085, 4.1, 8), 0x56483c, x, y, z, { rz: Math.PI / 2 });

  const b = new Batch();
  b.torus(r, 0.075, 8, 28, 0x8a603c, 0, 0, 0);
  b.torus(r * 0.66, 0.055, 8, 22, 0x7b5536, 0, 0, 0);
  b.cyl(0.22, 0.22, 0.62, 10, 0x5f4634, 0, 0, 0, { rx: Math.PI / 2 });
  b.sphere(0.16, 10, 8, 0x4e3c30, 0, 0, 0.32, { sz: 0.5 });
  const cols = [0xb18355, 0xa27448, 0xba8c5e];
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * TAU;
    addBeam(b, [0, 0, 0], [Math.cos(a) * r, Math.sin(a) * r, 0], 0.085, 0x8a603c, { round: true, segments: 5 });
    b.box(0.09, 0.52, 0.58, cols[k % 3], Math.cos(a) * (r + 0.02), Math.sin(a) * (r + 0.02), 0, { rz: a });
  }
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * TAU + Math.PI / 8;
    b.box(0.07, 0.42, 0.07, 0x7b5536, Math.cos(a) * (r * 0.82), Math.sin(a) * (r * 0.82), 0, { rz: a });
  }
  const wheel = b.build(solidMat, { cast: true, receive: true, name: 'waterwheel' });
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.add(wheel);
  scene.add(group);

  /* little foam rings where the paddles dip into the river */
  const foams = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.46, 22),
      new THREE.MeshBasicMaterial({ color: 0xfffbf0, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x - 0.55 + i * 0.55, RIVER_Y + 0.065, z + 0.38);
    ring.renderOrder = 3;
    scene.add(ring);
    foams.push({ ring, phase: i * 2.1, base: 0.85 + i * 0.22 });
  }
  return { group, foams };
}

/* ---------------- reeds, cattails & lily pads ---------------- */

function buildRiverDecor(ctx) {
  const { solid, foliage } = ctx;
  const rand = mulberry32(8821);
  const clumps = [-28.5, -25, -21.5, -18, -14.8, -11.6, -8.2, -5.6, 5.2, 12.6, 15.8, 18.8, 22.0, 25.2, 28.4, 31.2];

  for (const bx of clumps) {
    for (const side of [-1, 1]) {
      const count = 2 + Math.floor(rand() * 2);
      for (let k = 0; k < count; k++) {
        const x = bx + rr(rand, -0.45, 0.45);
        const z = riverZ(x) + side * (riverHalf(x) + rr(rand, 0.15, 0.55));
        const base = Math.max(terrainHeight(x, z), RIVER_Y - 0.15) - 0.04;
        const h = rr(rand, 0.8, 1.45);
        const lean = rr(rand, -0.13, 0.13);
        foliage.cyl(0.016, 0.035, h, 5, 0x6e8f4e, x, base + h / 2, z, { rz: lean, sway: 0.8 });
        if (k === 0 || rand() < 0.6) {
          foliage.cyl(0.055, 0.06, 0.24, 6, 0x6f4d35, x + lean * h * 0.8, base + h + 0.08, z, { rz: lean, sway: 0.8 });
        } else {
          foliage.sphere(0.07, 6, 4, 0x6b9a52, x + 0.06, base + h * 0.55, z, { sx: 1.5, sy: 0.3, sz: 0.5, rz: 0.5, sway: 0.8 });
        }
      }
    }
  }

  /* lily pads + little water lilies */
  const pads = [
    [-15.2, -0.5],
    [-10.4, 0.55],
    [-5.8, -0.45],
    [4.6, 0.5],
    [6.2, -0.6],
    [13.8, -0.55],
    [17.2, 0.4],
    [20.6, -0.45],
    [24.4, 0.5],
    [29.2, -0.4],
  ];
  for (const [px, off] of pads) {
    const cx = px + rr(rand, -0.3, 0.3);
    const cz = riverZ(cx) + off * (riverHalf(cx) - 0.9);
    const n = 1 + Math.floor(rand() * 2);
    for (let k = 0; k < n; k++) {
      const x = cx + rr(rand, -0.45, 0.45);
      const z = cz + rr(rand, -0.35, 0.35);
      const r = rr(rand, 0.22, 0.42);
      solid.add(new THREE.CircleGeometry(r, 9, rand() * TAU, 5.3), pick(rand, [0x4f8a52, 0x5d9a5b, 0x68a562]), x, RIVER_Y + 0.05, z, {
        rx: -Math.PI / 2,
      });
      if (k === 0 && rand() < 0.58) {
        solid.ico(0.12, 0, 0xfff3e2, x, RIVER_Y + 0.15, z, { sx: 1.2, sy: 0.7, sz: 1.0 });
        solid.ico(0.06, 0, 0xf6a8be, x + 0.1, RIVER_Y + 0.19, z + 0.06);
        solid.ico(0.06, 0, 0xffd15c, x, RIVER_Y + 0.22, z);
      }
    }
  }
}

/* ---------------- public builder ---------------- */

export function buildBridge(ctx) {
  buildBridgeStructure(ctx);
  buildBridgeRailings(ctx, ctx.scene);

  addSignPost(ctx, -2.7, -6.6, 'Willow Bridge', 'to the podium plaza', 2.0, 0.9, 1.55);
  addSignPost(ctx, -2.6, 7.4, 'Podium Plaza', 'six stories · press E', 2.0, 0.9, 1.55);

  const wheel = buildWaterwheel(ctx);
  buildRiverDecor(ctx);

  return {
    update(dt, t) {
      wheel.group.rotation.z -= dt * 0.55;
      for (const f of wheel.foams) {
        const s = f.base * (0.9 + 0.16 * Math.sin(t * 2.2 + f.phase));
        f.ring.scale.setScalar(s);
        f.ring.material.opacity = 0.35 + 0.22 * Math.sin(t * 2.2 + f.phase);
      }
    },
  };
}
