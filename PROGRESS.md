# PROGRESS · shiomi-street

## 2026-12-18 G1 长程模式启动

- 已读 `_briefs/00_LONGRUN_DOD_RULES.md`、`01_UI_DOCTRINE_V2.md`、`02_BORROW_FIRST_HARD_RULES.md`、`03_BORROW_STARTER_CANDIDATES.md`、`shiomi_street_G1_BRIEF.md`。
- 展开 `ROADMAP_LONGRUN.md`（E0–E9）+ `REVIEW_LOG.md`。

## 2026-12-18 E0 + E-Borrow（第一阶段）

- **作者现在能做什么新事情**：可以引用真机 Apple M5 Metal 下的实测性能（60 fps、首屏 4.58 s）回答“真机到底卡不卡”；借用台账与门禁可一条命令复核。
- **E0**：`scripts/e0-playtest.mjs` 有头 Chromium + `--use-angle=metal`，渲染器 `ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`；rAF 60.07 fps，走街 60.0 fps，bootMs 4577 ms，draws 185 / triangles 519,812；3 分钟走街 12 个采样点（`e0-long-walk.json`）fps 55–60，JS heap 12–17 MB 无单向增长；录屏 `docs/evidence/e0/e0-walk.webm`（18.9 s 压缩）与 `e0-walk-3min.webm`（3 分钟压缩版）。`docs/PLAYTEST_E0.md` 写了 22 条真实问题；`docs/PERFORMANCE.md` 加真机数据。
- **E-Borrow**：拷贝 `scripts/borrow_check.py`；`docs/BORROW_LEDGER.csv` 46 行（seen 46 / deep 42 / smoke 11 / load_bearing 7 / base 2 / skill_mcp 2），`logs/borrow/*.txt` 11 份真实冒烟输出（`scripts/borrow-smoke.mjs`）；`ARCHITECTURE_BORROW_AUDIT.md`、`OWN_CODE_JUSTIFICATION.md`、`FUSION_ARCHITECTURE.md`、`BORROW_RETRO.md` 已写；`npm run gate` 接入 `check:borrow` 并通过。
- **未完成**：EB.5 实际替换（howler/yuka/nipplejs/fontsource 尚未接入，台账标 defer）；E1–E9 未做（见 ROADMAP 未勾项）。
- **未验证**：3 分钟走街的 3 分钟录屏经 ffmpeg 压缩（640 宽，无音轨）；`memory` 采样来自 `performance.memory` 近似值；GB 级长时挂机未做。

## 2026-12-18 · 长程续轮（E1 设计切片）

- 提交 `0868e10`：G1 设计文档五份 + 评审记录；自托管字体（Noto Sans SC 400/700 子集 + ZCOOL XiaoWei 子集）；`src/ui/icons.ts` 扩为 24 枚统一线性图标；`style.css` 字体切换；隐私扫描放行自托管字体；补齐 ROADMAP E1.5 残缺文案。
- 验证：`npm run gate` 绿；89 单测通过；`npm run build` 与 `check:bundle` 通过（JS 175.29 kB / 200 kB，CSS 3.21 kB / 15 kB）。
- 未完成：E1.5 控件重绘、E2–E9 全部、DoD 未达标；G1 临时评分未过线，详见 `docs/design/REVIEW.md`。

## 2026-12-18 · 接手基线

- 命令：`npm run gate`；退出码 0。
- 原始输出：

```text
> shiomi-street@1.0.0 gate
> npm run privacy && npm run lint && npm run format:check && npm run check:lines && npm run check:arch && npm run check:borrow && npm run typecheck

privacy-scan: 0 hits
eslint .（通过）
prettier --check .：All matched files use Prettier code style!
check-lines: OK (max 500 lines per src file)
depcruise：no dependency violations found (53 modules, 156 dependencies cruised)
借用画像 compact；实测 {'seen': 46, 'deep': 42, 'smoke': 11, 'load_bearing': 7, 'base': 2, 'skill_mcp': 2}
警告： jsdom：许可证 NOASSERTION 不在白名单，需人工确认
通过：借用优先硬指标全部达标。
tsc --noEmit（通过）
```

