# PLAN · 汐见街实施细则（与 FORM_PLAN v1.0 一致）

> 北极星与边界以 `FORM_PLAN.md` 为准（CR-3：可漫步的日漫风 3D 场景，不要互动与可玩）。
> 美术方向：`_briefs/standards/06_汐见街美术方向_日漫风.md`；资产规格：`05_汐见街英雄资产交付包.md`（互动点条目作废，碰撞保留）。
> 状态：`[ ]` 未做 ｜ `[x]` 完成且有证据 ｜ `[>]` 进行中。验收一律为任务式验收（可执行命令 + 截图/录屏 + 作者判断）。

## F0 · 收敛（互动移出验收，保留碰撞）

- [x] 删除互动闭环相关文档与脚本：`docs/STRANGER_LOOP.md`、`scripts/stranger-loop.mjs`、`docs/PLAYTEST_E0.md`、`docs/product/*`、`scripts/trailer.mjs`、`docs/design/REVIEW.md`；e2e 只删 5 条互动用例（新可入店铺小互动 / 店主留言 / 收集 / 任务面板 / 足迹日记），保留入店行走、世界路径、触屏与碰撞。
- [x] 互动源码（`src/core/*` 的店铺互动/任务/收集模块）保留可逆、不再进入验收；世界模型与碰撞不动。
- [x] 根目录与文档去重：删除 `TODO.md`；`README.md`、`PLAN.md`、`NEXT_ACTION.md`、`AUTHOR_FACTS.md`、`NEEDS_AUTHOR.md`、`KNOWN_ISSUES.md`、`HANDOFF.md` 按新基线改写。
- [x] 验收：`hygiene_check` 0 WARN；`gate` / `test:unit` / `build` / `check:bundle` 不变差（证据见提交 `chore(f0)`）。

## F1 · 英雄资产（按序交付，每件只做视觉与碰撞）

每件完成定义：`npm run check:hero` delivered +1；`gate` / `test:unit` / `build` / `check:bundle` 通过；三机位实机截图存 `docs/screenshots/hero_<name>_*.png`（隐藏 HUD）；渲染图自行审并写明与日漫背景的差距；`manifest.json`、`docs/ASSETS.md` 登记；源码在 `assets-src/hero_<name>/` 且 `assets-src/rebuild.sh` 一条命令可重建。

- [x] **F1.1** `hero_torii_steps`：下鸟居 z=-163、18 级石阶（高度 = `pathElevation`）、两侧石灯笼座、过渡与平台 y=6.6、上鸟居 z=-198.5 ×0.82、小社殿 z≈-208.4 与注连绳；`buildShrine` 占位视觉拆进 `stand`，地形用 `ridgeProfile/ridgeHeight` 合并神社与山坡接缝；e2e 神社断言 `heroLoaded` 含 `shrine`。已完成：`check:hero` delivered=2；4 张实机截图 `docs/screenshots/hero_torii_steps_*.png`（真机 Metal 56–60 fps）；自审差距见提交说明与 `CONTACT_SHEET.md`。
- [x] **F1.2** `hero_castle`：正立面朝南 z=-292、主体与四角圆塔、中央主塔、≥20 扇窗（部分暗）、正门台阶、屋顶女儿墙、庭院地面/院门/石灯；`buildCastle` 拆 `stand`；e2e 古堡断言 `heroLoaded` 含 `castle`。已完成：`check:hero` delivered=3（24,274 三角面，描边 19.8%）；3 张实机截图 `docs/screenshots/hero_castle_*.png`（真机 Metal 55–60 fps）；自审差距见 `CONTACT_SHEET.md`。
- [x] **F1.3** `hero_lamps` + 加载器：GLB 石灯笼（自发光灯窗）；`src/core/chunks.ts` 位置表（桥两端、石阶两侧、神社、庭院），`chunkWorld.ts` 克隆实例替换 `lantern()` 占位；单测覆盖位置表（数量、落点高度、不占走廊）。已完成：`check:hero` delivered=4（1,000 三角面，描边 21.7%）；`lampSpots(chunk)` 34 处（桥 4、神社 18、山坡 12）由 `src/world/heroLamps.ts` 用 `InstancedMesh` 摆放，单测覆盖落点与走廊外；3 张实机截图 `docs/screenshots/hero_lamps_*.png`（真机 Metal 60 fps）。
- [ ] **F1.4** `hero_shop_akari`：门面只替换视觉（占位视觉进 `stand`，碰撞矩形不变，不做互动）；三机位截图。
- [ ] **F1.5** `hero_shop_sen`（西侧）。
- [ ] **F1.6** `hero_shop_ushio`（东侧）。

## F2 · 区域过渡四段（核心）

