/* ============================================================
   The six story podiums around the plaza. Each one has a stone
   pedestal, a hand-built floating emblem, a glowing halo, a soft
   beacon, and a readable wooden sign. Interacting opens a resume
   chapter on the UI side.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import {
  Batch,
  addBeam,
  makeCanvasTexture,
  makeBoardMesh,
  makeSmoothMaterial,
  makeGlowTexture,
  roundRectPath,
  fitText,
} from './build.js';
import { TAU, damp } from './core.js';
import { PLAZA, PODIUM_SPOTS } from './world.js';

const BASE_Y = PLAZA.y + 0.062;

function rgba(hex, a) {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/* ---------------- tiny vector emblems for the signs ---------------- */

function drawGlyph(g, icon, cx, cy, s, color) {
  g.save();
  g.translate(cx, cy);
  g.fillStyle = color;
  g.strokeStyle = color;
  g.lineWidth = Math.max(3, s * 0.11);
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (icon === 'hat') {
    g.beginPath();
    g.ellipse(0, s * 0.48, s * 1.05, s * 0.28, 0, 0, TAU);
    g.fill();
    g.beginPath();
    g.moveTo(-s * 0.52, s * 0.36);
    g.quadraticCurveTo(-s * 0.42, -s * 0.58, 0, -s * 0.6);
    g.quadraticCurveTo(s * 0.42, -s * 0.58, s * 0.52, s * 0.36);
    g.closePath();
    g.fill();
    g.fillStyle = '#fff3cf';
    g.fillRect(-s * 0.5, s * 0.12, s, s * 0.16);
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(s * 0.2, -s * 0.66, s * 0.27, s * 0.11, -0.6, 0, TAU);
    g.fill();
  } else if (icon === 'bag') {
    roundRectPath(g, -s * 0.78, -s * 0.42, s * 1.56, s * 1.28, s * 0.3);
    g.fill();
    g.beginPath();
    g.arc(0, -s * 0.42, s * 0.52, Math.PI, 0);
    g.stroke();
    g.fillStyle = '#fff3cf';
    roundRectPath(g, -s * 0.5, -s * 0.05, s * 1.0, s * 0.46, s * 0.14);
    g.fill();
    g.fillStyle = color;
    g.beginPath();
    g.arc(0, s * 0.2, s * 0.12, 0, TAU);
    g.fill();
  } else if (icon === 'book') {
    g.beginPath();
    g.moveTo(0, -s * 0.38);
    g.quadraticCurveTo(-s * 0.6, -s * 0.62, -s * 1.0, -s * 0.36);
    g.lineTo(-s * 1.0, s * 0.48);
    g.quadraticCurveTo(-s * 0.55, s * 0.28, 0, s * 0.52);
    g.quadraticCurveTo(s * 0.55, s * 0.28, s * 1.0, s * 0.48);
    g.lineTo(s * 1.0, -s * 0.36);
    g.quadraticCurveTo(s * 0.6, -s * 0.62, 0, -s * 0.38);
    g.closePath();
    g.fill();
    g.strokeStyle = '#fff3cf';
    g.lineWidth = s * 0.09;
    g.beginPath();
    g.moveTo(0, -s * 0.28);
    g.lineTo(0, s * 0.44);
    g.stroke();
    for (const sx of [-1, 1]) {
      g.beginPath();
      g.moveTo(sx * s * 0.22, -s * 0.16);
      g.lineTo(sx * s * 0.76, -s * 0.2);
      g.moveTo(sx * s * 0.22, s * 0.1);
      g.lineTo(sx * s * 0.76, s * 0.06);
      g.stroke();
    }
  } else if (icon === 'plane') {
    g.beginPath();
    g.moveTo(s * 1.05, -s * 0.58);
    g.lineTo(-s * 0.95, s * 0.08);
    g.lineTo(-s * 0.18, s * 0.28);
    g.lineTo(s * 0.12, s * 0.82);
    g.lineTo(s * 0.42, s * 0.26);
    g.closePath();
    g.fill();
    g.strokeStyle = '#fff3cf';
    g.lineWidth = s * 0.085;
    g.beginPath();
    g.moveTo(s * 0.95, -s * 0.5);
    g.lineTo(-s * 0.22, s * 0.24);
    g.stroke();
  } else if (icon === 'cap') {
    g.beginPath();
    g.moveTo(0, -s * 0.62);
    g.lineTo(s * 1.12, -s * 0.18);
    g.lineTo(0, s * 0.26);
    g.lineTo(-s * 1.12, -s * 0.18);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(-s * 0.52, s * 0.04);
    g.lineTo(-s * 0.52, s * 0.48);
    g.quadraticCurveTo(0, s * 0.8, s * 0.52, s * 0.48);
    g.lineTo(s * 0.52, s * 0.04);
    g.closePath();
    g.fill();
    g.fillStyle = '#fff3cf';
    g.beginPath();
    g.arc(s * 0.86, s * 0.34, s * 0.13, 0, TAU);
    g.fill();
    g.strokeStyle = '#fff3cf';
    g.lineWidth = s * 0.08;
    g.beginPath();
    g.moveTo(s * 0.86, -s * 0.12);
    g.lineTo(s * 0.86, s * 0.3);
    g.stroke();
  } else if (icon === 'mail') {
    roundRectPath(g, -s * 1.0, -s * 0.62, s * 2.0, s * 1.32, s * 0.18);
    g.fill();
    g.strokeStyle = '#fff3cf';
    g.lineWidth = s * 0.1;
    g.beginPath();
    g.moveTo(-s * 0.82, -s * 0.46);
    g.lineTo(0, s * 0.12);
    g.lineTo(s * 0.82, -s * 0.46);
    g.stroke();
    g.fillStyle = '#fff3cf';
    g.beginPath();
    g.arc(0, s * 0.22, s * 0.16, 0, TAU);
    g.fill();
  } else {
    /* cottage for the home marker */
    g.beginPath();
    g.moveTo(0, -s * 0.72);
    g.lineTo(s * 0.95, 0);
    g.lineTo(s * 0.72, 0);
    g.lineTo(s * 0.72, s * 0.68);
    g.lineTo(-s * 0.72, s * 0.68);
    g.lineTo(-s * 0.72, 0);
    g.lineTo(-s * 0.95, 0);
    g.closePath();
    g.fill();
    g.fillStyle = '#fff3cf';
    roundRectPath(g, -s * 0.2, s * 0.22, s * 0.4, s * 0.46, s * 0.1);
    g.fill();
  }
  g.restore();
}

