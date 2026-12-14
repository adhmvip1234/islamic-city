// city.js — تخطيط المدينة: شوارع، ساحة، جامع، بيوت، سوق، نخيل، سور وأبواب
import * as THREE from 'three';
import { Builder, M4, addPalm, addTree, addBench, autoColliders } from './geom.js';
import { buildMosque } from './mosque.js';
import { buildSouq, addStall } from './souq.js';
import { buildCityWalls, addPlazaFountain, addWell, addLamppost, addCart, addUmbrella } from './props.js';
import { addHouse } from './houses.js';
import { buildDesert } from './desert.js';

const nextFrame = () => new Promise((r) => requestAnimationFrame(() => r()));

export async function buildCity({ scene, assets, quality, onProgress }) {
  const { mat } = assets;
  const colliders = [];
  const groups = [];
  const landmarks = {};

  const progress = async (p, label) => {
    onProgress?.(p, label);
    await nextFrame();
  };

  // ---------------- المناطق المستبعدة من البيوت ----------------
  const exRects = [];
  const exCircles = [];
  const addRect = (x0, z0, x1, z1) => exRects.push({ x0, z0, x1, z1 });
  const addCircle = (x, z, r) => exCircles.push({ x, z, r });
  const isFree = (x0, z0, x1, z1, pad = 1.0) => {
    for (const r of exRects) {
      if (x1 + pad > r.x0 && x0 - pad < r.x1 && z1 + pad > r.z0 && z0 - pad < r.z1) return false;
    }
    for (const c of exCircles) {
      const nx = Math.max(x0, Math.min(c.x, x1));
      const nz = Math.max(z0, Math.min(c.z, z1));
      if ((nx - c.x) ** 2 + (nz - c.z) ** 2 < (c.r + pad) ** 2) return false;
    }
    return true;
  };

  // ---------------- 1) الأرض والشوارع ----------------
  const bGround = new Builder();
  // أرض رملية واسعة
  bGround.plane('ground', { w: 460, h: 460, x: 0, y: -0.02, z: 0, rx: -Math.PI / 2, uv: 0.045 });
  // كثبان رملية بعيدة
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI * 2 + Math.random() * 0.2;
    const d = 175 + Math.random() * 90;
    const r = 26 + Math.random() * 40;
    const g = new THREE.SphereGeometry(r, 10, 6);
    g.scale(1, 0.16 + Math.random() * 0.12, 1);
    bGround.add('ground', g, M4(Math.cos(a) * d, -r * 0.06, Math.sin(a) * d));
  }

  // الشوارع المرصوفة
  const streets = [
    { x0: -92, x1: 92, z0: -11, z1: 11 },       // الشارع الكبير
    { x0: -8, x1: 8, z0: 11, z1: 92 },          // شمال-جنوب (جنوب الساحة)
    { x0: -92, x1: -26, z0: -63, z1: -51 },     // شمال غرب
    { x0: 26, x1: 92, z0: -63, z1: -51 },       // شمال شرق
    { x0: -92, x1: 92, z0: 51, z1: 63 },        // جنوب
    { x0: -63, x1: -51, z0: -92, z1: 92 },      // غرب
    { x0: 51, x1: 63, z0: -92, z1: 92 },        // شرق
    { x0: -30, x1: -18, z0: 18, z1: 42 },       // حارة غرب الساحة
    { x0: 18, x1: 30, z0: 18, z1: 42 },         // حارة شرق الساحة
    { x0: -30, x1: 30, z0: 34, z1: 42 },        // وصلة جنوبية
  ];
  streets.forEach((s) => {
    addRect(s.x0, s.z0, s.x1, s.z1);
    bGround.plane('paving', {
      w: s.x1 - s.x0, h: s.z1 - s.z0,
      x: (s.x0 + s.x1) / 2, y: 0.01, z: (s.z0 + s.z1) / 2, rx: -Math.PI / 2, uv: 0.42,
    });
  });
  bGround.plane('marble', { w: 184, h: 3.2, x: 0, y: 0.02, z: 0, rx: -Math.PI / 2, uv: 0.3 });

  // الساحة الدائرية
  const plazaR = 23;
  addCircle(0, 0, plazaR + 1);
  const plazaGeo = new THREE.CircleGeometry(plazaR, 48);
  bGround.add('paving', plazaGeo, M4(0, 0.02, 0, 0, -Math.PI / 2));
  // حلقة زخرفية في الساحة
  const ringGeo = new THREE.RingGeometry(plazaR - 1.6, plazaR, 48);
  bGround.add('marble', ringGeo, M4(0, 0.035, 0, 0, -Math.PI / 2));
  const ringGeo2 = new THREE.RingGeometry(plazaR - 2.4, plazaR - 1.8, 48);
  bGround.add('goldDull', ringGeo2, M4(0, 0.036, 0, 0, -Math.PI / 2));
  const ringGeo3 = new THREE.RingGeometry(3.6, 4.0, 40);
  bGround.add('goldDull', ringGeo3, M4(0, 0.037, 0, 0, -Math.PI / 2));

  const groundGroup = bGround.build(mat);
  scene.add(groundGroup);
  groups.push(groundGroup);

  // ---------------- 2) السور والأبواب ----------------
  await progress(0.12, 'بنبني سور المدينة وأبوابها…');
  const bWalls = new Builder();
  const wallRes = buildCityWalls(bWalls, { half: 92, height: 9 });
  colliders.push(...wallRes.colliders);
  const wallGroup = bWalls.build(mat);
  scene.add(wallGroup);
  groups.push(wallGroup);

  // ---------------- 3) الجامع ----------------
  await progress(0.24, 'بنرفع قبة الجامع والمآذن…');
  const bMosque = new Builder();
  const mosqueRes = buildMosque(bMosque, {});
  colliders.push(...mosqueRes.colliders);
  addRect(-22, -70, 22, -19);
  const mosqueGroup = bMosque.build(mat);
  scene.add(mosqueGroup);
  groups.push(mosqueGroup);
  landmarks.mosque = mosqueRes.anchors;

  // ---------------- 4) البيوت ----------------
  await progress(0.36, 'بنخطّط الحواري والبيوت…');
  const builders = [new Builder(), new Builder(), new Builder(), new Builder()];
  const quadrant = (x, z) => (x < 0 ? 0 : 1) + (z < 0 ? 0 : 2);
  const lotRects = [];
  const fits = (x0, z0, x1, z1) => {
    for (const r of lotRects) {
      if (x1 + 0.8 > r.x0 && x0 - 0.8 < r.x1 && z1 + 0.8 > r.z0 && z0 - 0.8 < r.z1) return false;
    }
    return true;
  };

  const density = quality.detailProps || 1;
  let houseCount = 0;
  const houseTarget = Math.round(78 * density);
  let attempts = 0;
  while (houseCount < houseTarget && attempts < 900) {
    attempts++;
    const w = 6.5 + Math.random() * 5.5;
    const d = 6.5 + Math.random() * 5.5;
    const x0 = -86 + Math.random() * (172 - w);
    const z0 = -86 + Math.random() * (172 - d);
    const x1 = x0 + w, z1 = z0 + d;
    if (!isFree(x0, z0, x1, z1, 1.2)) continue;
    if (!fits(x0, z0, x1, z1)) continue;
    // اتجاه الباب ناحية أقرب شارع
    const cz = (z0 + z1) / 2, cx = (x0 + x1) / 2;
    let facing = 's';
    const dStreet = [
      { f: 's', v: Math.abs(cz - 11) }, { f: 'n', v: Math.abs(cz + 11) },
      { f: 'e', v: Math.abs(cx - 8) }, { f: 'w', v: Math.abs(cx + 8) },
      { f: 's', v: Math.abs(cz - 51) }, { f: 'n', v: Math.abs(cz + 51) },
      { f: 'e', v: Math.abs(cx - 51) }, { f: 'w', v: Math.abs(cx + 51) },
      { f: 's', v: Math.abs(cz - 34) }, { f: 'e', v: Math.abs(cx - 18) },
    ].sort((a, b2) => a.v - b2.v);
    facing = dStreet[0].f;
    const res = addHouse(builders[quadrant(cx, cz)], {
      x0, z0, w, d, facing, seed: houseCount * 17 + 3,
    });
    colliders.push(...res.colliders);
    lotRects.push({ x0, z0, x1, z1 });
    houseCount++;
    if (houseCount % 16 === 0) {
      await progress(0.36 + (houseCount / houseTarget) * 0.24, `بنبني البيوت… (${houseCount} بيت)`);
    }
  }
  builders.forEach((b, i) => {
    if (b.map.size === 0) return;
    const g = b.build(mat);
    g.name = 'houses_' + i;
    scene.add(g);
    groups.push(g);
  });
  landmarks.houseCount = houseCount;

  // ---------------- 5) السوق ----------------
  await progress(0.66, 'بنفتح دكاكين السوق…');
  const bSouq = new Builder();
  addRect(24, -14, 88, 14);
  const souqRes = buildSouq(bSouq, { xStart: 26, xEnd: 84, zFront: 9.2, seed: 5 });
  colliders.push(...souqRes.colliders);
  // دكاكين إضافية غرب الساحة
  [0, 1, 2].forEach((i) => {
    const r = addStall(bSouq, { x: -30 - i * 0.0, z: -34 - i * 7.4, ry: -Math.PI / 2, type: ['fabric', 'pottery', 'perfume'][i], seed: 90 + i });
    colliders.push(...r.colliders);
  });
  addRect(-40, -46, -24, -30);
  const souqGroup = bSouq.build(mat);
  scene.add(souqGroup);
  groups.push(souqGroup);
  landmarks.stalls = souqRes.stalls;

  // ---------------- 6) الساحة والنخيل والأشجار ----------------
  await progress(0.8, 'بنزرع النخيل وبنحط النافورة…');
  const bProps = new Builder();
  const fountain = addPlazaFountain(bProps, 0, 0);
  colliders.push(...fountain.colliders);
  landmarks.fountain = new THREE.Vector3(0, 0, 0);

  // نخيل حوالين الساحة
  const palmCount = Math.round(12 * density);
  for (let i = 0; i < palmCount; i++) {
    const a = ((i + 0.5) / palmCount) * Math.PI * 2;
    const r = plazaR - 2.6;
    addPalm(bProps, Math.cos(a) * r, Math.sin(a) * r, 6.2 + Math.random() * 2.6);
    colliders.push({ type: 'circle', x: Math.cos(a) * r, z: Math.sin(a) * r, r: 0.6 });
  }
  // نخيل على جانبي الشارع الكبير
  for (let x = -84; x <= 84; x += 11) {
    if (Math.abs(x) < 26) continue;
    [1, -1].forEach((s) => {
      const z = s * 13.2;
      if (!isFree(x - 0.6, z - 0.6, x + 0.6, z + 0.6, 0.2) && Math.abs(z) < 14) {
        // الشارع نفسه — نحط النخلة على الرصيف
      }
      addPalm(bProps, x, z, 6 + Math.random() * 2.5);
      colliders.push({ type: 'circle', x, z, r: 0.55 });
    });
  }
  // أشجار في الفراغات
  const treeSpots = [[-36, 24], [-24, 46], [36, 24], [24, 46], [-44, -20], [44, -20], [-70, 24], [70, 24],
    [-36, -36], [36, -36], [-64, -70], [64, -70], [-30, 70], [30, 70], [-76, 40], [76, 40]];
  treeSpots.forEach(([x, z], i) => {
    if (!isFree(x - 1, z - 1, x + 1, z + 1, 0.4)) return;
    if (i % 2 === 0) addPalm(bProps, x, z, 6.5 + Math.random() * 2.5);
    else addTree(bProps, x, z, 5.5 + Math.random() * 2.5, i + 7);
    colliders.push({ type: 'circle', x, z, r: 0.6 });
  });

  // البير في حارة غرب الساحة
  const well = addWell(bProps, -36, 30);
  colliders.push(...well.colliders);
  landmarks.well = new THREE.Vector3(-36, 0, 30);

  // أعمدة نور على الشارع الكبير وحوالين الساحة
  for (let x = -84; x <= 84; x += 21) {
    if (Math.abs(x) < 24) continue;
    addLamppost(bProps, x, 10.4);
    addLamppost(bProps, x, -10.4);
    colliders.push({ type: 'circle', x, z: 10.4, r: 0.32 });
    colliders.push({ type: 'circle', x, z: -10.4, r: 0.32 });
  }
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.39;
    addLamppost(bProps, Math.cos(a) * (plazaR + 1.6), Math.sin(a) * (plazaR + 1.6));
    colliders.push({ type: 'circle', x: Math.cos(a) * (plazaR + 1.6), z: Math.sin(a) * (plazaR + 1.6), r: 0.32 });
  }
  // شمسيات ودكات في الساحة
  [[-13, 12, 'awningCream'], [13, 12, 'awningRed'], [-16, -13, 'awningGreen'], [16, -13, 'awningBlue']].forEach(([x, z, m]) => {
    addUmbrella(bProps, x, z, Math.random() * 3, m);
    colliders.push({ type: 'circle', x, z, r: 0.35 });
  });
  [[-9, 16], [9, 16], [-17, 4], [17, 4], [-6, -17], [6, -17]].forEach(([x, z], i) => {
    addBench(bProps, x, z, i % 2 ? Math.PI / 2 : 0);
  });
  // عربات في السوق
  addCart(bProps, 34, 12.5, 0.4);
  addCart(bProps, 62, -12.5, 2.6);
  colliders.push({ type: 'circle', x: 34, z: 12.5, r: 1.3 });
  colliders.push({ type: 'circle', x: 62, z: -12.5, r: 1.3 });

  // ---------- بضاعة وفرش على الأرصفة ----------
  let cs = 7;
  const crnd = () => { cs = (cs * 9301 + 49297) % 233280; return cs / 233280; };
  for (let x = -80; x <= 80; x += 8.5) {
    [1, -1].forEach((sgn) => {
      const z = sgn * 12.8;
      const kind = Math.floor(crnd() * 5);
      if (kind === 0) {                       // سجاد مفرود
        for (let i = 0; i < 3; i++) {
          bProps.plane('carpet', {
            w: 2.1, h: 2.9, x: x + i * 0.12, y: 0.04 + i * 0.07, z: z + (crnd() - 0.5) * 0.4,
            rx: -Math.PI / 2, ry: crnd() * 0.5, uv: 0.22,
          });
        }
      } else if (kind === 1) {                // صناديق
        for (let i = 0; i < 3; i++) {
          bProps.box('wood', {
            w: 0.75, h: 0.55, d: 0.75, x: x + (crnd() - 0.5) * 1.6, y: 0.27 + (i === 2 ? 0.55 : 0),
            z: z + (crnd() - 0.5) * 1.2, ry: crnd(), uv: 0.8,
          });
        }
      } else if (kind === 2) {                // جرار وقوارير
        for (let i = 0; i < 4; i++) {
          const hh = 0.3 + crnd() * 0.5;
          bProps.cyl('clay', {
            rt: 0.14 + crnd() * 0.1, rb: 0.11, h: hh, seg: 8,
            x: x + (crnd() - 0.5) * 1.8, y: hh / 2, z: z + (crnd() - 0.5) * 1.4, uv: 0.7,
          });
        }
      } else if (kind === 3) {                // أكياس
        for (let i = 0; i < 3; i++) {
          bProps.cyl('clothCream', {
            rt: 0.24, rb: 0.3, h: 0.5, seg: 8,
            x: x + (crnd() - 0.5) * 1.6, y: 0.25, z: z + (crnd() - 0.5) * 1.2, uv: 0.7,
          });
        }
      } else {                                // سلال فاكهة
        for (let i = 0; i < 2; i++) {
          const bx = x + (crnd() - 0.5) * 1.4, bz = z + (crnd() - 0.5) * 1.0;
          bProps.cyl('wood', { rt: 0.3, rb: 0.22, h: 0.28, seg: 10, x: bx, y: 0.14, z: bz, uv: 0.8 });
          for (let k = 0; k < 6; k++) {
            bProps.add('goodsV', new THREE.SphereGeometry(0.075, 6, 5),
              M4(bx + (crnd() - 0.5) * 0.32, 0.3 + crnd() * 0.06, bz + (crnd() - 0.5) * 0.32),
              [0xc0392b, 0xe0a03a, 0x6b8f3a, 0xd9b477][k % 4]);
          }
        }
      }
    });
  }

  // ---------- تفاصيل في الساحة ----------
  [[-8, 7, 0.2], [8, 7, -0.3], [-11, -6, 0.5], [11, -6, 0.1], [-4, 12, 0.9], [4, 12, 0.4]].forEach(([x, z, r], i) => {
    for (let k = 0; k < 3; k++) {
      bProps.plane('carpet', { w: 2.0, h: 2.8, x: x + k * 0.1, y: 0.04 + k * 0.06, z, rx: -Math.PI / 2, ry: r, uv: 0.22 });
    }
  });
  [[-15, 9], [15, 9], [-15, -9], [15, -9]].forEach(([x, z]) => {
    bProps.cyl('stone', { rt: 0.9, rb: 0.75, h: 0.5, seg: 10, x, y: 0.25, z, uv: 0.5 });
    bProps.cyl('clay', { rt: 0.55, rb: 0.45, h: 0.55, seg: 10, x, y: 0.75, z, uv: 0.6 });
    addPalm(bProps, x, z, 3.4, { lean: 0.15 });
  });

  const propsGroup = bProps.build(mat);
  scene.add(propsGroup);
  groups.push(propsGroup);

  // ---------------- 7) سطح مياه متحرك للنافورة ----------------
  await progress(0.94, 'بنظبط المياه والإضاءة…');
  const waterMat = mat.water.clone();
  waterMat.map = null;
  const waterPlane = new THREE.Mesh(new THREE.CircleGeometry(4.25, 8), waterMat);
  waterPlane.rotation.x = -Math.PI / 2;
  waterPlane.position.set(0, 0.99, 0);
  waterPlane.renderOrder = 2;
  scene.add(waterPlane);

  // ---------------- 8) هضبة الجيزة ----------------
  await progress(0.97, 'بنبني الأهرامات وأبو الهول…');
  const desert = buildDesert({ mat, quality });
  scene.add(desert.group);
  groups.push(desert.group);
  colliders.push(...desert.colliders);
  // كل شجرة/نخلة/دكة مسجّلة تلقائيًا
  colliders.push(...autoColliders);
  landmarks.pyramids = desert.landmarks;

  await progress(1.0, 'المدينة جاهزة');
  return {
    groups,
    colliders,
    landmarks,
    desert,
    water: waterMat,
    spawn: new THREE.Vector3(1.5, 0, 30),
    spawnYaw: 0,
  };
}
