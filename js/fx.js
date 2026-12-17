/* ============================================================
   Mosslight Isle — ambient effects: drifting petals, glowing
   motes, chimney smoke, river ripples and floating leaves.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import { makeCanvasTexture, makeGlowTexture } from './build.js';
import { TAU, rr, clamp, lerp, smoothstep } from './core.js';
import { HOUSE, SPAWN, RIVER_Y, riverZ, riverHalf, terrainHeight } from './world.js';

/** keep in sync with the chimney in house.js */
export const CHIMNEY_TOP = { x: HOUSE.x + 2.35, y: HOUSE.y + 8.35, z: HOUSE.z - 0.85 };

/* ---------------- petal texture ---------------- */

function makePetalTexture() {
  return makeCanvasTexture(64, 64, (g) => {
    g.clearRect(0, 0, 64, 64);
    g.save();
    g.translate(32, 32);
    g.rotate(0.28);
    const grad = g.createLinearGradient(0, -28, 0, 28);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.55, '#f3e6e8');
    grad.addColorStop(1, '#d5c0c4');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, -28);
    g.bezierCurveTo(24, -18, 22, 14, 0, 28);
    g.bezierCurveTo(-22, 14, -24, -18, 0, -28);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(140,110,112,0.35)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -21);
    g.quadraticCurveTo(3, 0, 0, 21);
    g.stroke();
    g.restore();
  });
}

/* ---------------- drifting blossom petals ---------------- */

