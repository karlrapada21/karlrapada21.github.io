/* ============================================================
   Mosslight Isle — game orchestration:
   world assembly, input, movement, collisions, camera,
   interactions and the render loop.
   ============================================================ */

import * as THREE from './vendor/three.module.min.js';
import { TAU, clamp, lerp, damp, dampAngle, smoothstep } from './core.js';
import {
  SPAWN,
  HOUSE,
  PLAZA,
  BRIDGE,
  WINDMILL,
  BIG_TREE,
  riverZ,
  riverHalf,
  terrainHeight,
  groundHeight,
  canStandAt,
  islandEdge,
} from './world.js';
import { Batch, makeSolidMaterial, makeFoliageMaterial } from './build.js';
import { buildSky } from './sky.js';
import { buildTerrain } from './terrain.js';
import { buildNature } from './nature.js';
import { buildHouse } from './house.js';
import { buildBridge } from './bridge.js';
import { buildLandmarks } from './landmarks.js';
import { buildPodiums } from './podiums.js';
import { buildFx } from './fx.js';
import { buildCritters } from './critters.js';
import { Villager } from './villager.js';
import { Audio } from './audio.js';
import { EXHIBITS, EXHIBIT_IDS } from './data.js';

const CAM_PITCH = 0.46;
const CAM_DIST = 15.5;
const CAM_HOUSE = {
  x0: HOUSE.x - 5.3,
  x1: HOUSE.x + 5.3,
  z0: HOUSE.z - 4.1,
  z1: HOUSE.z + 5.3,
  top: HOUSE.y + 8.4,
};

