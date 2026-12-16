# 汐见漫步 · Shiomi Street

用第一人称逛一条雨后的现代商业步行街。傍晚从南端出发，往北经过咖啡馆、花室、书房、食堂、服饰店、游戏厅和放映室；全街两侧各 11 家店，步行范围约 199 米。可以入店、接任务、和 4 位行人对话、收集 6 件小物件、切换昼夜与小雨，并支持中英双语与全键位自定义。街道、人物、室内陈设、招牌、贴图与音效全部由项目代码生成，**不加载任何外部素材，也没有使用 AI 生成的写实图像**。

TypeScript 严格模式 · Vite 构建 · Three.js r181 · Vitest 89 单测 · Playwright 14 端到端用例 · ESLint / Prettier / 依赖方向 / 行数 / 体积预算门禁 · GitHub Actions CI。

![标题界面（傍晚）](docs/screenshots/01-title-night.png)

| 灯里咖啡店内                                       | 与米娜对话                                      |
| -------------------------------------------------- | ----------------------------------------------- |
| ![咖啡店内](docs/screenshots/02-cafe-interior.png) | ![对话面板](docs/screenshots/03-dialogue.png)   |
| **任务与成就**                                     | **街区导览（含营业状态）**                      |
| ![任务面板](docs/screenshots/04-quests.png)        | ![街区导览](docs/screenshots/05-map.png)        |
| **切换为白天与晴天**                               | **性能面板（P 键）**                            |
| ![白天街道](docs/screenshots/07-street-day.png)    | ![性能面板](docs/screenshots/08-perf-panel.png) |

短录屏（约 10 秒，Playwright 自动录制，软件渲染）：[`docs/screenshots/demo.webm`](docs/screenshots/demo.webm)。

## 在线试玩

**在线试玩：<https://yuhangzhang068-afk.github.io/shiomi-street/>**（GitHub Pages，由 CI 在每次推送 main 后自动构建部署）。需要支持 WebGL 2 的桌面浏览器。本地一键运行见下一节。

## 一键运行

需要 Node.js 22 或更高版本（本机实测 v22.23.2）。

```sh
npm ci
npm run build
npm start        # 预览构建产物：http://127.0.0.1:4318/
# 或者开发模式（热更新）
npm run dev
```

`npm start` 是 `vite preview`，只监听 `127.0.0.1:4318`（默认 4173 端口在本机被其它项目占用，所以换了端口）。构建产物在 `dist/`，`base: './'`，可放到任意静态服务器任意子路径。需要支持 WebGL 2 的浏览器。

### 一键验证

```sh
npm run verify       # = gate + test:unit + build + check:bundle + test:e2e
```

分项：`npm run gate`（隐私扫描→ESLint→Prettier→行数→依赖方向→类型检查）、`npm run test:unit`（89 用例 + 覆盖率阈值）、`npm run build`、`npm run check:bundle`（体积预算）、`npm run test:e2e`（14 用例，自动在 4317 端口起预览）。首次跑 E2E 前需 `npm run browser:install`（装到 `.cache/ms-playwright`）。

## 操作

| 输入          | 功能                                                                       |
| ------------- | -------------------------------------------------------------------------- |
| WASD / 方向键 | 前进、后退、横移                                                           |
| 鼠标          | 转动视角（锁定不可用时按住拖动）                                           |
| Shift + 移动  | 奔跑                                                                       |
| E             | 与最近行人交谈 / 拾取最近收集物                                            |
| J / M / H     | 任务与成就 / 街区导览 / 操作说明                                           |
| N / R         | 昼夜切换 / 小雨与晴天切换                                                  |
| P / L         | 性能面板 / 中英切换                                                        |
| Esc           | 暂停、释放鼠标或关闭面板                                                   |
| 顶栏按钮      | 声音、昼夜、导览、帮助、设置（音量/静音/减少动效/高对比度/字幕/改键/语言） |

以上按键均可在设置面板中**自定义**，并随存档保存。触屏设备开始漫步后，左下摇杆移动、滑动转向、按住「跑」加速；支持标准手柄（左摇杆移动、RT 奔跑、A 互动、Start 暂停）。小地图箭头显示位置和朝向。进度写入浏览器本地存储（存档 v2，兼容 v0/v1 旧档），下次打开自动恢复。

## 游戏内容

- **目标系统**：`src/core/data/quests.json` 数据驱动，4 条主线 + 22 家店铺各至少 1 个小任务（共 26 条）；目标类型 `visit / collect / talk / deliver`，完成任务解锁主线与成就。
- **NPC 对话**：4 位行人（米娜、小翔、凛、海斗），对话树在 `src/core/data/dialogues.json`，含中英双语文本与交付选项（未持物品时锁定）。
- **收集与成就**：6 件收集物（4 件在店内、2 件在街上），6 个成就（首次到访、咖啡常客、收集家、主线完成、雨行者、双语者）。
- **天气与营业时间**：白天 10:20 / 傍晚 18:40；店铺按品类有营业时段，雨天部分品类提前收摊，地图面板显示「营业中 / 休息中」。
- **音频**：Web Audio 实时合成环境声、脚步、店内声场与雨声，支持音量滑杆与静音。
- **性能**：绘制调用/帧率/堆内存预算（45 FPS / 220 draws / 256 MB），每 1.5 秒采样，低于预算自动降画质档位（只降不升）；P 键查看当前读数。
- **加载**：分阶段进度条，首帧耗时 `bootMs` 记入 QA。
- **无障碍**：全键位自定义、减少动效、高对比度、字幕（`aria-live`）、面板焦点回还；检查清单见 `docs/ACCESSIBILITY.md`。

