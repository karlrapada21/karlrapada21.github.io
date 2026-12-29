/* ============================================================
   Mosslight Isle — pure-maths world definition:
   coast shape, terrain height, river, bridge, plaza, paths.
   +Z is "ahead" (south), camera default looks toward +Z.
   ============================================================ */

import { clamp, lerp, smoothstep, distToPolyline } from './core.js';
import { EXHIBITS } from './data.js';

export const WORLD = { minX: -42, maxX: 42, minZ: -47, maxZ: 55 };

export const ISLAND = { cx: 0, cz: 4.5, rx: 35, rz: 45 };
export const SEA_Y = 0.0;
export const RIVER_Y = 0.34;
export const BASE_Y = 1.1;

export const HOUSE = {
  x: -1.6,
  z: -29.2,
  w: 8.0,
  d: 5.8,
  frontZ: -26.3,
  y: 2.05,
  porchZ: -24.75,
  doorPoint: { x: -1.6, z: -25.0 },
};

export const PLAZA = { x: 0.6, z: 25.5, r: 9.3, flatR: 10.4, y: 1.14, ring: 6.55 };

export const BRIDGE = {
  x: 0,
  z0: -5.25,
  z1: 5.25,
  deckHalf: 1.78,
  walkHalf: 1.1,
  yEnd: 1.2,
  rise: 0.95,
};

/* timber viewing pier at the south overlook, with the bench on its seaward end */
export const PIER = {
  x: 1.4,
  z0: 40.0,
  z1: 50.0,
  half: 2.0,
  walkHalf: 1.44,
  y: 1.08,
};

export const SPAWN = { x: -0.7, z: -11.8, yaw: 0 };

export const WINDMILL = { x: 20.5, z: -27.5, y: 4.4 };
export const BIG_TREE = { x: 12.0, z: 11.4 };
export const GARDEN = { x: 7.2, z: -18.4, w: 5.6, d: 3.8 };
export const PICNIC = { x: 15.4, z: 15.6 };
export const WATERWHEEL = { x: 9.2, z: -0.86, y: 1.18, r: 1.32 };

/* ---------------- island silhouette ---------------- */

export function islandWobble(ang) {
  return (
    1 +
    0.05 * Math.sin(ang * 3 + 0.8) +
    0.032 * Math.sin(ang * 5 - 1.7) +
    0.02 * Math.sin(ang * 7 + 2.1)
  );
}

/** > 0 inside the island, 0 at the coastline, < 0 out at sea */
export function islandEdge(x, z) {
  const dx = (x - ISLAND.cx) / ISLAND.rx;
  const dz = (z - ISLAND.cz) / ISLAND.rz;
  const q = Math.hypot(dx, dz);
  const ang = Math.atan2(dz, dx);
  return 1 - q / islandWobble(ang);
}

/* ---------------- river ---------------- */

const RIVER_OFFSET = 0.55 * Math.sin(0.9);

/** centre-line of the river at a given x */
export function riverZ(x) {
  return 0.95 * Math.sin(x * 0.115) + 0.55 * Math.sin(x * 0.27 + 0.9) - RIVER_OFFSET;
}

/** half-width of the water at a given x */
export function riverHalf(x) {
  return 2.85 + 0.5 * Math.sin(x * 0.21 + 1.1) + 0.22 * Math.sin(x * 0.47 + 0.3);
}

export function inRiverChannel(x, z, pad = 0.12) {
  return Math.abs(z - riverZ(x)) < riverHalf(x) + pad;
}

/* ---------------- height field ---------------- */

const gauss = (dx, dz, sx, sz = sx) => {
  const ex = dx / sx;
  const ez = dz / sz;
  return Math.exp(-(ex * ex + ez * ez));
};

function rectFalloff(x, z, cx, cz, halfW, halfD, inner, outer) {
  const dx = Math.abs(x - cx) / halfW;
  const dz = Math.abs(z - cz) / halfD;
  return 1 - smoothstep(inner, outer, Math.max(dx, dz));
}

export function bridgeHeight(z) {
  const t = clamp((z - BRIDGE.z0) / (BRIDGE.z1 - BRIDGE.z0), 0, 1);
  return BRIDGE.yEnd + BRIDGE.rise * Math.sin(Math.PI * t);
}

