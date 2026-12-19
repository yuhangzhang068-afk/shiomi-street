# PLAN · 汐见街（P6 v1.0）任务分解 WBS

> 标准：`_briefs/standards/P6_shiomi-street.md`（v1.0）、`06_汐见街美术方向_日漫风.md`（风格最高优先：新海诚式背景美术 + 轻度卡通渲染）、`05_汐见街英雄资产交付包.md`、`00_总章程`、`08_美学与设计标准`、`11_前期调研规范`。
> 状态：`[ ]` 未做 ｜ `[x]` 完成且有证据 ｜ `[~]` 卡住（见 `BLOCKED_*.md`）｜ `[>]` 进行中。
> 规则：每个任务结束 = 勾选此处 + 重写 `NEXT_ACTION.md` + 本地 commit（信息带任务编号）。阈值读自标准文件，不得放宽。
> v1（2026-12-19，Zcode 接手起草）→ v1.1（2026-12-20，作者定风格 A，执行顺序改为“全局风格层 → 桥重做 → 其余 6 个”）。G-RESEARCH 通过后升 v2（T-M0.4）。

## 0. 里程碑总览

| 里程碑 | 内容                                                          | 出口闸门                                             |
| ------ | ------------------------------------------------------------- | ---------------------------------------------------- |
| M0     | 冻结、状态文件、`make accept` 骨架、G-RESEARCH → PLAN v2      | `make accept` 可跑；DOSSIER 过 G-RESEARCH            |
| M1     | 全局日漫风格层 + S1 英雄资产 ×7（全部日漫风）                 | `check:hero` 7/7 delivered；每个资产过 05 §5 + 06 §5 |
| M2     | S2 世界与路径、S5 声音、S3 性能                               | S2/S5 自动测试全绿；S3 实测                          |
| M3     | S4 艺术审美（D1–D6）+ 加固与红队（S7 的 G-RED/G-TEST/G-SOAK） | G-AES、G-BLIND 评审包就绪                            |
| M4     | S6 作品集、S7 其余闸门、`make accept` 全绿                    | `ACCEPT_REPORT.md` 总判定 PASS                       |

## 1. M0 · 接手、冻结与调研

- [x] **T-M0.1** 冻结 hero_bridge 交付（15 个未提交项逐项核对；gate / unit / build / bundle / check:hero / e2e 全绿后本地提交）。标准：05 §5、总章程 R7。
- [x] **T-M0.2** 建立状态文件契约：`PLAN.md`、`NEXT_ACTION.md`、`DECISIONS.md`、`HANDOFF.md`、`AUTHOR_FACTS.md`、`STANDARD_ISSUE.md`。标准：手册 §1。
- [ ] **T-M0.3** `make accept` 骨架：`Makefile` + `scripts/accept.py` → `accept.json` / `ACCEPT_REPORT.md`；P6 每个编号（S1–S7、G-RESEARCH、S1.x/S2.x… 子条）都有一项；阈值读自 `P6_shiomi-street.md`；`QUICK=1` 只跑静态闸门与单测。未跑的写 `NOT-RUN` 按 FAIL 计。标准：总章程 §6、R4、G-TRACE。
- [ ] **T-M0.4** G-RESEARCH：`docs/research/DOSSIER_shiomi.md`，按 11 号规范七问与七节；联网实际打开页面，来源 ≥ 40（S1+S2 ≥ 20，覆盖 ≥ 4 类），逐字引文 ≤ 60 字 + URL + 日期，打不开写 `UNREACHABLE`，盲区 ≥ 10 条，“必须自研”每条 ≥ 3 个已排除候选；用 `_briefs/tools/qverify.py` 核对引文；第 6 节逐条落回本 PLAN → 升 v2。标准：11 §3–§5。
- [ ] **T-M0.5** `MILESTONE_M0.md` + `make accept` 一次。

## 2. M1 · S1 英雄资产（05 号交付包）

