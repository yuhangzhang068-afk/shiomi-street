// 街区导览、操作说明、任务、设置与对话面板。所有文本经 core/i18n 按语言渲染。
import { ACHIEVEMENTS } from '../core/achievements';
import { actionLabel, ACTIONS, keyLabel } from '../core/input';
import { t } from '../core/i18n';
import type { TextKey } from '../core/i18n';
import { directoryOrder, padNumber } from '../core/navigation';
import type { DialogueChoice, DialogueNode } from '../core/dialogue';
import type { JournalEntry } from '../core/journal';
import type { ShopInteraction } from '../core/shopInteract';
import type { QuestDefinition, QuestLog } from '../core/quests';
import type { Settings } from '../core/settings';
import type { Shop } from '../core/types';
import { clockMinutes, isShopOpen, openLabel } from '../core/weather';
import type { Lang, Weather } from '../core/weather';
import { byId } from './dom';

export type SheetKind = 'map' | 'help' | 'quests' | 'settings' | 'dialogue' | 'shop' | 'journal';

export interface SheetContext {
  lang: Lang;
  night: boolean;
  weather: Weather;
}

const DEFAULT_CTX: SheetContext = { lang: 'zh', night: true, weather: 'rain' };

function esc(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function mapSheetHtml(shops: readonly Shop[], ctx: SheetContext = DEFAULT_CTX): string {
  const entries = directoryOrder(shops);
  const minutes = clockMinutes(ctx.night);
  const en = ctx.lang === 'en';
  return (
    '<p>' +
    t(ctx.lang, 'map.introHours') +
    '</p><div class="directory">' +
    entries
      .map((s) => {
        const open = isShopOpen(s.kind, minutes, ctx.weather);
        const name = en ? s.en : s.name;
        return (
          '<div><small>' +
          padNumber(s) +
          '</small>' +
          esc(name) +
          (s.enter ? '<em>' + t(ctx.lang, 'map.enter') + '</em>' : '') +
          '<span class="shop-state ' +
          (open ? 'open' : 'closed') +
          '">' +
          openLabel(open, ctx.lang) +
          '</span></div>'
        );
      })
      .join('') +
    '</div>'
  );
}

export function helpSheetHtml(lang: Lang, bindings?: Readonly<Record<string, string>>): string {
  const bind = (action: string, fallback: string): string => {
    const code = bindings?.[action];
    return keyLabel(code !== undefined ? code : fallback);
  };
  const row = (keys: string, key: TextKey): string => '<dt>' + esc(keys) + '</dt><dd>' + t(lang, key) + '</dd>';
  return (
    '<dl>' +
    row(
      bind('forward', 'KeyW') + ' ' + bind('left', 'KeyA') + ' ' + bind('back', 'KeyS') + ' ' + bind('right', 'KeyD'),
      'help.move'
    ) +
    row(bind('run', 'ShiftLeft') + ' + move', 'help.run') +
    '<dt>Mouse</dt><dd>' +
    t(lang, 'help.lookAround') +
    '</dd>' +
    row(bind('pause', 'Escape'), 'help.pause') +
    row(
      bind('interact', 'KeyE') +
        ' / ' +
        bind('quests', 'KeyJ') +
        ' / ' +
        bind('weather', 'KeyR') +
        ' / ' +
        bind('perf', 'KeyP') +
        ' / ' +
        bind('lang', 'KeyL'),
      'help.more'
    ) +
    row(bind('time', 'KeyN') + ' / ' + bind('map', 'KeyM') + ' / ' + bind('help', 'KeyH'), 'help.keys') +
    '</dl><p>' +
    t(lang, 'help.footer') +
    '</p>'
  );
}

const STATUS_KEYS: Record<string, TextKey> = {
  locked: 'quests.status.locked',
  available: 'quests.status.available',
  active: 'quests.status.active',
  done: 'quests.status.done',
};

function questCard(def: QuestDefinition, log: QuestLog, lang: Lang, en: boolean): string {
  const entry = log.quests[def.id] ?? { status: 'locked' as const, progress: {} };
  const title = en && def.titleEn ? def.titleEn : def.title;
  const objectives = def.objectives
    .map((obj) => {
      const now = Math.min(obj.count, entry.progress[obj.id] ?? 0);
      return (
        '<li>' +
        esc(en && obj.descriptionEn ? obj.descriptionEn : obj.description) +
        ' <small>' +
        t(lang, 'quests.progress', { now, total: obj.count }) +
        '</small></li>'
      );
    })
    .join('');
  const action =
    entry.status === 'available'
      ? '<button class="mini" data-accept="' + esc(def.id) + '">' + t(lang, 'quests.accept') + '</button>'
      : '';
  return (
    '<article class="quest ' +
    entry.status +
    '"><h3>' +
    esc(title) +
    ' <span class="tag">' +
    t(lang, STATUS_KEYS[entry.status] ?? 'quests.status.locked') +
    '</span>' +
    action +
    '</h3><ul>' +
    objectives +
    '</ul>' +
    (def.reward ? '<p class="reward">' + esc(t(lang, 'quests.reward', { reward: def.reward })) + '</p>' : '') +
    '</article>'
  );
}

export function questsSheetHtml(
  defs: readonly QuestDefinition[],
  log: QuestLog,
  achievements: readonly string[],
  lang: Lang,
  journal: readonly JournalEntry[] = []
): string {
  const en = lang === 'en';
  const main = defs.filter((d) => !d.shop);
  const shops = defs.filter((d) => d.shop);
  const ach = ACHIEVEMENTS.map(
    (a) =>
      '<li class="' +
      (achievements.includes(a.id) ? 'earned' : '') +
      '"><b>' +
      esc(en ? a.titleEn : a.title) +
      '</b> — ' +
      esc(en ? a.descriptionEn : a.description) +
      '</li>'
  ).join('');
  return (
    '<h3 class="section">' +
    t(lang, 'quests.main') +
    '</h3>' +
    (main.map((d) => questCard(d, log, lang, en)).join('') || t(lang, 'quests.empty')) +
    '<h3 class="section">' +
    t(lang, 'quests.shops', { count: shops.length }) +
    '</h3>' +
    shops.map((d) => questCard(d, log, lang, en)).join('') +
    '<h3 class="section">' +
    t(lang, 'quests.achievements', { count: ACHIEVEMENTS.length }) +
    '</h3><ul class="achievements">' +
    ach +
    '</ul><h3 class="section">' +
    t(lang, 'quests.journal', { count: journal.length }) +
    '</h3>' +
    (journal.length
      ? '<ul class="journal">' +
        journal
          .slice(0, 10)
          .map((e) => '<li>' + esc(en ? e.en : e.zh) + '</li>')
          .join('') +
        '</ul>'
      : '<p class="note">' + t(lang, 'quests.journalEmpty') + '</p>')
  );
}

function toggleRow(name: string, label: string, checked: boolean): string {
  return (
    '<label class="setting toggle-setting"><span>' +
    esc(label) +
    '</span><input class="toggle-input" type="checkbox" data-toggle="' +
    name +
    '"' +
    (checked ? ' checked' : '') +
    '/><i class="switch" aria-hidden="true"><b></b></i></label>'
  );
}

export function settingsSheetHtml(settings: Settings, rebindingAction: string | null, lang: Lang): string {
  const bindings = Object.entries(settings.bindings)
    .map(([action, code]) => {
      const label = actionLabel(action as (typeof ACTIONS)[number], lang);
      const active = rebindingAction === action;
      const key = active ? t(lang, 'settings.pressKey') : keyLabel(code);
      return (
        '<li><span>' +
        esc(label) +
        '</span><button class="mini' +
        (active ? ' waiting' : '') +
        '" data-rebind="' +
        action +
        '">' +
        esc(key) +
        '</button></li>'
      );
    })
    .join('');
  return (
    '<div class="settings">' +
    '<label class="setting"><span>' +
    t(lang, 'settings.volume') +
    '</span><input type="range" min="0" max="1" step="0.05" data-volume value="' +
    settings.volume +
    '" /></label>' +
    '<label class="setting"><span>' +
    t(lang, 'settings.sensitivity') +
    '</span><input type="range" min="0.3" max="2.5" step="0.05" data-sensitivity value="' +
    settings.lookSensitivity +
    '" /></label>' +
    toggleRow('muted', t(lang, 'settings.muted'), settings.muted) +
    toggleRow('reduceMotion', t(lang, 'settings.reduceMotion'), settings.reduceMotion) +
    toggleRow('highContrast', t(lang, 'settings.highContrast'), settings.highContrast) +
    toggleRow('subtitles', t(lang, 'settings.subtitles'), settings.subtitles) +
    '<label class="setting"><span>' +
    t(lang, 'settings.language') +
    '</span><span class="select-wrap"><select data-lang><option value="zh"' +
    (settings.lang === 'zh' ? ' selected' : '') +
    '>中文</option><option value="en"' +
    (settings.lang === 'en' ? ' selected' : '') +
    '>English</option></select><i aria-hidden="true">⌄</i></span></label>' +
    '<p class="note">' +
    t(lang, 'settings.audioNote') +
    '</p><h3 class="section">' +
    t(lang, 'settings.bindings') +
    '</h3><ul class="bindings">' +
    bindings +
    '</ul><button class="mini" data-reset-bindings>' +
    t(lang, 'settings.resetBindings') +
    '</button></div>'
  );
}

export function dialogueSheetHtml(
  node: DialogueNode,
  speakerName: string,
  lang: Lang,
  choices: readonly (DialogueChoice & { locked?: boolean })[]
): string {
  const en = lang === 'en';
  const text = en && node.textEn ? node.textEn : node.text;
  return (
    '<div class="dialogue"><p class="speaker">' +
    esc(speakerName) +
    '</p><p class="line" lang="' +
    lang +
    '">' +
    esc(text) +
    '</p><div class="choices">' +
    choices
      .map(
        (c, i) =>
          '<button class="choice" data-choice="' +
          i +
          '"' +
          (c.locked ? ' disabled' : '') +
          '>' +
          esc(en && c.labelEn ? c.labelEn : c.label) +
          '</button>'
      )
      .join('') +
    '</div></div>'
  );
}

export function shopSheetHtml(
  interaction: ShopInteraction,
  done: boolean,
  lang: Lang,
  open = true,
  scene = '',
  note = ''
): string {
  const en = lang === 'en';
  const title = en ? interaction.titleEn : interaction.title;
  const result = en ? interaction.resultEn : interaction.result;
  const shopName = en ? interaction.shop : interaction.shop;
  const action = done
    ? '<p class="act-result">' + esc(result) + '</p><p class="note">' + t(lang, 'shop.done') + '</p>'
    : open
      ? '<p class="note">' +
        t(lang, 'shop.intro') +
        '</p><button class="choice" data-shop-action="' +
        esc(interaction.id) +
        '">' +
        t(lang, 'shop.try') +
        '</button>'
      : '<p class="note">' + t(lang, 'shop.closed') + '</p>';
  const noteBlock = note
    ? '<div class="keeper-note"><p class="note-label">' +
      t(lang, 'shop.note') +
      '</p><p class="note">' +
      esc(note) +
      '</p></div>'
    : '';
  return (
    '<div class="shop-act"><p class="speaker">' +
    esc(shopName) +
    '</p><h3 class="act-title">' +
    esc(title) +
    '</h3>' +
    (scene ? '<p class="scene">' + esc(scene) + '</p>' : '') +
    noteBlock +
    action +
    '</div>'
  );
}

export function journalSheetHtml(
  entries: readonly JournalEntry[],
  familiarity: Readonly<Record<string, number>>,
  lang: Lang
): string {
  const en = lang === 'en';
  const noteRows = entries
    .filter((e) => e.kind === 'note')
    .slice(0, 8)
    .map(
      (e) => '<li><b>' + esc(e.zh.split('：')[0].split(':')[0]) + '</b><span>' + esc(en ? e.en : e.zh) + '</span></li>'
    );
  const known = Object.keys(familiarity).filter((k) => (familiarity[k] ?? 0) > 0).length;
  const timeline = entries.length
    ? '<ol class="journal-timeline">' +
      entries
        .slice(0, 30)
        .map((e) => {
          const d = new Date(e.at);
          const hh = String(d.getHours()).padStart(2, '0');
          const mm = String(d.getMinutes()).padStart(2, '0');
          return '<li><time>' + hh + ':' + mm + '</time><span>' + esc(en ? e.en : e.zh) + '</span></li>';
        })
        .join('') +
      '</ol>'
    : '<p class="note">' + t(lang, 'journal.empty') + '</p>';
  return (
    '<div class="journal-page"><p class="note">' +
    t(lang, 'journal.intro') +
    '</p><h3 class="section">' +
    t(lang, 'journal.people', { count: Math.max(noteRows.length, known) }) +
    '</h3>' +
    (noteRows.length
      ? '<ul class="journal-people">' + noteRows.join('') + '</ul>'
      : '<p class="note">' + t(lang, 'journal.peopleEmpty') + '</p>') +
    '<h3 class="section">' +
    t(lang, 'title.journal') +
    '</h3>' +
    timeline +
    '</div>'
  );
}

export function sheetTitle(kind: SheetKind, lang: Lang = 'zh'): string {
  return t(lang, 'title.' + kind);
}

export function isSheetOpen(): boolean {
  return !byId('sheet').hidden;
}

export function openSheet(kind: SheetKind, shops: readonly Shop[], ctx: SheetContext = DEFAULT_CTX): void {
  const html = kind === 'map' ? mapSheetHtml(shops, ctx) : helpSheetHtml(ctx.lang);
  showSheet(kind, html, ctx.lang);
}

/** 打开任意已渲染好的面板内容（任务、设置、对话由引擎层先生成 HTML）。 */
export function showSheet(kind: SheetKind, html: string, lang: Lang): void {
  const sheet = byId('sheet');
  sheet.hidden = false;
  sheet.dataset.kind = kind;
  byId('sheet-title').textContent = sheetTitle(kind, lang);
  byId('sheet-body').innerHTML = html;
  byId('close').setAttribute('aria-label', t(lang, 'sheet.close'));
  sheet.onkeydown = (event: KeyboardEvent): void => {
    if (event.key !== 'Tab') return;
    const focusable = Array.from(
      sheet.querySelectorAll<HTMLElement>(
        'button:not(:disabled), select:not(:disabled), input:not(:disabled), [tabindex="0"]'
      )
    ).filter((element) => element.getClientRects().length > 0);
    const first = focusable[0];
    const last = focusable.at(-1);
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };
  byId('close').focus();
}

export function closeSheet(): void {
  byId('sheet').hidden = true;
  delete byId('sheet').dataset.kind;
  byId('start').focus();
}
