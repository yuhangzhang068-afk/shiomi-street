# DECISIONS · 自主决定记录（ADR 式，每条 ≤ 5 行）

> 依据 `10_长程执行手册与接力协议.md` §3 默认决策表；每条写：情形 → 决定 → 理由 → 影响。

## D-001 英雄资产压缩格式按 05 号交付包（WebP、不用 Draco）

- 情形：P6 S1 与 `WORLD_PATH.md` §6 写“网格 Draco；KTX2 或 WebP”，05 号交付包 §2 写“推荐 1024 WebP（`EXT_texture_webp`），不用 Draco”，参考实现 `hero_bridge.glb` 即 WebP + 无 Draco。
- 决定：按 05 执行（WebP 贴图、无 Draco、PBR 金属度-粗糙度、自发光灯窗）。
- 理由：05 是更晚、更具体的交付契约，且 05 §3 明确“照它的结构做后面 6 个”；与已交付的桥保持一致。
- 影响：已写 `STANDARD_ISSUE.md` SI-01，请 Claude 统一 P6 / WORLD_PATH / manifest `compression` 字段的口径；本窗口不改标准。

## D-002 `.trae-html-share-packages/` 不入库

- 情形：未跟踪目录，内容是 IDE 导出的 `index.html.zip`（页面 + CSS + 一个入口文件的快照），`privacy-scan` 早已排除它。
- 决定：加入 `.gitignore`，不提交。
- 理由：IDE 临时产物，不是交付物，也不该进干净克隆。

## D-003 `docs/design/refs_ai/`（6 张 AI 参考图，21 MB）入库

- 情形：未跟踪；`privacy-scan` 的放行项已为它们写好；05 号交付包把它们列为建模参照（`refs_ai/02_鸟居与石阶.png` 等）。
- 决定：连同 `ASSETS_AI.md` 登记一起提交；登记表末尾残留的 `STOP-POINT` 行删掉（那是出图 Agent 的进度标记，不是登记字段）。
- 理由：08 号 §8 要求生图产物必须登记工具、提示词、日期与许可；参照图是后续 6 个资产的验收依据，必须随仓库走。图片是 PNG 证据类，不受 2 MB 文本上限约束。

## D-004 贴图脚本用 `/opt/anaconda3/bin/python3` 运行

- 情形：`make_tex.py` 需要 numpy + Pillow；`/usr/local/bin/python3`（3.14）与 Blender 自带 Python（有 numpy、无 PIL）都不满足。
- 决定：贴图生成用 `/opt/anaconda3/bin/python3`（numpy 2.3.5、Pillow 13.0.0），建模导出用 `~/CreativeStudio/bin/blender`（5.2.5，经 `resource-guard` 串行）。
- 理由：不安装新依赖、不联网；两个解释器都是本机现成的。重建命令写进各资产的 README 与 `HANDOFF.md`。

## D-005 `make accept` 尚不存在，先建骨架再补全

- 情形：手册 §2 第 3 步要求接手时运行 `make accept QUICK=1`，仓库没有 `Makefile` 与 `scripts/accept.py`。
- 决定：接手时用现有等价命令（`check:hero` + `gate` + `test:unit` + `build` + `check:bundle` + `test:e2e`）确认状态并记入 PROGRESS；随后在 T-M0.3 建 `Makefile` + `scripts/accept.py`，未实现的闸门如实写 `NOT-RUN`（按 FAIL 计），不空着。
- 理由：R4（未验证 ≠ 通过）；闸门脚本本身要先跑起来才能成为“唯一真相”。

## D-006 店铺英雄门面：占位视觉进 `stand`，文字招牌由运行时叠加

- 情形：05 §4 要求“英雄门面只替换视觉，门洞、互动点、碰撞矩形不变”；现有店铺由 `kit.ts` 按材质/街段实例化合批，无法按单店隐藏；店名/英文招牌是 Canvas 文字图集，无法烘进 GLB。
- 决定：`kit.ts` 的 `instance()` 增加“批次标签”，英雄门面店铺的几何全部进独立组 `shop-stand-<name>`；文字面板（`panel()`）与碰撞（`block()`）、互动点计算保持原样、不进 stand。GLB 自带空白招牌板（“招牌位”），运行时文字面板仍贴在同一位置。
- 理由：碰撞与互动完全不动（它们只依赖 `catalog.ts` 数据）；文字可读性属于 G-BLIND 的信息正确性，不能丢。
- 影响：实现落在 T-S1.4；若实际效果有重叠/闪面，按截图回退到“文字面板随 GLB 一起偏移”的方案并记新决定。

