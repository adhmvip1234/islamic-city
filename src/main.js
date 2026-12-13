// main.js — تشغيل اللعبة: تحميل تدريجي، جودة تلقائية، حلقة الرسم، والتحكم
import * as THREE from 'three';
import { QualityManager, PRESETS } from './quality.js';
import { createAssets } from './textures.js';
import { createSky } from './sky.js';
import { FirstPersonControls } from './controls.js';
import { buildCity } from './city.js';

const params = new URLSearchParams(location.search);
const SHOT = params.has('shot');

// ---------------- الرندر ----------------
const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: true, powerPreference: 'high-performance', stencil: false, alpha: false,
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, window.innerWidth / window.innerHeight, 0.12, 1400);

const quality = new QualityManager(renderer);
if (params.has('q') && PRESETS[params.get('q')]) {
  quality.setMode(params.get('q'));
} else {
  quality.setMode('auto');
}

// ---------------- واجهة الاستخدام ----------------
const el = (id) => document.getElementById(id);
const ui = {
  loading: el('loading'), bar: el('barFill'), pct: el('barPct'), status: el('loadStatus'),
  start: el('start'), hud: el('hud'), settings: el('settings'), pause: el('pause'), info: el('info'),
  timeChip: el('timeChip'), fpsChip: el('fpsChip'), compass: el('compassStrip'), toast: el('toast'),
};

let toastTimer = 0;
function toast(msg, ms = 2600) {
  if (!ui.toast) return;
  ui.toast.textContent = msg;
  ui.toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ui.toast.classList.remove('show'), ms);
}

const TIPS = [
  'أول تحميل بيجهّز المباني والخامات على تليفونك. بعد كده بتشتغل من الكاش.',
  'لو الأداء بطيء، اللعبة بتنزّل الجودة لوحدها. تقدر تثبتها من الإعدادات.',
  'جرّب تدخل الجامع من الباب الكبير وتشوف المحراب والقبة من جوه.',
  'السوق فيه توابل وأقمشة وفخار وعطور… كلها مجسمات حقيقية مش صور.',
  'الشمس بتتحرك، ولما تغرب الفوانيس بتنوّر لوحدها.',
];

// ---------------- التحميل ----------------
let city = null;
let sky = null;
let controls = null;
let assets = null;
let ready = false;
let started = false;
let tod = parseFloat(params.get('tod') || '0.62');
const dayLength = 600;                 // ثانية لدورة يوم كاملة

async function boot() {
  ui.bar.style.width = '4%';
  ui.pct.textContent = '4%';
  ui.status.textContent = 'بنظبط إعدادات الجهاز…';
  ui.loading.querySelector('.tip').textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
  await new Promise((r) => requestAnimationFrame(r));

  // خامات
  ui.bar.style.width = '10%'; ui.pct.textContent = '10%';
  ui.status.textContent = 'بنعمل خامات المدينة (جبس، حجر، خشب، بلاط)…';
  await new Promise((r) => setTimeout(r, 30));
  assets = createAssets(renderer, quality.settings);
  ui.bar.style.width = '18%'; ui.pct.textContent = '18%';

  // سماء
  ui.status.textContent = 'بنركّب السما والشمس والقمر…';
  sky = createSky(scene, renderer, quality.settings);
  if (assets.tex.cloud) sky.setCloudTexture(assets.tex.cloud);
  await new Promise((r) => requestAnimationFrame(r));

  // مدينة
  city = await buildCity({
    scene, assets, quality,
    onProgress: (p, label) => {
      const pctVal = Math.round(18 + p * 78);
      ui.bar.style.width = pctVal + '%';
      ui.pct.textContent = pctVal + '%';
      if (label) ui.status.textContent = label;
    },
  });

  // تحكم
  controls = new FirstPersonControls(camera, {
    colliders: city.colliders,
    elements: {
      stickZone: el('stickZone'), stickKnob: el('stickKnob'), lookZone: el('lookZone'),
      btnJump: el('btnJump'), btnRun: el('btnRun'),
    },
    x: city.spawn.x, z: city.spawn.z,
  });
  controls.setLook(city.spawnYaw, 0);
  controls.update(0.016);

  // إضاءة داخل الجامع (بتشتغل حسب الجودة)
  if ((quality.settings.lanternLights || 0) >= 1) {
    const hallLights = [[0, 5.5, -46], [0, 5.5, -58], [-10, 4.5, -52], [10, 4.5, -52]];
    hallLights.forEach(([x, y, z], i) => {
      const l = new THREE.PointLight(0xffc27a, i < 2 ? 26 : 14, 26, 2);
      l.position.set(x, y, z);
      scene.add(l);
    });
  }

  buildCompass();
  wireUI();

  ui.bar.style.width = '100%'; ui.pct.textContent = '100%';
  ui.status.textContent = 'المدينة جاهزة';
  await new Promise((r) => setTimeout(r, 220));
  ui.loading.classList.add('hidden');
  ready = true;
  window.__ready = true;

  if (SHOT) {
    applyShotParams();
    ui.start.classList.add('hidden');
    ui.hud.classList.add('hidden');
    started = true;
    controls.enabled = true;
  } else {
    ui.start.classList.remove('hidden');
  }
}

