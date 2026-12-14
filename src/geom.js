// geom.js — أدوات بناء الأشكال: دمج المجسمات، أقواس إسلامية، قباب، مآذن، هلال
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const M4 = (x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => {
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'));
  m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(1, 1, 1));
  return m;
};

export function scaleUV(geo, su, sv = su) {
  const uv = geo.attributes.uv;
  if (!uv) return geo;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
  return geo;
}

function setColor(geo, color) {
  const c = new THREE.Color(color);
  const n = geo.attributes.position.count;
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { arr[i * 3] = c.r; arr[i * 3 + 1] = c.g; arr[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return geo;
}

// ------------------------------------------------------------------
// Builder: بيجمع كل المجسمات اللي بنفس الخامة في mesh واحد => draw calls قليلة
// ------------------------------------------------------------------
export class Builder {
  constructor() { this.map = new Map(); }

  add(key, geo, matrix, color) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g === geo) g = geo.clone();
    // نظبط الخصائص على position/normal/uv بس عشان الدمج ينجح
    for (const name of Object.keys(g.attributes)) {
      if (!['position', 'normal', 'uv', 'color'].includes(name)) g.deleteAttribute(name);
    }
    if (!g.attributes.normal) g.computeVertexNormals();
    if (matrix) g.applyMatrix4(matrix);
    if (color !== undefined && color !== null) setColor(g, color);
    if (!this.map.has(key)) this.map.set(key, []);
    this.map.get(key).push(g);
    return this;
  }

  box(key, { w = 1, h = 1, d = 1, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = 0.45, color = null }) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (uv) scaleUV(g, Math.max(w, d) * uv, h * uv);
    return this.add(key, g, M4(x, y, z, ry, rx, rz), color);
  }

  cyl(key, { rt = 0.5, rb = 0.5, h = 1, seg = 12, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = 0.5, color = null, open = false }) {
    const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
    if (uv) scaleUV(g, Math.max(rt, rb) * 6.28 * uv, h * uv);
    return this.add(key, g, M4(x, y, z, ry, rx, rz), color);
  }

  plane(key, { w = 1, h = 1, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, uv = 0.5, color = null, segW = 1, segH = 1 }) {
    const g = new THREE.PlaneGeometry(w, h, segW, segH);
    if (uv) scaleUV(g, w * uv, h * uv);
    return this.add(key, g, M4(x, y, z, ry, rx, rz), color);
  }

  build(materials, { castShadow = true, receiveShadow = true } = {}) {
    const group = new THREE.Group();
    for (const [key, geos] of this.map) {
      if (!geos.length) continue;
      const merged = mergeGeometries(geos, false);
      if (!merged) { console.warn('merge failed for', key); continue; }
      merged.computeBoundingSphere();
      merged.computeBoundingBox();
      const mat = materials[key] || materials.plaster;
      const mesh = new THREE.Mesh(merged, mat);
      mesh.castShadow = castShadow;
      mesh.receiveShadow = receiveShadow;
      mesh.name = 'merged_' + key;
      group.add(mesh);
      geos.forEach((g) => g.dispose());
    }
    this.map.clear();
    return group;
  }
}

// ------------------------------------------------------------------
// قوس مدبب إسلامي (بيتستخدم كفتحة في الحوائط)
// ------------------------------------------------------------------
export function archHole(cx, baseY, w, h, spring = 0.56) {
  const half = w / 2;
  const springY = baseY + h * spring;
  const s = new THREE.Shape();
  s.moveTo(cx - half, baseY);
  s.lineTo(cx - half, springY);
  s.quadraticCurveTo(cx - half, baseY + h, cx, baseY + h);
  s.quadraticCurveTo(cx + half, baseY + h, cx + half, springY);
  s.lineTo(cx + half, baseY);
  s.lineTo(cx - half, baseY);
  return s;
}

// حيطة فيها فتحات أقواس — القوس بيتعمل بالـ Extrude
export function archWall(w, h, thickness, arches = [], { uv = 0.4, curveSegments = 5 } = {}) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0);
  shape.lineTo(w / 2, 0);
  shape.lineTo(w / 2, h);
  shape.lineTo(-w / 2, h);
  shape.lineTo(-w / 2, 0);
  arches.forEach((a) => {
    shape.holes.push(archHole(a.x, a.baseY || 0, a.w, a.h, a.spring ?? 0.56));
  });
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments });
  scaleUV(geo, uv, uv);
  geo.translate(0, 0, -thickness / 2);
  return geo;
}

// قبة (نصف كرة) مع رقبة
export function domeGeo(radius, seg = 20, squash = 1.0) {
  const g = new THREE.SphereGeometry(radius, seg, Math.max(6, seg / 2), 0, Math.PI * 2, 0, Math.PI / 2);
  g.scale(1, squash, 1);
  return g;
}