## D-007 美术方向改为日漫风（作者 2026-12-19 夜决定，风格 A）

- 情形：作者要求 3D 建模做成日漫风；`06_汐见街美术方向_日漫风.md` 取代 `refs_ai/` 六张写实图的风格结论，并要求 `hero_bridge` 重做风格。
- 决定：写实风 v1 的桥先原样冻结提交（`c56f913`，作为形体/尺寸/约定基线），然后按作者指定顺序做：T-S1.0a 全局风格层（`toonStyle.ts` + `MAT` 接入）→ T-S1.0b 桥重做 → 其余 6 个资产一开始就按日漫风做。
- 理由：全局风格层是所有资产实机截图的前提（否则新资产与旧世界不协调，06 §2.5）；不等参考图，参考图由别的窗口并行产出。
- 影响：贴图从“照片级 PBR 噪点”改为“低频色块 + 笔触”，运行时着色不再依赖 glTF 的 PBR；05 §2 的“PBR 金属度-粗糙度”仍保留在 GLB 里（baseColor + emissive），但运行时统一换卡通材质。

## D-008 `PROGRESS.md` 与 `HANDOFF.md` 入库

- 情形：本地 `.git/info/exclude` 把 `PROGRESS.md`、`HANDOFF*.md`、`TODO.md`、`SPEC*.md` 列为“本地工作文件，从不提交”；手册 §2 却要求接手方在干净克隆里读 `PROGRESS.md` 末 80 行。
- 决定：从本地 exclude 去掉 `PROGRESS.md` 与 `HANDOFF*.md` 两条并入库；`TODO.md`、`SPEC*.md` 的排除保持不动。
- 理由：状态只存在文件里、换人要不丢，前提是文件随仓库走；两文件经 privacy 规则核对 0 命中（无本机路径、邮箱、外链）。

## D-009 `assets:optimize` 读不了 WebP 资产：随桥重做一起修

- 情形：`hero_bridge.glb` 用 `EXT_texture_webp`，`scripts/optimize-gltf.mjs` 的 `NodeIO` 没注册扩展，`npm run assets:optimize` 直接抛 `Missing required extension`（WORLD_PATH §6 的验收步骤之一，05 §5 的清单里没有它）。
- 决定：不阻塞冻结；在 T-S1.0b 重导出桥时一并修（给 `NodeIO` 注册 `@gltf-transform/extensions`，并把 `check:hero` 升级为解析 GLB 实测三角面与包围盒）。
- 理由：重做风格后每个资产都要走“导出 → 校验 → 压缩”这条链，先修链再产资产。

## D-010 预算不放宽：把被漏算的共享块并回已计数分块，并退役 3 张照片贴图

- 情形：风格层让 `toonPalette` 被 `chunkWorld` 与 `postfx` 两个按需分块共用，Rollup 把它单独分块，而 `.size-limit.json` 的文件清单不含它——账面 39.41 kB，实际约 40.3 kB，超 40 kB 上限。
- 决定：不改编译预算、不加新 glob 去凑；让 `postfx` 经 `toonStyle` 取 token（色板并入已计数的 `chunkWorld` 分块），并去掉占位体对 Poly Haven 照片贴图的加载（照片级 PBR 与 06 §1 的手绘方向相悖），删除 3 张无人使用的 JPG。实测 37.44/40 kB。
- 理由：R2（不缩当量）与 R7（报告诚实）；“体积预算不得放宽”是 P6 S3 原文。

## D-011 占位体与世界地形的基色直接取世界色板

- 情形：`chunkBuilder.ts` 的 `MAT` 接入卡通材质后，要么继续贴照片贴图，要么只用色板纯色。
- 决定：用色板纯色（石 `#B9B4C8`、木 `#7A4A3A`、瓦 `#4A4F78`、朱红 `#D2452E`、水 `#27456E`，草与树叶取偏冷的绿）。手绘贴图随各 hero 资产交付；街道与地形的共享手绘贴图放在 T-S4.2b。
- 理由：占位体马上会被 hero 资产替换；照片贴图叠在三阶渐变上既不卡通也不写实。Poly Haven HDRI 环境光继续用于街面反射。

