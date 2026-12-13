// textures.js — كل الخامات بتتولد بالكود (من غير أي تحميل من الإنترنت)
// بتطلع canvases فيها بلاط إسلامي، جبس، حجر، خشب، سجاد، مياه… وكلها بتشتغل أوفلاين.
import * as THREE from 'three';

function makeCanvas(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// بلوبات ناعمة: نرسم شبكة صغيرة عشوائية ونكبّرها => ضوضاء ناعمة سريعة
function softNoise(size, cells, alpha, seed = 1) {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  let s = seed * 9301 + 49297;
  const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
  const small = makeCanvas(cells, cells);
  const sg = small.getContext('2d');
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      const v = 200 + Math.floor(rnd() * 55);
      sg.fillStyle = `rgba(${v},${v},${v},1)`;
      sg.fillRect(x, y, 1, 1);
    }
  }
  g.globalAlpha = alpha;
  g.imageSmoothingEnabled = true;
  g.drawImage(small, 0, 0, size, size);
  g.globalAlpha = 1;
  return c;
}

function grain(size, amount, seed = 3) {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  let s = seed * 7919 + 104729;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (rnd() - 0.5) * amount * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

function overlay(base, layer, mode = 'overlay', alpha = 1) {
  const g = base.getContext('2d');
  g.save();
  g.globalCompositeOperation = mode;
  g.globalAlpha = alpha;
  g.drawImage(layer, 0, 0, base.width, base.height);
  g.restore();
  return base;
}

function fillBase(size, color) {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  g.fillStyle = color;
  g.fillRect(0, 0, size, size);
  return c;
}

// ---------- جبس / طوب حجري ----------
function plasterTex(size, tint = '#d9c9a6') {
  const c = fillBase(size, tint);
  overlay(c, softNoise(size, 8, 0.30, 2), 'multiply');
  overlay(c, softNoise(size, 26, 0.16, 7), 'overlay');
  overlay(c, grain(size, 0.10, 5), 'overlay', 0.5);
  // بقع رطوبة / بقع طينية
  const g = c.getContext('2d');
  for (let i = 0; i < 26; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const r = size * (0.02 + Math.random() * 0.09);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, `rgba(120,100,70,${0.05 + Math.random() * 0.07})`);
    grad.addColorStop(1, 'rgba(120,100,70,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return c;
}

function stoneBlocksTex(size, tint = '#c9b48c', mortar = '#a8916a') {
  const c = fillBase(size, mortar);
  const g = c.getContext('2d');
  const rows = 8, bh = size / rows;
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (size / 12);
    let x = -offset;
    while (x < size) {
      const w = size / 6 + (rnd() - 0.5) * size * 0.03;
      const shade = 0.86 + rnd() * 0.22;
      g.fillStyle = shadeColor(tint, shade);
      g.fillRect(x + 1.5, r * bh + 1.5, w - 3, bh - 3);
      x += w;
    }
  }
  overlay(c, softNoise(size, 10, 0.22, 4), 'multiply');
  overlay(c, grain(size, 0.12, 9), 'overlay', 0.45);
  return c;
}

function shadeColor(hex, mul) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, ((n >> 16) & 255) * mul);
  const gg = Math.min(255, ((n >> 8) & 255) * mul);
  const b = Math.min(255, (n & 255) * mul);
  return `rgb(${r | 0},${gg | 0},${b | 0})`;
}

// ---------- بلاط الأرضية ----------
function pavingTex(size) {
  const c = fillBase(size, '#8d8375');
  const g = c.getContext('2d');
  let seed = 21;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const rows = 7, bh = size / rows;
  for (let r = 0; r < rows; r++) {
    let x = -size * 0.3 * rnd();
    while (x < size) {
      const w = size * (0.10 + rnd() * 0.16);
      const shade = 0.88 + rnd() * 0.2;
      const warm = 0.96 + rnd() * 0.08;
      g.fillStyle = `rgb(${(176 * shade * warm) | 0},${(164 * shade) | 0},${(143 * shade) | 0})`;
      g.fillRect(x + 2.5, r * bh + 2.5, w - 5, bh - 5);
      // خطوط داخل البلاطة
      g.strokeStyle = `rgba(90,80,64,${0.05 + rnd() * 0.12})`;
      g.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(x + rnd() * w, r * bh + rnd() * bh);
        g.lineTo(x + rnd() * w, r * bh + rnd() * bh);
        g.stroke();
      }
      x += w;
    }
  }
  overlay(c, softNoise(size, 9, 0.18, 6), 'multiply');
  overlay(c, grain(size, 0.13, 13), 'overlay', 0.5);
  const gg = c.getContext('2d');
  for (let i = 0; i < 900; i++) {
    gg.fillStyle = `rgba(${90 + Math.random() * 70},${84 + Math.random() * 60},${70 + Math.random() * 50},${0.05 + Math.random() * 0.1})`;
    gg.fillRect(Math.random() * size, Math.random() * size, 1.6, 1.6);
  }
  return c;
}

