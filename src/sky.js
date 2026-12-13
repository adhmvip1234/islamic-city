// sky.js — سماء حقيقية بدورة ليل ونهار كاملة: شمس، قمر، نجوم، سحاب متحرك، ضباب وغبار
import * as THREE from 'three';

const C = (hex) => new THREE.Color(hex);
const PAL = {
  dayTop: C(0x2f6fae), dayBot: C(0xcfe0e6),
  goldTop: C(0x3d5f92), goldBot: C(0xf0b26a),
  duskTop: C(0x1b2a4a), duskBot: C(0xd97b4a),
  nightTop: C(0x03060f), nightBot: C(0x0d1730),
};

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function createSky(scene, renderer, quality) {
  const group = new THREE.Group();
  group.name = 'sky';
  scene.add(group);

  // ---------- قبة السماء ----------
  const uniforms = {
    uTop: { value: PAL.dayTop.clone() },
    uBot: { value: PAL.dayBot.clone() },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) },
    uSunColor: { value: C(0xfff0c0) },
    uHaze: { value: 0.35 },
    uNight: { value: 0 },
  };
  const domeMat = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */`
      varying vec3 vDir;
      void main(){
        vDir = normalize(position);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uTop, uBot, uSunColor;
      uniform vec3 uSunDir;
      uniform float uHaze, uNight;
      varying vec3 vDir;
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
        float band = pow(clamp(1.0 - abs(d.y), 0.0, 1.0), 2.2);
        vec3 col = mix(uBot, uTop, smoothstep(0.48, 0.92, h));
        col = mix(col, uBot * 1.06, band * uHaze);
        // توهج الشمس + غروب برتقالي حوالين الأفق
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * pow(sd, 220.0) * 1.4;
        col += uSunColor * pow(sd, 12.0) * 0.22 * (1.0 - uNight);
        col += uSunColor * pow(sd, 3.0) * 0.06 * (1.0 - uNight);
        // نجوم خفيفة في القبة نفسها (نقطة صغيرة) وقت الليل
        float star = step(0.9993, fract(sin(dot(d.xy * 900.0, vec2(12.9898, 78.233))) * 43758.5453));
        col += vec3(star) * uNight * 0.7;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(480, 32, 20), domeMat);
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  group.add(dome);

  // ---------- الشمس والقمر ----------
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xfff3cf, transparent: true, opacity: 1, depthWrite: false, fog: false });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(16, 24), sunMat);
  sun.renderOrder = -9;
  group.add(sun);

  const moonMat = new THREE.MeshBasicMaterial({ color: 0xdfe8ff, transparent: true, opacity: 0.9, depthWrite: false, fog: false });
  const moon = new THREE.Mesh(new THREE.CircleGeometry(9, 20), moonMat);
  moon.renderOrder = -9;
  group.add(moon);

  // ---------- نجوم ----------
  const starGeo = new THREE.BufferGeometry();
  const starCount = 1100;
  const pos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const u = Math.random() * Math.PI * 2;
    const v = Math.acos(Math.random() * 0.98);
    const r = 430;
    pos[i * 3] = r * Math.sin(v) * Math.cos(u);
    pos[i * 3 + 1] = r * Math.cos(v) + 20;
    pos[i * 3 + 2] = r * Math.sin(v) * Math.sin(u);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const starMat = new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: 0, depthWrite: false, fog: false });
  const stars = new THREE.Points(starGeo, starMat);
  stars.renderOrder = -8;
  group.add(stars);

  // ---------- سحاب ----------
  const clouds = [];
  const cloudGeo = new THREE.PlaneGeometry(230, 115);
  const cloudCount = quality.cloudCount || 5;
  for (let i = 0; i < cloudCount; i++) {
    const m = new THREE.Mesh(cloudGeo, new THREE.MeshBasicMaterial({
      map: null, transparent: true, opacity: 0.5, depthWrite: false, fog: false, color: 0xffffff, side: THREE.DoubleSide,
    }));
    m.position.set((Math.random() - 0.5) * 620, 78 + Math.random() * 62, (Math.random() - 0.5) * 620);
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = Math.random() * Math.PI;
    m.userData.speed = 0.6 + Math.random() * 1.4;
    m.userData.baseOpacity = 0.45 + Math.random() * 0.35;
    m.renderOrder = -7;
    clouds.push(m);
    group.add(m);
  }

  // ---------- الإضاءة ----------
  const sunLight = new THREE.DirectionalLight(0xffe6b8, 3.2);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(quality.shadowMapSize, quality.shadowMapSize);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 190;
  sunLight.shadow.camera.left = -48;
  sunLight.shadow.camera.right = 48;
  sunLight.shadow.camera.top = 48;
  sunLight.shadow.camera.bottom = -48;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.03;
  scene.add(sunLight);
  scene.add(sunLight.target);

  const hemi = new THREE.HemisphereLight(0xa9c8e8, 0x8a7350, 0.55);
  scene.add(hemi);
  const amb = new THREE.AmbientLight(0xffffff, 0.13);
  scene.add(amb);

  const fogColor = new THREE.Color(0xcfe0e6);
  scene.fog = new THREE.Fog(fogColor.getHex(), 40, quality.viewDistance);

  const state = {
    tod: 0.63,
    sunDir: new THREE.Vector3(0, 1, 0),
    night: 0,
    golden: 0,
    dayF: 1,
  };

  const tmpTop = new THREE.Color(), tmpBot = new THREE.Color(), tmpSun = new THREE.Color();

  function setCloudTexture(tex) {
    clouds.forEach((c) => { c.material.map = tex; c.material.needsUpdate = true; });
  }

  function applyQuality(q) {
    sunLight.castShadow = q.shadows;
    sunLight.shadow.mapSize.set(q.shadowMapSize, q.shadowMapSize);
    if (sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
    const far = Math.max(q.viewDistance * 2.8, 640);
    scene.fog.far = far;
    scene.fog.near = Math.max(70, far * 0.30);
    clouds.forEach((c, i) => { c.visible = i < q.cloudCount; });
    starMat.opacity = Math.min(starMat.opacity, 1);
  }

  function update(tod, dt, camPos) {
    state.tod = tod % 1;
    const theta = (state.tod - 0.25) * Math.PI * 2;
    const elev = Math.sin(theta) * 1.15;               // ارتفاع الشمس
    const phi = Math.cos(theta);                       // شرق → غرب
    const dir = new THREE.Vector3(Math.cos(elev) * phi, Math.sin(elev), 0.34 * Math.cos(elev) + 0.12 * phi);
    dir.normalize();
    state.sunDir.copy(dir);

    const y = dir.y;
    const dayF = smooth(-0.02, 0.22, y);
    const nightF = 1 - smooth(-0.16, 0.06, y);
    const goldF = Math.max(0, 1 - Math.abs(y) / 0.30) * (y > -0.14 ? 1 : 0);
    state.dayF = dayF; state.night = nightF; state.golden = goldF;

    // ألوان السماء
    tmpTop.copy(PAL.nightTop).lerp(PAL.dayTop, dayF);
    tmpBot.copy(PAL.nightBot).lerp(PAL.dayBot, dayF);
    if (goldF > 0.01) {
      tmpTop.lerp(PAL.goldTop, goldF * 0.55);
      tmpBot.lerp(y > 0 ? PAL.goldBot : PAL.duskBot, goldF * 0.8);
    }
    uniforms.uTop.value.copy(tmpTop);
    uniforms.uBot.value.copy(tmpBot);
    uniforms.uSunDir.value.copy(dir);
    uniforms.uNight.value = nightF;
    uniforms.uHaze.value = 0.22 + goldF * 0.45;

    // الشمس والقمر
    const camPosV = camPos || new THREE.Vector3();
    sun.position.copy(camPosV).addScaledVector(dir, 400);
    sun.lookAt(camPosV);
    sunMat.color.copy(tmpSun.setHex(0xfff3cf)).lerp(C(0xff9a3c), goldF * 0.85);
    sunMat.opacity = smooth(-0.10, 0.02, y);
    moon.position.copy(camPosV).addScaledVector(dir.clone().negate(), 400);
    moon.lookAt(camPosV);
    moonMat.opacity = nightF * 0.95;
    starMat.opacity = nightF * 0.9;
    dome.position.copy(camPosV);
    stars.position.copy(camPosV);

    // السحاب
    clouds.forEach((c) => {
      c.position.x += c.userData.speed * dt;
      if (c.position.x > 380) c.position.x = -380;
      const tint = 0.45 + dayF * 0.55;
      c.material.color.setRGB(tint, tint * (0.94 + goldF * 0.06), tint * (0.95 + nightF * 0.2));
      c.material.opacity = c.userData.baseOpacity * (0.35 + dayF * 0.75);
    });

    // الإضاءة
    const sunI = Math.max(0, y) * 3.0 + 0.05;
    sunLight.intensity = sunI;
    sunLight.color.copy(tmpSun.setHex(0xfff1d0)).lerp(C(0xffb066), goldF * 0.9);
    if (y < -0.02) {                      // القمر بينوّر بلطف بالليل
      const moonDir = dir.clone().negate();
      sunLight.position.copy(camPosV).addScaledVector(moonDir, 70);
      sunLight.color.setHex(0xa8c0e8);
      sunLight.intensity = 0.75 * nightF;
    } else {
      sunLight.position.copy(camPosV).addScaledVector(dir, 70);
    }
    sunLight.target.position.copy(camPosV);
    sunLight.target.updateMatrixWorld();

    hemi.intensity = 0.09 + dayF * 0.42 + nightF * 0.30;
    hemi.color.copy(tmpTop).lerp(C(0xffffff), 0.25);
    hemi.groundColor.setHex(0x8a7350).lerp(C(0x2a3550), nightF);
    amb.intensity = 0.04 + dayF * 0.06;

    // ضباب بلون الأفق
    fogColor.copy(tmpBot).lerp(tmpTop, 0.25);
    if (scene.fog) scene.fog.color.copy(fogColor);

    renderer.toneMappingExposure = 0.78 + dayF * 0.20 + goldF * 0.12 + nightF * 0.55;

    return state;
  }

  const LABELS = [
    [0.22, 'العشاء'], [0.30, 'الفجر'], [0.42, 'الصبح'], [0.56, 'الظهر'],
    [0.70, 'العصر'], [0.80, 'المغرب'], [0.86, 'العشاء'],
  ];
  function label(tod = state.tod) {
    for (const [t, l] of LABELS) if (tod < t) return l;
    return 'الليل';
  }

  return { group, update, applyQuality, setCloudTexture, sunLight, hemi, state, label, uniforms };
}
