import { describe, expect, it } from 'vitest';
import {
  WORLD_MODEL,
  blockCovers,
  npcDefsFromWorld,
  parseWorldModel,
  periodFor,
  periodLabel,
  PERIODS,
  scheduleAt,
  worldMinutesLabel,
} from '../../src/core/worldModel';
import type { WorldModel } from '../../src/core/worldModel';

function baseModel(): Record<string, unknown> {
  return {
    schemaVersion: 1,
    places: {
      street: { name: '主街', nameEn: 'Main Street', x: 0, z: 0, kind: 'street' },
      cafe: { name: '咖啡', nameEn: 'Cafe', x: -8, z: 0, kind: 'shop' },
      home: { name: '家', nameEn: 'Home', x: 8, z: 0, kind: 'home' },
    },
    npcs: [
      {
        id: 'mina',
        name: '米娜',
        nameEn: 'Mina',
        role: '咖啡师',
        roleEn: 'Barista',
        home: 'home',
        schedule: [
          { start: '08:00', end: '18:00', place: 'cafe', behavior: 'serve' },
          { start: '18:00', end: '08:00', place: 'home', behavior: 'rest' },
        ],
        lines: {
          morning: ['早上好', 'Morning'],
          day: ['午后好', 'Afternoon'],
          evening: ['傍晚好', 'Evening'],
          night: ['夜里好', 'Night'],
        },
        notes: [['备注一', 'Note one']],
      },
    ],
    relations: [{ from: 'mina', to: 'mina', kind: 'self', familiarity: 0.5 }],
  };
}