每个资产的完成定义（05 §5）：`npm run check:hero` delivered +1；`npm run gate`、`test:unit`、`build`、`check:bundle` 通过；对应 e2e 断言 `heroLoaded`；实机截图 ≥ 3 机位存 `docs/screenshots/hero_<name>_*.png`；登记 `manifest.json`、`docs/ASSETS.md` §5.1、`docs/THIRD_PARTY_LICENSES.md`、`PROGRESS.md`；源码与贴图在 `assets-src/<资产>/` 且一条命令可重建；`docs/review/gaes_pack/<资产名>/READY`。

每个资产的评审包另含 06 §5 的新增项：“是否像日本动画里的背景美术，而不是写实游戏”（中位数 ≥ 4，任一评审 ≤ 2 即不通过）。

- [x] **T-S1.0** `hero_bridge` 写实风 v1（Claude 交付的参考实现）：核对并冻结于 T-M0.1（`c56f913`），只作形体/尺寸/约定基线。标准：05 §1。
- [x] **T-S1.0a** 全局日漫风格层（06 §2，先于一切资产）：`src/world/toonStyle.ts` —— 世界色板 token（06 §3）、`toonify(model)`（3 阶渐变：暗部冷紫蓝 / 中间调 / 亮部暖橙；窄而亮高光；金属度 0；边缘光）、描边外壳（反向外壳 0.02–0.04 m，深靛紫，按距离开关）、调色参数（饱和度 +15–25%、阴影偏紫、高光偏橙）与 Bloom 参数；`chunkBuilder.ts` 的 `MAT` 接入同一套卡通材质；单测覆盖色板、渐变阈值、描边开关距离、参数范围；`docs/design/ART_DIRECTION.md` 写入色板 token。标准：06 §2.1–§2.5、§3。证据：`tests/unit/toonStyle.test.ts`（9 条）、`docs/evidence/s1/style_*.png`（真机 Metal，无着色器编译错误）；`assets:optimize` 的 WebP 读取修复合并进 T-S1.0b。
- [x] **T-S1.0b** `hero_bridge` 重做日漫风（06 §4）：形体、尺寸、桥面高度曲线 `2.4·sin(π·t)`、柱位（每 4 m，x=±2.90，顶高 +0.92）、锚点 `[0,0,-128]` 全部不变；换手绘低频贴图（石 / 铺面，1024 WebP）、加大倒角、简化石块（大而少）、加描边外壳（第二个网格，三角面 ≤ 原 +30%）；`assets-src/hero_bridge/` 改脚本重导出；e2e「世界路径」仍过；截图集 → `docs/review/gaes_pack/bridge/` + `READY`（2026-12-20 已建）。证据：GLB 7,476 三角面（主 6,160 + 外壳 1,316 = 21%），490 KB；`docs/screenshots/hero_bridge_*.png` 7 机位 + 6 角度渲染；e2e「世界路径」断言 `heroLoaded` 含 bridge、`toonMeshes > 0`。标准：06 §1、§2.2–§2.3、§4、§5。
- [ ] **T-S1.1** `hero_torii_steps`：`assets-src/torii_steps/build_torii_steps.py`（照 `hero_bridge/build_bridge.py` 结构）；下鸟居 z=-163 朱红、18 级石阶 z -160→-196（高度 = `pathElevation`）、两侧石灯笼座、过渡与平台 y=6.6（z -196→-212）、上鸟居 z=-198.5 ×0.82、小社殿 z≈-208.4 与注连绳；`buildShrine` 占位体拆进 `stand`（地形留 `core`）；e2e 神社断言改 `heroLoaded` 含 `shrine`。标准：S1、05 §3 行 1、§4。
- [ ] **T-S1.2** `hero_castle`：正立面 z=-292 朝南、主体、四座圆塔、中央主塔、≥ 20 扇暖窗（部分暗）、正门与台阶、屋顶女儿墙、庭院地面/院门/石灯（z -260→-290）；`buildCastle` 拆 `stand`；e2e 古堡断言改 `heroLoaded` 含 `castle`。标准：S1、05 §3 行 2。
- [ ] **T-S1.3** `hero_lamps` + 加载器接入：GLB 含石灯笼（自发光灯窗）；`src/core/chunks.ts` 写位置表（桥两端、石阶两侧、神社、庭院），`chunkWorld.ts` 按表克隆实例并替换 `lantern()` 占位；单测覆盖位置表（数量、落点高度 = `pathElevation`、不占可行走走廊）。标准：S1、05 §3 行 3、§4。
- [ ] **T-S1.4** 店铺门面加载器 + `hero_shop_akari`：门面只替换视觉，门洞/互动点/碰撞矩形不变（`shopFacade.ts` 的占位视觉进 `stand`，`block()` 碰撞照旧）；`hero_shop_akari.glb`（西侧，含门洞、招牌位、檐与窗）；先过 `npm run test:e2e` 的陌生人闭环用例（入店 / 店主留言 / 足迹日记）。标准：S1、05 §3 行 4、§4。
- [ ] **T-S1.5** `hero_shop_sen`（西侧）。标准：05 §3 行 5。
- [ ] **T-S1.6** `hero_shop_ushio`（东侧）。标准：05 §3 行 6。
- [x] **T-S1.7** `check:hero` 升级为实测（2026-12-20，`scripts/lib/glb.mjs` 解析 GLB；`assets:optimize` 注册 WebP 扩展）：解析 GLB 读三角面数与包围盒，与 manifest 的 `triangles` / `bbox` 比对（容差写入脚本），并校验 Y-up、米制、原点 = anchor、贴图 ≤ 2048、无 Draco、PBR 金属度-粗糙度、许可证 CC0-1.0、`source` 非空。标准：S1（“全部为实测”）。
- [>] **T-S1.8** 每个资产 6 个角度的 PNG 渲染证据（桥已完成：`hero_bridge_render_{south,river,river_north,side,under,high}.png`）（Blender 预览，`assets-src/<资产>/out/` → `docs/screenshots/hero_renders/<name>_{1..6}.png`）。标准：S1（渲染证据）。
- [ ] **T-S1.9** 风格一致性评审包：7 个资产同机位特写集 → `docs/review/gaes_pack/style_consistency/` + `READY`；3 位独立评审中位数 ≥ 4/5。评审非本窗口可做：出包后标 `[~]` 等评审。标准：S1。

