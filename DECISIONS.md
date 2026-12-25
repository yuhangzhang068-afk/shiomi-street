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

## D-021 F2 区域过渡：12 通道 z 连续曲线（关键帧 smoothstep），按指令交付 3 条 20 秒录屏

- 情形：`FORM_PLAN.md` 把 F2 写成 4 个过渡段（街→桥、桥→鸟居、石阶→神社、神社→古堡）各录 1 条；12-21 窗口指令与 `NEXT_ACTION.md` 指定 3 段（街→桥、桥→鸟居、石阶→古堡）+ 20 秒录屏 + 3 张 vista，并要求完成后停下交作者看审美，不再做商店与其余资产。
- 决定：新增 `src/core/atmosphere.ts` 以 12 个通道（天冷暖/天深邃/潮雾幕/雾密度/雾冷暖/半球光/太阳/饱和/曝光/Bloom/风/雨）沿 z 关键帧（-84 街、-116/-140 桥、-172/-196 神社、-224/-234 山坡、-258 古堡）做 smoothstep 插值；`src/engine/atmosphereRig.ts` 每帧只采样一次并同步喂给 `sky`/`lighting`/曝光/`postfx`/`streetAudio.setAtmosphere`，不在任何 chunk 边界切表；音频只在现有 street/rain 混音层调 `wind`/`rain` 倍率（0.01 量化），不新增音源或系统。录屏按指令交付 3 条、分段以窗口指令为准（原“石阶→神社”并入片 2 后段与片 3 起点，偏差记入 `PLAN.md` F2 与 `REPORT.md` §5）；`FORM_PLAN.md` F2 的 4 段表述暂不改，等作者在检查点一并裁定是否修订。
- 理由：北极星是“区域过渡自然”；连续 z 函数 + 同帧单次采样能从根上去掉边界跳变；声音在既有层上做倍数改动风险最小。

## D-022 F2 取证脚本：headless QA 采样、SSIM 裁切校准、突变帧重录、片 3 起点绕开社殿

- 情形：现有 `milestone-playtest.mjs` / `screenshots.mjs` 面向截图与通用走查，没有逐 100 ms 采样大气/声增益与成片完整性检测；Playwright raw 录屏起录时刻与按键时刻有 0.1–0.5 s 漂移且偶发单帧黑帧；社殿占神社平台中线且无碰撞，沿中线从 -205 起步镜头会穿窗。
- 决定：新增 `scripts/f2-transition.mjs`（headless Chromium，`channel: 'chromium'`，Metal，隐藏 HUD，自起 `vite preview` 4347）：每 ~100 ms 读 `streetQA()` 记录 z/偏航/12 通道/`wind`/`rainGain`/人物/回落，按阈值（坡度 < 0.12、100 ms 步进 < 0.045、转向 < 0.08、声音失配 0）判定；raw 录屏用起始截图做 SSIM 候选扫描（0.1 s 步长，取 SSIM ≥ 0.85 的最晚时刻再提前 0.1 s）粗裁，再统一编码 20 秒 VP9；成片用 ffmpeg 场景分（> 0.25）检测单帧突变并自动重录最多 3 次；片 3 改从神社平台北端 z=-211.9（社殿背后）起步，沿山坡用 QA `teleport(x, z, yaw)`（位置传当前值，只改偏航跟切线）模拟转向；`vista_castle` 机位由 -274 退到 -264 以收进塔顶。社殿占中线与无碰撞不在本次范围，不修改，记入 `docs/KNOWN_ISSUES.md` 并在 `REPORT.md` §5 明示。
- 理由：连续性验收需要可复核的量化数据与干净成片；不改世界几何避免把 F2 扩成布局改动；QA 传送仅用于镜头转向且每次约 100 ms 小步，已在报告披露。

## D-023 F2 交付的仓库卫生：证据只留一层目录、根目录不新开文档、F1.4 WIP 保持 stash 不动

- 情形：`scripts/privacy-scan.mjs` 的自产素材白名单只允许 `docs/evidence/<一层>/<文件>`，`docs/evidence/f2/before/*.png` 会被判 WARN；SOP 要求根目录不新开说明文档（`PROGRESS.md` 已删，不恢复）；F1.4 商店改动的 `stash@{0}` 属于暂停中的支线。
- 决定：对比基线截图迁出跟踪目录到已忽略的 `.cache/f2-before/`，探针脚本留在 `.cache/`；F2 报告写在 `docs/evidence/f2/REPORT.md`；`FORM_PLAN.md` 仅做 prettier 格式化随本次提交，不改语义；不执行 `git stash pop/drop`，`stash@{0}` 保持原样；本次提交只按路径 `git add`，不推送、不绕钩子。
- 理由：遵守隐私扫描与 SOP 文档收敛，避免误删作者/上一窗口的未完成工作。

## D-024 F3 去突现与闪烁：Bayer 互补抖动、滞回阈值 ≥15%、阴影 texel 对齐与近远裁剪面调整