/* ---------------- painted podium sign ---------------- */

function makeSignTexture(spot) {
  return makeCanvasTexture(620, 300, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = 'rgba(50,36,24,0.35)';
    roundRectPath(g, 14, 20, w - 20, h - 22, 34);
    g.fill();
    g.fillStyle = '#fbf4e4';
    roundRectPath(g, 10, 10, w - 20, h - 26, 34);
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = spot.accent;
    roundRectPath(g, 10, 10, w - 20, h - 26, 34);
    g.stroke();

    /* icon badge */
    g.fillStyle = spot.accentSoft;
    g.beginPath();
    g.arc(96, h / 2 - 8, 62, 0, TAU);
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = spot.accent;
    g.stroke();
    drawGlyph(g, spot.icon, 96, h / 2 - 8, 34, spot.accent);

    /* label + hint */
    const maxW = 292;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillStyle = '#31463a';
    fitText(g, spot.label, maxW, 58, "'Fraunces', Georgia, serif", '700');
    g.fillText(spot.label, 184, 106);
    g.fillStyle = '#6c7d69';
    g.font = "600 31px 'Nunito', 'Trebuchet MS', sans-serif";
    g.fillText(spot.hint, 186, 166);

    /* press E pill */
    g.fillStyle = spot.accent;
    roundRectPath(g, w - 246, 198, 176, 54, 27);
    g.fill();
    g.fillStyle = '#fffaf0';
    g.font = "700 27px 'Fredoka', 'Trebuchet MS', sans-serif";
    g.textAlign = 'center';
    g.fillText('Press  E', w - 158, 226);

    /* corner leaves */
    g.fillStyle = '#7ba35f';
    for (const [lx, ly, a] of [
      [w - 47, 46, 0.8],
      [48, h - 48, -0.7],
    ]) {
      g.save();
      g.translate(lx, ly);
      g.rotate(a);
      g.beginPath();
      g.ellipse(0, 0, 20, 8, 0, 0, TAU);
      g.fill();
      g.restore();
    }
    g.fillStyle = '#3f2b1f';
    for (const [x, y] of [
      [40, 40],
      [w - 40, 40],
      [40, h - 40],
      [w - 40, h - 40],
    ]) {
      g.beginPath();
      g.arc(x, y, 5, 0, TAU);
      g.fill();
    }
  });
}

