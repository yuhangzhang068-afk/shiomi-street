// 街道生活编排层：任务、对话、收集、成就、天气、设置与面板交互；把纯领域逻辑接到 HUD/存档上。
import { evaluateAchievements, ACHIEVEMENTS } from '../core/achievements';
import type { CollectibleDef } from '../core/collectibles';
import { nearestCollectible, parseCollectibleData } from '../core/collectibles';
import collectibleRaw from '../core/data/collectibles.json';
import dialogueRaw from '../core/data/dialogues.json';
import shopInteractionRaw from '../core/data/shop_interactions.json';
import questRaw from '../core/data/quests.json';
import { parseDialogueData } from '../core/dialogue';
import type { DialogueFile, NpcDef } from '../core/dialogue';
import type { JournalData } from '../core/journal';
import { JournalKeeper } from './journalKeeper';
import { DialogueController } from './dialogueController';
import { interactionFor, parseShopInteractions } from '../core/shopInteract';
import type { ShopInteraction } from '../core/shopInteract';
import { DEFAULT_BINDINGS, rebind } from '../core/input';
import type { Action } from '../core/input';
import { keyLabel } from '../core/input';
import { t } from '../core/i18n';
import { applyEvent, completedQuests, createQuestLog, startQuest } from '../core/quests';
import type { GameEvent, QuestDefinition, QuestLog } from '../core/quests';
import { parseQuestData } from '../core/questData';
import { normalizeSettings } from '../core/settings';
import type { Settings } from '../core/settings';
import type { Shop } from '../core/types';
import { isShopOpen, nextWeather } from '../core/weather';
import { sceneAt } from '../core/scene';
import { WORLD_MODEL } from '../core/worldModel';
import type { Lang, Weather } from '../core/weather';
import {
  helpSheetHtml,
  journalSheetHtml,
  mapSheetHtml,
  questsSheetHtml,
  settingsSheetHtml,
  shopSheetHtml,
  showSheet,
} from '../ui/sheets';
import type { SheetKind } from '../ui/sheets';
import type { Hud } from '../ui/hud';

export interface HubDeps {
  shops: readonly Shop[];
  hud: Hud;
  getVisited: () => ReadonlySet<string>;
  getNight: () => boolean;
  getInteractKeyLabel: () => string;
  persist: () => void;
  applySettings: (next: Settings, prev: Settings) => void;
  applyWeather: (next: Weather) => void;
  applyLanguage: (lang: Lang) => void;
  applyCollected: (id: string, collected: boolean) => void;
}

export interface HubInit {
  quests: QuestLog;
  collected: readonly string[];
  achievements: readonly string[];
  weather: Weather;
  settings: Settings;
  journal?: JournalData;
}

type Target = { kind: 'npc'; npc: NpcDef } | { kind: 'item'; item: CollectibleDef } | null;

export class StreetHub {
  readonly definitions: readonly QuestDefinition[];
  readonly npcs: readonly NpcDef[];
  readonly dialogues: DialogueFile['dialogues'];
  readonly collectibles: readonly CollectibleDef[];
  readonly interactions: readonly ShopInteraction[];
  log: QuestLog;
  readonly collected: Set<string>;
  achievements: string[];
  weather: Weather;
  settings: Settings;
  private readonly keeper: JournalKeeper;
  private readonly deps: HubDeps;
  private readonly dialogueCtl: DialogueController;
  private target: Target = null;
  private openKind: SheetKind | null = null;
  private rebinding: Action | null = null;
  private currentShop: string | null = null;
  private shopInteraction: ShopInteraction | null = null;
  private worldMinutes = 18 * 60 + 40;

  constructor(deps: HubDeps, init: HubInit) {
    this.deps = deps;
    const shopNames = deps.shops.map((s) => s.name);
    const questResult = parseQuestData(questRaw, shopNames);
    const dialogueResult = parseDialogueData(dialogueRaw);
    const collectibleResult = parseCollectibleData(collectibleRaw);
    const interactionResult = parseShopInteractions(shopInteractionRaw, shopNames);
    const errors = [
      ...questResult.errors,
      ...dialogueResult.errors,
      ...collectibleResult.errors,
      ...interactionResult.errors,
    ];
    if (errors.length) {
      console.error('Data files failed validation:\n' + errors.join('\n'));
      deps.hud.toast('数据文件校验失败：' + errors[0]);
    }
    this.definitions = questResult.definitions;
    this.npcs = dialogueResult.data.npcs;
    this.dialogues = dialogueResult.data.dialogues;
    this.collectibles = collectibleResult.definitions;
    this.interactions = interactionResult.definitions;
    this.keeper = new JournalKeeper(init.journal, () => this.deps.persist());
    this.log = this.mergeLog(init.quests);
    this.collected = new Set(init.collected.filter((id) => this.collectibles.some((c) => c.id === id)));
    for (const id of this.collected) deps.applyCollected(id, true);
    this.achievements = [...init.achievements];
    this.weather = init.weather;
    this.settings = normalizeSettings(init.settings);
    this.dialogueCtl = new DialogueController({
      getTree: (id) => this.dialogues[id],
      hasCollected: (id) => this.collected.has(id),
      minutes: () => this.worldMinutes,
      lang: () => this.settings.lang,
      familiarity: (id) => this.keeper.familiarity(id),
      bump: (id) => this.keeper.bump(id),
      record: (kind, key, zh, en) => this.record(kind, key, zh, en),
      onEvent: (event) => this.handleEvent(event),
      persist: () => this.deps.persist(),
      onClosed: () => {
        this.openKind = null;
      },
      collectibles: () => this.collectibles,
    });
  }

