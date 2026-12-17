/* ============================================================
   Mosslight Isle — the land itself: vertex-painted heightfield,
   flowing river shader, gravel paths, and the stone plaza.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import { makeCanvasTexture } from './build.js';
import { TAU, clamp, lerp, smoothstep, mulberry32, rr, fbm, valueNoise } from './core.js';
import {
  WORLD,
  PLAZA,
  RIVER_Y,
  HOUSE,
  riverZ,
  riverHalf,
  terrainHeight,
  islandEdge,
  PATHS,
} from './world.js';

/* ---------------- terrain ---------------- */

const G_DEEP = new THREE.Color(0x5e9046);
const G_MID = new THREE.Color(0x7cab55);
const G_LIGHT = new THREE.Color(0x97c165);
const G_SUN = new THREE.Color(0xb5d078);
const SAND_DRY = new THREE.Color(0xe9d6a9);
const SAND_WET = new THREE.Color(0xc8b688);
const BANK = new THREE.Color(0xb2a17f);
const SEABED = new THREE.Color(0x73907e);
const GARDEN_SOIL = new THREE.Color(0x8d7355);
const _sand = new THREE.Color();

function paintTerrainVertex(x, z, h, out) {
  const f = islandEdge(x, z);
  const n = fbm(x * 0.075 + 3.1, z * 0.075 - 1.7, 4);
  const n2 = fbm(x * 0.23 - 8, z * 0.23 + 4, 3);
  const patch = fbm(x * 0.05 + 30, z * 0.05 + 11, 2);

  out.copy(G_DEEP).lerp(G_MID, smoothstep(0.26, 0.62, n));
  out.lerp(G_LIGHT, smoothstep(0.5, 0.84, n2) * 0.6);
  out.lerp(G_SUN, clamp(smoothstep(2.1, 4.3, h) * 0.35 + smoothstep(0.6, 0.82, patch) * 0.28, 0, 1));

  /* warm sandy rim around the island */
  const sandT = 1 - smoothstep(0.035, 0.135, f + (n2 - 0.5) * 0.03);
  if (sandT > 0.001) {
    _sand.copy(SAND_DRY).lerp(SAND_WET, 1 - smoothstep(0.25, 1.0, h));
    out.lerp(_sand, sandT);
  }

  /* pebbly river banks */
  const d = Math.abs(z - riverZ(x));
  const rw = riverHalf(x);
  const bank = (1 - smoothstep(rw + 0.3, rw + 2.3, d)) * (1 - smoothstep(1.2, 1.7, h));
  if (bank > 0.001) out.lerp(BANK, bank * 0.72);

  /* silty patches at the vegetable garden */
  const gdx = Math.abs(x - 7.2) / 4.4;
  const gdz = Math.abs(z + 18.4) / 3.4;
  const gT = 1 - smoothstep(0.65, 1.1, Math.max(gdx, gdz));
  if (gT > 0.001) out.lerp(GARDEN_SOIL, gT * 0.42);

  /* sea bed */
  if (h < 0.15) out.lerp(SEABED, 1 - smoothstep(-0.6, 0.12, h));

  return out;
}

