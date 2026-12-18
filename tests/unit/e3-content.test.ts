import { describe, expect, it } from 'vitest';
import {
  buildChatTree,
  createFakeProvider,
  DEFAULT_AI_CONFIG,
  replyWithRules,
  worldNpcById,
} from '../../src/core/chat';
import type { AiPrompt } from '../../src/core/chat';
import rawInteractions from '../../src/core/data/shop_interactions.json';
import {
  addJournalEntry,
  bumpFamiliarity,
  defaultJournal,
  FAMILIARITY_MAX,
  familiarityOf,
  JOURNAL_KEY,
  JOURNAL_LIMIT,
  normalizeJournal,
  readJournal,
  writeJournal,
} from '../../src/core/journal';
import { clampSensitivity, defaultSettings, normalizeSettings } from '../../src/core/settings';
import { interactionFor, parseShopInteractions, shopInteractionCount } from '../../src/core/shopInteract';
import { PERIODS, WORLD_MODEL } from '../../src/core/worldModel';
import { shops as catalogShops } from '../../src/world/catalog';
import type { StorageLike } from '../../src/core/save';

class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  fail = false;
  getItem(key: string): string | null {
    if (this.fail) throw new Error('blocked');
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    if (this.fail) throw new Error('quota');
    this.data.set(key, value);
  }
  removeItem(key: string): void {
    this.data.delete(key);
  }
}

describe('E2.4 足迹日记', () => {
  it('默认日记为空，归一化过滤损坏条目', () => {
    expect(defaultJournal()).toEqual({ entries: [], familiarity: {} });
    expect(normalizeJournal(null)).toEqual(defaultJournal());
    const data = normalizeJournal({
      entries: [
        { id: 'a', at: 1, kind: 'visit', zh: '到访', en: 'Visit' },
        { id: 'b', at: NaN, kind: 'visit', zh: 'x', en: 'x' },
        { id: 'c', at: 2, kind: 'weird', zh: 'x', en: 'x' },
        { id: 'd', at: 3, kind: 'talk', zh: 7, en: 'x' },
      ],
      familiarity: { mina: 99, sho: -3, bad: 'x', nan: NaN },
    });
    expect(data.entries.map((e) => e.id)).toEqual(['a']);
    expect(data.familiarity).toEqual({ mina: 3, sho: 0 });
  });

  it('追加日记去重、最新在前并截断上限', () => {
    let data = defaultJournal();
    data = addJournalEntry(data, { id: 'one', at: 1, kind: 'visit', zh: '一', en: 'one' });
    const again = addJournalEntry(data, { id: 'one', at: 2, kind: 'visit', zh: '一', en: 'one' });
    expect(again).toBe(data);
    for (let i = 0; i < JOURNAL_LIMIT + 5; i++) {
      data = addJournalEntry(data, { id: `e${i}`, at: i, kind: 'shop', zh: '事', en: 'thing' });
    }
    expect(data.entries.length).toBe(JOURNAL_LIMIT);
    expect(data.entries[0]!.id).toBe(`e${JOURNAL_LIMIT + 4}`);
  });

  it('熟悉度递增直到上限，达到上限后不再变化', () => {
    let data = defaultJournal();
    expect(familiarityOf(data, 'mina')).toBe(0);
    data = bumpFamiliarity(data, 'mina');
    expect(familiarityOf(data, 'mina')).toBe(1);
    data = bumpFamiliarity(data, 'mina');
    data = bumpFamiliarity(data, 'mina');
    expect(familiarityOf(data, 'mina')).toBe(FAMILIARITY_MAX);
    const capped = bumpFamiliarity(data, 'mina');
    expect(capped).toBe(data);
  });

  it('读写 localStorage 键，损坏 JSON 与异常静默降级', () => {
    const storage = new MemoryStorage();
    expect(readJournal(null)).toEqual(defaultJournal());
    expect(readJournal(storage)).toEqual(defaultJournal());
    const data = addJournalEntry(defaultJournal(), {
      id: 'one',
      at: 1,
      kind: 'talk',
      zh: '聊天',
      en: 'Chat',
    });
    writeJournal(storage, data);
    expect(storage.data.has(JOURNAL_KEY)).toBe(true);
    expect(readJournal(storage).entries[0]?.id).toBe('one');
    storage.data.set(JOURNAL_KEY, '{broken');
    expect(readJournal(storage)).toEqual(defaultJournal());
    storage.fail = true;
    expect(readJournal(storage)).toEqual(defaultJournal());
    expect(() => writeJournal(storage, data)).not.toThrow();
  });
});

