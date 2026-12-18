// 世界时钟：1 秒现实时间推进 1.5 分钟游戏时间；不再驱动任何街坊实体。
export interface WorldClock {
  update(delta: number): void;
  minutes(): number;
  setMinutes(value: number): void;
}

export function createWorldClock(start = 18 * 60 + 40): WorldClock {
  let minutes = ((start % 1440) + 1440) % 1440;
  return {
    update(delta: number): void {
      minutes = (minutes + delta * 1.5) % 1440;
    },
    minutes: () => minutes,
    setMinutes(value: number): void {
      minutes = ((value % 1440) + 1440) % 1440;
    },
  };
}
