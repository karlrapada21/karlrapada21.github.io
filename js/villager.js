/* ============================================================
   The villager — a hand-built, storybook forest traveller.
   Straw hat, coral scarf, moss tunic, satchel. Fully procedural,
   with jointed knees, elbows and ankles and layered cloth motion.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import { Batch, addBeam, makeSmoothMaterial } from './build.js';
import { TAU, clamp, damp } from './core.js';

const COL = {
  skin: 0xf4c8a1,
  skinShade: 0xe3ab85,
  skinLight: 0xfbdcc1,
  freckle: 0xd18d6c,
  hair: 0x4b3328,
  hairLight: 0x654838,
  tunic: 0x6f9558,
  tunicDark: 0x5b7e49,
  cream: 0xf1e5ca,
  creamShade: 0xe0d0ae,
  scarf: 0xe37457,
  scarfDark: 0xc95d45,
  scarfLight: 0xf08a69,
  pants: 0x56705d,
  pantsDark: 0x476050,
  boot: 0x6d4934,
  bootDark: 0x513526,
  bootLight: 0x845c40,
  leather: 0x91613f,
  leatherLight: 0xaa774f,
  leatherDark: 0x744a2f,
  gold: 0xe7bb5c,
  goldDark: 0xc2953a,
  straw: 0xe9c67d,
  strawDark: 0xd2a859,
  strawLight: 0xf3d796,
  leaf: 0x77a65d,
  leafLight: 0x99c678,
  leafDark: 0x5b8848,
  eye: 0x2b211c,
  mouth: 0x7c4838,
  blush: 0xf2a091,
  white: 0xfffbf2,
};

/* leg measurements used by the walk cycle to keep feet on the ground */
const THIGH_LEN = 0.275;
const SHIN_LEN = 0.19;
const GROUND_HIP = 0.64;
const FOOT_SOLE = 0.175;
const FOOT_TOE_Z = 0.238;
const FOOT_HEEL_Z = -0.122;

