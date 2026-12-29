/* ============================================================
   Mosslight Cottage — storybook house, vegetable garden,
   mailbox, laundry line, porch cat, and the home/mail interactions.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import {
  Batch,
  addBeam,
  makeCanvasTexture,
  makeBoardMesh,
  makeGlowTexture,
  makeSmoothMaterial,
  roundRectPath,
  fitText,
} from './build.js';
import { TAU, clamp, rr, mulberry32 } from './core.js';
import { HOUSE, GARDEN, terrainHeight } from './world.js';

/* ---------------- painted roof shingles ---------------- */

function makeRoofTexture() {
  const rand = mulberry32(7331);
  return makeCanvasTexture(
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#9c4532';
      g.fillRect(0, 0, w, h);
      const tones = ['#b8583c', '#c26344', '#ae4f37', '#cb6d4e', '#b5553a', '#bf5f41'];
      const rows = 8;
      const rh = h / rows;
      const tw = 64;
      for (let r = 0; r < rows; r++) {
        const y = r * rh;
        const off = (r % 2) * (tw / 2);
        for (let c = -1; c <= 8; c++) {
          const x = off + c * tw;
          g.beginPath();
          g.moveTo(x + 2, y);
          g.lineTo(x + tw - 2, y);
          g.lineTo(x + tw - 2, y + rh - 14);
          g.quadraticCurveTo(x + tw - 2, y + rh - 2, x + tw - 18, y + rh - 2);
          g.lineTo(x + 18, y + rh - 2);
          g.quadraticCurveTo(x + 2, y + rh - 2, x + 2, y + rh - 14);
          g.closePath();
          g.fillStyle = tones[Math.floor(rand() * tones.length)];
          g.fill();
          g.fillStyle = 'rgba(255,220,190,0.15)';
          g.fillRect(x + 4, y + 3, tw - 8, 6);
          g.strokeStyle = 'rgba(84,36,24,0.5)';
          g.lineWidth = 3;
          g.stroke();
          if (rand() < 0.24) {
            g.fillStyle = 'rgba(96,128,66,0.45)';
            g.beginPath();
            g.ellipse(
              x + tw * (0.25 + rand() * 0.5),
              y + rh * (0.45 + rand() * 0.35),
              12 + rand() * 10,
              5 + rand() * 4,
              rand() * 2,
              0,
              TAU
            );
            g.fill();
          }
        }
      }
      for (let i = 0; i < 22; i++) {
        g.fillStyle = `rgba(92,126,64,${0.1 + rand() * 0.16})`;
        g.beginPath();
        g.ellipse(rand() * w, rand() * h, 14 + rand() * 34, 6 + rand() * 12, rand() * 3, 0, TAU);
        g.fill();
      }
      for (let i = 0; i < 46; i++) {
        g.strokeStyle = 'rgba(70,30,20,0.08)';
        g.lineWidth = 2;
        g.beginPath();
        const x = rand() * w;
        const y = rand() * h;
        g.moveTo(x, y);
        g.lineTo(x + rand() * 6 - 3, y + 18 + rand() * 30);
        g.stroke();
      }
    },
    { repeat: true }
  );
}

/* ---------------- window, door & plaque art ---------------- */

function archPath(g, cx, halfW, bottomY, springY) {
  g.beginPath();
  g.moveTo(cx - halfW, bottomY);
  g.lineTo(cx - halfW, springY);
  g.arc(cx, springY, halfW, Math.PI, 0);
  g.lineTo(cx + halfW, bottomY);
  g.closePath();
}

function makeWindowTexture() {
  return makeCanvasTexture(256, 320, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    archPath(g, 128, 118, 308, 148);
    g.fillStyle = '#efe2c7';
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = '#7b5840';
    g.stroke();

    archPath(g, 128, 94, 300, 148);
    const grad = g.createLinearGradient(0, 50, 0, 300);
    grad.addColorStop(0, '#ffeaa9');
    grad.addColorStop(0.5, '#ffd27f');
    grad.addColorStop(1, '#f3a95e');
    g.fillStyle = grad;
    g.fill();

    g.save();
    archPath(g, 128, 94, 300, 148);
    g.clip();
    g.fillStyle = 'rgba(236,146,116,0.78)';
    g.beginPath();
    g.moveTo(30, 302);
    g.quadraticCurveTo(58, 178, 112, 148);
    g.lineTo(112, 302);
    g.closePath();
    g.fill();
    g.beginPath();
    g.moveTo(226, 302);
    g.quadraticCurveTo(198, 178, 144, 148);
    g.lineTo(144, 302);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.beginPath();
    g.moveTo(58, 98);
    g.lineTo(122, 52);
    g.lineTo(152, 72);
    g.lineTo(88, 132);
    g.closePath();
    g.fill();
    g.restore();

    g.lineWidth = 6;
    g.strokeStyle = '#6a4832';
    archPath(g, 128, 94, 300, 148);
    g.stroke();
    g.fillStyle = '#6a4832';
    g.fillRect(123, 56, 10, 246);
    g.fillRect(34, 172, 188, 10);
    g.fillRect(38, 234, 180, 7);

    g.fillStyle = '#d9c5a0';
    roundRectPath(g, 14, 296, 228, 18, 8);
    g.fill();
    g.strokeStyle = '#7b5840';
    g.lineWidth = 5;
    g.stroke();
  });
}

