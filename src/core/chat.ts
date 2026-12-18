// 确定性规则对话 + 默认关闭的 AI 提供者（假提供者）。
// E3.4：日常对话全部由作息/时段/熟悉度规则决定；外部大模型接口默认关闭，即使启用也只是本地假提供者，不访问网络、不编造店铺设定。
import type { DialogueChoice, DialogueTree } from './dialogue';
import type { DayPeriod, WorldModel, WorldNpc } from './worldModel';
import { periodFor } from './worldModel';

export interface AiConfig {
  enabled: boolean;
}

export const DEFAULT_AI_CONFIG: Readonly<AiConfig> = Object.freeze({ enabled: false });

export interface AiPrompt {
  npcId: string;
  npcName: string;
  period: DayPeriod;
  familiarity: number;
  line: string;
}

export interface DialogueProvider {
  readonly id: string;
  readonly network: boolean;
  generate(prompt: AiPrompt): string;
}

/** 假提供者：只回显规则台词，不联网、不生成新设定；用于验证接口形状。 */
export function createFakeProvider(): DialogueProvider {
  return {
    id: 'fake-local',
    network: false,
    generate(prompt: AiPrompt): string {
      const familiar = prompt.familiarity >= 2 ? '（熟悉）' : prompt.familiarity >= 1 ? '（点头）' : '';
      return `${prompt.line}${familiar}`;
    },
  };
}

export interface AiReply {
  text: string;
  source: 'rules' | 'fake';
}

/** 默认关闭 AI；只有显式开启且提供者存在时才调用假提供者，输出仍以规则台词为底。 */
export function replyWithRules(
  prompt: AiPrompt,
  config: AiConfig = DEFAULT_AI_CONFIG,
  provider: DialogueProvider = createFakeProvider()
): AiReply {
  if (config.enabled && provider) return { text: provider.generate(prompt), source: 'fake' };
  return { text: prompt.line, source: 'rules' };
}

export interface ChatContext {
  worldNpc: WorldNpc;
  minutesOfDay: number;
  familiarity: number;
  deliver?: { label: string; labelEn?: string; target: string } | null;
  config?: AiConfig;
}

const NEXT_PERIOD: Record<DayPeriod, DayPeriod> = {
  morning: 'day',
  day: 'evening',
  evening: 'night',
  night: 'morning',
};

/**
 * 为一位街坊生成当前对话树：
 * - root 台词随时段变化（清晨/午后/傍晚/夜里）；
 * - familiarity ≥1 解锁「留意的小事」；≥2 解锁第二条；≥3 解锁「老熟人」问候；
 * - 每位街坊至少 3 个节点（root / more / note / bye），满足 E3.2。
 */
export function buildChatTree(ctx: ChatContext): DialogueTree {
  const { worldNpc, minutesOfDay, familiarity } = ctx;
  const period = periodFor(minutesOfDay);
  const line = worldNpc.lines[period];
  const later = worldNpc.lines[NEXT_PERIOD[period]];
  // 熟悉度决定问候前缀，时段决定后半句：同一人物至少有 4（时段）× 3（陌生/点头/熟悉）种开场。
  const greeting =
    familiarity >= 2 ? worldNpc.greetings?.familiar : familiarity >= 1 ? worldNpc.greetings?.acquaintance : undefined;
  const rootZh = greeting ? `${greeting[0]}${line[0]}` : line[0];
  const rootEn = greeting ? `${greeting[1]} ${line[1]}` : line[1];
  const noteIndex = familiarity >= 2 && worldNpc.notes.length > 1 ? 1 : 0;
  const [noteZh, noteEn] = worldNpc.notes[noteIndex] ?? [
    '街上的灯，傍晚六点会一盏盏亮起来。',
    'The street lamps come on one by one around six.',
  ];
  const prompt: AiPrompt = {
    npcId: worldNpc.id,
    npcName: worldNpc.name,
    period,
    familiarity,
    line: rootZh,
  };
  const reply = replyWithRules(prompt, ctx.config);

  const rootChoices: DialogueChoice[] = [
    { label: '想听你多说一点。', labelEn: 'Tell me a little more.', next: 'more' },
  ];
  if (familiarity >= 1) {
    rootChoices.push({ label: '最近留意到什么小事？', labelEn: 'Anything small you noticed lately?', next: 'note' });
  } else {
    rootChoices.push({
      label: '第一次来，怎么称呼你？',
      labelEn: 'First time here. What should I call you?',
      next: 'intro',
    });
  }
  if (familiarity >= 3) {
    rootChoices.push({ label: '老熟人，今天也辛苦了。', labelEn: 'Good to see you again.', next: 'friend' });
  }
  if (ctx.deliver) {
    rootChoices.push({
      label: ctx.deliver.label,
      ...(ctx.deliver.labelEn ? { labelEn: ctx.deliver.labelEn } : {}),
      next: 'bye',
      event: { type: 'deliver', target: ctx.deliver.target },
    });
  }
  rootChoices.push({ label: '先逛一圈，回头见。', labelEn: 'I will walk around first. See you.', next: 'bye' });

  return {
    start: 'root',
    nodes: {
      root: {
        id: 'root',
        speaker: worldNpc.id,
        text: reply.text,
        textEn: rootEn,
        choices: rootChoices,
      },
      more: {
        id: 'more',
        speaker: worldNpc.id,
        text: later[0],
        textEn: later[1],
        choices: [{ label: '我记下了。', labelEn: 'I will remember that.', next: 'bye' }],
      },
      intro: {
        id: 'intro',
        speaker: worldNpc.id,
        text: `${worldNpc.name}，${worldNpc.role}。`,
        textEn: `${worldNpc.nameEn}, ${worldNpc.roleEn}.`,
        choices: [
          { label: '以后常来。', labelEn: 'I will come by often.', next: 'more' },
          { label: '再见。', labelEn: 'See you.', end: true },
        ],
      },
      note: {
        id: 'note',
        speaker: worldNpc.id,
        text: noteZh,
        textEn: noteEn,
        choices: [{ label: '谢谢分享。', labelEn: 'Thanks for sharing.', next: 'bye' }],
      },
      friend: {
        id: 'friend',
        speaker: worldNpc.id,
        text: `又见面了。${noteZh}`,
        textEn: `Good to see you again. ${noteEn}`,
        choices: [{ label: '嗯，街上见。', labelEn: 'See you on the street.', next: 'bye' }],
      },
      bye: {
        id: 'bye',
        speaker: worldNpc.id,
        text: '慢走，夜里路滑。',
        textEn: 'Walk slowly. The stones get slick at night.',
        choices: [{ label: '再见。', labelEn: 'See you.', end: true }],
      },
    },
  };
}

export function worldNpcById(model: WorldModel, id: string): WorldNpc | undefined {
  return model.npcs.find((npc) => npc.id === id);
}
