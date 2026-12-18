# 性能报告（V2）

## 真机 GPU 实测（2026-12-19，V2 · `docs/evidence/v2/playtest.json`）

- 机型：Apple M5（8 核 GPU，Metal 4）；浏览器：Chromium 160.0.8195.19 有头模式，`--use-angle=metal`。
- WebGL 渲染器：`ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`（WebGL 2.0），**非软件渲染**。
- 桌面 1440×900：首屏 `bootMs = 783 ms`；站立 rAF 60.17 fps（`fps 60.02`，draws 251，triangles 459,067）；走街 rAF 60.11 fps；qualityTier=high；`humanoids: 0`。
- 世界路径各机位：石桥 57.3 fps（draws 79，tris 136,257）、神社 60.1 fps（46 / 4,847）、山坡 54.7 fps（48 / 5,469）、古堡 56.0 fps（38 / 3,717）；`chunks.fallback = [bridge, shrine, castle]`、`heroLoaded = []` 符合 hero 未交付预期。
- 生活痕迹与店主留言：灯里咖啡陌生档→点头档留言变化并写入日记；5 个音频文件均被请求。
- 移动端 390×844（触屏仿真）：`bootMs = 418 ms`，draws 222，triangles 455,741，qualityTier=high，触屏控件可见，`humanoids: 0`。
- 路径自动走通：`scripts/path-walk.mjs` 77.14 s 到古堡庭院（z=-288.64，y 1.67→16.71），0 错误；步行 2.55 m/s 约 152 s。
- 证据：`docs/evidence/v2/playtest.json`、`path-walk.json`、`stranger-loop.json`、`teaser.json`、`teaser-10s.webm`、`06-bridge.png`…`09-castle.png`。
- 说明：Bloom 由 postprocessing 动态导入，`renderer.info.autoReset=false` 后每帧 reset，draws 读数含 composer 多 pass，故较 G1 的 ~210 增至 ~251（预算 220 的 withinBudget 判定仅影响性能面板提示，不触发降档；是否上调预算见 `KNOWN_ISSUES.md`）。

## 真机 GPU 实测（2026-12-18，G1 · `docs/evidence/m1/playtest.json`，历史对照）

- 机型：Apple M5（8 核 GPU，Metal 4）；浏览器：Chromium 160.0.8195.19 有头模式，`--use-angle=metal`。
- WebGL 渲染器：`ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`（WebGL 2.0），**非软件渲染**。
- 桌面 1440×900（多次运行）：首屏 `bootMs = 475–1283 ms`（最近一次 1283 ms）；站立 rAF 60.2 fps（`streetQA().fps ≈ 60.0`，draws 209，triangles 486,430）；走街 rAF 60.17 fps（`fps ≈ 60.0`，draws 209，triangles 486,430）；qualityTier=high。
- 12 位街坊：4 秒采样 6 人发生位移（`npcs.movedWithin4s = 6`）；灯里咖啡店内小互动写入 3 条日记；与米娜对话熟悉度 1、日记 4 条；5 个音频文件均被请求（`audio.requestedFiles`）。
- 移动端 390×844（触屏仿真）：`bootMs = 473 ms`，draws 194，triangles 461,574，qualityTier=high，触屏控件可见。
- 档位说明：high / medium / low 三档与自动降档由 `src/core/performance.ts`、`src/engine/qualitySampler.ts` 实现并有单测；**未在独立中配实体设备上实测 30 fps 档位**（当前 M5 在高档即达 60 fps，自动降档不会触发），该缺口记录在 `docs/KNOWN_ISSUES.md`。
- 30 分钟长走内存采样（`scripts/long-walk.mjs 30 m1`，有头 Metal，每 30 秒采样共 60 点）：JS 堆前 1/3 均值 22.39 MB、后 1/3 均值 24.09 MB，**增长 +1.70 MB**（峰值 30.75 MB），fps 均值 59.0（首点为初始化前读数 0，其余 59.3–60），draws 最大 212，页面错误 0，`verdict = pass`。采样期间自动轮换昼夜/天气、往返走街并进出灯里咖啡做小互动。
- 证据：`docs/evidence/m1/playtest.json`、`docs/evidence/m1/memory-30min.json`、`docs/evidence/m1/destructive.json`、`docs/evidence/m1/01-title-desktop.png` … `05-mobile-walk.png`、`docs/screenshots/LATEST_*.png`。

## 真机 GPU 实测（2026-12-18，E0 基线，保留对照）

- 机型：Apple M5（8 核 GPU，Metal 4）；浏览器：Chromium 160.0.8195.19 有头模式，`--use-angle=metal`。
- WebGL 渲染器：`ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`（WebGL 2.0），**非软件渲染**。
- 首屏 `bootMs = 4577 ms`；站立 rAF 采样 60.07 fps；走街中 `streetQA().fps = 60.0`（打开性能面板后 55.4）。
- draws 185 / triangles 519,812，qualityTier=high。
- 3 分钟连续走街内存采样见 `docs/evidence/e0/e0-long-walk.json`。
- 证据：`docs/evidence/e0/playtest.json`、`docs/evidence/e0/e0-walk.webm`。
- 旧 SwiftShader 数据（bootMs 5371、fps 0）仅保留作历史对照，不再作为真机结论。

## 预算（`src/core/performance.ts`）