function applyShotParams() {
  const pose = params.get('pose');           // x,z,yaw(deg),pitch(deg)
  if (pose) {
    const [x, z, yaw, pitch] = pose.split(',').map(Number);
    controls.setPosition(x, 0, z);
    controls.setLook(THREE.MathUtils.degToRad(yaw || 0), THREE.MathUtils.degToRad(pitch || 0));
  }
  if (params.has('y')) controls.pos.y = parseFloat(params.get('y'));
  if (params.has('fov')) { camera.fov = parseFloat(params.get('fov')); camera.updateProjectionMatrix(); }
  if (params.has('hud')) ui.hud.classList.toggle('hidden', params.get('hud') === '0');
}

// ---------------- واجهة ----------------
function wireUI() {
  el('btnStart').addEventListener('click', startGame);
  el('btnSettings').addEventListener('click', () => openSettings(true));
  el('btnSettings2').addEventListener('click', () => openSettings(true));
  el('btnInfo').addEventListener('click', () => { ui.start.classList.add('hidden'); ui.info.classList.remove('hidden'); });
  el('btnInfo2').addEventListener('click', () => { ui.pause.classList.add('hidden'); ui.info.classList.remove('hidden'); });
  el('btnCloseInfo').addEventListener('click', () => {
    ui.info.classList.add('hidden');
    if (started) ui.pause.classList.remove('hidden'); else ui.start.classList.remove('hidden');
  });
  el('btnCloseSettings').addEventListener('click', () => {
    ui.settings.classList.add('hidden');
    if (started) ui.pause.classList.remove('hidden'); else ui.start.classList.remove('hidden');
  });
  el('btnResume').addEventListener('click', resumeGame);
  el('menuBtn').addEventListener('click', pauseGame);

  // شرائح الجودة
  const chips = document.querySelectorAll('#qualityChips .chip');
  const markChips = (mode) => chips.forEach((c) => c.classList.toggle('on', c.dataset.q === mode));
  markChips(quality.auto ? 'auto' : quality.mode);
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const q = chip.dataset.q;
      quality.setMode(q);
      markChips(q);
      quality.apply();
      applyQualityToScene();
      toast(q === 'auto' ? 'الجودة تلقائية: ' + PRESETS[quality.settings.name].label : 'الجودة: ' + PRESETS[q].label);
    });
  });

  const res = el('resRange'), vRes = el('vRes');
  res.value = String(Math.round(quality.resScale * 100));
  vRes.textContent = res.value + '%';
  res.addEventListener('input', () => {
    quality.setResScale(parseInt(res.value, 10) / 100);
    vRes.textContent = res.value + '%';
  });

  const view = el('viewRange'), vView = el('vView');
  view.value = String(Math.round(quality.settings.viewDistance));
  vView.textContent = view.value + ' م';
  view.addEventListener('input', () => {
    quality.setViewDistance(parseInt(view.value, 10));
    vView.textContent = view.value + ' م';
    applyQualityToScene();
  });

  const fps = el('fpsRange'), vFps = el('vFps');
  fps.value = String(quality.maxFps);
  vFps.textContent = fps.value;
  fps.addEventListener('input', () => {
    quality.setMaxFps(parseInt(fps.value, 10));
    vFps.textContent = fps.value;
  });

  const tgShadow = el('tgShadow'), tgFx = el('tgFx'), tgAuto = el('tgAuto');
  tgShadow.classList.toggle('on', quality.settings.shadows);
  tgFx.classList.toggle('on', quality.settings.dust);
  tgAuto.classList.toggle('on', quality.auto);
  tgShadow.addEventListener('click', () => {
    const on = !quality.settings.shadows;
    tgShadow.classList.toggle('on', on);
    quality.setShadows(on);
  });
  tgFx.addEventListener('click', () => {
    const on = !quality.settings.dust;
    tgFx.classList.toggle('on', on);
    quality.setEffects(on);
  });
  tgAuto.addEventListener('click', () => {
    const on = !quality.auto;
    tgAuto.classList.toggle('on', on);
    if (on) { quality.setMode('auto'); markChips('auto'); } else { quality.auto = false; }
  });

  quality.onApply(() => applyQualityToScene());
  applyQualityToScene();
  window.addEventListener('resize', onResize);
  onResize();

  // لوحة المفاتيح: Esc للقائمة
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && started) {
      if (ui.pause.classList.contains('hidden')) pauseGame(); else resumeGame();
    }
  });
}