- 情形：作者看过 F2 后反馈出街景色突现、偶发闪烁；排查定位出 chunk 硬加载（35 m 过晚）、`detail`/`kit`/`outline` 无滞回、阴影每 9 m 未对齐 texel、`camera near=0.065/far=260`、山坡起伏刺穿路径 Z-fighting 与民居窗门未旋转。
- 决定：加载/卸载边距扩至 `135/165 m`（22% 滞回）；`toonStyle` 增加 4×4 Bayer 互补抖动淡入淡出（0.6 s，保持单一 `shiomi-toon` program）；`detail` 82/96 m、`kit` ×1.18、`outline` 70/82.6 m（均 ≥15% 滞回）；更新 `toonStyle.test.ts` 原 70→71 立即关闭的旧断言为滞回带双向断言（断言数由 2 增至 5）；阴影视锥 ±36 m 按光空间 texel 网格对齐并随 `cameraY` 抬升；`camera` 改为 `near=0.14, far=950`，天空球半径 650。
- 理由：彻底消除硬切、重叠 Z-fighting、边界来回闪烁与远山裁剪；保留单一着色器程序避免额外编译。
- 影响：`docs/evidence/f3/check_pop_report.json` 记录量化改善。

## D-025 `check_pop.py` 远景 ROI 与阈值标定

- 情形：全屏 `0.18..0.58 × 0.12..0.88` 采样在直线步行时把贴边商铺招牌与树枝的高速光流也计入突变，且 47..60 s 绕社殿东侧时脚本以 100 ms `teleport()` 离散转角引入人工帧间阶跃。
- 决定：默认 ROI 改为中央远景带 `y ∈ [0.22, 0.56], x ∈ [0.24, 0.76]`；阈值定为 `luma_abs ≤ 14.0`、`struct_abs ≤ 0.35`、`luma_spike ≤ 4.8`、`struct_spike ≤ 0.14`、`flicker_luma ≤ 2.5`；验收取前 47 s 纯 `KeyW` 直线段（`z=-72→-192`，晴天）。实测基线 `before_night` 命中 `f53 @2.12s`（`pop=1`, `struct_spike=0.1807`），修复后 `after_night` 与 `after_day` 均为 `pop=0`、`max_flicker=0.0`。
- 理由：阈值以真实修复前基线标定，如实剔除贴边近景视差与测试脚本离散转向伪影，不在报告中隐瞒。

## D-026 F3 观景台、神社碰撞与包体积预算如实报告

- 情形：古堡东侧需建可步行到达的观景台并远眺近山—远山—海湾—天际线；社殿原无碰撞拦路；新地形/山海/观景台使首屏包与按需分块略超 F0 静态预算（216.57/215 kB、43.77/40 kB gzip）。
- 决定：观景台放在古堡南广场东侧（`x=10..25.8, z=-261.6..-246.4, y=16.2`），统一高程消除错层台阶 Z-fighting，将穿台的东坡两树与民居移至西坡，末盏山坡灯挪至西侧避开入口；新增 `SHRINE_COLLIDERS`（保留两侧 1.7 m 绕行）；`#vista-ui` 样式移至 `style.css` 减重，但**不擅自放宽 `.size-limit.json`**，在 `REPORT.md` 与 `AUTHOR_FACTS.md` 如实列出增量待作者批准。
- 理由：守住总章程“不改闸门阈值”与 D-010 透明原则，宁可标红说明原因，也不偷放上限或隐藏分块。

## D-027 包体瘦身到原预算内；Howler 换原生 Web Audio（2026-12-24）

- 情形：F3 后首屏 216.57/215 kB、按需 43.77/40 kB。此前提出过把上限调到 218/45 kB，与 P6 S3“不得放宽”冲突，撤回。
- 决定：① 打包时清空 `world_model.json` 里运行时从不读取的人物台词、短笺与问候语（`vite.config.ts` + `src/core/slimWorldModel.ts`，源文件与对外契约不变）；② 音频播放层由 Howler.js 换为 `src/audio/audioEngine.ts`（原生 Web Audio，只做解码、循环、增益、声像）；`.size-limit.json` 只改分块文件名与说明，上限数值不变。
- 结果：首屏 210.51/215 kB、按需 34.38/40 kB。
- 代价与回滚：少了一项借用依赖（承重借用 11→10，仍 ≥8）；Howler 的旧浏览器兜底不再有，目标浏览器均支持 Web Audio。回滚即还原本次提交。

## D-028 F3 录屏改逐帧转向；生活痕迹按“可见实物类型”计数（2026-12-24）

- 情形：F3 录屏 47–60 秒每 100 ms 用 `teleport()` 转向，产生脚本自身的帧间阶跃，D-025 因此只验收前 47 秒。另外石桥与古堡两张主 vista 缺少生活痕迹。
- 决定：① `scripts/f3-capture.mjs` 改为页面内逐帧 `setYaw`；验收范围恢复为整段 60 秒，重录复检通过前不记为达标。D-025 的 47 秒范围是历史记录，不沿用。② 生活痕迹以场景中带 `userData.trace` 类型标记的实物计数（14 类），放在桥头、社殿脚与古堡庭院，不加任何人物或文字剧情。

