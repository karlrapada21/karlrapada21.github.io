/* ============================================================
   Mosslight Isle — forests, sakura, big tree + swing, bushes,
   boulders, wildflowers and the swaying meadow grass.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import { Batch, addBeam, makeCanvasTexture } from './build.js';
import { TAU, clamp, rr, pick, mulberry32 } from './core.js';
import {
  ISLAND,
  PLAZA,
  HOUSE,
  WINDMILL,
  BIG_TREE,
  PIER,
  GARDEN,
  PICNIC,
  riverZ,
  riverHalf,
  terrainHeight,
  islandEdge,
  distToPaths,
} from './world.js';

const _pc = new THREE.Color();

/** vertical gradient paint for Batch.add — minY..maxY in local geometry units */
function grad(lowHex, highHex, minY = -1, maxY = 1) {
  const lo = new THREE.Color(lowHex);
  const hi = new THREE.Color(highHex);
  return (lx, ly) => _pc.copy(lo).lerp(hi, clamp((ly - minY) / (maxY - minY), 0, 1));
}

function addCircle(colliders, x, z, r) {
  colliders.push({ type: 'circle', x, z, r });
}

/* ---------------- broadleaf + sakura trees ---------------- */

function addOak(ctx, x, z, scale, rand, opts = {}) {
  const { solid, foliage } = ctx;
  const sakura = !!opts.sakura;
  const y = terrainHeight(x, z);
  const trunkH = 3.0 * scale;
  const bark = sakura ? 0x5d3f36 : 0x6d4b35;

  solid.cyl(0.22 * scale, 0.36 * scale, trunkH + 0.45, 8, bark, x, y + trunkH / 2 - 0.1, z, {
    ry: rand() * TAU,
  });

  const palette = sakura
    ? pick(rand, [
        [0xe27a9e, 0xffc3d5],
        [0xe986a7, 0xffcddc],
        [0xdd7599, 0xffb7ce],
        [0xec8fae, 0xffd8e3],
      ])
    : pick(rand, [
        [0x46743c, 0x85b25c],
        [0x4e7e3f, 0x93bd64],
        [0x527d45, 0x8bb75e],
        [0x456f3a, 0x7ea858],
      ]);

  const blobs = sakura
    ? [
        [0.1, 4.35, 0.0, 1.95],
        [1.25, 3.85, 0.35, 1.45],
        [-1.15, 4.05, -0.25, 1.45],
        [0.15, 5.25, -0.12, 1.45],
        [0.25, 3.8, -1.05, 1.2],
      ]
    : [
        [0.0, 4.55, 0.0, 2.1],
        [1.35, 4.0, 0.35, 1.5],
        [-1.25, 4.2, -0.2, 1.55],
        [0.12, 5.55, 0.1, 1.55],
        [0.3, 3.9, -1.15, 1.35],
        [-0.7, 4.65, 1.15, 1.3],
      ];

  for (let i = 0; i < blobs.length; i++) {
    const [ox, oy, oz, r0] = blobs[i];
    const r = r0 * scale * rr(rand, 0.92, 1.08);
    const topHex =
      i === 3 ? (sakura ? 0xffdbe8 : 0xaacb6c) : palette[1];
    foliage.ico(1, 1, 0xffffff, x + ox * scale, y + oy * scale, z + oz * scale, {
      sx: r,
      sy: r * 0.82,
      sz: r,
      ry: rand() * TAU,
      paint: grad(palette[0], topHex, -1, 1),
      sway: 0.4 + r * 0.05,
    });
  }

  if (!sakura && (opts.fruit ?? rand() < 0.32)) {
    const fruitHex = rand() < 0.5 ? 0xd9533f : 0xf2a43c;
    for (let i = 0; i < 6; i++) {
      const a = rand() * TAU;
      const d = rr(rand, 0.9, 2.1) * scale;
      const fy = y + rr(rand, 3.7, 5.2) * scale;
      foliage.sphere(0.17 * scale, 6, 5, fruitHex, x + Math.cos(a) * d, fy, z + Math.sin(a) * d, {
        sway: 0.55,
      });
    }
  }

  addCircle(ctx.colliders, x, z, (sakura ? 0.5 : 0.62) * scale);
}

