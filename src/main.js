import { T, colliders, finish, updateDetail, nightAmount } from './kit.js';
import { buildShops } from './shops.js';
import {
  buildStreet,
  animateStreet,
  batchWalkers,
  groundMeshes,
  warmPoints,
  groundMaterials,
} from './street.js';
import { streetAudio } from './audio.js';
import { fixtures } from './details.js';
import { createGlass, createRoadReflection } from './surfaces.js';
import { shops } from './catalog.js';

const $ = (id) => document.getElementById(id);
const icons = {
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
  moon: '<path d="M20 14.3A8 8 0 0 1 9.7 4a8.5 8.5 0 1 0 10.3 10.3Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2"/>',
  map: '<path d="m3 5 6-2 6 3 6-2v15l-6 2-6-3-6 2zM9 3v15m6-12v15"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.3a2.6 2.6 0 1 1 4 2.3c-1.5.8-1.6 1.5-1.6 2.7m.1 2v.2"/>',
};
const svg = (name) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  icons[name] +
  '</svg>';
$('audio').innerHTML = svg('mute');
$('map-btn').innerHTML = svg('map');
$('help-btn').innerHTML = svg('help');
$('time-icon').innerHTML = svg('moon');
async function boot() {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  $('game').appendChild(renderer.domElement);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(67, 1, 0.065, 240);
  camera.rotation.order = 'YXZ';
  let yaw = 0.245,
    pitch = 0.066;
  camera.position.set(0.55, 1.69, 99);
  camera.rotation.set(pitch, yaw, 0);
  let ratio = Math.min(window.devicePixelRatio || 1, 1.55);
  function resize() {
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);
  const hemi = new T.HemisphereLight(0xc1d4f2, 0xa98674, 1.05);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffdab0, 1.15);
  scene.add(sun, sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -27, right: 27, top: 29, bottom: -29, near: 1, far: 120 });
  sun.shadow.normalBias = 0.037;
  sun.shadow.bias = -0.00018;
  sun.shadow.camera.updateProjectionMatrix();
  const fog = new T.FogExp2(0x9d9593, 0.0105);
  scene.fog = fog;
  const sky = new T.Mesh(
    new T.SphereGeometry(205, 32, 16),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: { uNight: nightAmount },
      vertexShader:
        'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 v;uniform float uNight;
 float skyHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(skyHash(i),skyHash(i+vec2(1,0)),f.x),mix(skyHash(i+vec2(0,1)),skyHash(i+vec2(1)),f.x),f.y);}
 void main(){
 vec3 d=normalize(v);float t=clamp(d.y,0.,1.);float west=pow(max(0.,dot(d,normalize(vec3(-.66,.06,-.7)))),4.);
 vec3 blue=mix(vec3(.55,.51,.54),vec3(.125,.21,.36),smoothstep(0.,.67,t));
 blue+=vec3(.19,.08,.03)*west*exp(-t*4.);
 vec3 day=mix(vec3(.80,.84,.83),vec3(.28,.57,.84),smoothstep(0.,.82,t));
 vec2 skyUV=d.xz/(.26+max(d.y,.0));skyUV*=vec2(2.8,6.2);
 float cirrus=.54*noise2(skyUV)+.28*noise2(skyUV*2.05)+.13*noise2(skyUV*4.1)+.05*noise2(skyUV*8.);
 float clouds=smoothstep(.49,.78,cirrus)*smoothstep(.02,.24,t)*(1.-smoothstep(.50,.98,t));
 blue=mix(blue,vec3(.63,.49,.49),clouds*.40);day=mix(day,vec3(.91,.91,.86),clouds*.61);
 float moon=length(d-normalize(vec3(-.19,.40,-1.)));
 blue+=vec3(.77,.71,.58)*(1.-smoothstep(.012,.015,moon))+.08*vec3(1.,.9,.8)*exp(-moon*34.);
 vec3 c=mix(day,blue,uNight);
 gl_FragColor=vec4(pow(c,vec3(2.2)),1.);
 #include <colorspace_fragment>
 }`,
    })
  );
  scene.add(sky);
  sky.renderOrder = -10;
  buildShops();
  buildStreet(scene);
  finish(scene);
  createGlass(scene, nightAmount);
  const updateReflection = createRoadReflection(renderer, scene, camera, groundMeshes);
  const pose = batchWalkers(scene);
  pose();
  const lamps = Array.from({ length: 4 }, () => {
    const light = new T.PointLight(0xffcf97, 14, 8, 2);
    scene.add(light);
    return light;
  });
  let lightCentre = new T.Vector3(1e4, 0, 0);
  function nearLights() {
    if (lightCentre.distanceToSquared(camera.position) < 0.9) return;
    lightCentre.copy(camera.position);
    const distance = (f) => (f[0] - camera.position.x) ** 2 + (f[2] - camera.position.z) ** 2;
    const ordered = fixtures.slice().sort((a, b) => distance(a) - distance(b));
    lamps.forEach((lamp, i) => lamp.position.set(...ordered[i]));
  }
  const haloTex = (() => {
    let c = document.createElement('canvas');
    c.width = c.height = 64;
    let g = c.getContext('2d'),
      a = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    a.addColorStop(0, 'rgba(255,211,148,.73)');
    a.addColorStop(0.08, 'rgba(255,179,106,.42)');
    a.addColorStop(0.31, 'rgba(255,164,89,.11)');
    a.addColorStop(1, 'rgba(255,152,65,0)');
    g.fillStyle = a;
    g.fillRect(0, 0, 64, 64);
    return new T.CanvasTexture(c);
  })();
  const haloMat = new T.MeshBasicMaterial({
    map: haloTex,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const halos = new T.InstancedMesh(new T.PlaneGeometry(), haloMat, warmPoints.length);
  halos.frustumCulled = false;
  halos.renderOrder = 2;
  scene.add(halos);
  const dummy = new T.Object3D();
  function aimHalos() {
    warmPoints.forEach(([x, y, z, s], i) => {
      dummy.position.set(x, y, z);
      dummy.quaternion.copy(camera.quaternion);
      dummy.scale.setScalar(s * 3.7);
      dummy.updateMatrix();
      halos.setMatrixAt(i, dummy.matrix);
    });
    halos.instanceMatrix.needsUpdate = true;
  }
  let night = true,
    playing = false,
    ever = false,
    drag = false,
    manual = false,
    touch = matchMedia('(pointer:coarse)').matches;
  let time = 0,
    last = performance.now(),
    hudTick = 0,
    shadowZ = Infinity,
    bob = 0,
    joyX = 0,
    joyY = 0,
    touchRun = false,
    slow = 0,
    period = 0,
    frames = 0,
    measuredFPS = 0,
    started = false;
  const down = new Set();
  const canvas = renderer.domElement;
  const mini = $('mini').getContext('2d');
  let toastTimer;
  const tell = (msg) => {
    $('toast').textContent = msg;
    $('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => $('toast').classList.remove('show'), 1600);
  };
  function setTime() {
    night = !night;
    $('time-icon').innerHTML = svg(night ? 'moon' : 'sun');
    $('hour').textContent = night ? '18:40' : '10:20';
    tell(night ? '傍晚 · 街灯亮起' : '日间 · 上午十点二十分');
  }
  const ambient = streetAudio();
  $('audio').onclick = () => {
    try {
      const on = ambient.toggle(true);
      $('audio').innerHTML = svg(on ? 'sound' : 'mute');
      $('audio').setAttribute('aria-pressed', String(on));
      tell(on ? '街声已开启' : '街声已关闭');
    } catch {
      tell('当前浏览器无法启用声音');
    }
  };
  $('time').onclick = setTime;
  function clearInput() {
    down.clear();
    joyX = joyY = 0;
    touchRun = false;
    drag = false;
    $('pad').firstElementChild.style.transform = '';
  }
  function viewState(on) {
    playing = on;
    ambient.mix(on);
    clearInput();
    $('intro').hidden = on;
    $('reticle').hidden = !on;
    $('active-location').hidden = !on;
    $('touch').hidden = !on || !touch;
    if (ever && !on) {
      $('intro').querySelector('h1').textContent = '漫步小憩';
      $('intro').querySelector('p').textContent = '街灯还亮着，随时继续出发。';
      $('start').innerHTML = '继续漫步 <span>↗</span>';
    }
  }
  async function play() {
    if (!$('sheet').hidden) return;
    ever = true;
    viewState(true);
    manual = touch;
    if (!touch) {
      try {
        if (!canvas.requestPointerLock) throw Error();
        await canvas.requestPointerLock();
      } catch {
        manual = true;
        if (playing) tell('按住鼠标拖动视角 · Esc 暂停');
      }
    }
  }
  function pause() {
    viewState(false);
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }
  $('start').onclick = play;
  canvas.addEventListener('click', () => {
    if (!playing && $('sheet').hidden) play();
  });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) manual = false;
    else if (playing && !manual) pause();
  });
  function look(dx, dy) {
    yaw -= dx * 0.0021;
    pitch = T.MathUtils.clamp(pitch - dy * 0.0021, -1.28, 1.31);
  }
  document.addEventListener('mousemove', (e) => {
    if (playing && document.pointerLockElement === canvas) look(e.movementX, e.movementY);
  });
  let px = 0,
    py = 0,
    lookPointer = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!playing || document.pointerLockElement === canvas) return;
    drag = true;
    lookPointer = e.pointerId;
    px = e.clientX;
    py = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!playing || !drag || e.pointerId !== lookPointer || document.pointerLockElement === canvas)
      return;
    look(e.clientX - px, e.clientY - py);
    px = e.clientX;
    py = e.clientY;
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = false;
    lookPointer = null;
  });
  const pad = $('pad');
  function stick(e) {
    const r = pad.getBoundingClientRect();
    joyX = T.MathUtils.clamp((e.clientX - r.left - r.width / 2) / 34, -1, 1);
    joyY = T.MathUtils.clamp((e.clientY - r.top - r.height / 2) / 34, -1, 1);
    pad.firstElementChild.style.transform = 'translate(' + joyX * 20 + 'px,' + joyY * 20 + 'px)';
  }
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    stick(e);
  };
  pad.onpointermove = (e) => {
    if (pad.hasPointerCapture(e.pointerId)) stick(e);
  };
  pad.onlostpointercapture = () => {
    joyX = joyY = 0;
    pad.firstElementChild.style.transform = '';
  };
  $('run').onpointerdown = (e) => {
    $('run').setPointerCapture(e.pointerId);
    touchRun = true;
  };
  $('run').onlostpointercapture = () => (touchRun = false);
  function sheet(kind) {
    if (playing) pause();
    $('sheet').hidden = false;
    $('sheet-title').textContent = kind === 'map' ? '街区导览' : '漫步操作';
    if (kind === 'map') {
      const entries = shops.slice().sort((a, b) => a.i - b.i || a.side - b.side);
      $('sheet-body').innerHTML =
        '<p>从南向北约 200 米。左列为西侧，右列为东侧。标有「可入」的店铺可以直接步入。</p><div class="directory">' +
        entries
          .map(
            (s) =>
              '<div><small>' +
              String(s.i * 2 + (s.side < 0 ? 1 : 2)).padStart(2, '0') +
              '</small>' +
              s.name +
              (s.enter ? '<em>可入</em>' : '') +
              '</div>'
          )
          .join('') +
        '</div>';
    } else
      $('sheet-body').innerHTML =
        '<dl><dt>W A S D / 方向键</dt><dd>前后左右移动</dd><dt>鼠标</dt><dd>环顾街景</dd><dt>Shift + 移动</dt><dd>奔跑</dd><dt>N / M / H</dt><dd>昼夜 / 导览 / 操作</dd><dt>Esc</dt><dd>暂停漫步或关闭导览</dd></dl><p>朝敞开的店门走即可入店。触屏可用左侧摇杆移动，在画面上滑动转向。</p>';
    $('close').focus();
  }
  function closeSheet() {
    $('sheet').hidden = true;
    $('start').focus();
  }
  $('map-btn').onclick = () => sheet('map');
  $('help-btn').onclick = () => sheet('help');
  $('close').onclick = closeSheet;
  $('sheet').onclick = (e) => {
    if (e.target === $('sheet')) closeSheet();
  };
  addEventListener('keydown', (e) => {
    if (!started) return;
    if (e.code === 'Escape') {
      if (!$('sheet').hidden) closeSheet();
      else if (playing) pause();
      return;
    }
    if (!$('sheet').hidden) return;
    if (!e.repeat) {
      if (e.code === 'KeyN') {
        setTime();
        return;
      }
      if (e.code === 'KeyM') {
        sheet('map');
        return;
      }
      if (e.code === 'KeyH') {
        sheet('help');
        return;
      }
    }
    if (playing) {
      down.add(e.code);
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    }
  });
  addEventListener('keyup', (e) => down.delete(e.code));
  addEventListener('blur', () => {
    if (playing) pause();
  });
  function floorHeight(x) {
    return (
      T.MathUtils.smoothstep(Math.abs(x), 4.74, 5.08) * 0.095 +
      T.MathUtils.smoothstep(Math.abs(x), 9.05, 9.55) * 0.07
    );
  }
  function pass(x, z) {
    if (Math.abs(z) > 99.5 || Math.abs(x) > 15.2) return false;
    for (const [a, b, c, d] of colliders) {
      if (z < c - 0.29 || z > d + 0.29 || x < a - 0.29 || x > b + 0.29) continue;
      const dx = x - T.MathUtils.clamp(x, a, b),
        dz = z - T.MathUtils.clamp(z, c, d);
      if (dx * dx + dz * dz < 0.29 * 0.29) return false;
    }
    return true;
  }
  function move(dt) {
    let f =
      Number(down.has('KeyW') || down.has('ArrowUp')) -
      Number(down.has('KeyS') || down.has('ArrowDown')) -
      joyY;
    let r =
      Number(down.has('KeyD') || down.has('ArrowRight')) -
      Number(down.has('KeyA') || down.has('ArrowLeft')) +
      joyX;
    const norm = Math.max(1, Math.hypot(r, f)),
      run = down.has('ShiftLeft') || down.has('ShiftRight') || touchRun,
      step = (dt * (run ? 5.6 : 2.55)) / norm;
    const dx = (-Math.sin(yaw) * f + Math.cos(yaw) * r) * step,
      dz = (-Math.cos(yaw) * f - Math.sin(yaw) * r) * step,
      p = camera.position;
    const oldX = p.x,
      oldZ = p.z;
    let n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dz)) / 0.12) || 1;
    for (let i = 0; i < n; i++) {
      if (pass(p.x + dx / n, p.z)) p.x += dx / n;
      if (pass(p.x, p.z + dz / n)) p.z += dz / n;
    }
    if (Math.hypot(p.x - oldX, p.z - oldZ) > 0.001) ambient.step(run, Math.abs(p.x) > 9.2);
    if (f || r) bob += dt * (run ? 12.4 : 8.6);
    p.y = 1.69 + floorHeight(p.x) + (f || r ? Math.sin(bob) * 0.017 : 0);
  }
  function location() {
    const { x, z } = camera.position,
      d = 100 - z,
      area = d < 42 ? '南街入口' : d < 102 ? '灯町商街' : d < 160 ? '中央商街' : '北街广场';
    const s = shops.find(
      (s) =>
        Math.sign(x) === s.side && Math.abs(x) > s.front + 0.16 && Math.abs(z - s.center) < s.width / 2
    );
    $('district').textContent = s ? s.name : area;
    $('progress').textContent = String(Math.round(d)).padStart(3, '0') + ' m';
    $('location-name').textContent = s ? s.name : area;
    drawMini(x, z);
  }
  function drawMini(x, z) {
    const W = 372,
      H = 142,
      cx = 169,
      cy = 70,
      sc = 5.1;
    mini.clearRect(0, 0, W, H);
    mini.fillStyle = '#354640';
    mini.fillRect(0, 0, W, H);
    for (const s of shops) {
      let xx = cx + (z - s.center) * sc,
        ww = s.width * sc,
        yy = s.side < 0 ? 0 : cy + 17;
      mini.fillStyle = s.enter ? '#958866' : '#718079';
      mini.fillRect(xx - ww / 2 + 2, yy, ww - 4, cy - 17);
      mini.fillStyle = s.enter ? '#c0ad80' : '#89968c';
      mini.fillRect(xx - ww / 2 + 3, s.side < 0 ? cy - 22 : cy + 17, ww - 6, 4);
    }
    mini.strokeStyle = '#cec0a071';
    mini.setLineDash([5, 8]);
    mini.beginPath();
    mini.moveTo(0, cy);
    mini.lineTo(W, cy);
    mini.stroke();
    mini.setLineDash([]);
    mini.save();
    mini.translate(cx, cy + x * 2.1);
    mini.rotate(-yaw);
    mini.fillStyle = '#ffe2a0';
    mini.shadowColor = '#332e25';
    mini.shadowBlur = 4;
    mini.beginPath();
    mini.moveTo(11, 0);
    mini.lineTo(-7, -6);
    mini.lineTo(-4, 0);
    mini.lineTo(-7, 6);
    mini.fill();
    mini.restore();
  }
  const duskFog = new T.Color('#9d979c'),
    dayFog = new T.Color('#c3d5d9'),
    duskSky = new T.Color('#c4d5f3'),
    daySky = new T.Color('#deedff');
  function lighting(dt) {
    let a = (nightAmount.value = T.MathUtils.damp(nightAmount.value, night ? 1 : 0, 4, dt));
    for (const u of groundMaterials) u.value = a;
    haloMat.opacity = 0.1 + 0.9 * a;
    hemi.intensity = 2.05 - a * 0.96;
    hemi.color.copy(daySky).lerp(duskSky, a);
    sun.intensity = 2.6 - a * 1.56;
    fog.color.copy(dayFog).lerp(duskFog, a);
    fog.density = 0.007 + a * 0.0035;
    if (Math.abs(camera.position.z - shadowZ) > 9) {
      shadowZ = camera.position.z;
      const z = shadowZ - 8 * Math.cos(yaw);
      sun.target.position.set(0, 0, z);
      sun.position.set(-34, 52, z + 25);
      renderer.shadowMap.needsUpdate = true;
    }
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000;
    last = now;
    if (document.hidden) return;
    const dt = Math.min(0.1, raw);
    time += dt;
    if (playing) move(dt);
    camera.rotation.set(pitch, yaw, 0);
    sky.position.copy(camera.position);
    updateDetail(camera.position.z);
    animateStreet(time, dt);
    pose();
    nearLights();
    lighting(dt);
    aimHalos();
    if ((hudTick += dt) > 0.1) {
      location();
      hudTick = 0;
    }
    updateReflection(time);
    renderer.render(scene, camera);
    if (started && raw < 0.25) {
      period += raw;
      frames++;
      if (period >= 1.5) {
        measuredFPS = frames / period;
        slow = measuredFPS < 37 ? slow + 1 : 0;
        if (slow >= 2 && ratio > 0.77) {
          ratio = Math.max(0.76, ratio * 0.85);
          resize();
          slow = 0;
        }
        period = 0;
        frames = 0;
      }
    }
    if (!started) {
      started = true;
      $('loading').hidden = true;
    }
  }
  // QA mode exposes measurements only. The normal URL has no debug interface.
  if (new URLSearchParams(locationSearch()).has('qa')) {
    window.streetQA = () => ({
      x: camera.position.x,
      y: camera.position.y,
      z: camera.position.z,
      yaw,
      pitch,
      playing,
      night,
      nightBlend: nightAmount.value,
      locked: document.pointerLockElement === canvas,
      shops: shops.length,
      fps: measuredFPS,
      ratio,
      draws: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      location: $('location-name').textContent,
    });
  }
  function locationSearch() {
    return window.location.search;
  }
  location();
  requestAnimationFrame(frame);
}
boot().catch((error) => {
  console.error(error);
  $('loading').textContent = '街区未能启动。请使用支持 WebGL 2 的浏览器，并启用硬件加速。';
});