四段：街→桥、桥→鸟居、石阶→神社、神社→古堡。光线、雾、天空、色调、环境声随 z 连续渐变，无加载缝、无突然跳变、无穿帮；不新增声音系统，只在现有音频/灯光/天空/调色层上调。

> 执行偏差（D-021）：按 12-21 窗口指令改为 3 段录屏（街→桥、桥→鸟居、石阶→古堡）；片 3 起点在神社平台北端（社殿背后 z=-211.9）。

- [x] **F2.1** 分段参数化：按 z 插值的灯光/雾/天空/色调曲线（在 `lighting.ts`、`sky.ts`、`postfx.ts` 现有接口上扩展），chunk 边界处连续。已完成：新增 `src/core/atmosphere.ts`（12 通道 × 5 组关键帧，相邻关键帧 smoothstep、关键帧处斜率为 0、全程 C1 连续）+ `src/engine/atmosphereRig.ts`（每帧同一 z 采样喂给 sky/lighting/exposure/postfx/audio）；`tests/unit/atmosphere.test.ts` 8 条；四条 chunk 边界跨边界审计步进 ≤ 0.0147、坡度 ≤ 0.0593（`docs/evidence/f2/f2-report.json`）。
- [x] **F2.2** 环境声随区域淡入淡出（在 `streetAudio.ts` 现有层上按 z 调 gain）。已完成：只在现有 street/rain 混音层上加 `wind`/`rain` 倍率（0.01 量化），不新增音源与系统；三条录屏逐样本核对 `wind`/`rainGain` 与大气曲线量化值失配 0；原混音分支单测保持通过。
- [>] **F2.3** 每段 20 秒漫步录屏（4 条；按指令实际交付 3 条：街→桥、桥→鸟居、石阶→古堡）存 `docs/evidence/f2/`，逐段自查无加载缝/跳变并记录；**Claude 复核录屏**。已交付 3 条 20 秒 VP9 录屏（三条首录 0 突变帧、0 黑帧、最大步进 ≤ 0.0254/100 ms、最大坡度 ≤ 0.0906/m、无人物/无占位回落）+ 3 张 vista + `REPORT.md`；**待作者审美检查点**（`AUTHOR_FACTS.md` B-4），通过前不做商店与其余资产；不够好之处见 `docs/evidence/f2/REPORT.md` §5。

## F3 · 景深连续性、观景台与起伏混合地面（38 号执行包，停止线）

- [x] **F3.1** 去突现/闪烁 + 神社基础碰撞：chunk 135/165 m 流式边距 + Bayer 4×4 互补抖动淡入（0.6 s）+ detail/kit/outline ≥15% 滞回 + 阴影 texel 对齐 + `near=0.14/far=950` + 山脊/ drains/民居 Z-fighting 修复 + 桥橘猫抬高 + `SHRINE_COLLIDERS`。
- [x] **F3.2** 汐见观景台与多层远景：古堡南广场东侧步行栈道与观景台、近山—远山—海湾—天际线—远处灯火—柔边雾带、日出/日落太阳盘与柔和体积光束、时段一键切换与“静候”自动推进；产出 `vista_sunrise.png`、`vista_sunset.png`、`vista_overview.png`。
- [x] **F3.3** 起伏混合地面 + 量化证据：噪声三区混合（草/土/岩）+ 256px 手绘细节贴图、`scripts/check_pop.py`、`docs/evidence/f3/`（昼/夜 60 s 录屏、`before_after_pop.webm` 与对比图、`check_pop_report.json`、`REPORT.md`）。
- [>] 验收：待作者审美检视与 `.size-limit.json`（216.57/215、43.77/40 kB）裁定；R12 真人冷测待作者安排；到此止步不再扩展。

## F4 · 稳定漫步

- [ ] **F4.1** 打开到走上石桥 ≤ 30 秒（自动计时记录）。
- [ ] **F4.2** 作者笔记本集显 ≥ 30 fps（实测记录；`NEEDS_AUTHOR.md`）。
- [ ] **F4.3** 手机竖屏触控漫步（Playwright 手机模拟 + 作者真机）。
- [ ] **F4.4** 兼容矩阵（WebGL2）：Playwright Chromium / Firefox / WebKit 三引擎 + iPhone/Pixel 模拟 + 微信内置浏览器 UA 模拟；记录测过的组合。

## 已知风险

- 体积预算很紧（首屏 212.4/215 kB，按需 37.4/40 kB）：F2 新逻辑不要生成清单外的共享块。
- hero 资产接入改变绘制量：每件交付后跑 `check:bundle` 与真机 fps 采样。
- 评审（作者点头、Claude 复核）不在本窗口：只出材料，状态如实标 `[~]`。
