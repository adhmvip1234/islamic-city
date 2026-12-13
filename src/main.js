// main.js — تشغيل اللعبة: تحميل تدريجي، جودة تلقائية، حلقة الرسم، والتحكم
import * as THREE from 'three';
import { QualityManager, PRESETS } from './quality.js';
import { createAssets } from './textures.js';
import { createSky } from './sky.js';
import { FirstPersonControls } from './controls.js';
import { buildCity } from './city.js';
import { VehicleSystem } from './vehicles.js';
import { EngineAudio } from './audio.js';

const params = new URLSearchParams(location.search);
const SHOT = params.has('shot');

// ---------------- الرندر ----------------
const canvas = document.getElementById('scene');
const CINE = params.has('cine');
const renderer = new THREE.WebGLRenderer({
  canvas, antialias: true, powerPreference: 'high-performance', stencil: false, alpha: false,
  preserveDrawingBuffer: SHOT || CINE,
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
let vehicles = null;
let audio = null;
let brakeHeld = false;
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

  // مركبات وصوت
  vehicles = new VehicleSystem({ scene, mat: assets.mat, quality, colliders: city.colliders });
  audio = new EngineAudio();
  window.__veh = vehicles;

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
    if (params.get('hud') === '1') ui.hud.classList.remove('hidden');
    else ui.hud.classList.add('hidden');
    started = true;
    controls.enabled = true;
    if (CINE) startCine();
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

  // التوك توك
  const prompt = el('enterPrompt');
  if (prompt) prompt.addEventListener('click', enterTuk);
  const exitBtn = el('btnExit');
  if (exitBtn) exitBtn.addEventListener('click', exitTuk);
  const brakeBtn = el('btnBrake');
  if (brakeBtn) {
    brakeBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); brakeHeld = true; });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => brakeBtn.addEventListener(ev, () => { brakeHeld = false; }));
  }
  document.querySelectorAll('#tukColors .chip').forEach((ch) => {
    ch.addEventListener('click', () => {
      document.querySelectorAll('#tukColors .chip').forEach((c) => c.classList.remove('on'));
      ch.classList.add('on');
      if (vehicles) vehicles.setColor(ch.dataset.c);
    });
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

function enterTuk() {
  if (!vehicles || vehicles.driving) return;
  vehicles.enter();
  el('driveHud').classList.remove('hidden');
  el('enterPrompt').classList.add('hidden');
  el('btnJump').classList.add('hidden');
  el('btnRun').classList.add('hidden');
  if (audio) audio.start();
  toast('دوس العصا لفوق للبنزين، ويمين وشمال للدركسيون', 3800);
}

function exitTuk() {
  if (!vehicles || !vehicles.driving) return;
  const p = vehicles.exit();
  controls.setPosition(p.x, 0, p.z);
  controls.setLook(vehicles.veh.heading + Math.PI, 0);
  el('driveHud').classList.add('hidden');
  el('btnJump').classList.remove('hidden');
  el('btnRun').classList.remove('hidden');
  if (audio) audio.stop();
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


// ---------------- وضع التصوير (فيديو) ----------------
const CINE_PATH = [
  { t: 0.0, x: 2.0, z: 34, yaw: 0, pitch: 0 },
  { t: 4.0, x: 1.0, z: 20, yaw: 0, pitch: 1 },
  { t: 6.5, x: 4.0, z: 2, yaw: -8, pitch: 2 },
  { t: 9.0, x: 5.0, z: -18, yaw: -6, pitch: 3 },
  { t: 11.0, x: 1.2, z: -31, yaw: 2, pitch: 2 },
  { t: 13.0, x: 0.4, z: -39, yaw: 0, pitch: 1 },
  { t: 15.5, x: 0.0, z: -47, yaw: 0, pitch: -2 },
  { t: 15.7, x: 26, z: 0, yaw: -90, pitch: 0 },
  { t: 18.6, x: 62, z: 0, yaw: -90, pitch: 1 },
  { t: 20.4, x: 84, z: 0, yaw: -90, pitch: 4 },
];
let cineT = 0;

function cinePose(time) {
  const p = CINE_PATH;
  if (time <= p[0].t) return p[0];
  for (let i = 0; i < p.length - 1; i++) {
    if (time >= p[i].t && time <= p[i + 1].t) {
      const a = p[i], b = p[i + 1];
      const k = (time - a.t) / Math.max(0.001, b.t - a.t);
      const e = k * k * (3 - 2 * k);
      return {
        x: a.x + (b.x - a.x) * e,
        z: a.z + (b.z - a.z) * e,
        yaw: a.yaw + (b.yaw - a.yaw) * e,
        pitch: a.pitch + (b.pitch - a.pitch) * e,
      };
    }
  }
  return p[p.length - 1];
}

const DRIVE_WP = [[12, 16], [-26, 6], [-60, 2], [-96, 0], [-140, 0], [-176, 0], [-206, -4]];
let driveWp = 0;

function startCine() {
  const dt = 1 / 30;
  const DRIVE = params.has('drive');
  if (DRIVE) {
    vehicles.enter();
    vehicles.veh.pos.set(26, 0, 30);
    vehicles.veh.heading = -Math.PI / 2;
    vehicles.veh.speed = 0;
    vehicles.tuk.position.set(26, 0, 30);
    vehicles.tuk.rotation.y = -Math.PI / 2;
  }
  function driveInputs() {
    const v = vehicles.veh;
    const wp = DRIVE_WP[Math.min(driveWp, DRIVE_WP.length - 1)];
    const dx = wp[0] - v.pos.x, dz = wp[1] - v.pos.z;
    if (Math.hypot(dx, dz) < 7 && driveWp < DRIVE_WP.length - 1) driveWp++;
    const want = Math.atan2(dx, dz);
    const diff = ((want - v.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return { throttle: 1, brake: 0, steer: Math.max(-1, Math.min(1, diff * 1.7)) };
  }
  window.__cine = {
    frames: 0,
    step(n = 1) {
      for (let i = 0; i < n; i++) {
        cineT += dt;
        if (DRIVE) {
          vehicles.update(dt, driveInputs(), camera);
        } else {
          const q = cinePose(cineT);
          controls.setPosition(q.x, 0, q.z);
          controls.setLook(THREE.MathUtils.degToRad(q.yaw), THREE.MathUtils.degToRad(q.pitch));
          controls.moving = 0.85;
          controls.bob += dt * 9;
          controls.update(dt);
        }
        tod = 0.60 + Math.min(0.06, cineT * 0.003);
        const st = sky.update(tod, dt, camera.position);
        if (assets && assets.mat && assets.mat.lanternGlass) assets.mat.lanternGlass.emissiveIntensity = 0.15 + st.night * 1.8;
        renderer.render(scene, camera);
        window.__cine.frames++;
      }
      return window.__cine.frames;
    },
    batch(n = 10) {
      const out = [];
      for (let i = 0; i < n; i++) { this.step(1); out.push(canvas.toDataURL('image/jpeg', 0.9)); }
      return out;
    },
    grab() { return canvas.toDataURL('image/jpeg', 0.92); },
    get kmh() { return vehicles.speedKmh; },
    get pos() { return vehicles.veh.pos.toArray().map((n) => +n.toFixed(1)); },
  };
}

// ---------------- الحلقة ----------------
let last = performance.now();
let acc = 0, frames = 0, fps = 60, hudTimer = 0, fpsTimer = 0;

function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = Math.min(0.1, (now - last) / 1000);
  last = now;
  if (!ready) return;
  if (CINE) return;

  // حد الإطارات
  const maxFps = quality.maxFps || 60;
  const minDt = 1 / maxFps;
  acc += rawDt;
  if (acc < minDt) return;
  const dt = Math.min(0.1, acc);
  acc = 0;

  if (started && controls) {
    if (vehicles && vehicles.driving) {
      const throttle = Math.max(0, -controls.move.y);
      const steer = controls.move.x;
      vehicles.update(dt, { throttle, brake: brakeHeld ? 1 : 0, steer }, camera);
      if (audio) audio.update(vehicles.veh.speed, throttle, dt);
      const sv = el('speedVal');
      if (sv) sv.textContent = String(Math.round(vehicles.speedKmh));
    } else {
      controls.update(dt);
      if (vehicles) {
        vehicles.update(dt, null, null);
        const prompt = el('enterPrompt');
        if (prompt) prompt.classList.toggle('hidden', !vehicles.nearTuk(controls.pos, 5.5));
      }
    }
  }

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
