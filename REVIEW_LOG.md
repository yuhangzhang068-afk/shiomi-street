# REVIEW_LOG · shiomi-street

> 红队发现按 P0/P1/P2 记录；P0/P1 未修复不得关闭 Epic。

| 日期       | 阶段 | 级别 | 发现               | 状态 |
| ---------- | ---- | ---- | ------------------ | ---- |
| 2026-12-18 | 初始 | —    | 待 E9 红队验收填写 | —    |

## 2026-12-18 · G1 切片（shiomi E1.1–E1.4 第一版，未过闸门）

- 新增：`docs/design/{RESEARCH,BRIEF,WIREFRAMES,TOKENS,ICONS,REVIEW}.md`；`src/assets/fonts/`（Noto Sans SC 400/700 子集 + ZCOOL XiaoWei 子集，均 OFL 1.1，自托管）；`src/ui/icons.ts` 扩为 24 枚统一 24×24 线性图标。
- 改动：`style.css` 顶部 `@font-face` 并把正文从 Inter 切到 Noto Sans SC，品牌/标题用 ZCOOL XiaoWei；`scripts/privacy-scan.mjs` 放行自托管字体。
- 验证：`npm run gate` 绿；单测 10 文件 89 条通过；`vite build` 成功（CSS 3.22 kB / JS 175.65 kB gzip）。
- 结论：G1 未通过（临时评分 G1 3 / G2 3 / G3 2 / G4 2 / G5 3 / G6 2 / G7 3）；E1.5、E2–E9 未做，下轮从对话面板对比度与纸页面板开始。
