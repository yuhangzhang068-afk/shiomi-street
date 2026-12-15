// 游戏主流程：渲染器与相机、世界装配、输入、主循环、存档与 QA 测量接口。
import * as THREE from 'three';
import { streetAudio } from '../audio/streetAudio';
import { stepNightBlend, lightingValues } from '../core/daynight';
import { floorHeight, stepMovement } from '../core/movement';
import { districtFor, formatProgress, shopAt } from '../core/navigation';
import { defaultSave, readSave, writeSave } from '../core/save';
import type { SaveData, StorageLike } from '../core/save';
import { byId } from '../ui/dom';
import { createHud } from '../ui/hud';
import { iconSvg } from '../ui/icons';
import { drawMinimap } from '../ui/minimap';
import { closeSheet, isSheetOpen, openSheet } from '../ui/sheets';
import { shops } from '../world/catalog';
import { buildWorld } from '../world/world';
import { createHalos } from './halos';
import { setupLighting } from './lighting';
import { createSky } from './sky';

interface QaState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  playing: boolean;
  night: boolean;
  nightBlend: number;
  locked: boolean;
  shops: number;
  fps: number;
  ratio: number;
  draws: number;
  triangles: number;
  location: string;
  visited: string[];
}

declare global {
  interface Window {
    streetQA?: (() => QaState) & { teleport: (x: number, z: number, yaw?: number) => void };
  }
}