function makeRoundWindowTexture() {
  return makeCanvasTexture(256, 256, (g, w, h) => {
    const cx = 128;
    const cy = 128;
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#efe2c7';
    g.beginPath();
    g.arc(cx, cy, 118, 0, TAU);
    g.fill();
    g.lineWidth = 10;
    g.strokeStyle = '#7b5840';
    g.stroke();

    const grad = g.createRadialGradient(cx - 20, cy - 24, 8, cx, cy, 96);
    grad.addColorStop(0, '#fff0b8');
    grad.addColorStop(0.6, '#ffd281');
    grad.addColorStop(1, '#eda35b');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(cx, cy, 94, 0, TAU);
    g.fill();
    g.save();
    g.beginPath();
    g.arc(cx, cy, 94, 0, TAU);
    g.clip();
    g.fillStyle = 'rgba(255,255,255,0.25)';
    g.beginPath();
    g.moveTo(42, 98);
    g.lineTo(104, 46);
    g.lineTo(130, 68);
    g.lineTo(72, 122);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(232,140,112,0.65)';
    g.fillRect(30, 30, 34, 198);
    g.fillRect(192, 30, 34, 198);
    g.restore();
    g.strokeStyle = '#6a4832';
    g.lineWidth = 7;
    g.beginPath();
    g.arc(cx, cy, 94, 0, TAU);
    g.stroke();
    g.fillStyle = '#6a4832';
    g.fillRect(123, 34, 10, 188);
    g.fillRect(34, 123, 188, 10);
  });
}

function makeDoorTexture() {
  return makeCanvasTexture(384, 640, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const cx = 192;
    /* stone arch surround */
    archPath(g, cx, 186, 636, 232);
    g.fillStyle = '#c0b4a0';
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = '#8f8472';
    g.stroke();
    g.save();
    archPath(g, cx, 186, 636, 232);
    g.clip();
    g.strokeStyle = 'rgba(110,98,82,0.5)';
    g.lineWidth = 5;
    for (let i = 0; i < 7; i++) {
      const yy = 250 + i * 58;
      g.beginPath();
      g.moveTo(0, yy);
      g.lineTo(w, yy);
      g.stroke();
    }
    for (const xx of [56, 118, 266, 328]) {
      g.beginPath();
      g.moveTo(xx, 220);
      g.lineTo(xx, 640);
      g.stroke();
    }
    for (let a = Math.PI + 0.3; a < TAU - 0.2; a += 0.42) {
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 150, 232 + Math.sin(a) * 150);
      g.lineTo(cx + Math.cos(a) * 190, 232 + Math.sin(a) * 190);
      g.stroke();
    }
    g.restore();

    /* wooden door frame */
    archPath(g, cx, 148, 632, 246);
    g.fillStyle = '#5c3f2f';
    g.fill();
    g.lineWidth = 6;
    g.strokeStyle = '#3f2c21';
    g.stroke();

    /* teal plank door */
    archPath(g, cx, 128, 622, 252);
    const grad = g.createLinearGradient(0, 120, 0, 630);
    grad.addColorStop(0, '#579c8a');
    grad.addColorStop(1, '#3b7466');
    g.fillStyle = grad;
    g.fill();
    g.save();
    archPath(g, cx, 128, 622, 252);
    g.clip();
    g.strokeStyle = 'rgba(24,58,52,0.45)';
    g.lineWidth = 5;
    for (const xx of [92, 146, 200, 252, 296]) {
      g.beginPath();
      g.moveTo(xx, 120);
      g.lineTo(xx, 630);
      g.stroke();
    }
    /* round porthole */
    g.fillStyle = '#5c3f2f';
    g.beginPath();
    g.arc(cx, 322, 48, 0, TAU);
    g.fill();
    const pg = g.createRadialGradient(cx - 10, 310, 4, cx, 322, 34);
    pg.addColorStop(0, '#fff0b4');
    pg.addColorStop(1, '#f0aa5d');
    g.fillStyle = pg;
    g.beginPath();
    g.arc(cx, 322, 35, 0, TAU);
    g.fill();
    g.fillStyle = '#5c3f2f';
    g.fillRect(cx - 4, 288, 8, 68);
    g.fillRect(cx - 34, 318, 68, 8);
    g.restore();
    g.lineWidth = 6;
    g.strokeStyle = '#3f2c21';
    archPath(g, cx, 128, 622, 252);
    g.stroke();

    /* leafy wreath */
    g.strokeStyle = '#4f7f44';
    g.lineWidth = 22;
    g.beginPath();
    g.arc(cx, 466, 42, 0, TAU);
    g.stroke();
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + 0.2;
      g.fillStyle = i % 2 ? '#79aa5c' : '#5d9150';
      g.save();
      g.translate(cx + Math.cos(a) * 42, 466 + Math.sin(a) * 42);
      g.rotate(a + 0.9);
      g.beginPath();
      g.ellipse(0, 0, 17, 8, 0, 0, TAU);
      g.fill();
      g.restore();
    }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.5;
      g.fillStyle = '#d94b3d';
      g.beginPath();
      g.arc(cx + Math.cos(a) * 41, 466 + Math.sin(a) * 41, 6, 0, TAU);
      g.fill();
    }
    /* bow */
    g.fillStyle = '#e57a5d';
    g.beginPath();
    g.ellipse(cx - 14, 512, 18, 10, 0.5, 0, TAU);
    g.fill();
    g.beginPath();
    g.ellipse(cx + 14, 512, 18, 10, -0.5, 0, TAU);
    g.fill();
    g.beginPath();
    g.arc(cx, 512, 8, 0, TAU);
    g.fill();

    /* brass handle + letter slot */
    g.fillStyle = '#d9a94f';
    g.beginPath();
    g.arc(304, 520, 13, 0, TAU);
    g.fill();
    g.strokeStyle = '#8a672c';
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = '#c99b45';
    roundRectPath(g, 92, 470, 66, 16, 6);
    g.fill();
    g.strokeStyle = '#7a5a26';
    g.lineWidth = 3;
    g.stroke();
  });
}