function sandTex(size) {
  const c = fillBase(size, '#cbb391');
  overlay(c, softNoise(size, 6, 0.30, 8), 'multiply');
  overlay(c, softNoise(size, 30, 0.14, 12), 'overlay');
  overlay(c, grain(size, 0.18, 17), 'overlay', 0.55);
  const g = c.getContext('2d');
  for (let i = 0; i < 240; i++) {
    g.fillStyle = `rgba(${90 + Math.random() * 60},${80 + Math.random() * 50},${60 + Math.random() * 40},${0.05 + Math.random() * 0.12})`;
    g.beginPath(); g.arc(Math.random() * size, Math.random() * size, size * 0.004 + Math.random() * size * 0.008, 0, Math.PI * 2); g.fill();
  }
  return c;
}

// ---------- خشب ----------
function woodTex(size, base = '#6b4a2a', dark = '#3d2814') {
  const c = fillBase(size, base);
  const g = c.getContext('2d');
  for (let i = 0; i < 220; i++) {
    const x = Math.random() * size;
    g.strokeStyle = `rgba(${30 + Math.random() * 60},${20 + Math.random() * 40},${10 + Math.random() * 25},${0.06 + Math.random() * 0.22})`;
    g.lineWidth = 0.6 + Math.random() * 2.6;
    g.beginPath();
    g.moveTo(x, 0);
    let cx = x;
    for (let y = 0; y <= size; y += size / 12) {
      cx += (Math.random() - 0.5) * size * 0.02;
      g.lineTo(cx, y);
    }
    g.stroke();
  }
  // عقد الخشب
  for (let i = 0; i < 4; i++) {
    const x = Math.random() * size, y = Math.random() * size;
    const r = size * (0.02 + Math.random() * 0.03);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, dark);
    grad.addColorStop(0.6, 'rgba(60,40,20,.45)');
    grad.addColorStop(1, 'rgba(60,40,20,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  overlay(c, softNoise(size, 14, 0.16, 23), 'multiply');
  return c;
}

// ---------- بلاط إسلامي هندسي (نجمة ثمانية) ----------
function tileworkTex(size) {
  const c = fillBase(size, '#0f6b63');
  const g = c.getContext('2d');
  const n = 3;                       // 3x3 وحدات
  const cell = size / n;
  const gold = '#d8b25a', cream = '#f2e6c6', deep = '#0b3d3a', blue = '#134e63';

  for (let iy = 0; iy < n; iy++) {
    for (let ix = 0; ix < n; ix++) {
      const cx = (ix + 0.5) * cell, cy = (iy + 0.5) * cell;
      const R = cell * 0.46;
      // نجمة ثمانية
      g.fillStyle = cream;
      g.beginPath();
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2 - Math.PI / 2;
        const rr = k % 2 === 0 ? R : R * 0.62;
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        k ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath(); g.fill();
      g.strokeStyle = gold; g.lineWidth = Math.max(1.4, size / 240); g.stroke();
      // مربع داخلي مائل
      g.fillStyle = deep;
      g.beginPath();
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        const rr = R * 0.46;
        const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        k ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath(); g.fill();
      g.fillStyle = gold;
      g.beginPath(); g.arc(cx, cy, R * 0.16, 0, Math.PI * 2); g.fill();
      // زخارف ركنية
      g.strokeStyle = blue; g.lineWidth = Math.max(1, size / 300);
      g.beginPath(); g.arc(cx, cy, R * 0.82, 0, Math.PI * 2); g.stroke();
      // مثلثات بين النجوم
      g.fillStyle = gold;
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        const x = cx + Math.cos(a) * cell * 0.5, y = cy + Math.sin(a) * cell * 0.5;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + Math.cos(a + 0.5) * cell * 0.14, y + Math.sin(a + 0.5) * cell * 0.14);
        g.lineTo(x + Math.cos(a - 0.5) * cell * 0.14, y + Math.sin(a - 0.5) * cell * 0.14);
        g.closePath(); g.fill();
      }
    }
  }
  overlay(c, grain(size, 0.06, 31), 'overlay', 0.35);
  return c;
}

