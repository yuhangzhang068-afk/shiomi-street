// 世界模型契约：地点、人物、作息时间块、关系与可被 Otherline 复用的纯数据解析。
import raw from './data/world_model.json';
import { formatClock } from './weather';
import type { NpcDef } from './dialogue';

export type DayPeriod = 'morning' | 'day' | 'evening' | 'night';

export interface WorldPlace {
  readonly name: string;
  readonly nameEn: string;
  readonly x: number;
  readonly z: number;
  readonly kind: 'street' | 'shop' | 'home';
}

export interface ScheduleBlock {
  readonly start: string;
  readonly end: string;
  readonly place: string;
  readonly behavior: string;
}

export interface NpcGreetings {
  readonly acquaintance: readonly [string, string];
  readonly familiar: readonly [string, string];
}

export interface WorldNpc {
  readonly id: string;
  readonly name: string;
  readonly nameEn: string;
  readonly role: string;
  readonly roleEn: string;
  readonly home: string;
  readonly schedule: readonly ScheduleBlock[];
  readonly lines: Readonly<Record<DayPeriod, readonly [string, string]>>;
  readonly notes: readonly (readonly [string, string])[];
  readonly greetings?: NpcGreetings;
}

export interface Relation {
  readonly from: string;
  readonly to: string;
  readonly kind: string;
  readonly familiarity: number;
}

export interface WorldModel {
  readonly schemaVersion: number;
  readonly places: Readonly<Record<string, WorldPlace>>;
  readonly npcs: readonly WorldNpc[];
  readonly relations: readonly Relation[];
}

export interface WorldParseResult {
  model: WorldModel;
  errors: string[];
}

export const PERIODS: readonly DayPeriod[] = ['morning', 'day', 'evening', 'night'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function minutes(clock: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(clock);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h > 24 || m > 59 || h === 24) return null;
  return h * 60 + m;
}

/** 时钟分钟数映射到四段生活时段（凌晨归入 night）。 */
export function periodFor(minutesOfDay: number): DayPeriod {
  const m = ((Math.round(minutesOfDay) % 1440) + 1440) % 1440;
  if (m >= 5 * 60 && m < 11 * 60) return 'morning';
  if (m >= 11 * 60 && m < 17 * 60) return 'day';
  if (m >= 17 * 60 && m < 21 * 60) return 'evening';
  return 'night';
}

export function periodLabel(period: DayPeriod, lang: 'zh' | 'en'): string {
  const zh: Record<DayPeriod, string> = { morning: '清晨', day: '午后', evening: '傍晚', night: '夜里' };
  const en: Record<DayPeriod, string> = { morning: 'Morning', day: 'Afternoon', evening: 'Evening', night: 'Night' };
  return (lang === 'en' ? en : zh)[period];
}

/** 某时间块是否覆盖给定分钟（支持跨午夜，例如 21:00–05:00）。 */
export function blockCovers(block: ScheduleBlock, minutesOfDay: number): boolean {
  const start = minutes(block.start);
  const end = minutes(block.end);
  if (start === null || end === null) return false;
  if (start === end) return true;
  if (start < end) return minutesOfDay >= start && minutesOfDay < end;
  return minutesOfDay >= start || minutesOfDay < end;
}

export function scheduleAt(npc: WorldNpc, minutesOfDay: number, model: WorldModel): ScheduleBlock {
  const hit = npc.schedule.find((block) => blockCovers(block, minutesOfDay));
  if (hit && model.places[hit.place]) return hit;
  const fallback = npc.schedule[0];
  return (
    fallback ?? {
      start: '00:00',
      end: '24:00',
      place: npc.home,
      behavior: 'rest',
    }
  );
}