function makePlaqueTexture() {
  return makeCanvasTexture(640, 190, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#6f4c34';
    roundRectPath(g, 6, 12, w - 12, h - 24, 34);
    g.fill();
    g.strokeStyle = '#4a3122';
    g.lineWidth = 8;
    g.stroke();
    g.fillStyle = '#f4e7cc';
    roundRectPath(g, 26, 32, w - 52, h - 64, 22);
    g.fill();
    g.strokeStyle = 'rgba(120,92,62,0.45)';
    g.lineWidth = 4;
    g.stroke();
    g.fillStyle = '#6f9c5d';
    for (const s of [-1, 1]) {
      g.save();
      g.translate(w / 2 + s * 236, h / 2 + 4);
      g.rotate(s * 0.7);
      g.beginPath();
      g.ellipse(0, 0, 22, 10, 0, 0, TAU);
      g.fill();
      g.restore();
    }
    g.fillStyle = '#54684a';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fitText(g, 'Mosslight Cottage', w - 150, 58, "'Fraunces', Georgia, serif", '700');
    g.fillText('Mosslight Cottage', w / 2, h / 2 + 4);
    g.fillStyle = '#3f2b1f';
    for (const [x, y] of [
      [36, 40],
      [w - 36, 40],
      [36, h - 40],
      [w - 36, h - 40],
    ]) {
      g.beginPath();
      g.arc(x, y, 5, 0, TAU);
      g.fill();
    }
  });
}

function makeMatTexture() {
  return makeCanvasTexture(384, 192, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#4d8577';
    roundRectPath(g, 4, 4, w - 8, h - 8, 24);
    g.fill();
    g.strokeStyle = '#e9d8b6';
    g.lineWidth = 8;
    roundRectPath(g, 16, 16, w - 32, h - 32, 18);
    g.stroke();
    g.fillStyle = '#f8eed6';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fitText(g, 'welcome', w - 130, 74, "'Fredoka', 'Trebuchet MS', sans-serif", '600');
    g.fillText('welcome', w / 2 + 10, h / 2 + 6);
    g.fillStyle = '#f2ca6a';
    for (const s of [-1, 1]) {
      g.save();
      g.translate(w / 2 + s * 150, h / 2 + 8);
      g.rotate(s * 0.8);
      g.beginPath();
      g.ellipse(0, 0, 20, 9, 0, 0, TAU);
      g.fill();
      g.restore();
    }
  });
}

/* ---------------- curved gabled roof ---------------- */

/**
 * The ridge runs along Z (front → back) and the two slopes fall away
 * toward ±X, so the gable walls live on the front/back faces.
 * All roof geometry, trim and gable walls read from this one profile.
 */
const ROOF = {
  ridgeY: 7.15,
  drop: 2.65,
  curve: 0.72,
  gap: 0.03, // tiny flat at the ridge, hidden under the ridge cap
  run: 4.8, // lateral run of each slope, ridge → eave edge
  halfLen: 3.9, // half length along the ridge (front/back overhang)
  slices: 12, // slope subdivisions shared by the roof mesh and gable walls
  wallHalf: 4.0, // half width of the plaster walls
  wallTop: 4.8, // top of the plaster walls
};
const ROOF_EAVE_X = ROOF.gap + ROOF.run;

/** roof surface height at local lateral offset x */
function roofSurfaceY(x) {
  const s = clamp((Math.abs(x) - ROOF.gap) / ROOF.run, 0, 1);
  return ROOF.ridgeY - ROOF.drop * Math.pow(s, ROOF.curve);
}