/* ---------------- hand-built floating emblems ---------------- */

function triangle(pts) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pts.flat()), 3));
  geo.setIndex([0, 1, 2]);
  geo.computeVertexNormals();
  return geo;
}

function buildIconBatch(icon) {
  const b = new Batch();
  if (icon === 'hat') {
    const straw = 0xedcc86;
    b.cyl(0.56, 0.64, 0.075, 24, straw, 0, -0.22, 0);
    b.torus(0.61, 0.035, 6, 26, 0xd4ac62, 0, -0.235, 0, { rx: Math.PI / 2 });
    b.cyl(0.25, 0.36, 0.34, 18, straw, 0, -0.04, 0);
    b.sphere(0.255, 18, 10, 0xf2d595, 0, 0.15, 0, { sy: 0.58 });
    b.cyl(0.335, 0.355, 0.1, 18, 0xe37457, 0, -0.14, 0, { open: true });
    b.cyl(0.02, 0.025, 0.14, 6, 0x7fb063, 0.05, 0.26, 0.02);
    b.sphere(0.085, 10, 6, 0x7fb063, 0.13, 0.33, 0.02, { sx: 1.5, sy: 0.4, sz: 0.75, rz: 0.5 });
    b.sphere(0.07, 10, 6, 0x9ec77c, 0.02, 0.36, 0.02, { sx: 1.3, sy: 0.38, sz: 0.7, rz: -0.45 });
  } else if (icon === 'bag') {
    const leather = 0x9b6a44;
    const dark = 0x7c5236;
    b.box(0.78, 0.62, 0.26, leather, 0, -0.06, 0);
    b.box(0.8, 0.34, 0.28, 0xb27f55, 0, 0.2, 0.01, { rx: -0.08 });
    b.box(0.64, 0.28, 0.2, dark, 0, -0.24, 0.14);
    b.box(0.12, 0.12, 0.05, 0xe7bb5c, 0, 0, 0.2);
    b.add(new THREE.TorusGeometry(0.3, 0.05, 6, 16, Math.PI), dark, 0, 0.3, 0);
    b.cyl(0.055, 0.055, 0.62, 8, 0xf2e2c2, -0.48, 0.08, 0, { rz: 0.12 });
    b.box(0.15, 0.34, 0.2, dark, 0.43, -0.1, 0);
  } else if (icon === 'book') {
    const cover = 0x3d7fa3;
    const page = 0xfbf3df;
    for (const side of [-1, 1]) {
      const ry = -side * 0.25;
      b.box(0.56, 0.68, 0.05, cover, side * 0.25, 0, -0.02, { ry });
      b.box(0.5, 0.62, 0.06, page, side * 0.245, 0, 0.035, { ry });
      for (const ly of [0.18, 0.05, -0.08, -0.2]) {
        b.box(0.3, 0.028, 0.02, 0xa9b6b2, side * 0.26, ly, 0.078, { ry });
      }
    }
    b.box(0.07, 0.7, 0.14, cover, 0, 0, 0.01);
    b.box(0.075, 0.44, 0.02, 0xd55d48, 0.09, -0.28, 0.1, { ry: -0.2 });
    b.ico(0.05, 0, 0xe7bb5c, 0, 0.18, 0.085);
  } else if (icon === 'plane') {
    b.add(triangle([[0, 0.08, 0.7], [-0.68, -0.04, -0.34], [0, -0.02, -0.42]]), 0xfdf6e6, 0, 0, 0);
    b.add(triangle([[0, 0.08, 0.7], [0, -0.02, -0.42], [0.68, -0.04, -0.34]]), 0xefe2c8, 0, 0, 0);
    b.add(triangle([[0, 0.06, 0.18], [0, 0.4, -0.4], [0, -0.02, -0.42]]), 0xd55d48, 0, 0, 0);
    addBeam(b, [0, 0.085, 0.68], [0, 0, -0.42], 0.045, 0xd55d48, { round: true, segments: 4 });
  } else if (icon === 'cap') {
    const gold = 0xe7bb5c;
    b.box(0.95, 0.08, 0.95, 0x47487b, 0, 0.25, 0, { ry: Math.PI / 4 });
    b.box(0.62, 0.06, 0.62, 0x393a66, 0, 0.2, 0, { ry: Math.PI / 4 });
    b.cyl(0.34, 0.36, 0.3, 14, 0x393a66, 0, -0.06, 0);
    b.sphere(0.28, 12, 8, 0x7360b2, 0, -0.02, 0.12, { sy: 0.44, sz: 0.32 });
    addBeam(b, [0.04, 0.31, 0], [0.48, 0.28, 0], 0.035, gold, { round: true, segments: 5 });
    addBeam(b, [0.48, 0.28, 0], [0.48, 0, 0], 0.035, gold, { round: true, segments: 5 });
    b.ico(0.075, 0, gold, 0.48, -0.1, 0, { sy: 1.3 });
  } else if (icon === 'mail') {
    const paper = 0xfbf2df;
    const paperDark = 0xe6d5b6;
    b.box(0.86, 0.58, 0.1, paper, 0, 0, 0);
    b.box(0.88, 0.6, 0.04, paperDark, 0, 0, -0.055);
    addBeam(b, [-0.38, 0.24, 0.058], [0, -0.02, 0.063], 0.035, paperDark, { round: true, segments: 4 });
    addBeam(b, [0.38, 0.24, 0.058], [0, -0.02, 0.063], 0.035, paperDark, { round: true, segments: 4 });
    addBeam(b, [-0.38, -0.24, 0.058], [0, 0.03, 0.062], 0.028, paperDark, { round: true, segments: 4 });
    addBeam(b, [0.38, -0.24, 0.058], [0, 0.03, 0.062], 0.028, paperDark, { round: true, segments: 4 });
    b.ico(0.115, 0, 0xd94b57, 0, -0.02, 0.09, { sz: 0.42 });
    b.box(0.17, 0.2, 0.025, 0xbd597a, -0.29, 0.17, 0.058);
    b.box(0.105, 0.125, 0.03, 0xfff8ea, -0.29, 0.17, 0.062);
    b.sphere(0.085, 8, 6, 0x7fb063, 0.25, 0.29, -0.03, { sx: 1.5, sy: 0.4, sz: 0.7, rz: 0.5 });
  }
  return b;
}