describe('E2 世界模型契约', () => {
  it('真实数据通过解析：18 个地点、12 位街坊与关系', () => {
    const result = parseWorldModel(JSON.parse(JSON.stringify(baseModel())));
    expect(result.errors).toEqual([]);
    expect(Object.keys(WORLD_MODEL.places).length).toBe(18);
    expect(WORLD_MODEL.npcs.length).toBe(12);
    expect(WORLD_MODEL.relations.length).toBeGreaterThan(0);
    expect(PERIODS).toEqual(['morning', 'day', 'evening', 'night']);
  });

  it('periodFor 按四段边界与跨日取模', () => {
    expect(periodFor(5 * 60)).toBe('morning');
    expect(periodFor(10 * 60 + 59)).toBe('morning');
    expect(periodFor(11 * 60)).toBe('day');
    expect(periodFor(17 * 60)).toBe('evening');
    expect(periodFor(21 * 60)).toBe('night');
    expect(periodFor(24 * 60 + 30)).toBe('night');
    expect(periodFor(-60)).toBe('night');
  });

  it('periodLabel 输出中英标签', () => {
    expect(periodLabel('morning', 'zh')).toBe('清晨');
    expect(periodLabel('day', 'en')).toBe('Afternoon');
    expect(periodLabel('evening', 'en')).toBe('Evening');
    expect(periodLabel('night', 'zh')).toBe('夜里');
  });

  it('blockCovers 支持普通区间、跨午夜、相等与非法时钟', () => {
    const day = { start: '08:00', end: '18:00', place: 'cafe', behavior: 'serve' };
    expect(blockCovers(day, 8 * 60)).toBe(true);
    expect(blockCovers(day, 18 * 60)).toBe(false);
    const night = { start: '21:00', end: '05:00', place: 'home', behavior: 'rest' };
    expect(blockCovers(night, 22 * 60)).toBe(true);
    expect(blockCovers(night, 4 * 60)).toBe(true);
    expect(blockCovers(night, 12 * 60)).toBe(false);
    expect(blockCovers({ ...day, end: '08:00' }, 12 * 60)).toBe(true);
    expect(blockCovers({ ...day, start: '25:00' }, 12 * 60)).toBe(false);
    expect(blockCovers({ ...day, end: '08:60' }, 12 * 60)).toBe(false);
  });

  it('scheduleAt 命中、未知地点回退与空作息兜底', () => {
    const model = parseWorldModel(baseModel()).model;
    const npc = model.npcs[0]!;
    expect(scheduleAt(npc, 9 * 60, model).place).toBe('cafe');
    expect(scheduleAt(npc, 22 * 60, model).place).toBe('home');
    const missingPlace = {
      ...npc,
      schedule: [{ start: '00:00', end: '24:00', place: 'nowhere', behavior: 'x' }],
    };
    expect(scheduleAt(missingPlace, 60, model)).toBe(missingPlace.schedule[0]);
    const noSchedule = { ...npc, schedule: [] };
    expect(scheduleAt(noSchedule, 60, model)).toEqual({
      start: '00:00',
      end: '24:00',
      place: 'home',
      behavior: 'rest',
    });
  });

  it('npcDefsFromWorld 输出对话兼容清单与时钟标签', () => {
    const model = parseWorldModel(baseModel()).model;
    const defs = npcDefsFromWorld(model, 9 * 60);
    expect(defs[0]).toMatchObject({ id: 'mina', x: -8, z: 0, dialogue: 'mina' });
    expect(worldMinutesLabel(9 * 60 + 5)).toBe('09:05');
  });

  it('解析错误：根值、版本与地点', () => {
    expect(parseWorldModel(null).errors).toContain('world_model: expected object');
    const wrongVersion = { ...baseModel(), schemaVersion: 2 };
    expect(parseWorldModel(wrongVersion).errors).toContain('world_model.schemaVersion: expected 1');
    const badPlaces = { ...baseModel(), places: [] };
    expect(parseWorldModel(badPlaces).errors).toContain('world_model.places: expected object');
    const badPlace = baseModel();
    (badPlace.places as Record<string, unknown>).bad = { name: 'x', nameEn: 'x', x: 0, z: 0, kind: 'other' };
    expect(parseWorldModel(badPlace).errors.join()).toContain('world_model.places.bad: bad place');
  });

  it('解析错误：NPC、重复 id、未知 home、坏时间块、未知地点', () => {
    const noNpcs = { ...baseModel(), npcs: {} };
    expect(parseWorldModel(noNpcs).errors).toContain('world_model.npcs: expected array');

    const badNpc = baseModel();
    (badNpc.npcs as unknown[]).push({ id: 'bad' });
    expect(parseWorldModel(badNpc).errors.join()).toContain('world_model.npcs[1]: bad npc');

    const dup = baseModel();
    const npc = (dup.npcs as Record<string, unknown>[])[0]!;
    (dup.npcs as unknown[]).push({ ...npc });
    expect(parseWorldModel(dup).errors.join()).toContain('duplicate id mina');

    const unknownHome = baseModel();
    ((unknownHome.npcs as Record<string, unknown>[])[0] as Record<string, unknown>).home = 'void';
    expect(parseWorldModel(unknownHome).errors.join()).toContain('unknown home void');

    const badBlock = baseModel();
    const first = (badBlock.npcs as Record<string, unknown>[])[0] as Record<string, unknown>;
    first.house = 'unused';
    (first.schedule as unknown[]).push({ start: '25:00', end: '26:00', place: 'cafe', behavior: 'x' });
    expect(parseWorldModel(badBlock).errors.join()).toContain('bad block');

    const unknownPlace = baseModel();
    const first2 = (unknownPlace.npcs as Record<string, unknown>[])[0] as Record<string, unknown>;
    first2.schedule = [{ start: '00:00', end: '23:59', place: 'void', behavior: 'x' }];
    expect(parseWorldModel(unknownPlace).errors.join()).toContain('unknown place');
  });

  it('解析错误：四时段台词、备注与关系', () => {
    const badLines = baseModel();
    const first = (badLines.npcs as Record<string, unknown>[])[0] as Record<string, unknown>;
    first.lines = { morning: ['only one'], day: ['a', 'b'], evening: ['a', 'b'], night: ['a', 'b'] };
    expect(parseWorldModel(badLines).errors.join()).toContain('lines.morning: expected [zh, en]');

    const badNotes = baseModel();
    const first2 = (badNotes.npcs as Record<string, unknown>[])[0] as Record<string, unknown>;
    first2.notes = [['one']];
    expect(parseWorldModel(badNotes).errors.join()).toContain('notes[0]: expected [zh, en]');

    const noRelations = { ...baseModel(), relations: {} };
    expect(parseWorldModel(noRelations).errors).toContain('world_model.relations: expected array');

    const badRelation = baseModel();
    (badRelation.relations as unknown[]).push({ from: 'mina' });
    expect(parseWorldModel(badRelation).errors.join()).toContain('world_model.relations[1]: bad relation');

    const unknownRelation = baseModel();
    (unknownRelation.relations as unknown[]).push({
      from: 'mina',
      to: 'ghost',
      kind: 'friend',
      familiarity: 1,
    });
    expect(parseWorldModel(unknownRelation).errors.join()).toContain('world_model.relations[1]: unknown npc');
  });

  it('greetings 可选字段：合法解析，坏条目报错', () => {
    const withGreetings = baseModel();
    const npc = (withGreetings.npcs as Record<string, unknown>[])[0]!;
    npc.greetings = { acquaintance: ['又见面了', 'Again'], familiar: ['老熟人', 'Old friend'] };
    const ok = parseWorldModel(withGreetings);
    expect(ok.errors).toEqual([]);
    expect(ok.model.npcs[0]!.greetings).toEqual({
      acquaintance: ['又见面了', 'Again'],
      familiar: ['老熟人', 'Old friend'],
    });

    const bad = baseModel();
    const badNpc = (bad.npcs as Record<string, unknown>[])[0]!;
    badNpc.greetings = { acquaintance: ['only one'], familiar: ['a', 'b'] };
    expect(parseWorldModel(bad).errors.join()).toContain('greetings.acquaintance: expected [zh, en]');
  });

  it('真实世界模型覆盖全部作息时间块', () => {
    const model: WorldModel = WORLD_MODEL;
    for (const npc of model.npcs) {
      for (const hour of [0, 6, 10, 11, 14, 17, 20, 21, 23]) {
        const block = scheduleAt(npc, hour * 60, model);
        expect(model.places[block.place], `${npc.id}@${hour}`).toBeDefined();
      }
    }
  });
});
