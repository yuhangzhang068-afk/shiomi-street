// 任务领域逻辑：数据驱动的任务定义与纯函数状态机。
// 不依赖渲染、DOM 或存储；波次 B 的任务数据与世界内触发都建立在这里。

export type ObjectiveKind = 'visit' | 'talk' | 'collect' | 'deliver';

export interface QuestObjective {
  id: string;
  kind: ObjectiveKind;
  /** 目标标识：店铺 id、NPC id 或物品 id。 */
  target: string;
  count: number;
  description: string;
  descriptionEn?: string;
}

export interface QuestDefinition {
  id: string;
  title: string;
  titleEn?: string;
  /** 所属店铺名（店铺小任务）；主线任务没有该字段。 */
  shop?: string;
  giver?: string;
  /** 前置任务：全部完成后本任务才可用。 */
  requires?: string[];
  objectives: QuestObjective[];
  reward?: string;
}

export type QuestStatus = 'locked' | 'available' | 'active' | 'done';

export interface QuestEntry {
  status: QuestStatus;
  progress: Record<string, number>;
}

export interface QuestLog {
  quests: Record<string, QuestEntry>;
}

export interface GameEvent {
  type: ObjectiveKind;
  target: string;
  amount?: number;
}

export interface ApplyResult {
  log: QuestLog;
  /** 状态或进度发生变化的任务。 */
  changed: string[];
  /** 本次事件导致完成的任务。 */
  completed: string[];
  /** 因前置完成而新解锁的任务。 */
  unlocked: string[];
}

function prerequisitesDone(id: string, log: QuestLog, defs: readonly QuestDefinition[]): boolean {
  const def = defs.find((d) => d.id === id);
  if (!def?.requires?.length) return true;
  return def.requires.every((req) => log.quests[req]?.status === 'done');
}

function withStatuses(log: QuestLog, defs: readonly QuestDefinition[]): { log: QuestLog; unlocked: string[] } {
  const quests: Record<string, QuestEntry> = {};
  const unlocked: string[] = [];
  for (const def of defs) {
    const entry = log.quests[def.id] ?? { status: 'locked' as QuestStatus, progress: {} };
    let status = entry.status;
    if (status === 'locked' && prerequisitesDone(def.id, log, defs)) {
      status = 'available';
      unlocked.push(def.id);
    }
    quests[def.id] = { status, progress: entry.progress };
  }
  return { log: { quests }, unlocked };
}

/** 根据任务定义生成初始任务日志（无前置的任务可用，其余锁定）。 */
export function createQuestLog(defs: readonly QuestDefinition[]): QuestLog {
  const quests: Record<string, QuestEntry> = {};
  for (const def of defs) quests[def.id] = { status: 'locked', progress: {} };
  return withStatuses({ quests }, defs).log;
}

/** 接取任务：仅 available 可接。 */
export function startQuest(log: QuestLog, defs: readonly QuestDefinition[], id: string): QuestLog {
  const entry = log.quests[id];
  const def = defs.find((d) => d.id === id);
  if (!entry || !def || entry.status !== 'available') return log;
  return withStatuses({ quests: { ...log.quests, [id]: { ...entry, status: 'active' } } }, defs).log;
}

function isComplete(entry: QuestEntry, def: QuestDefinition): boolean {
  return def.objectives.every((obj) => (entry.progress[obj.id] ?? 0) >= obj.count);
}

/** 把事件应用到进行中的任务上：进度封顶于 count，全部目标达成即完成并解锁后续任务。 */
export function applyEvent(log: QuestLog, defs: readonly QuestDefinition[], event: GameEvent): ApplyResult {
  const quests = { ...log.quests };
  const changed: string[] = [];
  const completed: string[] = [];
  for (const def of defs) {
    const entry = quests[def.id];
    if (!entry || entry.status !== 'active') continue;
    let touched = false;
    const progress = { ...entry.progress };
    for (const obj of def.objectives) {
      if (obj.kind !== event.type || obj.target !== event.target) continue;
      const current = progress[obj.id] ?? 0;
      const next = Math.min(obj.count, current + (event.amount ?? 1));
      if (next !== current) {
        progress[obj.id] = next;
        touched = true;
      }
    }
    if (!touched) continue;
    const updated: QuestEntry = { status: entry.status, progress };
    if (isComplete(updated, def)) {
      updated.status = 'done';
      completed.push(def.id);
    }
    quests[def.id] = updated;
    changed.push(def.id);
  }
  const result = withStatuses({ quests }, defs);
  return {
    log: result.log,
    changed,
    completed,
    unlocked: completed.length ? result.unlocked.filter((id) => !changed.includes(id)) : [],
  };
}

export function activeQuests(log: QuestLog): string[] {
  return Object.entries(log.quests)
    .filter(([, entry]) => entry.status === 'active')
    .map(([id]) => id);
}

export function completedQuests(log: QuestLog): string[] {
  return Object.entries(log.quests)
    .filter(([, entry]) => entry.status === 'done')
    .map(([id]) => id);
}