// ---------- سجاد / كليم ----------
function carpetTex(size) {
  const c = fillBase(size, '#7d1d1d');
  const g = c.getContext('2d');
  const gold = '#e0bb62', cream = '#f3e7c9', green = '#14472f', navy = '#17233f';
  // شرايط
  const bands = 7, bh = size / bands;
  for (let i = 0; i < bands; i++) {
    g.fillStyle = i % 2 ? navy : '#6a1717';
    g.fillRect(0, i * bh, size, bh);
  }
  // معينات
  for (let iy = 0; iy < bands; iy++) {
    const n = 5;
    for (let ix = 0; ix < n; ix++) {
      const cx = (ix + 0.5) * (size / n), cy = (iy + 0.5) * bh;
      const r = Math.min(bh * 0.38, size / n * 0.38);
      g.fillStyle = iy % 2 ? gold : cream;
      g.beginPath();
      g.moveTo(cx, cy - r); g.lineTo(cx + r, cy); g.lineTo(cx, cy + r); g.lineTo(cx - r, cy);
      g.closePath(); g.fill();
      g.fillStyle = iy % 2 ? green : gold;
      g.beginPath();
      g.moveTo(cx, cy - r * 0.5); g.lineTo(cx + r * 0.5, cy); g.lineTo(cx, cy + r * 0.5); g.lineTo(cx - r * 0.5, cy);
      g.closePath(); g.fill();
    }
  }
  // إطار
  g.strokeStyle = gold; g.lineWidth = size * 0.03;
  g.strokeRect(size * 0.015, size * 0.015, size * 0.97, size * 0.97);
  overlay(c, grain(size, 0.2, 41), 'overlay', 0.35);
  return c;
}

// ---------- قماش المظلات (خطوط) ----------
function awningTex(size, a = '#b3382f', b = '#efe2c2') {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const stripes = 8, w = size / stripes;
  for (let i = 0; i < stripes; i++) {
    g.fillStyle = i % 2 ? a : b;
    g.fillRect(i * w, 0, w, size);
  }
  // نسيج
  for (let i = 0; i < size; i += 3) {
    g.fillStyle = `rgba(0,0,0,${0.03 + Math.random() * 0.05})`;
    g.fillRect(0, i, size, 1);
  }
  overlay(c, softNoise(size, 18, 0.18, 55), 'multiply');
  return c;
}

// ---------- خرائط عادية للمياه ----------
function waterNormalTex(size) {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  const h = (x, y) => {
    const u = x / size * Math.PI * 2, v = y / size * Math.PI * 2;
    return Math.sin(u * 3 + Math.sin(v * 2) * 1.4) * 0.5 + Math.sin(v * 4 + Math.cos(u * 3) * 1.2) * 0.35
      + Math.sin((u + v) * 7) * 0.15;
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = h((x + 1) % size, y) - h((x - 1 + size) % size, y);
      const dy = h(x, (y + 1) % size) - h(x, (y - 1 + size) % size);
      const nx = -dx * 2.2, ny = -dy * 2.2, nz = 1;
      const len = Math.hypot(nx, ny, nz);
      const i = (y * size + x) * 4;
      img.data[i] = ((nx / len) * 0.5 + 0.5) * 255;
      img.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255;
      img.data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255;
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ---------- سعف النخل (بشفافية) ----------
function frondTex(size) {
  const w = size, h = size / 4;
  const c = makeCanvas(w, h);
  const g = c.getContext('2d');
  g.clearRect(0, 0, w, h);
  const mid = h / 2;
  // الورقة الأساسية
  for (let x = 0; x < w; x++) {
    const t = x / w;
    const half = Math.sin(Math.min(1, t * 1.15) * Math.PI) * (h * 0.46) * (1 - t * 0.25);
    g.fillStyle = `rgba(${96 + t * 34},${150 + t * 40},${70 + t * 22},1)`;
    g.fillRect(x, mid - half, 1.2, half * 2);
  }
  // أسنان السعفة
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 26; i++) {
    const t = i / 26;
    const x = t * w;
    const half = Math.sin(Math.min(1, t * 1.15) * Math.PI) * (h * 0.5);
    g.fillStyle = 'rgba(0,0,0,0.55)';
    g.beginPath();
    g.moveTo(x, mid - half);
    g.lineTo(x + w / 40, mid - half * 0.62);
    g.lineTo(x, mid);
    g.closePath(); g.fill();
    g.beginPath();
    g.moveTo(x, mid + half);
    g.lineTo(x + w / 40, mid + half * 0.62);
    g.lineTo(x, mid);
    g.closePath(); g.fill();
  }
  g.globalCompositeOperation = 'source-over';
  // العرق الوسط
  g.strokeStyle = 'rgba(120,150,70,0.95)';
  g.lineWidth = Math.max(1.5, h / 34);
  g.beginPath(); g.moveTo(0, mid); g.lineTo(w, mid); g.stroke();
  return c;
}

// ---------- سحاب ----------
function cloudTex(size) {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  g.clearRect(0, 0, size, size);
  for (let i = 0; i < 34; i++) {
    const x = size * (0.1 + Math.random() * 0.8);
    const y = size * (0.3 + Math.random() * 0.4);
    const r = size * (0.05 + Math.random() * 0.16);
    const grad = g.createRadialGradient(x, y, 0, x, y, r);
    grad.addColorStop(0, 'rgba(255,255,255,.92)');
    grad.addColorStop(0.55, 'rgba(255,255,255,.55)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return c;
}

// ---------- مشربية / نجمة النافذة (alpha) ----------
function latticeTex(size) {
  const c = makeCanvas(size, size);
  const g = c.getContext('2d');
  g.fillStyle = '#2b1b0e';
  g.fillRect(0, 0, size, size);
  g.strokeStyle = '#7a5432';
  g.lineWidth = Math.max(2, size / 64);
  const n = 6, step = size / n;
  for (let i = 0; i <= n; i++) {
    g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step, size); g.stroke();
    g.beginPath(); g.moveTo(0, i * step); g.lineTo(size, i * step); g.stroke();
  }
  // دوائر مشربية
  g.strokeStyle = '#8a6038';
  g.lineWidth = Math.max(1.5, size / 90);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      g.beginPath();
      g.arc((x + 0.5) * step, (y + 0.5) * step, step * 0.34, 0, Math.PI * 2);
      g.stroke();
    }
  }
  return c;
}