/** curved gabled roof surface, ridge along Z, in cottage-local coordinates */
function makeRoofGeometry() {
  const NL = 12; // segments along the ridge
  const NS = ROOF.slices;
  const pos = [];
  const uv = [];
  const idx = [];
  for (const side of [-1, 1]) {
    const base = pos.length / 3;
    for (let il = 0; il <= NL; il++) {
      const z = -ROOF.halfLen + (il / NL) * ROOF.halfLen * 2;
      for (let is = 0; is <= NS; is++) {
        const s = is / NS;
        pos.push(side * (ROOF.gap + ROOF.run * s), ROOF.ridgeY - ROOF.drop * Math.pow(s, ROOF.curve), z);
        uv.push((il / NL) * 2.4, s * 2.6);
      }
    }
    for (let il = 0; il < NL; il++) {
      for (let is = 0; is < NS; is++) {
        const a = base + il * (NS + 1) + is;
        const b = a + 1;
        const c = a + NS + 1;
        const d = c + 1;
        if (side > 0) idx.push(a, c, b, b, c, d);
        else idx.push(a, b, c, b, d, c);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** gable wall outline — its top edge follows the roof mesh, tucked just under it */
function makeGableShape() {
  const half = ROOF.wallHalf;
  const top = [[0, ROOF.ridgeY - 0.03]];
  for (let k = 0; k <= ROOF.slices; k++) {
    const s = k / ROOF.slices;
    const x = ROOF.gap + ROOF.run * s;
    const y = ROOF.ridgeY - ROOF.drop * Math.pow(s, ROOF.curve) - 0.03;
    if (x >= half) {
      const [px, py] = top[top.length - 1];
      top.push([half, py + ((y - py) * (half - px)) / (x - px)]);
      break;
    }
    top.push([x, y]);
  }
  const shape = new THREE.Shape();
  shape.moveTo(-half, ROOF.wallTop);
  shape.lineTo(half, ROOF.wallTop);
  for (let i = top.length - 1; i >= 0; i--) shape.lineTo(top[i][0], top[i][1]);
  for (let i = 1; i < top.length; i++) shape.lineTo(-top[i][0], top[i][1]);
  shape.closePath();
  return shape;
}

/* ---------------- the cottage ---------------- */

function buildCottage(scene, solidMat, foliageMat) {
  const baseY = terrainHeight(HOUSE.x, HOUSE.z);
  const g = new THREE.Group();
  g.position.set(HOUSE.x, baseY, HOUSE.z);
  g.name = 'cottage';
  scene.add(g);

  const roofMat = new THREE.MeshStandardMaterial({
    map: makeRoofTexture(),
    roughness: 0.95,
    side: THREE.DoubleSide,
  });
  const windowMat = new THREE.MeshBasicMaterial({
    map: makeWindowTexture(),
    transparent: true,
    alphaTest: 0.04,
    toneMapped: false,
  });
  const roundMat = new THREE.MeshBasicMaterial({
    map: makeRoundWindowTexture(),
    transparent: true,
    alphaTest: 0.04,
    toneMapped: false,
  });
  const doorMat = new THREE.MeshBasicMaterial({
    map: makeDoorTexture(),
    transparent: true,
    alphaTest: 0.04,
    toneMapped: false,
  });

  const solid = new Batch();
  const plants = new Batch();

  /* stone foundation */
  solid.box(8.9, 0.9, 6.5, 0xb6ab97, 0, 0.45, 0);
  solid.box(9.05, 0.16, 6.65, 0xa99e8b, 0, 0.84, 0);

  /* plaster walls */
  solid.box(8.0, 3.9, 5.8, 0xf3e6cc, 0, 2.85, 0);

  /* timber frame */
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addBeam(solid, [sx * 4.02, 0.9, sz * 2.92], [sx * 4.02, 4.76, sz * 2.92], 0.18, 0x744f36, { depth: 0.18 });
    }
  }
  addBeam(solid, [-4.08, 4.72, 2.95], [4.08, 4.72, 2.95], 0.16, 0x744f36, { depth: 0.16 });
  addBeam(solid, [-4.08, 4.72, -2.95], [4.08, 4.72, -2.95], 0.16, 0x744f36, { depth: 0.16 });
  addBeam(solid, [4.04, 4.72, -2.94], [4.04, 4.72, 2.94], 0.16, 0x744f36, { depth: 0.16 });
  addBeam(solid, [-4.04, 4.72, -2.94], [-4.04, 4.72, 2.94], 0.16, 0x744f36, { depth: 0.16 });

  /* front & back gable walls — their top edge hugs the curved roof */
  const gable = makeGableShape();
  for (const zPos of [2.72, -2.9]) {
    const geo = new THREE.ExtrudeGeometry(gable, { depth: 0.2, bevelEnabled: false });
    solid.add(geo, 0xf3e6cc, 0, 0, zPos);
  }

  /* curved shingled roof */
  const roof = new THREE.Mesh(makeRoofGeometry(), roofMat);
  roof.castShadow = true;
  roof.receiveShadow = true;
  roof.name = 'roof';
  g.add(roof);
  /* ridge cap + finials running front → back */
  solid.add(new THREE.CylinderGeometry(0.16, 0.16, ROOF.halfLen * 2 + 0.3, 10), 0x8c3f2f, 0, 7.18, 0, { rx: Math.PI / 2 });
  solid.ico(0.23, 1, 0x7b3a2d, 0, 7.18, ROOF.halfLen + 0.25);
  solid.ico(0.23, 1, 0x7b3a2d, 0, 7.18, -(ROOF.halfLen + 0.25));

  /* eaves boards along the side eaves + bargeboards on the curved gable edges */
  for (const side of [-1, 1]) {
    solid.box(0.2, 0.14, ROOF.halfLen * 2 + 0.4, 0x6c4831, side * (ROOF_EAVE_X + 0.02), 4.47, 0);
    for (const sx of [-1, 1]) {
      for (let i = 0; i < 4; i++) {
        const s0 = i / 4;
        const s1 = (i + 1) / 4;
        const p = (s) => [
          sx * (ROOF.gap + ROOF.run * s),
          ROOF.ridgeY - ROOF.drop * Math.pow(s, ROOF.curve) - 0.03,
          side * (ROOF.halfLen - 0.05),
        ];
        addBeam(solid, p(s0), p(s1), 0.15, 0x6c4831, { depth: 0.2 });
      }
    }
  }

  /* chimney seated on the right-hand roof slope */
  solid.box(1.0, 2.9, 1.0, 0xa09a8d, 2.35, 6.72, -0.85);
  solid.box(1.06, 0.12, 1.06, 0x8b8478, 2.35, 7.3, -0.85);
  solid.box(1.06, 0.12, 1.06, 0x8b8478, 2.35, 7.95, -0.85);
  solid.box(1.24, 0.18, 1.24, 0x7d766a, 2.35, 8.25, -0.85);
  solid.cyl(0.23, 0.3, 0.32, 10, 0x5b4a40, 2.35, 8.47, -0.85, { open: true });

  /* porch deck, steps, posts & little awning */
  for (let k = 0; k < 4; k++) {
    solid.box(0.93, 0.16, 1.36, k % 2 ? 0x9d7249 : 0xa87c52, -1.43 + k * 0.953, 0.9, 3.56);
  }
  solid.box(4.0, 0.2, 0.18, 0x7c5a3c, 0, 0.86, 4.24);
  solid.box(3.0, 0.24, 0.5, 0xc2b8a6, 0, 0.57, 4.48);
  solid.box(3.3, 0.22, 0.58, 0xb8ad9a, 0, 0.32, 4.95);
  for (const sx of [-1, 1]) {
    solid.box(0.16, 2.4, 0.16, 0x77543a, sx * 1.62, 2.18, 4.16);
    solid.box(0.26, 0.2, 0.26, 0x9c8f7b, sx * 1.62, 1.06, 4.16);
    solid.box(0.24, 0.16, 0.24, 0x9c8f7b, sx * 1.62, 3.38, 4.16);
  }
  solid.box(3.78, 0.18, 0.2, 0x77543a, 0, 3.42, 4.16);
  const awning = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.1, 1.8), roofMat);
  awning.position.set(0, 3.6, 3.52);
  awning.rotation.x = 0.3;
  awning.castShadow = true;
  awning.receiveShadow = true;
  g.add(awning);

  /* windows */
  const addWindow = (w, h, x, y, z, ry = 0, mat = windowMat) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    m.rotation.y = ry;
    g.add(m);
    return m;
  };
  addWindow(1.26, 1.6, -2.55, 3.08, 2.935);
  addWindow(1.26, 1.6, 2.55, 3.08, 2.935);
  addWindow(1.04, 1.34, 4.035, 3.08, -0.55, Math.PI / 2);
  addWindow(1.04, 1.34, -4.035, 3.08, 0.35, -Math.PI / 2);
  addWindow(1.12, 1.46, 0.9, 3.08, -2.935, Math.PI);
  addWindow(1.0, 1.0, 0, 5.92, 2.945, 0, roundMat);
  solid.torus(0.52, 0.06, 7, 26, 0x7b5840, 0, 5.92, 2.95);

  /* arched teal door, name plaque & welcome mat */
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 2.58), doorMat);
  door.position.set(0, 2.23, 2.94);
  g.add(door);
  const plaque = makeBoardMesh(makePlaqueTexture(), 2.3, 0.64);
  plaque.position.set(0, 5.06, 2.99);
  g.add(plaque);
  const matMesh = makeBoardMesh(makeMatTexture(), 1.55, 0.76);
  matMesh.rotation.set(-Math.PI / 2, 0, 0);
  matMesh.position.set(0, 0.992, 3.58);
  g.add(matMesh);

  /* porch lantern (glowing bulb + bracket) */
  solid.box(0.07, 0.07, 0.34, 0x5a3e2e, 1.16, 2.82, 3.06);
  solid.box(0.26, 0.08, 0.26, 0x5a3e2e, 1.16, 2.76, 3.22);
  solid.box(0.26, 0.06, 0.26, 0x5a3e2e, 1.16, 2.4, 3.22);
  solid.ico(0.05, 0, 0x5a3e2e, 1.16, 2.86, 3.22);
  const bulb = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.3, 0.22),
    new THREE.MeshBasicMaterial({ color: 0xffe2a0, toneMapped: false })
  );
  bulb.position.set(1.16, 2.58, 3.22);
  g.add(bulb);

  /* flower boxes under the front windows */
  const pr = mulberry32(4242);
  const tmpC = new THREE.Color();
  const leafPaint = (lo, hi) => (lx, ly) => {
    const a = new THREE.Color(lo);
    const b = new THREE.Color(hi);
    return tmpC.copy(a).lerp(b, clamp(ly * 0.5 + 0.55, 0, 1));
  };
  const ivyPaint = leafPaint(0x4a7a41, 0x8fbb66);
  const boxCols = [0xf6a9bf, 0xffd35e, 0xfff6e4, 0xee7b5f, 0xc6a8ef];
  for (const sx of [-1, 1]) {
    solid.box(1.42, 0.26, 0.34, 0x7c573b, sx * 2.55, 2.12, 3.08);
    solid.box(1.5, 0.06, 0.4, 0x8d6645, sx * 2.55, 2.2, 3.08);
    for (let k = 0; k < 4; k++) {
      plants.ico(0.2, 1, 0xffffff, sx * 2.55 - 0.48 + k * 0.32, 2.37 + pr() * 0.05, 3.08 + (k % 2) * 0.05, {
        sx: 1.1,
        sy: 0.75,
        sz: 0.9,
        ry: pr() * TAU,
        paint: ivyPaint,
        sway: 0.25,
      });
    }
    for (let k = 0; k < 6; k++) {
      plants.ico(0.093, 0, boxCols[k % boxCols.length], sx * 2.55 + rr(pr, -0.58, 0.58), 2.5 + rr(pr, 0, 0.08), 3.08 + rr(pr, -0.1, 0.1), {
        sway: 0.32,
      });
    }
  }

  /* ivy climbing the front-left corner and spilling onto the roof */
  for (let y = 1.15; y <= 4.6; y += 0.36) {
    const r = 0.17 + pr() * 0.1;
    plants.ico(r, 1, 0xffffff, -3.7 + Math.sin(y * 3.1) * 0.17, y, 2.94 + pr() * 0.03, {
      sx: 1.0,
      sy: 0.8,
      sz: 0.62,
      ry: pr() * TAU,
      paint: ivyPaint,
      sway: 0.22,
    });
  }
  for (const [fy, fc] of [
    [1.9, 0xf6a9bf],
    [2.65, 0xfff6e4],
    [3.35, 0xffd35e],
    [4.0, 0xf6a9bf],
  ]) {
    plants.ico(0.08, 0, fc, -3.64 + Math.sin(fy * 3.1) * 0.17, fy, 3.08, { sway: 0.22 });
  }
  /* ivy that climbed the corner keeps spilling onto the front-left roof */
  for (const [px, pz, r] of [
    [-3.85, 3.15, 0.26],
    [-4.25, 3.5, 0.22],
    [-3.2, 3.42, 0.2],
    [-3.55, 3.75, 0.24],
    [-4.55, 3.12, 0.18],
  ]) {
    plants.ico(r, 1, 0xffffff, px, roofSurfaceY(px) + 0.13, pz, {
      sx: 1.15,
      sy: 0.62,
      sz: 0.95,
      ry: pr() * TAU,
      paint: ivyPaint,
      sway: 0.22,
    });
  }
  for (const [px, pz, fc] of [
    [-3.7, 3.28, 0xfff6e4],
    [-4.05, 3.52, 0xf6a9bf],
    [-3.3, 3.55, 0xffd35e],
  ]) {
    plants.ico(0.07, 0, fc, px, roofSurfaceY(px) + 0.27, pz, { sway: 0.25 });
  }

  /* merge & attach */
  g.add(solid.build(solidMat, { cast: true, receive: true, name: 'cottage-solid' }));
  g.add(plants.build(foliageMat, { cast: true, receive: true, name: 'cottage-plants' }));

  /* warm porch glow */
  const glowTex = makeGlowTexture(
    [
      [0, 'rgba(255,236,180,0.9)'],
      [0.4, 'rgba(255,205,120,0.35)'],
      [1, 'rgba(255,205,120,0)'],
    ],
    96
  );
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  glow.position.set(1.16, 2.58, 3.27);
  glow.scale.setScalar(1.55);
  g.add(glow);
  const lampLight = new THREE.PointLight(0xffc982, 16, 9, 2);
  lampLight.position.set(0.3, 2.7, 4.1);
  g.add(lampLight);

  return g;
}