  private mergeLog(saved: QuestLog): QuestLog {
    const fresh = createQuestLog(this.definitions);
    const merged: QuestLog = { quests: { ...fresh.quests } };
    for (const def of this.definitions) {
      const entry = saved.quests?.[def.id];
      if (entry) merged.quests[def.id] = { status: entry.status, progress: { ...entry.progress } };
    }
    return merged;
  }

  private def(id: string): QuestDefinition | undefined {
    return this.definitions.find((d) => d.id === id);
  }

  private title(def: QuestDefinition): string {
    return this.settings.lang === 'en' && def.titleEn ? def.titleEn : def.title;
  }

  private checkAchievements(): void {
    const result = evaluateAchievements(
      {
        visited: [...this.deps.getVisited()],
        collected: [...this.collected],
        completedQuests: completedQuests(this.log),
        weather: this.weather,
        lang: this.settings.lang,
      },
      this.achievements,
      this.collectibles.length
    );
    this.achievements = result.unlocked;
    for (const id of result.newly) {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (!def) continue;
      this.deps.hud.toast(
        t(this.settings.lang, 'toast.achievement', { title: this.settings.lang === 'en' ? def.titleEn : def.title })
      );
    }
    if (result.newly.length) this.deps.persist();
  }

  /** 处理游戏事件（到访、交谈、收集、交付），推进进行中的任务并解锁后续。 */
  handleEvent(event: GameEvent): void {
    const result = applyEvent(this.log, this.definitions, event);
    this.log = result.log;
    for (const id of result.completed) {
      const def = this.def(id);
      if (def) this.deps.hud.toast(t(this.settings.lang, 'toast.questDone', { title: this.title(def) }));
    }
    for (const id of result.unlocked) {
      const def = this.def(id);
      if (def) this.deps.hud.toast(t(this.settings.lang, 'toast.questUnlocked', { title: this.title(def) }));
    }
    this.checkAchievements();
    if (result.changed.length) this.deps.persist();
  }

  /** 把 Yuka 驱动的街坊实时坐标同步到可互动清单。 */
  syncNpcPositions(positions: Record<string, { x: number; z: number }>): void {
    for (const npc of this.npcs) {
      const pos = positions[npc.id];
      if (!pos) continue;
      npc.x = pos.x;
      npc.z = pos.z;
    }
  }

  /** 当前足迹日记快照（供存档与 QA 读取）。 */
  get journal(): JournalData {
    return this.keeper.data;
  }

  private record(kind: Parameters<JournalKeeper['record']>[0], key: string, zh: string, en: string): void {
    this.keeper.record(kind, key, zh, en);
  }

  private shopDone(id: string): boolean {
    return this.keeper.shopDone(id);
  }

  /** 当前店铺此刻是否营业（按品类营业时间与天气判定）。 */
  shopOpenNow(): boolean {
    const shop = this.deps.shops.find((s) => s.name === this.currentShop);
    if (!shop) return false;
    return isShopOpen(shop.kind, this.worldMinutes, this.weather);
  }

  /** 当前店铺此刻的生活场景（时段、营业状态、在场街坊与行为）。 */
  currentScene(): string {
    const shop = this.deps.shops.find((s) => s.name === this.currentShop);
    if (!shop) return '';
    const place = Object.entries(WORLD_MODEL.places).find(([, p]) => p.name === shop.name);
    if (!place) return '';
    const scene = sceneAt(WORLD_MODEL, place[0], this.worldMinutes, this.weather, shop.kind);
    return this.settings.lang === 'en' ? scene.en : scene.zh;
  }

  setWorldMinutes(minutes: number): void {
    this.worldMinutes = minutes;
  }