- 基线状态：绿。工作树原有未提交的 `package.json` / `package-lock.json` 变更，已安装 `@fontsource/noto-sans-sc`、`@fontsource/zcool-xiaowei`、`howler`、`nipplejs`、`yuka`，但代码尚未真正接入；本轮将完成接入并删除对应自写实现。

## 2026-12-18 · G1 推进中（第 1 小时记录）

- 已提交：`d4f1647`（世界模型契约 + schema + ajv 门禁）、`c9bbf87`（活街：Yuka 街坊、日记、22 家店互动、Howler 音频、nipplejs 摇杆、CC0 Kenney 人物与道具）。
- 已完成并勾选：EB.5、E1.5、E2.1–E2.4、E3.1–E3.4、E4.1–E4.3、E5.1–E5.2、E6.2、E7.1–E7.3、E8.1（部分待录屏）。E6.1 降为 `[~]`（中配 30 fps 无实体机数据）。
- 进行中：30 分钟长走内存采样（后台，约 23:20 结束）；E4.2 雨点涟漪/玻璃雨痕/店内暖光已改待提交；全量 E2E 16 条重跑中；随后录 60 秒预告片、干净克隆演练、全量测试连续 3 遍并提交。

## 2026-12-18 · G1 收尾（E1.5–E9 主体完成，待作者验收）

### 提交列表（本窗口，按主题）

- `d4f1647` feat(world): 世界模型契约 + JSON Schema + ajv 校验入 gate
- `c9bbf87` feat(street): Yuka 街坊、日记、22 家店互动、Howler 音频、nipplejs 摇杆、CC0 Kenney 人物与道具
- `2696ab8` feat(visuals): 雨点涟漪、玻璃雨痕、店内暖光；G1 测试与文档
- `353f52f` test(evidence): 30 分钟内存采样、破坏性检查、60 秒预告片、刷新 LATEST 截图
- `50504d6` fix(privacy): 干净克隆演练发现的符号链接目录 EISDIR 修复
- 本收尾提交：docs/PROGRESS/ROADMAP/证据收口

### 验证结果（全部可复跑）

- gate：退出码 0（下方原样输出）。
- 单测：14 文件 128/128 通过（含 `tests/unit/contrast.test.ts` 10 组 WCAG AA 配色 ≥4.5:1、`worldModel.test.ts`）。
- 构建与体积：首屏 208.61/215 kB gzip；按需分块 33.77/40；3D 分块 15.12/20；CSS 4.55/15；HTML 1.46/5。
- E2E：16/16 通过，连续 3 遍（干净克隆 7.0m + 主仓库 verify 7.9m / 7.5m），含新增触屏 CDP 拖动摇杆用例。
- 真机 GPU（Apple M5 Metal）：桌面 bootMs 605–1283 ms、街面 60 fps、draws ≈209、triangles 486,430；移动端 bootMs 473 ms；12 街坊 4 秒内 6 人移动；5 个音频文件均被请求（`docs/evidence/m1/playtest.json`）。
- 30 分钟长走：60 采样点，堆前 1/3 22.39 MB → 后 1/3 24.09 MB（+1.70 MB，峰值 30.75 MB），fps 59–60，0 错误，verdict=pass（`docs/evidence/m1/memory-30min.json`）。
- 破坏性检查：13/13 通过（`docs/evidence/m1/destructive.json`）。
- 60 秒预告片：`docs/evidence/m1/trailer-60s.webm`（`scripts/trailer.mjs`，Metal 有头）。
- 干净克隆：`npm ci` → gate → 128 单测 → build → bundle → 16 E2E 全通过（`docs/evidence/m1/hardening.txt`）。

### ROADMAP 勾选

- 已完成 `[x]`：EB.5、E1.5、E2.1–E2.4、E3.1–E3.4、E4.1–E4.3、E5.1–E5.2、E6.2、E6.3、E7.1–E7.3、E8.1、E9.2。
- `[~]`：E6.1（M5 60 fps 已写入；中配 30 fps 无实体机数据，见 `docs/KNOWN_ISSUES.md` 第 1 条）、E9.1（红队子 Agent / 破坏性 / 30 分钟挂机已完成；30 分钟真人新手演练未执行，无第二人参与）。
- E9 红队结论与处理见 `REVIEW_LOG.md`（P0/P1 为 0；P2 已修复或如实记录）。
- 未推送、未部署、未注册账号；GitHub Actions 与 Pages 远端状态需作者推送后确认。