## 3. M2 · S2 世界与路径、S5 声音、S3 性能

- [x] **T-S2.0** 拆掉横在北路口（z=-109）的 48 m 挡墙与路中的树（V1 街道尽头遗留，挡住石桥并占用去桥的路；`src/world/street.ts`，2026-12-20）。
- [ ] **T-S2.1** 路径自动走通 3 分钟档（步行 2.55 m/s 全程，记录用时；现有 `path-walk.mjs` 为奔跑档 77 s）。标准：S2。
- [ ] **T-S2.2** ≥ 10 条随机路线模糊测试（随机转向/按键序列 + 随机传送落点）：无穿模（`canPass` 恒真）、无卡死（N 秒内位移 > 阈值），证据 `docs/evidence/s2/fuzz-routes.json`。标准：S2。
- [ ] **T-S2.3** 脚底高度与碰撞自动测试：桥 `2.4·sin(π·t)`、石阶 18 级线性升到 6.4、平台 6.6、山坡 smoothstep、山顶 15，与 `WORLD_PATH.md` 逐段比对（单测 + e2e 实测 `y`）。标准：S2。
- [ ] **T-S2.4** 人形 = 0 自动扫描扩到 hero GLB 节点（加载后对 `hero-*` 子树同样跑 `auditScene`，并在 Blender 导出前扫描网格名）。标准：S2。
- [ ] **T-S2.5** 生活痕迹 ≥ 12 种类型清单化（`docs/design/TRACES.md`），自动测试断言每类在场景中实例数 > 0，且三张主 vista 的机位 82 m 内可见。标准：S2。
- [ ] **T-S3.1** 全路径 ≥ 60 fps（Apple M 系列，采样中位数）：`scripts/milestone-playtest.mjs` 沿路径 ≥ 12 个采样点（街、桥、神社、山坡、古堡），证据 `docs/evidence/s3/fps-path.json`。标准：S3。
- [ ] **T-S3.2** 手机视口 390×844 ≥ 30 fps（真机 Metal 模拟视口）。标准：S3。
- [ ] **T-S3.3** `check:bundle` 预算不放宽；hero 接入后各分块仍在限内。标准：S3。
- [ ] **T-S3.4** 集成显卡 ≥ 45 fps、实体手机：`PENDING-AUTHOR`（`AUTHOR_FACTS.md` B-1）。标准：S3。
- [ ] **T-S5.1** 环境音 ≥ 5 层（街、水、雨、风、远处钟/鸟）全部真实存在且随昼夜与雨天变化（`streetAudio.ts` + `generate-audio.mjs`）。标准：S5。
- [ ] **T-S5.2** 自动测试验证各音频被请求（网络层断言 5 个音频文件均 `request`）与混合（各层 gain 随 `nightBlend` / `rainBlend` / 位置变化，QA 暴露 `audio` 读数）。标准：S5。