| 指标                     | 预算                             | 说明                                                                            |
| ------------------------ | -------------------------------- | ------------------------------------------------------------------------------- |
| 帧率目标                 | 45 FPS                           | 低于时计入慢帧并触发降档                                                        |
| 绘制调用                 | ≤ 220 / 帧                       | 超限判定 withinBudget=false                                                     |
| JS 堆内存                | ≤ 256 MB                         | 仅 Chromium `performance.memory` 可用时读取                                     |
| 画质档位 pixelRatio 上限 | high 1.55 / medium 1.1 / low 0.8 | 只降不升；连续慢帧再乘 0.85，下限 0.76                                          |
| JS 首屏包                | 215 kB gzip                      | size-limit 门禁（`dist/assets/index-*.js`，2026-12-18 由 200 调至 215）         |
| JS 按需分块              | 40 kB gzip                       | chunkWorld / postfx / 音频(Howler) / 触屏摇杆(nipplejs) / RGBELoader            |
| 3D 模型按需分块          | 20 kB gzip                       | GLTFLoader / BufferGeometryUtils / CC0 非人物道具（模型本体在 `public/assets`） |
| CSS / HTML               | 15 kB / 5 kB gzip                | size-limit 门禁                                                                 |

## 自动降档逻辑（`src/engine/qualitySampler.ts`）

每 1.5 秒（丢弃 >0.25s 的切后台大间隔帧）计算 `frames/period`；`nextQualityTier`：低于 37 FPS 计一次慢，连续 2 次慢（或低于 20 FPS 立即）降一档；档位切换即收紧 pixelRatio 并 `resize()`；同档连续慢帧再逐次压 ratio。降档状态不写存档，刷新后重新从 high 评估。

## 实测（2026-12-16，证据 `docs/evidence/C-perf.txt`）

环境：macOS，Node v22.23.2，Chromium headless + SwiftShader 软件渲染（`--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`），1024×640。

| 指标        | 实测                 | 说明                                                                 |
| ----------- | -------------------- | -------------------------------------------------------------------- |
| 首屏 bootMs | 5371 ms              | **软件渲染**下创建 WebGLRenderer + 装配场景 + 首帧；不能代表真机 GPU |
| 绘制调用    | 184 / 帧（≤220）     | 符合预算                                                             |
| 三角形      | 497,932              | 记录值                                                               |
| JS 堆       | ≈17.4 MB（面板读数） | ≤256 MB                                                              |
| FPS         | 0（采样窗口内无帧）  | 软件渲染单帧 >1.5s，读数无效；**真机帧率未测**                       |
| JS gzip     | 174.58 kB / 200 kB   | 通过                                                                 |
| CSS gzip    | 3.05 kB / 15 kB      | 通过                                                                 |
| HTML gzip   | 1.38 kB / 5 kB       | 通过                                                                 |

## 体积实测（2026-12-19，V2 接入后）

命令：`npm run build && npm run check:bundle`（size-limit 实际读数）。

| 指标             | 实测      | 预算   | 说明                                                                                   |
| ---------------- | --------- | ------ | -------------------------------------------------------------------------------------- |
| JS 首屏包 gzip   | 212.18 kB | 215 kB | 通过；含 three、世界模型、店主留言、chunks 逻辑与 HUD（V2 2026-12-19 实测）            |
| JS 按需分块 gzip | 37.11 kB  | 40 kB  | 通过；`chunkWorld` + `postfx` + `howlerEngine` + `touchJoysticks` + `RGBELoader`       |
| 3D 模型分块 gzip | 15.1 kB   | 20 kB  | 通过；`GLTFLoader` + `BufferGeometryUtils` + `gltfProps`（模型本体在 `public/assets`） |
| CSS gzip         | 4.67 kB   | 15 kB  | 通过（含手机端 HUD 单行/避让规则）                                                     |
| HTML gzip        | 1.46 kB   | 5 kB   | 通过                                                                                   |

预算变更记录：首屏包由 200 kB 调至 215 kB（第二轮实测 210.08 kB）；V2 因新增 chunks/店主留言/QA 字段升至 212.18 kB，仍低于 215 kB。
按需分块加入 `chunkWorld` 与 `postfx` 后由 33.77 升至 37.11 kB（仍低于 40 kB），Bloom 与世界路径均不进入首屏。
静态素材：Poly Haven 1 HDR + 3 JPG（约 3.5 MB）与 Kenney 5 个非人物道具 glb（约 48 kB）放在 `public/assets`，按需加载；
世界路径占位几何由 `chunkWorld` 程序化生成，hero 资产交付后按需加载并替换占位。

## 加载体验（C2）

`boot()` 通过 `hud.setLoadingProgress` 推进 `#loading-text/#loading-bar`：8（HUD 初始化）→22（灯光）→38（世界）→62→74→90→100（首帧），首帧后隐藏加载层并把 `bootMs` 写入 QA 状态。

## 结论与未验证

- 体积预算通过；降档逻辑有单元测试（`nextQualityTier` / `evaluatePerformance`）。
- 真机 Apple M5 Metal 实测 54.7–60.2 fps（V2，含 Bloom 与世界路径）；**集成显卡 ≥45 fps、实体手机帧率与中配 30 fps 档位未验证**（`[~]`，见 `NEEDS_AUTHOR.md` 第 6 节）。
- 早期 C 阶段 SwiftShader 数据仅作历史流水线记录，不作性能结论。
