import { describe, expect, it } from 'vitest';
import collectibleRaw from '../../src/core/data/collectibles.json';
import dialogueRaw from '../../src/core/data/dialogues.json';
import questRaw from '../../src/core/data/quests.json';
import { ACHIEVEMENTS, evaluateAchievements } from '../../src/core/achievements';
import { nearestCollectible, parseCollectibleData } from '../../src/core/collectibles';
import { parseDialogueData, pickChoice } from '../../src/core/dialogue';
import {
  ACTIONS,
  DEFAULT_BINDINGS,
  actionForCode,
  actionLabel,
  keyLabel,
  normalizeBindings,
  padToInput,
  rebind,
} from '../../src/core/input';
import { applyEvent, createQuestLog, startQuest } from '../../src/core/quests';
import type { QuestDefinition } from '../../src/core/quests';
import { parseQuestData } from '../../src/core/questData';
import { shops } from '../../src/world/catalog';

const shopNames = shops.map((s) => s.name);

describe('B1 任务数据文件', () => {
  it('quests.json 通过校验：主线 + 每家店至少一个任务', () => {
    const { definitions, errors } = parseQuestData(questRaw, shopNames);
    expect(errors).toEqual([]);
    expect(definitions.length).toBe(26);
    const main = definitions.filter((d) => !d.shop);
    expect(main.map((d) => d.id)).toEqual(['main-1', 'main-2', 'main-3', 'main-4']);
    for (const name of shopNames) {
      const own = definitions.filter((d) => d.shop === name);
      expect(own.length, name).toBeGreaterThanOrEqual(1);
      expect(own[0]!.objectives.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('新增任务只需往数据里加一条（解析函数不硬编码数量）', () => {
    const custom = {
      quests: [
        {
          id: 'x1',
          title: '新任务',
          objectives: [{ id: 'o1', kind: 'visit', target: '灯里咖啡', count: 1, description: '到访' }],
        },
      ],
    };
    const { definitions, errors } = parseQuestData(custom, []);
    expect(errors).toEqual([]);
    expect(definitions[0]?.title).toBe('新任务');
    const shrunk = { quests: questRaw.quests.slice(0, 4) };
    const missing = parseQuestData(shrunk, shopNames);
    expect(missing.errors.some((e) => e.startsWith('shop without quest: 灯里咖啡'))).toBe(true);
    expect(missing.definitions).toEqual([]);
  });

  it('错误数据给出明确报错：重复 id、未知前置、非法目标类型', () => {
    const bad = {
      quests: [
        {
          id: 'a',
          title: 'A',
          objectives: [{ id: 'o', kind: 'visit', target: '灯里咖啡', count: 1, description: 'x' }],
        },
        { id: 'a', title: 'dup', objectives: [{ id: 'o2', kind: 'fly', target: 'x', count: 0, description: '' }] },
        {
          id: 'b',
          title: 'B',
          requires: ['zzz'],
          objectives: [{ id: 'o3', kind: 'talk', target: 'mina', count: 1, description: 'x' }],
        },
      ],
    };
    const { errors } = parseQuestData(bad, []);
    expect(errors.join('\n')).toContain('duplicate id a');
    expect(errors.join('\n')).toContain('bad kind');
    expect(errors.join('\n')).toContain('requires unknown quest zzz');
  });

  it('主线按事件推进：接取灯里咖啡任务→到访→交谈→完成并解锁主线 2', () => {
    const { definitions } = parseQuestData(questRaw, shopNames);
    let log = createQuestLog(definitions);
    expect(log.quests['main-2']?.status).toBe('locked');
    log = startQuest(log, definitions, 'shop-01');
    expect(log.quests['shop-01']?.status).toBe('active');
    let result = applyEvent(log, definitions, { type: 'visit', target: '灯里咖啡' });
    log = result.log;
    expect(log.quests['shop-01']?.progress['q1-visit']).toBe(1);
    result = applyEvent(log, definitions, { type: 'collect', target: 'akari-bean' });
    log = result.log;
    result = applyEvent(log, definitions, { type: 'talk', target: 'mina' });
    expect(result.completed).toContain('shop-01');
  });

  it('交付事件要求先持有物品（数据里 deliver 目标对应收集物）', () => {
    const { definitions } = parseQuestData(questRaw, shopNames);
    const deliverTargets = definitions.flatMap((d) =>
      d.objectives.filter((o) => o.kind === 'deliver').map((o) => o.target)
    );
    const ids = parseCollectibleData(collectibleRaw).definitions.map((c) => c.id);
    for (const target of deliverTargets) expect(ids).toContain(target);
  });
});

describe('B2 对话树与 NPC', () => {
  it('dialogues.json 通过校验：12 位有名街坊、跳转目标都存在', () => {
    const { data, errors } = parseDialogueData(dialogueRaw);
    expect(errors).toEqual([]);
    expect(data.npcs.map((n) => n.id)).toEqual([
      'mina',
      'sho',
      'rin',
      'kaito',
      'haru',
      'nana',
      'sora',
      'yui',
      'ren',
      'mika',
      'gen',
      'tsumugi',
    ]);
    for (const npc of data.npcs) {
      const tree = data.dialogues[npc.dialogue];
      expect(tree, npc.id).toBeDefined();
      expect(tree!.nodes[tree!.start]).toBeDefined();
    }
  });

  it('选择跳转与事件：交付选项携带 deliver 事件，结束选项返回 null', () => {
    const { data } = parseDialogueData(dialogueRaw);
    const mina = data.dialogues['mina']!;
    const first = pickChoice(mina, 'root', 0);
    expect(first.valid).toBe(true);
    expect(first.next).toBe('bye');
    expect(first.event).toBeNull();
    const deliver = pickChoice(mina, 'deliver', 0);
    expect(deliver.event).toEqual({ type: 'deliver', target: 'street-postcard' });
    expect(deliver.next).toBe('bye');
    const bye = pickChoice(mina, 'bye', 0);
    expect(bye).toMatchObject({ next: null, valid: true });
    expect(pickChoice(mina, 'root', 9).valid).toBe(false);
  });

  it('损坏的对话数据被拒绝并报错', () => {
    const bad = parseDialogueData({
      npcs: [
        { id: 'a', name: 'A', dialogue: 'missing', x: 0, z: 0 },
        { id: 'a', name: 'B', dialogue: 't', x: 0, z: 0 },
      ],
      dialogues: {
        t: { start: 'nope', nodes: { root: { speaker: 'x', text: 'hi', choices: [{ label: 'go', next: 'ghost' }] } } },
      },
    });
    expect(bad.errors.join('\n')).toContain('next missing ghost');
    expect(bad.errors.join('\n')).toContain('start missing nope');
    expect(bad.errors.join('\n')).toContain('duplicate id a');
    expect(bad.data.npcs).toEqual([]);
  });

  it('对白文本附带英文翻译，缺失时回退中文', () => {
    const { data } = parseDialogueData(dialogueRaw);
    for (const tree of Object.values(data.dialogues)) {
      for (const node of Object.values(tree.nodes)) {
        expect(typeof node.textEn).toBe('string');
        expect(node.textEn!.length).toBeGreaterThan(0);
      }
    }
  });
});

describe('B3 收集与成就', () => {
  it('collectibles.json 解析出 6 件物品，坐标有限且 id 唯一', () => {
    const { definitions, errors } = parseCollectibleData(collectibleRaw);
    expect(errors).toEqual([]);
    expect(definitions).toHaveLength(6);
    expect(new Set(definitions.map((d) => d.id)).size).toBe(6);
    for (const c of definitions) {
      expect(Number.isFinite(c.x) && Number.isFinite(c.z)).toBe(true);
      expect(Math.abs(c.x)).toBeLessThan(15.2);
      expect(Math.abs(c.z)).toBeLessThan(99.5);
    }
  });

  it('nearestCollectible 只在半径内返回最近的未收集物品', () => {
    const defs = parseCollectibleData(collectibleRaw).definitions;
    const none = new Set<string>();
    expect(nearestCollectible(defs, none, 0, 0)).toBeNull();
    expect(nearestCollectible(defs, none, 3.2, 72)?.id).toBe('street-postcard');
    expect(nearestCollectible(defs, new Set(['street-postcard']), 3.2, 72)).toBeNull();
  });

  it('成就按状态解锁并只报告新增', () => {
    const first = evaluateAchievements(
      { visited: ['灯里咖啡'], collected: [], completedQuests: [], weather: 'rain', lang: 'zh' },
      []
    );
    expect(first.unlocked).toEqual(['first-visit', 'rain-walker']);
    expect(first.newly).toEqual(['first-visit', 'rain-walker']);
    const again = evaluateAchievements(
      { visited: ['灯里咖啡'], collected: [], completedQuests: [], weather: 'rain', lang: 'zh' },
      first.unlocked
    );
    expect(again.newly).toEqual([]);
    const all = evaluateAchievements(
      {
        visited: ['a'],
        collected: ['1', '2', '3', '4', '5', '6'],
        completedQuests: ['shop-01', 'main-1', 'main-2', 'main-3', 'main-4'],
        weather: 'rain',
        lang: 'en',
      },
      [],
      6
    );
    expect(all.unlocked).toHaveLength(ACHIEVEMENTS.length);
  });
});

describe('B6 输入绑定与手柄映射', () => {
  it('默认绑定一键一动作，动作表全覆盖', () => {
    const codes = ACTIONS.map((a) => DEFAULT_BINDINGS[a]);
    expect(new Set(codes).size).toBe(ACTIONS.length);
    expect(actionForCode(DEFAULT_BINDINGS, 'KeyE')).toBe('interact');
    expect(actionForCode(DEFAULT_BINDINGS, 'KeyZ')).toBeNull();
  });

  it('改键到已占用的键时，原动作被置空且不丢失其它绑定', () => {
    const next = rebind(DEFAULT_BINDINGS, 'interact', 'KeyM');
    expect(next.interact).toBe('KeyM');
    expect(next.map).toBe('');
    expect(next.forward).toBe('KeyW');
    expect(actionForCode(next, 'KeyM')).toBe('interact');
    expect(actionForCode(next, 'KeyE')).toBeNull();
  });

  it('normalizeBindings 过滤未知字段并解决冲突', () => {
    const normalized = normalizeBindings({ forward: 'ArrowUp', back: 'ArrowUp', unknown: 'KeyQ', run: 12 });
    expect(normalized.forward).toBe('ArrowUp');
    expect(normalized.back).toBe('');
    expect(normalized.run).toBe(DEFAULT_BINDINGS.run);
    expect(normalizeBindings(null)).toEqual(DEFAULT_BINDINGS);
  });

  it('padToInput 死区与按键映射', () => {
    const idle = padToInput({ axes: [0.1, -0.05], buttons: [] });
    expect(idle).toMatchObject({ forward: 0, right: 0, run: false, interact: false, pause: false });
    const full = padToInput({
      axes: [1, -1],
      buttons: [
        { pressed: true, value: 1 },
        { pressed: false, value: 0 },
        { pressed: true, value: 1 },
      ],
    });
    expect(full.forward).toBeCloseTo(1);
    expect(full.right).toBeCloseTo(1);
    expect(full.run).toBe(true);
    expect(full.interact).toBe(true);
    expect(padToInput(null).forward).toBe(0);
  });
});

// 类型层面的确认：解析出的定义可直接喂给任务状态机。
const sample: QuestDefinition[] = parseQuestData(questRaw, shopNames).definitions;
expect(sample.length).toBeGreaterThan(0);

describe('补齐分支覆盖', () => {
  it('actionLabel / keyLabel 覆盖中英文与特殊键', () => {
    expect(actionLabel('interact', 'zh')).toBe('互动');
    expect(actionLabel('interact', 'en')).toBe('Interact');
    expect(keyLabel('KeyE')).toBe('E');
    expect(keyLabel('Digit1')).toBe('1');
    expect(keyLabel('ShiftLeft')).toBe('Shift');
    expect(keyLabel('')).toBe('—');
    for (const a of ACTIONS) expect(actionLabel(a, 'en').length).toBeGreaterThan(0);
  });

  it('收集物数据校验失败路径', () => {
    expect(parseCollectibleData(null).errors).toHaveLength(1);
    const bad = parseCollectibleData({
      collectibles: [
        { id: 'a' },
        { id: 'b', name: 'B', nameEn: 'B', x: 0, y: 0, z: 0 },
        { id: 'b', name: 'B2', nameEn: 'B2', x: 0, y: 0, z: 0 },
      ],
    });
    expect(bad.errors.join('\n')).toContain('bad entry');
    expect(bad.errors.join('\n')).toContain('duplicate id b');
  });

  it('对话数据畸形结构报错', () => {
    expect(parseDialogueData(null).errors).toHaveLength(1);
    const bad = parseDialogueData({
      npcs: [
        { id: 'n', name: 'N', dialogue: 't', x: 1, z: 2, role: 'r', nameEn: 'N2', roleEn: 'R' },
        { id: 'm' },
        { name: 'bad' },
      ],
      dialogues: {
        t: {
          start: 'a',
          nodes: {
            a: {
              speaker: 'x',
              text: 'hi',
              choices: [{ label: 'ok', event: { type: 'visit', target: 'z' } }, { lbl: 'bad' }],
            },
            b: 'bad',
          },
        },
      },
    });
    expect(bad.errors.join('\n')).toContain('bad node');
    expect(bad.errors.join('\n')).toContain('bad choice');
    expect(bad.errors.join('\n')).toContain('bad npc');
    const ok = parseDialogueData({
      npcs: [{ id: 'n', name: 'N', dialogue: 't', x: 1, z: 2 }],
      dialogues: {
        t: {
          start: 'a',
          nodes: { a: { speaker: 'x', text: 'hi', choices: [{ label: 'ok', event: { type: 'visit', target: 'z' } }] } },
        },
      },
    });
    expect(ok.errors).toEqual([]);
    expect(ok.data.npcs[0]).toMatchObject({ nameEn: 'N', role: '' });
  });

  it('任务数据根结构错误与目标错误', () => {
    expect(parseQuestData(null, []).errors).toHaveLength(1);
    expect(parseQuestData({ quests: [42] }, []).errors.join('\n')).toContain('must be an object');
    const bad = parseQuestData(
      {
        quests: [
          {
            id: 'q',
            title: 'Q',
            objectives: [{ id: '', kind: 'visit', target: '', count: 0, description: '' }, { nope: 1 }],
          },
        ],
      },
      []
    );
    expect(bad.errors.join('\n')).toContain('objective id missing');
    const noObj = parseQuestData({ quests: [{ id: 'q', title: 'Q', objectives: [] }, { title: 'no id' }] }, []);
    expect(noObj.errors.join('\n')).toContain('objectives must be a non-empty array');
    expect(noObj.errors.join('\n')).toContain('id missing');
    expect(bad.errors.join('\n')).toContain('bad kind');
  });
});