### 收尾总检查（原样输出）

```text
> shiomi-street@1.0.0 gate
> npm run privacy && npm run lint && npm run format:check && npm run check:lines && npm run check:arch && npm run check:world && npm run check:borrow && npm run typecheck


> shiomi-street@1.0.0 privacy
> node scripts/privacy-scan.mjs

privacy-scan: 0 hits

> shiomi-street@1.0.0 lint
> eslint .


> shiomi-street@1.0.0 format:check
> prettier --check .

Checking formatting...
All matched files use Prettier code style!

> shiomi-street@1.0.0 check:lines
> node scripts/check-lines.mjs

check-lines: OK (max 500 lines per src file)

> shiomi-street@1.0.0 check:arch
> depcruise src --config .dependency-cruiser.cjs --output-type err


✔ no dependency violations found (74 modules, 229 dependencies cruised)


> shiomi-street@1.0.0 check:world
> node scripts/check-world-model.mjs

world_model: OK（18 个地点 / 12 位人物 / 8 条关系）

> shiomi-street@1.0.0 check:borrow
> python3 scripts/borrow_check.py --ledger docs/BORROW_LEDGER.csv --profile compact

画像 compact；达标线 {'seen': 40, 'deep': 14, 'smoke': 10, 'load_bearing': 7, 'base': 2, 'skill_mcp': 2}
实测 {'seen': 47, 'deep': 44, 'smoke': 17, 'load_bearing': 11, 'base': 2, 'skill_mcp': 2}
  警告： jsdom：许可证 NOASSERTION 不在白名单，需人工确认

通过：借用优先硬指标全部达标。

> shiomi-street@1.0.0 typecheck
> tsc --noEmit
```

## 2026-12-19 · 第二轮（回应初评，6 项）

### 提交列表（本窗口，按主题）

- `32ba612` fix(ui): keep mobile HUD brand and minimap strip on one line at 390x844
- `47cbbcb` fix(lighting): lift sun angle so building shadow no longer bands across street center
- `89d9c50` feat(content): expand enterable shops to 11 and vary NPC greetings by familiarity and period
- `d4cb6fa` test(loop): add 3-minute stranger loop script, scorecard and automated run evidence
- `d9f326d` docs(delivery): document online play link, static hosting check and deploy steps
- 本收尾提交：docs/screenshots 重拍与联系表、文档状态收口

### 各项结果

- **手机端 HUD**：390×844 下字标「汐见街」单行、小地图「南街入口 / 001 m」不断行、当前位置移到左上避开摇杆；E2E 断言 `getClientRects().length === 1` 与视口内不裁切；重拍 `LATEST_HOME_mobile.png`，新增 `09-mobile-interior.png`。
- **道路中央深色斜带**：对照实验（仅关 `sun.castShadow`）确认是方向光楼影而非错误网格/阴影贴图边界；光源从 `(-34,52,z+25)` 调到 `(-12,62,z+16)`，傍晚太阳权重 1.04→0.88、半球光 1.09→1.20；写入 `docs/design/SHADOWS.md`，重拍 `LATEST_CORE_desktop.png`。
- **可入室内店铺 4→11**：新增汽水（波子汽水、露台冰室）、器物（余白器物、木野工房）、游戏厅（八比特）、唱片（南岸唱片、回声乐器）4 类；补室内货架/桌椅与碰撞、门口留出通道；每家沿用 `shop_interactions.json` 小互动；汽水/器物营业时间覆盖默认傍晚。
- **规则对话**：`world_model.json` 新增 `greetings`（acquaintance/familiar 双语），开场 = 熟悉度前缀 × 时段台词（每人物最多 12 种），另修复交付选项文案为「把街角明信片交给米娜」；不接大模型。
- **3 分钟陌生人闭环**：`scripts/stranger-loop.mjs` 自动走查 4/4、16.52 s；`docs/STRANGER_LOOP.md` 含走查脚本与计分表；真人版 `[~]` 写入 `NEEDS_AUTHOR.md`。
- **可玩链接就绪**：`dist/` 在普通静态服务器子路径直接运行（`docs/evidence/m1/static-host.txt`）；README 首屏「在线试玩」段落写清 Pages 地址与部署说明；`NEEDS_AUTHOR.md` 写明推送/部署步骤与线上核对命令。
- **截图重拍**：01–08 全部重拍（1024×640 Metal），新增 09 手机端室内（390×844 @2x）；`docs/screenshots/CONTACT_SHEET.md` 联系表入库。