## D-012 Bloom 只晕灯笼与窗：阈值 0.74、软膝 0.2

- 情形：首版把 Bloom 调成强度 1.0 / 阈值 0.60 / 软化 0.30，实机截图里受光石材（线性亮度约 0.4）也被晕开，桥面发白。
- 决定：强度 1.0、半径 0.85 不变（仍强于原 0.72），阈值 0.74、软化 0.2，让软膝从 0.54 才开始；单测改为断言“膝点 > 0.5 且阈值 < 1”，不再写死“阈值 ≤ 0.66”。
- 理由：06 §2.4 要的是“灯笼/窗口”加强，不是整体泛光；改测试阈值随决定一起写在这里，不偷偷改。

## D-013 傍晚曝光收到 0.80、亮部系数偏暖

- 情形：ACES 色调映射会把线性 0.46 提到约 0.59，受光面比色板的“石·亮部”亮一档，画面偏白。
- 决定：`TOON.duskExposure = 0.8`、`TOON.duskLight = (1.10, 0.99, 0.84)`（做成 token，单测断言亮部系数与暖调关系）。色板本身不动。

## D-014 描边外壳在 Blender 里烘成第二个网格

- 情形：06 §2.3 允许外壳作为同一 GLB 的第二个网格，也可运行时生成。
- 决定：在 Blender 里按“闭合粗面片 → 焊接 → 平滑法线外扩 0.02–0.035 m”生成 `outline_*` 网格并随 GLB 导出；运行时只换材质、按距离开关。比例按倒角后的真实三角面计（≤ 30%）。
- 理由：Blender 导出的硬边法线是分裂的，运行时沿法线外扩会在棱角处开缝；离线生成可控、零运行时成本。

## D-015 拆掉北路口的挡墙

- 情形：`street.ts` 在街道两端各立一堵 48 m 宽、4.3 m 高的挡墙并种树；北端那堵横在 z=-109，挡住石桥，树的碰撞盒落在去桥的路上。这是 V1“街道到此为止”的遗留，V2 把世界往北延伸后没有拆。
- 决定：只拆北端的墙与 |x| < 6 m 的树，保留牌楼与两侧的树；南端不动。
- 理由：P6 的世界是“商业街 → 石桥 → …”一条通路，S4 的构图原则是“中轴上是下一段的灯”；这处改动属于纠正与标准不符的旧实现，不是新增范围。

## D-016 F0 收敛：互动移出验收、相关文档/脚本/e2e 直接删除，互动源码与碰撞保留

- 情形：作者修订北极星（CR-3）：作品是可漫步的日漫风 3D 场景，不要求互动与可玩；仓库里仍有 V2 时代的陌生人闭环、店铺互动点、任务、收集、店主留言文档与用例。
- 决定：删除 `docs/STRANGER_LOOP.md`、`scripts/stranger-loop.mjs`、`docs/PLAYTEST_E0.md`、`docs/product/*`、`scripts/trailer.mjs`、`docs/design/REVIEW.md` 与根目录 `TODO.md`；e2e 删 5 条互动用例（新可入店铺小互动 / 店主留言 / 收集 / 任务面板 / 足迹日记），保留入店行走、世界路径、触屏与碰撞；`src/` 下互动源码保留可逆，不再进入验收；`FORM_PLAN.md` 中的本机绝对路径改写为相对措辞以通过隐私扫描。
- 理由：FORM_PLAN §2 与 SOP 元信息（过时/重复文档直接删除，`pre-sop-v1` 标签与 git 历史可还原）；保留源码避免无谓破坏，且碰撞是漫步稳定的一部分。

## D-017 共享库 `hero.py` 的 `roof()` 修正：相对中心求高、屋脊改沿 x

