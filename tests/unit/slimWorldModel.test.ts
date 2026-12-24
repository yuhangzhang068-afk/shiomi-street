import { describe, expect, it } from 'vitest';
import raw from '../../src/core/data/world_model.json';
import { slimWorldModel } from '../../src/core/slimWorldModel';
import { parseWorldModel } from '../../src/core/worldModel';

describe('打包瘦身后的世界模型', () => {
  it('解析无错，地点、作息与关系与原文件一致，台词清空', () => {
    const full = parseWorldModel(raw);
    const slim = parseWorldModel(slimWorldModel(raw));
    expect(slim.errors).toEqual([]);
    expect(slim.model.places).toEqual(full.model.places);
    expect(slim.model.relations).toEqual(full.model.relations);
    expect(slim.model.npcs.map((n) => n.schedule)).toEqual(full.model.npcs.map((n) => n.schedule));
    expect(slim.model.npcs.every((n) => n.notes.length === 0 && !n.greetings)).toBe(true);
  });
});
