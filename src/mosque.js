// mosque.js — الجامع: قبة خضراء على رقبة، مأذنتان، صحن وأروقة بأقواس، محراب ومنبر، ثريا وفوانيس
import * as THREE from 'three';
import { M4, archWall, domeGeo, crescentGeo, addMinaret, addLantern } from './geom.js';

export function buildMosque(b, opts = {}) {
  const colliders = [];
  const anchors = {};
  const H = { x0: -17, x1: 17, z0: -64, z1: -40, h: 9 };
  const cx = 0, cz = (H.z0 + H.z1) / 2;

  const solid = (minX, maxX, minZ, maxZ) => colliders.push({ minX, maxX, minZ, maxZ });

  // ---------- أرضية الجامع والصحن ----------
  b.plane('marble', { w: 36, h: 46, x: 0, y: 0.02, z: -43, rx: -Math.PI / 2, uv: 0.28 });
  b.plane('paving', { w: 40, h: 22, x: 0, y: 0.015, z: -31, rx: -Math.PI / 2, uv: 0.35 });

  // ---------- حوائط قاعة الصلاة ----------
  // الحيط الأمامي (في وش الساحة) بباب الجامع وشبابيك
  b.add('stone', archWall(34, H.h, 0.9, [
    { x: 0, w: 6.2, h: 7.4, baseY: 0 },
    { x: -10.5, w: 2.4, h: 4.6, baseY: 3.0 },
    { x: 10.5, w: 2.4, h: 4.6, baseY: 3.0 },
  ], { uv: 0.36 }), M4(0, 0, H.z1));
  solid(-17.6, -3.1, H.z1 - 0.5, H.z1 + 0.5);
  solid(3.1, 17.6, H.z1 - 0.5, H.z1 + 0.5);

  // الحيط الخلفي (ناحية القبلة)
  b.box('stone', { w: 34.8, h: H.h, d: 0.9, x: 0, y: H.h / 2, z: H.z0 + 0.45, uv: 0.36 });
  solid(-17.6, 17.6, H.z0 - 0.1, H.z0 + 0.95);

  // الحوائط الجانبية بشبابيك مقوّسة
  const sideArches = [
    { x: -7.5, w: 2.2, h: 4.4, baseY: 3.2 },
    { x: 0, w: 2.2, h: 4.4, baseY: 3.2 },
    { x: 7.5, w: 2.2, h: 4.4, baseY: 3.2 },
  ];
  b.add('stone', archWall(24, H.h, 0.9, sideArches, { uv: 0.36 }), M4(H.x0, 0, cz, Math.PI / 2));
  b.add('stone', archWall(24, H.h, 0.9, sideArches, { uv: 0.36 }), M4(H.x1, 0, cz, Math.PI / 2));
  solid(H.x0 - 0.5, H.x0 + 0.5, H.z0, H.z1);
  solid(H.x1 - 0.5, H.x1 + 0.5, H.z0, H.z1);

  // شريط بلاط زخرفي حوالين الحوائط من برة
  const bandY = 6.6;
  b.box('tile', { w: 35.2, h: 1.0, d: 0.18, x: 0, y: bandY, z: H.z1 + 0.5, uv: 0.5 });
  b.box('tile', { w: 35.2, h: 1.0, d: 0.18, x: 0, y: bandY, z: H.z0 - 0.1, uv: 0.5 });
  b.box('tile', { w: 0.18, h: 1.0, d: 24.4, x: H.x0 - 0.5, y: bandY, z: cz, uv: 0.5 });
  b.box('tile', { w: 0.18, h: 1.0, d: 24.4, x: H.x1 + 0.5, y: bandY, z: cz, uv: 0.5 });

  // ---------- سقف القاعة ----------
  b.box('stoneDark', { w: 35.4, h: 0.8, d: 25.4, x: 0, y: H.h + 0.4, z: cz, uv: 0.3 });
  // شرفات السطح (زخرفة)
  for (let i = 0; i < 28; i++) {
    const t = -17.2 + i * 1.28;
    b.box('stone', { w: 0.5, h: 0.85, d: 0.5, x: t, y: H.h + 1.2, z: H.z1 + 0.2, uv: 0.5 });
    b.box('stone', { w: 0.5, h: 0.85, d: 0.5, x: t, y: H.h + 1.2, z: H.z0 - 0.2, uv: 0.5 });
  }
  for (let i = 0; i < 20; i++) {
    const t = -12.2 + i * 1.28;
    b.box('stone', { w: 0.5, h: 0.85, d: 0.5, x: -17.4, y: H.h + 1.2, z: cz + t, uv: 0.5 });
    b.box('stone', { w: 0.5, h: 0.85, d: 0.5, x: 17.4, y: H.h + 1.2, z: cz + t, uv: 0.5 });
  }

  // ---------- الرقبة والقبة ----------
  const drumY = H.h + 0.8;
  b.cyl('stone', { rt: 9.5, rb: 9.7, h: 2.8, seg: 24, x: cx, y: drumY + 1.4, z: cz, uv: 0.45 });
  b.cyl('tile', { rt: 9.62, rb: 9.62, h: 0.9, seg: 24, x: cx, y: drumY + 1.0, z: cz, uv: 0.9 });
  // شبابيك الرقبة
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    b.box('glassDark', {
      w: 0.9, h: 1.3, d: 0.2,
      x: cx + Math.cos(a) * 9.55, y: drumY + 1.9, z: cz + Math.sin(a) * 9.55, ry: -a, uv: 0.5,
    });
  }
  // القبة الخضراء
  b.add('domeGreen', domeGeo(9.9, 26, 1.12), M4(cx, drumY + 2.75, cz));
  b.cyl('gold', { rt: 9.95, rb: 9.95, h: 0.35, seg: 26, x: cx, y: drumY + 2.9, z: cz, uv: 0.5 });
  // أضلاع القبة
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rib = new THREE.TorusGeometry(9.9, 0.11, 5, 22, Math.PI / 2);
    b.add('goldDull', rib, M4(cx, drumY + 2.75, cz, a, 0, Math.PI / 2));
  }
  // طرة القبة (هلال ذهبي)
  const apex = drumY + 2.75 + 9.9 * 1.12;
  b.cyl('gold', { rt: 0.55, rb: 0.75, h: 0.7, seg: 8, x: cx, y: apex - 0.1, z: cz, uv: 0.5 });
  b.add('gold', new THREE.SphereGeometry(0.55, 12, 10), M4(cx, apex + 0.7, cz));
  b.add('gold', crescentGeo(0.85, 0.13), M4(cx, apex + 1.85, cz, 0, 0, Math.PI * 0.5));
  anchors.domeApex = new THREE.Vector3(cx, apex + 2.4, cz);

  // قباب صغيرة على الأركان
  [[-14, H.z1 - 4], [14, H.z1 - 4], [-14, H.z0 + 4], [14, H.z0 + 4]].forEach(([sx, sz]) => {
    b.cyl('stone', { rt: 2.0, rb: 2.1, h: 1.2, seg: 12, x: sx, y: H.h + 1.4, z: sz, uv: 0.5 });
    b.add('domeGreen', domeGeo(2.2, 14, 1.0), M4(sx, H.h + 2.0, sz));
    b.add('gold', crescentGeo(0.3, 0.05), M4(sx, H.h + 4.4, sz, 0, 0, Math.PI * 0.5));
  });

  // ---------- المدخل (الإيوان) ----------
  const pz = H.z1 + 0.9;
  b.add('stone', archWall(11, 10.4, 1.5, [{ x: 0, w: 6.2, h: 7.6, baseY: 0 }], { uv: 0.4 }), M4(0, 0, pz));
  b.box('tile', { w: 11.4, h: 1.1, d: 1.7, x: 0, y: 8.9, z: pz, uv: 0.7 });
  b.box('stone', { w: 12.2, h: 0.5, d: 2.1, x: 0, y: 10.5, z: pz, uv: 0.4 });
  // درج المدخل
  for (let i = 0; i < 3; i++) {
    b.box('marble', { w: 11 - i * 0.6, h: 0.16, d: 0.9 + i * 0.5, x: 0, y: 0.08 + i * 0.16, z: pz + 1.1 + i * 0.45, uv: 0.5 });
  }
  solid(-5.6, -3.0, pz - 0.8, pz + 0.8);
  solid(3.0, 5.6, pz - 0.8, pz + 0.8);

  // مصراعين خشب مفتوحين
  [-1, 1].forEach((s) => {
    const hingeX = s * 3.0;
    const ang = s * 1.15;
    b.box('woodDark', {
      w: 3.0, h: 6.6, d: 0.16,
      x: hingeX + Math.sin(ang) * 1.5 * s, y: 3.3, z: H.z1 - 0.2 - Math.cos(ang) * 1.5,
      ry: ang, uv: 0.9,
    });
    for (let i = 0; i < 5; i++) {
      for (let j = 0; j < 3; j++) {
        b.add('brass', new THREE.SphereGeometry(0.055, 6, 5), M4(
          hingeX + Math.sin(ang) * (0.4 + i * 0.55) * s, 0.8 + j * 2.1, H.z1 - 0.2 - Math.cos(ang) * (0.4 + i * 0.55),
        ));
      }
    }
  });

  // ---------- جوه القاعة: محراب، منبر، سجاد، فوانيس ----------
  // المحراب
  b.add('stone', archWall(4.6, 5.6, 0.5, [{ x: 0, w: 2.5, h: 4.2, baseY: 0.2 }], { uv: 0.5 }),
    M4(0, 0, H.z0 + 1.0));
  b.box('glassDark', { w: 2.5, h: 4.2, d: 0.1, x: 0, y: 2.2, z: H.z0 + 0.78, uv: 0.5 });
  b.box('gold', { w: 2.9, h: 0.14, d: 0.16, x: 0, y: 4.5, z: H.z0 + 1.28, uv: 0.5 });
  b.box('gold', { w: 0.16, h: 4.3, d: 0.16, x: -1.35, y: 2.2, z: H.z0 + 1.28, uv: 0.5 });
  b.box('gold', { w: 0.16, h: 4.3, d: 0.16, x: 1.35, y: 2.2, z: H.z0 + 1.28, uv: 0.5 });
  // المنبر
  for (let i = 0; i < 5; i++) {
    b.box('wood', { w: 2.2, h: 0.35, d: 0.7, x: 5.2, y: 0.4 + i * 0.35, z: H.z0 + 4.5 + i * 0.7, uv: 0.9 });
  }
  b.box('woodDark', { w: 2.4, h: 1.2, d: 1.6, x: 5.2, y: 2.6, z: H.z0 + 3.2, uv: 0.8 });
  // أعمدة داخلية
  [[-8.5, -58], [8.5, -58], [-8.5, -52], [8.5, -52], [-8.5, -46], [8.5, -46]].forEach(([sx, sz]) => {
    b.cyl('marble', { rt: 0.45, rb: 0.52, h: 8.6, seg: 10, x: sx, y: 4.3, z: sz, uv: 0.5 });
    b.box('goldDull', { w: 1.3, h: 0.25, d: 1.3, x: sx, y: 8.6, z: sz, uv: 0.5 });
    b.box('goldDull', { w: 1.2, h: 0.3, d: 1.2, x: sx, y: 0.15, z: sz, uv: 0.5 });
    b.add('stoneDark', archWall(3.6, 1.6, 0.4, [], { uv: 0.5 }), M4(sx, 8.6, sz, Math.PI / 2));
  });
  // سجاد الصلاة
  b.plane('carpet', { w: 28, h: 18, x: 0, y: 0.07, z: cz, rx: -Math.PI / 2, uv: 0.12 });
  // القبة من جوه
  b.add('domeInner', domeGeo(8.2, 20, 0.9), M4(cx, H.h - 0.2, cz));
  // ثريا وفوانيس
  b.cyl('brass', { rt: 0.06, rb: 0.06, h: 3.2, seg: 4, x: cx, y: 7.4, z: cz, uv: 0.5 });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    addLantern(b, cx + Math.cos(a) * 1.9, 5.1, cz + Math.sin(a) * 1.9, { scale: 0.85, chain: 0.7 });
  }
  addLantern(b, cx, 4.6, cz, { scale: 1.35, chain: 1.2 });
  [[-12, -46], [12, -46], [-12, -58], [12, -58]].forEach(([sx, sz]) => addLantern(b, sx, 5.4, sz, { scale: 0.9, chain: 2.4 }));

  // ---------- الصحن والأروقة ----------
  const aH = 6.6;
  const arcadeSpec = (len, count, spacing) => {
    const arches = [];
    for (let i = 0; i < count; i++) arches.push({ x: (i - (count - 1) / 2) * spacing, w: 2.9, h: 4.5, baseY: 0.7 });
    return arches;
  };
  // رواق يمين وشمال
  b.add('stone', archWall(18, aH, 0.55, arcadeSpec(18, 4, 4.3), { uv: 0.4 }), M4(-15.6, 0, -31, Math.PI / 2));
  b.add('stone', archWall(18, aH, 0.55, arcadeSpec(18, 4, 4.3), { uv: 0.4 }), M4(15.6, 0, -31, Math.PI / 2));
  // رواق أمامي (باب الصحن في النص)
  b.add('stone', archWall(34, aH, 0.55, arcadeSpec(34, 8, 4.0), { uv: 0.4 }), M4(0, 0, -23.4));
  // أسقف الأروقة
  b.box('stoneDark', { w: 3.4, h: 0.45, d: 18.6, x: -15.4, y: aH + 0.22, z: -31, uv: 0.3 });
  b.box('stoneDark', { w: 3.4, h: 0.45, d: 18.6, x: 15.4, y: aH + 0.22, z: -31, uv: 0.3 });
  b.box('stoneDark', { w: 34.6, h: 0.45, d: 3.4, x: 0, y: aH + 0.22, z: -23.4, uv: 0.3 });
  // بلاط الرواق
  b.box('tile', { w: 0.2, h: 0.7, d: 18.4, x: -13.8, y: aH - 0.6, z: -31, uv: 0.7 });
  b.box('tile', { w: 0.2, h: 0.7, d: 18.4, x: 13.8, y: aH - 0.6, z: -31, uv: 0.7 });
  b.box('tile', { w: 34.2, h: 0.7, d: 0.2, x: 0, y: aH - 0.6, z: -21.8, uv: 0.7 });
  // أعمدة الأروقة
  for (let i = 0; i < 4; i++) {
    const z = -38.2 + i * 4.3;
    [-13.9, 13.9].forEach((sx) => {
      b.cyl('marble', { rt: 0.3, rb: 0.34, h: aH - 0.9, seg: 8, x: sx, y: (aH - 0.9) / 2, z, uv: 0.5 });
      b.box('goldDull', { w: 0.85, h: 0.2, d: 0.85, x: sx, y: aH - 0.9, z, uv: 0.5 });
    });
  }
  for (let i = 0; i < 8; i++) {
    const x = -13.65 + i * 3.9;
    if (Math.abs(x) < 2.6) continue;
    b.cyl('marble', { rt: 0.3, rb: 0.34, h: aH - 0.9, seg: 8, x, y: (aH - 0.9) / 2, z: -21.9, uv: 0.5 });
    b.box('goldDull', { w: 0.85, h: 0.2, d: 0.85, x, y: aH - 0.9, z: -21.9, uv: 0.5 });
  }
  // عوائق أعمدة الأروقة الجانبية
  for (let i = 0; i < 4; i++) {
    const z = -38.2 + i * 4.3;
    [-13.9, 13.9].forEach((sx) => colliders.push({ type: 'circle', x: sx, z, r: 0.45 }));
  }
  for (let i = 0; i < 8; i++) {
    const x = -13.65 + i * 3.9;
    if (Math.abs(x) < 2.6) continue;
    colliders.push({ type: 'circle', x, z: -21.9, r: 0.45 });
  }

  // ---------- الميضأة (نافورة الصحن) ----------
  const fz = -31;
  b.cyl('marble', { rt: 2.7, rb: 2.9, h: 0.85, seg: 8, x: 0, y: 0.42, z: fz, uv: 0.5 });
  b.cyl('gold', { rt: 2.75, rb: 2.75, h: 0.1, seg: 8, x: 0, y: 0.88, z: fz, uv: 0.5 });
  b.cyl('water', { rt: 2.5, rb: 2.5, h: 0.1, seg: 8, x: 0, y: 0.8, z: fz, uv: 0.6 });
  b.cyl('marble', { rt: 0.42, rb: 0.55, h: 1.9, seg: 8, x: 0, y: 1.5, z: fz, uv: 0.5 });
  b.add('domeGreen', domeGeo(0.75, 12, 1.2), M4(0, 2.45, fz));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    b.cyl('brass', { rt: 0.05, rb: 0.05, h: 0.35, seg: 5, x: Math.cos(a) * 2.2, y: 0.95, z: fz + Math.sin(a) * 2.2, uv: 0.5 });
  }
  colliders.push({ type: 'circle', x: 0, z: fz, r: 2.95 });

  // ---------- المآذن ----------
  addMinaret(b, -17.8, H.z1 - 1.5, 32, { baseW: 3.2, capMat: 'gold' });
  addMinaret(b, 17.8, H.z1 - 1.5, 32, { baseW: 3.2, capMat: 'gold' });
  solid(-19.6, -16.0, H.z1 - 3.3, H.z1 + 0.3);
  solid(16.0, 19.6, H.z1 - 3.3, H.z1 + 0.3);

  // ---------- فوانيس على واجهة الجامع ----------
  [-13, -8, 8, 13].forEach((sx) => addLantern(b, sx, 5.2, H.z1 + 0.85, { scale: 0.8, chain: 0.5 }));
  addLantern(b, -6.5, 5.6, -23.0, { scale: 0.8, chain: 0.5 });
  addLantern(b, 6.5, 5.6, -23.0, { scale: 0.8, chain: 0.5 });

  anchors.door = new THREE.Vector3(0, 0, H.z1 + 2.2);
  anchors.courtyard = new THREE.Vector3(0, 0, -31);
  anchors.front = new THREE.Vector3(0, 0, -20);
  return { colliders, anchors };
}