function applyQualityToScene() {
  if (!sky) return;
  sky.applyQuality(quality.settings);
  if (city && city.water) {
    city.water.normalScale.set(quality.settings.waterAnim ? 0.55 : 0.05, quality.settings.waterAnim ? 0.55 : 0.05);
  }
  if (dust && dust.material) dust.material.opacity = quality.settings.dust ? 0.16 : 0;
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  quality.apply();
}

function openSettings() {
  ui.start.classList.add('hidden');
  ui.pause.classList.add('hidden');
  ui.settings.classList.remove('hidden');
}

function startGame() {
  ui.start.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  controls.enabled = true;
  started = true;
  setTimeout(() => toast('امشي بالعصا واسحب بإيدك تبص حواليك', 3400), 400);
}

function pauseGame() {
  if (!started) return;
  controls.enabled = false;
  ui.pause.classList.remove('hidden');
}

function resumeGame() {
  ui.pause.classList.add('hidden');
  ui.hud.classList.remove('hidden');
  controls.enabled = true;
}

// ---------------- بوصلة ----------------
const DIRS = ['ش', 'ق', 'ج', 'غ'];   // شمال شرق جنوب غرب
function buildCompass() {
  if (!ui.compass) return;
  let html = '';
  for (let i = 0; i < 16; i++) html += `<span>${DIRS[i % 4]}</span>`;
  ui.compass.innerHTML = html;
}

// ---------------- غبار وطيور ----------------
let dust = null;
function createDust() {
  const g = new THREE.BufferGeometry();
  const n = 260;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 40;
    pos[i * 3 + 1] = Math.random() * 3.2;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 40;
  }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({
    color: 0xffe6b8, size: 0.055, transparent: true, opacity: 0.16, depthWrite: false, sizeAttenuation: true,
  });
  dust = new THREE.Points(g, m);
  dust.frustumCulled = false;
  scene.add(dust);
}

const birds = [];
function createBirds() {
  const mat = new THREE.MeshBasicMaterial({ color: 0x2b2b2b, side: THREE.DoubleSide });
  for (let i = 0; i < 7; i++) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, -0.5, 0.12, -0.35, -0.5, 0.12, 0.35], 3));
    const bird = new THREE.Mesh(g, mat);
    bird.userData = {
      r: 22 + Math.random() * 34, a: Math.random() * Math.PI * 2,
      speed: 0.12 + Math.random() * 0.1, y: 18 + Math.random() * 14,
    };
    birds.push(bird);
    scene.add(bird);
  }
}

