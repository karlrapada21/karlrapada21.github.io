/* ============================================================
   The villager — a hand-built, storybook forest traveller.
   Straw hat, coral scarf, moss tunic, satchel. Fully procedural.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import { Batch, addBeam, makeSmoothMaterial } from './build.js';
import { TAU, clamp, damp, lerp } from './core.js';

const COL = {
  skin: 0xf0c29d,
  skinShade: 0xdfa780,
  hair: 0x4b3328,
  tunic: 0x6f9558,
  tunicDark: 0x5c7f4a,
  cream: 0xf1e5ca,
  scarf: 0xe37457,
  scarfDark: 0xcb6047,
  pants: 0x56705d,
  boot: 0x6d4934,
  bootDark: 0x55382a,
  leather: 0x91613f,
  leatherLight: 0xa9744c,
  gold: 0xe7bb5c,
  straw: 0xe9c67d,
  strawDark: 0xd4ac61,
  strawLight: 0xf2d595,
  leaf: 0x77a65d,
  leafLight: 0x96c375,
  eye: 0x2c221d,
  mouth: 0x7c4838,
  blush: 0xf2a091,
};

export class Villager {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'villager';
    this.material = makeSmoothMaterial({ roughness: 0.84 });
    this.materialDouble = makeSmoothMaterial({ roughness: 0.84 });
    this.materialDouble.side = THREE.DoubleSide;

    this.rig = new THREE.Group();
    this.root.add(this.rig);

    this.walkPhase = 0;
    this.moveBlend = 0;
    this.cheerT = 0;
    this.blinkClock = 2.2;
    this.blinkT = 0;
    this._buildBody();
    this._buildLegs();
    this._buildArms();
    this._buildHead();

    this.root.traverse((o) => {
      if (o.isMesh) {
        o.castShadow = true;
        o.receiveShadow = true;
      }
    });
  }

  /* ---------------- torso, scarf, satchel ---------------- */

  _buildBody() {
    this.body = new THREE.Group();
    this.body.position.y = 0.64;
    this.rig.add(this.body);

    const b = new Batch();
    /* tunic */
    b.cyl(0.27, 0.395, 0.62, 14, COL.tunic, 0, 0.31, 0);
    b.sphere(0.3, 14, 10, COL.tunic, 0, 0.4, 0.07, { sy: 0.82, sz: 0.86 });
    /* cream hem + belt */
    b.cyl(0.4, 0.42, 0.085, 14, COL.cream, 0, 0.045, 0);
    b.cyl(0.375, 0.39, 0.08, 14, 0x7b5a3d, 0, 0.155, 0);
    b.box(0.095, 0.095, 0.05, COL.gold, 0, 0.155, 0.39);
    /* placket + collar V */
    b.box(0.045, 0.28, 0.035, COL.cream, 0, 0.4, 0.33);
    b.box(0.19, 0.06, 0.04, COL.cream, -0.105, 0.575, 0.245, { rz: 0.52 });
    b.box(0.19, 0.06, 0.04, COL.cream, 0.105, 0.575, 0.245, { rz: -0.52 });

    /* satchel slung over the shoulder */
    addBeam(b, [0.2, 0.6, 0.22], [-0.33, 0.2, 0.3], 0.06, COL.leather, { depth: 0.04 });
    addBeam(b, [0.2, 0.6, -0.21], [-0.36, 0.2, -0.24], 0.06, COL.leather, { depth: 0.04 });
    b.box(0.24, 0.36, 0.42, COL.leather, -0.45, 0.04, -0.06);
    b.box(0.27, 0.19, 0.45, COL.leatherLight, -0.46, 0.16, -0.06, { rz: -0.06 });
    b.box(0.05, 0.09, 0.07, COL.gold, -0.575, 0.05, 0.02);
    /* a rolled map poking out of the satchel */
    b.cyl(0.045, 0.045, 0.42, 8, 0xe8d3a8, -0.52, 0.27, -0.12, { rx: 0.35, rz: 0.15 });

    /* scarf wrap + knot */
    b.add(new THREE.TorusGeometry(0.245, 0.09, 10, 22), COL.scarf, 0, 0.665, 0.01, {
      rx: Math.PI / 2,
      sy: 1,
      sz: 1,
    });
    b.sphere(0.095, 10, 8, COL.scarfDark, 0.075, 0.64, 0.275, { sy: 0.8, sz: 0.8 });

    const mesh = b.build(this.material, { name: 'torso' });
    this.body.add(mesh);

    /* fluttering scarf tail (own pivot so it can sway) */
    this.scarfTail = new THREE.Group();
    this.scarfTail.position.set(0.19, 0.66, 0.27);
    const sb = new Batch();
    sb.box(0.15, 0.34, 0.055, COL.scarf, 0, -0.17, 0.02, { rx: 0.14 });
    sb.box(0.155, 0.08, 0.06, COL.scarfDark, 0, -0.335, 0.045, { rx: 0.14 });
    sb.box(0.045, 0.09, 0.05, COL.scarfDark, -0.04, -0.395, 0.062, { rx: 0.14 });
    sb.box(0.045, 0.09, 0.05, COL.scarfDark, 0.04, -0.395, 0.062, { rx: 0.14 });
    this.scarfTail.add(sb.build(this.material, { name: 'scarf-tail' }));
    this.body.add(this.scarfTail);
  }

  /* ---------------- legs & boots ---------------- */

  _buildLegs() {
    this.legs = [];
    const mk = (x) => {
      const g = new THREE.Group();
      g.position.set(x, 0.64, 0);
      const b = new Batch();
      b.cyl(0.108, 0.126, 0.36, 10, COL.pants, 0, -0.18, 0);
      b.cyl(0.12, 0.115, 0.07, 10, COL.cream, 0, -0.355, 0);
      /* chunky little boot */
      b.sphere(0.135, 12, 9, COL.boot, 0, -0.5, 0.055, { sx: 1.0, sy: 0.95, sz: 1.55 });
      b.box(0.23, 0.065, 0.36, COL.bootDark, 0, -0.6, 0.055);
      b.sphere(0.06, 8, 6, COL.bootDark, 0, -0.44, 0.2, { sx: 1.5, sy: 0.7, sz: 1.0 });
      g.add(b.build(this.material, { name: 'leg' }));
      this.rig.add(g);
      this.legs.push(g);
    };
    mk(0.17);
    mk(-0.17);
  }

  /* ---------------- arms with sleeve + hand ---------------- */

  _buildArms() {
    this.arms = [];
    const mk = (x) => {
      const g = new THREE.Group();
      g.position.set(x, 0.56, 0);
      const b = new Batch();
      b.cyl(0.1, 0.118, 0.27, 10, COL.tunic, 0, -0.13, 0);
      b.cyl(0.118, 0.11, 0.055, 10, COL.cream, 0, -0.275, 0);
      b.sphere(0.092, 12, 9, COL.skin, 0, -0.345, 0.01, { sy: 1.05 });
      g.add(b.build(this.material, { name: 'arm' }));
      this.body.add(g);
      this.arms.push(g);
    };
    mk(0.335);
    mk(-0.335);
    this.arms[0].rotation.z = 0.16;
    this.arms[1].rotation.z = -0.16;
  }

  /* ---------------- big chibi head, face & straw hat ---------------- */

  _buildHead() {
    this.head = new THREE.Group();
    this.head.position.set(0, 0.74, 0);
    this.body.add(this.head);

    const skinZ = (x, y) => {
      const q = 1 - (x / 0.36) ** 2 - ((y - 0.15) / 0.326) ** 2;
      return 0.316 * Math.sqrt(Math.max(0, q));
    };

    const b = new Batch();
    /* face + ears */
    b.sphere(0.34, 22, 18, COL.skin, 0, 0.15, 0, { sx: 1.06, sy: 0.96, sz: 0.93 });
    b.sphere(0.085, 10, 8, COL.skin, 0.372, 0.11, 0.02, { sx: 0.5, sy: 1.0, sz: 0.82 });
    b.sphere(0.085, 10, 8, COL.skin, -0.372, 0.11, 0.02, { sx: 0.5, sy: 1.0, sz: 0.82 });
    /* hair cap (back, top and sides) */
    b.sphere(0.345, 20, 14, COL.hair, 0, 0.215, -0.085, { sx: 1.07, sy: 0.93, sz: 0.9 });
    /* fringe */
    const fringe = [
      [-0.255, 0.265, 0.2],
      [-0.14, 0.305, -0.1],
      [0.0, 0.312, 0.06],
      [0.135, 0.305, 0.12],
      [0.25, 0.268, -0.16],
    ];
    for (const [fx, fy, tilt] of fringe) {
      b.sphere(0.075, 10, 8, COL.hair, fx, fy, skinZ(fx, fy) + 0.004, {
        sx: 1.08,
        sy: 0.82,
        sz: 0.56,
        rz: tilt,
      });
    }
    /* side locks framing the cheeks */
    b.sphere(0.095, 10, 8, COL.hair, 0.315, 0.14, 0.15, { sx: 0.56, sy: 1.32, sz: 0.78, rz: 0.12 });
    b.sphere(0.095, 10, 8, COL.hair, -0.315, 0.14, 0.15, { sx: 0.56, sy: 1.32, sz: 0.78, rz: -0.12 });
    /* tiny nose */
    b.sphere(0.03, 8, 6, COL.skinShade, 0, 0.082, 0.318);
    /* soft eyebrows */
    b.sphere(0.034, 8, 6, COL.hair, 0.13, 0.252, skinZ(0.13, 0.252) + 0.008, { sx: 1.55, sy: 0.42, sz: 0.4, rz: -0.12 });
    b.sphere(0.034, 8, 6, COL.hair, -0.13, 0.252, skinZ(-0.13, 0.252) + 0.008, { sx: 1.55, sy: 0.42, sz: 0.4, rz: 0.12 });

    this.head.add(b.build(this.material, { name: 'head' }));

    /* eyes (own meshes so they can blink) */
    const eyeMat = new THREE.MeshBasicMaterial({ color: COL.eye });
    const eyeGeo = new THREE.SphereGeometry(0.06, 14, 12);
    this.eyes = [];
    this.highlights = [];
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(side * 0.13, 0.165, 0.296);
      eye.scale.set(0.95, 1.26, 0.36);
      eye.userData.baseY = 1.26;
      this.head.add(eye);
      this.eyes.push(eye);

      const glint = new THREE.Mesh(
        new THREE.SphereGeometry(0.018, 8, 6),
        new THREE.MeshBasicMaterial({ color: 0xfffbf2 })
      );
      glint.position.set(side * 0.13 + 0.019, 0.188, 0.317);
      glint.userData.base = 1;
      this.head.add(glint);
      this.highlights.push(glint);
    }

    /* rosy cheeks */
    const blushMat = new THREE.MeshBasicMaterial({ color: COL.blush });
    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), blushMat);
      const bx = side * 0.212;
      const by = 0.065;
      cheek.position.set(bx, by, skinZ(bx, by) + 0.012);
      cheek.scale.set(1.0, 0.56, 0.26);
      cheek.rotation.z = side * 0.12;
      this.head.add(cheek);
    }

    /* smile */
    const smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.052, 0.012, 6, 14, Math.PI),
      new THREE.MeshBasicMaterial({ color: COL.mouth })
    );
    smile.position.set(0, 0.03, 0.295);
    smile.rotation.z = Math.PI;
    this.head.add(smile);

    /* straw hat */
    this.hat = new THREE.Group();
    this.hat.position.set(0, 0.395, 0);
    this.hat.rotation.x = -0.05;
    const hb = new Batch();
    hb.cyl(0.57, 0.64, 0.06, 26, COL.straw, 0, 0, 0);
    hb.torus(0.62, 0.034, 6, 26, COL.strawDark, 0, -0.006, 0, { rx: Math.PI / 2 });
    hb.cyl(0.265, 0.35, 0.25, 18, COL.straw, 0, 0.15, 0);
    hb.sphere(0.266, 18, 10, COL.strawLight, 0, 0.272, 0, { sy: 0.58 });
    hb.cyl(0.332, 0.355, 0.09, 18, COL.scarf, 0, 0.068, 0, { open: true });
    /* a tiny butter-yellow flower tucked into the band */
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      hb.sphere(0.03, 6, 5, 0xfff4da, -0.205 + Math.cos(a) * 0.036, 0.08 + Math.sin(a) * 0.036, 0.301, {
        sz: 0.6,
      });
    }
    hb.sphere(0.026, 7, 6, 0xf5c84e, -0.205, 0.08, 0.313, { sz: 0.7 });
    this.hat.add(hb.build(this.material, { name: 'hat' }));

    /* sprouting leaf on top */
    this.hatLeaf = new THREE.Group();
    this.hatLeaf.position.set(0.12, 0.33, 0.0);
    const lb = new Batch();
    lb.cyl(0.016, 0.02, 0.11, 6, COL.leaf, 0, 0.05, 0);
    lb.sphere(0.07, 10, 6, COL.leaf, 0.06, 0.12, 0.0, { sx: 1.55, sy: 0.42, sz: 0.8, rz: 0.45 });
    lb.sphere(0.06, 10, 6, COL.leafLight, -0.045, 0.145, 0.0, { sx: 1.4, sy: 0.4, sz: 0.75, rz: -0.55 });
    this.hatLeaf.add(lb.build(this.material, { name: 'hat-leaf' }));
    this.hat.add(this.hatLeaf);

    this.head.add(this.hat);
  }

  /* ---------------- animation ---------------- */

  cheer() {
    this.cheerT = 0.52;
  }

  update(dt, t, speed = 0, moving = false) {
    this.moveBlend = damp(this.moveBlend, moving ? 1 : 0, 11, dt);
    if (moving) this.walkPhase += dt * (6.2 + speed * 1.3);
    if (this.cheerT > 0) this.cheerT = Math.max(0, this.cheerT - dt);
    const c = this.cheerT > 0 ? Math.sin((1 - this.cheerT / 0.52) * Math.PI) : 0;
    const mb = this.moveBlend;
    const ph = this.walkPhase;
    const idle = 1 - mb;
    const swing = 0.58 + clamp((speed - 4.2) * 0.07, 0, 0.16);

    /* legs */
    const legSwing = Math.sin(ph) * swing * mb;
    this.legs[0].rotation.x = legSwing - c * 0.25;
    this.legs[1].rotation.x = -legSwing + c * 0.25;

    /* arms swing opposite the legs; both lift when cheering */
    const armSwing = Math.sin(ph) * swing * 0.78 * mb;
    this.arms[0].rotation.x = -armSwing - c * 1.45 + Math.sin(t * 1.8) * 0.035 * idle;
    this.arms[1].rotation.x = armSwing - c * 1.45 - Math.sin(t * 1.8 + 0.4) * 0.035 * idle;
    this.arms[0].rotation.z = 0.16 + mb * 0.05 + c * 0.46;
    this.arms[1].rotation.z = -0.16 - mb * 0.05 - c * 0.46;

    /* bounce + lean into the stroll */
    this.rig.position.y =
      Math.abs(Math.sin(ph)) * 0.06 * mb + Math.sin(t * 2.0) * 0.008 * idle + c * 0.24;
    this.rig.rotation.x = 0.055 * mb - c * 0.06;

    /* gentle idle breathing */
    const br = 1 + Math.sin(t * 2.1) * 0.012 * idle;
    this.body.scale.set(1, br, 1);

    /* head: looks around when idle, follows the path when walking */
    const look = Math.sin(t * 0.55) * 0.24 + Math.sin(t * 0.23 + 1.2) * 0.12;
    this.head.rotation.y = damp(this.head.rotation.y, look * idle, 4.5, dt);
    this.head.rotation.x = damp(
      this.head.rotation.x,
      -0.035 * mb - c * 0.16 + Math.sin(t * 1.4) * 0.015 * idle,
      6,
      dt
    );
    this.head.rotation.z = Math.sin(ph) * 0.035 * mb - c * 0.04;

    /* scarf tail streams behind while walking */
    this.scarfTail.rotation.x = 0.1 + mb * 0.55 + Math.sin(ph * 2) * 0.1 * mb + c * 0.25;
    this.scarfTail.rotation.z = 0.08 + Math.sin(t * 2.3) * 0.09 * idle - mb * 0.12;

    /* sprout on the hat wiggles in the breeze */
    this.hatLeaf.rotation.z = Math.sin(t * 2.6 + 0.5) * 0.16 + Math.sin(ph) * 0.09 * mb + c * 0.3;
    this.hatLeaf.rotation.x = Math.cos(t * 1.7) * 0.1;

    /* blink */
    this.blinkClock -= dt;
    if (this.blinkClock <= 0) {
      this.blinkClock = 2.6 + Math.random() * 2.8;
      this.blinkT = 0.13;
    }
    if (this.blinkT > 0) this.blinkT = Math.max(0, this.blinkT - dt);
    const lid = this.blinkT > 0 ? Math.sin((this.blinkT / 0.13) * Math.PI) : 0;
    for (const e of this.eyes) e.scale.y = e.userData.baseY * (1 - 0.86 * lid);
    for (const h of this.highlights) h.scale.setScalar(1 - lid);
  }
}