export function parseWorldModel(value: unknown): WorldParseResult {
  const errors: string[] = [];
  const empty: WorldModel = { schemaVersion: 1, places: {}, npcs: [], relations: [] };
  if (!isRecord(value)) return { model: empty, errors: ['world_model: expected object'] };
  const schemaVersion = value.schemaVersion;
  if (schemaVersion !== 1) errors.push('world_model.schemaVersion: expected 1');

  const places: Record<string, WorldPlace> = {};
  if (!isRecord(value.places)) errors.push('world_model.places: expected object');
  else {
    for (const [id, raw] of Object.entries(value.places)) {
      if (
        !isRecord(raw) ||
        typeof raw.name !== 'string' ||
        typeof raw.nameEn !== 'string' ||
        typeof raw.x !== 'number' ||
        typeof raw.z !== 'number' ||
        (raw.kind !== 'street' && raw.kind !== 'shop' && raw.kind !== 'home')
      ) {
        errors.push(`world_model.places.${id}: bad place`);
        continue;
      }
      places[id] = { name: raw.name, nameEn: raw.nameEn, x: raw.x, z: raw.z, kind: raw.kind };
    }
  }

  const npcs: WorldNpc[] = [];
  const ids = new Set<string>();
  if (!Array.isArray(value.npcs)) errors.push('world_model.npcs: expected array');
  else {
    for (const [index, raw] of value.npcs.entries()) {
      if (
        !isRecord(raw) ||
        typeof raw.id !== 'string' ||
        typeof raw.name !== 'string' ||
        typeof raw.nameEn !== 'string' ||
        typeof raw.role !== 'string' ||
        typeof raw.roleEn !== 'string' ||
        typeof raw.home !== 'string' ||
        !Array.isArray(raw.schedule) ||
        !isRecord(raw.lines) ||
        !Array.isArray(raw.notes)
      ) {
        errors.push(`world_model.npcs[${index}]: bad npc`);
        continue;
      }
      if (ids.has(raw.id)) errors.push(`world_model.npcs[${index}]: duplicate id ${raw.id}`);
      ids.add(raw.id);
      if (!places[raw.home]) errors.push(`world_model.npcs.${raw.id}: unknown home ${raw.home}`);
      const schedule: ScheduleBlock[] = [];
      for (const [bi, block] of raw.schedule.entries()) {
        if (
          !isRecord(block) ||
          typeof block.start !== 'string' ||
          typeof block.end !== 'string' ||
          typeof block.place !== 'string' ||
          typeof block.behavior !== 'string' ||
          minutes(block.start) === null ||
          minutes(block.end) === null
        ) {
          errors.push(`world_model.npcs.${raw.id}.schedule[${bi}]: bad block`);
          continue;
        }
        if (!places[block.place]) errors.push(`world_model.npcs.${raw.id}.schedule[${bi}]: unknown place`);
        schedule.push({ start: block.start, end: block.end, place: block.place, behavior: block.behavior });
      }
      const lines = {} as Record<DayPeriod, readonly [string, string]>;
      for (const period of PERIODS) {
        const line = raw.lines[period];
        if (!Array.isArray(line) || line.length !== 2 || !line.every((s) => typeof s === 'string')) {
          errors.push(`world_model.npcs.${raw.id}.lines.${period}: expected [zh, en]`);
          lines[period] = ['', ''];
        } else lines[period] = [line[0] as string, line[1] as string];
      }
      const notes: Array<readonly [string, string]> = [];
      for (const [ni, note] of raw.notes.entries()) {
        if (!Array.isArray(note) || note.length !== 2 || !note.every((s) => typeof s === 'string')) {
          errors.push(`world_model.npcs.${raw.id}.notes[${ni}]: expected [zh, en]`);
          continue;
        }
        notes.push([note[0] as string, note[1] as string]);
      }
      let greetings: NpcGreetings | undefined;
      if (raw.greetings !== undefined) {
        const g = raw.greetings;
        const pair = (key: 'acquaintance' | 'familiar'): readonly [string, string] | null => {
          if (!isRecord(g)) return null;
          const value = g[key];
          if (!Array.isArray(value) || value.length !== 2 || !value.every((s) => typeof s === 'string')) return null;
          return [value[0] as string, value[1] as string];
        };
        const acquaintance = pair('acquaintance');
        const familiar = pair('familiar');
        if (!acquaintance) errors.push(`world_model.npcs.${raw.id}.greetings.acquaintance: expected [zh, en]`);
        if (!familiar) errors.push(`world_model.npcs.${raw.id}.greetings.familiar: expected [zh, en]`);
        if (acquaintance && familiar) greetings = { acquaintance, familiar };
      }
      npcs.push({
        id: raw.id,
        name: raw.name,
        nameEn: raw.nameEn,
        role: raw.role,
        roleEn: raw.roleEn,
        home: raw.home,
        schedule,
        lines,
        notes,
        ...(greetings ? { greetings } : {}),
      });
    }
  }

  const relations: Relation[] = [];
  if (Array.isArray(value.relations)) {
    for (const [ri, raw] of value.relations.entries()) {
      if (
        !isRecord(raw) ||
        typeof raw.from !== 'string' ||
        typeof raw.to !== 'string' ||
        typeof raw.kind !== 'string' ||
        typeof raw.familiarity !== 'number'
      ) {
        errors.push(`world_model.relations[${ri}]: bad relation`);
        continue;
      }
      if (!ids.has(raw.from) || !ids.has(raw.to)) errors.push(`world_model.relations[${ri}]: unknown npc`);
      relations.push({ from: raw.from, to: raw.to, kind: raw.kind, familiarity: raw.familiarity });
    }
  } else errors.push('world_model.relations: expected array');

  return { model: errors.length ? empty : { schemaVersion: 1, places, npcs, relations }, errors };
}

export const WORLD_MODEL: WorldModel = parseWorldModel(raw).model;

/** 生成与对话数据兼容的 NPC 清单（坐标取初始地点的位置）。 */
export function npcDefsFromWorld(model: WorldModel, minutesOfDay: number): NpcDef[] {
  return model.npcs.map((npc) => {
    const block = scheduleAt(npc, minutesOfDay, model);
    const place = model.places[block.place] ?? Object.values(model.places)[0]!;
    return {
      id: npc.id,
      name: npc.name,
      nameEn: npc.nameEn,
      role: npc.role,
      roleEn: npc.roleEn,
      x: place.x,
      z: place.z,
      dialogue: npc.id,
    };
  });
}

export function worldMinutesLabel(minutesOfDay: number): string {
  return formatClock(minutesOfDay);
}
