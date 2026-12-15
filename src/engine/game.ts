// 游戏主流程：渲染器与相机、世界装配、输入、主循环、存档与 QA 测量接口。
import * as THREE from 'three';
import { streetAudio } from '../audio/streetAudio';
import { stepNightBlend, lightingValues } from '../core/daynight';
import { t } from '../core/i18n';
import { actionForCode, keyLabel, padToInput } from '../core/input';
import type { Action } from '../core/input';
import { floorHeight, stepMovement } from '../core/movement';
import { districtFor, formatProgress, shopAt } from '../core/navigation';
import { defaultSave, readSave, writeSave } from '../core/save';
import type { Weather } from '../core/weather';
import { byId } from '../ui/dom';
import { createHud } from '../ui/hud';
import { applyDomLanguage } from '../ui/i18nDom';
import { iconSvg } from '../ui/icons';
import { drawMinimap } from '../ui/minimap';
import { closeSheet, isSheetOpen } from '../ui/sheets';
import { renderPerfPanel } from '../ui/perfPanel';
import { shops } from '../world/catalog';
import { buildCollectibles } from '../world/collectibles';
import type { CollectibleField } from '../world/collectibles';
import { buildNpcs } from '../world/npcs';
import { buildWorld } from '../world/world';
import { createHalos } from './halos';
import { setupLighting } from './lighting';
import { createSky } from './sky';
import { createSettingsApplier } from './settingsApply';
import { StreetHub } from './streetHub';
import { bindKeyboard, bindPointerLook, bindTouchControls } from './controls';
import { sampleQuality } from './qualitySampler';
import type { QualityState } from './qualitySampler';
import { createRain } from './weather';
import { installQa } from './qa';