### 全量验证（2026-12-19）

- `npm run verify`：通过。gate 全绿；单测 14 文件 130/130；构建成功；首屏 210.08/215 kB gzip，按需 33.77/40，3D 15.12/20，CSS 4.67/15，HTML 1.46/5；E2E 17/17，5.3 m。
- 真机 Metal：bootMs 286 ms；街面 60.02 fps、draws 210、triangles 466,834；12 街坊 4 s 内 6 人移动；5 音频均请求（`docs/evidence/m1/playtest.json`）。
- 证据汇总：`docs/evidence/m1/hardening-round2.txt`、`stranger-loop.json`、`static-host.txt`。

### 未验证 / 待作者（`[~]`）

- 3 分钟陌生人闭环真人版；推送、Actions 与 Pages 远端；实体手机/手柄/读屏；中配 30 fps 档位。见 `NEEDS_AUTHOR.md`。

## 2026-12-19 · V2 去人群、世界路径与生活痕迹

### 完成内容

- **删除全部人形**：12 个 Kenney 人物 glb 与 colormap、`src/world/npcs.ts`、`characterModels.ts`、`npcRuntime.ts`、`dialogueController.ts` 全部删除；卸载 Yuka（台账 S14 改 reject）。`src/world/sceneAudit.ts` 扫描场景图，单测与 E2E 断言 `humanoids === 0`；真机取证 `docs/evidence/v2/playtest.json` 各机位均为 0。
- **生活痕迹**：`src/world/traces.ts` 程序化生成 12 扇亮窗、6 个蒸汽/炊烟发射器、8 处门口小物、4 只猫（自行车/灯笼沿用街面）；亮窗与蒸汽随夜晚混合度变化。
- **店主留言替代对话**：`src/core/data/shop_notes.json` 22 店 × 4 时段 × 陌生/点头/熟悉前缀（双语，每家最多 12 种组合）+ `src/core/shopNotes.ts`；做店内小事使 `journal.familiarity[店名] +1`，日记写入 `kind: 'note'`；`shopSheetHtml` 展示留言；E2E 与自动走查验证跨刷新保留。
- **世界路径 390 m**：商业街 → 石桥（z -100…-156，拱顶 y=2.4）→ 神社石阶与鸟居（-156…-212，平台 y=6.6）→ 山坡小径（-212…-260，中心线 `6·sin(πt)`）→ 古堡庭院（-260…-290，y=15，立面 z≈-292）。`src/core/chunks.ts` 定义锚点/走廊/标高/进度；`collision.ts`、`movement.ts`、`navigation.ts`、`save` 出生点保持兼容。
- **分段按需加载与回退**：`src/world/chunkWorld.ts` 5 个 chunk（street 常驻，其余按 z 加载/卸载），占位几何合并网格 + detail LOD（<82 m）；`heroAssets.ts` 解析 `public/models/hero/manifest.json`，placeholder/超预算/缺失时回退占位并记入 `chunks.fallback`，`delivered` 且 ≤30k tris 才动态加载 GLTFLoader；`?qa` 输出 `chunks` 与 `humanoids`。
- **渲染与素材**：Poly Haven CC0（1 HDR + 3 贴图）经 `environment.ts` PMREM 与 `chunkWorld.ts` 材质接入；`postprocessing` Bloom 动态导入（失败回退直渲）；雾密度傍晚调到 0.0085（与 `WORLD_PATH.md` 一致）；`renderer.info.autoReset=false` 每帧 reset 以保留 draws 读数。
- **glTF 压缩管线**：`scripts/optimize-gltf.mjs`（@gltf-transform/core+functions weld/dedup/prune，无 hero glb 时跳过并记录）+ `scripts/check-hero.mjs`；样例 `lantern.glb` 烟测通过（`docs/evidence/v2/gltf-transform.json`、`logs/borrow/gltf-transform.txt`）。
- **证据与脚本**：`scripts/path-walk.mjs` 自动走通 77.14 s（`docs/evidence/v2/path-walk.json`）；`scripts/stranger-loop.mjs` 改为店主留言闭环 4/4、4.24 s；`scripts/teaser.mjs` 录 10 s 试片；`scripts/milestone-playtest.mjs v2` 真机取证并刷新 LATEST/V2 vista；`scripts/screenshots.mjs` 重拍 03 改为 `03-keeper-note.png`（旧 `03-dialogue.png` 删除）；`scripts/trailer.mjs` 对话段改为走石桥。
- **文档**：`docs/design/WORLD_PATH.md`、`public/models/hero/manifest.json`、`ROADMAP_LONGRUN.md`（V2 epics 勾选，V4 与盲评 `[~]`）、`README.md`、`docs/product/{PRODUCT,ONE_PAGER}.md`、`docs/ASSETS.md`、`docs/THIRD_PARTY_LICENSES.md`、`docs/BORROW_LEDGER.csv`（S14 reject / S19 adopt / S30 更新 / 新增 S48 Poly Haven、S49 gltf-transform）、`docs/WORLD_MODEL.md`、`docs/STRANGER_LOOP.md`、`docs/screenshots/CONTACT_SHEET.md`、`NEEDS_AUTHOR.md`（试片确认/hero 交付/盲评/真人走查/部署均 `[~]`）。