/* ---------------- pocket vegetable garden ---------------- */

function buildGarden(ctx) {
  const { solid, foliage, colliders } = ctx;
  const pr = mulberry32(7712);
  const gx = GARDEN.x;
  const gz = GARDEN.z;
  const y = terrainHeight(gx, gz);
  const tmp = new THREE.Color();
  const cropPaint = (lo, hi) => (lx, ly) => {
    const a = new THREE.Color(lo);
    const b = new THREE.Color(hi);
    return tmp.copy(a).lerp(b, clamp(ly * 0.5 + 0.55, 0, 1));
  };

  for (let r = -1; r <= 1; r++) {
    const cz = gz + r * 1.16;
    solid.box(4.9, 0.22, 0.72, 0x765a42, gx, y + 0.08, cz);
    solid.box(4.95, 0.12, 0.1, 0x9a7654, gx, y + 0.17, cz - 0.4);
    solid.box(4.95, 0.12, 0.1, 0x9a7654, gx, y + 0.17, cz + 0.4);
    colliders.push({ type: 'rect', x0: gx - 2.45, x1: gx + 2.45, z0: cz - 0.4, z1: cz + 0.4 });

    for (let i = 0; i < 5; i++) {
      const cx = gx - 1.9 + i * 0.95 + rr(pr, -0.06, 0.06);
      const kind = (r + i + 3) % 3;
      if (kind === 0) {
        /* turnip */
        foliage.sphere(0.23, 10, 8, 0xf6f0e2, cx, y + 0.33, cz, { sy: 0.86, sz: 1.0, sway: 0.24 });
        foliage.sphere(0.12, 7, 5, 0xe9dfcf, cx + 0.03, y + 0.2, cz + 0.04, { sy: 0.6, sway: 0.2 });
        for (let l = 0; l < 3; l++) {
          const a = (l / 3) * TAU + 0.3;
          foliage.ico(0.13, 0, 0xffffff, cx + Math.cos(a) * 0.12, y + 0.55, cz + Math.sin(a) * 0.1, {
            sx: 0.8,
            sy: 1.2,
            sz: 0.55,
            rz: Math.cos(a) * 0.5,
            paint: cropPaint(0x4f8444, 0x93c06a),
            sway: 0.45,
          });
        }
      } else if (kind === 1) {
        /* pumpkin */
        foliage.ico(0.28, 1, 0xffffff, cx, y + 0.31, cz, {
          sx: 1.0,
          sy: 0.74,
          sz: 1.0,
          ry: pr() * TAU,
          paint: cropPaint(0xdf7c2f, 0xffb45c),
          sway: 0.18,
        });
        foliage.cyl(0.03, 0.045, 0.15, 6, 0x5e8c47, cx, y + 0.55, cz, { rz: 0.15, sway: 0.3 });
        foliage.ico(0.15, 0, 0xffffff, cx + 0.26, y + 0.24, cz + 0.12, {
          sx: 1.3,
          sy: 0.35,
          sz: 0.9,
          ry: 1.2,
          paint: cropPaint(0x4e8243, 0x82b15b),
          sway: 0.25,
        });
      } else {
        /* cabbages */
        foliage.ico(0.23, 1, 0xffffff, cx, y + 0.3, cz, {
          sy: 0.85,
          ry: pr() * TAU,
          paint: cropPaint(0x6f9f58, 0xd0e29c),
          sway: 0.22,
        });
        for (let l = 0; l < 2; l++) {
          const a = l * 2.4 + 0.5;
          foliage.ico(0.17, 0, 0xffffff, cx + Math.cos(a) * 0.17, y + 0.24, cz + Math.sin(a) * 0.14, {
            sx: 1.15,
            sy: 0.42,
            sz: 0.85,
            ry: -a,
            paint: cropPaint(0x5b8d4c, 0xa3ca7c),
            sway: 0.24,
          });
        }
      }
    }
  }

  /* friendly scarecrow keeping watch */
  const sx = gx + 3.1;
  const sz = gz - 1.2;
  const sy = terrainHeight(sx, sz);
  solid.box(0.11, 2.15, 0.11, 0x7c5b3c, sx, sy + 1.07, sz);
  solid.box(1.35, 0.1, 0.1, 0x7c5b3c, sx, sy + 1.5, sz);
  solid.box(0.6, 0.55, 0.22, 0xe16a55, sx, sy + 1.42, sz);
  solid.box(0.18, 0.65, 0.18, 0x5b87a4, sx - 0.25, sy + 1.92, sz, { rz: 0.32 });
  solid.sphere(0.24, 12, 9, 0xf0d8a8, sx, sy + 2.08, sz, { sy: 0.94, sz: 0.92 });
  solid.add(new THREE.ConeGeometry(0.32, 0.36, 10), 0xe8c67c, sx, sy + 2.42, sz);
  solid.cyl(0.47, 0.5, 0.05, 14, 0xe8c67c, sx, sy + 2.27, sz);
  solid.cyl(0.33, 0.35, 0.08, 12, 0xd9684f, sx, sy + 2.29, sz, { open: true });
  solid.sphere(0.032, 6, 5, 0x3b2b23, sx - 0.085, sy + 2.1, sz + 0.21);
  solid.sphere(0.032, 6, 5, 0x3b2b23, sx + 0.085, sy + 2.1, sz + 0.21);
  solid.sphere(0.028, 6, 5, 0xe1846a, sx, sy + 2.0, sz + 0.225);
  solid.sphere(0.075, 6, 5, 0xe8c67c, sx - 0.62, sy + 1.45, sz + 0.05);
  solid.sphere(0.075, 6, 5, 0xe8c67c, sx + 0.62, sy + 1.45, sz + 0.05);
  colliders.push({ type: 'circle', x: sx, z: sz, r: 0.36 });

  /* little garden sign — the board rests on a ledge above the post */
  const signX = gx - 3.0;
  const signZ = gz + 2.15;
  const signY = terrainHeight(signX, signZ);
  const boardY = signY + 1.42;
  const visibleBottom = boardY - 0.77 / 2 + 0.77 * (1 / 170);
  const ledgeTop = visibleBottom + 0.018;
  const ledgeH = 0.07;
  const postTop = ledgeTop - 0.03;
  const postBottom = signY - 0.16;
  solid.box(0.11, postTop - postBottom, 0.11, 0x7c5b3c, signX, (postTop + postBottom) / 2, signZ);
  solid.box(1.0, ledgeH, 0.16, 0x6f4d34, signX, ledgeTop - ledgeH / 2, signZ);
  for (const s of [-1, 1]) {
    addBeam(solid, [signX + s * 0.055, ledgeTop - ledgeH - 0.28, signZ], [signX + s * 0.33, ledgeTop - ledgeH + 0.01, signZ], 0.046, 0x6b4a32, {
      depth: 0.065,
    });
  }
  solid.ico(0.19, 0, 0x9d998d, signX, signY + 0.04, signZ, { sx: 1.3, sy: 0.55, sz: 1.1 });
  solid.ico(0.1, 0, 0xa8a396, signX + 0.2, signY + 0.02, signZ - 0.05, { sx: 1.1, sy: 0.55, sz: 0.95 });
  const tex = makeCanvasTexture(320, 170, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    g.fillStyle = '#f4e7cb';
    roundRectPath(g, 6, 6, w - 12, h - 12, 20);
    g.fill();
    g.strokeStyle = '#7a5638';
    g.lineWidth = 10;
    g.stroke();
    g.fillStyle = '#5c7b51';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fitText(g, 'Pocket Garden', w - 56, 50, "'Fredoka', 'Trebuchet MS', sans-serif", '700');
    g.fillText('Pocket Garden', w / 2, h / 2 - 10);
    g.font = "600 21px 'Nunito', 'Trebuchet MS', sans-serif";
    g.fillStyle = '#8a7354';
    g.fillText('turnips · pumpkins · greens', w / 2, h / 2 + 34);
  });
  const board = makeBoardMesh(tex, 1.45, 0.77);
  board.position.set(signX, boardY, signZ);
  board.rotation.y = Math.PI;
  ctx.scene.add(board);
  ctx.colliders.push({ type: 'circle', x: signX, z: signZ, r: 0.22 });
}

