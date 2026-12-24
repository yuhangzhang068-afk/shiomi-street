// 浏览器原生 Web Audio 播放适配层：循环音景与脚步素材的加载、增益与声像。
// 独立分块：用户开启声音时才由 streetAudio.ts 动态 import，首屏不下载音频。
export interface MixLevels {
  street: number;
  rain: number;
  music: number;
  stone: number;
  wood: number;
  water: number;
  wind: number;
  bell: number;
  birds: number;
}

export interface AudioEngine {
  /** 在用户手势之后恢复 AudioContext（失败时静默忽略）。 */
  resume(): void;
  setMix(levels: MixLevels): void;
  step(kind: 'stone' | 'wood', gain: number, rate: number, pan: number): void;
}

const LOOPS = {
  street: 'street-loop',
  rain: 'rain-loop',
  music: 'interior-music',
  water: 'water-loop',
  wind: 'wind-loop',
  bell: 'bell-loop',
  birds: 'birds-loop',
} as const;

export function createAudioEngine(): AudioEngine {
  const ctx = new AudioContext();
  const resume = (): void => {
    if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
  };
  // 自动播放策略：引擎可能在手势之外创建，之后任一手势都尝试解锁。
  for (const type of ['pointerdown', 'keydown', 'touchend']) addEventListener(type, resume, { passive: true });

  const load = (name: string): Promise<AudioBuffer> =>
    fetch(`./assets/audio/${name}.wav`)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(name))))
      .then((data) => ctx.decodeAudioData(data));

  const gains = new Map<string, GainNode>();
  for (const [layer, file] of Object.entries(LOOPS)) {
    const gain = ctx.createGain();
    gain.gain.value = 0;
    gain.connect(ctx.destination);
    gains.set(layer, gain);
    void load(file)
      .then((buffer) => {
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(gain);
        source.start();
      })
      .catch(() => undefined);
  }
  const steps: Partial<Record<'stone' | 'wood', AudioBuffer>> = {};
  for (const kind of ['stone', 'wood'] as const) {
    void load(`step-${kind}`)
      .then((buffer) => {
        steps[kind] = buffer;
      })
      .catch(() => undefined);
  }

  return {
    resume,
    setMix(levels) {
      for (const [layer, node] of gains) {
        node.gain.setTargetAtTime(levels[layer as keyof typeof LOOPS], ctx.currentTime, 0.12);
      }
    },
    step(kind, level, rate, pan) {
      const buffer = steps[kind];
      if (!buffer) return;
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      const gain = ctx.createGain();
      gain.gain.value = level;
      const panner = ctx.createStereoPanner();
      panner.pan.value = pan;
      source.connect(gain).connect(panner).connect(ctx.destination);
      source.start();
    },
  };
}