### 验证结果（2026-12-19）

- 真机 Metal（Apple M5）：bootMs 783 ms；街面 60.0 fps、draws 251、triangles 459,067、humanoids 0；石桥/神社/山坡/古堡 54.7–60.1 fps；5 个音频均请求；手机端 390×844 可玩、bootMs 418 ms。
- 路径自动走通：77.14 s 到古堡庭院（z=-288.64，y=16.69），0 错误，`pass: true`。
- 陌生人闭环：4/4，4.24 s，`pass: true`。
- 借用台账：compact 达标（seen 49 / deep 46 / smoke 19 / load_bearing 11 / base 2 / skill_mcp 2）。
- 体积预算：首屏 212.18/215 kB gzip；按需 37.11/40；3D 15.1/20；CSS 4.67/15；HTML 1.46/5。
- `npm run gate` 通过；`npm run test:unit` 18 文件 144/144 通过（core 覆盖率 97.88% 行 / 95% 分支）；`npm run build` + `npm run check:bundle` 通过；E2E 18/18 通过（8.8 m，含世界路径、店主留言、手机端 HUD）。

### 未验证 / 待作者（`[~]`）

- 10 秒试片作者确认；hero 资产交付与替换；三张 vista 的 G2 盲评与 G3-V2 身份；3 分钟陌生人闭环真人版；推送/部署/线上核对；实体手机、手柄、读屏、集成显卡 ≥45 fps。详见 `NEEDS_AUTHOR.md`。

## 2026-12-19 夜 · hero_bridge 交付（Claude）

- 新增 `public/models/hero/hero_bridge.glb`（4,384 三角面，2.2 MB，WebP 贴图）与 `assets-src/hero_bridge/`（可复现脚本）；`manifest.json` 中 `bridge` 置为 `delivered`。
- 运行时：`chunkWorld.ts` 将占位桥体拆到 `stand` 组，加载英雄资产后只隐藏 `stand`，保留河面/两岸；按 `anchor` 平移模型；顺带修复“hero 加载后下一帧又把 `core.visible` 置回 true”的隐患（现在每帧按 `heroLoaded` 隐藏占位体）。构建器与材质表拆到 `chunkBuilder.ts`，使 `chunkWorld.ts` 回到 ≤500 行。
- `privacy-scan` 放行自产 hero 资产及其源贴图、已登记的 AI 参考图（`docs/design/refs_ai/`）。
- 验证：`npm run gate` 通过；`npm run test:unit` 144/144；`npm run build` + `check:bundle` 通过（3D 分块 15.11/20 kB）；`check:hero` ok（delivered 1，placeholders 6）；e2e「世界路径」通过（`heroLoaded` 含 `bridge`，`fallback` 不含）；实机截图 `docs/screenshots/hero_bridge_*.png`。
- 未验证：三张 vista 的 G2 盲评；其余 6 个 hero 资产仍为占位。

