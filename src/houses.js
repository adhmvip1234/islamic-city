// houses.js — بيوت عربية: حوائط جبس/حجر، أبواب خشبية، شبابيك بمشربيات، رواشين، أسطح بزخارف
import * as THREE from 'three';
import { M4, domeGeo, addLantern, addBench } from './geom.js';

const DIRS = {
  s: { nx: 0, nz: 1, ry: 0 },
  n: { nx: 0, nz: -1, ry: Math.PI },
  e: { nx: 1, nz: 0, ry: Math.PI / 2 },
  w: { nx: -1, nz: 0, ry: -Math.PI / 2 },
};

function rng(seed) {
  let s = seed * 16807 % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

const WALLS = ['plaster', 'plasterWarm', 'plasterCool', 'plasterPink', 'plasterWhite', 'plasterOchre', 'plasterRose', 'plasterSage', 'stone', 'plasterWarm', 'plasterWhite'];

export function addHouse(b, opts) {
  const { x0, z0, w, d, facing = 's', seed = 1 } = opts;
  const rnd = rng(seed);
  const colliders = [];
  const cx = x0 + w / 2, cz = z0 + d / 2;
  const h = 4.2 + rnd() * 4.2;
  const wall = opts.wall || WALLS[Math.floor(rnd() * WALLS.length)];
  const dir = DIRS[facing] || DIRS.s;
  const tanX = dir.nz, tanZ = -dir.nx;

  // جسم البيت
  b.box(wall, { w, h, d, x: cx, y: h / 2, z: cz, uv: 0.4 });
  // قاعدة
  b.box('stoneDark', { w: w + 0.24, h: 0.42, d: d + 0.24, x: cx, y: 0.21, z: cz, uv: 0.5 });
  // سقف + شرفة
  b.box('stoneDark', { w: w + 0.3, h: 0.28, d: d + 0.3, x: cx, y: h + 0.14, z: cz, uv: 0.4 });
  const ph = 0.85;
  const par = (pw, pd, px, pz) => b.box(wall, { w: pw, h: ph, d: pd, x: px, y: h + 0.28 + ph / 2, z: pz, uv: 0.5 });
  par(w + 0.3, 0.3, cx, z0 - 0.15);
  par(w + 0.3, 0.3, cx, z0 + d + 0.15);
  par(0.3, d + 0.3, x0 - 0.15, cz);
  par(0.3, d + 0.3, x0 + w + 0.15, cz);
  // شرافات صغيرة
  const cren = Math.max(2, Math.floor(w / 1.6));
  for (let i = 0; i < cren; i++) {
    const t = x0 + (i + 0.5) * (w / cren);
    b.box(wall, { w: 0.42, h: 0.4, d: 0.42, x: t, y: h + 0.28 + ph + 0.2, z: z0 - 0.15, uv: 0.5 });
    b.box(wall, { w: 0.42, h: 0.4, d: 0.42, x: t, y: h + 0.28 + ph + 0.2, z: z0 + d + 0.15, uv: 0.5 });
  }

  // نقطة على حيطة الواجهة
  const wallPoint = (u, off) => {
    const baseX = dir.nx !== 0 ? (dir.nx > 0 ? x0 + w : x0) : cx;
    const baseZ = dir.nz !== 0 ? (dir.nz > 0 ? z0 + d : z0) : cz;
    return {
      x: baseX + tanX * u + dir.nx * off,
      z: baseZ + tanZ * u + dir.nz * off,
    };
  };

  // ---------- الباب ----------
  const doorW = 1.15 + rnd() * 0.4;
  const doorH = 2.1 + rnd() * 0.4;
  const uDoor = (rnd() - 0.5) * Math.max(0, w * 0.35);
  const dp = wallPoint(uDoor, 0.06);
  b.box('stone', { w: doorW + 0.5, h: doorH + 0.4, d: 0.18, x: dp.x, y: (doorH + 0.4) / 2, z: dp.z, ry: dir.ry, uv: 0.6 });
  b.box('woodDark', { w: doorW, h: doorH, d: 0.14, x: dp.x, y: doorH / 2, z: dp.z, ry: dir.ry, uv: 0.9 });
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      const pp = wallPoint(uDoor + (i - 1) * doorW * 0.26, 0.14);
      b.add('brass', new THREE.SphereGeometry(0.045, 5, 4), M4(pp.x, 0.6 + j * 0.55, pp.z));
    }
  }
  // حلقة الباب
  b.add('brass', new THREE.TorusGeometry(0.11, 0.025, 4, 10), M4(dp.x + tanX * doorW * 0.3, doorH * 0.55, dp.z + tanZ * doorW * 0.3, dir.ry, Math.PI / 2));
  // درجة
  b.box('stone', { w: doorW + 0.7, h: 0.18, d: 0.55, x: dp.x + dir.nx * 0.28, y: 0.09, z: dp.z + dir.nz * 0.28, ry: dir.ry, uv: 0.6 });

  // ---------- الشبابيك ----------
  const winRows = h > 6.5 ? 2 : 1;
  const winCount = w > 7 ? 3 : 2;
  for (let r = 0; r < winRows; r++) {
    for (let i = 0; i < winCount; i++) {
      const u = (i - (winCount - 1) / 2) * (w / (winCount + 0.6));
      if (Math.abs(u) < doorW * 0.8 && r === 0) continue;
      const y = 1.9 + r * 2.6;
      if (y + 1.2 > h) continue;
      const p = wallPoint(u, 0.05);
      const ww = 0.95 + rnd() * 0.25, wh = 1.35 + rnd() * 0.25;
      b.box('glassDark', { w: ww, h: wh, d: 0.12, x: p.x, y, z: p.z, ry: dir.ry, uv: 0.5 });
      b.box('lattice', { w: ww, h: wh, d: 0.06, x: p.x + dir.nx * 0.07, y, z: p.z + dir.nz * 0.07, ry: dir.ry, uv: 1.0 });
      // إطار خشب
      b.box('woodDark', { w: ww + 0.26, h: 0.12, d: 0.18, x: p.x, y: y + wh / 2 + 0.06, z: p.z, ry: dir.ry, uv: 0.8 });
      b.box('woodDark', { w: ww + 0.26, h: 0.12, d: 0.18, x: p.x, y: y - wh / 2 - 0.06, z: p.z, ry: dir.ry, uv: 0.8 });
      b.box('woodDark', { w: 0.12, h: wh + 0.3, d: 0.18, x: p.x + tanX * (ww / 2 + 0.07), y, z: p.z + tanZ * (ww / 2 + 0.07), ry: dir.ry, uv: 0.8 });
      b.box('woodDark', { w: 0.12, h: wh + 0.3, d: 0.18, x: p.x - tanX * (ww / 2 + 0.07), y, z: p.z - tanZ * (ww / 2 + 0.07), ry: dir.ry, uv: 0.8 });
      if (rnd() > 0.45) {
        [-1, 1].forEach((sgn) => {
          const q = wallPoint(u + sgn * (ww * 0.5 + 0.3), 0.14);
          b.box('wood', { w: 0.4, h: wh + 0.2, d: 0.07, x: q.x, y, z: q.z, ry: dir.ry + sgn * 0.22, uv: 0.9 });
        });
      }
    }
  }

  // ---------- روشان / مشربية ----------
  if (h > 5.6 && rnd() > 0.45) {
    const bw = Math.min(2.4, w * 0.5), bh = 1.7, bd = 0.85;
    const p = wallPoint((rnd() - 0.5) * w * 0.3, bd / 2);
    const y = 3.5;
    b.box('lattice', { w: bw, h: bh, d: bd, x: p.x, y, z: p.z, ry: dir.ry, uv: 1.2 });
    b.box('woodDark', { w: bw + 0.2, h: 0.16, d: bd + 0.2, x: p.x, y: y + bh / 2 + 0.08, z: p.z, ry: dir.ry, uv: 0.8 });
    b.box('woodDark', { w: bw + 0.2, h: 0.16, d: bd + 0.2, x: p.x, y: y - bh / 2 - 0.08, z: p.z, ry: dir.ry, uv: 0.8 });
    // دعامات
    [-1, 1].forEach((s) => {
      b.box('woodDark', { w: 0.14, h: 0.5, d: 0.14, x: p.x + tanX * s * bw * 0.42 - dir.nx * 0.25, y: y - bh / 2 - 0.3, z: p.z + tanZ * s * bw * 0.42 - dir.nz * 0.25, ry: dir.ry, uv: 0.8 });
    });
  }

  // ---------- عوارض خشب بارزة ----------
  for (let i = 0; i < 3; i++) {
    const u = (i - 1) * (w * 0.3);
    const p = wallPoint(u, 0.22);
    b.cyl('woodDark', { rt: 0.09, rb: 0.09, h: 0.7, seg: 5, x: p.x, y: h - 1.1 - i * 0.5, z: p.z, ry: dir.ry, rz: Math.PI / 2, uv: 0.6 });
  }

  // ---------- سطح البيت ----------
  const roofY = h + 0.28;
  if (rnd() > 0.72) {   // قبة صغيرة
    const r = 1.1 + rnd() * 0.7;
    b.cyl(wall, { rt: r, rb: r * 1.06, h: 0.7, seg: 10, x: cx, y: roofY + 0.35, z: cz, uv: 0.5 });
    b.add(rnd() > 0.5 ? 'domeGreen' : 'clay', domeGeo(r * 1.05, 12, 1.0), M4(cx, roofY + 0.7, cz));
  } else {
    // برجولة بخشب وقماش
    const px = cx + (rnd() - 0.5) * w * 0.35, pz = cz + (rnd() - 0.5) * d * 0.35;
    const pw = Math.min(2.6, w * 0.5), pd = Math.min(2.2, d * 0.5);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      b.box('woodDark', { w: 0.1, h: 1.9, d: 0.1, x: px + sx * pw / 2, y: roofY + 0.95, z: pz + sz * pd / 2, uv: 0.8 });
    });
    b.plane(rnd() > 0.5 ? 'awningCream' : 'awningRed', { w: pw + 0.4, h: pd + 0.4, x: px, y: roofY + 1.9, z: pz, rx: -Math.PI / 2, uv: 0.5 });
  }
  // جرار وحشيش على السطح
  for (let i = 0; i < 2 + Math.floor(rnd() * 2); i++) {
    const px = cx + (rnd() - 0.5) * (w - 1), pz = cz + (rnd() - 0.5) * (d - 1);
    b.cyl('clay', { rt: 0.22, rb: 0.16, h: 0.42, seg: 8, x: px, y: roofY + 0.21, z: pz, uv: 0.7 });
  }
  // قعدة على السطح
  if (rnd() > 0.6) {
    b.box('carpet', { w: 1.8, h: 0.06, d: 1.4, x: cx + (rnd() - 0.5) * w * 0.4, y: roofY + 0.05, z: cz + (rnd() - 0.5) * d * 0.4, uv: 0.2 });
  }

  // ---------- حوالين البيت ----------
  // جرار عند الباب
  if (rnd() > 0.5) {
    const p = wallPoint(doorW * 0.9, 0.45);
    b.cyl('clay', { rt: 0.26, rb: 0.19, h: 0.52, seg: 9, x: p.x, y: 0.26, z: p.z, uv: 0.7 });
  }
  // حبل غسيل
  if (rnd() > 0.62) {
    const a = wallPoint(-w * 0.35, 0.6), c = wallPoint(w * 0.35, 0.6);
    const y = h - 1.5;
    const midX = (a.x + c.x) / 2, midZ = (a.z + c.z) / 2;
    const len = Math.hypot(c.x - a.x, c.z - a.z);
    const ang = Math.atan2(c.z - a.z, c.x - a.x);
    b.box('clothCream', { w: len, h: 0.02, d: 0.02, x: midX, y, z: midZ, ry: -ang, uv: 0.5 });
    for (let i = 0; i < 3; i++) {
      const t = (i + 1) / 4;
      b.plane(i % 2 ? 'awningRed' : 'awningBlue', {
        w: 0.7, h: 0.85, x: a.x + (c.x - a.x) * t, y: y - 0.45, z: a.z + (c.z - a.z) * t, ry: -ang, uv: 0.6,
      });
    }
  }
  // فانوس على الواجهة
  if (rnd() > 0.55) {
    const p = wallPoint(-doorW * 1.2, 0.18);
    addLantern(b, p.x, h * 0.55, p.z, { scale: 0.6 });
  }

  if (rnd() > 0.55) {
    const p0 = wallPoint(0, 0.1);
    b.box('tile', { w: w * 0.92, h: 0.55, d: 0.14, x: p0.x, y: h - 0.9, z: p0.z, ry: dir.ry, uv: 0.8 });
  }

  // ---------- غرفة على السطح ----------
  if (rnd() > 0.5 && w > 7.5 && d > 7.5) {
    const rw = w * 0.42, rd = d * 0.42;
    const rx = x0 + 0.2 + rw / 2 + (rnd() > 0.5 ? 0 : w - rw - 0.4);
    const rz = z0 + 0.2 + rd / 2 + (rnd() > 0.5 ? 0 : d - rd - 0.4);
    const rh = 2.2 + rnd() * 1.4;
    b.box(wall, { w: rw, h: rh, d: rd, x: rx, y: roofY + rh / 2, z: rz, uv: 0.45 });
    b.box('stoneDark', { w: rw + 0.32, h: 0.22, d: rd + 0.32, x: rx, y: roofY + rh + 0.11, z: rz, uv: 0.45 });
    b.box('woodDark', { w: 0.7, h: 1.0, d: 0.1, x: rx, y: roofY + rh * 0.55, z: rz + rd / 2 + 0.02, uv: 0.8 });
    b.box('lattice', { w: 0.62, h: 0.9, d: 0.05, x: rx, y: roofY + rh * 0.55, z: rz + rd / 2 + 0.07, uv: 1.0 });
  }

  // ---------- مظلة دكان على الشارع ----------
  if (rnd() > 0.48) {
    const aw = Math.min(w * 0.62, 4.4);
    const p = wallPoint(0, 0.75);
    const matAw = ['awningRed', 'awningGreen', 'awningBlue', 'awningCream', 'awningGold'][Math.floor(rnd() * 5)];
    b.plane(matAw, { w: aw, h: 2.0, x: p.x, y: 3.0, z: p.z, rx: -Math.PI / 2 + 0.34, ry: dir.ry, uv: 0.5 });
    // شراشيب
    for (let i = 0; i < 5; i++) {
      const u = (i - 2) * (aw / 5);
      const q = wallPoint(u, 1.62);
      b.plane(matAw, { w: 0.14, h: 0.34, x: q.x, y: 2.4, z: q.z, ry: dir.ry, uv: 0.6 });
    }
    // عمودين
    [-1, 1].forEach((sgn) => {
      const q = wallPoint(sgn * aw * 0.44, 1.5);
      b.box('woodDark', { w: 0.1, h: 2.35, d: 0.1, x: q.x, y: 1.18, z: q.z, uv: 0.8 });
    });
    // طاولة/صندوق تحت المظلة
    const t = wallPoint(-aw * 0.22, 0.9);
    b.box('wood', { w: aw * 0.34, h: 0.85, d: 0.65, x: t.x, y: 0.42, z: t.z, ry: dir.ry, uv: 0.8 });
    const t2 = wallPoint(aw * 0.24, 0.95);
    b.cyl('clay', { rt: 0.2, rb: 0.15, h: 0.42, seg: 8, x: t2.x, y: 0.21, z: t2.z, uv: 0.7 });
    // لوحة معلقة
    const sg = wallPoint(aw * 0.34, 0.22);
    b.box('woodDark', { w: 0.9, h: 0.4, d: 0.06, x: sg.x, y: 2.9, z: sg.z, ry: dir.ry, uv: 0.9 });
    b.box('goldDull', { w: 0.7, h: 0.07, d: 0.08, x: sg.x, y: 2.9, z: sg.z, ry: dir.ry, uv: 0.9 });
  }

  colliders.push({ minX: x0 - 0.1, maxX: x0 + w + 0.1, minZ: z0 - 0.1, maxZ: z0 + d + 0.1 });
  return { colliders, height: h };
}
