// 打包瘦身：清空运行时从不读取的人物文本字段，结构保持可通过 parseWorldModel。
const BLANK = ['', ''] as const;

interface RawNpc {
  lines?: Record<string, unknown>;
  notes?: unknown;
  greetings?: unknown;
}

export function slimWorldModel<T extends { npcs: readonly RawNpc[] }>(model: T): T {
  return {
    ...model,
    npcs: model.npcs.map((npc) => {
      const rest: RawNpc = { ...npc };
      delete rest.greetings;
      rest.lines = Object.fromEntries(Object.keys(npc.lines ?? {}).map((period) => [period, BLANK]));
      rest.notes = [];
      return rest;
    }),
  };
}