function browserStorage(): Storage | null {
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
  const bootStart = performance.now();
  const hud = createHud();
  hud.setLoadingProgress(8, 'zh');
  byId('audio').innerHTML = iconSvg('mute');
  byId('map-btn').innerHTML = iconSvg('map');
  byId('help-btn').innerHTML = iconSvg('help');
  byId('set-btn').innerHTML = iconSvg('gear');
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
  const restored = storage ? readSave(storage) : null;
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
  hud.setLoadingProgress(22, 'zh');
  const lighting = setupLighting(scene);
  hud.setLoadingProgress(38, 'zh');
  const world = buildWorld(scene);
  const nightUniform = world.nightAmount;
  nightUniform.value = night ? 1 : 0;
  hud.setLoadingProgress(62, 'zh');
  const sky = createSky(nightUniform);
  scene.add(sky);

  let playing = false;
  let ever = false;
  let manual = false;
  const touch = matchMedia('(pointer:coarse)').matches;
  let time = 0;
  let last = performance.now();
  let hudTick = 0;
  let bob = 0;
  let joyX = 0;
  let joyY = 0;
  let touchRun = false;
  let started = false;
  let bootMs = 0;
  const qualityState: QualityState = { period: 0, frames: 0, measuredFPS: 0, slow: 0, qualityTier: 'high', ratio };
  let perfVisible = false;
  let rainBlend = initial.weather === 'rain' ? 1 : 0;
  let prevPadInteract = false;
  let prevPadPause = false;
  let inside = false;
  let subCue: 'sub.rain' | 'sub.wind' | 'sub.inside' | null = null;
  const down = new Set<string>();
  const canvas = renderer.domElement;
  const mini = byId<HTMLCanvasElement>('mini');
  const ambient = streetAudio();
  let collectedField: CollectibleField | null = null;

  function persist(): void {
    if (!storage) return;
    writeSave(storage, {
      night,
      weather: hub.weather,
      x: camera.position.x,
      z: camera.position.z,
      yaw,
      pitch,
      visited: [...visited],
      collected: [...hub.collected],
      achievements: [...hub.achievements],
      quests: hub.log,
      settings: hub.settings,
      savedAt: Date.now(),
    });
  }

  const settingsApply = createSettingsApplier({
    hud,
    ambient,
    getSettings: () => hub.settings,
    getView: () => ({ night, playing, touch, ever, subCue }),
    resize,
  });

  function applyWeather(weather: Weather): void {
    ambient.setWeather(weather === 'rain');
    subCue = weather === 'rain' ? 'sub.rain' : 'sub.wind';
    settingsApply.refreshSubtitle();
  }

  function applyCollected(id: string, isCollected: boolean): void {
    if (collectedField) collectedField.setCollected(id, isCollected);
  }

  const hub: StreetHub = new StreetHub(
    {
      shops,
      hud,
      getVisited: () => visited,
      getNight: () => night,
      getInteractKeyLabel: (): string => keyLabel(hub.settings.bindings.interact ?? ''),
      persist,
      applySettings: settingsApply.applySettings,
      applyWeather,
      applyLanguage: settingsApply.applyLanguage,
      applyCollected,
    },
    {
      quests: initial.quests,
      collected: initial.collected,
      achievements: initial.achievements,
      weather: initial.weather,
      settings: initial.settings,
    }
  );
  hud.setLoadingProgress(74, 'zh');
  buildNpcs(scene, hub.npcs);
  collectedField = buildCollectibles(scene, hub.collectibles);
  for (const id of hub.collected) collectedField.setCollected(id, true);
  const rain = createRain(scene);
  ambient.setVolume(hub.settings.volume);
  ambient.setMuted(hub.settings.muted);
  ambient.setWeather(hub.weather === 'rain');
  applyDomLanguage(hub.settings.lang);
  document.documentElement.classList.toggle('reduce-motion', hub.settings.reduceMotion);
  document.body.classList.toggle('contrast', hub.settings.highContrast);
  const updateReflection = world.createReflection(renderer, camera);
  hud.setLoadingProgress(90, hub.settings.lang);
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

  function viewState(on: boolean): void {
    playing = on;
    ambient.mix(on);
    clearInput();
    hud.setPlaying(on, touch, ever, hub.settings.lang);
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
        if (playing) hud.toast(t(hub.settings.lang, 'toast.controls'));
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
  bindPointerLook({
    canvas,
    isPlaying: () => playing,
    isLocked: () => document.pointerLockElement === canvas,
    look: (dx, dy) => {
      yaw -= dx * 0.0021;
      pitch = THREE.MathUtils.clamp(pitch - dy * 0.0021, -1.28, 1.31);
    },
  });

  bindTouchControls({
    pad: byId('pad'),
    run: byId('run'),
    setJoy: (x, y) => {
      joyX = x;
      joyY = y;
    },
    setTouchRun: (value) => {
      touchRun = value;
    },
  });

  function openPanel(kind: 'map' | 'help' | 'quests' | 'settings'): void {
    if (playing) pause();
    hub.open(kind);
  }
  function closePanel(): void {
    closeSheet();
    hub.onSheetClosed();
    hud.setPrompt(null);
  }
  byId('map-btn').addEventListener('click', () => openPanel('map'));
  byId('help-btn').addEventListener('click', () => openPanel('help'));
  byId('set-btn').addEventListener('click', () => openPanel('settings'));
  byId('close').addEventListener('click', closePanel);
  byId('sheet').addEventListener('click', (e) => {
    const el = e.target instanceof HTMLElement ? e.target : null;
    if (el && byId('sheet-body').contains(el)) {
      hub.onSheetClick(el);
      return;
    }
    if (e.target === byId('sheet')) closePanel();
  });
  const onField = (e: Event): void => {
    const el = e.target;
    if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) hub.onSheetInput(el);
  };
  byId('sheet-body').addEventListener('input', onField);
  byId('sheet-body').addEventListener('change', onField);

  function setTime(): void {
    night = !night;
    hud.setNight(night);
    hud.toast(t(hub.settings.lang, night ? 'toast.night' : 'toast.day'));
    if (isSheetOpen()) hub.refreshSheet();
  }
  function togglePerf(): void {
    perfVisible = !perfVisible;
    byId('perf').hidden = !perfVisible;
  }
  byId('audio').addEventListener('click', () => {
    const lang = hub.settings.lang;
    try {
      const on = ambient.toggle(true);
      hud.setAudio(on);
      hub.updateSettings({ muted: !on }, true);
      hud.toast(t(lang, on ? 'toast.audioOn' : 'toast.audioOff'));
    } catch {
      hud.toast(t(lang, 'toast.audioFail'));
    }
  });
  byId('time').addEventListener('click', setTime);

  function clearInput(): void {
    down.clear();
    joyX = joyY = 0;
    touchRun = false;
  }

  function isDown(action: Action): boolean {
    const bindings = hub.settings.bindings;
    for (const code of down) if (actionForCode(bindings, code) === action) return true;
    return false;
  }

  bindKeyboard({
    isStarted: () => started,
    isRebinding: () => hub.isRebinding(),
    captureRebind: (code) => hub.captureRebind(code),
    bindings: () => hub.settings.bindings,
    isSheetOpen,
    isPlaying: () => playing,
    onEscape: () => {
      if (isSheetOpen()) closePanel();
      else if (playing) pause();
    },
    onAction: (action) => {
      if (action === 'time') setTime();
      else if (action === 'weather') hub.toggleWeather();
      else if (action === 'quests' || action === 'map' || action === 'help') openPanel(action);
      else if (action === 'perf') togglePerf();
      else if (action === 'lang') hub.toggleLanguage();
      else if (action === 'interact' && playing) hub.interact();
    },
    press: (code) => down.add(code),
    release: (code) => down.delete(code),
    onBlur: () => {
      if (playing) pause();
    },
  });
  addEventListener('pagehide', persist);

  function move(dt: number): void {
    const pads = typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : [];
    const padInput = padToInput(pads[0]);
    if (padInput.interact && !prevPadInteract) hub.interact();
    if (padInput.pause && !prevPadPause) pause();
    prevPadInteract = padInput.interact;
    prevPadPause = padInput.pause;
    const f =
      Number(isDown('forward') || down.has('ArrowUp')) -
      Number(isDown('back') || down.has('ArrowDown')) -
      joyY -
      padInput.forward;
    const r =
      Number(isDown('right') || down.has('ArrowRight')) -
      Number(isDown('left') || down.has('ArrowLeft')) +
      joyX +
      padInput.right;
    const run = isDown('run') || down.has('ShiftLeft') || down.has('ShiftRight') || touchRun || padInput.run;
    const p = camera.position;
    const result = stepMovement({ x: p.x, z: p.z, yaw }, { forward: f, right: r, run }, dt, world.colliders);
    p.x = result.x;
    p.z = result.z;
    if (result.moved) ambient.step(run, inside);
    if ((f || r) && !hub.settings.reduceMotion) bob += dt * (run ? 12.4 : 8.6);
    const bobOffset = (f || r) && !hub.settings.reduceMotion ? Math.sin(bob) * 0.017 : 0;
    p.y = 1.69 + floorHeight(p.x) + bobOffset;
  }

  function location(): void {
    const { x, z } = camera.position;
    const district = districtFor(z);
    const shop = shopAt(shops, x, z);
    if (shop && !visited.has(shop.name)) {
      visited.add(shop.name);
      hub.visitShop(shop.name);
    }
    inside = Boolean(shop);
    ambient.setInterior(inside);
    const lang = hub.settings.lang;
    const districtName = lang === 'en' ? district.nameEn : district.name;
    const name = shop ? (lang === 'en' ? shop.en : shop.name) : districtName;
    hud.setPlace(districtName, name);
    hud.setProgress(formatProgress(z));
    drawMinimap(mini, shops, x, z, yaw);
    hub.update(x, z);
  }

  function renderPerf(): void {
    if (!perfVisible) return;
    renderPerfPanel({
      lang: hub.settings.lang,
      fps: qualityState.measuredFPS,
      draws: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      tier: qualityState.qualityTier,
    });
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
    world.animate(time, hub.settings.reduceMotion ? 0 : dt);
    world.pose();
    collectedField?.animate(time, hub.settings.reduceMotion);
    nearLights();
    const blend = (nightUniform.value = stepNightBlend(nightUniform.value, night, dt));
    for (const u of world.groundMaterials) u.value = blend;
    halos.material.opacity = lightingValues(blend).haloOpacity;
    lighting.update(blend, camera.position.z, yaw, renderer);
    halos.aim(camera, world.warmPoints);
    const rainGoal = hub.weather === 'rain' ? 1 : 0;
    rainBlend += (rainGoal - rainBlend) * Math.min(1, dt * 1.6);
    rain.setStrength(rainBlend);
    rain.update(dt, camera);
    if ((hudTick += dt) > 0.1) {
      location();
      renderPerf();
      hudTick = 0;
    }
    updateReflection(time);
    renderer.render(scene, camera);
    if (started && sampleQuality(qualityState, raw)) {
      ratio = qualityState.ratio;
      resize();
    }
    if (!started) {
      started = true;
      bootMs = Math.round(performance.now() - bootStart);
      hud.setLoadingProgress(100, hub.settings.lang);
      hud.hideLoading();
    }
  }

  // QA mode exposes measurements only. The normal URL has no debug interface.
  installQa({
    camera,
    canvas,
    renderer,
    hub,
    shopsCount: shops.length,
    visited: () => [...visited],
    location: () => byId('location-name').textContent ?? '',
    prompt: () => (byId('prompt').hidden ? '' : (byId('prompt').textContent ?? '')),
    sheet: () => byId('sheet').dataset.kind ?? null,
    state: () => ({
      yaw,
      pitch,
      playing,
      night,
      nightBlend: nightUniform.value,
      rainBlend,
      fps: qualityState.measuredFPS,
      ratio,
      qualityTier: qualityState.qualityTier,
      perfVisible,
      bootMs,
    }),
    teleport: (x, z, newYaw) => {
      camera.position.x = x;
      camera.position.z = z;
      if (newYaw !== undefined) yaw = newYaw;
      camera.rotation.set(pitch, yaw, 0);
      location();
    },
  });

  hud.setNight(night);
  location();
  requestAnimationFrame(frame);
}