  setCurrentShop(name: string | null): void {
    this.currentShop = name;
  }

  currentShopName(): string | null {
    return this.currentShop;
  }

  visitShop(name: string): void {
    const shop = this.deps.shops.find((s) => s.name === name);
    this.record('visit', name, `走进${name}，在门口停了一会儿。`, `Stepped into ${shop?.en ?? name}.`);
    this.handleEvent({ type: 'visit', target: name });
  }

  /** 每帧（或位置刷新时）调用：选择最近可互动对象并刷新提示。 */
  update(x: number, z: number): void {
    if (this.dialogueCtl.active || this.openKind) {
      this.target = null;
      this.deps.hud.setPrompt(null);
      return;
    }
    let best: Target = null;
    let bestD = 2.3 * 2.3;
    for (const npc of this.npcs) {
      const d = (npc.x - x) ** 2 + (npc.z - z) ** 2;
      if (d < bestD) {
        bestD = d;
        best = { kind: 'npc', npc };
      }
    }
    const item = nearestCollectible(this.collectibles, this.collected, x, z, 1.3);
    if (item) {
      best = { kind: 'item', item };
    }
    this.target = best;
    const lang = this.settings.lang;
    const key = this.deps.getInteractKeyLabel();
    const shopAct = this.currentShop ? interactionFor(this.interactions, this.currentShop) : undefined;
    if (!best) {
      if (shopAct && !this.shopDone(shopAct.id) && this.shopOpenNow()) {
        const title = lang === 'en' ? shopAct.titleEn : shopAct.title;
        this.deps.hud.setPrompt(t(lang, 'hud.prompt.shop', { key, title }));
      } else {
        this.deps.hud.setPrompt(null);
      }
      return;
    }
    if (best.kind === 'npc') {
      const name = lang === 'en' ? best.npc.nameEn : best.npc.name;
      this.deps.hud.setPrompt(t(lang, 'hud.prompt.talk', { key, name }));
    } else {
      const name = lang === 'en' ? best.item.nameEn : best.item.name;
      this.deps.hud.setPrompt(t(lang, 'hud.prompt.pick', { key, name }));
    }
  }

  /** 互动键：拾取最近收集物、与最近街坊交谈，或触发店内小互动。返回是否触发了互动。 */
  interact(): boolean {
    const target = this.target;
    if (!target) {
      const shopAct = interactionFor(this.interactions, this.currentShop);
      if (!shopAct || this.shopDone(shopAct.id) || !this.shopOpenNow()) return false;
      this.shopInteraction = shopAct;
      this.openKind = 'shop';
      this.deps.hud.setPrompt(null);
      this.refreshSheet();
      return true;
    }
    if (target.kind === 'item') {
      const item = target.item;
      this.collected.add(item.id);
      this.deps.applyCollected(item.id, true);
      this.deps.hud.toast(
        t(this.settings.lang, 'toast.collected', { name: this.settings.lang === 'en' ? item.nameEn : item.name })
      );
      this.target = null;
      this.deps.hud.setPrompt(null);
      this.record(
        'collect',
        item.id,
        `拾起了${item.name}，把它放进口袋。`,
        `Picked up ${item.nameEn} and tucked it away.`
      );
      this.handleEvent({ type: 'collect', target: item.id });
      this.deps.persist();
      return true;
    }
    this.openDialogue(target.npc);
    return true;
  }

  openDialogue(npc: NpcDef): void {
    this.openKind = 'dialogue';
    this.dialogueCtl.open(npc);
  }

  // ---- 面板 ----

  open(kind: 'map' | 'help' | 'quests' | 'settings' | 'journal'): void {
    this.openKind = kind;
    this.rebinding = null;
    this.refreshSheet();
  }
  onSheetClosed(): void {
    if (this.openKind === 'dialogue') this.dialogueCtl.dismiss();
    this.shopInteraction = null;
    this.openKind = null;
    this.rebinding = null;
  }

  refreshSheet(): void {
    const kind = this.openKind;
    if (!kind) return;
    if (kind === 'dialogue') {
      this.dialogueCtl.render();
      return;
    }
    const lang = this.settings.lang;
    let html: string;
    if (kind === 'map')
      html = mapSheetHtml(this.deps.shops, { lang, night: this.deps.getNight(), weather: this.weather });
    else if (kind === 'help') html = helpSheetHtml(lang, this.settings.bindings);
    else if (kind === 'quests')
      html = questsSheetHtml(this.definitions, this.log, this.achievements, lang, this.journal.entries);
    else if (kind === 'journal') html = journalSheetHtml(this.journal.entries, this.journal.familiarity, lang);
    else if (kind === 'shop' && this.shopInteraction)
      html = shopSheetHtml(
        this.shopInteraction,
        this.shopDone(this.shopInteraction.id),
        lang,
        this.shopOpenNow(),
        this.currentScene()
      );
    else html = settingsSheetHtml(this.settings, this.rebinding, lang);
    showSheet(kind, html, lang);
  }