describe('E3.2 / E3.4 对话与 AI 假提供者', () => {
  it('默认关闭 AI，规则模式与假提供者都只输出规则台词', () => {
    expect(DEFAULT_AI_CONFIG.enabled).toBe(false);
    const prompt: AiPrompt = {
      npcId: 'mina',
      npcName: '米娜',
      period: 'evening',
      familiarity: 0,
      line: '傍晚好。',
    };
    expect(replyWithRules(prompt)).toEqual({ text: '傍晚好。', source: 'rules' });
    const provider = createFakeProvider();
    expect(provider.network).toBe(false);
    expect(replyWithRules(prompt, { enabled: true }, provider).source).toBe('fake');
    expect(replyWithRules(prompt, { enabled: true }, provider).text).toContain('傍晚好。');
    expect(provider.generate({ ...prompt, familiarity: 1 })).toContain('（点头）');
    expect(provider.generate({ ...prompt, familiarity: 2 })).toContain('（熟悉）');
  });

  it('对话树随时段与熟悉度变化，且所有跳转目标有效', () => {
    const npc = worldNpcById(WORLD_MODEL, 'mina')!;
    const lines = new Set<string>();
    for (const hour of [6, 12, 18, 22]) {
      const tree = buildChatTree({ worldNpc: npc, minutesOfDay: hour * 60, familiarity: 0 });
      lines.add(tree.nodes[tree.start]!.text);
      expect(tree.start in tree.nodes).toBe(true);
      for (const node of Object.values(tree.nodes)) {
        for (const choice of node.choices) {
          if (choice.next) expect(choice.next in tree.nodes, `${tree.start}->${choice.next}`).toBe(true);
        }
      }
    }
    expect(lines.size).toBe(4);

    const stranger = buildChatTree({ worldNpc: npc, minutesOfDay: 18 * 60, familiarity: 0 });
    expect(stranger.nodes.root!.choices.map((c) => c.next)).toContain('intro');
    expect(stranger.nodes.root!.choices.map((c) => c.next)).not.toContain('note');

    const familiar = buildChatTree({ worldNpc: npc, minutesOfDay: 18 * 60, familiarity: 1 });
    expect(familiar.nodes.root!.choices.map((c) => c.next)).toContain('note');
    expect(familiar.nodes.note!.text).toBe(npc.notes[0]![0]);

    const closer = buildChatTree({ worldNpc: npc, minutesOfDay: 18 * 60, familiarity: 2 });
    expect(closer.nodes.note!.text).toBe(npc.notes[1]![0]);

    const oldFriend = buildChatTree({ worldNpc: npc, minutesOfDay: 18 * 60, familiarity: 3 });
    expect(oldFriend.nodes.root!.choices.map((c) => c.next)).toContain('friend');
  });

  it('每位街坊按熟悉度与时段提供至少 3 种不同开场台词', () => {
    for (const npc of WORLD_MODEL.npcs) {
      expect(npc.greetings, npc.id).toBeDefined();
      const byFamiliarity = [0, 1, 2].map(
        (familiarity) => buildChatTree({ worldNpc: npc, minutesOfDay: 18 * 60, familiarity }).nodes.root!.text
      );
      expect(new Set(byFamiliarity).size, npc.id).toBeGreaterThanOrEqual(3);
      expect(byFamiliarity[0]).toBe(npc.lines.evening[0]);
      expect(byFamiliarity[1]).toContain(npc.greetings!.acquaintance[0]);
      expect(byFamiliarity[2]).toContain(npc.greetings!.familiar[0]);
      const byPeriod = [6, 12, 18, 22].map(
        (hour) => buildChatTree({ worldNpc: npc, minutesOfDay: hour * 60, familiarity: 0 }).nodes.root!.text
      );
      expect(new Set(byPeriod).size, npc.id).toBe(4);
      const friendlyByPeriod = [6, 12, 18, 22].map(
        (hour) => buildChatTree({ worldNpc: npc, minutesOfDay: hour * 60, familiarity: 2 }).nodes.root!.text
      );
      expect(new Set(friendlyByPeriod).size, npc.id).toBe(4);
    }
  });

  it('交付选项携带 deliver 事件，默认树包含至少 3 个节点', () => {
    const npc = worldNpcById(WORLD_MODEL, 'kaito')!;
    const tree = buildChatTree({
      worldNpc: npc,
      minutesOfDay: 9 * 60,
      familiarity: 0,
      deliver: { label: '交给他', target: 'street-postcard' },
    });
    const deliver = tree.nodes.root!.choices.find((c) => c.event?.type === 'deliver');
    expect(deliver?.event).toEqual({ type: 'deliver', target: 'street-postcard' });
    expect(Object.keys(tree.nodes).length).toBeGreaterThanOrEqual(3);
    expect(PERIODS.length).toBe(4);
    expect(worldNpcById(WORLD_MODEL, 'ghost')).toBeUndefined();
  });
});

