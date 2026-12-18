// 生成项目自有的 CC0 合成音景素材（街道、雨、店内、脚步石材/木地板）。
// 用确定性噪声与低通/包络写成 WAV，由 Howler.js 播放；脚本不依赖任何外部采样。
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const RATE = 8000;
const OUT = 'public/assets/audio';
mkdirSync(OUT, { recursive: true });

function wav(name, seconds, fn) {
  const n = Math.floor(RATE * seconds);
  const data = Buffer.alloc(n);
  let seed = 0x51f15e;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  let lp = 0;
  for (let i = 0; i < n; i++) {
    const t = i / RATE;
    lp = fn(t, lp, rand);
    data[i] = Math.max(0, Math.min(255, Math.round(128 + lp * 110)));
  }
  // 首尾 20ms 交叉淡化，循环接缝不咔哒。
  const fade = Math.floor(RATE * 0.02);
  for (let i = 0; i < fade; i++) {
    const a = i / fade;
    data[i] = Math.round(data[i] * a + data[n - fade + i] * (1 - a));
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + n, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(RATE, 24);
  header.writeUInt32LE(RATE, 28);
  header.writeUInt16LE(1, 32);
  header.writeUInt16LE(8, 34);
  header.write('data', 36);
  header.writeUInt32LE(n, 40);
  writeFileSync(join(OUT, name), Buffer.concat([header, data]));
}

// 街道底声：风噪 + 低频暖流。
wav('street-loop.wav', 4, (_t, lp, rand) => {
  const n = rand() * 2 - 1;
  return lp + 0.06 * (n - lp);
});
// 雨声：较亮的高频噪声。
wav('rain-loop.wav', 3, (t, lp, rand) => {
  const n = rand() * 2 - 1;
  const high = n - lp;
  lp += 0.1 * (n - lp);
  return 0.22 * lp + 0.1 * high * (0.6 + 0.4 * Math.sin(t * 3.7));
});
// 店内音乐盒：温暖五声音阶长音，替代外放采样。
const notes = [261.63, 293.66, 329.63, 392.0, 440.0, 392.0, 329.63, 293.66];
wav('interior-music.wav', 4, (t, lp) => {
  const step = Math.floor((t / 4) * notes.length) % notes.length;
  const f = notes[step];
  const tone = Math.sin(2 * Math.PI * f * t) * 0.22 + Math.sin(2 * Math.PI * f * 1.5 * t) * 0.07;
  const env = 0.35 + 0.3 * Math.sin(2 * Math.PI * 0.5 * t);
  return lp + 0.08 * (tone * env + Math.sin(t * 137.1) * 0.5 * 0.035 - lp);
});
// 脚步：短促石材（响亮、中频）与木地板（圆润、低频）。
wav('step-stone.wav', 0.16, (t, lp, rand) => {
  const env = Math.exp(-t * 38);
  const n = rand() * 2 - 1;
  return lp + 0.5 * (Math.sin(2 * Math.PI * 190 * t) * env * 0.8 + n * env * 0.32 - lp);
});
wav('step-wood.wav', 0.18, (t, lp) => {
  const env = Math.exp(-t * 28);
  return lp + 0.5 * (Math.sin(2 * Math.PI * 105 * t) * env * 0.7 + Math.sin(2 * Math.PI * 320 * t) * env * 0.15 - lp);
});
console.log('generated audio assets in', OUT);