/* ---------------- layered pines ---------------- */

function addPine(ctx, x, z, scale, rand) {
  const { solid, foliage } = ctx;
  const y = terrainHeight(x, z);
  solid.cyl(0.19 * scale, 0.33 * scale, 3.2 * scale, 8, 0x5a3f31, x, y + 1.5 * scale, z, {
    ry: rand() * TAU,
  });

  const layers = [
    [2.65, 1.85, 1.95, 0x2c5c4a, 0x3f765d],
    [3.78, 1.48, 1.72, 0x2f634f, 0x467e63],
    [4.82, 1.1, 1.52, 0x356b55, 0x508a6b],
    [5.72, 0.7, 1.3, 0x3e775d, 0x5e9a77],
  ];
  for (const [oy, rad, h, lo, hi] of layers) {
    foliage.cone(rad * scale, h * scale, 8, 0xffffff, x, y + oy * scale, z, {
      ry: rand() * TAU,
      paint: grad(lo, hi, (-h * scale) / 2, (h * scale) / 2),
      sway: 0.22 + oy * 0.03,
    });
  }
  addCircle(ctx.colliders, x, z, 0.5 * scale);
}

/* ---------------- the ancient tree & its swing ---------------- */

function addBigTree(ctx, rand) {
  const { solid, foliage, scene } = ctx;
  const { x, z } = BIG_TREE;
  const y = terrainHeight(x, z);

  solid.cyl(0.82, 1.32, 7.3, 12, 0x69482f, x, y + 3.55, z);
  solid.cyl(0.52, 0.84, 2.7, 10, 0x5c3f2c, x + 0.1, y + 8.5, z - 0.15, { ry: 0.5 });
  solid.cyl(0.36, 0.5, 2.4, 8, 0x5c3f2c, x - 1.55, y + 7.1, z + 0.5, { rz: 0.62, ry: 0.2 });
  /* buttress roots */
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * TAU + 0.3;
    solid.sphere(0.55, 8, 6, 0x5f412d, x + Math.cos(a) * 1.0, y + 0.2, z + Math.sin(a) * 1.0, {
      sx: 1.35,
      sy: 0.45,
      sz: 0.72,
      ry: -a + Math.PI / 2,
    });
  }
  solid.sphere(0.36, 8, 6, 0x6f8a50, x + 0.55, y + 0.72, z + 0.75, { sx: 1.1, sy: 0.5, sz: 0.8 });

  const blobs = [
    [0, 10.0, 0, 4.0, 0],
    [3.2, 9.2, 0.5, 3.0, 0],
    [-3.0, 9.4, -0.4, 3.1, 0],
    [1.2, 11.4, 1.5, 2.6, 1],
    [-1.1, 10.5, -2.4, 2.8, 0],
    [0.4, 8.9, 2.5, 2.3, 0],
    [-0.6, 12.3, -0.3, 2.3, 1],
  ];
  for (const [ox, oy, oz, r0, hi] of blobs) {
    const r = r0 * rr(rand, 0.94, 1.06);
    foliage.ico(1, 1, 0xffffff, x + ox, y + oy, z + oz, {
      sx: r,
      sy: r * 0.8,
      sz: r,
      ry: rand() * TAU,
      paint: hi ? grad(0x6d9a4d, 0xb2d074, -1, 1) : grad(0x3d6d37, 0x7da854, -1, 1),
      sway: 0.22 + r * 0.02,
    });
  }
  addCircle(ctx.colliders, x, z, 1.35);

  /* a gently creaking rope swing */
  const pivot = new THREE.Group();
  pivot.position.set(x - 2.45, y + 6.85, z + 0.45);
  const sb = new Batch();
  addBeam(sb, [-0.5, 0, 0], [-0.5, -4.45, 0], 0.06, 0xcab68c, { round: true, segments: 5 });
  addBeam(sb, [0.5, 0, 0], [0.5, -4.45, 0], 0.06, 0xcab68c, { round: true, segments: 5 });
  sb.box(1.22, 0.1, 0.4, 0xa4764c, 0, -4.46, 0);
  sb.box(1.28, 0.04, 0.44, 0x8a603c, 0, -4.51, 0);
  sb.sphere(0.08, 6, 5, 0xd9c8a4, -0.5, -4.38, 0);
  sb.sphere(0.08, 6, 5, 0xd9c8a4, 0.5, -4.38, 0);
  const mesh = sb.build(ctx.solidMat, { cast: true, receive: true, name: 'swing' });
  pivot.add(mesh);
  scene.add(pivot);
  return pivot;
}