/** terrain elevation (water is at y = 0) */
export function terrainHeight(x, z) {
  const f = islandEdge(x, z);
  const coast = smoothstep(0.015, 0.17, f);

  /* rolling meadow */
  let h =
    BASE_Y +
    0.1 * Math.sin(x * 0.33 + 0.6) * Math.cos(z * 0.27 - 0.4) +
    0.055 * Math.sin(x * 0.71 + 1.2) * Math.sin(z * 0.62 + 0.3) +
    0.035 * Math.sin(x * 0.16 - z * 0.2 + 0.5);

  /* scenic hills at the rim */
  h += 3.1 * gauss(x - WINDMILL.x, z - WINDMILL.z, 6.6);
  h += 1.7 * gauss(x + 19, z + 27, 7.5);
  h += 2.3 * gauss(x + 16, z - 37, 9.0);
  h += 1.7 * gauss(x - 20, z - 37, 8.0);
  h += 1.2 * gauss(x + 24, z - 12, 7.0);
  h += 1.0 * gauss(x - 25, z - 9, 6.5);

  /* flatten the cottage terrace */
  const houseBlend = rectFalloff(x, z, HOUSE.x, HOUSE.z, HOUSE.w / 2 + 3.4, HOUSE.d / 2 + 3.6, 0.70, 1.12);
  h = lerp(h, HOUSE.y, houseBlend);

  /* flatten the plaza */
  const pd = Math.hypot(x - PLAZA.x, z - PLAZA.z);
  h = lerp(h, PLAZA.y, 1 - smoothstep(PLAZA.flatR - 1.2, PLAZA.flatR + 2.6, pd));

  /* flatten the windmill knoll (keeps the tower level) */
  const wd = Math.hypot(x - WINDMILL.x, z - WINDMILL.z);
  h = lerp(h, WINDMILL.y, 1 - smoothstep(2.3, 4.6, wd));

  /* level vegetable patch */
  const gd = rectFalloff(x, z, GARDEN.x, GARDEN.z, GARDEN.w / 2 + 1.6, GARDEN.d / 2 + 1.6, 0.60, 1.15);
  h = lerp(h, 1.34, gd);

  /* blend into the sea */
  let out = lerp(-4.2, h, coast);

  /* carve the river channel */
  const d = Math.abs(z - riverZ(x));
  const rw = riverHalf(x);
  const landT = smoothstep(rw - 0.7, rw + 2.5, d);
  out = lerp(-1.15, out, landT);

  /* level bridge landings so the deck meets the banks cleanly */
  const padN = 1 - smoothstep(1.9, 3.9, Math.hypot(x - BRIDGE.x, z - (BRIDGE.z0 - 0.35)));
  const padS = 1 - smoothstep(1.9, 3.9, Math.hypot(x - BRIDGE.x, z - (BRIDGE.z1 + 0.35)));
  out = lerp(out, BRIDGE.yEnd, Math.max(padN, padS));

  /* re-assert the windmill knoll after the coastal blend — the knoll sits near
     the shore, so without this the tower would sink below the tide line */
  out = lerp(out, WINDMILL.y, 1 - smoothstep(2.3, 4.6, wd));

  return out;
}

/** foot height for the player — bridge and pier decks win over terrain when on them */
export function groundHeight(x, z) {
  let h = terrainHeight(x, z);
  if (
    Math.abs(x - BRIDGE.x) <= BRIDGE.deckHalf + 0.06 &&
    z >= BRIDGE.z0 - 0.3 &&
    z <= BRIDGE.z1 + 0.3
  ) {
    h = Math.max(h, bridgeHeight(z));
  }
  if (isOnPier(x, z)) h = Math.max(h, PIER.y);
  return h;
}

export function isOnBridgeDeck(x, z) {
  return (
    Math.abs(x - BRIDGE.x) <= BRIDGE.deckHalf &&
    z >= BRIDGE.z0 - 0.2 &&
    z <= BRIDGE.z1 + 0.2
  );
}

/** walkable footprint of the overlook pier (stays inside its railings and end) */
export function isOnPier(x, z) {
  return Math.abs(x - PIER.x) <= PIER.walkHalf && z >= PIER.z0 - 0.28 && z <= PIER.z1 - 0.38;
}

/* ---------------- paths ---------------- */

