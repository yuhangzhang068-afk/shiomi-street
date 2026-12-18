// 世界循环：每帧推进游戏时钟，按昼夜切换光照，并每 3.5 分钟自动轮换天气。
import { t } from '../core/i18n';
import { periodFor } from '../core/worldModel';
import type { Hud } from '../ui/hud';
import { isSheetOpen } from '../ui/sheets';
import type { StreetHub } from './streetHub';
import type { WorldClock } from './worldClock';

export interface CycleDeps {
  hud: Hud;
  ambient: { setPeriod(period: ReturnType<typeof periodFor>): void };
  getNight(): boolean;
  setNight(night: boolean): void;
}

export function createWorldCycle(clock: WorldClock, hub: StreetHub, deps: CycleDeps): { update(dt: number): void } {
  let weatherTimer = 0;
  return {
    update(dt: number): void {
      clock.update(dt);
      hub.setWorldMinutes(clock.minutes());
      const period = periodFor(clock.minutes());
      deps.ambient.setPeriod(period);
      const periodNight = period === 'evening' || period === 'night';
      if (periodNight !== deps.getNight()) {
        deps.setNight(periodNight);
        deps.hud.setNight(periodNight);
        const lang = hub.settings.lang;
        deps.hud.toast(t(lang, periodNight ? 'toast.night' : 'toast.day'));
        if (isSheetOpen()) hub.refreshSheet();
      }
      weatherTimer += dt;
      if (weatherTimer >= 210) {
        weatherTimer = 0;
        hub.toggleWeather();
      }
    },
  };
}