/* ---------------- picnic blanket under the big tree ---------------- */

function addPicnic(ctx) {
  const { solid, scene } = ctx;
  const { x, z } = PICNIC;
  const y = terrainHeight(x, z);
  const a = 0.34;
  const cs = Math.cos(a);
  const sn = Math.sin(a);
  const P = (ox, oz) => [x + ox * cs - oz * sn, z + ox * sn + oz * cs];

  const tex = makeCanvasTexture(256, 256, (g, w, h) => {
    g.fillStyle = '#f7ecd8';
    g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(226,112,90,0.55)';
    for (let i = 0; i < 8; i += 2) g.fillRect(i * 32, 0, 32, h);
    for (let i = 0; i < 8; i += 2) g.fillRect(0, i * 32, w, 32);
    g.strokeStyle = '#e9d6b8';
    g.lineWidth = 14;
    g.strokeRect(7, 7, w - 14, h - 14);
    g.strokeStyle = 'rgba(130,100,70,0.35)';
    g.lineWidth = 3;
    g.strokeRect(14, 14, w - 28, h - 28);
  });
  const blanket = new THREE.Mesh(
    new THREE.PlaneGeometry(2.9, 2.15),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 1, side: THREE.DoubleSide })
  );
  blanket.rotation.x = -Math.PI / 2;
  blanket.rotation.z = -a;
  blanket.position.set(x, y + 0.055, z);
  blanket.receiveShadow = true;
  blanket.name = 'picnic-blanket';
  scene.add(blanket);

  const [bx, bz] = P(0.8, -0.4);
  solid.box(0.78, 0.4, 0.5, 0x9b7047, bx, y + 0.27, bz, { ry: a });
  solid.box(0.84, 0.1, 0.56, 0xb28355, bx, y + 0.48, bz, { ry: a });
  solid.add(new THREE.TorusGeometry(0.25, 0.045, 6, 12, Math.PI), 0x8a603c, bx, y + 0.5, bz, {
    ry: a + Math.PI / 2,
  });
  const [c1x, c1z] = P(-0.85, -0.25);
  solid.sphere(0.36, 10, 6, 0xe98063, c1x, y + 0.15, c1z, { sx: 1.1, sy: 0.36, sz: 1.0 });
  const [c2x, c2z] = P(-0.55, 0.55);
  solid.sphere(0.34, 10, 6, 0x5f9a94, c2x, y + 0.14, c2z, { sx: 1.1, sy: 0.36, sz: 1.0 });
  /* plates, cups and a few berries */
  for (const [ox, oz] of [
    [0.15, -0.35],
    [0.25, 0.35],
  ]) {
    const [px, pz] = P(ox, oz);
    solid.cyl(0.24, 0.2, 0.05, 12, 0xfff7e6, px, y + 0.1, pz);
    solid.cyl(0.07, 0.055, 0.13, 8, 0xf2dfbf, px + 0.17, y + 0.17, pz + 0.05);
    solid.sphere(0.06, 6, 5, 0xd5473d, px - 0.06, y + 0.14, pz + 0.03);
    solid.sphere(0.055, 6, 5, 0xe4a33e, px + 0.03, y + 0.14, pz - 0.06);
    solid.sphere(0.055, 6, 5, 0x6e4a8f, px - 0.02, y + 0.14, pz + 0.1);
  }
}

/* ---------------- shrubs + boulders ---------------- */

