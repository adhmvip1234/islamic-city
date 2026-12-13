// controls.js — تحكم شخص أول: عصا تحكم باللمس، سحب للنظر، جري وقفز، وكيبورد للكمبيوتر
import * as THREE from 'three';

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

export class FirstPersonControls {
  constructor(camera, opts = {}) {
    this.camera = camera;
    this.colliders = opts.colliders || [];
    this.els = opts.elements || {};
    this.radius = opts.radius || 0.42;
    this.eyeHeight = opts.eyeHeight || 1.62;
    this.walkSpeed = opts.walkSpeed || 3.1;
    this.runSpeed = opts.runSpeed || 5.4;
    this.enabled = false;

    this.pos = new THREE.Vector3(opts.x || 0, 0, opts.z || 0);
    this.yaw = opts.yaw || 0;
    this.pitch = opts.pitch || 0;
    this.vy = 0;
    this.onGround = true;
    this.bob = 0;
    this.moving = 0;

    this.move = new THREE.Vector2();     // عصا التحكم -1..1
    this.keys = new Set();
    this.running = false;
    this.jumpQueued = false;

    this._lookId = null;
    this._lookLast = { x: 0, y: 0 };
    this._stickId = null;
    this._stickCenter = { x: 0, y: 0 };
    this._stickRadius = 60;

    this._bind();
  }