## 2026-12-19 23:58 · 接手（Zcode 窗口）与 hero_bridge v1 冻结

- 接手核对 15 个未提交项（Claude 交付的写实风 `hero_bridge.glb` 4,384 三角面 + `assets-src/hero_bridge/`、`chunkWorld.ts`/`chunkBuilder.ts` 拆分、manifest、privacy-scan 放行、测试修改、3 张实机截图、6 张 AI 参考图与登记）。逐项看过 diff；`.trae-html-share-packages/` 是 IDE 导出包，改入 `.gitignore` 不入库（DECISIONS D-002）。
- 验证（本机，Node v24.19）：`npm run check:hero` ok（delivered 1 / placeholders 6）；`npm run gate` 通过（借用台账 seen 49 / deep 46 / smoke 19 / load_bearing 11）；`npm run test:unit` 18 文件 144/144（core 97.88% 行）；`npm run build` 通过；`npm run check:bundle` 通过（首屏 212.18/215 kB、按需 37.22/40、3D 15.11/20）；`npm run test:e2e` 18/18（6.5 分钟，SwiftShader）。
- 发现的缺口（未阻塞冻结，排入 T-S1.7）：`npm run assets:optimize` 读不了带 `EXT_texture_webp` 的 GLB（`@gltf-transform/core` 未注册 `@gltf-transform/extensions`）；`check:hero` 的 triangles/bbox 是手填不是实测。
- 仓库没有 `PLAN.md / NEXT_ACTION.md / DECISIONS.md / HANDOFF.md / AUTHOR_FACTS.md`，也没有 `Makefile`（`make accept` 待建，T-M0.3）。已按手册 §1 建立。
- **风格变更**：作者要求日漫风（`06_汐见街美术方向_日漫风.md`，新海诚式背景美术 + 轻度卡通渲染）。本次冻结的 `hero_bridge` 仍是写实风 v1，只作形体/尺寸/约定基线；下一步按 06 重做风格（T-S1.0b），其余 6 个资产一开始就按日漫风做。`refs_ai/ASSETS_AI.md` 顶部已加“风格不采用，仅作构图参考”。

## 2026-12-20 00:30 · T-S1.0a 全局日漫风格层

- `src/world/toonPalette.ts`（世界色板 token，06 §3 逐项一致；3 阶渐变阈值、描边距离、调色与 Bloom 参数；纯函数）与 `src/world/toonStyle.ts`（`toonify(model)`：材质统一换成 `MeshToonMaterial` + 自定义补丁——按“实际受光 ÷ 应受光”得到含阴影贴图的受光系数，再按三阶渐变取色，加窄高光与边缘光，金属度 0；描边外壳识别为单独网格、共享深靛紫 `BackSide` 材质、按相机距离开关；`updateToonStyle(nightBlend)` 每帧刷新共用 uniform）。
- `chunkBuilder.ts` 的 `MAT` 全部接入同一套卡通材质（基色取世界色板）；`chunkWorld.ts` 加载英雄资产后调用 `toonify`，QA 暴露 `chunks.toonMeshes`；`engine/postfx.ts` 加调色（饱和度 ×1.2，阴影偏紫、高光偏橙）并把 Bloom 加强到 1.0 / 0.60 / 0.85；方向光颜色统一到 `core/daynight` 的 `PALETTE.sun`。
- 体积：按需分块曾因色板模块被单独分块而“账面 39.41 kB、实际 40.3 kB”，未改预算；改为 `postfx` 经 `toonStyle` 取 token、占位体不再加载 Poly Haven 照片贴图后，实测 37.44/40 kB；首屏 212.36/215 kB。3 张照片贴图（2.2 MB）从 `public/assets/polyhaven/` 删除并更新 `ASSETS.md` §2、台账 S48、`THIRD_PARTY_LICENSES.md`、`logs/borrow/polyhaven.txt`。
- 验证：`npm run gate` 通过；`npm run test:unit` 19 文件 153/153（新增 `toonStyle.test.ts` 9 条）；`npm run build` + `check:bundle` 通过；e2e `-g "世界路径|加载：|触屏"` 3/3（SwiftShader）；真机 Metal 截图 `docs/evidence/s1/style_{street,bridge_river,shrine_approach}.png`，console 无着色器错误（仅原有 `RGBELoader` 弃用警告）。
- `docs/design/ART_DIRECTION.md`（D2）成一页：核心隐喻、情绪、色板 token、字体、空间节奏、构图、动效与落地方式。
- 未验证：街面仍是原 PBR 材质（T-S4.2b 全局一致性）；水面暂无暖色倒影；天空仍是旧渐变。

