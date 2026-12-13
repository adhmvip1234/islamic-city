// props.js — سور المدينة وأبوابها، نافورة الساحة، البير، أعمدة النور، عربات، شمسيات
import * as THREE from 'three';
import { M4, archWall, domeGeo, crescentGeo, addLantern } from './geom.js';

// ---------- سور المدينة ----------
export function buildCityWalls(b, { half = 92, height = 9, thickness = 3.2, gateW = 13 } = {}) {
  const colliders = [];
  const seg = (x1, z1, x2, z2) => {
    const cx = (x1 + x2) / 2, cz = (z1 + z2) / 2;
    const w = Math.abs(x2 - x1) + thickness, d = Math.abs(z2 - z1) + thickness;
    b.box('stone', { w, h: height, d, x: cx, y: height / 2, z: cz, uv: 0.22 });
    // شرفات
    const along = w > d ? w : d;
    const n = Math.floor(along / 2.4);
    for (let i = 0; i < n; i++) {
      const t = -along / 2 + (i + 0.5) * (along / n);
      const px = w > d ? cx + t : cx;
      const pz = w > d ? cz : cz + t;
      b.box('stone', { w: 0.9, h: 1.0, d: 0.9, x: px, y: height + 0.5, z: pz, uv: 0.4 });
    }
    colliders.push({
      minX: Math.min(x1, x2) - thickness / 2, maxX: Math.max(x1, x2) + thickness / 2,
      minZ: Math.min(z1, z2) - thickness / 2, maxZ: Math.max(z1, z2) + thickness / 2,
    });
  };

  // أربع جهات مع فتحات الأبواب في نص كل ضلع
  const sides = [
    { fixed: -half, axis: 'z' }, { fixed: half, axis: 'z' },
    { fixed: -half, axis: 'x' }, { fixed: half, axis: 'x' },
  ];
  sides.forEach(({ fixed, axis }) => {
    const g0 = -gateW / 2, g1 = gateW / 2;
    if (axis === 'z') {
      seg(-half, fixed, g0, fixed);
      seg(g1, fixed, half, fixed);
    } else {
      seg(fixed, -half, fixed, g0);
      seg(fixed, g1, fixed, half);
    }
  });

  // بوابات: برجان + قوس علوي
  const gates = [
    { x: 0, z: -half, ry: 0 }, { x: 0, z: half, ry: Math.PI },
    { x: -half, z: 0, ry: Math.PI / 2 }, { x: half, z: 0, ry: -Math.PI / 2 },
  ];
  gates.forEach((g) => {
    const T = 5.2, TH = height + 3.5;
    [-1, 1].forEach((s) => {
      const off = (gateW / 2 + T / 2 - 0.6) * s;
      const px = g.x + (g.ry === 0 || Math.abs(g.ry) === Math.PI ? off : 0);
      const pz = g.z + (Math.abs(g.ry) === Math.PI / 2 ? off : 0);
      b.cyl('stone', { rt: T / 2, rb: T / 2 + 0.35, h: TH, seg: 12, x: px, y: TH / 2, z: pz, uv: 0.3 });
      b.cyl('stoneDark', { rt: T / 2 + 0.5, rb: T / 2 + 0.5, h: 0.5, seg: 12, x: px, y: TH + 0.25, z: pz, uv: 0.4 });
      // شرفات البرج
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        b.box('stone', { w: 0.6, h: 0.8, d: 0.6, x: px + Math.cos(a) * (T / 2 + 0.2), y: TH + 0.9, z: pz + Math.sin(a) * (T / 2 + 0.2), uv: 0.5 });
      }
      b.add('domeGreen', domeGeo(T * 0.44, 14, 1.1), M4(px, TH + 0.5, pz));
      b.add('gold', crescentGeo(0.4, 0.07), M4(px, TH + T * 0.44 * 1.1 + 0.8, pz, 0, 0, Math.PI * 0.5));
      colliders.push({ type: 'circle', x: px, z: pz, r: T / 2 + 0.4 });
    });
    // قوس البوابة
    const px = g.x, pz = g.z;
    b.add('stone', archWall(gateW, TH * 0.72, thickness + 0.6, [{ x: 0, w: gateW - 1.6, h: TH * 0.55, baseY: 0 }], { uv: 0.3 }),
      M4(px, 0, pz, g.ry));
    // مصراعين خشب مفتوحين للخارج
    [-1, 1].forEach((sgn) => {
      const ang = sgn * 1.5;
      const off = gateW * 0.5;
      const dx = Math.cos(g.ry) * sgn * off;
      const dz = -Math.sin(g.ry) * sgn * off;
      b.box('woodDark', {
        w: 0.35, h: TH * 0.5, d: gateW * 0.5,
        x: px + dx + Math.cos(g.ry) * 0.9 * Math.sign(sgn),
        y: TH * 0.25,
        z: pz + dz - Math.sin(g.ry) * 0.9 * Math.sign(sgn),
        ry: g.ry + ang * 0.5, uv: 0.8,
      });
    });
    b.box('tile', { w: gateW + 1.2, h: 1.1, d: thickness + 1.0, x: px, y: TH * 0.72 + 0.55, z: pz, ry: g.ry, uv: 0.6 });
  });

  return { colliders };
}

