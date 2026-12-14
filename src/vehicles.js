// vehicles.js — التوك توك المصري (مع قيادة حقيقية) + سيارات وتاكسي وميكروباص وموتوسيكلات في الشوارع
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { M4 } from './geom.js';

const COLORS = {
  blue: { name: 'أزرق', hex: 0x1b64b0 },
  red: { name: 'أحمر', hex: 0xb5241f },
  yellow: { name: 'أصفر', hex: 0xd8a11c },
  green: { name: 'أخضر', hex: 0x1f7a4d },
};

function box(w, h, d, x, y, z, ry = 0, rx = 0, rz = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  g.applyMatrix4(M4(x, y, z, ry, rx, rz));
  return g;
}

function cyl(rt, rb, h, seg, x, y, z, rz = 0, rx = 0) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg);
  g.applyMatrix4(M4(x, y, z, 0, rx, rz));
  return g;
}

function merged(list) {
  const g = mergeGeometries(list.map((x) => (x.index ? x.toNonIndexed() : x)), false);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

// ---------- شكل التوك توك ----------
function buildTukTuk(mat) {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: COLORS.blue.hex, roughness: 0.45, metalness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1d1d1d, roughness: 0.7, metalness: 0.1 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xc9ccd1, roughness: 0.3, metalness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x2b3a3d, roughness: 0.15, metalness: 0.4, transparent: true, opacity: 0.55 });
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x2a2320, roughness: 0.9 });

  // الهيكل
  const bodyParts = [
    box(1.34, 0.30, 2.42, 0, 0.50, 0),                    // الشاسيه
    box(1.30, 0.62, 1.00, 0, 0.95, 0.70, 0, 0.10),       // مقدمة مائلة
    box(1.30, 0.55, 1.45, 0, 0.90, -0.42),               // جسم المقصورة
    box(1.36, 0.14, 0.55, 0, 1.20, 0.52, 0, -0.28),      // تابلوه
    box(1.40, 0.12, 1.90, 0, 1.90, -0.28),               // السقف
    box(1.40, 0.10, 1.90, 0, 1.84, -0.28),               // حافة السقف
    box(0.07, 1.00, 0.07, -0.62, 1.40, -0.90),
    box(0.07, 1.00, 0.07, 0.62, 1.40, -0.90),
    box(0.07, 1.00, 0.07, -0.62, 1.40, 0.36),
    box(0.07, 1.00, 0.07, 0.62, 1.40, 0.36),
    box(1.34, 0.30, 0.10, 0, 0.78, -1.20),               // ضهر المقصورة
    box(0.30, 0.26, 0.16, -0.42, 1.02, 1.16),            // فوانيس
    box(0.30, 0.26, 0.16, 0.42, 1.02, 1.16),
    box(1.20, 0.16, 0.34, 0, 0.62, -1.28),               // صندوق خلفي
    box(1.40, 0.06, 1.20, 0, 1.02, -0.30),               // أرضية المقصورة
  ];
  const body = new THREE.Mesh(merged(bodyParts), bodyMat);
  body.castShadow = true; body.receiveShadow = true;
  group.add(body);

  // شريط أصفر على الجناب
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xe8c34a, roughness: 0.5, metalness: 0.2 });
  const stripe = new THREE.Mesh(merged([
    box(1.36, 0.10, 1.42, 0, 1.12, -0.42),
    box(1.36, 0.08, 0.9, 0, 1.02, 0.72, 0, 0.1),
  ]), stripeMat);
  group.add(stripe);

  // الزجاج
  const glass = new THREE.Mesh(merged([
    box(1.16, 0.72, 0.05, 0, 1.55, 0.44, 0, -0.16),      // زجاج أمامي
    box(1.20, 0.50, 0.05, 0, 1.52, -1.16),               // زجاج خلفي
    box(0.05, 0.52, 0.85, -0.63, 1.48, -0.45),
    box(0.05, 0.52, 0.85, 0.63, 1.48, -0.45),
  ]), glassMat);
  group.add(glass);

  // كماليات
  const chrome = new THREE.Mesh(merged([
    box(0.08, 0.08, 0.95, 0, 1.32, 0.42),                // المقود
    cyl(0.03, 0.03, 0.62, 6, 0, 1.05, 0.52, 0.30),
    box(0.12, 0.12, 0.12, -0.66, 1.45, 0.30),            // مرايا
    box(0.12, 0.12, 0.12, 0.66, 1.45, 0.30),
    cyl(0.11, 0.11, 0.12, 10, -0.42, 1.02, 1.24, Math.PI / 2),
    cyl(0.11, 0.11, 0.12, 10, 0.42, 1.02, 1.24, Math.PI / 2),
    box(0.5, 0.07, 0.07, 0, 0.40, 1.16),                 // اكزوز
    box(0.05, 0.5, 0.05, -0.5, 1.62, -0.85),             // مسند ظهر
    box(0.05, 0.5, 0.05, 0.5, 1.62, -0.85),
  ]), chromeMat);
  group.add(chrome);

  const seat = new THREE.Mesh(merged([
    box(1.05, 0.18, 0.55, 0, 0.86, -0.10),
    box(1.05, 0.55, 0.14, 0, 1.14, -0.40, 0, 0.12),
    box(1.15, 0.16, 0.50, 0, 0.86, -0.95),
    box(1.15, 0.45, 0.12, 0, 1.08, -1.16, 0, 0.10),
  ]), seatMat);
  group.add(seat);

  // العجل: 1 قدام + 2 ورا
  const wheelGeo = merged([
    cyl(0.33, 0.33, 0.17, 14, 0, 0, 0, Math.PI / 2),
    cyl(0.14, 0.14, 0.19, 10, 0, 0, 0, Math.PI / 2),
    cyl(0.30, 0.30, 0.05, 14, 0, 0, 0, Math.PI / 2),
  ]);
  const wheels = [];
  const mk = (x, y, z, front) => {
    const w = new THREE.Mesh(wheelGeo, darkMat);
    w.position.set(x, y, z);
    w.castShadow = true;
    group.add(w);
    wheels.push({ mesh: w, front });
    return w;
  };
  mk(0, 0.33, 0.98, true);
  mk(-0.66, 0.34, -0.80, false);
  mk(0.66, 0.34, -0.80, false);

  group.userData.bodyMat = bodyMat;
  group.userData.wheels = wheels;
  group.userData.radius = 1.15;
  return group;
}

