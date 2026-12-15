// 可复现的伪随机数发生器（线性同余，数值与原始实现一致）。
export interface Rng {
  rand(): number;
  range(min: number, max: number): number;
  pick<T>(items: readonly T[]): T;
}

export function createRng(seed: number): Rng {
  let state = seed >>> 0;
  const rand = (): number => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296;
  const range = (min: number, max: number): number => min + (max - min) * rand();
  const pick = <T>(items: readonly T[]): T => items[Math.floor(rand() * items.length)] as T;
  return { rand, range, pick };
}