/* ---------------- public builder ---------------- */

export function buildPodiums(ctx) {
  const { scene, solid, foliage, colliders, interactables } = ctx;
  const iconMat = makeSmoothMaterial({ roughness: 0.62 });
  iconMat.side = THREE.DoubleSide;
  const iconOffsets = { hat: -0.05, bag: -0.14, book: 0, plane: 0.02, cap: -0.06, mail: 0 };
  const haloGeo = new THREE.TorusGeometry(0.92, 0.035, 8, 42);
  const sparkGeo = new THREE.OctahedronGeometry(0.075, 0);
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfff4d6, toneMapped: false });
  const beamTex = makeGlowTexture(
    [
      [0, 'rgba(255,255,255,0.9)'],
      [0.35, 'rgba(255,255,255,0.35)'],
      [1, 'rgba(255,255,255,0)'],
    ],
    64
  );
  const list = [];
  /* gentle idle turn, plus a small boost when the villager steps up */
  const SPIN_IDLE = 0.28;
  const SPIN_ACTIVE = 0.22;
  const A = 0xb4a895;
  const B = 0xc8bca6;
  const C = 0xdacfb8;
  const D = 0xaca18f;

  for (const spot of PODIUM_SPOTS) {
    const { x, z, facing: f, index } = spot;
    const cF = Math.cos(f);
    const sF = Math.sin(f);
    const toWorld = (lx, ly, lz) => ({
      x: x + lx * cF + lz * sF,
      y: BASE_Y + ly,
      z: z - lx * sF + lz * cF,
    });

    /* octagonal stone pedestal */
    const oct = (index % 2) * (Math.PI / 8);
    solid.cyl(1.44, 1.55, 0.18, 8, A, x, BASE_Y + 0.09, z, { ry: oct });
    solid.cyl(1.08, 1.16, 0.2, 8, B, x, BASE_Y + 0.28, z, { ry: oct });
    solid.cyl(0.8, 0.93, 0.54, 8, C, x, BASE_Y + 0.65, z, { ry: oct });
    solid.torus(0.84, 0.04, 6, 24, 0xc9a35a, x, BASE_Y + 0.84, z, { rx: Math.PI / 2 });
    solid.cyl(0.98, 0.86, 0.14, 8, D, x, BASE_Y + 0.99, z, { ry: oct });

    /* mossy tufts around the foot */
    for (let k = 0; k < 3; k++) {
      const a = index * 1.3 + k * 2.1 + 0.4;
      foliage.ico(0.2, 1, 0x5a8a4b, x + Math.cos(a) * 1.43, BASE_Y + 0.18, z + Math.sin(a) * 1.43, {
        sx: 1.25,
        sy: 0.55,
        sz: 0.9,
        ry: a,
        sway: 0.18,
      });
      if (k === 0) {
        foliage.ico(0.075, 0, 0xfff4de, x + Math.cos(a) * 1.38, BASE_Y + 0.36, z + Math.sin(a) * 1.38, { sway: 0.25 });
      }
    }

    /* wooden sign facing the centre of the plaza */
    const boardW = 2.2;
    const boardH = 1.06;
    const boardY = 1.24;
    const signZ = 1.5;
    const postX = 1.185;
    const postH = 1.96;
    /* opaque edges of the painted board (its green border sits 5px in, 11px up from the bottom) */
    const visibleTop = boardY + boardH / 2 - boardH * (5 / 300);
    const visibleBottom = boardY - boardH / 2 + boardH * (11 / 300);
    const railH = 0.085;
    const railD = 0.15;
    const railOverlap = 0.018;
    const topRailY = visibleTop - railOverlap + railH / 2;
    const botRailY = visibleBottom + railOverlap - railH / 2;

    for (const sx of [-1, 1]) {
      const foot = toWorld(sx * postX, 0.05, signZ);
      const shaft = toWorld(sx * postX, postH / 2, signZ);
      const cap = toWorld(sx * postX, postH + 0.035, signZ);
      const knob = toWorld(sx * postX, postH + 0.12, signZ);
      solid.box(0.24, 0.1, 0.24, 0x6b4a32, foot.x, foot.y, foot.z);
      solid.box(0.13, postH, 0.13, 0x8b6444, shaft.x, shaft.y, shaft.z);
      solid.box(0.19, 0.07, 0.19, 0x6b4a32, cap.x, cap.y, cap.z);
      solid.ico(0.068, 0, 0x6b4a32, knob.x, knob.y, knob.z);
      colliders.push({ type: 'circle', x: shaft.x, z: shaft.z, r: 0.17 });
    }
    /* rails clamped over the top and bottom edges, tucked into the two posts */
    for (const railY of [topRailY, botRailY]) {
      const a = toWorld(-postX - 0.08, railY, signZ);
      const b = toWorld(postX + 0.08, railY, signZ);
      addBeam(solid, [a.x, a.y, a.z], [b.x, b.y, b.z], railH, 0x8b6444, { depth: railD });
    }

    const boardPos = toWorld(0, boardY, signZ);
    const board = makeBoardMesh(makeSignTexture(spot), boardW, boardH);
    board.position.set(boardPos.x, boardPos.y, boardPos.z);
    board.rotation.y = f;
    scene.add(board);

    colliders.push({ type: 'circle', x, z, r: 1.34 });
    interactables.push({
      id: spot.id,
      kind: 'exhibit',
      label: spot.label,
      sub: spot.hint,
      icon: spot.icon,
      accent: spot.accent,
      x,
      z,
      radius: 3.05,
      spotIndex: index,
    });

    /* dynamic display group */
    const group = new THREE.Group();
    group.position.set(x, BASE_Y + 1.07, z);
    group.name = `podium-${spot.id}`;
    scene.add(group);

    const haloMat = new THREE.MeshBasicMaterial({
      color: spot.accent,
      transparent: true,
      opacity: 0.72,
      toneMapped: false,
      side: THREE.DoubleSide,
    });
    const halo = new THREE.Mesh(haloGeo, haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.y = 0.04;
    group.add(halo);

    const glowTex = makeGlowTexture(
      [
        [0, rgba(spot.accent, 0.78)],
        [0.45, rgba(spot.accent, 0.28)],
        [1, rgba(spot.accent, 0)],
      ],
      128
    );
    const disc = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    disc.position.y = 0.1;
    disc.scale.set(2.35, 1.25, 1);
    group.add(disc);

    const beam = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: beamTex,
        color: new THREE.Color(spot.accent),
        transparent: true,
        opacity: 0.16,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    beam.position.y = 1.4;
    beam.scale.set(1.35, 4.4, 1);
    group.add(beam);

    const spinner = new THREE.Group();
    spinner.position.y = 1.76;
    const iconMesh = buildIconBatch(spot.icon).build(iconMat, { cast: false, receive: false, name: `icon-${spot.id}` });
    iconMesh.position.y = iconOffsets[spot.icon] ?? 0;
    spinner.add(iconMesh);
    group.add(spinner);

    const sparks = [];
    for (let k = 0; k < 3; k++) {
      const mesh = new THREE.Mesh(sparkGeo, k === 1 ? haloMat : sparkMat);
      group.add(mesh);
      sparks.push({ mesh, phase: k * 2.1 + index * 1.3, r: 0.95 + k * 0.13, h: 1.05 + k * 0.42 });
    }

    list.push({
      spot,
      index,
      group,
      spinner,
      iconMesh,
      halo,
      haloMat,
      disc,
      beam,
      sparks,
      active: false,
      boost: 0,
      phase: index * 1.37,
      spin: index * 1.37,
    });
  }

  function update(dt, t) {
    for (const p of list) {
      p.boost = damp(p.boost, p.active ? 1 : 0, 6, dt);
      const ph = p.phase;
      const bob = Math.sin(t * (1.3 + p.boost * 0.4) + ph) * (0.095 + p.boost * 0.02);
      p.spinner.position.y = 1.76 + bob;
      /* accumulate the angle so speed changes blend smoothly without snapping */
      p.spin += dt * (SPIN_IDLE + p.boost * SPIN_ACTIVE);
      p.spinner.rotation.y = p.spin;
      p.spinner.rotation.z = Math.sin(t * 0.7 + ph) * 0.08;

      p.halo.scale.setScalar(1 + Math.sin(t * 2 + ph) * 0.05 + p.boost * 0.12);
      p.haloMat.opacity = 0.6 + 0.12 * Math.sin(t * 2.3 + ph) + p.boost * 0.24;
      p.beam.material.opacity = 0.14 + 0.04 * Math.sin(t * 1.3 + ph) + p.boost * 0.2;
      p.disc.material.opacity = 0.4 + 0.08 * Math.sin(t * 1.7 + ph) + p.boost * 0.16;

      for (const s of p.sparks) {
        const a = t * (0.9 + p.boost * 1.1) + s.phase;
        s.mesh.position.set(Math.cos(a) * s.r, s.h + Math.sin(t * 1.8 + s.phase) * 0.22, Math.sin(a) * s.r);
        s.mesh.rotation.y = a * 1.6;
        s.mesh.scale.setScalar(0.8 + 0.3 * Math.sin(t * 3 + s.phase));
      }
    }
  }

  function setActive(id) {
    for (const p of list) p.active = p.spot.id === id;
  }

  update(0, 0);
  return { update, setActive, list };
}