## 2026-12-20 00:55 · T-S1.0b hero_bridge 重做日漫风 + T-S1.7 check:hero 实测

- 新建共享建模库 `assets-src/_lib/hero.py`（面片收集 → 焊接 → 倒角 → Blender 对象；描边外壳按闭合粗面片焊接后沿平滑法线外扩；GLB 导出；EEVEE 卡通预览）与手绘贴图库 `assets-src/_lib/paint.py`（低频色块 + 渐变 + 少量笔触）；`assets-src/rebuild.sh` 一条命令重建。
- `assets-src/hero_bridge/build_bridge.py` 改用共享库：形体、尺寸、桥面曲线 `2.4·sin(π·t)`、柱位、端柱、锚点不变；贴图换成大石块 / 大块铺石 / 素石（WebP 1024/512）；压顶、腰线、栏柱、端柱、拱券石加大倒角并分段（压顶与腰线随桥面曲线倾斜）；外壳 `outline_body`（0.035 m）与 `outline_posts`（0.02 m）。
- 导出结果：`hero_bridge.glb` 490 KB（v1 为 2.2 MB）；三角面 7,476 = 主网格 6,160 + 外壳 1,316（21.4%）；包围盒 8.165 × 6.819 × 56.029；只带 baseColor 贴图与顶点色、单面材质、`EXT_texture_webp`。
- `scripts/check-hero.mjs` 升级：新增 `scripts/lib/glb.mjs`（无依赖解析 GLB：三角面、节点变换后的包围盒、WebP 尺寸、材质、扩展），与 manifest 逐项比对（三角面相等、包围盒 ≤ 2 cm、贴图 WebP ≤ 2048、无 Draco、无金属度/法线贴图、自发光 1–3、外壳 ≤ 主网格 30%、名字不像人形）。`scripts/optimize-gltf.mjs` 注册 `@gltf-transform/extensions`（修掉读不了 WebP 的缺陷，`@gltf-transform/extensions@^4.5.1` 进 devDependencies），结果写到 `.cache/gltf-opt/`，`--adopt` 才覆盖源文件；对桥只省 0.2%。
- 风格层校准（`DECISIONS.md` D-012/D-013）：Bloom 阈值 0.74 / 软膝 0.2（原来把受光石材也晕开）；傍晚曝光 0.80、亮部系数 (1.10, 0.99, 0.84) 做成 token。
- 世界修正（D-015）：拆掉横在北路口 z=-109 的 48 m 挡墙与路中的树（`src/world/street.ts`）。
- 验证：`npm run check:hero` ok（delivered 1，实测全部吻合）；`npm run gate` 通过；单测 153/153；`npm run build` + `check:bundle` 通过；真机 Metal 截图 7 机位（`docs/screenshots/hero_bridge_*.png`，console 无着色器错误）；Blender 6 角度渲染 `hero_bridge_render_*.png`；评审包 `docs/review/gaes_pack/bridge/`（13 张）+ `READY`。
- 未验证：G-AES 评审（等 Antigravity）；街面与天空仍是旧风格（T-S4.2b）；水面暂无暖色倒影。