  /** 面板内点击委托：返回 true 表示点击被处理。 */
  onSheetClick(target: HTMLElement): boolean {
    const data = target.dataset;
    if (data.choice !== undefined && this.openKind === 'dialogue') {
      this.dialogueCtl.choose(Number(data.choice));
      return true;
    }
    if (data.shopAction && this.openKind === 'shop' && this.shopInteraction) {
      const act = this.shopInteraction;
      const lang = this.settings.lang;
      this.record(
        'shop',
        act.id,
        `${act.shop}：${act.title}。${act.result}`,
        `${act.shop}: ${act.titleEn}. ${act.resultEn}`
      );
      this.deps.hud.toast(t(lang, 'shop.done'));
      this.refreshSheet();
      return true;
    }
    if (data.accept) {
      const next = startQuest(this.log, this.definitions, data.accept);
      if (next !== this.log) {
        this.log = next;
        this.deps.persist();
        this.refreshSheet();
      }
      return true;
    }
    if (data.rebind && this.openKind === 'settings') {
      this.rebinding = data.rebind as Action;
      this.refreshSheet();
      return true;
    }
    if (data.resetBindings !== undefined && this.openKind === 'settings') {
      this.updateSettings({ bindings: { ...DEFAULT_BINDINGS } });
      return true;
    }
    return false;
  }

  onSheetInput(target: HTMLInputElement | HTMLSelectElement): void {
    if (this.openKind !== 'settings') return;
    const data = target.dataset;
    if (data.volume !== undefined) {
      this.updateSettings({ volume: Number(target.value) }, true);
      return;
    }
    if (data.sensitivity !== undefined) {
      this.updateSettings({ lookSensitivity: Number(target.value) }, true);
      return;
    }
    if (data.lang !== undefined) {
      this.setLanguage(target.value === 'en' ? 'en' : 'zh');
      return;
    }
    if (data.toggle) {
      const key = data.toggle as 'muted' | 'reduceMotion' | 'highContrast' | 'subtitles';
      if (key in this.settings)
        this.updateSettings({ [key]: (target as HTMLInputElement).checked } as Partial<Settings>);
    }
  }

  updateSettings(patch: Partial<Settings>, quiet = false): void {
    const prev = this.settings;
    const next = normalizeSettings({ ...prev, ...patch });
    this.settings = next;
    this.deps.applySettings(next, prev);
    this.checkAchievements();
    this.deps.persist();
    if (!quiet) this.refreshSheet();
  }

  setLanguage(lang: Lang): void {
    const prev = this.settings;
    if (prev.lang === lang) return;
    this.settings = normalizeSettings({ ...prev, lang });
    this.deps.applyLanguage(lang);
    this.deps.applySettings(this.settings, prev);
    this.deps.hud.toast(t(lang, lang === 'en' ? 'toast.lang.en' : 'toast.lang.zh'));
    this.checkAchievements();
    this.deps.persist();
    this.refreshSheet();
  }

  toggleLanguage(): void {
    this.setLanguage(this.settings.lang === 'en' ? 'zh' : 'en');
  }

  beginRebind(action: Action): void {
    this.rebinding = action;
    this.refreshSheet();
  }

  /** 在改键等待状态时捕获下一个键并完成改绑；返回是否消费了该按键。 */
  captureRebind(code: string): boolean {
    const action = this.rebinding;
    if (!action) return false;
    if (code === 'Escape') {
      this.rebinding = null;
      this.refreshSheet();
      return true;
    }
    const prev = this.settings;
    const next = normalizeSettings({ ...prev, bindings: rebind(prev.bindings, action, code) });
    this.settings = next;
    this.rebinding = null;
    this.deps.applySettings(next, prev);
    this.deps.hud.toast(t(next.lang, 'toast.rebound', { action, key: keyLabel(code) }));
    this.deps.persist();
    this.refreshSheet();
    return true;
  }

  isRebinding(): boolean {
    return this.rebinding !== null;
  }

  toggleWeather(): void {
    this.weather = nextWeather(this.weather);
    this.deps.applyWeather(this.weather);
    this.deps.hud.toast(t(this.settings.lang, this.weather === 'rain' ? 'toast.weather.rain' : 'toast.weather.clear'));
    this.checkAchievements();
    this.deps.persist();
    if (this.openKind === 'map') this.refreshSheet();
  }
}