export class Game {
  constructor(canvas, ui) {
    this.canvas = canvas;
    this.ui = ui;
    this.time = 0;
    this.started = false;
    this.onReady = null;

    /* ---------- renderer ---------- */
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.mobile = window.matchMedia('(max-width: 820px)').matches;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1.5 : 1.75));
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    /* ---------- scene & camera ---------- */
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(0xffe7c4, 58, 195);
    this.camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.12, 720);
    this.uniforms = { uTime: { value: 0 } };

    this.colliders = [];
    this.interactables = [];
    this.keys = new Set();
    this.touchStick = { x: 0, y: 0, active: false };
    this.near = null;
    this._dragging = false;
    this._pointer = { x: 0, y: 0 };
    this._lastInteractAt = 0;
    this._stepDist = 0;
    this._followBlend = 0;
    this._firstFrame = false;
    this._lookAhead = new THREE.Vector2(0, 0);

    this.camYaw = 0;
    this.camPitch = CAM_PITCH;
    this.camDist = CAM_DIST;
    this.camPos = new THREE.Vector3();
    this.camLook = new THREE.Vector3();

    this.player = {
      x: SPAWN.x,
      z: SPAWN.z,
      y: groundHeight(SPAWN.x, SPAWN.z),
      yaw: SPAWN.yaw,
      vx: 0,
      vz: 0,
      radius: 0.36,
    };

    this._buildWorld();
    this._initPlayer();
    this._bindInput();
    this._bindUi();

    const cp = this._cinemaCamera(0);
    this.camPos.copy(cp.pos);
    this.camLook.copy(cp.look);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    window.addEventListener('resize', () => this._resize());
  }

  /* ---------------- build the whole island ---------------- */

  _buildWorld() {
    const scene = this.scene;
    this.solidMat = makeSolidMaterial();
    this.foliageMat = makeFoliageMaterial(this.uniforms);
    const solid = new Batch();
    const foliage = new Batch();

    console.log('[world] start');
    this.sky = buildSky(scene, this.uniforms);
    console.log('[world] sky');
    buildTerrain(scene, this.uniforms);
    console.log('[world] terrain');

    const ctx = {
      scene,
      solid,
      foliage,
      solidMat: this.solidMat,
      foliageMat: this.foliageMat,
      uniforms: this.uniforms,
      colliders: this.colliders,
      interactables: this.interactables,
    };

    this.nature = buildNature(scene, ctx);
    console.log('[world] nature');
    this.house = buildHouse(ctx);
    console.log('[world] house');
    this.bridge = buildBridge(ctx);
    console.log('[world] bridge');
    this.landmarks = buildLandmarks(ctx);
    console.log('[world] landmarks');
    this.podiums = buildPodiums(ctx);
    console.log('[world] podiums');
    this.fx = buildFx(scene);
    console.log('[world] fx');
    this.critters = buildCritters(scene);
    console.log('[world] critters');

    this.solidMesh = solid.build(this.solidMat, { name: 'island-solid' });
    this.solidMesh.castShadow = true;
    this.solidMesh.receiveShadow = true;
    scene.add(this.solidMesh);

    this.foliageMesh = foliage.build(this.foliageMat, { name: 'island-foliage' });
    this.foliageMesh.castShadow = true;
    this.foliageMesh.receiveShadow = true;
    scene.add(this.foliageMesh);
    console.log('[world] batches built');

    this.stats = {
      solidVerts: solid.vertexCount,
      foliageVerts: foliage.vertexCount,
      colliders: this.colliders.length,
      interactables: this.interactables.length,
    };
  }

  _initPlayer() {
    this.villager = new Villager();
    this.scene.add(this.villager.root);
    const p = this.player;
    p.y = groundHeight(p.x, p.z);
    this.villager.root.position.set(p.x, p.y, p.z);
    this.villager.root.rotation.y = p.yaw;

    /* title camera begins over the river looking at the cottage */
    const cp = this._cinemaCamera(0);
    this.camPos.copy(cp.pos);
    this.camLook.copy(cp.look);
  }

  /* ---------------- wiring ---------------- */

  _bindInput() {
    const canvas = this.canvas;
    const moveCodes = new Set([
      'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight',
    ]);

    window.addEventListener('keydown', (e) => {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (this.ui.overlayOpen) return;
      if (moveCodes.has(e.code)) {
        this.keys.add(e.code);
        if (this.started) e.preventDefault();
      }
      if (e.repeat) return;
      if (e.code === 'KeyE') {
        if (this.started) {
          e.preventDefault();
          this.tryInteract();
        }
      } else if (e.code === 'KeyR') {
        this.resetCamera();
      }
      Audio.kick();
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this._dragging = false;
      canvas.classList.remove('grabbing');
    });

    canvas.addEventListener('pointerdown', (e) => {
      Audio.kick();
      if (!this.started || this.ui.overlayOpen) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      this._dragging = true;
      this._pointer.x = e.clientX;
      this._pointer.y = e.clientY;
      canvas.classList.add('grabbing');
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {}
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!this._dragging) return;
      const dx = e.clientX - this._pointer.x;
      const dy = e.clientY - this._pointer.y;
      this._pointer.x = e.clientX;
      this._pointer.y = e.clientY;
      this.camYaw += dx * 0.0052;
      this.camPitch = clamp(this.camPitch + dy * 0.0038, 0.18, 0.95);
    });
    const endDrag = () => {
      this._dragging = false;
      canvas.classList.remove('grabbing');
    };
    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);
    canvas.addEventListener('lostpointercapture', endDrag);
    canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.started || this.ui.overlayOpen) return;
        e.preventDefault();
        this.camDist = clamp(this.camDist + e.deltaY * 0.012, 9, 24);
      },
      { passive: false }
    );
    canvas.addEventListener('dblclick', () => {
      if (this.started && !this.ui.overlayOpen) this.resetCamera();
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _bindUi() {
    this.ui.onStart = () => this.startGame();
    this.ui.onInteract = () => this.tryInteract();
    this.ui.onOverlayOpen = () => {
      this.keys.clear();
      this._dragging = false;
      this.ui.setPrompt(null);
      this.podiums.setActive(null);
    };
    this.ui.onOverlayClose = () => {
      try {
        this.canvas.focus({ preventScroll: true });
      } catch {}
    };
    this.ui.bindTouch(this.touchStick);
  }

  _resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.mobile = w <= 820;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.mobile ? 1.5 : 1.75));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    this.camera.updateProjectionMatrix();
  }

  startGame() {
    if (this.started) return;
    this.started = true;
    this.villager.cheer();
    Audio.kick();
  }

  /** used by deep links: skip the title, snap the camera behind the villager */
  skipIntro() {
    this.ui.skipStart();
    this.started = true;
    this._followBlend = 1;
    this._lookAhead.set(0, 0);
    const f = this._computeFollow(0);
    this.camPos.copy(f.desired);
    this.camLook.copy(f.target);
    this.camera.fov = 50;
    this.camera.updateProjectionMatrix();
    this._applyCamera();
  }

  resetCamera() {
    this.camYaw = 0;
    this.camPitch = CAM_PITCH;
    this.camDist = CAM_DIST;
    if (this.started) Audio.sfx('tick');
  }

  /** snap the follow camera directly behind the player (used by tests / deep links) */
  snapCamera() {
    this._followBlend = 1;
    this._lookAhead.set(0, 0);
    const f = this._computeFollow(0);
    this.camPos.copy(f.desired);
    this.camLook.copy(f.target);
    this.camera.fov = 50;
    this.camera.updateProjectionMatrix();
    this._applyCamera();
  }

  /* ---------------- camera helpers ---------------- */

  _cinemaCamera(t) {
    const drift = Math.sin(t * 0.07) * 1.7 + Math.sin(t * 0.03 + 1.2) * 0.8;
    const pos = new THREE.Vector3(
      7.0 + drift,
      4.8 + Math.sin(t * 0.11) * 0.28,
      0.6 + Math.cos(t * 0.055) * 0.9
    );
    const look = new THREE.Vector3(-2.8 + drift * 0.12, 4.15 + Math.sin(t * 0.09) * 0.12, -26.2);
    return { pos, look };
  }

  _computeFollow(dt) {
    const p = this.player;
    const tx = clamp(p.vx * 0.16, -0.85, 0.85);
    const tz = clamp(p.vz * 0.16, -0.85, 0.85);
    if (dt > 0) {
      this._lookAhead.x = damp(this._lookAhead.x, tx, 3.5, dt);
      this._lookAhead.y = damp(this._lookAhead.y, tz, 3.5, dt);
    }

    const target = new THREE.Vector3(p.x + this._lookAhead.x, p.y + 1.72, p.z + this._lookAhead.y);
    const horiz = Math.cos(this.camPitch) * this.camDist;
    const vert = Math.sin(this.camPitch) * this.camDist;
    const ox = Math.sin(this.camYaw) * horiz;
    const oz = -Math.cos(this.camYaw) * horiz;
    const camY = target.y + vert;

    let scale = 1;
    for (let i = 0; i < 14; i++) {
      const cx = target.x + ox * scale;
      const cz = target.z + oz * scale;
      const inside =
        camY < CAM_HOUSE.top && cx > CAM_HOUSE.x0 && cx < CAM_HOUSE.x1 && cz > CAM_HOUSE.z0 && cz < CAM_HOUSE.z1;
      if (!inside) break;
      scale -= 0.07;
    }
    if (scale < 0.32) scale = 0.32;

    const desired = new THREE.Vector3(target.x + ox * scale, camY, target.z + oz * scale);
    const minY = Math.max(terrainHeight(desired.x, desired.z), 0.2) + 1.5;
    if (desired.y < minY) desired.y = minY;
    return { target, desired };
  }

  _applyCamera() {
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  /* ---------------- main loop ---------------- */

  start() {
    this._last = performance.now();
    const tick = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this._last) / 1000));
      this._last = now;
      this._frame(dt);
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  _frame(dt) {
    this.time += dt;
    const t = this.time;
    this.uniforms.uTime.value = t;

    this._updatePlayer(dt, t);
    this._updateInteraction(t);

    this.sky.update(dt, t);
    this.nature.update(dt, t);
    this.house.update(dt, t);
    this.bridge.update(dt, t);
    this.landmarks.update(dt, t);
    this.podiums.update(dt, t);
    this.critters.update(dt, t);
    this.fx.update(dt, t, this.player);

    this._updateCamera(dt, t);
    this.ui.drawMinimap(this.player.x, this.player.z, this.player.yaw, t);

    this.renderer.render(this.scene, this.camera);
    if (!this._firstFrame) {
      this._firstFrame = true;
      this.onReady?.();
    }
  }

  /* ---------------- player movement ---------------- */

  _updatePlayer(dt, t) {
    const p = this.player;
    const playing = this.started && !this.ui.overlayOpen;

    let ix = 0;
    let iz = 0;
    if (playing) {
      const k = this.keys;
      if (k.has('KeyW') || k.has('ArrowUp')) iz += 1;
      if (k.has('KeyS') || k.has('ArrowDown')) iz -= 1;
      if (k.has('KeyD') || k.has('ArrowRight')) ix += 1;
      if (k.has('KeyA') || k.has('ArrowLeft')) ix -= 1;
      if (this.touchStick.active) {
        ix += this.touchStick.x;
        iz -= this.touchStick.y;
      }
    }
    const il = Math.hypot(ix, iz);
    if (il > 1e-3) {
      ix /= il;
      iz /= il;
    } else {
      ix = 0;
      iz = 0;
    }

    /* camera-relative directions (yaw 0 looks toward +Z) */
    const fx = -Math.sin(this.camYaw);
    const fz = Math.cos(this.camYaw);
    const rx = -Math.cos(this.camYaw);
    const rz = -Math.sin(this.camYaw);
    const dx = fx * iz + rx * ix;
    const dz = fz * iz + rz * ix;

    const running = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    const maxSpeed = running ? 6.4 : 4.1;
    p.vx = damp(p.vx, dx * maxSpeed, 13, dt);
    p.vz = damp(p.vz, dz * maxSpeed, 13, dt);
    if (il < 1e-3) {
      if (Math.abs(p.vx) < 0.02) p.vx = 0;
      if (Math.abs(p.vz) < 0.02) p.vz = 0;
    }

    /* slide along obstacles by resolving X and Z separately */
    const r = p.radius;
    const nx = p.x + p.vx * dt;
    if (canStandAt(nx, p.z, r, this.colliders)) p.x = nx;
    else p.vx = 0;
    const nz = p.z + p.vz * dt;
    if (canStandAt(p.x, nz, r, this.colliders)) p.z = nz;
    else p.vz = 0;

    const speed = Math.hypot(p.vx, p.vz);
    const moving = playing && speed > 0.35;
    if (moving) {
      p.yaw = dampAngle(p.yaw, Math.atan2(p.vx, p.vz), 12, dt);
      this._stepDist += speed * dt;
      if (this._stepDist > 1.55) {
        this._stepDist = 0;
        Audio.sfx('step');
      }
    } else {
      this._stepDist = 0;
    }

    p.y = damp(p.y, groundHeight(p.x, p.z), 22, dt);
    this.villager.root.position.set(p.x, p.y, p.z);
    this.villager.root.rotation.y = p.yaw;
    this.villager.update(dt, t, speed, moving);
  }

  /* ---------------- prompts, objective, region ---------------- */

  _updateInteraction(t) {
    const playing = this.started && !this.ui.overlayOpen;
    const p = this.player;

    let near = null;
    if (playing) {
      let best = Infinity;
      for (const it of this.interactables) {
        const d = Math.hypot(p.x - it.x, p.z - it.z);
        if (d < it.radius && d < best) {
          best = d;
          near = it;
        }
      }
    }
    if (near !== this.near) {
      this.near = near;
      this.ui.setPrompt(
        near ? { label: near.label, sub: near.kind === 'home' ? 'Knock on the door' : 'Read this exhibit' } : null
      );
      this.podiums.setActive(near && near.spotIndex !== undefined ? near.id : null);
    }

    /* objective line */
    const read = EXHIBIT_IDS.filter((id) => this.ui.visited.has(id)).length;
    let obj;
    if (this.ui.overlayOpen) {
      const cur = this.ui.currentId;
      const ex = EXHIBITS.find((e) => e.id === cur);
      obj =
        cur === 'home'
          ? 'Reading the cottage welcome · Esc to step back out'
          : `Reading “${ex ? ex.label : 'the exhibit'}” · Esc to return to the island`;
    } else if (read >= EXHIBIT_IDS.length) {
      obj = 'All six exhibits read! Wander freely or say hello at the cottage';
    } else if (this.near) {
      obj =
        this.near.kind === 'home'
          ? 'Press E to knock on the cottage door'
          : `Press E to read “${this.near.label}”`;
    } else if (p.z < -2.5) {
      obj = 'Follow the path south and cross Willow Bridge';
    } else if (p.z < 15.2) {
      obj = 'Cross Willow Bridge to reach the podium plaza';
    } else {
      obj = `Visit a glowing podium and press E · ${read} / 6 read`;
    }
    this.ui.setObjective(obj);

    /* area label under the minimap */
    const rz = riverZ(p.x);
    const rh = riverHalf(p.x);
    let region;
    if (Math.hypot(p.x - PLAZA.x, p.z - PLAZA.z) < PLAZA.r + 2.4) region = 'Podium Plaza';
    else if (Math.hypot(p.x - BIG_TREE.x, p.z - BIG_TREE.z) < 9) region = 'Big Tree Meadow';
    else if (Math.abs(p.x - BRIDGE.x) < 2.2 && p.z > BRIDGE.z0 - 0.6 && p.z < BRIDGE.z1 + 0.6) region = 'Willow Bridge';
    else if (Math.abs(p.z - rz) < rh + 1.6) region = 'Willow River';
    else if (p.z < rz - rh) {
      region = Math.abs(p.x + 0.5) < 12 ? 'North Bank · Cottage' : p.x > 0 ? 'East Meadow' : 'West Meadow';
    } else {
      region = p.z > 36 ? 'South Overlook' : p.x > 0 ? 'East Meadow' : 'South Meadow';
    }
    this.ui.setRegion(region);
  }

  /* ---------------- interactions ---------------- */

  tryInteract() {
    if (!this.started || this.ui.overlayOpen) return false;
    const now = performance.now();
    if (now - this._lastInteractAt < 150) return false;

    let near = this.near;
    if (!near) {
      let best = Infinity;
      for (const it of this.interactables) {
        const d = Math.hypot(this.player.x - it.x, this.player.z - it.z);
        if (d < it.radius && d < best) {
          best = d;
          near = it;
        }
      }
      this.near = near;
    }
    if (!near) return false;

    this._lastInteractAt = now;
    this.keys.clear();
    this.villager.cheer();
    Audio.sfx('pop');
    const id = near.kind === 'home' ? 'home' : near.id;
    return this.ui.openExhibit(id);
  }

  /* ---------------- follow camera ---------------- */

  _updateCamera(dt, t) {
    const cam = this.camera;
    if (!this.started) {
      const c = this._cinemaCamera(t);
      this.camPos.copy(c.pos);
      this.camLook.copy(c.look);
      if (Math.abs(cam.fov - 42) > 0.01) {
        cam.fov = 42;
        cam.updateProjectionMatrix();
      }
      this._applyCamera();
      return;
    }

    this._followBlend = Math.min(1, this._followBlend + dt * 0.85);
    const fovTarget = lerp(42, 50, smoothstep(0, 1, this._followBlend));
    if (Math.abs(cam.fov - fovTarget) > 0.01) {
      cam.fov = fovTarget;
      cam.updateProjectionMatrix();
    }

    const f = this._computeFollow(dt);
    const kp = this._followBlend < 0.9 ? 2.9 : 6.5;
    const kl = this._followBlend < 0.9 ? 3.4 : 8.0;
    this.camPos.x = damp(this.camPos.x, f.desired.x, kp, dt);
    this.camPos.y = damp(this.camPos.y, f.desired.y, kp, dt);
    this.camPos.z = damp(this.camPos.z, f.desired.z, kp, dt);
    this.camLook.x = damp(this.camLook.x, f.target.x, kl, dt);
    this.camLook.y = damp(this.camLook.y, f.target.y, kl, dt);
    this.camLook.z = damp(this.camLook.z, f.target.z, kl, dt);
    this._applyCamera();
  }

  /* ---------------- helpers for tests / debugging ---------------- */

  teleport(x, z, yaw = null, snapCamera = true) {
    const p = this.player;
    p.x = x;
    p.z = z;
    p.vx = 0;
    p.vz = 0;
    p.y = groundHeight(x, z);
    if (yaw !== null) p.yaw = yaw;
    this.villager.root.position.set(p.x, p.y, p.z);
    this.villager.root.rotation.y = p.yaw;
    this._lookAhead.set(0, 0);
    this.near = null;
    if (snapCamera && this.started) {
      const f = this._computeFollow(0);
      this.camPos.copy(f.desired);
      this.camLook.copy(f.target);
      this._applyCamera();
    }
  }

  /** advance the simulation manually (used by headless tests) */
  step(dt = 0.016) {
    this._frame(dt);
  }

  getState() {
    const p = this.player;
    const c = this.camera.position;
    return {
      booted: true,
      started: this.started,
      overlayOpen: this.ui.overlayOpen,
      currentId: this.ui.currentId,
      player: { x: +p.x.toFixed(2), z: +p.z.toFixed(2), y: +p.y.toFixed(2), yaw: +p.yaw.toFixed(2) },
      cam: { x: +c.x.toFixed(1), y: +c.y.toFixed(1), z: +c.z.toFixed(1), fov: +this.camera.fov.toFixed(1) },
      near: this.near ? { id: this.near.id, kind: this.near.kind, label: this.near.label } : null,
      visited: [...this.ui.visited],
      calls: this.renderer.info.render.calls,
      tris: this.renderer.info.render.triangles,
      stats: this.stats,
      audio: { muted: Audio.muted, label: Audio.label, playing: Audio.playing },
    };
  }
}
