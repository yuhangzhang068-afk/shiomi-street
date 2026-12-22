// 观景台轻量化 UI 控制器：仅在靠近观景台时展示时段一键切换（日出/昼/日落/夜）与“静候”自动推进按钮。
import * as THREE from 'three';
import { VISTA_MINUTES } from '../core/vista';
import type { VistaPreset } from '../core/vista';
import { byId } from '../ui/dom';
import { iconSvg } from '../ui/icons';
import type { WorldClock } from './worldClock';

export function initRenderer(mount: HTMLElement): { renderer: THREE.WebGLRenderer; camera: THREE.PerspectiveCamera } {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  mount.appendChild(renderer.domElement);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  renderer.info.autoReset = false;
  const camera = new THREE.PerspectiveCamera(67, 1, 0.14, 950);
  camera.rotation.order = 'YXZ';
  return { renderer, camera };
}

export function initHeaderIcons(): void {
  const icons: Array<[string, Parameters<typeof iconSvg>[0]]> = [
    ['audio', 'mute'],
    ['map-btn', 'map'],
    ['journal-btn', 'book'],
    ['help-btn', 'help'],
    ['set-btn', 'gear'],
    ['time-icon', 'moon'],
  ];
  for (const [id, name] of icons) byId(id).innerHTML = iconSvg(name);
}

export function bindSheetChrome(
  openPanel: (kind: 'map' | 'help' | 'quests' | 'settings' | 'journal') => void,
  closePanel: () => void,
  onClick: (el: HTMLElement) => void,
  onField: (el: HTMLInputElement | HTMLSelectElement) => void
): void {
  byId('map-btn').addEventListener('click', () => openPanel('map'));
  byId('journal-btn').addEventListener('click', () => openPanel('journal'));
  byId('help-btn').addEventListener('click', () => openPanel('help'));
  byId('set-btn').addEventListener('click', () => openPanel('settings'));
  byId('close').addEventListener('click', closePanel);
  byId('sheet').addEventListener('click', (e) => {
    const el = e.target instanceof HTMLElement ? e.target : null;
    if (el && byId('sheet-body').contains(el)) {
      onClick(el);
      return;
    }
    if (e.target === byId('sheet')) closePanel();
  });
  const field = (e: Event): void => {
    const el = e.target;
    if (el instanceof HTMLInputElement || el instanceof HTMLSelectElement) onField(el);
  };
  byId('sheet-body').addEventListener('input', field);
  byId('sheet-body').addEventListener('change', field);
}

export interface VistaCtrl {
  sync(x: number, z: number, preset: VistaPreset): void;
  setPreset(preset: VistaPreset): void;
  setWait(on: boolean): void;
  isWaiting(): boolean;
  waitRate(): number;
}

export function createVistaCtrl(clock: WorldClock, onNight: (night: boolean) => void): VistaCtrl {
  let waiting = false;
  let el: HTMLElement | null = null;

  function ensureUi(): HTMLElement {
    if (el) return el;
    el = document.createElement('div');
    el.id = 'vista-ui';
    el.hidden = true;
    const btns: Array<[string, string]> = [
      ['sunrise', '日出'],
      ['day', '昼'],
      ['sunset', '日落'],
      ['night', '夜'],
      ['wait', '静候'],
    ];
    for (const [id, label] of btns) {
      const b = document.createElement('button');
      b.dataset.vista = id;
      b.textContent = label;
      b.addEventListener('click', () => (id === 'wait' ? setWait(!waiting) : setPreset(id as VistaPreset)));
      el.appendChild(b);
    }
    document.body.appendChild(el);
    return el;
  }

  function setPreset(preset: VistaPreset): void {
    waiting = false;
    clock.setMinutes(VISTA_MINUTES[preset]);
    onNight(preset === 'night' || preset === 'sunset');
    paint(preset);
  }

  function setWait(on: boolean): void {
    waiting = on;
    ensureUi().querySelector('[data-vista="wait"]')?.setAttribute('aria-pressed', String(on));
  }

  function paint(preset: VistaPreset): void {
    for (const b of ensureUi().querySelectorAll<HTMLButtonElement>('[data-vista]')) {
      if (b.dataset.vista !== 'wait') b.classList.toggle('on', b.dataset.vista === preset);
    }
  }

  return {
    sync(x, z, preset) {
      const near = x > 2.2 && z < -244 && z > -265;
      const node = ensureUi();
      node.hidden = !near;
      if (near) paint(preset);
    },
    setPreset,
    setWait,
    isWaiting: () => waiting,
    waitRate: () => (waiting ? 42 : 0),
  };
}