function addBush(ctx, x, z, scale, rand, flowers = false) {
  const { foliage } = ctx;
  const y = terrainHeight(x, z);
  const pal = pick(rand, [
    [0x4c7f42, 0x82b05c],
    [0x557f48, 0x93bd67],
    [0x497743, 0x7eaa5c],
  ]);
  const offsets = [
    [0, 0.7, 0, 0.82],
    [0.62, 0.52, 0.25, 0.62],
    [-0.5, 0.56, -0.22, 0.66],
  ];
  for (const [ox, oy, oz, r0] of offsets) {
    const r = r0 * scale * rr(rand, 0.9, 1.1);
    foliage.ico(1, 1, 0xffffff, x + ox * scale, y + oy * scale, z + oz * scale, {
      sx: r,
      sy: r * 0.78,
      sz: r,
      ry: rand() * TAU,
      paint: grad(pal[0], pal[1], -1, 1),
      sway: 0.3,
    });
  }
  if (flowers) {
    const dots = [0xfff4de, 0xf6a8be, 0xffd15c, 0xc5a8ef];
    for (let i = 0; i < 5; i++) {
      const ox = rr(rand, -0.55, 0.55) * scale;
      const oz = rr(rand, -0.45, 0.45) * scale;
      foliage.sphere(
        0.09 * scale,
        6,
        5,
        dots[i % dots.length],
        x + ox,
        y + (0.85 + rand() * 0.28) * scale,
        z + oz,
        { sway: 0.4 }
      );
    }
  }
  addCircle(ctx.colliders, x, z, 0.62 * scale);
}

function addRock(ctx, x, z, rad, rand, collide = true, sink = 0.22) {
  const { solid } = ctx;
  const y = terrainHeight(x, z);
  const pal = pick(rand, [
    [0x77756c, 0xaaa69a],
    [0x827d72, 0xb7b2a3],
    [0x6d6e69, 0x9d9b91],
  ]);
  const gy = y + rad * 0.35 - sink * rad;
  solid.ico(1, rad > 0.55 ? 1 : 0, 0xffffff, x, gy, z, {
    sx: rad * rr(rand, 0.95, 1.25),
    sy: rad * rr(rand, 0.58, 0.82),
    sz: rad * rr(rand, 0.85, 1.15),
    ry: rand() * TAU,
    paint: grad(pal[0], pal[1], -1, 1),
  });
  solid.ico(1, 0, 0xffffff, x + rad * 0.55, gy - rad * 0.12, z + rad * 0.25, {
    sx: rad * 0.42,
    sy: rad * 0.36,
    sz: rad * 0.46,
    ry: rand() * TAU,
    paint: grad(pal[0], pal[1], -1, 1),
  });
  if (collide && rad > 0.34) addCircle(ctx.colliders, x, z, rad * 0.85);
}

/* ---------------- wildflowers ---------------- */

const FLOWER_PALETTES = {
  white: [0xfff8ec, 0xfff0da, 0xffffff],
  yellow: [0xffd35e, 0xffc247, 0xffe18a],
  pink: [0xf6a9bf, 0xfbc9d8, 0xf28ca8],
  lavender: [0xb79fe8, 0xcdbaf2, 0xa98cdb],
  blue: [0x86b9ee, 0xa6cdf5, 0x6fa5e0],
  coral: [0xf07f63, 0xf59c80, 0xeb6e57],
  orange: [0xf6a44e, 0xffbd66, 0xf28d3f],
};

const PETAL_GEO = new THREE.OctahedronGeometry(1, 0);