function createPetals(scene, petalTex) {
  const COUNT = 150;
  const geo = new THREE.PlaneGeometry(0.22, 0.3);
  const mat = new THREE.MeshBasicMaterial({
    map: petalTex,
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = 4;
  mesh.name = 'petals';

  const palette = [0xf8b7cb, 0xfbd3df, 0xfff0dc, 0xf3c26e, 0xcbd57f, 0xf29e86, 0xffffff];
  const petals = [];
  const color = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    petals.push({
      x: SPAWN.x + rr(Math.random, -24, 24),
      y: rr(Math.random, 1.5, 14),
      z: SPAWN.z + rr(Math.random, -8, 26),
      vy: rr(Math.random, 0.35, 0.75),
      phase: Math.random() * TAU,
      size: rr(Math.random, 0.55, 1.15),
      rx: Math.random() * TAU,
      ry: Math.random() * TAU,
      rz: Math.random() * TAU,
      sx: rr(Math.random, 1.2, 2.8),
      sy: rr(Math.random, 0.8, 2.2),
      sz: rr(Math.random, 0.9, 2.6),
      drift: rr(Math.random, 0.25, 0.85),
    });
    color.set(palette[i % palette.length]);
    mesh.setColorAt(i, color);
  }
  mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);

  const dummy = new THREE.Object3D();
  return {
    mesh,
    update(dt, t, focus) {
      for (let i = 0; i < COUNT; i++) {
        const p = petals[i];
        p.y -= p.vy * dt;
        p.x += (0.45 + p.drift + Math.sin(t * 0.8 + p.phase) * 0.55) * dt;
        p.z += Math.cos(t * 0.55 + p.phase) * 0.4 * dt;

        const tooFar = Math.abs(p.x - focus.x) > 27 || Math.abs(p.z - focus.z) > 27;
        if (p.y < terrainHeight(p.x, p.z) + 0.2 || tooFar) {
          p.x = focus.x + rr(Math.random, -24, 24);
          p.z = focus.z + rr(Math.random, -22, 24);
          p.y = rr(Math.random, 8, 15);
          p.vy = rr(Math.random, 0.35, 0.75);
          p.phase = Math.random() * TAU;
        }

        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(p.rx + t * p.sx, p.ry + t * p.sy, p.rz + t * p.sz);
        dummy.scale.setScalar(p.size);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ---------------- floating motes / fireflies ---------------- */

function createMotes(scene) {
  const COUNT = 105;
  const pos = new Float32Array(COUNT * 3);
  const col = new Float32Array(COUNT * 3);
  const base = [];
  const c = new THREE.Color();

  let i = 0;
  let guard = 0;
  while (i < COUNT && guard < 4000) {
    guard++;
    const x = rr(Math.random, -28, 29);
    const z = rr(Math.random, -30, 43);
    const h = terrainHeight(x, z);
    if (h < 0.7) continue;
    const y = Math.max(h, RIVER_Y) + rr(Math.random, 0.45, 3.2);
    base.push({
      x,
      y,
      z,
      ph: Math.random() * TAU,
      ax: rr(Math.random, 0.5, 1.6),
      ay: rr(Math.random, 0.25, 0.65),
      az: rr(Math.random, 0.5, 1.6),
      sp: rr(Math.random, 0.22, 0.5),
    });
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    const warm = Math.random();
    c.set(warm < 0.7 ? 0xffdf9a : warm < 0.9 ? 0xfff3c9 : 0xcdf0b0);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
    i++;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));

  const tex = makeGlowTexture(
    [
      [0, 'rgba(255,255,255,1)'],
      [0.25, 'rgba(255,244,208,0.85)'],
      [0.6, 'rgba(255,220,150,0.22)'],
      [1, 'rgba(255,220,150,0)'],
    ],
    96
  );
  const mat = new THREE.PointsMaterial({
    map: tex,
    size: 0.5,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexColors: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 5;
  points.name = 'motes';
  scene.add(points);

  const attr = geo.attributes.position;
  return {
    points,
    update(dt, t) {
      for (let k = 0; k < base.length; k++) {
        const b = base[k];
        const w = t * b.sp + b.ph;
        pos[k * 3] = b.x + Math.sin(w) * b.ax + Math.sin(w * 2.3 + 1.3) * 0.25;
        pos[k * 3 + 1] = b.y + Math.sin(w * 1.7 + 0.4) * b.ay + Math.sin(t * 1.1 + b.ph) * 0.12;
        pos[k * 3 + 2] = b.z + Math.cos(w * 0.9 + 0.6) * b.az;
      }
      attr.needsUpdate = true;
    },
  };
}

/* ---------------- chimney smoke ---------------- */

function makeSmokeTexture() {
  return makeGlowTexture(
    [
      [0, 'rgba(255,255,255,0.95)'],
      [0.35, 'rgba(250,246,238,0.65)'],
      [0.7, 'rgba(238,236,230,0.22)'],
      [1, 'rgba(238,236,230,0)'],
    ],
    128
  );
}

function createSmoke(scene) {
  const tex = makeSmokeTexture();
  const puffs = [];
  const COUNT = 10;

  for (let i = 0; i < COUNT; i++) {
    const mat = new THREE.SpriteMaterial({
      map: tex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      color: 0xfbf7ec,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.renderOrder = 6;
    scene.add(sprite);
    const life = rr(Math.random, 5.8, 7.6);
    puffs.push({
      sprite,
      mat,
      age: (i / COUNT) * life,
      life,
      seed: Math.random() * 10,
      sway: rr(Math.random, 0.25, 0.6),
    });
  }

  return {
    update(dt, t) {
      for (const p of puffs) {
        p.age += dt;
        if (p.age > p.life) {
          p.age = 0;
          p.life = rr(Math.random, 5.8, 7.6);
          p.seed = Math.random() * 10;
        }
        const k = p.age / p.life;
        const x = CHIMNEY_TOP.x + p.age * 0.42 + Math.sin(p.age * 1.25 + p.seed) * 0.32;
        const y = CHIMNEY_TOP.y + p.age * 0.66 + Math.sin(p.age * 0.9 + p.seed) * 0.1;
        const z = CHIMNEY_TOP.z - p.age * 0.12 + Math.cos(p.age * 1.1 + p.seed) * 0.28;
        p.sprite.position.set(x, y, z);
        const scale = 0.75 + p.age * 0.62;
        p.sprite.scale.set(scale * 1.15, scale, 1);
        const fade = smoothstep(0.0, 0.12, k) * (1 - smoothstep(0.55, 1.0, k));
        p.mat.opacity = fade * 0.62;
        p.mat.rotation = Math.sin(t * 0.2 + p.seed) * 0.4 + p.age * 0.12;
      }
    },
  };
}

/* ---------------- ripple rings on the river ---------------- */

function createRipples(scene) {
  const geo = new THREE.RingGeometry(0.42, 0.56, 30);
  geo.rotateX(-Math.PI / 2);
  const ripples = [];

  const pickX = () => {
    let x = 0;
    for (let tries = 0; tries < 20; tries++) {
      x = Math.random() < 0.45 ? rr(Math.random, -27, -6.5) : rr(Math.random, 4.5, 31);
      if (Math.abs(x - 9.2) > 2.6) break;
    }
    return x;
  };

  for (let i = 0; i < 10; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfffbf0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 3;
    scene.add(mesh);
    const r = {
      mesh,
      mat,
      x: pickX(),
      off: rr(Math.random, -0.68, 0.68),
      age: Math.random() * 4,
      life: rr(Math.random, 3.0, 5.2),
    };
    ripples.push(r);
  }

  function place(r, first) {
    if (!first) {
      r.x = pickX();
      r.off = rr(Math.random, -0.68, 0.68);
      r.life = rr(Math.random, 3.0, 5.2);
      r.age = 0;
    }
    r.mesh.position.set(r.x, RIVER_Y + 0.055, riverZ(r.x) + r.off * (riverHalf(r.x) - 0.45));
  }

  ripples.forEach((r) => place(r, true));

  return {
    update(dt, t) {
      for (const r of ripples) {
        r.age += dt;
        if (r.age > r.life) place(r, false);
        const k = clamp(r.age / r.life, 0, 1);
        const s = 0.45 + k * 2.3;
        r.mesh.scale.setScalar(s);
        r.mat.opacity = Math.sin(Math.PI * k) * 0.5;
        r.mesh.position.y = RIVER_Y + 0.055 + Math.sin(t * 2.0 + r.x) * 0.012;
        r.mat.rotation.y = 0; /* keep flat ring; scaling animates it */
      }
    },
  };
}

/* ---------------- petals & little leaves drifting downstream ---------------- */

function createDriftingLeaves(scene, petalTex) {
  const COUNT = 20;
  const geo = new THREE.PlaneGeometry(0.24, 0.32);
  const mat = new THREE.MeshBasicMaterial({
    map: petalTex,
    transparent: true,
    alphaTest: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mesh = new THREE.InstancedMesh(geo, mat, COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.name = 'river-leaves';

  const palette = [0xdfe08a, 0xf2c86b, 0xa9c97a, 0x8fb26b, 0xf6b7c8, 0xf7dbe2, 0xe98a5f];
  const leaves = [];
  const color = new THREE.Color();
  for (let i = 0; i < COUNT; i++) {
    leaves.push({
      x: rr(Math.random, -34, 34),
      off: rr(Math.random, -0.68, 0.68),
      speed: rr(Math.random, 0.22, 0.55),
      spin: rr(Math.random, -0.7, 0.7),
      phase: Math.random() * TAU,
      size: rr(Math.random, 0.45, 0.85),
    });
    color.set(palette[i % palette.length]);
    mesh.setColorAt(i, color);
  }
  mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);

  const dummy = new THREE.Object3D();
  const flat = new THREE.Euler(-Math.PI / 2, 0, 0);
  return {
    update(dt, t) {
      for (let i = 0; i < COUNT; i++) {
        const l = leaves[i];
        l.x += l.speed * dt;
        if (l.x > 34.5) {
          l.x = -34.5;
          l.off = rr(Math.random, -0.68, 0.68);
          l.speed = rr(Math.random, 0.22, 0.55);
          l.size = rr(Math.random, 0.45, 0.85);
          l.phase = Math.random() * TAU;
        }
        const z = riverZ(l.x) + l.off * (riverHalf(l.x) - 0.45);
        const y = RIVER_Y + 0.06 + Math.sin(t * 1.9 + l.phase) * 0.02;
        dummy.position.set(l.x, y, z);
        dummy.quaternion.setFromEuler(flat);
        dummy.rotateY(l.phase + t * l.spin);
        dummy.scale.setScalar(l.size);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/* ---------------- public builder ---------------- */

export function buildFx(scene) {
  const petalTex = makePetalTexture();
  const petals = createPetals(scene, petalTex);
  const leaves = createDriftingLeaves(scene, petalTex);
  const motes = createMotes(scene);
  const smoke = createSmoke(scene);
  const ripples = createRipples(scene);
  const focus = { x: SPAWN.x, z: SPAWN.z };

  return {
    update(dt, t, playerPos) {
      if (playerPos) {
        focus.x = playerPos.x;
        focus.z = playerPos.z;
      }
      petals.update(dt, t, focus);
      leaves.update(dt, t);
      motes.update(dt, t);
      smoke.update(dt, t);
      ripples.update(dt, t);
    },
  };
}