// ---------- نافورة الساحة الكبيرة ----------
export function addPlazaFountain(b, x = 0, z = 0) {
  const colliders = [];
  // حوض مثمن
  b.cyl('marble', { rt: 4.6, rb: 4.9, h: 0.95, seg: 8, x, y: 0.47, z, uv: 0.35 });
  b.cyl('tile', { rt: 4.62, rb: 4.62, h: 0.3, seg: 8, x, y: 0.98, z, uv: 0.9 });
  b.cyl('water', { rt: 4.3, rb: 4.3, h: 0.14, seg: 8, x, y: 0.9, z, uv: 0.4 });
  // قاعدة ومدرّجات
  b.cyl('marble', { rt: 1.5, rb: 1.9, h: 0.5, seg: 8, x, y: 1.2, z, uv: 0.4 });
  b.cyl('marble', { rt: 0.55, rb: 0.8, h: 1.6, seg: 8, x, y: 2.2, z, uv: 0.5 });
  b.cyl('tile', { rt: 1.15, rb: 0.75, h: 0.35, seg: 8, x, y: 3.1, z, uv: 0.9 });
  b.add('domeGreen', domeGeo(0.85, 12, 1.35), M4(x, 3.25, z));
  b.add('gold', crescentGeo(0.28, 0.05), M4(x, 4.45, z, 0, 0, Math.PI * 0.5));
  // مياه نازلة من الطبق
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.cyl('water', {
      rt: 0.05, rb: 0.08, h: 1.1, seg: 5,
      x: x + Math.cos(a) * 1.0, y: 2.6, z: z + Math.sin(a) * 1.0, uv: 0.5,
    });
  }
  // دكة حوالين الحوض
  b.cyl('marble', { rt: 5.6, rb: 5.7, h: 0.42, seg: 8, x, y: 0.21, z, uv: 0.4 });
  colliders.push({ type: 'circle', x, z, r: 5.75 });
  return { colliders };
}

