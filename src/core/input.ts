// 键位绑定：默认绑定、改键冲突处理、Gamepad 轴映射（纯函数）。
export type Action =
  | 'forward'
  | 'back'
  | 'left'
  | 'right'
  | 'run'
  | 'interact'
  | 'journal'
  | 'quests'
  | 'map'
  | 'help'
  | 'time'
  | 'weather'
  | 'perf'
  | 'lang'
  | 'pause';

export const ACTIONS: readonly Action[] = [
  'forward',
  'back',
  'left',
  'right',
  'run',
  'interact',
  'journal',
  'quests',
  'map',
  'help',
  'time',
  'weather',
  'perf',
  'lang',
  'pause',
];

export type Bindings = Record<Action, string>;

export const DEFAULT_BINDINGS: Bindings = {
  forward: 'KeyW',
  back: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  run: 'ShiftLeft',
  interact: 'KeyE',
  journal: 'KeyB',
  quests: 'KeyJ',
  map: 'KeyM',
  help: 'KeyH',
  time: 'KeyN',
  weather: 'KeyR',
  perf: 'KeyP',
  lang: 'KeyL',
  pause: 'Escape',
};

/** 绑定表里可能有空字符串（被改键挤掉），键码到动作是一对一映射。 */
export function actionForCode(bindings: Readonly<Record<string, string>>, code: string): Action | null {
  for (const action of ACTIONS) {
    if (bindings[action] === code) return action;
  }
  return null;
}

/**
 * 把 action 改绑到 code：若该键已被别的动作占用，被占用的动作置空（玩家可再改绑），保证一键一动作。
 */
export function rebind(bindings: Readonly<Record<string, string>>, action: Action, code: string): Bindings {
  const next: Record<string, string> = { ...DEFAULT_BINDINGS, ...bindings };
  for (const other of ACTIONS) {
    if (other !== action && next[other] === code) next[other] = '';
  }
  next[action] = code;
  const result = {} as Record<Action, string>;
  for (const a of ACTIONS) result[a] = next[a] ?? '';
  return result;
}

/** 把任意来源（存档）的绑定表归一化：未知字段丢弃，缺失用默认值，冲突保留先出现者。 */
export function normalizeBindings(raw: unknown): Bindings {
  const result: Bindings = { ...DEFAULT_BINDINGS };
  if (typeof raw !== 'object' || raw === null) return result;
  const record = raw as Record<string, unknown>;
  const used = new Set<string>();
  for (const action of ACTIONS) {
    const rawValue = record[action];
    let value: string;
    if (typeof rawValue === 'string') value = rawValue;
    else value = result[action];
    if (value && used.has(value)) value = '';
    if (value) used.add(value);
    result[action] = value;
  }
  return result;
}

export function actionLabel(action: Action, lang: 'zh' | 'en'): string {
  const zh: Record<Action, string> = {
    forward: '前进',
    back: '后退',
    left: '左移',
    right: '右移',
    run: '奔跑',
    interact: '互动',
    journal: '日记',
    quests: '任务',
    map: '导览',
    help: '操作',
    time: '昼夜',
    weather: '天气',
    perf: '性能',
    lang: '语言',
    pause: '暂停',
  };
  const en: Record<Action, string> = {
    forward: 'Forward',
    back: 'Back',
    left: 'Strafe left',
    right: 'Strafe right',
    run: 'Run',
    interact: 'Interact',
    journal: 'Journal',
    quests: 'Quests',
    map: 'Map',
    help: 'Help',
    time: 'Day/Night',
    weather: 'Weather',
    perf: 'Performance',
    lang: 'Language',
    pause: 'Pause',
  };
  return (lang === 'en' ? en : zh)[action];
}

export function keyLabel(code: string): string {
  if (!code) return '—';
  return code
    .replace(/^Key/, '')
    .replace(/^Digit/, '')
    .replace(/^ShiftLeft$/, 'Shift');
}

export interface PadLike {
  axes: readonly number[];
  buttons: readonly { pressed: boolean; value: number }[];
}

export interface PadInput {
  forward: number;
  right: number;
  run: boolean;
  interact: boolean;
  pause: boolean;
}

/** 标准 Gamepad 映射：左摇杆移动，RT/A 奔跑，X 互动，Start 暂停。 */
export function padToInput(pad: PadLike | null | undefined, deadzone = 0.18): PadInput {
  if (!pad) return { forward: 0, right: 0, run: false, interact: false, pause: false };
  const rawX = pad.axes[0] ?? 0;
  const rawY = pad.axes[1] ?? 0;
  const axis = (v: number): number => (Math.abs(v) < deadzone ? 0 : (v - Math.sign(v) * deadzone) / (1 - deadzone));
  const pressed = (i: number): boolean => Boolean(pad.buttons[i]?.pressed);
  return {
    forward: -axis(rawY) || 0,
    right: axis(rawX) || 0,
    run: pressed(7) || pressed(5) || pressed(0),
    interact: pressed(2),
    pause: pressed(9),
  };
}
