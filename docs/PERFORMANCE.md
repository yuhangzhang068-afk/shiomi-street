# 性能报告（D1）

## 真机 GPU 实测（2026-12-18，E0）

- 机型：Apple M5（8 核 GPU，Metal 4）；浏览器：Chromium 160.0.8195.19 有头模式，`--use-angle=metal`。
- WebGL 渲染器：`ANGLE (Apple, ANGLE Metal Renderer: Apple M5, Unspecified Version)`（WebGL 2.0），**非软件渲染**。
- 首屏 `bootMs = 4577 ms`；站立 rAF 采样 60.07 fps；走街中 `streetQA().fps = 60.0`（打开性能面板后 55.4）。
- draws 185 / triangles 519,812，qualityTier=high。
- 3 分钟连续走街内存采样见 `docs/evidence/e0/e0-long-walk.json`。
- 证据：`docs/evidence/e0/playtest.json`、`docs/evidence/e0/e0-walk.webm`。
- 旧 SwiftShader 数据（bootMs 5371、fps 0）仅保留作历史对照，不再作为真机结论。

## 预算（`src/core/performance.ts`）

| 指标                     | 预算                             | 说明                                        |
| ------------------------ | -------------------------------- | ------------------------------------------- |
| 帧率目标                 | 45 FPS                           | 低于时计入慢帧并触发降档                    |
| 绘制调用                 | ≤ 220 / 帧                       | 超限判定 withinBudget=false                 |
| JS 堆内存                | ≤ 256 MB                         | 仅 Chromium `performance.memory` 可用时读取 |
| 画质档位 pixelRatio 上限 | high 1.55 / medium 1.1 / low 0.8 | 只降不升；连续慢帧再乘 0.85，下限 0.76      |
| JS 体积                  | 200 kB gzip                      | size-limit 门禁                             |
| CSS / HTML               | 15 kB / 5 kB gzip                | size-limit 门禁                             |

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

## 加载体验（C2）

`boot()` 通过 `hud.setLoadingProgress` 推进 `#loading-text/#loading-bar`：8（HUD 初始化）→22（灯光）→38（世界）→62→74→90→100（首帧），首帧后隐藏加载层并把 `bootMs` 写入 QA 状态。

## 结论与未验证

- 体积预算、绘制调用预算通过；降档逻辑有单元测试（`nextQualityTier` / `evaluatePerformance`）。
- **未在真实 GPU 设备上测量帧率、首屏时间与降档实际触发效果**；现有 fps/bootMs 只作软件渲染环境的流水线冒烟记录，不作对外性能宣称。
