/* ============================================================
   Mosslight Isle — geometry batching, materials, canvas helpers
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';

const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const _m = new THREE.Matrix4();
const _tmp = new THREE.Color();
const _up = new THREE.Vector3(0, 1, 0);

/**
 * Batch accumulates many coloured primitives into one vertex-coloured mesh.
 * Perfect for low-poly scenery: one draw call, one shadow cast.
 */
export class Batch {
  constructor() {
    this.pos = [];
    this.nrm = [];
    this.col = [];
    this.sway = [];
  }

  get vertexCount() {
    return this.pos.length / 3;
  }

  add(geo, color, x = 0, y = 0, z = 0, opts = {}) {
    _e.set(opts.rx || 0, opts.ry || 0, opts.rz || 0);
    _q.setFromEuler(_e);
    const sc = opts.scale;
    _s.set(opts.sx ?? sc ?? 1, opts.sy ?? sc ?? 1, opts.sz ?? sc ?? 1);
    _m.compose(_v.set(x, y, z), _q, _s);
    return this.addMatrix(geo, color, _m, opts);
  }

  addMatrix(geo, color, matrix, opts = {}) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    const p = g.attributes.position;
    const n = g.attributes.normal;
    const count = p.count;
    const base = new THREE.Color(color);
    const paint = opts.paint;
    const sway = opts.sway ?? 0;

    for (let i = 0; i < count; i++) {
      if (paint) {
        const c = paint(
          p.getX(i),
          p.getY(i),
          p.getZ(i),
          n ? n.getX(i) : 0,
          n ? n.getY(i) : 1,
          n ? n.getZ(i) : 0
        );
        if (Array.isArray(c)) _tmp.setRGB(c[0], c[1], c[2]);
        else _tmp.copy(c);
        this.col.push(_tmp.r, _tmp.g, _tmp.b);
      } else {
        this.col.push(base.r, base.g, base.b);
      }
    }

    g.applyMatrix4(matrix);

    for (let i = 0; i < count; i++) {
      this.pos.push(p.getX(i), p.getY(i), p.getZ(i));
      if (n) this.nrm.push(n.getX(i), n.getY(i), n.getZ(i));
      else this.nrm.push(0, 1, 0);
      this.sway.push(sway);
    }
    return this;
  }

  box(w, h, d, color, x, y, z, opts = {}) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, x, y, z, opts);
  }

  cyl(rTop, rBot, h, seg, color, x, y, z, opts = {}) {
    return this.add(new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, !!opts.open), color, x, y, z, opts);
  }

  cone(r, h, seg, color, x, y, z, opts = {}) {
    return this.add(new THREE.ConeGeometry(r, h, seg, 1, !!opts.open), color, x, y, z, opts);
  }

  sphere(r, ws, hs, color, x, y, z, opts = {}) {
    return this.add(new THREE.SphereGeometry(r, ws, hs), color, x, y, z, opts);
  }

  ico(r, detail, color, x, y, z, opts = {}) {
    return this.add(new THREE.IcosahedronGeometry(r, detail), color, x, y, z, opts);
  }

  torus(R, tube, rSeg, tSeg, color, x, y, z, opts = {}) {
    return this.add(new THREE.TorusGeometry(R, tube, rSeg, tSeg), color, x, y, z, opts);
  }

  circle(r, seg, color, x, y, z, opts = {}) {
    return this.add(new THREE.CircleGeometry(r, seg), color, x, y, z, opts);
  }

  build(material, { cast = true, receive = true, name = '' } = {}) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setAttribute('aSway', new THREE.Float32BufferAttribute(this.sway, 1));
    geo.computeBoundingBox();
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = cast;
    mesh.receiveShadow = receive;
    if (name) mesh.name = name;
    return mesh;
  }
}

/* ---------------- materials ---------------- */

export function makeSolidMaterial() {
  return new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.0,
    flatShading: true,
  });
}

/** same as solid, with a gentle vertex-shader breeze driven by aSway */
export function makeFoliageMaterial(uniforms) {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.95,
    metalness: 0.0,
    flatShading: true,
  });
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = uniforms.uTime;
    shader.vertexShader = 'uniform float uTime;\nattribute float aSway;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
        float mossWindPh = position.x * 0.32 + position.z * 0.27 + position.y * 0.15;
        float mossWind = aSway;
        transformed.x += (sin(uTime * 1.35 + mossWindPh) * 0.10 + sin(uTime * 2.7 + mossWindPh * 1.7) * 0.032) * mossWind;
        transformed.z += cos(uTime * 1.1 + mossWindPh * 1.25) * 0.075 * mossWind;
        transformed.y += sin(uTime * 1.8 + mossWindPh * 0.6) * 0.028 * mossWind;`
    );
  };
  mat.customProgramCacheKey = () => 'moss-foliage-wind-v1';
  return mat;
}

/** smooth vertex-colour material for the villager and floating icons */
export function makeSmoothMaterial(opts = {}) {
  return new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: opts.roughness ?? 0.82,
    metalness: 0,
    flatShading: false,
  });
}

/* ---------------- beam helper ---------------- */

/**
 * Adds a box or round beam between two points. Used for railings, timber
 * frames, windmill sails, swings and ropes.
 */
export function addBeam(batch, a, b, thickness, color, opts = {}) {
  const A = new THREE.Vector3(a[0], a[1], a[2]);
  const B = new THREE.Vector3(b[0], b[1], b[2]);
  const dir = B.clone().sub(A);
  const len = dir.length();
  if (len < 1e-5) return batch;
  const mid = A.clone().add(B).multiplyScalar(0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(_up, dir.normalize());
  const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
  const geo = opts.round
    ? new THREE.CylinderGeometry(thickness * 0.5, thickness * 0.5, len, opts.segments ?? 6)
    : new THREE.BoxGeometry(thickness, len, opts.depth ?? thickness);
  return batch.addMatrix(geo, color, m, opts);
}

/* ---------------- canvas helpers ---------------- */

export function makeCanvasTexture(w, h, draw, { repeat = false } = {}) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export function roundRectPath(g, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + rad, y);
  g.arcTo(x + w, y, x + w, y + h, rad);
  g.arcTo(x + w, y + h, x, y + h, rad);
  g.arcTo(x, y + h, x, y, rad);
  g.arcTo(x, y, x + w, y, rad);
  g.closePath();
}

/** shrink a single line of text until it fits maxWidth */
export function fitText(g, text, maxWidth, startPx, family = "'Fredoka', 'Trebuchet MS', sans-serif", weight = '700') {
  let size = startPx;
  for (;;) {
    g.font = `${weight} ${size}px ${family}`;
    if (g.measureText(text).width <= maxWidth || size <= 10) break;
    size -= 2;
  }
  return size;
}

/** radial gradient texture for glow sprites and particles */
export function makeGlowTexture(stops, size = 128) {
  return makeCanvasTexture(size, size, (g) => {
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    for (const [offset, color] of stops) grad.addColorStop(offset, color);
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  });
}

/**
 * A painted, two-sided sign board. Returns a Group with a front mesh and a
 * mirrored copy on the back, so text reads correctly from either side.
 */
export function makeBoardMesh(texture, width, height) {
  const geo = new THREE.PlaneGeometry(width, height);
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    alphaTest: 0.04,
    side: THREE.FrontSide,
    toneMapped: false,
  });
  const group = new THREE.Group();
  const front = new THREE.Mesh(geo, mat);
  front.renderOrder = 2;
  const back = new THREE.Mesh(geo, mat);
  back.position.z = -0.006;
  back.rotation.y = Math.PI;
  back.renderOrder = 2;
  group.add(front, back);
  return group;
}