/* ---------------- mailbox (writes straight to The Mailbox exhibit) ---------------- */

function buildMailbox(scene, solidMat, colliders, interactables) {
  const mx = 1.5;
  const mz = -19.2;
  const y = terrainHeight(mx, mz);
  const g = new THREE.Group();
  g.position.set(mx, y, mz);
  g.name = 'mailbox';
  scene.add(g);

  const b = new Batch();
  b.box(0.16, 1.25, 0.16, 0x7c573b, 0, 0.62, 0);
  b.ico(0.25, 0, 0x9d998d, 0, 0.08, 0, { sx: 1.35, sy: 0.55, sz: 1.1 });
  b.ico(0.19, 0, 0x8d897e, 0.18, 0.06, 0.12, { sy: 0.6 });
  b.ico(0.17, 0, 0xa6a095, -0.15, 0.06, -0.08, { sy: 0.5 });
  /* rounded teal mailbox */
  b.box(0.92, 0.42, 0.52, 0x4e8d89, 0, 1.42, 0);
  b.add(new THREE.CylinderGeometry(0.26, 0.26, 0.92, 12), 0x437d7a, 0, 1.63, 0, { rz: Math.PI / 2 });
  b.box(0.96, 0.06, 0.56, 0x3f7370, 0, 1.38, 0);
  /* pinned letter + wax seal */
  b.box(0.44, 0.28, 0.04, 0xfff7e6, 0, 1.46, 0.275);
  b.ico(0.05, 0, 0xd9584a, 0, 1.46, 0.3);
  /* raised red flag */
  b.box(0.045, 0.42, 0.045, 0x5c4030, 0.52, 1.62, 0);
  b.box(0.05, 0.16, 0.24, 0xd9584a, 0.52, 1.8, 0.1);
  b.box(0.05, 0.16, 0.24, 0xd9584a, 0.52, 1.6, 0.1);
  g.add(b.build(solidMat, { cast: true, receive: true, name: 'mailbox-mesh' }));

  colliders.push({ type: 'circle', x: mx, z: mz, r: 0.42 });
  interactables.push({
    id: 'contact',
    kind: 'exhibit',
    label: 'The Mailbox',
    sub: 'A letter from Karl',
    icon: 'mail',
    accent: '#bd597a',
    x: mx,
    z: mz,
    radius: 2.8,
  });
  return g;
}

