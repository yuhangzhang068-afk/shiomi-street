// 本地合成音频：街道环境底声、雨声、店内声场与脚步声，全部由 Web Audio 生成，不加载任何音频文件。
export interface StreetAudio {
  mix(active: boolean): void;
  toggle(active: boolean): boolean;
  step(running: boolean, inside: boolean): void;
  setVolume(volume: number): void;
  setMuted(muted: boolean): void;
  setWeather(rain: boolean): void;
  setInterior(inside: boolean): void;
  state(): { enabled: boolean; volume: number; muted: boolean; rain: boolean; inside: boolean };
}

export function streetAudio(): StreetAudio {
  let ctx: AudioContext | undefined;
  let out: GainNode | undefined;
  let wind: AudioBufferSourceNode | undefined;
  let rainGain: GainNode | undefined;
  let indoorGain: GainNode | undefined;
  let activeNow = false;
  let enabled = false;
  let volume = 0.7;
  let muted = true;
  let rain = false;
  let inside = false;
  let nextFoot = 0;
  let side = 1;

  function noiseBuffer(ctx: AudioContext, seconds: number, smoothFactor: number): AudioBuffer {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buf.getChannelData(0);
    let smooth = 0;
    for (let i = 0; i < data.length; i++) {
      smooth = (smooth + smoothFactor * (Math.random() * 2 - 1)) / (1 + smoothFactor);
      data[i] = smooth * 3;
    }
    return buf;
  }

  function applyMix(): void {
    if (!ctx || !out) return;
    const level = enabled && activeNow ? 0.62 * (muted ? 0 : volume) : 0;
    out.gain.setTargetAtTime(level, ctx.currentTime, 0.1);
    rainGain?.gain.setTargetAtTime(rain ? 0.5 : 0, ctx.currentTime, 0.4);
    indoorGain?.gain.setTargetAtTime(inside ? 0.32 : 0, ctx.currentTime, 0.3);
  }

  function start(): void {
    if (ctx) return;
    ctx = new AudioContext();
    out = ctx.createGain();
    out.gain.value = 0;
    out.connect(ctx.destination);
    const windBuf = noiseBuffer(ctx, 3, 0.08);
    wind = ctx.createBufferSource();
    wind.buffer = windBuf;
    wind.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 570;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.065;
    wind.connect(lp).connect(windGain).connect(out);
    wind.start();
    // 雨声：更亮的滤波噪声，独立增益由天气控制。
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = noiseBuffer(ctx, 2.5, 0.5);
    rainSrc.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 1600;
    rainGain = ctx.createGain();
    rainGain.gain.value = 0;
    rainSrc.connect(hp).connect(rainGain).connect(out);
    rainSrc.start();
    // 店内声场：低通暖噪声 + 低频嗡鸣。
    const indoorSrc = ctx.createBufferSource();
    indoorSrc.buffer = noiseBuffer(ctx, 3, 0.05);
    indoorSrc.loop = true;
    const indoorLp = ctx.createBiquadFilter();
    indoorLp.type = 'lowpass';
    indoorLp.frequency.value = 320;
    const hum = ctx.createOscillator();
    hum.type = 'sine';
    hum.frequency.value = 110;
    const humGain = ctx.createGain();
    humGain.gain.value = 0.12;
    indoorGain = ctx.createGain();
    indoorGain.gain.value = 0;
    indoorSrc.connect(indoorLp).connect(indoorGain);
    hum.connect(humGain).connect(indoorGain);
    indoorGain.connect(out);
    indoorSrc.start();
    hum.start();
  }

  function mix(active: boolean): void {
    activeNow = active;
    applyMix();
  }

  function toggle(active: boolean): boolean {
    start();
    ctx!.resume().catch(() => undefined);
    enabled = !enabled;
    muted = !enabled;
    mix(active);
    return enabled;
  }

  function step(running: boolean, isInside: boolean): void {
    if (!enabled || muted || !ctx || ctx.state !== 'running' || ctx.currentTime < nextFoot || !out || !wind?.buffer)
      return;
    const now = ctx.currentTime;
    nextFoot = now + (running ? 0.31 : 0.46);
    side *= -1;
    const foot = ctx.createBufferSource();
    foot.buffer = wind.buffer;
    foot.playbackRate.value = 0.86 + Math.random() * 0.28;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(isInside ? 780 : 1280, now);
    filter.frequency.exponentialRampToValueAtTime(180, now + 0.11);
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.001, now);
    env.gain.exponentialRampToValueAtTime(running ? 0.34 : 0.23, now + 0.009);
    env.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    const pan = ctx.createStereoPanner();
    pan.pan.value = side * 0.19;
    foot.connect(filter).connect(env).connect(pan).connect(out);
    foot.start(now, Math.random());
    foot.stop(now + 0.15);
    foot.onended = () => {
      foot.disconnect();
      filter.disconnect();
      env.disconnect();
      pan.disconnect();
    };
  }

  function setVolume(next: number): void {
    volume = Math.max(0, Math.min(1, next));
    applyMix();
  }

  function setMuted(next: boolean): void {
    muted = next;
    if (ctx && out) enabled = !next || enabled;
    applyMix();
  }

  function setWeather(next: boolean): void {
    rain = next;
    applyMix();
  }

  function setInterior(next: boolean): void {
    inside = next;
    applyMix();
  }

  return {
    mix,
    toggle,
    step,
    setVolume,
    setMuted,
    setWeather,
    setInterior,
    state: () => ({ enabled, volume, muted, rain, inside }),
  };
}