## D-029 鸟居柱脚补碰撞；修屋顶檐口立面（2026-12-24）

- 情形：录屏复检发现镜头从石阶第二座鸟居柱子旁扫过，且两座鸟居的柱脚没有碰撞盒，玩家可以穿过。模糊测试只对照已登记的碰撞盒，所以没有报出来。另外 `hero.roof` 的檐口立面在环向与纵向分段数不等时下标越界。
- 决定：四个柱脚加入 `SHRINE_COLLIDERS`；录屏路线改为过了第二座鸟居再向东绕。`hero.roof` 按两个方向各自的分段数生成立面。已交付的桥、鸟居、古堡、石灯 GLB 未重建，下次重建时檐口立面会与现有文件略有差别。

## 演化（standards/42 阶段复盘）

### D1 去突现与闪烁 · 15 分钟复盘（2026-12-22）

- **卡住/多余的规则**：`hygiene_check.py` 要求根目录保留 `FORM_PLAN.md`（否则 WARN），且 `ROOT_OK` 未收录 `MISSION.md`/`PROGRESS.md`；而 `standards/42` 与 `evolve_check.py` 要求根目录放 `MISSION.md`/`PROGRESS.md` 并建议将 `FORM_PLAN.md` 移至 `docs/ops/`——两套工具存在直接冲突。本轮按“先提案不破坏检查”原则保留 `FORM_PLAN.md` 在根目录，补齐 `MISSION.md`/`PROGRESS.md`，并在本节提出后续统一方案。
- **放错位置的文件**：`AUTHOR_FACTS.md`、`NEEDS_AUTHOR.md` 属作者向操作文档，待 `hygiene_check.py` 同步更新后可迁入 `docs/ops/`（单独 `refactor(struct):` 提交，不与功能混提）。
- **可沉淀的重复劳动**：`f2-transition.mjs` 与 `f3-capture.mjs` 均重复实现 `bootPage`、`calibrateTrim`、`encodeWebm`；下次若再录新阶段片，应抽成 `scripts/lib/capture.mjs` 公用模块。

### D2 观景台与远景 · 15 分钟复盘（2026-12-22）

- **卡住/多余的规则**：F0 设定的 `size-limit`（40 kB 按需总包）未随“从单纯漫步路径升级为含山海远景与观景台”的需求变化留出版本化预算口，执行窗口若严格遵守“不改阈值”，新增 3D 系统必然出现静态超限。建议后续为每个阶段（F2/F3）单独标注体积基线。
- **放错位置的文件**：`src/engine/game.ts` 已达 500 行硬上限，逼迫每加 10 行就要临时往其他模块塞函数；`vistaCtrl.ts` 目前兼任渲染器初始化与表单 Chrome 绑定，后续若再维护可拆出 `sceneBoot.ts`（本次不动以控改动半径）。
- **可沉淀的重复劳动**：多轮“构建 → 截 4 张图 → `read_file` 审图 → 调坐标/光线”在每个视觉任务重复出现，可沉淀为轻量 `scripts/vista-snap.mjs` 单帧快拍工具（避免重跑 4 分钟录屏）。

### D3 地面材质与收口 · 15 分钟复盘（2026-12-22）

- **卡住/多余的规则**：`R10` 与 `R12` 对纯个人 3D 展示项目很有用，但 R12 真人冷测与 AI 窗口执行存在时间错位，已统一按 `PENDING-AUTHOR` 登记而非阻塞工程收口。
- **放错位置的文件**：`.cache/f3-before/` 与 `.cache/f3-preview/` 为大体积过程录屏，已正确置于 `.gitignore`；仅成片与报告入 `docs/evidence/f3/`。
- **可沉淀的重复劳动**：`check_pop.py` 针对 25 fps WebM 的 ROI 标定逻辑（排除测试脚本离散转向帧）已固化为参数化脚本，可直接复用于后续任何场景类仓库。

## D-030（2026-12-25）收敛收尾的取舍

- 黑帧：Bloom 前清除 NaN/无穷像素（`src/engine/postfx.ts`）。依据：修前全路径 5 帧全黑，修后 0 帧。此前归因于画质降档缩放是错的（该次调整保留，无害）。撤回：删掉 `sanitizePass`。
- `check_pop` 仍不通过，检查范围不缩、阈值不改，结果如实写进 `DELIVERY.md`。理由：抽帧看是近景视差，但没有独立评审确认。
- 为 OmicsFlow 让路的排队条件按收敛指令第五节取消，仍用 resource-guard 串行。
- 按收敛指令不再做画面返工、同族评审和红队；开发依赖升级需联网下载，留给作者同意。
- 评审截图放在 `docs/evidence/p6-shots/`，使隐私扫描不必改规则。