## 4. M3 · S4 艺术审美（08 号 D1–D6）与加固

- [ ] **T-S4.1** D1 参考研究：`docs/design/refs/` ≥ 12 个一流参考（同类产品 + 跨领域标杆），每个附截图与“借什么 / 不借什么”（现有 `docs/design/RESEARCH.md` ≥ 8 + `refs_ai/` 6 张为素材，不是成品参考，需补齐）。标准：08 二 D1。
- [~] **T-S4.2** D2 `ART_DIRECTION.md` 一页（核心隐喻 = “日本动画电影里的背景美术”：暮色微雨、冷暖分离、干净通透；情绪关键词；色板 token 取 06 §3；字体；空间节奏；构图原则；动效原则）。已成页（隐喻、情绪、色板 token、字体、空间节奏、构图、动效、落地），色值由单测锁定；D2 的通过方式是独立评审通过，随 T-S4.7 的 G-AES 包一起送评，不自评。标准：08 二 D2、06 §1、§3。
- [ ] **T-S4.2b** 全局一致性（06 §2.5 的后半部分）：街道（`kit.ts` 的 `surface` 材质与着色器补丁）、`traces.ts`、天空（渐变 `#3A2E6B → #C45A8A → #F2A25A` + 手绘云）、后期（Bloom 加强、调色）、水面暖色倒影全部套同一风格层；三张主 vista 重拍且风格统一。日漫风参考图由别的窗口并行产出（`_briefs/hero_style/A_新海诚式.png`、`docs/design/refs_anime/`），到位后用于成对盲比。标准：06 §2.4–§2.5、§5。
- [ ] **T-S4.3** D3 线框 → 高保真（标题、HUD、面板各一张高保真稿）；评审通过再编码。标准：08 二 D3。
- [ ] **T-S4.4** D4 实现：只使用 D2 token；自动 lint（脚本扫描 `style.css` 与 `src/` 中的颜色/字号/间距是否在 token 内）。标准：08 二 D4、08 三。
- [ ] **T-S4.5** D5 度量：Playwright 脚本输出 `design_metrics.json`（首屏正文汉字、同层卡片数、字号档、有彩色种数、留白占比、交互元素数；3D HUD 常驻 ≤ 12 字）。标准：08 四。
- [ ] **T-S4.6** 固定截图集 20 张（12 张场景 vista + 8 张资产特写），冻结清单 `docs/screenshots/FROZEN_SET.md`（文件名 + sha256），之后不得换图。标准：S4。
- [ ] **T-S4.7** D6 G-AES 评审：≥ 24 张固定截图集 + 8 项打分表 → `docs/review/gaes_pack/full/` + `READY`；评审意见（`docs/review/GAES_gemini.md`）出现后按差异清单回到 D3 重设计。评审非本窗口可做：出包后标 `[~]`。标准：08 五、S4。
- [ ] **T-S4.8** G-BLIND：功能完整度、信息正确性、可读性各项 ≥ 4（评审包同上）。标准：S4、总章程 G-BLIND。
- [ ] **T-S7.1** G-TEST：单测 + e2e 连续 3 次全绿；核心逻辑覆盖率 ≥ 85%；无 flaky。标准：S7。
- [ ] **T-S7.2** G-SOAK：30 分钟压力 0 错误，内存末段相对首段增长 ≤ 20%（沿用 `scripts/long-walk.mjs`，hero 接入后重跑）。标准：总章程 G-SOAK（S3 的工程闸门）。
- [ ] **T-S7.3** G-RED：由不同模型族的子 Agent 做红队（破坏性输入、越权、凑数、断网、坏数据），P0 = 0 且 P1 = 0；本窗口先备 `scripts/red-team.mjs` 自动化部分与 `docs/review/RED_TEAM_PACK.md`。标准：S7。