export class Villager {
  constructor() {
    this.root = new THREE.Group();
    this.root.name = 'villager';
    this.material = makeSmoothMaterial({ roughness: 0.84 });

    this.rig = new THREE.Group();
    this.root.add(this.rig);

    this.walkPhase = 0;
    this.moveBlend = 0;
    this.runBlend = 0;
    this.cheerT = 0;
    this.cheerDur = 0.72;
    this.blinkClock = 1.9;
    this.blinkT = 0;
    this.blinkDur = 0.14;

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

  /* ---------------- torso, straps, scarf, satchel ---------------- */

  _buildBody() {
    this.body = new THREE.Group();
    this.body.position.y = 0.64;
    this.rig.add(this.body);

    const b = new Batch();
    /* moss tunic with a softly rounded chest and flared cream hem */
    b.cyl(0.268, 0.382, 0.58, 18, COL.tunic, 0, 0.31, 0);
    b.sphere(0.296, 18, 12, COL.tunic, 0, 0.405, 0.05, { sy: 0.82, sz: 0.9 });
    b.cyl(0.384, 0.397, 0.028, 18, COL.tunicDark, 0, 0.097, 0);
    b.cyl(0.4, 0.418, 0.07, 18, COL.cream, 0, 0.042, 0);
    b.cyl(0.401, 0.405, 0.014, 18, COL.creamShade, 0, 0.014, 0);

    /* leather belt, tail and chunky buckle */
    b.cyl(0.376, 0.392, 0.08, 18, COL.leather, 0, 0.175, 0);
    b.cyl(0.379, 0.393, 0.012, 18, COL.leatherDark, 0, 0.214, 0);
    b.box(0.104, 0.106, 0.05, COL.gold, 0, 0.175, 0.388);
    b.box(0.058, 0.062, 0.03, COL.leather, 0, 0.175, 0.412);
    b.box(0.016, 0.086, 0.02, COL.goldDark, 0, 0.175, 0.421);
    b.box(0.062, 0.032, 0.022, COL.leatherDark, 0.118, 0.168, 0.376);

    /* the front surface of the tunic (belly + chest bulge) in torso space */
    const torsoR = (y) => 0.268 + (0.382 - 0.268) * clamp((0.6 - y) / 0.58, 0, 1);
    const frontZ = (x, y) => {
      const r = torsoR(y);
      let z = Math.sqrt(Math.max(0, r * r - x * x));
      const q = 1 - (x / 0.296) ** 2 - ((y - 0.405) / 0.2427) ** 2;
      if (q > 0) z = Math.max(z, 0.05 + 0.2664 * Math.sqrt(q));
      return z;
    };

    /* button placket and cream collar V laid over the chest */
    b.box(0.048, 0.19, 0.028, COL.cream, 0, 0.405, 0.33, { rx: -0.17 });
    for (const [by, bz] of [
      [0.335, 0.358],
      [0.405, 0.348],
      [0.475, 0.337],
    ]) {
      b.sphere(0.016, 8, 6, COL.gold, 0, by, bz, { sz: 0.55 });
    }
    for (const s of [-1, 1]) {
      const pts = [];
      for (let i = 0; i <= 3; i++) {
        const k = i / 3;
        const x = s * (0.19 - k * 0.175);
        const y = 0.605 - k * 0.115;
        pts.push([x, y, frontZ(x, y) + 0.012]);
      }
      for (let i = 0; i < 3; i++) addBeam(b, pts[i], pts[i + 1], 0.056, COL.cream, { depth: 0.026 });
    }

    /* satchel strap: two ribbons hugging the tunic from left shoulder to right hip */
    for (const sideZ of [1, -1]) {
      const pts = [];
      const n = 8;
      for (let i = 0; i <= n; i++) {
        const k = i / n;
        const y = 0.595 - k * 0.41;
        const x = 0.2 - k * 0.53;
        const z = sideZ * (frontZ(x, y) + 0.02);
        pts.push([x, y, z]);
      }
      for (let i = 0; i < n; i++) {
        addBeam(b, pts[i], pts[i + 1], 0.06, COL.leather, { depth: 0.024 });
      }
      if (sideZ > 0) {
        b.sphere(0.017, 8, 6, COL.gold, -0.055, 0.404, 0.345, { sz: 0.6 });
      }
    }
    addBeam(b, [0.2, 0.605, 0.2], [0.2, 0.605, -0.2], 0.06, COL.leather, { depth: 0.024 });

    /* layered scarf wrap and knot, sitting just under the chin so the smile shows */
    b.add(new THREE.TorusGeometry(0.238, 0.08, 12, 28), COL.scarf, 0, 0.62, 0.008, {
      rx: Math.PI / 2,
    });
    b.add(new THREE.TorusGeometry(0.226, 0.05, 10, 26), COL.scarfLight, 0, 0.666, 0, {
      rx: Math.PI / 2,
    });
    b.sphere(0.074, 10, 8, COL.scarfDark, 0.105, 0.612, 0.268, { sy: 0.88, sz: 0.8 });
    b.sphere(0.044, 8, 6, COL.scarfLight, 0.138, 0.625, 0.288, { sx: 0.9, sy: 0.7, sz: 0.6, rz: -0.3 });

    this.torsoMesh = b.build(this.material, { name: 'torso' });
    this.body.add(this.torsoMesh);

    /* fluttering front scarf tail, built as two pivots for a soft curl */
    this.scarfTail = new THREE.Group();
    this.scarfTail.position.set(0.152, 0.612, 0.28);
    const sb = new Batch();
    sb.box(0.128, 0.17, 0.046, COL.scarf, 0, -0.075, 0.014, { rx: 0.08 });
    sb.box(0.104, 0.026, 0.05, COL.scarfLight, 0, -0.05, 0.024, { rx: 0.08 });
    sb.box(0.134, 0.028, 0.05, COL.scarfDark, 0, -0.132, 0.028, { rx: 0.08 });
    this.scarfTail.add(sb.build(this.material, { name: 'scarf-tail' }));
    this.scarfTip = new THREE.Group();
    this.scarfTip.position.set(0, -0.152, 0.034);
    const st = new Batch();
    st.box(0.13, 0.085, 0.048, COL.scarf, 0, -0.035, 0.012, { rx: 0.08 });
    for (const fx of [-0.044, 0, 0.044]) {
      st.box(0.036, 0.07, 0.044, COL.scarfDark, fx, -0.102, 0.019, { rx: 0.12 });
    }
    this.scarfTip.add(st.build(this.material, { name: 'scarf-tip' }));
    this.scarfTail.add(this.scarfTip);
    this.body.add(this.scarfTail);

    /* shorter back tail that streams out while walking */
    this.scarfTailBack = new THREE.Group();
    this.scarfTailBack.position.set(-0.105, 0.612, -0.235);
    const sbb = new Batch();
    sbb.box(0.124, 0.15, 0.046, COL.scarfDark, 0, -0.07, -0.012, { rx: -0.08 });
    sbb.box(0.13, 0.028, 0.05, COL.scarf, 0, -0.102, -0.016, { rx: -0.08 });
    this.scarfTailBack.add(sbb.build(this.material, { name: 'scarf-tail-back' }));
    this.scarfTipBack = new THREE.Group();
    this.scarfTipBack.position.set(0, -0.135, -0.02);
    const sbt = new Batch();
    sbt.box(0.128, 0.085, 0.048, COL.scarf, 0, -0.035, -0.01, { rx: -0.08 });
    for (const fx of [-0.042, 0.042]) {
      sbt.box(0.038, 0.072, 0.044, COL.scarfDark, fx, -0.105, -0.016, { rx: -0.12 });
    }
    this.scarfTipBack.add(sbt.build(this.material, { name: 'scarf-tip-back' }));
    this.scarfTailBack.add(this.scarfTipBack);
    this.body.add(this.scarfTailBack);

    /* leather satchel with flap, buckle, leaf tag and rolled map */
    this.satchel = new THREE.Group();
    this.satchelY = 0.275;
    this.satchel.position.set(-0.385, this.satchelY, -0.03);
    const bag = new Batch();
    bag.box(0.2, 0.3, 0.34, COL.leather, -0.075, -0.215, 0);
    bag.box(0.045, 0.29, 0.35, COL.leatherDark, -0.18, -0.215, 0);
    bag.box(0.223, 0.145, 0.368, COL.leatherLight, -0.082, -0.105, 0, { rz: -0.035 });
    bag.box(0.23, 0.028, 0.374, COL.leatherDark, -0.09, -0.172, 0, { rz: -0.035 });
    bag.box(0.036, 0.085, 0.07, COL.gold, -0.2, -0.15, 0);
    bag.box(0.022, 0.038, 0.034, COL.leatherDark, -0.222, -0.15, 0);
    bag.sphere(0.032, 8, 6, COL.leaf, -0.19, -0.3, 0.1, { sx: 0.36, sy: 1.2, sz: 0.8, rz: 0.45 });
    bag.sphere(0.024, 7, 5, COL.leafLight, -0.193, -0.285, 0.128, { sx: 0.35, sy: 1.0, sz: 0.7, rz: -0.2 });
    bag.cyl(0.043, 0.043, 0.4, 10, 0xe8d3a8, -0.1, 0.015, -0.045, { rx: 0.35, rz: 0.16 });
    bag.cyl(0.048, 0.048, 0.045, 10, COL.scarf, -0.1, 0.015, -0.045, { rx: 0.35, rz: 0.16 });
    this.satchel.add(bag.build(this.material, { name: 'satchel' }));
    this.body.add(this.satchel);
  }

  /* ---------------- jointed legs & chunky boots ---------------- */

  _buildLegs() {
    this.legs = [];
    this.knees = [];
    this.feet = [];
    const mk = (side) => {
      const hip = new THREE.Group();
      hip.position.set(side * 0.165, 0.64, 0);

      const tb = new Batch();
      tb.sphere(0.13, 12, 9, COL.pants, 0, -0.01, 0, { sy: 0.88 });
      tb.cyl(0.128, 0.114, 0.235, 12, COL.pants, 0, -0.13, 0);
      tb.box(0.02, 0.135, 0.026, COL.pantsDark, side * 0.108, -0.125, 0.02);
      hip.add(tb.build(this.material, { name: 'thigh' }));

      const knee = new THREE.Group();
      knee.position.set(0, -THIGH_LEN, 0);
      hip.add(knee);

      const sb = new Batch();
      sb.sphere(0.12, 12, 9, COL.pants, 0, 0, 0, { sy: 0.95 });
      sb.cyl(0.108, 0.1, 0.145, 12, COL.pants, 0, -0.095, 0);
      knee.add(sb.build(this.material, { name: 'shin' }));

      const foot = new THREE.Group();
      foot.position.set(0, -SHIN_LEN, 0);
      foot.rotation.y = side * 0.08;
      knee.add(foot);

      const fb = new Batch();
      /* rolled cream sock above the boot */
      fb.cyl(0.112, 0.11, 0.048, 12, COL.cream, 0, 0.023, 0);
      fb.cyl(0.117, 0.114, 0.014, 12, COL.creamShade, 0, -0.008, 0);
      /* boot shaft, rounded toe, chunky sole and toe cap */
      fb.cyl(0.113, 0.12, 0.085, 12, COL.boot, 0, -0.0575, 0);
      fb.sphere(0.128, 14, 10, COL.boot, 0, -0.074, 0.058, { sy: 0.78, sz: 1.48 });
      fb.box(0.232, 0.056, 0.36, COL.bootDark, 0, -0.147, 0.058);
      fb.sphere(0.074, 10, 7, COL.bootDark, 0, -0.1, 0.19, { sx: 1.15, sy: 0.56, sz: 0.82 });
      /* stitched heel pull tab */
      fb.box(0.04, 0.06, 0.018, COL.bootLight, 0, -0.036, -0.108);
      foot.add(fb.build(this.material, { name: 'boot' }));

      this.rig.add(hip);
      this.legs.push(hip);
      this.knees.push(knee);
      this.feet.push(foot);
    };
    mk(1);
    mk(-1);
  }

  /* ---------------- jointed arms with cuffs and hands ---------------- */

  _buildArms() {
    this.arms = [];
    this.elbows = [];
    this.armSides = [1, -1];
    const mk = (side) => {
      const arm = new THREE.Group();
      arm.position.set(side * 0.35, 0.575, 0);
      this.body.add(arm);

      const ub = new Batch();
      ub.sphere(0.116, 12, 9, COL.tunic, 0, 0, 0, { sx: 1.02, sy: 0.94 });
      ub.cyl(0.106, 0.096, 0.17, 12, COL.tunic, 0, -0.085, 0);
      ub.cyl(0.098, 0.092, 0.026, 12, COL.tunicDark, 0, -0.17, 0);
      arm.add(ub.build(this.material, { name: 'arm' }));

      const elbow = new THREE.Group();
      elbow.position.set(0, -0.18, 0);
      arm.add(elbow);

      const fb = new Batch();
      fb.sphere(0.095, 12, 9, COL.tunic, 0, 0, 0);
      fb.cyl(0.092, 0.085, 0.08, 12, COL.tunic, 0, -0.045, 0);
      /* rolled cream cuff */
      fb.cyl(0.096, 0.09, 0.052, 12, COL.cream, 0, -0.106, 0);
      fb.cyl(0.091, 0.089, 0.016, 12, COL.creamShade, 0, -0.134, 0);
      /* hand and mitten thumb */
      fb.sphere(0.082, 14, 10, COL.skin, 0, -0.18, 0.012, { sx: 0.92, sy: 1.0, sz: 0.88 });
      fb.sphere(0.039, 8, 6, COL.skin, -side * 0.052, -0.16, 0.05, {
        sx: 0.9,
        sy: 1.12,
        sz: 0.9,
        rz: side * 0.45,
      });
      elbow.add(fb.build(this.material, { name: 'forearm' }));

      this.arms.push(arm);
      this.elbows.push(elbow);
    };
    mk(1);
    mk(-1);
  }

  /* ---------------- chibi head, face & straw hat ---------------- */

  _buildHead() {
    this.head = new THREE.Group();
    this.head.position.set(0, 0.74, 0);
    this.body.add(this.head);

    const skinZ = (x, y) => {
      const q = 1 - (x / 0.36) ** 2 - ((y - 0.15) / 0.326) ** 2;
      return 0.316 * Math.sqrt(Math.max(0, q));
    };

    const b = new Batch();
    /* face and ears */
    b.sphere(0.34, 26, 20, COL.skin, 0, 0.15, 0, { sx: 1.055, sy: 0.96, sz: 0.93 });
    for (const s of [-1, 1]) {
      b.sphere(0.074, 10, 8, COL.skin, s * 0.366, 0.108, 0.024, { sx: 0.46, sz: 0.84 });
      b.sphere(0.036, 8, 6, COL.skinShade, s * 0.391, 0.108, 0.042, { sx: 0.24, sy: 0.8, sz: 0.5 });
    }
    /* hair cap, nape locks and swept fringe */
    b.sphere(0.346, 22, 16, COL.hair, 0, 0.215, -0.08, { sx: 1.065, sy: 0.93, sz: 0.91 });
    b.sphere(0.072, 10, 8, COL.hair, 0.17, 0.012, -0.236, { sx: 0.9, sy: 1.15, sz: 0.6, rz: -0.18 });
    b.sphere(0.072, 10, 8, COL.hair, -0.17, 0.012, -0.236, { sx: 0.9, sy: 1.15, sz: 0.6, rz: 0.18 });
    b.sphere(0.064, 10, 8, COL.hairLight, 0, -0.012, -0.276, { sy: 1.1, sz: 0.55 });
    const fringe = [
      [-0.252, 0.27, 0.2, 0.072, COL.hair],
      [-0.14, 0.305, -0.1, 0.074, COL.hairLight],
      [0.0, 0.313, 0.06, 0.076, COL.hair],
      [0.137, 0.305, 0.12, 0.074, COL.hairLight],
      [0.252, 0.272, -0.16, 0.072, COL.hair],
    ];
    for (const [fx, fy, tilt, r, col] of fringe) {
      b.sphere(r, 10, 8, col, fx, fy, skinZ(fx, fy) + 0.003, { sx: 1.08, sy: 0.82, sz: 0.56, rz: tilt });
    }
    /* cheek-framing side locks tucked into the cap above the ears */
    for (const s of [-1, 1]) {
      b.sphere(0.088, 10, 8, COL.hair, s * 0.336, 0.19, 0.128, { sx: 0.44, sy: 1.2, sz: 0.62, rz: -s * 0.1 });
    }
    /* tiny nose with a soft highlight */
    b.sphere(0.031, 8, 6, COL.skinShade, 0, 0.086, 0.318, { sz: 0.9 });
    b.sphere(0.01, 6, 5, COL.skinLight, 0.006, 0.097, 0.337, { sz: 0.5 });
    /* soft eyebrows peeking under the fringe */
    for (const s of [-1, 1]) {
      b.sphere(0.033, 8, 6, COL.hair, s * 0.132, 0.256, skinZ(0.132, 0.256) + 0.006, {
        sx: 1.42,
        sy: 0.36,
        sz: 0.32,
        rz: -s * 0.12,
      });
    }
    /* sun-kissed freckles */
    for (const s of [-1, 1]) {
      for (const [fx, fy, fr] of [
        [0.148, 0.1, 0.0085],
        [0.181, 0.114, 0.0095],
        [0.213, 0.098, 0.008],
      ]) {
        b.sphere(fr, 6, 5, COL.freckle, s * fx, fy, skinZ(fx, fy) + 0.004, { sz: 0.3 });
      }
    }

    this.head.add(b.build(this.material, { name: 'head' }));

    /* eyes (own meshes so they can blink) and sparkling glints */
    const eyeMat = new THREE.MeshBasicMaterial({ color: COL.eye });
    const glintMat = new THREE.MeshBasicMaterial({ color: COL.white });
    const eyeGeo = new THREE.SphereGeometry(0.061, 18, 14);
    const glintBigGeo = new THREE.SphereGeometry(0.019, 10, 8);
    const glintSmallGeo = new THREE.SphereGeometry(0.009, 8, 6);
    this.eyes = [];
    this.highlights = [];
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(side * 0.13, 0.165, 0.296);
      eye.scale.set(0.95, 1.24, 0.36);
      eye.userData.baseY = 1.24;
      eye.castShadow = false;
      this.head.add(eye);
      this.eyes.push(eye);

      const glint = new THREE.Mesh(glintBigGeo, glintMat);
      glint.position.set(side * 0.13 + 0.018, 0.192, 0.315);
      this.head.add(glint);
      this.highlights.push(glint);

      const sparkle = new THREE.Mesh(glintSmallGeo, glintMat);
      sparkle.position.set(side * 0.13 - 0.017, 0.146, 0.316);
      this.head.add(sparkle);
      this.highlights.push(sparkle);
    }

    /* rosy cheeks */
    const blushMat = new THREE.MeshBasicMaterial({ color: COL.blush });
    this.cheeks = [];
    for (const side of [-1, 1]) {
      const bx = side * 0.214;
      const by = 0.062;
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), blushMat);
      cheek.position.set(bx, by, skinZ(bx, by) + 0.012);
      cheek.scale.set(1.04, 0.56, 0.26);
      cheek.rotation.z = side * 0.12;
      this.head.add(cheek);
      this.cheeks.push(cheek);
    }

    /* warm little smile */
    this.smile = new THREE.Mesh(
      new THREE.TorusGeometry(0.056, 0.013, 6, 18, Math.PI),
      new THREE.MeshBasicMaterial({ color: COL.mouth })
    );
    this.smile.position.set(0, 0.034, 0.298);
    this.smile.rotation.z = Math.PI;
    this.head.add(this.smile);

    /* straw hat with woven brim, ribbon, daisy and sprouting leaves */
    this.hat = new THREE.Group();
    this.hat.position.set(0, 0.39, 0);
    this.hat.rotation.x = -0.04;
    const hb = new Batch();
    hb.cyl(0.545, 0.612, 0.056, 30, COL.straw, 0, 0, 0);
    hb.torus(0.602, 0.031, 6, 30, COL.strawDark, 0, -0.004, 0, { rx: Math.PI / 2 });
    hb.torus(0.5, 0.011, 5, 28, COL.strawLight, 0, 0.028, 0, { rx: Math.PI / 2 });
    hb.torus(0.405, 0.01, 5, 24, COL.strawDark, 0, 0.028, 0, { rx: Math.PI / 2 });
    hb.cyl(0.252, 0.335, 0.24, 24, COL.straw, 0, 0.145, 0);
    hb.sphere(0.256, 22, 12, COL.strawLight, 0, 0.262, 0, { sy: 0.56 });
    hb.cyl(0.326, 0.349, 0.085, 24, COL.scarf, 0, 0.072, 0, { open: true });
    hb.torus(0.347, 0.012, 6, 24, COL.scarfDark, 0, 0.031, 0, { rx: Math.PI / 2 });
    hb.torus(0.324, 0.012, 6, 24, COL.scarfLight, 0, 0.113, 0, { rx: Math.PI / 2 });
    /* daisy tucked into the ribbon */
    const flowerX = 0.108;
    const flowerY = 0.076;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * TAU + 0.26;
      hb.sphere(
        0.028,
        8,
        6,
        COL.white,
        flowerX + Math.cos(a) * 0.044,
        flowerY + Math.sin(a) * 0.044,
        0.333,
        { sx: 0.7, sy: 1.16, sz: 0.38, rz: a - Math.PI / 2 }
      );
    }
    hb.sphere(0.026, 8, 6, COL.gold, flowerX, flowerY, 0.34, { sz: 0.62 });
    hb.sphere(0.03, 8, 6, COL.leaf, flowerX + 0.054, flowerY - 0.036, 0.318, {
      sx: 1.35,
      sy: 0.45,
      sz: 0.4,
      rz: 0.62,
    });
    this.hat.add(hb.build(this.material, { name: 'hat' }));

    /* sprouting leaves on top */
    this.hatLeaf = new THREE.Group();
    this.hatLeaf.position.set(0.1, 0.31, 0);
    const lb = new Batch();
    lb.cyl(0.012, 0.02, 0.12, 6, COL.leafDark, 0, 0.055, 0);
    lb.sphere(0.07, 10, 6, COL.leaf, 0.065, 0.125, 0, { sx: 1.55, sy: 0.42, sz: 0.78, rz: 0.42 });
    lb.sphere(0.06, 10, 6, COL.leafLight, -0.05, 0.15, 0, { sx: 1.4, sy: 0.4, sz: 0.72, rz: -0.55 });
    lb.sphere(0.04, 8, 6, COL.leafLight, 0.005, 0.17, -0.022, { sx: 1.15, sy: 0.42, sz: 0.62, rz: 0.08 });
    this.hatLeaf.add(lb.build(this.material, { name: 'hat-leaf' }));
    this.hat.add(this.hatLeaf);

    this.head.add(this.hat);
  }

  /* ---------------- animation ---------------- */

  cheer() {
    this.cheerT = this.cheerDur;
  }

  update(dt, t, speed = 0, moving = false) {
    const mb = (this.moveBlend = damp(this.moveBlend, moving ? 1 : 0, 10, dt));
    const runTarget = moving && speed > 4.75 ? 1 : 0;
    const run = (this.runBlend = damp(this.runBlend, runTarget, 6, dt));

    if (moving) {
      const cadence = 6.8 + speed * 0.95 + run * 1.2;
      this.walkPhase += dt * cadence;
    }
    if (this.cheerT > 0) this.cheerT = Math.max(0, this.cheerT - dt);
    const cheerP = this.cheerT > 0 ? 1 - this.cheerT / this.cheerDur : 1;
    const c = this.cheerT > 0 ? Math.sin(cheerP * Math.PI) : 0;
    /* a little extra spring in the middle of the cheer hop */
    const hop = c * (0.85 + 0.15 * Math.sin(cheerP * Math.PI));

    const idle = 1 - mb;
    const ph = this.walkPhase;
    const breath = Math.sin(t * 2.05) * idle;
    const hipAmp = (0.5 + run * 0.17) * mb;
    const kneeAmp = (1.0 + run * 0.45) * mb;
    const footRoll = (0.14 - run * 0.02) * mb;

    /* ---------------- legs: hip swing, knee lift, heel-to-toe roll ---------------- */
    let lowestFoot = Infinity;
    for (let i = 0; i < 2; i++) {
      const p = ph + (i === 0 ? 0 : Math.PI);
      const swingShape = Math.max(0, -Math.cos(p));
      const kneeShape = swingShape * swingShape * (3 - 2 * swingShape);
      let hipA = Math.sin(p) * hipAmp;
      let kneeA = kneeAmp * Math.pow(kneeShape, 0.85);
      let footPitch = footRoll * Math.sin(p);

      /* tuck the legs a touch during the cheer hop */
      hipA = hipA * (1 - c * 0.6) - c * 0.16;
      kneeA = kneeA * (1 - c * 0.5) + c * 0.42;
      footPitch = footPitch * (1 - c) + c * 0.12;

      const shinA = hipA + kneeA;
      const ankleY = -THIGH_LEN * Math.cos(hipA) - SHIN_LEN * Math.cos(shinA);
      const soleZ = Math.sin(footPitch) >= 0 ? FOOT_TOE_Z : FOOT_HEEL_Z;
      const soleY = -FOOT_SOLE * Math.cos(footPitch) - soleZ * Math.sin(footPitch);
      lowestFoot = Math.min(lowestFoot, ankleY + soleY);

      this.legs[i].rotation.x = hipA;
      this.knees[i].rotation.x = kneeA;
      this.feet[i].rotation.x = footPitch - shinA;
    }

    /* ---------------- root motion: lowest sole stays planted, plus sway ---------------- */
    const groundPlant = -GROUND_HIP - lowestFoot;
    const runFlight = run * mb * 0.028 * (0.5 + 0.5 * Math.cos(2 * ph));
    this.rig.position.y = groundPlant + runFlight + hop * 0.13;
    this.rig.position.x = Math.cos(ph) * 0.013 * mb * (1 - run * 0.35);
    this.rig.rotation.y = Math.sin(ph) * 0.055 * mb;

    /* ---------------- torso: lean, breathing, counter-twist and soft sway ---------------- */
    this.torsoMesh.scale.set(1 + breath * 0.004, 1 + breath * 0.012, 1 + breath * 0.006);
    this.body.rotation.x =
      (0.05 + run * 0.13) * mb + Math.sin(t * 2.05 + 0.5) * 0.007 * idle - c * 0.095;
    this.body.rotation.y = -Math.sin(ph) * 0.1 * mb * (1 + run * 0.15) + Math.sin(t * 0.45) * 0.018 * idle;
    this.body.rotation.z =
      -Math.cos(ph) * 0.012 * mb + Math.sin(t * 0.35 + 1.1) * 0.01 * idle - c * 0.05;

    /* ---------------- arms: counter-swing with bending elbows ---------------- */
    const armAmp = (0.48 + run * 0.32) * mb;
    for (let i = 0; i < 2; i++) {
      const side = this.armSides[i];
      const p = ph + (i === 0 ? 0 : Math.PI);
      const swingP = Math.sin(p);
      const armX = -swingP * armAmp - run * 0.08 * mb;
      const armZ =
        side * (0.15 + mb * (0.03 + run * 0.02) + idle * 0.008) +
        Math.sin(t * 1.7 + i * 0.9) * 0.012 * idle;
      const elbowX =
        -(0.16 + mb * (0.12 + run * 0.24) + Math.max(0, -swingP) * mb * (0.32 + run * 0.42)) +
        Math.sin(t * 1.8 + i * 0.7) * 0.02 * idle;

      const wave = Math.sin(cheerP * Math.PI * 2 + i * 0.7);
      const cheerArmX = -2.35 + wave * 0.12;
      const cheerArmZ = side * (0.45 + 0.08 * Math.sin(cheerP * Math.PI * 2 + i * 0.5));
      const cheerElbow = -(0.22 + 0.12 * Math.sin(cheerP * Math.PI * 2 + i * 0.9));

      this.arms[i].rotation.x = armX * (1 - c) + cheerArmX * c;
      this.arms[i].rotation.z = armZ * (1 - c) + cheerArmZ * c;
      this.elbows[i].rotation.x = elbowX * (1 - c) + cheerElbow * c;
    }

    /* ---------------- head: curious glances and step-synced bob ---------------- */
    const lookY = Math.sin(t * 0.52) * 0.22 + Math.sin(t * 0.23 + 1.2) * 0.1;
    const lookX = Math.sin(t * 0.41 + 0.7) * 0.032;
    const targetHeadY = lookY * idle + Math.sin(ph) * 0.07 * mb + c * 0.1;
    const targetHeadX =
      (-0.03 - run * 0.08) * mb +
      lookX * idle +
      Math.sin(ph * 2 + 0.6) * 0.018 * mb +
      Math.sin(t * 1.4) * 0.012 * idle -
      c * 0.2;
    const targetHeadZ =
      Math.sin(ph) * 0.018 * mb + Math.sin(t * 0.37 + 0.8) * 0.022 * idle - c * 0.05;
    this.head.rotation.y = damp(this.head.rotation.y, targetHeadY, 5, dt);
    this.head.rotation.x = damp(this.head.rotation.x, targetHeadX, 6, dt);
    this.head.rotation.z = damp(this.head.rotation.z, targetHeadZ, 6, dt);
    this.head.position.y = 0.74 + Math.sin(ph * 2 + 0.9) * 0.005 * mb + breath * 0.002;

    /* ---------------- scarf wrap tails: layered flutter ---------------- */
    this.scarfTail.rotation.x =
      0.05 - mb * (0.18 + run * 0.1) + Math.sin(ph * 2 + 0.5) * 0.06 * mb + Math.sin(t * 1.9) * 0.03 * idle;
    this.scarfTip.rotation.x =
      -mb * 0.1 + Math.sin(ph * 2 - 0.2) * 0.11 * mb + Math.sin(t * 2.3 + 0.6) * 0.05 * idle - run * mb * 0.06;
    this.scarfTail.rotation.z =
      0.05 + Math.sin(t * 2.2) * 0.08 * idle - mb * 0.07 + Math.sin(ph + 0.4) * 0.055 * mb + c * 0.12;
    this.scarfTip.rotation.z = Math.sin(ph + 0.1) * 0.06 * mb + Math.sin(t * 2.0 + 1.0) * 0.05 * idle;
    this.scarfTail.rotation.y = Math.sin(t * 1.7) * 0.08 * idle + Math.sin(ph + 0.4) * 0.05 * mb;
    this.scarfTip.rotation.y = Math.sin(ph * 2 + 0.4) * 0.05 * mb + Math.sin(t * 1.5 + 0.3) * 0.04 * idle;

    this.scarfTailBack.rotation.x =
      0.06 + mb * (0.62 + run * 0.28) + Math.sin(ph * 2 + 1.2) * 0.1 * mb + Math.sin(t * 2.1 + 0.5) * 0.04 * idle + c * 0.1;
    this.scarfTipBack.rotation.x =
      mb * (0.22 + run * 0.22) + Math.sin(ph * 2 + 0.2) * 0.15 * mb + Math.sin(t * 2.6 + 0.8) * 0.07 * idle;
    this.scarfTailBack.rotation.z =
      -0.05 + Math.sin(t * 2.5 + 1) * 0.08 * idle + Math.sin(ph + 1.1) * 0.08 * mb;
    this.scarfTipBack.rotation.z = Math.sin(ph * 2 + 1.6) * 0.08 * mb + Math.sin(t * 2.0 + 0.9) * 0.05 * idle;

    /* ---------------- satchel jiggle and hat bounce ---------------- */
    this.satchel.position.y =
      this.satchelY + Math.abs(Math.sin(ph)) * 0.008 * mb + Math.sin(t * 1.5 + 0.4) * 0.004 * idle + c * 0.02;
    this.satchel.rotation.x =
      Math.sin(ph * 2 + 0.4) * 0.065 * mb + run * 0.04 * mb + Math.sin(t * 1.4) * 0.014 * idle;
    this.satchel.rotation.z =
      Math.sin(ph + 0.6) * 0.045 * mb + Math.sin(t * 1.2 + 0.4) * 0.018 * idle - c * 0.06;

    this.hat.rotation.x =
      -0.04 + mb * 0.025 + Math.sin(ph * 2 + 0.8) * 0.02 * mb + run * mb * 0.025 + c * 0.03;
    this.hat.rotation.z = Math.sin(ph + 0.3) * 0.02 * mb + Math.sin(t * 0.9) * 0.008 * idle;
    this.hat.position.y = 0.39 + Math.sin(ph * 2 + 1.1) * 0.005 * mb + c * 0.01;

    this.hatLeaf.rotation.z =
      Math.sin(t * 2.6 + 0.5) * 0.16 + Math.sin(ph * 2 + 0.2) * 0.13 * mb + c * 0.34;
    this.hatLeaf.rotation.x =
      Math.cos(t * 1.7) * 0.1 + Math.sin(ph * 2 + 0.9) * 0.06 * mb - run * mb * 0.12;

    /* ---------------- blink, happy squint and smile ---------------- */
    this.blinkClock -= dt;
    if (this.blinkClock <= 0) {
      this.blinkClock = 2.4 + Math.random() * 2.4;
      this.blinkT = this.blinkDur;
    }
    if (this.blinkT > 0) this.blinkT = Math.max(0, this.blinkT - dt);
    const lid = this.blinkT > 0 ? Math.sin((this.blinkT / this.blinkDur) * Math.PI) : 0;
    for (const e of this.eyes) {
      e.scale.y = e.userData.baseY * Math.max(0.1, 1 - 0.86 * lid - c * 0.3);
    }
    for (const h of this.highlights) h.scale.setScalar((1 - lid) * (1 - c * 0.5));
    this.smile.scale.set(1 + c * 0.16, 1 + c * 0.32, 1);
    for (const cheek of this.cheeks) cheek.scale.set(1 + c * 0.12, 0.56 + c * 0.06, 0.26);
  }
}
