// 生成项目自有的 CC0 合成音景素材（街道、雨、店内、脚步石材/木地板）。
// 用确定性噪声与低通/包络写成 WAV，由 Web Audio 播放；脚本不依赖任何外部采样。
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
// 河水：带起伏的低通噪声，偶有水泡。
wav('water-loop.wav', 4, (t, lp, rand) => {
  const n = rand() * 2 - 1;
  const swell = 0.55 + 0.25 * Math.sin(2 * Math.PI * t * 0.75) + 0.2 * Math.sin(2 * Math.PI * t * 2.25);
  const drop =
    Math.sin(2 * Math.PI * (520 + 90 * Math.sin(t * 17)) * t) * Math.max(0, Math.sin(2 * Math.PI * t * 3.5)) ** 12;
  return lp + 0.3 * (n * 0.5 * swell + drop * 0.18 - lp);
});
// 山风：很低的噪声，整周期阵风起伏。
wav('wind-loop.wav', 6, (t, lp, rand) => {
  const n = rand() * 2 - 1;
  const gust = 0.6 + 0.4 * Math.sin((2 * Math.PI * t) / 6);
  return lp + 0.035 * (n * 2.2 * gust - lp);
});
// 远钟：一次撞钟后长衰减；非整数泛音。
wav('bell-loop.wav', 12, (t) => {
  const s = t - 0.5;
  if (s < 0) return 0;
  const env = Math.exp(-s * 0.5) * Math.min(1, s * 40) * Math.min(1, (12 - t) * 2);
  const tone = (f, a) => a * Math.sin(2 * Math.PI * f * s);
  return env * (tone(146, 0.4) + tone(293.5, 0.2) + tone(402, 0.12) + tone(587, 0.06));
});
// 鸟鸣：8 秒里三组短促下滑音，其余静默。
wav('birds-loop.wav', 8, (t) => {
  let v = 0;
  for (const [at, f] of [
    [0.6, 2900],
    [0.82, 3200],
    [1.04, 2850],
    [3.7, 2400],
    [3.95, 2600],
    [6.1, 3400],
    [6.28, 3100],
  ]) {
    const s = t - at;
    if (s < 0 || s > 0.16) continue;
    v += Math.sin(Math.PI * (s / 0.16)) ** 2 * 0.3 * Math.sin(2 * Math.PI * (f * s - 2200 * s * s));
  }
  return v;
});
console.log('generated audio assets in', OUT);