// ---------- نماذج السيارات (بتترسم مرة وبتتكرر) ----------
function carGeo() {
  return {
    body: merged([
      box(1.85, 0.62, 4.20, 0, 0.62, 0),
      box(1.70, 0.58, 2.10, 0, 1.18, -0.25),
      box(1.80, 0.18, 4.10, 0, 0.30, 0),
    ]),
    glass: merged([
      box(1.58, 0.44, 0.06, 0, 1.22, 0.82, 0, -0.12),
      box(1.58, 0.44, 0.06, 0, 1.22, -1.30),
      box(0.06, 0.42, 1.85, -0.84, 1.20, -0.25),
      box(0.06, 0.42, 1.85, 0.84, 1.20, -0.25),
    ]),
    wheels: merged([
      cyl(0.34, 0.34, 0.22, 12, -0.92, 0.34, 1.35, Math.PI / 2),
      cyl(0.34, 0.34, 0.22, 12, 0.92, 0.34, 1.35, Math.PI / 2),
      cyl(0.34, 0.34, 0.22, 12, -0.92, 0.34, -1.35, Math.PI / 2),
      cyl(0.34, 0.34, 0.22, 12, 0.92, 0.34, -1.35, Math.PI / 2),
    ]),
  };
}

function taxiGeo() {
  return {
    body: merged([
      box(1.85, 0.62, 4.20, 0, 0.62, 0),
      box(1.70, 0.58, 2.10, 0, 1.18, -0.25),
      box(0.70, 0.26, 0.30, 0, 1.62, -0.20),
    ]),
    glass: merged([
      box(1.58, 0.44, 0.06, 0, 1.22, 0.82, 0, -0.12),
      box(1.58, 0.44, 0.06, 0, 1.22, -1.30),
      box(0.06, 0.42, 1.85, -0.84, 1.20, -0.25),
      box(0.06, 0.42, 1.85, 0.84, 1.20, -0.25),
    ]),
    wheels: carGeo().wheels,
  };
}

function microbusGeo() {
  return {
    body: merged([
      box(2.00, 1.55, 4.90, 0, 1.05, 0),
      box(1.95, 0.45, 4.80, 0, 0.42, 0),
      box(1.90, 0.30, 0.20, 0, 1.95, 2.40),
    ]),
    glass: merged([
      box(1.86, 0.60, 0.06, 0, 1.42, 2.44, 0, -0.08),
      box(1.86, 0.50, 0.06, 0, 1.42, -2.44),
      box(0.06, 0.55, 1.20, -0.99, 1.45, 1.10),
      box(0.06, 0.55, 1.20, 0.99, 1.45, 1.10),
      box(0.06, 0.55, 1.20, -0.99, 1.45, -0.60),
      box(0.06, 0.55, 1.20, 0.99, 1.45, -0.60),
    ]),
    wheels: merged([
      cyl(0.38, 0.38, 0.24, 12, -1.00, 0.38, 1.60, Math.PI / 2),
      cyl(0.38, 0.38, 0.24, 12, 1.00, 0.38, 1.60, Math.PI / 2),
      cyl(0.38, 0.38, 0.24, 12, -1.00, 0.38, -1.55, Math.PI / 2),
      cyl(0.38, 0.38, 0.24, 12, 1.00, 0.38, -1.55, Math.PI / 2),
    ]),
  };
}