## 5. M4 · 作品集与通用闸门、终验

- [ ] **T-S6.1** 60–90 秒预告片：headless 浏览器自动录制、可重复（扩展现有 `scripts/trailer.mjs` 到 ≥ 60 s，覆盖 5 个分段与 hero 资产）。标准：S6。
- [ ] **T-S6.2** 项目页（README 首屏）、技术说明（`docs/ARCHITECTURE.md` 更新 hero 管线）、资产来源与许可证清单（`docs/ASSETS.md`、`docs/THIRD_PARTY_LICENSES.md` 7 个 hero 全登记）。标准：S6。
- [ ] **T-S7.4** G-RUN：干净克隆 → 一条命令安装、测试、构建，连续 2 次全绿（`make accept` 内置，`scripts/accept.py` 做克隆演练）。标准：S7。
- [ ] **T-S7.5** G-SEC：仓库无密钥（`privacy-scan`）、无声明之外的外联、依赖许可证清单齐全、`npm audit` 高危 = 0。标准：S7。
- [ ] **T-S7.6** G-BORROW：seen ≥ 40、deep ≥ 25、load-bearing ≥ 8（当前 compact 画像为 49/46/11，已达标；hero 管线新增借用（Blender、gltf-transform）登记台账）。标准：S7。
- [ ] **T-S7.7** G-IDENT：与其他项目首屏遮 logo 并排可一眼分清；交互范式、配色、字体、导航四件套不同；出 `docs/review/IDENT_PACK.md`（并排图由 Claude 汇总，本窗口出汐见街一侧）。标准：S7。
- [ ] **T-S7.8** G-DOC：README、架构图、决策记录（`DECISIONS.md` + `docs/adr/`）、已知局限，陌生工程师可读懂。标准：S7。
- [ ] **T-S7.9** G-TRACE：追踪表 `docs/TRACE.md` + 脚本检查 P6 每个编号 → 证据文件覆盖 100%。标准：S7。
- [ ] **T-S7.10** `make accept` 全绿，`ACCEPT_REPORT.md` 总判定 PASS；`MILESTONE_M1..M4.md`、`WEEKLY_REPORT.md` 齐全。标准：总章程 §6、手册 §4。

## 6. 依赖与顺序

T-M0.1 → T-M0.2 → **T-S1.0a → T-S1.0b** → T-S1.1 → T-S1.2 → T-S1.3 → T-S1.4 → T-S1.5 → T-S1.6 → T-S1.7 → T-S1.8 → T-S1.9（作者 2026-12-20 指定的顺序：先全局风格层，再桥重做，再其余 6 个）；
T-M0.3（`make accept`）与 T-M0.4（G-RESEARCH，需联网）可在资产之间穿插，不阻塞 S1；
S1 完成 → T-S2.x / T-S3.x / T-S5.x（互不依赖，可并行）→ T-S4.x（含 T-S4.2b 全局一致性）→ T-S7.x → T-S6.x → 终验。

## 7. 已知风险

- 评审（G-AES、风格一致、G-BLIND、G-RED）必须由不同模型族完成；本窗口只能出包 + READY，状态如实标 `[~]`，不自评自过。
- hero 资产接入会改变绘制量：每个资产交付后都跑 `check:bundle` 与真机 fps 采样，不放宽预算。
- 贴图生成依赖 numpy + Pillow：本机用 `/opt/anaconda3/bin/python3`（系统 python3 没有），见 `HANDOFF.md`。