function createTerrain(scene) {
  const step = 0.55;
  const x0 = WORLD.minX;
  const x1 = WORLD.maxX;
  const z0 = WORLD.minZ;
  const z1 = WORLD.maxZ;
  const nx = Math.max(1, Math.round((x1 - x0) / step));
  const nz = Math.max(1, Math.round((z1 - z0) / step));
  const dx = (x1 - x0) / nx;
  const dz = (z1 - z0) / nz;
  const cols = nx + 1;

  const pos = new Float32Array((nx + 1) * (nz + 1) * 3);
  const col = new Float32Array((nx + 1) * (nz + 1) * 3);
  const c = new THREE.Color();
  let v = 0;

  for (let k = 0; k <= nz; k++) {
    const z = z0 + k * dz;
    for (let i = 0; i <= nx; i++) {
      const x = x0 + i * dx;
      const h = terrainHeight(x, z);
      pos[v * 3] = x;
      pos[v * 3 + 1] = h;
      pos[v * 3 + 2] = z;
      paintTerrainVertex(x, z, h, c);
      col[v * 3] = c.r;
      col[v * 3 + 1] = c.g;
      col[v * 3 + 2] = c.b;
      v++;
    }
  }

  const indices = [];
  for (let k = 0; k < nz; k++) {
    for (let i = 0; i < nx; i++) {
      const a = k * cols + i;
      const b = a + 1;
      const cc = a + cols;
      const d = cc + 1;
      indices.push(a, cc, b, b, cc, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1.0,
    metalness: 0.0,
    flatShading: true,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'terrain';
  scene.add(mesh);
  return mesh;
}

/* ---------------- flowing river ---------------- */

function createRiver(scene, uniforms) {
  const X0 = -35.5;
  const X1 = 36.5;
  const STEP = 0.5;
  const COLS = 13;
  const rows = Math.round((X1 - X0) / STEP);
  const pos = [];
  const uv = [];
  const idx = [];

  for (let i = 0; i <= rows; i++) {
    const x = X0 + (i / rows) * (X1 - X0);
    const zc = riverZ(x);
    const hw = riverHalf(x) * 1.07;
    for (let j = 0; j < COLS; j++) {
      const tv = j / (COLS - 1);
      const off = tv * 2 - 1;
      pos.push(x, RIVER_Y, zc + off * hw);
      uv.push(x * 0.115, tv);
    }
  }
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < COLS - 1; j++) {
      const a = i * COLS + j;
      const b = a + 1;
      const c = a + COLS;
      const d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeBoundingSphere();

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    fog: true,
    side: THREE.DoubleSide,
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), {
      uTime: uniforms.uTime,
      uDeep: { value: new THREE.Color(0x1c7c92) },
      uMid: { value: new THREE.Color(0x3faeb0) },
      uLight: { value: new THREE.Color(0x9fe7dc) },
      uFoam: { value: new THREE.Color(0xfff8ea) },
      uWarm: { value: new THREE.Color(0xfff0bb) },
    }),
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vUv = uv;
        vec3 p = position;
        p.y += 0.03 * sin(uv.x * 5.0 - uTime * 2.1 + uv.y * 8.0)
             + 0.016 * sin(uv.x * 9.3 + uTime * 1.4 - uv.y * 5.0);
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uMid;
      uniform vec3 uLight;
      uniform vec3 uFoam;
      uniform vec3 uWarm;
      varying vec2 vUv;
      #include <common>
      #include <fog_pars_fragment>

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }
      float fbm2(vec2 p) {
        float s = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          s += a * vnoise(p);
          p = p * 2.03 + vec2(11.7, 5.3);
          a *= 0.5;
        }
        return s;
      }

      void main() {
        vec2 uv = vUv;
        float across = uv.y;
        float edge = abs(across - 0.5) * 2.0; /* 0 mid-stream, 1 bank */

        /* two layers of noise sliding downstream (toward +x) */
        float n1 = fbm2(vec2(uv.x * 0.85 - uTime * 0.22, across * 2.4));
        float n2 = fbm2(vec2(uv.x * 1.9 - uTime * 0.34 + 4.0, across * 4.2 + 1.0));

        vec3 col = mix(uDeep, uMid, smoothstep(0.25, 0.75, n1));
        col = mix(col, uLight, smoothstep(0.55, 0.9, n2) * (0.35 + 0.45 * (1.0 - edge)));

        /* bright current streaks */
        float streak = sin((uv.x * 2.5 - uTime * 1.6) + sin(across * 11.0 + uTime * 0.7) * 2.2) * 0.5 + 0.5;
        streak = smoothstep(0.72, 0.95, streak) * (1.0 - edge * 0.5);
        col += uWarm * streak * 0.17;

        /* glinting sun sparkles */
        float spark = pow(max(0.0, sin(uv.x * 7.0 - uTime * 2.4 + sin(across * 9.0) * 3.0)
          * sin(uv.x * 4.3 + uTime * 1.8 + across * 5.0)), 14.0);
        col += vec3(1.0, 0.96, 0.85) * spark * 0.55;

        /* lacy foam where the water meets the grassy banks */
        float bankFoam = smoothstep(0.72, 0.985, edge + (n2 - 0.5) * 0.24 + 0.07 * sin(uv.x * 3.2 - uTime * 1.8));
        col = mix(col, uFoam, bankFoam * 0.85);

        /* deeper, richer centre */
        col *= mix(1.0, 0.86, (1.0 - edge) * 0.75);

        /* fade at both river mouths so the water melts into the ocean */
        float fade = smoothstep(-4.03, -3.6, uv.x) * (1.0 - smoothstep(3.65, 4.14, uv.x));

        gl_FragColor = vec4(col, 0.93 * fade);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 1;
  mesh.name = 'river';
  scene.add(mesh);
  return mesh;
}

