/* ============================================================
   Mosslight Isle — core helpers (math, noise, geometry utils)
   ============================================================ */

export const TAU = Math.PI * 2;

export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const invLerp = (a, b, v) => (b === a ? 0 : (v - a) / (b - a));

/** standard smoothstep — edge0 must be smaller than edge1 */
export const smoothstep = (edge0, edge1, x) => {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
};

/** frame-rate independent exponential smoothing */
export const damp = (current, target, lambda, dt) =>
  current + (target - current) * (1 - Math.exp(-lambda * dt));

/** shortest-arc angular smoothing */
export const dampAngle = (current, target, lambda, dt) => {
  const delta = ((((target - current + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
  return current + delta * (1 - Math.exp(-lambda * dt));
};

/* ---------------- deterministic random ---------------- */

export function mulberry32(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const rr = (rand, a, b) => a + rand() * (b - a);
export const pick = (rand, arr) => arr[Math.floor(rand() * arr.length) % arr.length];

/* ---------------- smooth value noise ---------------- */

function hash2(ix, iz) {
  let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

export function valueNoise(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2(ix, iz);
  const b = hash2(ix + 1, iz);
  const c = hash2(ix, iz + 1);
  const d = hash2(ix + 1, iz + 1);
  return lerp(lerp(a, b, ux), lerp(c, d, ux), uz);
}

/** 0..1 fractal noise */
export function fbm(x, z, octaves = 4) {
  let amp = 0.5;
  let freq = 1;
  let sum = 0;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += valueNoise(x * freq, z * freq) * amp;
    norm += amp;
    amp *= 0.5;
    freq *= 2.03;
  }
  return sum / norm;
}

/* ---------------- 2D distance helpers ---------------- */

export function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz || 1e-9;
  const t = clamp(((px - ax) * dx + (pz - az) * dz) / len2, 0, 1);
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

/**
 * Distance from a point to a polyline. Points may be [x, z] arrays or {x, y}/{x, z}.
 */
export function distToPolyline(px, pz, pts) {
  let best = Infinity;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const ax = Array.isArray(a) ? a[0] : a.x;
    const az = Array.isArray(a) ? a[1] : a.z !== undefined ? a.z : a.y;
    const bx = Array.isArray(b) ? b[0] : b.x;
    const bz = Array.isArray(b) ? b[1] : b.z !== undefined ? b.z : b.y;
    const d = distToSegment(px, pz, ax, az, bx, bz);
    if (d < best) best = d;
  }
  return best;
}

/** circle vs circle helper */
export const circleHit = (ax, az, ar, bx, bz, br) => {
  const dx = ax - bx;
  const dz = az - bz;
  const r = ar + br;
  return dx * dx + dz * dz < r * r;
};
