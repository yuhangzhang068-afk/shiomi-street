// 借用 Howler.js 的播放引擎：循环音景与脚步素材的加载、混音与声像全部交给库。
// 独立成模块是为了让首屏不必下载音频库（由 streetAudio.ts 在用户开启声音时动态 import）。
import { Howl, Howler } from 'howler';

export interface MixLevels {
  street: number;
  rain: number;
  music: number;
  stone: number;
  wood: number;
}

export interface HowlerEngine {
  /** 在用户手势之后恢复 AudioContext（失败时静默忽略）。 */
  resume(): void;
  /** 循环音轨处于暂停时重新播放。 */
  keepAlive(): void;
  setMix(levels: MixLevels): void;
  step(kind: 'stone' | 'wood', gain: number, rate: number, pan: number): void;
}

const SRC = './assets/audio/';

export function createHowlerEngine(): HowlerEngine {
  Howler.autoUnlock = true;
  const street = new Howl({ src: [SRC + 'street-loop.wav'], loop: true, volume: 0, preload: true });
  const rain = new Howl({ src: [SRC + 'rain-loop.wav'], loop: true, volume: 0, preload: true });
  const music = new Howl({ src: [SRC + 'interior-music.wav'], loop: true, volume: 0, preload: true });
  const stone = new Howl({ src: [SRC + 'step-stone.wav'], volume: 0, pool: 4, preload: true });
  const wood = new Howl({ src: [SRC + 'step-wood.wav'], volume: 0, pool: 4, preload: true });
  const loops = [street, rain, music];
  for (const loop of loops) loop.play();
  return {
    resume() {
      try {
        void Howler.ctx?.resume();
      } catch {
        // 某些无音频设备环境忽略
      }
    },
    keepAlive() {
      for (const loop of loops) if (!loop.playing()) loop.play();
    },
    setMix(levels) {
      street.volume(levels.street);
      rain.volume(levels.rain);
      music.volume(levels.music);
      stone.volume(levels.stone);
      wood.volume(levels.wood);
    },
    step(kind, gain, rate, pan) {
      const sound = kind === 'wood' ? wood : stone;
      const id = sound.play();
      sound.rate(rate, id);
      sound.volume(gain, id);
      sound.stereo(pan, id);
    },
  };
}