/* ---------------- gravel paths ---------------- */

function makeGravelTexture() {
  const rand = mulberry32(4411);
  return makeCanvasTexture(
    256,
    512,
    (g, w, h) => {
      g.fillStyle = '#d8be8f';
      g.fillRect(0, 0, w, h);
      /* soft damp patches, wrapped vertically so the strip tiles */
      for (let i = 0; i < 46; i++) {
        const x = rr(rand, 0, w);
        const y = rr(rand, 0, h);
        const r = rr(rand, 18, 52);
        g.fillStyle = rand() < 0.5 ? 'rgba(176,146,104,0.10)' : 'rgba(244,226,188,0.12)';
        for (const yy of [y, y - h, y + h]) {
          g.beginPath();
          g.ellipse(x, yy, r, r * 0.65, rand() * 3, 0, TAU);
          g.fill();
        }
      }
      /* little pebbles + grit */
      for (let i = 0; i < 190; i++) {
        const x = rr(rand, 10, w - 10);
        const y = rr(rand, 0, h);
        const rx = rr(rand, 2.5, 8.5);
        const ry = rx * rr(rand, 0.55, 0.95);
        const rot = rand() * 3;
        const tone = ['#b89b72', '#c9ad82', '#e8d2a8', '#a88c66', '#9f8e7e', '#ead9b7'][Math.floor(rand() * 6)];
        for (const yy of [y, y - h, y + h]) {
          g.fillStyle = 'rgba(92,70,46,0.28)';
          g.beginPath();
          g.ellipse(x + 1.5, yy + 2, rx, ry, rot, 0, TAU);
          g.fill();
          g.fillStyle = tone;
          g.beginPath();
          g.ellipse(x, yy, rx, ry, rot, 0, TAU);
          g.fill();
        }
      }
      /* bigger flat stones towards the edges */
      for (let i = 0; i < 24; i++) {
        const side = i % 2 === 0 ? rr(rand, 12, 38) : rr(rand, w - 38, w - 12);
        const y = rr(rand, 0, h);
        const rx = rr(rand, 7, 13);
        g.fillStyle = 'rgba(88,68,46,0.34)';
        g.beginPath();
        g.ellipse(side + 1, y + 2, rx, rx * 0.6, 0.2, 0, TAU);
        g.fill();
        g.fillStyle = ['#cfc3ad', '#bfb29b', '#ddd0ba'][i % 3];
        g.beginPath();
        g.ellipse(side, y, rx, rx * 0.58, 0.12, 0, TAU);
        g.fill();
        g.fillStyle = 'rgba(255,250,235,0.35)';
        g.beginPath();
        g.ellipse(side - rx * 0.25, y - rx * 0.2, rx * 0.45, rx * 0.2, 0.12, 0, TAU);
        g.fill();
      }
      /* mossy edges */
      const edgeL = g.createLinearGradient(0, 0, 34, 0);
      edgeL.addColorStop(0, 'rgba(94,124,66,0.55)');
      edgeL.addColorStop(1, 'rgba(94,124,66,0)');
      g.fillStyle = edgeL;
      g.fillRect(0, 0, 34, h);
      const edgeR = g.createLinearGradient(w, 0, w - 34, 0);
      edgeR.addColorStop(0, 'rgba(94,124,66,0.55)');
      edgeR.addColorStop(1, 'rgba(94,124,66,0)');
      g.fillStyle = edgeR;
      g.fillRect(w - 34, 0, 34, h);
    },
    { repeat: true }
  );
}

