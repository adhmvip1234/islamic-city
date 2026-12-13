// souq.js — السوق: دكاكين خشب بمظلات مخططة، توابل وأقمشة وفخار وعطور وفاكهة
import * as THREE from 'three';
import { M4, addLantern, addBench } from './geom.js';

function xf(x, z, ry) {
  const c = Math.cos(ry), s = Math.sin(ry);
  return (lx, lz) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c });
}

const SPICE = [0xb5502f, 0xd8a83a, 0x6b7a2f, 0x8a4a2a, 0xc97a3a, 0x9a2f2f, 0xe0c070];
const FABRIC = [0x7d1d1d, 0x14472f, 0x17233f, 0xa8802c, 0x6b2f5a, 0x2f5a6b];
const AWNINGS = ['awningRed', 'awningGreen', 'awningBlue', 'awningGold', 'awningCream'];

export function addStall(b, { x, z, ry = 0, type = 'spice', seed = 1 }) {
  const colliders = [];
  const P = xf(x, z, ry);
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };

  const W = 3.8, D = 3.0, H = 2.75;
  const awning = AWNINGS[Math.floor(rnd() * AWNINGS.length)];

  // أعمدة
  [[-W / 2 + 0.15, D / 2 - 0.2], [W / 2 - 0.15, D / 2 - 0.2], [-W / 2 + 0.15, -D / 2 + 0.3], [W / 2 - 0.15, -D / 2 + 0.3]].forEach(([lx, lz]) => {
    const p = P(lx, lz);
    b.box('woodDark', { w: 0.16, h: H, d: 0.16, x: p.x, y: H / 2, z: p.z, ry, uv: 0.8 });
  });
  // حيطة خلفية ورفوف
  const pb = P(0, -D / 2 + 0.25);
  b.box('wood', { w: W - 0.1, h: H * 0.92, d: 0.18, x: pb.x, y: H * 0.46, z: pb.z, ry, uv: 0.7 });
  for (let i = 0; i < 2; i++) {
    const p = P(0, -D / 2 + 0.55);
    b.box('woodDark', { w: W - 0.4, h: 0.08, d: 0.55, x: p.x, y: 1.35 + i * 0.65, z: p.z, ry, uv: 0.8 });
  }
  // منضدة البيع
  const pc = P(0, D / 2 - 0.85);
  b.box('wood', { w: W - 0.3, h: 0.12, d: 1.0, x: pc.x, y: 0.95, z: pc.z, ry, uv: 0.7 });
  b.box('woodDark', { w: W - 0.5, h: 0.85, d: 0.9, x: pc.x, y: 0.45, z: pc.z, ry, uv: 0.7 });
  // قماش/خيش على المنضدة
  b.plane(awning === 'awningCream' ? 'awningRed' : 'awningCream', { w: W - 0.35, h: 1.05, x: pc.x, y: 1.02, z: pc.z, rx: -Math.PI / 2, ry, uv: 0.7 });

  // مظلة
  const pa = P(0, 0.1);
  b.plane(awning, { w: W + 0.9, h: D + 1.1, x: pa.x, y: H + 0.05, z: pa.z, rx: -Math.PI / 2 + 0.12, ry, uv: 0.5 });
  const pf = P(0, D / 2 + 0.5);
  b.plane(awning, { w: W + 0.9, h: 0.55, x: pf.x, y: H - 0.25, z: pf.z, ry, uv: 0.6 });
  // شراشيب المظلة
  for (let i = 0; i < 7; i++) {
    const lx = -W / 2 + (i / 6) * W;
    const p = P(lx, D / 2 + 0.35);
    b.plane(awning, { w: 0.18, h: 0.42, x: p.x, y: H - 0.05, z: p.z, ry, uv: 0.6 });
  }

  // ---------- البضاعة ----------
  const shelf = (lx, y, lz) => P(lx, lz);
  if (type === 'spice') {
    for (let i = 0; i < 5; i++) {
      const lx = -W / 2 + 0.55 + i * ((W - 1.1) / 4);
      const p = shelf(lx, 0, D / 2 - 0.85);
      const col = SPICE[Math.floor(rnd() * SPICE.length)];
      b.cyl('goodsV', { rt: 0.34, rb: 0.30, h: 0.30, seg: 12, x: p.x, y: 1.18, z: p.z, ry, uv: 0.6, color: col });
      b.add('goodsV', new THREE.ConeGeometry(0.33, 0.34, 12), M4(p.x, 1.48, p.z), col);
      // أكياس على الأرض
      if (i % 2 === 0) {
        const q = shelf(lx, 0, D / 2 - 1.9);
        b.cyl('clothCream', { rt: 0.26, rb: 0.32, h: 0.5, seg: 8, x: q.x, y: 0.25, z: q.z, uv: 0.7 });
      }
    }
    // برطمانات على الرف
    for (let i = 0; i < 6; i++) {
      const lx = -W / 2 + 0.5 + i * ((W - 1) / 5);
      [1.45, 2.1].forEach((y, k) => {
        const p = shelf(lx, 0, -D / 2 + 0.55);
        b.cyl('glassDark', { rt: 0.11, rb: 0.11, h: 0.22, seg: 8, x: p.x, y: y + 0.11, z: p.z, uv: 0.7 });
        b.cyl('goodsV', { rt: 0.09, rb: 0.09, h: 0.16, seg: 8, x: p.x, y: y + 0.08, z: p.z, uv: 0.7, color: SPICE[(i + k) % SPICE.length] });
      });
    }
  } else if (type === 'fabric') {
    // أقمشة ملفوفة
    for (let i = 0; i < 4; i++) {
      const lx = -W / 2 + 0.6 + i * ((W - 1.2) / 3);
      const p = shelf(lx, 0, D / 2 - 0.85);
      const col = FABRIC[i % FABRIC.length];
      b.cyl('goodsV', { rt: 0.17, rb: 0.17, h: 0.95, seg: 10, x: p.x, y: 1.5, z: p.z, rz: Math.PI / 2, ry, uv: 0.7, color: col });
    }
    // سجاد معلّق على الحيطة الخلفية
    for (let i = 0; i < 3; i++) {
      const lx = -W / 2 + 0.75 + i * ((W - 1.5) / 2);
      const p = shelf(lx, 0, -D / 2 + 0.36);
      b.plane('carpet', { w: 0.95, h: 1.9, x: p.x, y: 1.5, z: p.z, ry, uv: 0.35 });
    }
    // أقمشة ملوّنة معلقة
    for (let i = 0; i < 4; i++) {
      const lx = -W / 2 + 0.5 + i * ((W - 1) / 3);
      const p = shelf(lx, 0, -D / 2 + 0.4);
      b.plane('goodsV', { w: 0.7, h: 1.3, x: p.x, y: 2.0, z: p.z, ry, uv: 0.5, color: FABRIC[(i + 2) % FABRIC.length] });
    }
  } else if (type === 'pottery') {
    for (let i = 0; i < 5; i++) {
      const lx = -W / 2 + 0.5 + i * ((W - 1) / 4);
      const p = shelf(lx, 0, D / 2 - 0.85);
      const hh = 0.3 + rnd() * 0.35;
      b.cyl('clay', { rt: 0.16, rb: 0.13, h: hh, seg: 9, x: p.x, y: 1.0 + hh / 2, z: p.z, uv: 0.7 });
      b.cyl('clayDark', { rt: 0.1, rb: 0.16, h: 0.1, seg: 9, x: p.x, y: 1.0 + hh + 0.05, z: p.z, uv: 0.7 });
      // جرة كبيرة على الأرض
      if (i < 2) {
        const q = shelf(lx, 0, D / 2 - 1.75);
        b.cyl('clay', { rt: 0.26, rb: 0.18, h: 0.75, seg: 10, x: q.x, y: 0.37, z: q.z, uv: 0.6 });
        b.cyl('clay', { rt: 0.19, rb: 0.26, h: 0.2, seg: 10, x: q.x, y: 0.82, z: q.z, uv: 0.6 });
      }
    }
    // طواجن مقلوبة
    for (let i = 0; i < 4; i++) {
      const p = shelf(-W / 2 + 0.6 + i * 0.7, 0, -D / 2 + 0.6);
      b.cyl('clayDark', { rt: 0.22, rb: 0.22, h: 0.1, seg: 10, x: p.x, y: 1.4 + (i % 2) * 0.12, z: p.z, uv: 0.7 });
    }
  } else if (type === 'food') {
    // أرغفة وعيش
    for (let i = 0; i < 4; i++) {
      const lx = -W / 2 + 0.6 + i * ((W - 1.2) / 3);
      const p = shelf(lx, 0, D / 2 - 0.85);
      for (let k = 0; k < 4; k++) {
        b.cyl('goodsV', { rt: 0.24, rb: 0.24, h: 0.045, seg: 12, x: p.x, y: 1.03 + k * 0.05, z: p.z, uv: 0.8, color: 0xd9b477 });
      }
    }
    // قدر على نار
    const pp = shelf(1.1, 0, -D / 2 + 0.75);
    b.cyl('brass', { rt: 0.34, rb: 0.3, h: 0.4, seg: 12, x: pp.x, y: 1.2, z: pp.z, uv: 0.6 });
    b.cyl('clayDark', { rt: 0.3, rb: 0.34, h: 0.3, seg: 10, x: pp.x, y: 0.85, z: pp.z, uv: 0.6 });
    // فاكهة في سلال
    for (let i = 0; i < 3; i++) {
      const q = shelf(-1.2 + i * 1.1, 0, D / 2 - 1.9);
      b.cyl('wood', { rt: 0.28, rb: 0.2, h: 0.26, seg: 10, x: q.x, y: 0.13, z: q.z, uv: 0.8 });
      for (let k = 0; k < 5; k++) {
        b.add('goodsV', new THREE.SphereGeometry(0.08, 6, 5), M4(
          q.x + (Math.random() - 0.5) * 0.3, 0.28 + Math.random() * 0.06, q.z + (Math.random() - 0.5) * 0.3,
        ), [0xc0392b, 0xe0a03a, 0x6b8f3a][k % 3]);
      }
    }
  } else if (type === 'perfume') {
    for (let i = 0; i < 6; i++) {
      const lx = -W / 2 + 0.45 + i * ((W - 0.9) / 5);
      [1.45, 2.1].forEach((y, k) => {
        const p = shelf(lx, 0, -D / 2 + 0.55);
        b.cyl('glassDark', { rt: 0.08, rb: 0.1, h: 0.2, seg: 8, x: p.x, y: y + 0.1, z: p.z, uv: 0.7 });
        b.cyl('goldDull', { rt: 0.045, rb: 0.045, h: 0.09, seg: 6, x: p.x, y: y + 0.26, z: p.z, uv: 0.7 });
      });
      const p2 = shelf(lx, 0, D / 2 - 0.85);
      b.cyl('goodsV', { rt: 0.09, rb: 0.11, h: 0.24, seg: 8, x: p2.x, y: 1.15, z: p2.z, uv: 0.7, color: [0x8a5a2a, 0x5a2a4a, 0x2a4a5a][i % 3] });
    }
    // مبخرة
    const pb2 = shelf(0, 0, D / 2 - 0.85);
    b.cyl('brass', { rt: 0.14, rb: 0.2, h: 0.2, seg: 10, x: pb2.x, y: 1.1, z: pb2.z, uv: 0.6 });
  } else {   // leather
    for (let i = 0; i < 5; i++) {
      const lx = -W / 2 + 0.5 + i * ((W - 1) / 4);
      const p = shelf(lx, 0, D / 2 - 0.85);
      b.box('goodsV', { w: 0.26, h: 0.1, d: 0.36, x: p.x, y: 1.06, z: p.z, ry, uv: 0.8, color: [0x5a3a1a, 0x2a1a0a, 0x7a5a2a][i % 3] });
      if (i % 2) b.box('goodsV', { w: 0.3, h: 0.34, d: 0.14, x: p.x, y: 1.35, z: p.z, ry, uv: 0.8, color: 0x4a2a12 });
    }
    for (let i = 0; i < 3; i++) {
      const p = shelf(-1.0 + i * 1.0, 0, -D / 2 + 0.42);
      b.plane('goodsV', { w: 0.8, h: 0.7, x: p.x, y: 2.0, z: p.z, ry, uv: 0.5, color: [0x6a3a1a, 0x3a2010, 0x8a5a2a][i] });
    }
  }

  // ---------- إضافات ----------
  // لوحة السوق
  const ps = P(0, D / 2 + 0.02);
  b.box('woodDark', { w: 1.5, h: 0.34, d: 0.08, x: ps.x, y: H + 0.35, z: ps.z, ry, uv: 0.9 });
  b.box('goldDull', { w: 1.2, h: 0.06, d: 0.1, x: ps.x, y: H + 0.35, z: ps.z, ry, uv: 0.9 });
  // فانوس على العمود
  const pl = P(W / 2 - 0.15, D / 2 - 0.2);
  addLantern(b, pl.x, H - 0.55, pl.z, { scale: 0.7 });
  // صناديق وأكياس على الجناب
  if (rnd() > 0.35) {
    const p = P(-W / 2 - 0.5, D / 2 - 0.6);
    b.box('wood', { w: 0.7, h: 0.5, d: 0.7, x: p.x, y: 0.25, z: p.z, ry, uv: 0.8 });
    b.box('wood', { w: 0.6, h: 0.45, d: 0.6, x: p.x + 0.1, y: 0.72, z: p.z, ry: ry + 0.3, uv: 0.8 });
  }
  if (rnd() > 0.55) {
    const p = P(W / 2 + 0.55, -D / 2 + 1.2);
    addBench(b, p.x, p.z, ry);
  }

  colliders.push({
    minX: Math.min(P(-W / 2 - 0.3, D / 2).x, P(W / 2 + 0.3, D / 2).x, P(-W / 2 - 0.3, -D / 2).x, P(W / 2 + 0.3, -D / 2).x),
    maxX: Math.max(P(-W / 2 - 0.3, D / 2).x, P(W / 2 + 0.3, D / 2).x, P(-W / 2 - 0.3, -D / 2).x, P(W / 2 + 0.3, -D / 2).x),
    minZ: Math.min(P(-W / 2 - 0.3, D / 2).z, P(W / 2 + 0.3, D / 2).z, P(-W / 2 - 0.3, -D / 2).z, P(W / 2 + 0.3, -D / 2).z),
    maxZ: Math.max(P(-W / 2 - 0.3, D / 2).z, P(W / 2 + 0.3, D / 2).z, P(-W / 2 - 0.3, -D / 2).z, P(W / 2 + 0.3, -D / 2).z),
  });

  return { colliders };
}

// صفوف السوق على الجانبين
export function buildSouq(b, { xStart = 26, xEnd = 82, zFront = 8.5, seed = 3 } = {}) {
  const colliders = [];
  const types = ['spice', 'fabric', 'pottery', 'food', 'perfume', 'leather'];
  let i = 0;
  for (let x = xStart; x <= xEnd; x += 7.2) {
    // الصف الشمالي (بيواجه الجنوب +Z)
    const t1 = types[i % types.length];
    const r1 = addStall(b, { x, z: -zFront, ry: 0, type: t1, seed: seed + i * 7 });
    colliders.push(...r1.colliders);
    // الصف الجنوبي (بيواجه الشمال -Z)
    const t2 = types[(i + 3) % types.length];
    const r2 = addStall(b, { x: x + 1.4, z: zFront, ry: Math.PI, type: t2, seed: seed + i * 13 + 5 });
    colliders.push(...r2.colliders);
    i++;
  }
  return { colliders, stalls: i * 2 };
}