function bikeGeo() {
  return {
    body: merged([
      box(0.30, 0.35, 1.50, 0, 0.72, 0),
      box(0.45, 0.14, 0.60, 0, 0.94, -0.25),
      box(0.10, 0.55, 0.10, 0, 1.05, 0.62),
      box(0.62, 0.06, 0.06, 0, 1.28, 0.62),
    ]),
    glass: merged([box(0.34, 0.30, 0.06, 0, 1.10, 0.80)]),
    wheels: merged([
      cyl(0.33, 0.33, 0.12, 12, 0, 0.33, 0.78, Math.PI / 2),
      cyl(0.33, 0.33, 0.12, 12, 0, 0.33, -0.78, Math.PI / 2),
    ]),
  };
}

export class VehicleSystem {
  constructor({ scene, mat, quality, colliders }) {
    this.scene = scene;
    this.colliders = colliders;
    this.driving = false;
    this.traffic = [];
    this.time = 0;

    // ---------- التوك توك ----------
    this.tuk = buildTukTuk(mat);
    this.tuk.position.set(20, 0, 24);
    this.tuk.rotation.y = -Math.PI / 2;
    scene.add(this.tuk);
    this.veh = {
      pos: new THREE.Vector3(20, 0, 24),
      heading: -Math.PI / 2,
      speed: 0,
      steer: 0,
      radius: 1.15,
    };
    this.colorName = 'blue';
    this.colors = COLORS;

    // ---------- عربيات الشوارع ----------
    const types = [
      { name: 'car', geo: carGeo(), count: 6, colors: [0x9aa3ab, 0x2f4a6b, 0x7a2b2b, 0xd8d8d8] },
      { name: 'taxi', geo: taxiGeo(), count: 5, colors: [0xf0efe6] },
      { name: 'microbus', geo: microbusGeo(), count: 3, colors: [0xf2f2ee, 0xcfd6d8] },
      { name: 'bike', geo: bikeGeo(), count: 4, colors: [0x222222, 0x8a2b2b] },
    ];
    this.meshes = [];
    const dark = new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.8 });
    const glass = new THREE.MeshStandardMaterial({ color: 0x2b3a3d, roughness: 0.2, metalness: 0.4, transparent: true, opacity: 0.6 });

    types.forEach((t, ti) => {
      const bodyMat = new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0.35 });
      const bodyMesh = new THREE.InstancedMesh(t.geo.body, bodyMat, t.count);
      const glassMesh = new THREE.InstancedMesh(t.geo.glass, glass, t.count);
      const wheelMesh = new THREE.InstancedMesh(t.geo.wheels, dark, t.count);
      [bodyMesh, glassMesh, wheelMesh].forEach((m) => {
        m.castShadow = true; m.receiveShadow = true; m.frustumCulled = true;
        scene.add(m); this.meshes.push(m);
      });
      for (let i = 0; i < t.count; i++) {
        const c = t.colors[i % t.colors.length];
        bodyMesh.setColorAt(i, new THREE.Color(c));
        const lane = i % 2 === 0 ? -5.6 : 5.6;
        const dir = lane < 0 ? 1 : -1;
        this.traffic.push({
          type: t.name, idx: i, bodyMesh, glassMesh, wheelMesh,
          x: -84 + ((i * 23 + ti * 11) % 160), z: lane, dir,
          speed: (t.name === 'bike' ? 11 : t.name === 'microbus' ? 7 : 9) + Math.random() * 3,
          y: 0, ry: dir > 0 ? 0 : Math.PI,
        });
      }
    });
    this._m = new THREE.Matrix4();
    this._q = new THREE.Quaternion();
    this._v = new THREE.Vector3();
    this._s = new THREE.Vector3(1, 1, 1);
    this._updateTraffic(0);
  }

  setColor(name) {
    if (!COLORS[name]) return;
    this.colorName = name;
    this.tuk.userData.bodyMat.color.setHex(COLORS[name].hex);
  }

  // ---------- ركوب ونزول ----------
  nearTuk(pos, dist = 5) {
    return pos.distanceTo(this.veh.pos) < dist;
  }

  enter() {
    this._snapCam = true;
    this.driving = true;
    this.veh.speed = 0;
    return this.veh;
  }

  exit() {
    this.driving = false;
    const side = new THREE.Vector3(Math.cos(this.veh.heading), 0, -Math.sin(this.veh.heading)).multiplyScalar(2.0);
    return new THREE.Vector3(this.veh.pos.x + side.x, 0, this.veh.pos.z + side.z);
  }

  get speedKmh() { return Math.abs(this.veh.speed) * 3.6; }

  collides(x, z, rad) {
    const r = rad === undefined ? this.veh.radius : rad;
    for (let i = 0; i < this.colliders.length; i++) {
      const c = this.colliders[i];
      if (c.type === 'circle') {
        const dx = x - c.x, dz = z - c.z;
        const rr = c.r + r;
        if (dx * dx + dz * dz < rr * rr) return true;
      } else if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) return true;
    }
    // عربيات الشارع المتحركة
    for (let i = 0; i < this.traffic.length; i++) {
      const t = this.traffic[i];
      const rr = r + (t.type === 'microbus' ? 2.0 : t.type === 'bike' ? 0.9 : 1.7);
      const dx = x - t.x, dz = z - t.z;
      if (dx * dx + dz * dz < rr * rr) return true;
    }
    return false;
  }

  // inputs: {throttle, brake, steer}
  update(dt, inputs, camera) {
    this.time += dt;
    const v = this.veh;
    if (this.driving && inputs) {
      const power = 7.5, brakeForce = 12, drag = 0.55, roll = 1.1;
      let acc = 0;
      if (inputs.throttle > 0.05) acc += inputs.throttle * power;
      if (inputs.brake > 0.05) {
        if (v.speed > 0.4) acc -= inputs.brake * brakeForce;
        else acc -= inputs.brake * 3.2;            // رجوع لورا
      }
      acc -= v.speed * drag + Math.sign(v.speed) * roll;
      v.speed += acc * dt;
      if (v.speed > 13.5) v.speed = 13.5;
      if (v.speed < -4) v.speed = -4;
      if (Math.abs(v.speed) < 0.05 && inputs.throttle < 0.05 && inputs.brake < 0.05) v.speed = 0;

      const steerTarget = (inputs.steer || 0);
      v.steer += (steerTarget - v.steer) * Math.min(1, dt * 6);
      const turn = v.steer * 1.9 * Math.min(1, Math.abs(v.speed) / 5) * Math.sign(v.speed || 1);
      v.heading += turn * dt;

      // حركة مقسّمة لخطوات صغيرة عشان مايعديش حيطة رقيقة أو شجرة بالسرعة
      const dist = v.speed * dt;
      const steps = Math.max(1, Math.ceil(Math.abs(dist) / 0.3));
      const sdt = dt / steps;
      let blocked = false;
      for (let st = 0; st < steps; st++) {
        const nx = v.pos.x + Math.sin(v.heading) * v.speed * sdt;
        const nz = v.pos.z + Math.cos(v.heading) * v.speed * sdt;
        if (this.collides(nx, nz)) { blocked = true; break; }
        v.pos.x = nx; v.pos.z = nz;
      }
      if (blocked) v.speed *= 0.12;

      // حدود العالم
      v.pos.x = Math.max(-330, Math.min(150, v.pos.x));
      v.pos.z = Math.max(-260, Math.min(260, v.pos.z));
    } else if (!this.driving) {
      v.speed *= Math.max(0, 1 - dt * 4);
    }

    this.tuk.position.copy(v.pos);
    this.tuk.rotation.y = v.heading;
    // لف العجل
    const wheels = this.tuk.userData.wheels;
    wheels.forEach((w) => {
      w.mesh.rotation.x -= (v.speed * dt) / 0.3;
      if (w.front) w.mesh.rotation.y = v.steer * 0.45;
    });

    // كاميرا المطاردة
    if (this.driving && camera) {
      const fx = Math.sin(v.heading), fz = Math.cos(v.heading);
      const desired = new THREE.Vector3(
        v.pos.x - fx * 6.9, 4.0, v.pos.z - fz * 6.9,
      );
      if (this._snapCam) { camera.position.copy(desired); this._snapCam = false; }
      else camera.position.lerp(desired, Math.min(1, dt * 6));
      camera.lookAt(v.pos.x + fx * 3.2, 1.8, v.pos.z + fz * 3.2);
    }

    this._updateTraffic(dt);
  }

  _updateTraffic(dt) {
    for (const t of this.traffic) {
      if (dt > 0) {
        t.x += t.dir * t.speed * dt;
        if (t.x > 88) t.x = -88;
        if (t.x < -88) t.x = 88;
      }
      this._q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), t.ry);
      this._m.compose(this._v.set(t.x, t.y, t.z), this._q, this._s);
      t.bodyMesh.setMatrixAt(t.idx, this._m);
      t.glassMesh.setMatrixAt(t.idx, this._m);
      t.wheelMesh.setMatrixAt(t.idx, this._m);
    }
    this.meshes.forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    if (this.meshes[0] && this.meshes[0].instanceColor) this.meshes.forEach((m) => { if (m.instanceColor) m.instanceColor.needsUpdate = true; });
  }
}
