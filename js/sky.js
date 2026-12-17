/* ============================================================
   Mosslight Isle — painted sky dome, living ocean, clouds,
   distant isles, hot-air balloon, and golden-hour lighting.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import { Batch, addBeam, makeSolidMaterial } from './build.js';
import { TAU, mulberry32, rr, clamp, smoothstep } from './core.js';

/* ---------------- sky dome ---------------- */

function createSkyDome(scene) {
  const uniforms = {
    uTop: { value: new THREE.Color(0x3ba8e2).multiplyScalar(1.35) },
    uMid: { value: new THREE.Color(0x8ad7e8).multiplyScalar(1.3) },
    uHorizon: { value: new THREE.Color(0xffe7c4) },
    uSunDir: { value: new THREE.Vector3(-0.42, 0.66, 0.52).normalize() },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */ `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTop;
      uniform vec3 uMid;
      uniform vec3 uHorizon;
      uniform vec3 uSunDir;
      varying vec3 vDir;
      void main() {
        vec3 dir = normalize(vDir);
        float h = clamp(dir.y, -1.0, 1.0);
        vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.24, h));
        col = mix(col, uTop, smoothstep(0.2, 0.78, h));
        float s = max(dot(dir, normalize(uSunDir)), 0.0);
        col += vec3(1.0, 0.72, 0.4) * pow(s, 6.0) * 0.2;
        col += vec3(1.0, 0.86, 0.6) * pow(s, 48.0) * 0.35;
        col += vec3(1.0, 0.95, 0.85) * smoothstep(0.9992, 0.99975, s) * 1.5;
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -10;
  scene.add(mesh);
  return mesh;
}

/* ---------------- ocean ---------------- */

function createOcean(scene, uniforms) {
  const geo = new THREE.PlaneGeometry(560, 560, 88, 88);
  geo.rotateX(-Math.PI / 2);

  const mat = new THREE.ShaderMaterial({
    fog: true,
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), {
      uTime: uniforms.uTime,
      uDeep: { value: new THREE.Color(0x1c6d97) },
      uMid: { value: new THREE.Color(0x2e93ab) },
      uShallow: { value: new THREE.Color(0x74d2c2) },
      uFoam: { value: new THREE.Color(0xfff7e6) },
      uWarm: { value: new THREE.Color(0xffedb8) },
    }),
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vXZ;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        wp.y += sin(wp.x * 0.42 + uTime * 0.8) * 0.07
              + sin(wp.z * 0.48 - uTime * 0.65 + wp.x * 0.1) * 0.05;
        vXZ = wp.xz;
        vec4 mvPosition = viewMatrix * wp;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uDeep;
      uniform vec3 uMid;
      uniform vec3 uShallow;
      uniform vec3 uFoam;
      uniform vec3 uWarm;
      varying vec2 vXZ;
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
          p = p * 2.03 + vec2(13.7, 7.3);
          a *= 0.5;
        }
        return s;
      }

      void main() {
        vec2 p = vXZ;
        float ang = atan((p.y - 4.5) / 45.0, p.x / 35.0);
        float q = length(vec2(p.x / 35.0, (p.y - 4.5) / 45.0));
        float wob = 1.0 + 0.05 * sin(ang * 3.0 + 0.8) + 0.032 * sin(ang * 5.0 - 1.7) + 0.02 * sin(ang * 7.0 + 2.1);
        float f = 1.0 - q / wob; /* > 0 inside island, 0 at coast */

        float shelf = smoothstep(-0.36, 0.06, f);
        float w1 = sin(p.x * 0.5 + uTime * 0.55 + sin(p.y * 0.23) * 1.5);
        float w2 = sin(p.y * 0.68 - uTime * 0.42 + sin(p.x * 0.19) * 1.2);
        float waves = 0.5 + 0.25 * w1 + 0.25 * w2;

        vec3 col = mix(uDeep, uMid, waves);
        float cur = fbm2(p * 0.06 + vec2(uTime * 0.02, -uTime * 0.015));
        col = mix(col, uMid * 1.08, smoothstep(0.45, 0.75, cur) * 0.35);
        col = mix(col, uShallow, shelf * 0.88);

        float spark = pow(max(0.0, sin(p.x * 1.9 + uTime * 1.3 + sin(p.y * 0.8) * 2.0)
          * sin(p.y * 2.3 - uTime * 1.05 + sin(p.x * 0.7) * 2.0)), 18.0);
        col += uWarm * spark * 0.35;

        float band = smoothstep(-0.14, -0.04, f) * (1.0 - smoothstep(0.01, 0.075, f));
        float fn = fbm2(p * 0.36 + vec2(uTime * 0.16, -uTime * 0.1));
        float fn2 = fbm2(p * 0.95 - vec2(uTime * 0.22, uTime * 0.12));
        float rim = 1.0 - smoothstep(0.0, 0.045, abs(f + 0.012));
        float foam = clamp(rim * 0.55 + smoothstep(0.6, 0.8, fn * 0.85 + fn2 * 0.35) * band, 0.0, 1.0);

        float band2 = smoothstep(-0.3, -0.18, f) * (1.0 - smoothstep(-0.13, -0.07, f));
        float breaker = smoothstep(0.5, 0.72, fn2 + 0.22 * sin(uTime * 0.8 + p.x * 0.35)) * band2;

        col = mix(col, uFoam, clamp(foam * 0.95 + breaker * 0.5, 0.0, 0.9));

        gl_FragColor = vec4(col, 1.0);
        #include <fog_fragment>
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(0, -0.02, 6);
  mesh.renderOrder = -2;
  scene.add(mesh);
  return mesh;
}

/* ---------------- big storybook clouds ---------------- */

function createClouds(scene) {
  const batch = new Batch();
  const rand = mulberry32(20240711);
  const cLow = new THREE.Color(0xbcd9e8);
  const cHigh = new THREE.Color(0xfffdf6);
  const cloudPaint = (lx, ly) => cLow.clone().lerp(cHigh, clamp(ly * 0.5 + 0.56, 0, 1));

  const clusters = [
    [-36, 36, -98, 1.38],
    [26, 43, -108, 1.55],
    [70, 34, -86, 1.05],
    [-72, 33, -86, 0.98],
    [6, 51, -134, 1.65],
    [58, 31, 22, 1.25],
    [-62, 31, 36, 1.2],
    [30, 43, 78, 1.4],
    [-32, 37, 96, 1.3],
    [86, 36, -24, 1.35],
    [-94, 35, -12, 1.2],
  ];

  for (const [cx, cy, cz, s] of clusters) {
    const n = 6 + Math.floor(rand() * 2);
    for (let i = 0; i < n; i++) {
      const ox = rr(rand, -1, 1) * 5.2 * s;
      const oy = rr(rand, -0.15, 0.65) * 1.9 * s;
      const oz = rr(rand, -1, 1) * 2.5 * s;
      const r = rr(rand, 2.7, 4.1) * s;
      batch.add(new THREE.IcosahedronGeometry(1, 1), 0xffffff, cx + ox, cy + oy, cz + oz, {
        sx: r * rr(rand, 0.92, 1.25),
        sy: r * rr(rand, 0.52, 0.76),
        sz: r * rr(rand, 0.82, 1.05),
        ry: rand() * TAU,
        paint: cloudPaint,
      });
    }
    /* a flat puff underneath to give the cumulus a soft base */
    batch.add(new THREE.IcosahedronGeometry(1, 1), 0xffffff, cx, cy - 2.2 * s, cz, {
      sx: 6.4 * s,
      sy: 1.5 * s,
      sz: 3.2 * s,
      paint: cloudPaint,
    });
  }

  /* unlit vertex-coloured puffs: stay bright and storybook-soft from every angle */
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const mesh = batch.build(mat, { cast: false, receive: false, name: 'clouds' });
  mesh.renderOrder = -1;
  scene.add(mesh);
  return mesh;
}

/* ---------------- far-away isles on the horizon ---------------- */

function createDistantIsles(scene) {
  const batch = new Batch();
  const low = new THREE.Color(0x4c7d86);
  const high = new THREE.Color(0x8fb9b8);
  const paint = (lx, ly) => low.clone().lerp(high, clamp(ly * 0.5 + 0.5, 0, 1));

  const blobs = [
    /* north-right (seen from the title view) */
    [46, 4, -150, 26, 16, 22],
    [33, 9, -153, 9, 24, 9],
    [61, 6, -148, 13, 20, 14],
    [74, 1, -146, 13, 11, 12],
    /* north-left */
    [-54, 3, -142, 30, 14, 20],
    [-64, 8, -146, 10, 25, 10],
    [-43, 5, -140, 12, 19, 12],
    /* far north centre */
    [-6, 1, -182, 42, 13, 25],
    [-21, 6, -184, 10, 22, 10],
    [8, 4, -180, 9, 17, 9],
    /* flanks */
    [116, 2, -48, 25, 15, 21],
    [108, 5, -51, 8, 19, 8],
    [-118, 2, -10, 28, 14, 22],
    [-126, 5, -11, 9, 19, 9],
    [70, 0, 112, 30, 13, 22],
    [58, 4, 108, 9, 18, 9],
    [-82, 0, 88, 26, 13, 20],
  ];

  for (const [x, y, z, sx, sy, sz] of blobs) {
    batch.ico(1, 1, 0xffffff, x, y, z, { sx, sy, sz, paint });
  }
  const mat = makeSolidMaterial();
  const mesh = batch.build(mat, { cast: false, receive: false, name: 'distant-isles' });
  scene.add(mesh);
  return mesh;
}

/* ---------------- hot-air balloon ---------------- */

function createBalloon(scene) {
  const group = new THREE.Group();
  group.position.set(-34, 31, -78);
  group.scale.setScalar(1.2);

  const batch = new Batch();
  const palette = [0xf7ead0, 0xe36f58, 0xf4c968, 0x4c9997].map((c) => new THREE.Color(c));
  const shadeCol = new THREE.Color(0x5a4234);

  batch.add(new THREE.SphereGeometry(3.2, 28, 18), 0xffffff, 0, 0, 0, {
    sy: 1.18,
    paint: (lx, ly, lz) => {
      const ang = Math.atan2(lx, lz) / TAU + 0.5;
      const idx = Math.floor(ang * 12) % palette.length;
      const c = palette[idx].clone();
      const light = clamp((ly / 3.2 + 1) * 0.5, 0, 1);
      c.lerp(shadeCol, (1 - light) * 0.16);
      return c;
    },
  });
  /* collar + basket */
  batch.cyl(1.0, 1.15, 0.5, 12, 0xd9c7a4, 0, -3.85, 0, { open: true });
  batch.box(1.25, 0.8, 1.25, 0x8a5e3d, 0, -6.1, 0);
  batch.box(1.38, 0.14, 1.38, 0xb07d50, 0, -5.72, 0);
  const corners = [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]];
  for (const [x, z] of corners) {
    addBeam(batch, [x, -3.85, z], [x * 0.85, -5.72, z * 0.85], 0.05, 0x5a4234, { round: true, segments: 4 });
    batch.ico(0.24, 0, 0xc98d57, x * 0.8, -5.1, z * 0.8);
  }

  const mesh = batch.build(new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }), {
    cast: false,
    receive: false,
    name: 'balloon',
  });
  group.add(mesh);
  scene.add(group);
  return group;
}

/* ---------------- lighting ---------------- */

function createLights(scene) {
  const hemi = new THREE.HemisphereLight(0xd7efff, 0x6d8a52, 1.28);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff0d4, 2.85);
  sun.position.set(-30, 46, 30);
  sun.target.position.set(0, 0.5, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -38;
  sun.shadow.camera.right = 38;
  sun.shadow.camera.top = 46;
  sun.shadow.camera.bottom = -46;
  sun.shadow.camera.near = 6;
  sun.shadow.camera.far = 140;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.045;
  scene.add(sun, sun.target);

  const fill = new THREE.DirectionalLight(0xa9d8ff, 0.5);
  fill.position.set(28, 18, -30);
  scene.add(fill);

  return { hemi, sun, fill };
}

/* ---------------- public builder ---------------- */

export function buildSky(scene, uniforms) {
  createSkyDome(scene);
  createOcean(scene, uniforms);
  const clouds = createClouds(scene);
  createDistantIsles(scene);
  const balloon = createBalloon(scene);
  const lights = createLights(scene);

  return {
    lights,
    update(dt, t) {
      clouds.position.x = Math.sin(t * 0.018) * 12 + Math.sin(t * 0.006) * 8;
      balloon.position.x = -34 + Math.sin(t * 0.045) * 10;
      balloon.position.y = 31 + Math.sin(t * 0.32) * 0.9;
      balloon.position.z = -78 + Math.cos(t * 0.03) * 5;
      balloon.rotation.y = Math.sin(t * 0.03) * 0.35;
    },
  };
}