describe('E3.1 店内小互动', () => {
  it('22 家店各有 1 条合法互动', () => {
    const names = catalogShops.map((s) => s.name);
    const result = parseShopInteractions(rawInteractions, names);
    expect(result.errors).toEqual([]);
    expect(result.definitions.length).toBe(22);
    expect(catalogShops.length).toBe(22);
    expect(shopInteractionCount(result.definitions)).toBe(22);
    for (const name of names) expect(result.definitions.some((d) => d.shop === name)).toBe(true);
    expect(interactionFor(result.definitions, names[0]!)).toBeDefined();
    expect(interactionFor(result.definitions, null)).toBeUndefined();
    expect(interactionFor(result.definitions, '不存在')).toBeUndefined();
  });

  it('校验：根结构、坏条目、重复 id/店铺、未知店铺', () => {
    expect(parseShopInteractions(null, []).errors).toContain('shop_interactions: expected { interactions: [] }');
    expect(parseShopInteractions({ interactions: {} }, []).errors).toContain(
      'shop_interactions: expected { interactions: [] }'
    );
    const good = {
      id: 'a',
      shop: '灯里咖啡',
      title: '看',
      titleEn: 'See',
      result: '好',
      resultEn: 'Nice',
    };
    const bad = parseShopInteractions({ interactions: [{ id: 'x' }] }, ['灯里咖啡']);
    expect(bad.errors[0]).toBe('shop_interactions[0]: bad entry');
    const dup = parseShopInteractions({ interactions: [good, { ...good, shop: '别的' }] }, ['灯里咖啡', '别的']);
    expect(dup.errors.join()).toContain('duplicate id a');
    const unknown = parseShopInteractions({ interactions: [{ ...good, id: 'b', shop: '没有' }] }, ['灯里咖啡']);
    expect(unknown.errors.join()).toContain('unknown shop 没有');
    const dupShop = parseShopInteractions({ interactions: [good, { ...good, id: 'b' }] }, ['灯里咖啡']);
    expect(dupShop.errors.join()).toContain('duplicate shop 灯里咖啡');
  });
});

describe('E5.1 设置扩展', () => {
  it('灵敏度默认 1，归一化夹在 0.3–2.5', () => {
    expect(defaultSettings().lookSensitivity).toBe(1);
    expect(clampSensitivity(Number.NaN)).toBe(1);
    expect(clampSensitivity(9)).toBe(2.5);
    expect(clampSensitivity(0)).toBe(0.3);
    expect(normalizeSettings({ lookSensitivity: 1.234 }).lookSensitivity).toBe(1.23);
    expect(normalizeSettings({ lookSensitivity: 'fast' }).lookSensitivity).toBe(1);
    expect(normalizeSettings({ volume: Number.NaN }).volume).toBe(0.7);
  });
});