// ---------- بير ----------
export function addWell(b, x, z) {
  b.cyl('stone', { rt: 1.25, rb: 1.35, h: 1.1, seg: 12, x, y: 0.55, z, uv: 0.6 });
  b.cyl('water', { rt: 1.0, rb: 1.0, h: 0.1, seg: 12, x, y: 1.02, z, uv: 0.7 });
  b.cyl('stoneDark', { rt: 1.3, rb: 1.3, h: 0.16, seg: 12, x, y: 1.14, z, uv: 0.6 });
  [-1, 1].forEach((s) => {
    b.box('woodDark', { w: 0.16, h: 2.4, d: 0.16, x: x + s * 1.15, y: 1.2, z, uv: 0.8 });
  });
  b.box('woodDark', { w: 2.5, h: 0.16, d: 0.16, x, y: 2.4, z, uv: 0.8 });
  b.cyl('wood', { rt: 0.12, rb: 0.12, h: 2.3, seg: 8, x, y: 2.25, z, rz: Math.PI / 2, uv: 0.8 });
  b.cyl('clothCream', { rt: 0.02, rb: 0.02, h: 0.9, seg: 4, x, y: 1.85, z, uv: 0.5 });
  b.cyl('wood', { rt: 0.2, rb: 0.16, h: 0.3, seg: 8, x, y: 1.35, z, uv: 0.8 });
  return { colliders: [{ type: 'circle', x, z, r: 1.5 }] };
}

// ---------- عمود نور ----------
export function addLamppost(b, x, z) {
  b.cyl('woodDark', { rt: 0.09, rb: 0.13, h: 3.4, seg: 6, x, y: 1.7, z, uv: 0.8 });
  b.box('woodDark', { w: 0.7, h: 0.09, d: 0.09, x, y: 3.35, z, uv: 0.8 });
  addLantern(b, x + 0.3, 2.85, z, { scale: 0.85 });
  b.cyl('stone', { rt: 0.2, rb: 0.26, h: 0.22, seg: 8, x, y: 0.11, z, uv: 0.7 });
  return { colliders: [{ type: 'circle', x, z, r: 0.28 }] };
}

// ---------- عربة ----------
export function addCart(b, x, z, ry = 0) {
  const c = Math.cos(ry), s = Math.sin(ry);
  b.box('wood', { w: 1.8, h: 0.16, d: 1.0, x, y: 0.78, z, ry, uv: 0.8 });
  b.box('wood', { w: 1.8, h: 0.45, d: 0.1, x: x - s * 0.45, y: 1.0, z: z - c * 0.45, ry, uv: 0.8 });
  b.box('wood', { w: 1.8, h: 0.45, d: 0.1, x: x + s * 0.45, y: 1.0, z: z + c * 0.45, ry, uv: 0.8 });
  [-0.7, 0.7].forEach((o) => {
    b.cyl('woodDark', { rt: 0.5, rb: 0.5, h: 0.12, seg: 12, x: x + c * o, y: 0.5, z: z - s * o, rz: Math.PI / 2, ry, uv: 0.7 });
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      b.box('woodDark', { w: 0.06, h: 0.9, d: 0.06, x: x + c * o, y: 0.5, z: z - s * o, ry: ry + a, uv: 0.8 });
    }
  });
  b.box('woodDark', { w: 0.9, h: 0.1, d: 0.1, x: x - c * 1.15, y: 0.78, z: z + s * 1.15, ry, uv: 0.8 });
  // بضاعة
  for (let i = 0; i < 4; i++) {
    b.cyl('clay', { rt: 0.18, rb: 0.14, h: 0.34, seg: 8, x: x + c * (-0.5 + i * 0.35), y: 1.03, z: z - s * (-0.5 + i * 0.35), uv: 0.7 });
  }
  return { colliders: [{ type: 'circle', x, z, r: 1.2 }] };
}

// ---------- شمسية سوق ----------
export function addUmbrella(b, x, z, ry = 0, mat = 'awningCream') {
  b.cyl('woodDark', { rt: 0.08, rb: 0.1, h: 2.9, seg: 6, x, y: 1.45, z, uv: 0.8 });
  const cone = new THREE.ConeGeometry(2.0, 0.85, 8, 1, true);
  b.add(mat, cone, M4(x, 2.95, z, ry));
  b.cyl('goldDull', { rt: 0.06, rb: 0.06, h: 0.3, seg: 6, x, y: 3.5, z, uv: 0.6 });
  return { colliders: [{ type: 'circle', x, z, r: 0.3 }] };
}
