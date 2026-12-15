// 对话树：数据驱动的 NPC 对话与选择效果（纯函数，不依赖 DOM 或渲染）。
import type { GameEvent } from './quests';

export interface DialogueChoice {
  label: string;
  labelEn?: string;
  next?: string;
  end?: boolean;
  event?: GameEvent;
}

export interface DialogueNode {
  id: string;
  speaker: string;
  text: string;
  textEn?: string;
  choices: DialogueChoice[];
}

export interface DialogueTree {
  start: string;
  nodes: Record<string, DialogueNode>;
}

export interface NpcDef {
  id: string;
  name: string;
  nameEn: string;
  role: string;
  roleEn: string;
  x: number;
  z: number;
  dialogue: string;
}

export interface DialogueFile {
  npcs: NpcDef[];
  dialogues: Record<string, DialogueTree>;
}

export interface DialogueParseResult {
  data: DialogueFile;
  errors: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 校验对话 JSON：检查 NPC 唯一、对话树存在、跳转目标存在。 */
export function parseDialogueData(raw: unknown): DialogueParseResult {
  const errors: string[] = [];
  const empty: DialogueFile = { npcs: [], dialogues: {} };
  if (!isRecord(raw) || !Array.isArray(raw.npcs) || !isRecord(raw.dialogues)) {
    return { data: empty, errors: ['dialogues: expected { npcs, dialogues }'] };
  }
  const dialoguesRaw = raw.dialogues;
  const dialogues: Record<string, DialogueTree> = {};
  for (const [key, treeRaw] of Object.entries(dialoguesRaw)) {
    if (!isRecord(treeRaw) || typeof treeRaw.start !== 'string' || !isRecord(treeRaw.nodes)) {
      errors.push('dialogue ' + key + ': bad tree');
      continue;
    }
    const nodes: Record<string, DialogueNode> = {};
    for (const [nodeId, nodeRaw] of Object.entries(treeRaw.nodes)) {
      if (
        !isRecord(nodeRaw) ||
        typeof nodeRaw.text !== 'string' ||
        typeof nodeRaw.speaker !== 'string' ||
        !Array.isArray(nodeRaw.choices)
      ) {
        errors.push('dialogue ' + key + '.' + nodeId + ': bad node');
        continue;
      }
      const choices: DialogueChoice[] = [];
      for (const choiceRaw of nodeRaw.choices) {
        if (!isRecord(choiceRaw) || typeof choiceRaw.label !== 'string') {
          errors.push('dialogue ' + key + '.' + nodeId + ': bad choice');
          continue;
        }
        const choice: DialogueChoice = { label: choiceRaw.label };
        if (typeof choiceRaw.labelEn === 'string') choice.labelEn = choiceRaw.labelEn;
        if (typeof choiceRaw.next === 'string') {
          choice.next = choiceRaw.next;
          if (!(choiceRaw.next in treeRaw.nodes))
            errors.push('dialogue ' + key + '.' + nodeId + ': next missing ' + choiceRaw.next);
        }
        if (choiceRaw.end === true) choice.end = true;
        if (
          isRecord(choiceRaw.event) &&
          typeof choiceRaw.event.type === 'string' &&
          typeof choiceRaw.event.target === 'string'
        ) {
          choice.event = { type: choiceRaw.event.type as GameEvent['type'], target: choiceRaw.event.target };
        }
        choices.push(choice);
      }
      nodes[nodeId] = {
        id: nodeId,
        speaker: nodeRaw.speaker,
        text: nodeRaw.text,
        ...(typeof nodeRaw.textEn === 'string' ? { textEn: nodeRaw.textEn } : {}),
        choices,
      };
    }
    if (!(treeRaw.start in nodes)) errors.push('dialogue ' + key + ': start missing ' + treeRaw.start);
    dialogues[key] = { start: treeRaw.start, nodes };
  }
  const npcs: NpcDef[] = [];
  const ids = new Set<string>();
  for (const [index, item] of raw.npcs.entries()) {
    if (
      !isRecord(item) ||
      typeof item.id !== 'string' ||
      typeof item.name !== 'string' ||
      typeof item.dialogue !== 'string'
    ) {
      errors.push('npcs[' + index + ']: bad npc');
      continue;
    }
    if (ids.has(item.id)) errors.push('npcs[' + index + ']: duplicate id ' + item.id);
    ids.add(item.id);
    if (!(item.dialogue in dialogues)) errors.push('npcs[' + index + ']: unknown dialogue ' + item.dialogue);
    if (typeof item.x !== 'number' || typeof item.z !== 'number') errors.push('npcs[' + index + ']: missing position');
    npcs.push({
      id: item.id,
      name: item.name,
      nameEn: typeof item.nameEn === 'string' ? item.nameEn : item.name,
      role: typeof item.role === 'string' ? item.role : '',
      roleEn: typeof item.roleEn === 'string' ? item.roleEn : '',
      x: typeof item.x === 'number' ? item.x : 0,
      z: typeof item.z === 'number' ? item.z : 0,
      dialogue: item.dialogue,
    });
  }
  return { data: errors.length ? empty : { npcs, dialogues }, errors };
}

/** 玩家在某节点做出第 index 个选择：返回下一节点（或 null 表示结束）以及触发的游戏事件。 */
export function pickChoice(
  tree: DialogueTree,
  nodeId: string,
  index: number
): { next: string | null; event: GameEvent | null; valid: boolean } {
  const node = tree.nodes[nodeId];
  const choice = node?.choices[index];
  if (!choice) return { next: null, event: null, valid: false };
  const event = choice.event ?? null;
  if (choice.end) return { next: null, event, valid: true };
  const next = choice.next && choice.next in tree.nodes ? choice.next : null;
  return { next, event, valid: true };
}