function addFlower(ctx, x, z, colors, scale, rand) {
  const { foliage } = ctx;
  const y = terrainHeight(x, z);
  const h = rr(rand, 0.22, 0.48) * scale;
  const color = pick(rand, FLOWER_PALETTES[pick(rand, colors)]);
  const sway = 0.2 + h * 0.3;
  foliage.cyl(0.017 * scale, 0.026 * scale, h, 5, 0x5c8a45, x, y + h / 2, z, { sway });
  foliage.sphere(0.07 * scale, 6, 4, 0x6b9a52, x + 0.075 * scale, y + h * 0.36, z + 0.02, {
    sx: 1.3,
    sy: 0.3,
    sz: 0.7,
    ry: rand() * TAU,
    sway,
  });
  const top = y + h;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + rand() * 0.3;
    foliage.add(PETAL_GEO, color, x + Math.cos(a) * 0.068 * scale, top + 0.008, z + Math.sin(a) * 0.068 * scale, {
      sx: 0.062 * scale,
      sy: 0.03 * scale,
      sz: 0.048 * scale,
      ry: a,
      sway,
    });
  }
  foliage.ico(0.036 * scale, 0, 0xffcb52, x, top + 0.022 * scale, z, { sway });
}

/* ---------------- meadow grass (instanced, wind-blown) ---------------- */

function makeGrassGeometry() {
  const pos = [];
  const idx = [];
  const blades = [
    [0, 0, 1.0, 0.085, 0.12, 0],
    [0.07, 0.03, 0.82, 0.08, 0.22, 1.2],
    [-0.06, 0.05, 0.76, 0.075, -0.16, 2.1],
    [0.02, -0.07, 0.9, 0.08, 0.06, 3.0],
    [-0.04, -0.06, 0.7, 0.07, -0.2, 4.3],
  ];
  let vi = 0;
  for (const [bx, bz, h, w, lean, rot] of blades) {
    const fx = Math.sin(rot);
    const fz = Math.cos(rot);
    const px = Math.cos(rot) * w * 0.5;
    const pz = -Math.sin(rot) * w * 0.5;
    pos.push(bx - px, 0, bz - pz, bx + px, 0, bz + pz, bx + fx * lean * h, h, bz + fz * lean * h);
    idx.push(vi, vi + 1, vi + 2);
    vi += 3;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function makeGrassMaterial(uniforms) {
  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
        #ifdef USE_INSTANCING
          float gph = instanceMatrix[3].x * 0.33 + instanceMatrix[3].z * 0.29;
          float gbend = position.y * position.y;
          transformed.x += (sin(uTime * 1.6 + gph) * 0.17 + sin(uTime * 2.9 + gph * 1.9) * 0.055) * gbend;
          transformed.z += cos(uTime * 1.2 + gph * 1.3) * 0.13 * gbend;
        #endif`
    );
  };
  mat.customProgramCacheKey = () => 'moss-grass-wind-v1';
  return mat;
}

function createGrass(scene, uniforms, count, reject) {
  const rand = mulberry32(88021);
  const mat = makeGrassMaterial(uniforms);
  const mesh = new THREE.InstancedMesh(makeGrassGeometry(), mat, count);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(count * 3), 3);
  const dummy = new THREE.Object3D();
  const c = new THREE.Color();
  const cols = [0x6c9d4b, 0x7fb058, 0x8ebd60, 0x99c668, 0xa3c96f, 0x74a650, 0x88b65c];

  let filled = 0;
  let guard = 0;
  while (filled < count && guard < count * 40) {
    guard++;
    const x = rr(rand, -34.2, 35.2);
    const z = rr(rand, -41, 48.5);
    if (islandEdge(x, z) < 0.15) continue;
    const h = terrainHeight(x, z);
    if (h < 0.82) continue;
    if (reject(x, z, h)) continue;

    dummy.position.set(x, h - 0.02, z);
    dummy.rotation.set(0, rand() * TAU, 0);
    dummy.scale.set(rr(rand, 0.85, 1.35), rr(rand, 0.5, 1.0) * rr(rand, 0.8, 1.15), 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(filled, dummy.matrix);
    c.set(cols[Math.floor(rand() * cols.length)]);
    c.offsetHSL(0, rr(rand, -0.03, 0.03), rr(rand, -0.03, 0.03));
    mesh.setColorAt(filled, c);
    filled++;
  }
  mesh.count = filled;
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  mesh.frustumCulled = false;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.name = 'meadow-grass';
  scene.add(mesh);
  return mesh;
}

/* ---------------- public builder ---------------- */