/* ---------------- laundry line between the trail and the garden ---------------- */

function buildLaundry(ctx) {
  const { solid, foliage, colliders } = ctx;
  const A = { x: 3.4, z: -22.15 };
  const B = { x: 7.9, z: -22.5 };
  const ya = terrainHeight(A.x, A.z);
  const yb = terrainHeight(B.x, B.z);

  for (const [pt, yy] of [
    [A, ya],
    [B, yb],
  ]) {
    solid.box(0.12, 2.25, 0.12, 0x8a6242, pt.x, yy + 1.12, pt.z);
    solid.ico(0.14, 0, 0x8a6242, pt.x, yy + 2.26, pt.z);
    solid.ico(0.2, 0, 0x9d998d, pt.x, yy + 0.07, pt.z, { sy: 0.5 });
    addBeam(solid, [pt.x, yy + 1.95, pt.z], [pt.x, yy + 2.08, pt.z], 0.3, 0x8a6242, { rz: 0.2 });
    colliders.push({ type: 'circle', x: pt.x, z: pt.z, r: 0.22 });
  }
  addBeam(solid, [A.x, ya + 2.1, A.z], [B.x, yb + 2.1, B.z], 0.05, 0xe7d5ae, { round: true, segments: 5 });

  const cloths = [
    [0.2, 0xf7ecd8],
    [0.49, 0xe57c62],
    [0.78, 0x5d9992],
  ];
  for (const [t, color] of cloths) {
    const x = A.x + (B.x - A.x) * t;
    const z = A.z + (B.z - A.z) * t;
    const topY = ya + (yb - ya) * t + 2.1;
    foliage.box(0.74, 0.82, 0.045, color, x, topY - 0.43, z + 0.02, {
      ry: -Math.atan2(B.z - A.z, B.x - A.x),
      rz: (t - 0.5) * 0.06,
      sway: 1.15,
    });
    for (const dx of [-0.33, 0.0, 0.33]) {
      solid.box(0.045, 0.1, 0.06, 0xcaa97a, x + dx, topY + 0.015, z + 0.04);
    }
  }
}