export const PATHS = [
  /* cottage door → north bridge landing */
  {
    id: 'house-bridge',
    width: 1.95,
    pts: [
      [HOUSE.x, HOUSE.frontZ + 1.75],
      [HOUSE.x + 0.25, -23.2],
      [-0.55, -20.4],
      [-0.3, -17.0],
      [-0.12, -13.4],
      [0, -9.8],
      [0, -6.4],
      [0, BRIDGE.z0 - 0.2],
    ],
  },
  /* south bridge landing → plaza */
  {
    id: 'bridge-plaza',
    width: 1.95,
    pts: [
      [0, BRIDGE.z1 + 0.2],
      [0.12, 8.6],
      [0.32, 12.0],
      [0.5, 14.8],
      [PLAZA.x, PLAZA.z - PLAZA.flatR + 0.55],
    ],
  },
  /* cottage → windmill trail */
  {
    id: 'windmill',
    width: 1.45,
    pts: [
      [HOUSE.x + 0.9, HOUSE.frontZ + 1.25],
      [2.2, -23.6],
      [5.6, -24.3],
      [9.6, -24.6],
      [13.6, -24.8],
      [17.0, -25.7],
      [WINDMILL.x - 0.9, WINDMILL.z + 2.7],
    ],
  },
  /* main path → big tree / picnic meadow */
  {
    id: 'big-tree',
    width: 1.35,
    pts: [
      [0.32, 12.2],
      [3.4, 12.7],
      [6.8, 13.1],
      [9.8, 13.0],
      [BIG_TREE.x - 0.9, BIG_TREE.z + 0.9],
    ],
  },
  /* plaza → south overlook */
  {
    id: 'overlook',
    width: 1.3,
    pts: [
      [PLAZA.x, PLAZA.z + PLAZA.flatR - 0.6],
      [PLAZA.x + 0.4, 38.6],
      [PIER.x, PIER.z0 + 0.05],
    ],
  },
];

export function distToPaths(x, z) {
  let best = Infinity;
  for (const p of PATHS) {
    const d = distToPolyline(x, z, p.pts) - p.width * 0.5;
    if (d < best) best = d;
  }
  return best;
}

/* ---------------- podiums on the plaza ---------------- */

const PODIUM_ANGLES = [-60, 0, 60, 120, 180, -120];

export const PODIUM_SPOTS = EXHIBITS.map((ex, index) => {
  const a = (PODIUM_ANGLES[index] * Math.PI) / 180;
  const x = PLAZA.x + Math.cos(a) * PLAZA.ring;
  const z = PLAZA.z + Math.sin(a) * PLAZA.ring;
  return {
    ...ex,
    index,
    x,
    z,
    angle: a,
    facing: Math.atan2(PLAZA.x - x, PLAZA.z - z),
  };
});

/* ---------------- walkability helpers ---------------- */

export function isInsideIsland(x, z) {
  if (x < WORLD.minX + 2 || x > WORLD.maxX - 2 || z < WORLD.minZ + 2 || z > WORLD.maxZ - 2) return false;
  return islandEdge(x, z) > 0.055;
}

/**
 * Can a circular footprint of radius `r` stand here?
 * colliders: [{ type:'circle', x, z, r } | { type:'rect', x0, x1, z0, z1 }]
 */
export function canStandAt(x, z, r, colliders) {
  const onPier = isOnPier(x, z);
  if (!onPier && !isInsideIsland(x, z)) return false;

  const onBridge =
    Math.abs(x - BRIDGE.x) <= BRIDGE.walkHalf && z >= BRIDGE.z0 - 0.15 && z <= BRIDGE.z1 + 0.15;

  if (!onBridge && !onPier) {
    if (inRiverChannel(x, z, 0.18)) return false;
    if (terrainHeight(x, z) < 0.52) return false;
  }

  if (colliders) {
    for (let i = 0; i < colliders.length; i++) {
      const c = colliders[i];
      if (c.type === 'circle') {
        const dx = x - c.x;
        const dz = z - c.z;
        const rr2 = c.r + r;
        if (dx * dx + dz * dz < rr2 * rr2) return false;
      } else {
        const cx = clamp(x, c.x0, c.x1);
        const cz = clamp(z, c.z0, c.z1);
        const dx = x - cx;
        const dz = z - cz;
        if (dx * dx + dz * dz < r * r) return false;
      }
    }
  }
  return true;
}