function createPaths(scene) {
  const tex = makeGravelTexture();
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  for (const path of PATHS) {
    const ctrl = path.pts.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal', 0.5);
    const len = curve.getLength();
    const n = Math.max(8, Math.ceil(len / 0.35));
    const positions = [];
    const uvs = [];
    const indices = [];
    let dist = 0;
    let px = null;
    let pz = null;

    for (let i = 0; i <= n; i++) {
      const t = i / n;
      const p = curve.getPointAt(t);
      const tan = curve.getTangentAt(t);
      const nl = Math.hypot(tan.x, tan.z) || 1;
      const nx = -tan.z / nl;
      const nz = tan.x / nl;
      const half = path.width * 0.5;
      if (px !== null) dist += Math.hypot(p.x - px, p.z - pz);
      px = p.x;
      pz = p.z;

      const lx = p.x + nx * half;
      const lz = p.z + nz * half;
      const rx = p.x - nx * half;
      const rz = p.z - nz * half;
      const ly = Math.max(terrainHeight(lx, lz), 0.6) + 0.05;
      const ry = Math.max(terrainHeight(rx, rz), 0.6) + 0.05;
      positions.push(lx, ly, lz, rx, ry, rz);
      uvs.push(0.03, dist * 0.26, 0.97, dist * 0.26);

      if (i < n) {
        const a = i * 2;
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.receiveShadow = true;
    mesh.name = `path-${path.id}`;
    scene.add(mesh);
  }
}

/* ---------------- stone plaza ---------------- */

function arcBlock(g, cx, cy, r0, r1, a0, a1, fill) {
  g.beginPath();
  g.arc(cx, cy, r1, a0, a1);
  g.arc(cx, cy, r0, a1, a0, true);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = 'rgba(108,90,68,0.45)';
  g.lineWidth = 4;
  g.stroke();
}

function makePlazaTexture() {
  const rand = mulberry32(9917);
  return makeCanvasTexture(1024, 1024, (g, w, h) => {
    const cx = w / 2;
    const cy = h / 2;
    const R = w / 2 - 4;

    g.clearRect(0, 0, w, h);
    g.fillStyle = '#d9ccb1';
    g.beginPath();
    g.arc(cx, cy, R, 0, TAU);
    g.fill();

    g.save();
    g.beginPath();
    g.arc(cx, cy, R - 2, 0, TAU);
    g.clip();

    const tones = ['#d3c4a7', '#cbbb9d', '#dfd2b9', '#c6b596', '#d9ccb4', '#cfc0a4', '#d6c5a3'];
    const rings = [
      [0.275, 0.385, 10],
      [0.385, 0.5, 14],
      [0.5, 0.62, 18],
      [0.62, 0.74, 22],
      [0.74, 0.86, 26],
      [0.86, 0.955, 32],
    ];
    rings.forEach(([r0, r1, n], ri) => {
      for (let k = 0; k < n; k++) {
        const off = ri % 2 ? Math.PI / n : 0;
        const a0 = off + (k / n) * TAU;
        const a1 = off + ((k + 1) / n) * TAU;
        const gap = 0.012 + ri * 0.0012;
        arcBlock(
          g,
          cx,
          cy,
          r0 * R + 4,
          r1 * R - 4,
          a0 + gap,
          a1 - gap,
          tones[Math.floor(rand() * tones.length)]
        );
      }
    });

    /* darker border stones */
    const rimTones = ['#b9ad98', '#c7bba5', '#aa9e89', '#d0c4ad'];
    for (let k = 0; k < 48; k++) {
      const a0 = (k / 48) * TAU;
      const a1 = ((k + 1) / 48) * TAU;
      arcBlock(g, cx, cy, 0.957 * R, R - 1, a0 + 0.006, a1 - 0.006, rimTones[k % rimTones.length]);
    }

    /* moss + weathering */
    for (let i = 0; i < 70; i++) {
      const a = rand() * TAU;
      const rr2 = rr(rand, 0.55, 0.98) * R;
      const x = cx + Math.cos(a) * rr2;
      const y = cy + Math.sin(a) * rr2;
      g.fillStyle = `rgba(84,114,64,${rr(rand, 0.08, 0.24)})`;
      g.beginPath();
      g.ellipse(x, y, rr(rand, 6, 20), rr(rand, 4, 11), rand() * 3, 0, TAU);
      g.fill();
    }
    for (let i = 0; i < 180; i++) {
      g.fillStyle = rand() < 0.5 ? 'rgba(255,248,230,0.10)' : 'rgba(90,72,50,0.08)';
      g.beginPath();
      g.ellipse(rr(rand, 0, w), rr(rand, 0, h), rr(rand, 1.5, 4), rr(rand, 1.5, 4), 0, 0, TAU);
      g.fill();
    }

    /* central leaf medallion */
    const mr = 0.262 * R;
    g.fillStyle = '#4d7757';
    g.beginPath();
    g.arc(cx, cy, mr, 0, TAU);
    g.fill();
    g.strokeStyle = '#35583f';
    g.lineWidth = 9;
    g.stroke();
    g.fillStyle = '#f2e7ce';
    g.beginPath();
    g.arc(cx, cy, 0.222 * R, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgba(110,90,64,0.5)';
    g.lineWidth = 5;
    g.stroke();

    /* painted leaf */
    const L = 0.195 * R;
    g.fillStyle = '#6d9c5e';
    g.strokeStyle = '#3f6948';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(cx, cy - L);
    g.bezierCurveTo(cx + 0.125 * R, cy - 0.42 * L, cx + 0.1 * R, cy + 0.46 * L, cx, cy + 0.86 * L);
    g.bezierCurveTo(cx - 0.1 * R, cy + 0.46 * L, cx - 0.125 * R, cy - 0.42 * L, cx, cy - L);
    g.closePath();
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(246,238,214,0.85)';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(cx, cy + 0.86 * L);
    g.lineTo(cx, cy - 0.82 * L);
    g.stroke();
    g.lineWidth = 4;
    for (const [sx, sy] of [
      [1, -0.35],
      [-1, -0.15],
      [1, 0.1],
      [-1, 0.32],
    ]) {
      g.beginPath();
      g.moveTo(cx, cy + sy * L + 0.14 * L);
      g.quadraticCurveTo(cx + sx * 0.04 * R, cy + sy * L, cx + sx * 0.07 * R, cy + sy * L - 0.14 * L);
      g.stroke();
    }
    /* stem */
    g.strokeStyle = '#3f6948';
    g.lineWidth = 9;
    g.beginPath();
    g.moveTo(cx, cy + 0.86 * L);
    g.quadraticCurveTo(cx + 0.02 * R, cy + 1.02 * L, cx + 0.05 * R, cy + 1.1 * L);
    g.stroke();

    /* edge shading inside the mosaic rim */
    const rim = g.createRadialGradient(cx, cy, R * 0.82, cx, cy, R);
    rim.addColorStop(0, 'rgba(64,50,34,0)');
    rim.addColorStop(1, 'rgba(64,50,34,0.24)');
    g.fillStyle = rim;
    g.fillRect(0, 0, w, h);
    g.restore();

    g.strokeStyle = 'rgba(86,70,50,0.55)';
    g.lineWidth = 8;
    g.beginPath();
    g.arc(cx, cy, R - 3, 0, TAU);
    g.stroke();
  });
}

function createPlaza(scene) {
  const surfaceY = PLAZA.y + 0.062;

  const baseMat = new THREE.MeshStandardMaterial({ color: 0xc1b49d, roughness: 1 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(PLAZA.r + 0.06, PLAZA.r + 0.22, 0.24, 64), baseMat);
  base.position.set(PLAZA.x, surfaceY - 0.14, PLAZA.z);
  base.receiveShadow = true;
  base.castShadow = false;
  scene.add(base);

  const mosaic = new THREE.Mesh(
    new THREE.CircleGeometry(PLAZA.r + 0.03, 72),
    new THREE.MeshStandardMaterial({ map: makePlazaTexture(), roughness: 0.96, metalness: 0 })
  );
  mosaic.rotation.x = -Math.PI / 2;
  mosaic.position.set(PLAZA.x, surfaceY, PLAZA.z);
  mosaic.receiveShadow = true;
  mosaic.name = 'plaza';
  scene.add(mosaic);

  return mosaic;
}

/* ---------------- public builder ---------------- */

export const PLAZA_SURFACE = PLAZA.y + 0.062;

export function buildTerrain(scene, uniforms) {
  createTerrain(scene);
  createRiver(scene, uniforms);
  createPaths(scene);
  createPlaza(scene);
  return {};
}