export function createAssets(renderer, quality) {
  const S = quality.textureSize || 512;
  const aniso = Math.min(quality.anisotropy || 4, renderer.capabilities.getMaxAnisotropy());

  const mk = (canvas, repeat = 1, srgb = true) => {
    const t = new THREE.CanvasTexture(canvas);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, repeat);
    t.anisotropy = aniso;
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return t;
  };

  const tex = {
    plaster: mk(plasterTex(S, '#dccbaa')),
    plasterCool: mk(plasterTex(S, '#cfc3a8')),
    stone: mk(stoneBlocksTex(S)),
    paving: mk(pavingTex(S)),
    sand: mk(sandTex(S)),
    wood: mk(woodTex(S)),
    woodDark: mk(woodTex(S, '#4a3018', '#241406')),
    tile: mk(tileworkTex(S)),
    carpet: mk(carpetTex(S)),
    awningRed: mk(awningTex(S, '#b3382f', '#efe2c2')),
    awningGreen: mk(awningTex(S, '#1f6b4a', '#e9dcbb')),
    awningBlue: mk(awningTex(S, '#1f4b6b', '#e6dcc2')),
    awningGold: mk(awningTex(S, '#a8802c', '#f2e6c6')),
    water: mk(waterNormalTex(S), 1, false),
    cloud: mk(cloudTex(S)),
    lattice: mk(latticeTex(S)),
    frond: mk(frondTex(S), 1, true),
  };

  const mat = {
    ground: new THREE.MeshStandardMaterial({ map: tex.sand, color: 0xf0dfbc, roughness: 0.97, metalness: 0 }),
    paving: new THREE.MeshStandardMaterial({ map: tex.paving, color: 0xbdb2a0, roughness: 0.9, metalness: 0 }),
    plaster: new THREE.MeshStandardMaterial({ map: tex.plaster, roughness: 0.88, metalness: 0 }),
    plasterWarm: new THREE.MeshStandardMaterial({ map: tex.plaster, color: 0xe8d9b8, roughness: 0.9, metalness: 0 }),
    plasterCool: new THREE.MeshStandardMaterial({ map: tex.plasterCool, color: 0xdfe0cf, roughness: 0.9, metalness: 0 }),
    plasterPink: new THREE.MeshStandardMaterial({ map: tex.plaster, color: 0xe3c3a5, roughness: 0.9, metalness: 0 }),
    plasterWhite: new THREE.MeshStandardMaterial({ map: tex.plaster, color: 0xf6efdd, roughness: 0.92, metalness: 0 }),
    plasterOchre: new THREE.MeshStandardMaterial({ map: tex.plaster, color: 0xd8ac74, roughness: 0.9, metalness: 0 }),
    plasterRose: new THREE.MeshStandardMaterial({ map: tex.plaster, color: 0xd9b3a2, roughness: 0.9, metalness: 0 }),
    plasterSage: new THREE.MeshStandardMaterial({ map: tex.plaster, color: 0xcdd3bb, roughness: 0.9, metalness: 0 }),
    stone: new THREE.MeshStandardMaterial({ map: tex.stone, color: 0xe6d3ad, roughness: 0.85, metalness: 0 }),
    stoneDark: new THREE.MeshStandardMaterial({ map: tex.stone, color: 0xbda98a, roughness: 0.8, metalness: 0 }),
    wood: new THREE.MeshStandardMaterial({ map: tex.wood, roughness: 0.72, metalness: 0 }),
    woodDark: new THREE.MeshStandardMaterial({ map: tex.woodDark, roughness: 0.68, metalness: 0 }),
    tile: new THREE.MeshStandardMaterial({ map: tex.tile, roughness: 0.35, metalness: 0.12 }),
    carpet: new THREE.MeshStandardMaterial({ map: tex.carpet, roughness: 0.95, metalness: 0 }),
    gold: new THREE.MeshStandardMaterial({ color: 0xd8b25a, roughness: 0.28, metalness: 0.92 }),
    goldDull: new THREE.MeshStandardMaterial({ color: 0xb08f42, roughness: 0.45, metalness: 0.75 }),
    brass: new THREE.MeshStandardMaterial({ color: 0x8f6b2f, roughness: 0.42, metalness: 0.8 }),
    water: new THREE.MeshStandardMaterial({
      color: 0x3d8f96, roughness: 0.14, metalness: 0.0, transparent: true, opacity: 0.82,
      emissive: 0x0d2a2c, emissiveIntensity: 0.6,
      normalMap: tex.water, normalScale: new THREE.Vector2(0.6, 0.6),
    }),
    glassDark: new THREE.MeshStandardMaterial({ color: 0x141a18, roughness: 0.25, metalness: 0.4 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x3f6b34, roughness: 0.85, metalness: 0, flatShading: true }),
    leafPalm: new THREE.MeshStandardMaterial({ map: tex.frond, color: 0x9fc471, transparent: false, alphaTest: 0.4, roughness: 0.8, metalness: 0, side: THREE.DoubleSide }),
    leafDark: new THREE.MeshStandardMaterial({ color: 0x2f5730, roughness: 0.88, metalness: 0, flatShading: true }),
    awningRed: new THREE.MeshStandardMaterial({ map: tex.awningRed, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
    awningGreen: new THREE.MeshStandardMaterial({ map: tex.awningGreen, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
    awningBlue: new THREE.MeshStandardMaterial({ map: tex.awningBlue, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
    awningGold: new THREE.MeshStandardMaterial({ map: tex.awningGold, roughness: 0.9, metalness: 0, side: THREE.DoubleSide }),
    lattice: new THREE.MeshStandardMaterial({ map: tex.lattice, roughness: 0.7, metalness: 0 }),
    clay: new THREE.MeshStandardMaterial({ color: 0xa9583a, roughness: 0.9, metalness: 0 }),
    clayDark: new THREE.MeshStandardMaterial({ color: 0x7c3d28, roughness: 0.9, metalness: 0 }),
    clothCream: new THREE.MeshStandardMaterial({ color: 0xe8dcc0, roughness: 0.95, metalness: 0, side: THREE.DoubleSide }),
    lanternGlass: new THREE.MeshStandardMaterial({
      color: 0xffcf7a, emissive: 0xffb347, emissiveIntensity: 0.25, roughness: 0.3, metalness: 0.1,
    }),
    sphinxBody: new THREE.MeshStandardMaterial({ color: 0xe0cba4, roughness: 0.93, metalness: 0.02, emissive: 0x2a2318, emissiveIntensity: 0.5 }),
    sphinxDark: new THREE.MeshStandardMaterial({ color: 0xcbb086, roughness: 0.95, metalness: 0.02, emissive: 0x241d13, emissiveIntensity: 0.5 }),
    domeGreen: new THREE.MeshStandardMaterial({ color: 0x1d6b52, roughness: 0.38, metalness: 0.22 }),
    domeInner: new THREE.MeshStandardMaterial({ color: 0xf0e2c0, roughness: 0.9, metalness: 0, side: THREE.BackSide }),
    marble: new THREE.MeshStandardMaterial({ map: tex.paving, color: 0xe6ddc9, roughness: 0.6, metalness: 0.04 }),
    cloud: new THREE.MeshBasicMaterial({ map: tex.cloud, transparent: true, opacity: 0.85, depthWrite: false }),
  };

  // لون الإضاءة غير المباشرة بيتظبط من sky.js
  mat.lanternGlass.userData.glow = true;

  return { tex, mat, aniso };
}
