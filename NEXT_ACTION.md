# NEXT_ACTION · 唯一的下一步

> 每完成一个任务立刻重写本文件（≤ 10 行）。风格：日漫风 A（新海诚式背景美术 + 轻度卡通渲染），见 `06_汐见街美术方向_日漫风.md`。

- **做什么**：T-S1.0a 全局日漫风格层（先于一切资产）。
- **在哪**：新建 `src/world/toonStyle.ts`（世界色板 token、`toonify(model)`、描边外壳、调色与 Bloom 参数）；`src/world/chunkBuilder.ts` 的 `MAT` 换成同一套卡通材质；`src/world/chunkWorld.ts` 的 `tryHero` 加载后调用 `toonify`；`src/engine/postfx.ts` 接调色与 Bloom 参数；`docs/design/ART_DIRECTION.md` 写色板 token；单测 `tests/unit/toonStyle.test.ts`。
- **怎么验证**：`npm run test:unit`（新单测覆盖色板、3 阶渐变阈值、描边开关距离、参数范围）；`npm run gate`、`npm run build`、`npm run check:bundle`（chunkWorld 分块 ≤ 40 kB 不放宽）；`npm run test:e2e -g "世界路径"`；真机截图看风格层生效（石桥 / 古堡占位体、桥 v1）。
- **做完更新**：勾 `PLAN.md` T-S1.0a；`PROGRESS.md`；commit `feat(s1.0a): …`；重写本文件为 T-S1.0b（桥重做日漫风）。
- **紧随其后**：T-S1.0b `hero_bridge` 重做（形体/尺寸/曲线/柱位/锚点不变；手绘贴图、大倒角、简化石块、描边外壳；顺手修 `assets:optimize` 的 WebP 读取）→ torii_steps → castle → lamps → shop_akari → shop_sen → shop_ushio。
