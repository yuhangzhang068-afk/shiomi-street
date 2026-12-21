// 游戏主流程：渲染器与相机、世界装配、输入、主循环、存档与 QA 测量接口。
import * as THREE from 'three';
import { streetAudio } from '../audio/streetAudio';
import { stepNightBlend, lightingValues } from '../core/daynight';
import { t } from '../core/i18n';
import { defaultJournal, readJournal } from '../core/journal';
import { actionForCode, keyLabel, padToInput, type Action } from '../core/input';
import { floorHeight, stepMovement } from '../core/movement';
import { defaultSave, readSave } from '../core/save';
import type { Weather } from '../core/weather';
import { byId } from '../ui/dom';
import { createHud } from '../ui/hud';
import { applyDomLanguage } from '../ui/i18nDom';
import { iconSvg } from '../ui/icons';
import { closeSheet, isSheetOpen } from '../ui/sheets';
import { shops } from '../world/catalog';
import { buildCollectibles } from '../world/collectibles';
import type { CollectibleField } from '../world/collectibles';
import { createPlaceSync } from './placeSync';
import { createWorldClock } from './worldClock';
import { loadEnvironment } from './environment';
import type { PostFX } from './postfx';
import { createWorldCycle } from './cycle';
import { buildWorld } from '../world/world';
import type { ChunkWorld } from '../world/chunkWorld';
import { buildTraces } from '../world/traces';
import { auditScene } from '../world/sceneAudit';
import { createHalos } from './halos';
import { glassRain } from '../world/surfaces';
import { createInteriorLamp, setupLighting } from './lighting';
import { createAtmosphereRig } from './atmosphereRig';
import { createSky } from './sky';
import { createSettingsApplier } from './settingsApply';
import { StreetHub } from './streetHub';
import { bindStreetInput } from './inputBinding';
import { sampleQuality } from './qualitySampler';
import type { QualityState } from './qualitySampler';
import { createRain } from './weather';
import { bindGameQa } from './qaBind';
import { persistGame } from './persistGame';
import { createLightPool } from './lightPool';
import { browserStorage } from './storage';
export async function boot(): Promise<void> {
  const bootStart = performance.now();
  const hud = createHud();
  hud.setLoadingProgress(8, 'zh');
  byId('audio').innerHTML = iconSvg('mute');
  byId('map-btn').innerHTML = iconSvg('map');
  byId('journal-btn').innerHTML = iconSvg('book');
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
  renderer.info.autoReset = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(67, 1, 0.065, 260);
  camera.rotation.order = 'YXZ';
  const storage = browserStorage();
  const restored = storage ? readSave(storage) : null;
  const initial = restored ?? defaultSave();
  const journal = storage ? readJournal(storage) : defaultJournal();
  let yaw = initial.yaw;
  let pitch = initial.pitch;
  camera.position.set(initial.x, 1.69 + floorHeight(initial.x, initial.z), initial.z);
  camera.rotation.set(pitch, yaw, 0);
  let night = initial.night;
  const visited = new Set<string>(initial.visited);
  let ratio = Math.min(window.devicePixelRatio || 1, 1.55);
  let postfx: PostFX | null = null;
  function resize(): void {
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    postfx?.setSize(innerWidth, innerHeight);
  }
  resize();
  addEventListener('resize', resize);
  hud.setLoadingProgress(22, 'zh');
  const lighting = setupLighting(scene);
  hud.setLoadingProgress(38, 'zh');
  const world = buildWorld(scene);
  const nightUniform = world.nightAmount;
  nightUniform.value = night ? 1 : 0;
  const traces = buildTraces(scene);
  let chunkWorld: ChunkWorld | null = null;
  void import('../world/chunkWorld')
    .then(({ createChunkWorld }) => {
      // 英雄资产是异步入场景的：入场景后请求刷新一次阴影贴图（阴影贴图平时只在相机跨段时更新）
      chunkWorld = createChunkWorld(scene, () => {
        renderer.shadowMap.needsUpdate = true;
      });
    })
    .catch(() => {
      chunkWorld = null;
    });
  hud.setLoadingProgress(62, 'zh');
  const sky = createSky(nightUniform);
  scene.add(sky.mesh);
  loadEnvironment(scene, renderer);
  // Bloom 后处理按需分块：不占首屏包，加载失败时直接退回 renderer.render。
  void import('./postfx')
    .then(({ createPostFX }) => {
      postfx = createPostFX(renderer, scene, camera);
      if (postfx) postfx.setSize(innerWidth, innerHeight);
    })
    .catch(() => {
      postfx = null;
    });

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
  let lookX = 0;
  let lookY = 0;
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
  const airRig = createAtmosphereRig({ sky, lighting, renderer, ambient });
  let collectedField: CollectibleField | null = null;
  function persist(): void {
    persistGame({ storage, hub, camera, night, minutes: clock.minutes(), yaw, pitch, visited });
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
      journal,
    }
  );
  hud.setLoadingProgress(74, 'zh');
  const clock = createWorldClock(initial.worldMinutes);
  const cycle = createWorldCycle(clock, hub, {
    hud,
    ambient,
    getNight: () => night,
    setNight: (value) => {
      night = value;
    },
  });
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
  const lightPool = createLightPool(scene, world.fixtures);
  const interiorLamp = createInteriorLamp(scene);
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
  function openPanel(kind: 'map' | 'help' | 'quests' | 'settings' | 'journal'): void {
    if (playing) pause();
    hub.open(kind);
  }
  function closePanel(): void {
    closeSheet();
    hub.onSheetClosed();
    hud.setPrompt(null);
  }
  byId('map-btn').addEventListener('click', () => openPanel('map'));
  byId('journal-btn').addEventListener('click', () => openPanel('journal'));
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
    clock.setMinutes(night ? 18 * 60 + 40 : 10 * 60 + 20);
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
    lookX = lookY = 0;
    touchRun = false;
  }

  function isDown(action: Action): boolean {
    const bindings = hub.settings.bindings;
    for (const code of down) if (actionForCode(bindings, code) === action) return true;
    return false;
  }

  bindStreetInput({
    canvas,
    isStarted: () => started,
    isRebinding: () => hub.isRebinding(),
    captureRebind: (code) => hub.captureRebind(code),
    bindings: () => hub.settings.bindings,
    isSheetOpen,
    isPlaying: () => playing,
    isLocked: () => document.pointerLockElement === canvas,
    onEscape: () => {
      if (isSheetOpen()) closePanel();
      else if (playing) pause();
    },
    onAction: (action) => {
      if (action === 'time') setTime();
      else if (action === 'weather') hub.toggleWeather();
      else if (action === 'quests' || action === 'map' || action === 'help' || action === 'journal') openPanel(action);
      else if (action === 'perf') togglePerf();
      else if (action === 'lang') hub.toggleLanguage();
      else if (action === 'interact' && playing) hub.interact();
    },
    press: (code) => down.add(code),
    release: (code) => down.delete(code),
    onBlur: () => {
      if (playing) pause();
    },
    look: (dx, dy) => {
      const sens = hub.settings.lookSensitivity;
      yaw -= dx * 0.0021 * sens;
      pitch = THREE.MathUtils.clamp(pitch - dy * 0.0021 * sens, -1.28, 1.31);
    },
    setJoy: (x, y) => {
      joyX = x;
      joyY = y;
    },
    setLook: (x, y) => {
      lookX = x;
      lookY = y;
    },
    setTouchRun: (value) => {
      touchRun = value;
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
    p.y = 1.69 + floorHeight(p.x, p.z) + bobOffset;
  }

  const placeSync = createPlaceSync({
    camera,
    mini,
    shops,
    hud,
    hub,
    visited,
    ambient,
    setInside: (value) => {
      inside = value;
    },
    perfVisible: () => perfVisible,
    perfState: () => ({
      fps: qualityState.measuredFPS,
      draws: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      tier: qualityState.qualityTier,
    }),
    getYaw: () => yaw,
  });

  function frame(now: number): void {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000;
    last = now;
    if (document.hidden) return;
    const dt = Math.min(0.1, raw);
    time += dt;
    if (playing) move(dt);
    if (playing && (lookX || lookY)) {
      const sens = hub.settings.lookSensitivity;
      yaw -= lookX * dt * 1.75 * sens;
      pitch = THREE.MathUtils.clamp(pitch + lookY * dt * 1.45 * sens, -1.28, 1.31);
    }
    camera.rotation.set(pitch, yaw, 0);
    world.updateDetail(camera.position.z);
    cycle.update(dt);
    collectedField?.animate(time, hub.settings.reduceMotion);
    lightPool.update(camera);
    const blend = (nightUniform.value = stepNightBlend(nightUniform.value, night, dt));
    for (const u of world.groundMaterials) u.value = blend;
    chunkWorld?.update(camera.position.z, time, blend);
    traces.update(time, dt, blend);
    halos.material.opacity = lightingValues(blend).haloOpacity;
    airRig.frame(camera, blend, yaw, postfx);
    halos.aim(camera, world.warmPoints);
    const rainGoal = hub.weather === 'rain' ? 1 : 0;
    rainBlend += (rainGoal - rainBlend) * Math.min(1, dt * 1.6);
    rain.setStrength(rainBlend);
    rain.update(dt, camera);
    glassRain.value = rainBlend;
    interiorLamp.update(dt, Boolean(hub.currentShopName()), camera);
    if ((hudTick += dt) > 0.1) {
      placeSync.tick();
      placeSync.perf();
      hudTick = 0;
    }
    updateReflection(time);
    renderer.info.reset();
    if (postfx) postfx.render(dt);
    else renderer.render(scene, camera);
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

  // QA 只暴露测量值；普通 URL 不挂载调试接口。
  bindGameQa({
    camera,
    canvas,
    renderer,
    hub,
    shopsCount: shops.length,
    visited: () => [...visited],
    location: () => byId('location-name').textContent ?? '',
    prompt: () => (byId('prompt').hidden ? '' : (byId('prompt').textContent ?? '')),
    sheet: () => byId('sheet').dataset.kind ?? null,
    worldMinutes: () => clock.minutes(),
    chunks: () =>
      chunkWorld?.status() ?? { loaded: ['street'], fallback: [], heroLoaded: [], toonMeshes: 0, heroLamps: false },
    humanoids: () => auditScene(scene).humanoids,
    sound: () => ambient.state(),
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
      camera.position.set(x, 1.69 + floorHeight(x, z), z);
      if (newYaw !== undefined) yaw = newYaw;
      camera.rotation.set(pitch, yaw, 0);
      placeSync.tick();
    },
  });

  hud.setNight(night);
  placeSync.tick();
  requestAnimationFrame(frame);
}