/* ---------------- porch cat ---------------- */

function buildCat(scene) {
  const smooth = makeSmoothMaterial({ roughness: 0.9 });
  const g = new THREE.Group();
  g.position.set(HOUSE.x - 1.25, HOUSE.y + 0.99, HOUSE.z + 3.86);
  g.name = 'porch-cat';
  scene.add(g);

  const b = new Batch();
  b.sphere(0.26, 14, 10, 0xf6eedf, 0, 0.26, 0, { sx: 1.0, sy: 0.86, sz: 1.15 });
  b.sphere(0.16, 10, 8, 0xfff8ec, 0, 0.4, 0.17, { sz: 0.9 });
  b.ico(0.11, 0, 0xe0a45c, 0.16, 0.35, -0.06);
  b.ico(0.09, 0, 0x6d5b50, -0.15, 0.3, 0.06);
  /* head */
  b.sphere(0.21, 14, 10, 0xf8f1e4, 0, 0.55, 0.16, { sy: 0.94, sz: 0.94 });
  b.cone(0.08, 0.17, 6, 0xf8f1e4, -0.135, 0.74, 0.1, { rz: 0.18 });
  b.cone(0.08, 0.17, 6, 0xf8f1e4, 0.135, 0.74, 0.1, { rz: -0.18 });
  b.sphere(0.035, 6, 5, 0xf1a6ac, -0.128, 0.735, 0.145, { sz: 0.4 });
  b.sphere(0.035, 6, 5, 0xf1a6ac, 0.128, 0.735, 0.145, { sz: 0.4 });
  /* sleepy eyes + glints + nose */
  b.sphere(0.032, 6, 5, 0x2e2622, -0.08, 0.58, 0.352, { sz: 0.5, sy: 1.15 });
  b.sphere(0.032, 6, 5, 0x2e2622, 0.08, 0.58, 0.352, { sz: 0.5, sy: 1.15 });
  b.sphere(0.012, 5, 4, 0xffffff, -0.07, 0.596, 0.368);
  b.sphere(0.012, 5, 4, 0xffffff, 0.09, 0.596, 0.368);
  b.sphere(0.021, 6, 5, 0xe89ba0, 0, 0.52, 0.377);
  /* collar + bell, front paws */
  b.torus(0.165, 0.028, 6, 16, 0xe0705a, 0, 0.43, 0.1, { rx: Math.PI / 2 });
  b.ico(0.045, 0, 0xe7bb5c, 0, 0.37, 0.29);
  b.sphere(0.07, 8, 6, 0xf8f1e4, -0.11, 0.1, 0.25, { sy: 0.7, sz: 1.4 });
  b.sphere(0.07, 8, 6, 0xf8f1e4, 0.11, 0.1, 0.25, { sy: 0.7, sz: 1.4 });
  g.add(b.build(smooth, { cast: true, receive: true, name: 'cat-body' }));

  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.16, -0.27);
  const tb = new Batch();
  tb.sphere(0.075, 8, 6, 0xf8f1e4, 0, 0.01, -0.08);
  tb.sphere(0.07, 8, 6, 0xf8f1e4, 0.03, 0.1, -0.2);
  tb.sphere(0.062, 8, 6, 0xe0a45c, 0.1, 0.22, -0.29);
  tb.sphere(0.05, 8, 6, 0xf8f1e4, 0.2, 0.31, -0.33);
  tailPivot.add(tb.build(smooth, { cast: true, receive: true, name: 'cat-tail' }));
  g.add(tailPivot);

  return { group: g, tail: tailPivot };
}

/* ---------------- public builder ---------------- */

export function buildHouse(ctx) {
  const { scene, solidMat, foliageMat, colliders, interactables } = ctx;

  buildCottage(scene, solidMat, foliageMat);

  colliders.push({ type: 'rect', x0: HOUSE.x - 4.8, x1: HOUSE.x + 4.8, z0: HOUSE.z - 3.55, z1: HOUSE.z + 4.72 });
  interactables.push({
    id: 'home',
    kind: 'home',
    label: 'Mosslight Cottage',
    sub: 'Knock on the door',
    icon: 'home',
    accent: '#4f8a4c',
    x: HOUSE.x,
    z: HOUSE.z + 4.45,
    radius: 2.7,
  });

  const cat = buildCat(scene);
  buildMailbox(scene, solidMat, colliders, interactables);
  buildGarden(ctx);
  buildLaundry(ctx);

  return {
    update(dt, t) {
      cat.tail.rotation.x = Math.sin(t * 1.5) * 0.28;
      cat.tail.rotation.z = 0.22 + Math.sin(t * 1.15 + 0.8) * 0.28;
    },
  };
}