// هلال (فوق القبة أو المأذنة)
export function crescentGeo(r = 0.5, tube = 0.09) {
  const g = new THREE.TorusGeometry(r, tube, 6, 16, Math.PI * 1.35);
  g.rotateZ(Math.PI * 0.32);
  return g;
}

// مأذنة كاملة: قاعدة مربعة، جسم، شرفة، جسم تاني، قبة صغيرة، هلال
export function addMinaret(b, x, z, height = 26, opts = {}) {
  const bodyMat = opts.bodyMat || 'stone';
  const accentMat = opts.accentMat || 'goldDull';
  const baseW = opts.baseW || 3.0;
  // القاعدة
  b.box(bodyMat, { w: baseW, h: height * 0.12, d: baseW, x, y: height * 0.06, z, uv: 0.5 });
  b.box(accentMat, { w: baseW + 0.35, h: 0.3, d: baseW + 0.35, x, y: height * 0.12, z, uv: 0.5 });
  // الجسم الرئيسي (مربع ثم مثمن)
  const shaftH = height * 0.46;
  b.box(bodyMat, { w: baseW * 0.82, h: shaftH, d: baseW * 0.82, x, y: height * 0.12 + shaftH / 2, z, uv: 0.5 });
  // بلاط زخرفي على الجسم
  b.box('tile', { w: baseW * 0.84, h: 1.1, d: baseW * 0.84, x, y: height * 0.12 + shaftH * 0.42, z, uv: 0.7 });
  // شرفة
  const balY = height * 0.12 + shaftH;
  b.box(accentMat, { w: baseW * 1.15, h: 0.28, d: baseW * 1.15, x, y: balY + 0.14, z, uv: 0.5 });
  b.cyl(bodyMat, { rt: baseW * 0.52, rb: baseW * 0.56, h: 0.85, seg: 10, x, y: balY + 0.42, z, uv: 0.5, open: true });
  // درابزين الشرفة
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.box(accentMat, {
      w: 0.08, h: 0.5, d: 0.08,
      x: x + Math.cos(a) * baseW * 0.5, y: balY + 0.95, z: z + Math.sin(a) * baseW * 0.5, uv: 0.5,
    });
  }
  b.cyl(accentMat, { rt: baseW * 0.53, rb: baseW * 0.53, h: 0.08, seg: 12, x, y: balY + 1.2, z, uv: 0.5 });
  // الجسم التاني (مثمن رفيع)
  const shaft2H = height * 0.28;
  b.cyl(bodyMat, { rt: baseW * 0.34, rb: baseW * 0.42, h: shaft2H, seg: 8, x, y: balY + 1.2 + shaft2H / 2, z, uv: 0.55 });
  b.cyl('tile', { rt: baseW * 0.35, rb: baseW * 0.37, h: 0.7, seg: 8, x, y: balY + 1.2 + shaft2H * 0.55, z, uv: 0.8 });
  // القبة الصغيرة + الهلال
  const capY = balY + 1.2 + shaft2H;
  b.cyl(accentMat, { rt: baseW * 0.4, rb: baseW * 0.4, h: 0.18, seg: 10, x, y: capY + 0.09, z, uv: 0.5 });
  b.add(opts.capMat || 'gold', domeGeo(baseW * 0.36, 14, 1.5), M4(x, capY + 0.16, z));
  b.add('gold', crescentGeo(baseW * 0.2, 0.05), M4(x, capY + baseW * 0.62, z, 0, 0, Math.PI * 0.5));
  return { top: capY + baseW * 0.7 };
}

// نخلة: جذع مايل + سعف
export const autoColliders = [];

export function addPalm(b, x, z, height = 8, opts = {}) {
  const seg = 7;
  const lean = opts.lean ?? (Math.random() - 0.5) * 0.55;
  const pts = [];
  for (let i = 0; i <= seg; i++) {
    const t = i / seg;
    pts.push(new THREE.Vector3(x + lean * t * t * height * 0.28, t * height, z + lean * 0.4 * t * t * height * 0.2));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const trunk = new THREE.TubeGeometry(curve, seg, 0.16 + height * 0.012, 6, false);
  b.add('woodDark', trunk);
  autoColliders.push({ type: 'circle', x, z, r: 0.55 });
  // قواعد السعف
  const top = pts[pts.length - 1];
  const frondCount = 12;
  for (let i = 0; i < frondCount; i++) {
    const a = (i / frondCount) * Math.PI * 2 + (i % 2) * 0.22 + Math.random() * 0.2;
    const droop = 0.4 + Math.random() * 0.55;
    const len = 2.8 + Math.random() * 1.6;
    const g = new THREE.PlaneGeometry(len, 0.95, 7, 1);
    const pos = g.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const px = pos.getX(v);
      const t = Math.min(1, Math.max(0, (px + len / 2) / len));
      const taper = Math.pow(Math.max(0, 1 - t), 0.55) * 0.95 + 0.05;
      pos.setZ(v, pos.getZ(v) * taper);
      pos.setY(v, pos.getY(v) * taper - t * t * droop * 2.0);
    }
    g.computeVertexNormals();
    const m = M4(top.x + Math.cos(a) * 0.12, top.y + 0.14, top.z + Math.sin(a) * 0.12, -a + Math.PI / 2, 0, 0);
    m.multiply(new THREE.Matrix4().makeRotationZ(-droop * 0.75));
    b.add('leafPalm', g, m);
  }
  // عنقود البلح
  b.cyl('clay', { rt: 0.16, rb: 0.24, h: 0.4, seg: 6, x: top.x, y: top.y - 0.1, z: top.z, uv: 0.5 });
}

