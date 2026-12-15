# ADR-0003：任务/对话/收集物为 JSON 数据 + 手写校验

- 状态：接受（2026-12-16）
- 背景：需求要求「任务数据与代码分离」「对话树数据驱动」，内容规模为 26 任务、4 棵对话树、6 件收集物。
- 决策：`src/core/data/{quests,dialogues,collectibles}.json`，配套 `parseQuestData/parseDialogueData/parseCollectibleData` 手写校验，错误带路径汇总返回，非法数据整体拒绝；不使用 ajv/zod/inkjs/YarnSpinner。
- 理由：约 300 行校验/驱动代码即可覆盖需求，不增加运行时依赖与许可复杂度（候选对比见 `docs/research/BORROW_LOG.md` B1–B3）。
- 代价：无可视化编辑器、无复杂表达式/本地化复数规则；数据格式演进需手写迁移。
