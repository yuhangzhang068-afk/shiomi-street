// 设置生效：把音量、语言、字幕、减少动效与高对比度映射到界面与音景。
import { t } from '../core/i18n';
import type { Settings } from '../core/settings';
import type { Lang } from '../core/weather';
import type { Hud } from '../ui/hud';
import { applyDomLanguage } from '../ui/i18nDom';

export interface SettingsApplyDeps {
  hud: Hud;
  ambient: { setVolume(v: number): void; setMuted(m: boolean): void };
  getSettings(): Settings;
  getView(): { night: boolean; playing: boolean; touch: boolean; ever: boolean; subCue: string | null };
  resize(): void;
}

export function createSettingsApplier(deps: SettingsApplyDeps) {
  function refreshSubtitle(): void {
    const s = deps.getSettings();
    const cue = deps.getView().subCue;
    deps.hud.setSubtitles(s.subtitles && cue ? t(s.lang, cue) : null);
  }
  function applyLanguage(lang: Lang): void {
    applyDomLanguage(lang);
    const v = deps.getView();
    deps.hud.setNight(v.night);
    deps.hud.setAudio(!deps.getSettings().muted);
    deps.hud.setPlaying(v.playing, v.touch, v.ever, lang);
    refreshSubtitle();
  }
  function applySettings(next: Settings, prev: Settings): void {
    document.documentElement.classList.toggle('reduce-motion', next.reduceMotion);
    document.body.classList.toggle('contrast', next.highContrast);
    deps.ambient.setVolume(next.volume);
    deps.ambient.setMuted(next.muted);
    deps.hud.setAudio(!next.muted);
    if (prev.lang !== next.lang) applyLanguage(next.lang);
    refreshSubtitle();
    if (prev.highContrast !== next.highContrast) deps.resize();
  }
  return { refreshSubtitle, applyLanguage, applySettings };
}