- 情形：`roof()` 的 `height()` 用 `abs(x)` / `abs(z)` 而不是相对屋顶中心 `(cx, cz)` 的距离；社殿中心 zL=-48.4 非零时，檐角上翘项被放大到 500 m 以上，预览出现尖刺。另原实现把脊放在 z 方向，正对社殿立面时看到的是山尖而不是水平屋脊。
- 决定：`dx, dz = abs(x - cx), abs(z - cz)`；`rx = min(ridge / 2, a)`，`s = 1 - max(max(0, dx - rx) / (a - rx), dz / b)`，即脊沿 x，`ridge=0` 四坡攒尖、`ridge=2a` 两坡；docstring 同步更新。当前只有 `hero_torii_steps` 调用，已重验预览与 GLB。
- 理由：和式社殿正立面应有水平正脊与两端鬼瓦；共享库错误会污染后续资产。

## D-018 F1.1 接入：神社地形留 core、占位视觉进 stand、灯座入资产

- 情形：`buildShrine` 原先把地形与占位视觉都塞进 `core`，hero 加载后整块 core 隐藏会露出空洞；神社段与山坡段在 z=-212 处地形高度必须逐格一致。
- 决定：神社种子地形用 `ridgeProfile/ridgeHeight` 生成并保留在 `core`（与山坡段共用剖面）；占位石阶/平台/挡墙/灯座/两座鸟居/小社殿视觉拆进 `stand`；hero 自带 18 级石阶、平台、鸟居、社殿与灯座，加锚点 `[0, 0, -160]` 放置；灯笼仍由 `detail` 的 `lantern()` 占位放在座面上，F1.3 `hero_lamps` 再替换。e2e `世界路径` 增加神社 `heroLoaded` 断言；`package.json` 的 `test:e2e` 改为 `PLAYWRIGHT_BROWSERS_PATH=${PLAYWRIGHT_BROWSERS_PATH:-.cache/ms-playwright}`，可用共享浏览器缓存覆盖。
- 理由：来源单一、无缝过渡；逐步替换避免一次性大改；不另行安装浏览器副本。

## D-019 F1.2 接入：古堡占位整体进 stand、资产自带庭院地面、`hero.py` roof 需成对调用

- 情形：原 `buildCastle` 把庭院/院门/塔楼/主楼/窗全部建在 `core`/`detail`，hero 加载后无处隐藏；`hero_castle` 资产自带庭院基座与铺地，且 `hero.roof()` 不接受 `hull=` 参数。
- 决定：`buildCastle(stand)` 全部占位视觉进 `stand`（hero 加载后隐藏）；资产庭院地面顶面 yL=0 = 世界 y 15 与 `pathElevation` 齐平，山坡小径 z=-260 接院门；`build_castle.py` 用 `roof_pair()` 同步写入 `roof` 与 `hull_roof` 两个目标；e2e 古堡断言由 `fallback` 占位改为 `heroLoaded` 含 `castle` 且 `fallback` 不含 `castle`。
- 理由：古堡 chunk 在地形上无独立地形网格（岩石基座即资产本身），占位整体进 stand 最干净，避免留下悬空占位碎片；屋顶描边与表面必须同参生成，否则描边错位。

## D-020 F1.3 石灯笼：位置表入 core、模板实例化、山坡灯位交替并退到走廊外

- 情形：`hero_lamps` 是单体石灯笼而非分段资产，需要判定在桥头/神社/山坡多处的落点；原地在 `buildShrine`/`buildHillside` 里直接写 `lantern()` 占位，位置散落且山坡灯实际全部落在右侧（`z % 8 === 0` 对 z=-214-4k 永不成立），灯位 x 偏移 2.0 落在可行走走廊（半宽 2.2）内。
- 决定：在 `src/core/chunks.ts` 增加 `LampSpot` 与 `lampSpots(chunk)` 纯函数作为唯一位置表：桥两端柱顶 4 盏（×0.62）、神社灯座 18 盏（座面高度）、山坡 12 盏（左右交替，偏移 2.35，y=脚下高度-0.2 嵌入坡肩），全部在可行走走廊外；`src/world/heroLamps.ts`（`HeroLamps`）加载一次后把模板网格卡通化，按分段生成 `InstancedMesh` 并随距离开关描边，`chunkWorld.ts` 用其替换占位灯笼组并移除占位；`ChunkStatus`/QA 增加 `heroLamps`，e2e 断言其变为 true；`tests/unit/chunks.test.ts` 覆盖数量、落点高度与 `isWalkable === false`。
- 理由：位置表纯函数可单测且与渲染解耦；实例化避免 34 盏 × 多材质产生上百 draw call；修正山坡灯单侧/占道问题。