function browserStorage(): StorageLike | null {
  try {
    const storage = window.localStorage;
    const probe = '__shiomi_probe__';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

export async function boot(): Promise<void> {
  const hud = createHud();
  byId('audio').innerHTML = iconSvg('mute');
  byId('map-btn').innerHTML = iconSvg('map');
  byId('help-btn').innerHTML = iconSvg('help');
  byId('time-icon').innerHTML = iconSvg('moon');

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  byId('game').appendChild(renderer.domElement);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(67, 1, 0.065, 240);
  camera.rotation.order = 'YXZ';

  const storage = browserStorage();
  const restored: SaveData | null = storage ? readSave(storage) : null;
  const initial = restored ?? defaultSave();
  let yaw = initial.yaw;
  let pitch = initial.pitch;
  camera.position.set(initial.x, 1.69, initial.z);
  camera.rotation.set(pitch, yaw, 0);
  let night = initial.night;
  const visited = new Set<string>(initial.visited);

  let ratio = Math.min(window.devicePixelRatio || 1, 1.55);
  function resize(): void {
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  const lighting = setupLighting(scene);
  const world = buildWorld(scene);
  const nightUniform = world.nightAmount;
  nightUniform.value = night ? 1 : 0;
  const sky = createSky(nightUniform);
  scene.add(sky);
  const updateReflection = world.createReflection(renderer, camera);
  const halos = createHalos(world.warmPoints.length);
  scene.add(halos.mesh);

  const lamps = Array.from({ length: 4 }, () => {
    const light = new THREE.PointLight(0xffcf97, 14, 8, 2);
    scene.add(light);
    return light;
  });
  const lightCentre = new THREE.Vector3(1e4, 0, 0);
  function nearLights(): void {
    if (lightCentre.distanceToSquared(camera.position) < 0.9) return;
    lightCentre.copy(camera.position);
    const distance = (f: readonly [number, number, number]): number =>
      (f[0] - camera.position.x) ** 2 + (f[2] - camera.position.z) ** 2;
    const ordered = world.fixtures.slice().sort((a, b) => distance(a) - distance(b));
    lamps.forEach((lamp, i) => {
      const p = ordered[i];
      if (p) lamp.position.set(p[0], p[1], p[2]);
    });
  }

  let playing = false;
  let ever = false;
  let drag = false;
  let manual = false;
  const touch = matchMedia('(pointer:coarse)').matches;
  let time = 0;
  let last = performance.now();
  let hudTick = 0;
  let bob = 0;
  let joyX = 0;
  let joyY = 0;
  let touchRun = false;
  let slow = 0;
  let period = 0;
  let frames = 0;
  let measuredFPS = 0;
  let started = false;
  const down = new Set<string>();
  const canvas = renderer.domElement;
  const mini = byId<HTMLCanvasElement>('mini');
  const ambient = streetAudio();

  function persist(): void {
    if (!storage) return;
    writeSave(storage, {
      night,
      x: camera.position.x,
      z: camera.position.z,
      yaw,
      pitch,
      visited: [...visited],
      savedAt: Date.now(),
    });
  }

  function setTime(): void {
    night = !night;
    hud.setNight(night);
    hud.toast(night ? '傍晚 · 街灯亮起' : '日间 · 上午十点二十分');
  }

  byId('audio').addEventListener('click', () => {
    try {
      const on = ambient.toggle(true);
      hud.setAudio(on);
      hud.toast(on ? '街声已开启' : '街声已关闭');
    } catch {
      hud.toast('当前浏览器无法启用声音');
    }
  });
  byId('time').addEventListener('click', setTime);

  function clearInput(): void {
    down.clear();
    joyX = joyY = 0;
    touchRun = false;
    drag = false;
    const knob = byId('pad').firstElementChild;
    if (knob instanceof HTMLElement) knob.style.transform = '';
  }
  function viewState(on: boolean): void {
    playing = on;
    ambient.mix(on);
    clearInput();
    hud.setPlaying(on, touch, ever);
  }
  async function play(): Promise<void> {
    if (isSheetOpen()) return;
    ever = true;
    viewState(true);
    manual = touch;
    if (!touch) {
      try {
        if (!canvas.requestPointerLock) throw new Error('pointer lock unavailable');
        await canvas.requestPointerLock();
      } catch {
        manual = true;
        if (playing) hud.toast('按住鼠标拖动视角 · Esc 暂停');
      }
    }
  }
  function pause(): void {
    viewState(false);
    if (document.pointerLockElement === canvas) document.exitPointerLock();
    persist();
  }
  byId('start').addEventListener('click', () => {
    void play();
  });
  canvas.addEventListener('click', () => {
    if (!playing && !isSheetOpen()) void play();
  });
  document.addEventListener('pointerlockchange', () => {
    if (document.pointerLockElement === canvas) manual = false;
    else if (playing && !manual) pause();
  });
  function look(dx: number, dy: number): void {
    yaw -= dx * 0.0021;
    pitch = THREE.MathUtils.clamp(pitch - dy * 0.0021, -1.28, 1.31);
  }
  document.addEventListener('mousemove', (e) => {
    if (playing && document.pointerLockElement === canvas) look(e.movementX, e.movementY);
  });

  let px = 0;
  let py = 0;
  let lookPointer: number | null = null;
  canvas.addEventListener('pointerdown', (e) => {
    if (!playing || document.pointerLockElement === canvas) return;
    drag = true;
    lookPointer = e.pointerId;
    px = e.clientX;
    py = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!playing || !drag || e.pointerId !== lookPointer || document.pointerLockElement === canvas) return;
    look(e.clientX - px, e.clientY - py);
    px = e.clientX;
    py = e.clientY;
  });
  canvas.addEventListener('lostpointercapture', () => {
    drag = false;
    lookPointer = null;
  });

  const pad = byId('pad');
  function stick(e: PointerEvent): void {
    const r = pad.getBoundingClientRect();
    joyX = THREE.MathUtils.clamp((e.clientX - r.left - r.width / 2) / 34, -1, 1);
    joyY = THREE.MathUtils.clamp((e.clientY - r.top - r.height / 2) / 34, -1, 1);
    const knob = pad.firstElementChild;
    if (knob instanceof HTMLElement) knob.style.transform = 'translate(' + joyX * 20 + 'px,' + joyY * 20 + 'px)';
  }
  pad.addEventListener('pointerdown', (e) => {
    pad.setPointerCapture(e.pointerId);
    stick(e);
  });
  pad.addEventListener('pointermove', (e) => {
    if (pad.hasPointerCapture(e.pointerId)) stick(e);
  });
  pad.addEventListener('lostpointercapture', () => {
    joyX = joyY = 0;
    const knob = pad.firstElementChild;
    if (knob instanceof HTMLElement) knob.style.transform = '';
  });
  byId('run').addEventListener('pointerdown', (e) => {
    byId('run').setPointerCapture(e.pointerId);
    touchRun = true;
  });
  byId('run').addEventListener('lostpointercapture', () => {
    touchRun = false;
  });

  function openPanel(kind: 'map' | 'help'): void {
    if (playing) pause();
    openSheet(kind, shops);
  }
  byId('map-btn').addEventListener('click', () => openPanel('map'));
  byId('help-btn').addEventListener('click', () => openPanel('help'));
  byId('close').addEventListener('click', closeSheet);
  byId('sheet').addEventListener('click', (e) => {
    if (e.target === byId('sheet')) closeSheet();
  });
  addEventListener('keydown', (e) => {
    if (!started) return;
    if (e.code === 'Escape') {
      if (isSheetOpen()) closeSheet();
      else if (playing) pause();
      return;
    }
    if (isSheetOpen()) return;
    if (!e.repeat) {
      if (e.code === 'KeyN') {
        setTime();
        return;
      }
      if (e.code === 'KeyM') {
        openPanel('map');
        return;
      }
      if (e.code === 'KeyH') {
        openPanel('help');
        return;
      }
    }
    if (playing) {
      down.add(e.code);
      if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
    }
  });
  addEventListener('keyup', (e) => {
    down.delete(e.code);
  });
  addEventListener('blur', () => {
    if (playing) pause();
  });
  addEventListener('pagehide', persist);

  function move(dt: number): void {
    const f =
      Number(down.has('KeyW') || down.has('ArrowUp')) - Number(down.has('KeyS') || down.has('ArrowDown')) - joyY;
    const r =
      Number(down.has('KeyD') || down.has('ArrowRight')) - Number(down.has('KeyA') || down.has('ArrowLeft')) + joyX;
    const run = down.has('ShiftLeft') || down.has('ShiftRight') || touchRun;
    const p = camera.position;
    const result = stepMovement({ x: p.x, z: p.z, yaw }, { forward: f, right: r, run }, dt, world.colliders);
    p.x = result.x;
    p.z = result.z;
    if (result.moved) ambient.step(run, Math.abs(p.x) > 9.2);
    if (f || r) bob += dt * (run ? 12.4 : 8.6);
    p.y = 1.69 + floorHeight(p.x) + (f || r ? Math.sin(bob) * 0.017 : 0);
  }

  function location(): void {
    const { x, z } = camera.position;
    const district = districtFor(z).name;
    const shop = shopAt(shops, x, z);
    if (shop && !visited.has(shop.name)) visited.add(shop.name);
    const name = shop ? shop.name : district;
    hud.setPlace(name, name);
    hud.setProgress(formatProgress(z));
    drawMinimap(mini, shops, x, z, yaw);
  }

  function frame(now: number): void {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000;
    last = now;
    if (document.hidden) return;
    const dt = Math.min(0.1, raw);
    time += dt;
    if (playing) move(dt);
    camera.rotation.set(pitch, yaw, 0);
    sky.position.copy(camera.position);
    world.updateDetail(camera.position.z);
    world.animate(time, dt);
    world.pose();
    nearLights();
    const blend = (nightUniform.value = stepNightBlend(nightUniform.value, night, dt));
    for (const u of world.groundMaterials) u.value = blend;
    halos.material.opacity = lightingValues(blend).haloOpacity;
    lighting.update(blend, camera.position.z, yaw, renderer);
    halos.aim(camera, world.warmPoints);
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
      hud.hideLoading();
    }
  }

  // QA mode exposes measurements only. The normal URL has no debug interface.
  if (new URLSearchParams(window.location.search).has('qa')) {
    window.streetQA = Object.assign(
      () => ({
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
        yaw,
        pitch,
        playing,
        night,
        nightBlend: nightUniform.value,
        locked: document.pointerLockElement === canvas,
        shops: shops.length,
        fps: measuredFPS,
        ratio,
        draws: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        location: byId('location-name').textContent ?? '',
        visited: [...visited],
      }),
      {
        teleport: (x: number, z: number, newYaw?: number) => {
          camera.position.x = x;
          camera.position.z = z;
          if (newYaw !== undefined) yaw = newYaw;
          camera.rotation.set(pitch, yaw, 0);
          location();
        },
      }
    );
  }

  hud.setNight(night);
  location();
  requestAnimationFrame(frame);
}