  _bind() {
    const { stickZone, stickKnob, lookZone, btnJump, btnRun } = this.els;

    // --- عصا التحكم ---
    if (stickZone) {
      const onDown = (e) => {
        if (!this.enabled) return;
        this._stickId = e.pointerId;
        const r = stickZone.getBoundingClientRect();
        this._stickCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
        this._stickRadius = r.width * 0.42;
        stickZone.setPointerCapture(e.pointerId);
        this._moveStick(e.clientX, e.clientY);
        e.preventDefault();
      };
      const onMove = (e) => {
        if (this._stickId !== e.pointerId) return;
        this._moveStick(e.clientX, e.clientY);
        e.preventDefault();
      };
      const onUp = (e) => {
        if (this._stickId !== e.pointerId) return;
        this._stickId = null;
        this.move.set(0, 0);
        if (stickKnob) stickKnob.style.transform = 'translate(0px,0px)';
      };
      stickZone.addEventListener('pointerdown', onDown, { passive: false });
      stickZone.addEventListener('pointermove', onMove, { passive: false });
      stickZone.addEventListener('pointerup', onUp);
      stickZone.addEventListener('pointercancel', onUp);
    }

    // --- النظر بالسحب ---
    const target = lookZone || document.body;
    target.addEventListener('pointerdown', (e) => {
      if (!this.enabled || this._lookId !== null) return;
      if (e.target.closest && e.target.closest('#stickZone,#actions,#menuBtn,.hudchip')) return;
      this._lookId = e.pointerId;
      this._lookLast = { x: e.clientX, y: e.clientY };
      target.setPointerCapture?.(e.pointerId);
    });
    target.addEventListener('pointermove', (e) => {
      if (this._lookId !== e.pointerId) return;
      const dx = e.clientX - this._lookLast.x;
      const dy = e.clientY - this._lookLast.y;
      this._lookLast = { x: e.clientX, y: e.clientY };
      this.yaw -= dx * 0.0034;
      this.pitch = clamp(this.pitch - dy * 0.0032, -1.15, 1.05);
    });
    const endLook = (e) => { if (this._lookId === e.pointerId) this._lookId = null; };
    target.addEventListener('pointerup', endLook);
    target.addEventListener('pointercancel', endLook);

    // --- أزرار ---
    if (btnJump) {
      btnJump.addEventListener('pointerdown', (e) => { e.preventDefault(); this.jumpQueued = true; });
    }
    if (btnRun) {
      btnRun.addEventListener('pointerdown', (e) => { e.preventDefault(); this.running = true; btnRun.classList.add('on'); });
      const off = () => { this.running = false; };
      btnRun.addEventListener('pointerup', off);
      btnRun.addEventListener('pointercancel', off);
      btnRun.addEventListener('pointerleave', off);
    }

    // --- كيبورد + ماوس للكمبيوتر ---
    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (e.code === 'Space') { this.jumpQueued = true; e.preventDefault(); }
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.running = false; });
  }

  _moveStick(cx, cy) {
    const dx = cx - this._stickCenter.x;
    const dy = cy - this._stickCenter.y;
    const len = Math.hypot(dx, dy);
    const k = Math.min(1, len / this._stickRadius);
    const nx = len > 0.001 ? (dx / len) * k : 0;
    const ny = len > 0.001 ? (dy / len) * k : 0;
    this.move.set(nx, ny);
    if (this.els.stickKnob) {
      const px = nx * this._stickRadius;
      const py = ny * this._stickRadius;
      this.els.stickKnob.style.transform = `translate(${px}px,${py}px)`;
    }
  }

  setPosition(x, y, z) {
    this.pos.set(x, y || 0, z);
    this.vy = 0;
  }

  setLook(yaw, pitch) {
    this.yaw = yaw;
    this.pitch = clamp(pitch || 0, -1.15, 1.05);
  }

  collides(x, z) {
    const r = this.radius;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (c.type === 'circle') {
        const dx = x - c.x, dz = z - c.z;
        const rr = c.r + r;
        if (dx * dx + dz * dz < rr * rr) return true;
      } else if (c.maxY !== undefined && c.maxY < 1.0) {
        continue;                                   // عوائق قصيرة (كرسي مثلًا) مش مهمة
      } else {
        if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return true;
      }
    }
    return false;
  }

  update(dt) {
    if (!this.enabled) { this._applyCamera(); return; }

    // اتجاه الحركة من العصا + الكيبورد
    let ix = this.move.x, iz = this.move.y;
    const k = this.keys;
    if (k.has('KeyW') || k.has('ArrowUp')) iz -= 1;
    if (k.has('KeyS') || k.has('ArrowDown')) iz += 1;
    if (k.has('KeyA') || k.has('ArrowLeft')) ix -= 1;
    if (k.has('KeyD') || k.has('ArrowRight')) ix += 1;
    const runKey = k.has('ShiftLeft') || k.has('ShiftRight');
    const running = this.running || runKey;

    const len = Math.hypot(ix, iz);
    this.moving = Math.min(1, len);
    let speed = running ? this.runSpeed : this.walkSpeed;
    if (len > 0.001) {
      ix /= Math.max(1, len);
      iz /= Math.max(1, len);
      // اتجاه العالم بالنسبة لدوران الكاميرا
      const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
      const wx = ix * cos - iz * sin;
      const wz = ix * sin + iz * cos;
      const step = speed * dt * Math.min(1, len);

      const nx = this.pos.x + wx * step;
      if (!this.collides(nx, this.pos.z)) this.pos.x = nx;
      const nz = this.pos.z + wz * step;
      if (!this.collides(this.pos.x, nz)) this.pos.z = nz;

      this.bob += dt * (running ? 12.5 : 8.5) * Math.min(1, len);
    } else {
      this.bob += dt * 1.2;
    }

    // قفز وجاذبية
    if (this.jumpQueued && this.onGround) { this.vy = 6.0; this.onGround = false; }
    this.jumpQueued = false;
    this.vy -= 19.5 * dt;
    this.pos.y += this.vy * dt;
    if (this.pos.y <= 0) { this.pos.y = 0; this.vy = 0; this.onGround = true; }

    this._applyCamera();
  }

  _applyCamera() {
    const bobY = this.moving > 0.05 ? Math.sin(this.bob) * 0.035 : 0;
    const bobX = this.moving > 0.05 ? Math.cos(this.bob * 0.5) * 0.02 : 0;
    this.camera.position.set(this.pos.x + bobX * 0.3, this.pos.y + this.eyeHeight + bobY, this.pos.z);
    this.camera.rotation.set(0, 0, 0);
    this.camera.rotateY(this.yaw);
    this.camera.rotateX(this.pitch);
  }
}
