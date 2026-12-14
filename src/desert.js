// desert.js — هضبة الجيزة: الأهرامات وأبو الهول والطريق الصحراوي والكثبان
import * as THREE from 'three';
import { Builder, M4, addPalm, addTree } from './geom.js';

export function buildDesert({ mat, quality }) {
  const b = new Builder();
  const colliders = [];
  const landmarks = {};

  // ---------- الأرض الرملية ----------
  b.plane('ground', { w: 760, h: 760, x: -120, y: -0.30, z: 0, rx: -Math.PI / 2, uv: 0.03 });

  // ---------- الطريق الصحراوي من البوابة الغربية للهضبة ----------
  const roadZ = 0;
  b.plane('paving', { w: 150, h: 15, x: -166, y: 0.015, z: roadZ, rx: -Math.PI / 2, uv: 0.28 });
  // خطوط الطريق
  for (let x = -240; x < -92; x += 9) {
    b.box('clothCream', { w: 4.5, h: 0.03, d: 0.35, x, y: 0.04, z: roadZ, uv: 0.5 });
  }
  // حواجز رملية على الجناب
  for (let x = -238; x < -92; x += 6.5) {
    [1, -1].forEach((s) => {
      const g = new THREE.SphereGeometry(1.5 + Math.random() * 1.4, 6, 4);
      g.scale(1.4, 0.5, 1);
      b.add('ground', g, M4(x + Math.random(), -0.2, roadZ + s * (9 + Math.random() * 2)));
    });
  }

  // ---------- الأهرامات ----------
  function pyramid(x, z, base, height, { cap = false, rot = 0.0 } = {}) {
    const r = base / Math.SQRT2;
    const g = new THREE.ConeGeometry(r, height, 4, 1, false);
    g.rotateY(Math.PI / 4 + rot);
    // تكبير الـ UV عشان البلوكات تبان
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * base * 0.35, uv.getY(i) * height * 0.35);
    g.computeVertexNormals();
    b.add('stone', g, M4(x, height / 2 - 0.5, z));
    // قاعدة حجرية
    b.box('stoneDark', { w: base * 1.06, h: 1.2, d: base * 1.06, x, y: 0.3, z, ry: rot, uv: 0.12 });
    if (cap) {
      // كسوة الحجر الجيري في القمة (زي هرم خفرع)
      const ch = height * 0.16;
      const cg = new THREE.ConeGeometry(r * 0.16, ch, 4, 1, false);
      cg.rotateY(Math.PI / 4 + rot);
      b.add('marble', cg, M4(x, height - ch / 2 - 0.5, z));
    }
    // مدخل
    b.box('glassDark', { w: 3, h: 4, d: 3, x: x + base * 0.18, y: 2, z: z + base * 0.28, ry: rot, uv: 0.5 });
    colliders.push({ type: 'circle', x, z, r: base * 0.55 });
    return { x, z, base, height };
  }

  landmarks.khufu = pyramid(-232, -6, 104, 66, { rot: 0.06 });
  landmarks.khafre = pyramid(-296, -86, 86, 56, { cap: true, rot: -0.1 });
  landmarks.menkaure = pyramid(-206, 78, 56, 36, { rot: 0.14 });

  // ---------- أبو الهول ----------
  const sx = -158, sz = 30, sry = -Math.PI / 2 + 0.06;
  const sand = new THREE.MeshStandardMaterial({ color: 0xd9c39a, roughness: 0.92, metalness: 0.02 });
  const sandDark = new THREE.MeshStandardMaterial({ color: 0xc2a97e, roughness: 0.95, metalness: 0.02 });
  // جسم أسد ممدد
  const body = new THREE.SphereGeometry(1, 14, 10);
  body.scale(11.5, 4.2, 4.6);
  b.add('sphinxBody', body, M4(sx, 4.6, sz, sry));
  // صدر عالي
  const chest = new THREE.SphereGeometry(1, 12, 9);
  chest.scale(3.9, 5.2, 4.2);
  b.add('sphinxBody', chest, M4(sx + Math.cos(sry) * 6.6, 5.6, sz + Math.sin(sry) * 6.6, sry));
  // الأرجل الأمامية ممددة
  [-1, 1].forEach((sd) => {
    b.box('sphinxDark', { w: 11, h: 2.4, d: 2.6, x: sx + Math.cos(sry) * 9.5, y: 1.2, z: sz + Math.sin(sry) * 9.5 + sd * 2.8, ry: sry, uv: 0.3 });
    b.box('sphinxDark', { w: 3.6, h: 1.5, d: 3.0, x: sx + Math.cos(sry) * 15.2, y: 0.75, z: sz + Math.sin(sry) * 15.2 + sd * 2.8, ry: sry, uv: 0.3 });
  });
  // الرجل الخلفية
  [-1, 1].forEach((sd) => {
    b.box('sphinxBody', { w: 6.5, h: 3.2, d: 3.2, x: sx - Math.cos(sry) * 7.5, y: 1.6, z: sz - Math.sin(sry) * 7.5 + sd * 3.0, ry: sry, uv: 0.3 });
  });
  // الرقبة والرأس
  b.box('sphinxBody', { w: 3.6, h: 4.2, d: 3.6, x: sx + Math.cos(sry) * 7.6, y: 9.2, z: sz + Math.sin(sry) * 7.6, ry: sry, uv: 0.35 });
  // غطاء الرأس النمس (أعرض من الرأس)
  b.box('sphinxDark', { w: 5.8, h: 5.2, d: 5.2, x: sx + Math.cos(sry) * 7.1, y: 9.8, z: sz + Math.sin(sry) * 7.1, ry: sry, uv: 0.3 });
  // الوش
  b.box('sphinxBody', { w: 1.0, h: 2.8, d: 3.0, x: sx + Math.cos(sry) * 9.9, y: 9.9, z: sz + Math.sin(sry) * 9.9, ry: sry, uv: 0.4 });
  // الأنف (مكسور)
  b.box('sphinxDark', { w: 0.9, h: 0.9, d: 1.2, x: sx + Math.cos(sry) * 12.0, y: 10.9, z: sz + Math.sin(sry) * 12.0, ry: sry, uv: 0.4 });
  // اللحية/الصدر المكسور
  b.box('sphinxDark', { w: 2.6, h: 1.4, d: 2.6, x: sx + Math.cos(sry) * 10.6, y: 8.4, z: sz + Math.sin(sry) * 10.6, ry: sry, uv: 0.4 });
  // الذيل
  b.box('sphinxBody', { w: 7.5, h: 1.6, d: 1.6, x: sx - Math.cos(sry) * 12.5, y: 3.4, z: sz - Math.sin(sry) * 12.5, ry: sry, uv: 0.4 });
  colliders.push({ type: 'circle', x: sx, z: sz, r: 17 });
  landmarks.sphinx = { x: sx, z: sz };

  // ---------- ساحة الهضبة ----------
  b.plane('paving', { w: 70, h: 60, x: -196, y: 0.02, z: 4, rx: -Math.PI / 2, uv: 0.1 });

  // ---------- كثبان بعيدة ----------
  for (let i = 0; i < 18; i++) {
    const a = -0.2 + Math.random() * 2.4;
    const d = 240 + Math.random() * 130;
    const r = 26 + Math.random() * 46;
    const g = new THREE.SphereGeometry(r, 9, 5);
    g.scale(1.3, 0.13 + Math.random() * 0.1, 1);
    b.add('ground', g, M4(-120 + Math.cos(a) * d, -r * 0.05, Math.sin(a) * d - 40));
  }

  // ---------- نخيل وبيوت بدوية حوالين الهضبة ----------
  [[-118, 22], [-122, -18], [-186, 44], [-190, -44], [-140, 52], [-146, -50]].forEach(([x, z], i) => {
    addPalm(b, x, z, 6.5 + Math.random() * 2.5);
    colliders.push({ type: 'circle', x, z, r: 0.6 });
    if (i % 2 === 0) {
      // خيمة بدوية
      b.cyl('clothCream', { rt: 3.2, rb: 3.6, h: 1.9, seg: 8, x: x + 4, y: 0.95, z: z + 3, uv: 0.6 });
      b.add('clothCream', new THREE.ConeGeometry(3.7, 1.5, 8), M4(x + 4, 2.5, z + 3));
      colliders.push({ type: 'circle', x: x + 4, z: z + 3, r: 3.3 });
    }
  });

  // ---------- سياج خفيف حوالين الأهرامات ----------
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    b.box('woodDark', { w: 0.12, h: 1.1, d: 0.12, x: -232 + Math.cos(a) * 62, y: 0.55, z: -6 + Math.sin(a) * 62, uv: 0.6 });
    colliders.push({ type: 'circle', x: -232 + Math.cos(a) * 62, z: -6 + Math.sin(a) * 62, r: 0.35 });
  }

  const group = b.build(mat);
  group.name = 'desert';
  return { group, colliders, landmarks };
}