// ---------------- الحلقة ----------------
let last = performance.now();
let acc = 0, frames = 0, fps = 60, hudTimer = 0, fpsTimer = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!ready) return;

  // حد الإطارات
  const maxFps = quality.maxFps || 60;
  const minDt = 1 / maxFps;
  acc += rawDt;
  if (acc < minDt) return;
  const dt = Math.min(0.1, acc);
  acc = 0;

  if (started && controls) controls.update(dt);

  // دورة اليوم
  tod = (tod + dt / dayLength) % 1;
  const st = sky.update(tod, dt, camera.position);

  // الفوانيس بتنوّر بالليل
  if (assets && assets.mat && assets.mat.lanternGlass) {
    assets.mat.lanternGlass.emissiveIntensity = 0.15 + st.night * 1.8;
  }

  // مياه
  if (city && city.water && quality.settings.waterAnim) {
    const t = now * 0.001;
    city.water.normalMap && (city.water.normalMap.offset.set(t * 0.03, t * 0.021));
  }

  // غبار
  if (dust) {
    dust.position.set(camera.position.x, 0, camera.position.z);
    dust.rotation.y += dt * 0.03;
    if (dust.material.opacity > 0) {
      const p = dust.geometry.attributes.position;
      for (let i = 0; i < p.count; i += 3) {
        p.setY(i, (p.getY(i) + dt * 0.25) % 3.2);
      }
      p.needsUpdate = true;
    }
  }
  // طيور
  birds.forEach((b, i) => {
    const u = b.userData;
    u.a += dt * u.speed;
    b.position.set(Math.cos(u.a) * u.r, u.y + Math.sin(now * 0.001 + i) * 0.7, Math.sin(u.a) * u.r - 20);
    b.rotation.y = -u.a + Math.PI / 2;
    b.rotation.z = Math.sin(now * 0.006 + i) * 0.35;
  });

  renderer.render(scene, camera);

  // HUD
  frames++;
  fpsTimer += dt;
  if (fpsTimer > 0.5) {
    fps = frames / fpsTimer;
    frames = 0; fpsTimer = 0;
    const ch = quality.update(1 / Math.max(1, fps), fps);
    if (ch) { toast(ch.dir === 'down' ? 'بنوطّي الجودة عشان الأداء' : 'بنعلّي الجودة'); applyQualityToScene(); }
    if (!ui.fpsChip.classList.contains('hidden')) ui.fpsChip.textContent = `${Math.round(fps)} FPS · ${PRESETS[quality.settings.name].label}`;
  }
  hudTimer += dt;
  if (hudTimer > 0.25) {
    hudTimer = 0;
    if (ui.timeChip) ui.timeChip.innerHTML = `<b>${sky.label(tod)}</b>`;
    if (ui.compass) {
      const heading = ((-controls.yaw * 180) / Math.PI % 360 + 360) % 360;
      const w = ui.compass.parentElement.clientWidth || 300;
      const px = w / 2 - ((heading + 360) / 90) * 90;
      ui.compass.style.transform = `translateX(${px}px)`;
    }
  }
  window.__fps = fps;
}

window.addEventListener('resize', onResize);

boot().then(() => {
  createDust();
  createBirds();
  applyQualityToScene();
  requestAnimationFrame(loop);
}).catch((err) => {
  console.error(err);
  ui.status.textContent = 'حصلت مشكلة في التحميل: ' + (err && err.message ? err.message : err);
});

// للتجربة والتصوير
window.__game = {
  get camera() { return camera; },
  get controls() { return controls; },
  get sky() { return sky; },
  get city() { return city; },
  get quality() { return quality; },
  get renderer() { return renderer; },
  get scene() { return scene; },
  setTod(v) { tod = v; },
  setPose(x, z, yawDeg, pitchDeg) {
    controls.setPosition(x, 0, z);
    controls.setLook(THREE.MathUtils.degToRad(yawDeg || 0), THREE.MathUtils.degToRad(pitchDeg || 0));
    controls.update(0.016);
  },
  fps() { return fps; },
};

if ('serviceWorker' in navigator && !SHOT) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