// شجرة ظليلة: جذع + كتل ورق
export function addTree(b, x, z, height = 6, seed = 1) {
  autoColliders.push({ type: 'circle', x, z, r: 0.5 });
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  b.cyl('woodDark', { rt: 0.16, rb: 0.3, h: height * 0.5, seg: 6, x, y: height * 0.25, z, uv: 0.6 });
  // فروع
  for (let i = 0; i < 3; i++) {
    const a = rnd() * Math.PI * 2;
    b.cyl('woodDark', {
      rt: 0.06, rb: 0.12, h: height * 0.35, seg: 5,
      x: x + Math.cos(a) * height * 0.08, y: height * 0.52, z: z + Math.sin(a) * height * 0.08,
      rx: Math.cos(a) * 0.4, rz: Math.sin(a) * 0.4, uv: 0.6,
    });
  }
  const blobs = 7 + Math.floor(rnd() * 4);
  for (let i = 0; i < blobs; i++) {
    const r = height * (0.13 + rnd() * 0.12);
    const a = rnd() * Math.PI * 2;
    const dist = height * 0.28 * Math.sqrt(rnd());
    const g = new THREE.IcosahedronGeometry(r, 1);
    const pos = g.attributes.position;
    for (let v = 0; v < pos.count; v++) {
      const k = 0.78 + rnd() * 0.44;
      pos.setXYZ(v, pos.getX(v) * k, pos.getY(v) * k * 0.85, pos.getZ(v) * k);
    }
    g.computeVertexNormals();
    b.add(i % 3 === 0 ? 'leafDark' : 'leaf', g,
      M4(x + Math.cos(a) * dist, height * 0.6 + rnd() * height * 0.28, z + Math.sin(a) * dist));
  }
}

// كرسي/دكة خشب
export function addBench(b, x, z, ry = 0) {
  autoColliders.push({ type: 'circle', x, z, r: 0.75 });
  b.box('wood', { w: 1.9, h: 0.12, d: 0.5, x, y: 0.46, z, ry, uv: 0.8 });
  b.box('wood', { w: 1.9, h: 0.42, d: 0.12, x, y: 0.68, z, ry, uv: 0.8 });
  [-0.8, 0.8].forEach((o) => {
    b.box('woodDark', { w: 0.12, h: 0.46, d: 0.46, x: x + Math.cos(ry) * o, y: 0.23, z: z + Math.sin(ry) * o, ry, uv: 0.8 });
  });
}

// فانوس معلّق (نحاس + زجاج مضيء) — بيستعمل في المسجد والسوق
export function addLantern(b, x, y, z, { scale = 1, chain = 0, glow = 'lanternGlass' } = {}) {
  const s = scale;
  if (chain > 0) b.cyl('brass', { rt: 0.025, rb: 0.025, h: chain, seg: 4, x, y: y + chain / 2 + 0.5 * s, z, uv: 0.5 });
  b.cyl('brass', { rt: 0.14 * s, rb: 0.1 * s, h: 0.12 * s, seg: 8, x, y: y + 0.42 * s, z, uv: 0.6 });
  b.cyl('brass', { rt: 0.05 * s, rb: 0.16 * s, h: 0.16 * s, seg: 8, x, y: y + 0.3 * s, z, uv: 0.6 });
  b.add(glow, new THREE.SphereGeometry(0.19 * s, 10, 8), M4(x, y, z));
  b.cyl('brass', { rt: 0.1 * s, rb: 0.04 * s, h: 0.14 * s, seg: 8, x, y: y - 0.22 * s, z, uv: 0.6 });
  // أربع دعامات نحاس
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    b.box('brass', { w: 0.03 * s, h: 0.4 * s, d: 0.03 * s, x: x + Math.cos(a) * 0.15 * s, y, z: z + Math.sin(a) * 0.15 * s });
  }
}