export function buildNature(scene, ctx) {
  const rand = mulberry32(20260617);
  const placed = [];
  let swingPivot = null;

  const onPier = (x, z, pad = 0) =>
    Math.abs(x - PIER.x) < PIER.half + pad && z > PIER.z0 - pad - 0.2 && z < PIER.z1 + pad;

  function addTree(type, x, z, scale) {
    if (type === 'pine') addPine(ctx, x, z, scale, rand);
    else if (type === 'sakura') addOak(ctx, x, z, scale, rand, { sakura: true });
    else addOak(ctx, x, z, scale, rand);
    placed.push({ x, z });
  }

  function areaFree(x, z, pad = 0, spacing = 4.2) {
    if (islandEdge(x, z) < 0.15) return false;
    if (terrainHeight(x, z) < 0.85) return false;
    if (Math.abs(z - riverZ(x)) < riverHalf(x) + 3.1 + pad) return false;
    if (distToPaths(x, z) < 2.2 + pad) return false;
    if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < 12.7 + pad) return false;
    if (Math.abs(x - HOUSE.x) < 7.3 + pad && z > HOUSE.z - 5.2 - pad && z < HOUSE.z + 5.6 + pad) return false;
    if (Math.hypot(x - WINDMILL.x, z - WINDMILL.z) < 5.2 + pad) return false;
    if (Math.hypot(x - BIG_TREE.x, z - BIG_TREE.z) < 6.0 + pad) return false;
    if (Math.abs(x - GARDEN.x) < 6.4 + pad && Math.abs(z - GARDEN.z) < 4.0 + pad) return false;
    if (Math.abs(x) < 5.3 + pad && z > HOUSE.z && z < 15.5) return false;
    if (Math.hypot(x - 9.2, z + 0.9) < 4.0) return false;
    if (Math.hypot(x - PICNIC.x, z - PICNIC.z) < 3.0 + pad) return false;
    if (onPier(x, z, 0.7)) return false;
    for (const p of placed) if (Math.hypot(p.x - x, p.z - z) < spacing) return false;
    return true;
  }

  /* trees that frame the cottage in the opening view */
  addTree('sakura', HOUSE.x - 8.7, HOUSE.z - 0.9, 0.96);
  addTree('oak', HOUSE.x + 8.4, HOUSE.z - 1.4, 1.02);
  addTree('oak', HOUSE.x - 4.4, HOUSE.z - 5.2, 1.05);
  addTree('pine', HOUSE.x + 5.6, HOUSE.z - 5.6, 0.95);

  /* blossoming ring around the plaza (gaps at the north entry and south trail) */
  const ringAngles = [-55, -25, 8, 42, 128, 156, 180, 208];
  ringAngles.forEach((deg, i) => {
    const a = (deg * Math.PI) / 180;
    const R = 13.0 + (i % 2) * 0.45;
    addTree('sakura', PLAZA.x + Math.cos(a) * R, PLAZA.z + Math.sin(a) * R, rr(rand, 0.84, 0.98));
  });

  /* scattered woodland */
  let trees = 0;
  for (let tries = 0; tries < 5000 && trees < 36; tries++) {
    const x = rr(rand, -31, 32);
    const z = rr(rand, -38, 46);
    if (!areaFree(x, z, 0, 4.4)) continue;
    const roll = rand();
    let type = 'oak';
    if (z < -6 && roll < 0.3) type = 'pine';
    else if (roll < 0.2) type = 'sakura';
    addTree(type, x, z, rr(rand, 0.82, 1.12));
    trees++;
  }

  /* trees around the rim for a lush horizon */
  for (let k = 0; k < 34; k++) {
    const a = (k / 34) * TAU + 0.15;
    const q = rr(rand, 0.79, 0.86);
    const x = ISLAND.cx + Math.cos(a) * ISLAND.rx * q;
    const z = ISLAND.cz + Math.sin(a) * ISLAND.rz * q;
    if (!areaFree(x, z, 0, 3.6)) continue;
    addTree(rand() < 0.62 ? 'pine' : 'oak', x, z, rr(rand, 0.85, 1.1));
  }

  /* ancient tree with its swing + picnic blanket */
  swingPivot = addBigTree(ctx, rand);
  addPicnic(ctx);

  /* flowering shrubs */
  let bushes = 0;
  for (let tries = 0; tries < 3500 && bushes < 24; tries++) {
    const x = rr(rand, -30, 31);
    const z = rr(rand, -36, 45);
    if (islandEdge(x, z) < 0.17 || terrainHeight(x, z) < 0.9) continue;
    if (Math.abs(z - riverZ(x)) < riverHalf(x) + 2.8) continue;
    if (distToPaths(x, z) < 1.5) continue;
    if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < 10.9) continue;
    if (Math.abs(x - HOUSE.x) < 6.0 && z > HOUSE.z - 4.6 && z < HOUSE.z + 4.8) continue;
    if (Math.abs(x - GARDEN.x) < 3.7 && Math.abs(z - GARDEN.z) < 2.8) continue;
    if (Math.hypot(x - WINDMILL.x, z - WINDMILL.z) < 3.8) continue;
    if (Math.hypot(x - BIG_TREE.x, z - BIG_TREE.z) < 4.0) continue;
    if (Math.hypot(x - PICNIC.x, z - PICNIC.z) < 3.4) continue;
    if (onPier(x, z, 0.35)) continue;
    if (placed.some((p) => Math.hypot(p.x - x, p.z - z) < 2.7)) continue;
    addBush(ctx, x, z, rr(rand, 0.85, 1.25), rand, rand() < 0.45);
    placed.push({ x, z });
    bushes++;
  }

  /* riverside boulders (half-dipped at the banks) */
  for (const rx of [-22, -15, -7.5, 4.3, 15.4, 24]) {
    for (const side of [-1, 1]) {
      const x = rx + rr(rand, -0.6, 0.6);
      const z = riverZ(x) + side * (riverHalf(x) + rr(rand, -0.15, 0.55));
      addRock(ctx, x, z, rr(rand, 0.42, 0.86), rand, false, 0.5);
    }
  }

  /* scattered meadow boulders */
  let rocks = 0;
  for (let tries = 0; tries < 2500 && rocks < 20; tries++) {
    const x = rr(rand, -30, 31);
    const z = rr(rand, -36, 45);
    if (islandEdge(x, z) < 0.18 || terrainHeight(x, z) < 0.9) continue;
    if (Math.abs(z - riverZ(x)) < riverHalf(x) + 1.9) continue;
    if (distToPaths(x, z) < 1.4) continue;
    if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < 10.8) continue;
    if (Math.abs(x - HOUSE.x) < 6.0 && z > HOUSE.z - 4.6 && z < HOUSE.z + 4.8) continue;
    if (Math.abs(x - GARDEN.x) < 3.8 && Math.abs(z - GARDEN.z) < 2.8) continue;
    if (Math.hypot(x - WINDMILL.x, z - WINDMILL.z) < 3.4) continue;
    if (Math.hypot(x - BIG_TREE.x, z - BIG_TREE.z) < 3.2) continue;
    if (Math.hypot(x - PICNIC.x, z - PICNIC.z) < 3.0) continue;
    if (onPier(x, z, 0.35)) continue;
    if (placed.some((p) => Math.hypot(p.x - x, p.z - z) < 1.9)) continue;
    addRock(ctx, x, z, rr(rand, 0.3, 0.74), rand, true);
    rocks++;
  }

  /* ---------------- wildflower patches ---------------- */

  const flowerOk = (x, z) => {
    if (islandEdge(x, z) < 0.14) return false;
    if (terrainHeight(x, z) < 0.72) return false;
    if (Math.abs(z - riverZ(x)) < riverHalf(x) + 0.45) return false;
    if (distToPaths(x, z) < 0.2) return false;
    if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 0.55) return false;
    if (Math.abs(x - HOUSE.x) < 4.6 && z > HOUSE.z - 3.2 && z < HOUSE.z + 3.85) return false;
    if (Math.abs(x - GARDEN.x) < 2.95 && Math.abs(z - GARDEN.z) < 2.05) return false;
    if (Math.hypot(x - WINDMILL.x, z - WINDMILL.z) < 2.3) return false;
    if (Math.hypot(x - BIG_TREE.x, z - BIG_TREE.z) < 1.5) return false;
    if (onPier(x, z, 0.3)) return false;
    return true;
  };

  function scatterFlowers(cx, cz, radius, count, names, smin = 0.8, smax = 1.15) {
    let done = 0;
    for (let t = 0; t < count * 8 && done < count; t++) {
      const a = rand() * TAU;
      const r = Math.sqrt(rand()) * radius;
      const x = cx + Math.cos(a) * r;
      const z = cz + Math.sin(a) * r;
      if (!flowerOk(x, z)) continue;
      addFlower(ctx, x, z, names, rr(rand, smin, smax), rand);
      done++;
    }
  }

  const patches = [
    [-5.2, -22.3, 2.3, 17, ['white', 'yellow', 'pink']],
    [3.4, -21.4, 1.7, 11, ['pink', 'white', 'lavender']],
    [7.1, -14.9, 2.2, 15, ['yellow', 'white', 'orange']],
    [-9.6, -11.4, 2.8, 20, ['blue', 'yellow', 'white']],
    [12.8, -11.6, 2.8, 19, ['lavender', 'pink', 'white']],
    [5.6, 14.6, 1.9, 12, ['white', 'pink', 'yellow']],
    [-4.6, 36.6, 3.0, 18, ['pink', 'white', 'lavender']],
    [4.9, 38.4, 2.7, 16, ['yellow', 'orange', 'white']],
    [-13.4, 22.4, 3.0, 18, ['white', 'blue', 'lavender']],
    [15.2, 26.2, 3.2, 18, ['pink', 'yellow', 'white']],
    [18.6, -19.2, 2.3, 13, ['white', 'lavender', 'yellow']],
    [-15.6, -21.6, 2.5, 14, ['pink', 'white', 'lavender']],
    [-2.2, -9.0, 2.1, 12, ['white', 'blue', 'yellow']],
    [2.8, -9.2, 2.0, 11, ['pink', 'white', 'lavender']],
  ];
  for (const [cx, cz, r, n, names] of patches) scatterFlowers(cx, cz, r, n, names);

  const looseNames = ['white', 'yellow', 'pink', 'lavender', 'blue', 'coral', 'orange'];
  let loose = 0;
  for (let t = 0; t < 1600 && loose < 65; t++) {
    const x = rr(rand, -28, 29);
    const z = rr(rand, -24, 44);
    if (!flowerOk(x, z)) continue;
    addFlower(ctx, x, z, looseNames, rr(rand, 0.72, 1.1), rand);
    loose++;
  }

  /* ---------------- swaying meadow grass ---------------- */

  createGrass(scene, ctx.uniforms, 3100, (x, z) => {
    if (Math.abs(z - riverZ(x)) < riverHalf(x) + 0.6) return true;
    if (distToPaths(x, z) < 0.12) return true;
    if (Math.hypot(x - PLAZA.x, z - PLAZA.z) < PLAZA.r + 0.5) return true;
    if (Math.abs(x - HOUSE.x) < 4.45 && z > HOUSE.z - 3.3 && z < HOUSE.z + 3.75) return true;
    if (Math.abs(x - GARDEN.x) < 2.9 && Math.abs(z - GARDEN.z) < 2.0) return true;
    if (Math.hypot(x - WINDMILL.x, z - WINDMILL.z) < 2.2) return true;
    if (Math.hypot(x - BIG_TREE.x, z - BIG_TREE.z) < 1.5) return true;
    if (Math.hypot(x - PICNIC.x, z - PICNIC.z) < 1.9) return true;
    if (onPier(x, z, 0.45)) return true;
    return false;
  });

  return {
    update(dt, t) {
      if (swingPivot) {
        swingPivot.rotation.x = Math.sin(t * 0.85) * 0.12 + Math.sin(t * 0.47 + 1) * 0.045;
        swingPivot.rotation.z = Math.sin(t * 0.62 + 0.4) * 0.025;
      }
    },
  };
}
