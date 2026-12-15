import { describe, expect, it } from 'vitest';
import { activeQuests, applyEvent, completedQuests, createQuestLog, startQuest } from '../../src/core/quests';
import type { QuestDefinition } from '../../src/core/quests';

const defs: QuestDefinition[] = [
  {
    id: 'main-1',
    title: '街角的早晨',
    objectives: [
      { id: 'visit-cafe', kind: 'visit', target: '灯里咖啡', count: 1, description: '走进灯里咖啡' },
      { id: 'visit-books', kind: 'visit', target: '千页书房', count: 1, description: '走进千页书房' },
    ],
  },
  {
    id: 'side-collect',
    title: '收集三枚印章',
    giver: 'npc-01',
    objectives: [{ id: 'stamps', kind: 'collect', target: 'stamp', count: 3, description: '收集印章' }],
  },
  {
    id: 'main-2',
    title: '交付相册',
    requires: ['main-1'],
    objectives: [{ id: 'deliver', kind: 'deliver', target: 'album', count: 1, description: '把相册交给放映室' }],
  },
];

describe('quests 任务状态机', () => {
  it('初始时无前置的任务可用，带前置的锁定', () => {
    const log = createQuestLog(defs);
    expect(log.quests['main-1']?.status).toBe('available');
    expect(log.quests['side-collect']?.status).toBe('available');
    expect(log.quests['main-2']?.status).toBe('locked');
  });

  it('只能接取 available 的任务，重复接取无效果', () => {
    const log = createQuestLog(defs);
    const started = startQuest(log, defs, 'main-1');
    expect(started.quests['main-1']?.status).toBe('active');
    expect(startQuest(started, defs, 'main-1')).toBe(started);
    expect(startQuest(log, defs, 'main-2')).toBe(log);
    expect(startQuest(log, defs, 'missing')).toBe(log);
    expect(activeQuests(started)).toEqual(['main-1']);
  });

  it('事件只推进进行中且匹配目标的任务，进度封顶于 count', () => {
    let log = startQuest(createQuestLog(defs), defs, 'main-1');
    // 未接取前事件不生效
    expect(applyEvent(createQuestLog(defs), defs, { type: 'visit', target: '灯里咖啡' }).changed).toEqual([]);
    const r1 = applyEvent(log, defs, { type: 'visit', target: '灯里咖啡' });
    expect(r1.changed).toEqual(['main-1']);
    expect(r1.log.quests['main-1']?.progress['visit-cafe']).toBe(1);
    expect(r1.completed).toEqual([]);
    const r2 = applyEvent(r1.log, defs, { type: 'visit', target: '灯里咖啡' });
    expect(r2.changed).toEqual([]);
    expect(r2.log.quests['main-1']?.progress['visit-cafe']).toBe(1);
    expect(applyEvent(r1.log, defs, { type: 'talk', target: '灯里咖啡' }).changed).toEqual([]);
    log = r1.log;
    expect(log.quests['main-1']?.status).toBe('active');
  });

  it('全部目标达成即完成，并解锁后续任务', () => {
    const started = startQuest(createQuestLog(defs), defs, 'main-1');
    const step1 = applyEvent(started, defs, { type: 'visit', target: '灯里咖啡' });
    const step2 = applyEvent(step1.log, defs, { type: 'visit', target: '千页书房' });
    expect(step2.completed).toEqual(['main-1']);
    expect(step2.log.quests['main-1']?.status).toBe('done');
    expect(step2.log.quests['main-2']?.status).toBe('available');
    expect(step2.unlocked).toEqual(['main-2']);
    expect(completedQuests(step2.log)).toEqual(['main-1']);
  });

  it('amount 一次推进多个计数并封顶', () => {
    const started = startQuest(createQuestLog(defs), defs, 'side-collect');
    const r = applyEvent(started, defs, { type: 'collect', target: 'stamp', amount: 5 });
    expect(r.log.quests['side-collect']?.progress['stamps']).toBe(3);
    expect(r.log.quests['side-collect']?.status).toBe('done');
  });

  it('不修改传入的旧日志（不可变）', () => {
    const log = startQuest(createQuestLog(defs), defs, 'main-1');
    const snapshot = JSON.parse(JSON.stringify(log));
    applyEvent(log, defs, { type: 'visit', target: '灯里咖啡' });
    expect(log).toEqual(snapshot);
  });

  it('已完成任务不再接受事件', () => {
    const started = startQuest(createQuestLog(defs), defs, 'side-collect');
    const done = applyEvent(started, defs, { type: 'collect', target: 'stamp', amount: 3 });
    const again = applyEvent(done.log, defs, { type: 'collect', target: 'stamp' });
    expect(again.changed).toEqual([]);
  });
});