## 四家可入店铺

从南入口出发，左边是西侧，右边是东侧。走进敞开的门洞即可入店。

| 门牌      | 店铺     | 室内可见                                       |
| --------- | -------- | ---------------------------------------------- |
| 01 · 西侧 | 灯里咖啡 | 外摆桌椅、咖啡机、杯碟、黑板菜单、木护墙和吊灯 |
| 02 · 东侧 | 潮汐商店 | 成排饮料、货架、中岛和收银台                   |
| 03 · 西侧 | 青禾花室 | 多层次盆花、陈列区和花艺工作台                 |
| 05 · 西侧 | 千页书房 | 分层书架、不同书脊、中央陈列架和柜台           |

其余 18 家可从沿街橱窗观看；按 M 查看完整店名和排列。玩家与建筑、橱窗、主要家具及街道设施碰撞检测，左右移动会沿障碍滑动。

## 质量门禁与实测结果

| 命令                   | 检查                                                                     | 当前结果（2026-12-16，证据 `docs/evidence/`）                                               |
| ---------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| `npm run privacy`      | 待入库文件中的本机路径、邮箱、手机号、密钥、非白名单 URL、外部二进制素材 | 0 命中                                                                                      |
| `npm run lint`         | ESLint 9 flat + typescript-eslint                                        | 0 错误                                                                                      |
| `npm run format:check` | Prettier                                                                 | 通过                                                                                        |
| `npm run check:lines`  | `src/**/*.ts` 每文件 ≤500 行                                             | 通过                                                                                        |
| `npm run check:arch`   | dependency-cruiser 分层与无环                                            | 53 模块 156 依赖，0 违规                                                                    |
| `npm run typecheck`    | `tsc --noEmit` strict                                                    | 0 错误                                                                                      |
| `npm run test:unit`    | Vitest + v8 覆盖率                                                       | 10 文件 89/89 通过；全量 88.2% 行 / 94.86% 分支；core 99.01% 行 / 94.97% 分支（阈值 95/90） |
| `npm run check:bundle` | size-limit：JS ≤200 / CSS ≤15 / HTML ≤5 kB gzip                          | JS 174.58、CSS 3.05、HTML 1.38 kB                                                           |
| `npm run test:e2e`     | Playwright 14 场景；失败自动截图                                         | 14/14 通过（Chromium + SwiftShader，3.1 分钟）                                              |

完整性输出见 `docs/evidence/B-verify.txt`；A2 门禁故意违规实测见 `docs/evidence/A2-gate-failures.txt`，A4 E2E 见 `docs/evidence/A4-e2e.txt`，性能记录见 `docs/evidence/C-perf.txt`。**未验证项**：GitHub Actions 远端（未推送）、真实 GPU 帧率与首屏耗时、手柄/触屏真机、听感人工验收（见 `docs/KNOWN_ISSUES.md`）。

`?qa` 调试接口：地址加 `?qa` 后控制台可调 `streetQA()` 读取位置、朝向、FPS、绘制调用、三角形、天气、收集、成就、任务、语言、当前面板、bootMs 等，测试另用 `teleport(x,z,yaw?)`；正常地址不暴露该接口（有 E2E 用例保证）。

## 文档

| 文档                             | 内容                                                    |
| -------------------------------- | ------------------------------------------------------- |
| `docs/product/PRODUCT.md`        | 产品文档：用户画像、核心需求、路线图、指标              |
| `docs/ARCHITECTURE.md`           | 架构分层、模块职责、数据流、测试与 CI                   |
| `docs/adr/0001…0005`             | 决策记录（技术栈、纯 core、数据驱动、存档、程序化素材） |
| `docs/PERFORMANCE.md`            | 性能预算、自动降档逻辑、实测数据与限制                  |
| `docs/KNOWN_ISSUES.md`           | 已知问题与未验证项                                      |
| `docs/ACCESSIBILITY.md`          | 无障碍检查清单与缺口                                    |
| `docs/research/BORROW_LOG.md`    | 每一步的候选对比（≥5 候选）与选型理由                   |
| `docs/THIRD_PARTY.md`、`LICENSE` | 第三方清单与 MIT 许可证                                 |

## AI 辅助开发说明

本项目的实现、重构、测试与文档由 AI 编程助手（豆包 / Doubao）在作者张宇航的指令与验收下完成；作者负责需求、方向决策、实机验收与最终发布。所有代码、测试输出与体积数字均可在本仓库复跑验证，文档结论以仓库内证据文件与实际命令输出为准。项目**没有**使用 AI 生成的写实图像：场景与图形全部由 Three.js 程序化生成；`docs/screenshots/` 中的截图与录屏是本项目用 Playwright 在本地实机运行（软件渲染）自动截取的。

## Built on

- [Three.js](https://github.com/mrdoob/three.js)（MIT）— 3D 渲染
- [Vite](https://github.com/vitejs/vite)（MIT）、[TypeScript](https://github.com/microsoft/TypeScript)（Apache-2.0）
- [Vitest](https://github.com/vitest-dev/vitest)（MIT）、[Playwright](https://github.com/microsoft/playwright)（Apache-2.0）
- [ESLint](https://github.com/eslint/eslint)（MIT）、[Prettier](https://github.com/prettier/prettier)（MIT）、[dependency-cruiser](https://github.com/sverweij/dependency-cruiser)（MIT）、[size-limit](https://github.com/ai/size-limit)（MIT）
