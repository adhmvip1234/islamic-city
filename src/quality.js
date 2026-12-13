// quality.js — مستويات الجودة، كشف الجهاز، والضبط التلقائي على الأداء
export const PRESETS = {
  low: {
    name: 'low', label: 'منخفض',
    pixelRatio: 0.85, shadows: false, shadowMapSize: 512, textureSize: 512, anisotropy: 2,
    viewDistance: 115, cloudCount: 3, treeDensity: 0.6, waterAnim: false, dust: false,
    envMap: false, lanternLights: 0, detailProps: 0.55, maxFps: 60, antialias: false,
  },
  medium: {
    name: 'medium', label: 'متوسط',
    pixelRatio: 1.0, shadows: true, shadowMapSize: 1024, textureSize: 512, anisotropy: 4,
    viewDistance: 140, cloudCount: 5, treeDensity: 0.8, waterAnim: true, dust: false,
    envMap: false, lanternLights: 1, detailProps: 0.8, maxFps: 60, antialias: true,
  },
  high: {
    name: 'high', label: 'عالي',
    pixelRatio: 1.35, shadows: true, shadowMapSize: 2048, textureSize: 1024, anisotropy: 8,
    viewDistance: 200, cloudCount: 7, treeDensity: 1.0, waterAnim: true, dust: true,
    envMap: true, lanternLights: 3, detailProps: 1.0, maxFps: 60, antialias: true,
  },
  ultra: {
    name: 'ultra', label: 'فائق',
    pixelRatio: 2.0, shadows: true, shadowMapSize: 2048, textureSize: 1024, anisotropy: 16,
    viewDistance: 280, cloudCount: 10, treeDensity: 1.25, waterAnim: true, dust: true,
    envMap: true, lanternLights: 5, detailProps: 1.25, maxFps: 60, antialias: true,
  },
};

const ORDER = ['low', 'medium', 'high', 'ultra'];

export function detectDevice(renderer) {
  const gl = renderer.getContext();
  let gpu = '';
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) gpu = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
  } catch (e) { /* بعض المتصفحات بتمنع */ }
  const g = gpu.toLowerCase();
  const mem = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const mobile = /android|iphone|ipad|mobile/i.test(navigator.userAgent);

  let score = 0;
  if (/swiftshader|software|llvmpipe|basic render/.test(g)) score = 0;
  else if (/mali-4|mali-t|adreno \(tm\) [3-5]|powervr sgx|intel hd graphics [2-4]/.test(g)) score = 1;
  else if (/mali-g[0-6]|adreno \(tm\) 6|adreno \(tm\) 7|apple gpu|apple m/.test(g)) score = 2;
  else if (/nvidia|geforce|radeon rx|apple m[1-9]|rtx|arc a/.test(g)) score = 3;
  else score = mobile ? 1 : 2;

  if (mem <= 2) score = Math.min(score, 1);
  if (cores <= 4) score = Math.min(score, 2);
  const preset = ORDER[Math.min(score, 2)];
  return { gpu, mem, cores, mobile, preset };
}

export class QualityManager {
  constructor(renderer) {
    this.renderer = renderer;
    this.detected = detectDevice(renderer);
    this.auto = true;
    this.mode = 'auto';                 // 'auto' | preset name
    this.settings = { ...PRESETS[this.detected.preset] };
    this.base = this.detected.preset;
    this.resScale = 1;                  // من الإعدادات
    this.viewOverride = null;
    this.maxFps = 60;
    this.listeners = [];
    this._fpsAvg = 60;
    this._lowTime = 0;
    this._highTime = 0;
  }

  onApply(fn) { this.listeners.push(fn); }

  get pixelRatio() {
    return Math.min(window.devicePixelRatio || 1, 2) * this.settings.pixelRatio * this.resScale;
  }

  apply(renderer = this.renderer) {
    const s = this.settings;
    renderer.setPixelRatio(Math.min(2.5, Math.max(0.5, this.pixelRatio)));
    renderer.shadowMap.enabled = s.shadows;
    renderer.shadowMap.type = s.shadows ? (s.shadowMapSize >= 2048 ? 2 /* PCFSoft */ : 1) : 0;
    this.listeners.forEach((fn) => fn(s));
  }

  setMode(mode) {
    this.mode = mode;
    if (mode === 'auto') {
      this.auto = true;
      this.base = this.detected.preset;
      this.settings = { ...PRESETS[this.base] };
    } else {
      this.auto = false;
      this.base = mode;
      this.settings = { ...PRESETS[mode] };
    }
    this.settings.maxFps = this.maxFps;
    if (this.viewOverride) this.settings.viewDistance = this.viewOverride;
    this.apply();
    return this.settings;
  }

  setResScale(v) { this.resScale = v; this.apply(); }
  setMaxFps(v) { this.maxFps = v; this.settings.maxFps = v; }
  setViewDistance(v) { this.viewOverride = v; this.settings.viewDistance = v; this.apply(); }
  setShadows(on) { this.settings.shadows = on; this.apply(); }
  setEffects(on) {
    this.settings.dust = on;
    this.settings.waterAnim = on;
    this.apply();
  }

  // بيراقب الإطارات ويوطّي/يعلّي الجودة لوحده
  update(dt, fps) {
    this._fpsAvg = this._fpsAvg * 0.92 + fps * 0.08;
    if (!this.auto) return null;
    const idx = ORDER.indexOf(this.base);

    if (this._fpsAvg < 26) {
      this._lowTime += dt; this._highTime = 0;
    } else if (this._fpsAvg > 55) {
      this._highTime += dt; this._lowTime = 0;
    } else {
      this._lowTime = Math.max(0, this._lowTime - dt * 0.5);
      this._highTime = Math.max(0, this._highTime - dt * 0.5);
    }

    if (this._lowTime > 2.5 && idx > 0) {
      this.base = ORDER[idx - 1];
      this._lowTime = 0;
      this.settings = { ...PRESETS[this.base] };
      this.settings.maxFps = this.maxFps;
      if (this.viewOverride) this.settings.viewDistance = this.viewOverride;
      this.apply();
      return { dir: 'down', preset: this.base };
    }
    const ceiling = ORDER.indexOf(this.detected.preset);
    if (this._highTime > 8 && idx < ceiling) {
      this.base = ORDER[idx + 1];
      this._highTime = 0;
      this.settings = { ...PRESETS[this.base] };
      this.settings.maxFps = this.maxFps;
      if (this.viewOverride) this.settings.viewDistance = this.viewOverride;
      this.apply();
      return { dir: 'up', preset: this.base };
    }
    return null;
  }
}
