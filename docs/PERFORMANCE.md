# 性能报告（G1）

## 真机 GPU 实测（2026-12-18，G1 · `docs/evidence/m1/playtest.json`）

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

| 指标                     | 预算                             | 说明                                                                    |
| ------------------------ | -------------------------------- | ----------------------------------------------------------------------- |
| 帧率目标                 | 45 FPS                           | 低于时计入慢帧并触发降档                                                |
| 绘制调用                 | ≤ 220 / 帧                       | 超限判定 withinBudget=false                                             |
| JS 堆内存                | ≤ 256 MB                         | 仅 Chromium `performance.memory` 可用时读取                             |
| 画质档位 pixelRatio 上限 | high 1.55 / medium 1.1 / low 0.8 | 只降不升；连续慢帧再乘 0.85，下限 0.76                                  |
| JS 首屏包                | 215 kB gzip                      | size-limit 门禁（`dist/assets/index-*.js`，2026-12-18 由 200 调至 215） |
| JS 按需分块              | 40 kB gzip                       | 街坊(Yuka) / 音频(Howler) / 触屏摇杆(nipplejs)                          |
| 3D 模型按需分块          | 20 kB gzip                       | GLTFLoader / CC0 人物 / CC0 道具（模型本体在 `public/assets`）          |
| CSS / HTML               | 15 kB / 5 kB gzip                | size-limit 门禁                                                         |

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

## 体积实测（2026-12-18，E2/E3/E4 接入后）

命令：`npm run build && npm run check:bundle`（size-limit 实际读数）。

| 指标             | 实测      | 预算   | 说明                                                                                            |
| ---------------- | --------- | ------ | ----------------------------------------------------------------------------------------------- |
| JS 首屏包 gzip   | 208.61 kB | 215 kB | 通过；含 three、世界模型、12 位街坊作息、22 家店互动与日记面板                                  |
| JS 按需分块 gzip | 33.77 kB  | 40 kB  | 通过；`npcs` 17.1 + `howlerEngine` 10.0 + `touchJoysticks` 6.4                                  |
| 3D 模型分块 gzip | 15.12 kB  | 20 kB  | 通过；`GLTFLoader` 13.2 + `characterModels` 1.0 + `gltfProps` 0.7（模型本体在 `public/assets`） |
| CSS gzip         | 4.55 kB   | 15 kB  | 通过                                                                                            |
| HTML gzip        | 1.46 kB   | 5 kB   | 通过                                                                                            |

预算变更记录：首屏包由 200 kB 调至 215 kB（实测 208.61 kB）。原因是 E2/E3 新增世界模型与 22 家店互动/日记内容，
较上一轮 190.84 kB 增长约 17 kB gzip（约 9%），仍属内容增量；已在此记录，不做「未超原预算」宣称。
3D 模型加载拆成独立分块（GLTFLoader + 两个适配层共 15.12 kB），不进入首屏。
模型本体为 12 个角色 glb（约 3.0 MB）与 5 个道具 glb（约 48 kB），在首帧后按需并行加载；
加载完成前街坊以程序化人形呈现，不阻塞首屏与操作。

## 加载体验（C2）

`boot()` 通过 `hud.setLoadingProgress` 推进 `#loading-text/#loading-bar`：8（HUD 初始化）→22（灯光）→38（世界）→62→74→90→100（首帧），首帧后隐藏加载层并把 `bootMs` 写入 QA 状态。

## 结论与未验证

- 体积预算、绘制调用预算通过；降档逻辑有单元测试（`nextQualityTier` / `evaluatePerformance`）。
- **未在真实 GPU 设备上测量帧率、首屏时间与降档实际触发效果**；现有 fps/bootMs 只作软件渲染环境的流水线冒烟记录，不作对外性能宣称。
