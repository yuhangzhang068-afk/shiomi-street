import { describe, expect, it } from 'vitest';
import notesRaw from '../../src/core/data/shop_notes.json';
import { shops } from '../../src/world/catalog';
import { distinctNoteCount, familiarityTier, noteFor, noteKey, parseShopNotes } from '../../src/core/shopNotes';

const names = shops.map((s) => s.name);

describe('shopNotes 店主留言', () => {
  it('22 家店全部通过校验，每家至少 3 种不同留言', () => {
    const { notes, errors } = parseShopNotes(notesRaw, names);
    expect(errors).toEqual([]);
    expect(notes).toHaveLength(22);
    for (const note of notes) expect(distinctNoteCount(note), note.shop).toBeGreaterThanOrEqual(3);
  });

  it('留言随熟悉度与时段变化：同一家店 3 档熟悉度 × 4 时段', () => {
    const { notes } = parseShopNotes(notesRaw, names);
    const shop = '灯里咖啡';
    const lines = new Set<string>();
    for (const minutes of [7 * 60, 13 * 60, 18 * 60 + 40, 23 * 60]) {
      for (const fam of [0, 1, 2]) lines.add(noteFor(notes, shop, minutes, fam));
    }
    expect(lines.size).toBe(12);
    expect(noteFor(notes, shop, 18 * 60 + 40, 0)).toContain('灯里咖啡');
    expect(noteFor(notes, shop, 18 * 60 + 40, 1)).not.toBe(noteFor(notes, shop, 18 * 60 + 40, 0));
    expect(noteFor(notes, shop, 18 * 60 + 40, 2)).not.toBe(noteFor(notes, shop, 18 * 60 + 40, 1));
    expect(noteFor(notes, shop, 18 * 60 + 40, 2, 'en')).toMatch(/You come often/);
    expect(noteFor(notes, '不存在', 0, 0)).toBe('');
  });

  it('熟悉度分档与日记 key', () => {
    expect(familiarityTier(0)).toBe(0);
    expect(familiarityTier(1)).toBe(1);
    expect(familiarityTier(5)).toBe(2);
    expect(noteKey('灯里咖啡', 18 * 60 + 40, 1)).toBe('灯里咖啡:evening:1');
    expect(noteKey('灯里咖啡', 7 * 60, 2)).toBe('灯里咖啡:morning:2');
  });

  it('坏数据报错：缺店、重复店、坏条目、缺字段', () => {
    const { notes } = parseShopNotes(notesRaw, names);
    const missing = parseShopNotes({ notes: notes.slice(1) }, names);
    expect(missing.errors.join()).toContain('missing shop 灯里咖啡');
    const dup = parseShopNotes({ notes: [...notes, notes[0]] }, names);
    expect(dup.errors.join()).toContain('duplicate shop');
    const bad = parseShopNotes({ notes: [{ shop: '灯里咖啡' }] }, ['灯里咖啡']);
    expect(bad.errors.join()).toContain('period.morning');
    expect(parseShopNotes({}, names).errors[0]).toContain('expected');
  });
});
