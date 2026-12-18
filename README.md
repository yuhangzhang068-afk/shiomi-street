# 汐见漫步 · Shiomi Street

**用第一人称逛一条雨后的现代商业步行街：12 位街坊按时段在街上生活，22 家店各有小事可做，一本足迹日记会记得你来过。**

## 在线试玩

**<https://yuhangzhang068-afk.github.io/shiomi-street/>**

- 推送 `main` 后由 `.github/workflows/pages.yml` 自动构建 `dist/` 并发布到 GitHub Pages；需要支持 WebGL 2 的浏览器。
- 若链接尚未生效或想自己部署：见 [NEEDS_AUTHOR.md](NEEDS_AUTHOR.md) 的推送/部署步骤与线上核对命令；本地可直接 `npm ci && npm run build && npm start`。
- `dist/` 已实测可在普通静态服务器的任意子路径直接托管（见 `docs/evidence/m1/static-host.txt`）。

![街面（傍晚小雨，真实 GPU 运行截图）](docs/screenshots/LATEST_CORE_desktop.png)

30 秒录屏：[`docs/screenshots/demo.webm`](docs/screenshots/demo.webm) ｜ 60 秒预告片脚本：[`docs/product/TRAILER_60S.md`](docs/product/TRAILER_60S.md) ｜ 一页纸：[`docs/product/ONE_PAGER.md`](docs/product/ONE_PAGER.md)

| 标题界面（桌面）                                      | 标题界面（移动端）                                   |
| ----------------------------------------------------- | ---------------------------------------------------- |
| ![标题桌面](docs/screenshots/LATEST_HOME_desktop.png) | ![标题移动](docs/screenshots/LATEST_HOME_mobile.png) |

## 这是什么

- 约 199 米长的步行街，两侧各 11 家店（咖啡、花室、书房、食堂、服饰、游戏厅、放映室、唱片店、陶器店等），其中 11 家可走进室内（咖啡、花室、书房、汽水、器物、游戏厅、唱片、便利店、冰室、工房、乐器）。
- 12 位有名字的街坊（Yuka 寻路）按各自作息在街上、店里与家里移动；靠近可交谈，熟悉度随聊天累积；开场台词 = 熟悉度（陌生/点头/熟悉）× 时段（清晨/午后/傍晚/夜里），同一人物最多 12 种组合。
- 22 家店各有至少 1 个店内小互动（共 22+ 个，另含主线与店铺任务 26 条）；足迹日记自动记录到访、交谈、拾取、店内互动与交付，刷新/重开仍在。
- 昼夜与小雨循环；雨天地面有涟漪与玻璃雨痕，湿路面实时反射街灯；店内进入后暖光渐亮。
- 桌面键鼠 / 触屏双摇杆（nipplejs）/ 标准手柄；中英双语；全键位自定义；减少动效、高对比度、字幕。
- 音频由 Howler.js 播放：街道底噪、雨声、店内音乐盒、石材/木地板脚步随位置与时段混合。
- 人物与部分道具为 Kenney CC0 低面数模型（12 个角色 glb 含 idle/walk 动画 + 灯笼/长椅/盆栽/花），GLTFLoader 按需分块加载；加载失败自动退回程序化人形与街道。

## 一键运行

需要 Node.js 22 或更高版本（本机实测 v22.23.2 / v24.19.0）。

```sh
npm ci
npm run build
npm start        # 预览构建产物：http://127.0.0.1:4318/
# 或者开发模式（热更新）
npm run dev
```

构建产物在 `dist/`，`base: './'`，可放到任意静态服务器任意子路径。

### 一键验证

```sh
npm run verify       # = gate + test:unit + build + check:bundle + test:e2e
```

- `npm run gate`：隐私扫描 → ESLint → Prettier → 行数上限 → 依赖方向 → 世界模型 schema → 借用台账 → 类型检查
- `npm run test:unit`：Vitest + v8 覆盖率（core 阈值 95% 行 / 90% 分支）
- `npm run check:bundle`：size-limit（首屏 JS ≤215 kB、按需分块 ≤40 kB、3D 模型分块 ≤20 kB、CSS ≤15 kB、HTML ≤5 kB gzip）
- `npm run test:e2e`：Playwright 15 场景（桌面 + 触屏仿真），首次前需 `npm run browser:install`
- 真机演练与 30 分钟长走：`node scripts/milestone-playtest.mjs m1`、`node scripts/long-walk.mjs 30 m1`

## 操作

| 输入          | 功能                                                                                 |
| ------------- | ------------------------------------------------------------------------------------ |
| WASD / 方向键 | 前进、后退、横移                                                                     |
| 鼠标          | 转动视角（锁定不可用时按住拖动）                                                     |
| Shift + 移动  | 奔跑                                                                                 |
| E             | 与最近街坊交谈 / 拾取最近收集物 / 打开店内小互动                                     |
| B / J / M / H | 足迹日记 / 任务与成就 / 街区导览 / 操作说明                                          |
| N / R         | 昼夜切换 / 小雨与晴天切换                                                            |
| P / L         | 性能面板 / 中英切换                                                                  |
| Esc           | 暂停、释放鼠标或关闭面板                                                             |
| 顶栏按钮      | 声音、昼夜、导览、足迹日记、帮助、设置（音量/静音/减少动效/高对比度/字幕/改键/语言） |
| 触屏          | 左下摇杆移动、右下摇杆视角、右侧「跑」键                                             |
| 手柄          | 左摇杆移动、RT 奔跑、A 互动、Start 暂停                                              |

以上按键均可在设置面板中自定义并随存档保存。进度写入浏览器本地存储（存档兼容旧档；日记独立键 `shiomi-street.journal`）。

## 游戏内容

- **世界模型**：`src/core/data/world_model.json`（18 个地点、12 位人物与分时段作息、关系、记忆、事件、天气与时钟规则），JSON Schema 由 `npm run check:world`（ajv）校验；文档 `docs/WORLD_MODEL.md` 可直接被 Otherline 引用。
- **街坊**：Yuka 的 Graph + Dijkstra + FollowPathBehavior + Vehicle；stroll/patrol/walk/deliver 在作息地点附近来回走，其余行为停留；4 秒采样通常 6 人在移动（`docs/evidence/m1/playtest.json`）。
- **店铺小互动**：`src/core/data/shop_interactions.json`，22 家店各 1 条（含中英文本与店内结果），完成后写入日记。
- **对话**：`src/core/data/dialogues.json` + `src/core/chat.ts`，每位街坊按熟悉度/时段提供 ≥3 段规则对话（默认不接 AI，无假提供者编造内容）。
- **任务与成就**：`src/core/data/quests.json`，4 条主线 + 22 家店小任务；6 个成就。
- **收集**：6 件收集物（4 件在店内、2 件在街上）。
- **音频**：5 个程序化合成 CC0 WAV（`scripts/generate-audio.mjs`），Howler.js 播放（`src/audio/howlerEngine.ts`）。
- **性能**：每 1.5 秒采样，低于预算自动降画质档位（只降不升）；P 键查看读数；预算见 `docs/PERFORMANCE.md`。

## 已验证（有证据）

| 项目                        | 结果                                                                                                                     | 证据                                    |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------- |
| `npm run gate`              | 通过（隐私 0 命中、ESLint/Prettier/行数/依赖方向/世界模型/借用台账/类型检查全绿）                                        | 本机 2026-12-19 实测                    |
| `npm run test:unit`         | 14 文件 130/130 通过（含对比度 AA、世界模型、熟悉度×时段对话、11 家可入店铺名单）                                        | `coverage/`                             |
| `npm run test:e2e`          | 17/17 通过，5.3 m（含触屏 CDP 拖动摇杆、手机端 HUD 单行断言、新可入店铺入店与店内互动）                                  | `docs/evidence/m1/hardening-round2.txt` |
| 干净克隆演练                | `git clone → npm ci → gate → 128 单测 → build → bundle → 16 E2E` 全通过（第一轮）；发现并修复隐私扫描符号链接目录 EISDIR | `docs/evidence/m1/hardening.txt`        |
| 真机 GPU（Apple M5，Metal） | 首屏 0.29 s（移动端 0.47 s）；街面 60 fps；draws ≈210；12 街坊 4 s 内 6 人移动；5 个音频文件均被请求                     | `docs/evidence/m1/playtest.json`        |
| 30 分钟长走内存采样         | 60 采样点，堆前 1/3 22.39 MB → 后 1/3 24.09 MB（+1.70 MB），fps 59–60，0 错误，`verdict=pass`                            | `docs/evidence/m1/memory-30min.json`    |
| 破坏性检查                  | 13/13 通过（缩放 / 切后台 / 面板 / 快速按键 / 暂停恢复 / 刷新恢复）                                                      | `docs/evidence/m1/destructive.json`     |
| 静态托管                    | `dist/` 在普通静态服务器子路径 `/shiomi-street/` 直接运行，0 失败请求、0 页面错误                                        | `docs/evidence/m1/static-host.txt`      |
| 3 分钟陌生人闭环            | 自动走查 4/4，用时 16.52 s（进店→小事→打招呼→关掉重开记得你）                                                            | `docs/evidence/m1/stranger-loop.json`   |
| 60 秒预告片                 | `docs/evidence/m1/trailer-60s.webm`（Metal 有头自动录制；分镜见 `docs/product/TRAILER_60S.md`）                          | `docs/evidence/m1/trailer-60s.webm`     |
| 体积预算                    | 首屏 JS 210.08 kB / 215 kB gzip；按需分块 33.77 / 40；3D 分块 15.12 / 20；CSS 4.67 / 15；HTML 1.46 / 5                   | `npm run check:bundle`                  |

**未验证 / 已知限制**：中配 30 fps 档位无实体机数据；未在实体手机、实体手柄、读屏软件上人工验收；30 分钟真人新手演练未执行；GitHub Actions 与 Pages 远端未在本机触发；其余 11 家店为沿街橱窗观看；对话为确定性规则文本（不接大模型）；在线试玩依赖 GitHub Pages 部署状态。

## 文档

| 文档                                                                                  | 内容                                                          |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| `docs/product/PRODUCT.md`、`docs/product/ONE_PAGER.md`、`docs/product/TRAILER_60S.md` | 产品文档、一页纸、预告片脚本                                  |
| `docs/WORLD_MODEL.md`                                                                 | 世界模型字段、引用方式、校验规则                              |
| `docs/ARCHITECTURE.md`、`docs/FUSION_ARCHITECTURE.md`                                 | 分层、模块职责、借用件融合方式                                |
| `docs/PERFORMANCE.md`                                                                 | 性能预算、真机实测、30 分钟内存                               |
| `docs/ACCESSIBILITY.md`                                                               | 无障碍清单与对比度验证                                        |
| `docs/ASSETS.md`、`docs/THIRD_PARTY_LICENSES.md`、`docs/BORROW_LEDGER.csv`            | 素材来源、第三方许可证、借用台账                              |
| `docs/BORROW_RETRO.md`、`docs/OWN_CODE_JUSTIFICATION.md`                              | 借用复盘、自写代码理由                                        |
| `docs/design/`                                                                        | 设计研究、简报、线框、设计令牌、图标                          |
| `docs/KNOWN_ISSUES.md`、`REVIEW_LOG.md`、`PROGRESS.md`                                | 已知问题、评审记录、进度                                      |
| `docs/STRANGER_LOOP.md`、`NEEDS_AUTHOR.md`                                            | 3 分钟陌生人闭环脚本与计分表；待作者事项（真人走查/推送部署） |
| `docs/screenshots/CONTACT_SHEET.md`                                                   | 全部截图联系表（LATEST + 01–09）                              |
| `docs/design/SHADOWS.md`                                                              | 街面阴影来源排查与调整说明                                    |

## AI 辅助开发说明

本项目的实现、重构、测试与文档由 AI 编程助手在作者张宇航的指令与验收下完成；作者负责需求、方向决策、实机验收与最终发布。所有代码、测试输出与体积数字均可在本仓库复跑验证。街道、建筑、室内陈设、招牌与天空由 Three.js 代码程序化生成；人物与部分道具为 Kenney CC0 模型（登记见 `docs/ASSETS.md`）；截图与录屏由 Playwright 在本地真实运行（Metal GPU 或软件渲染）自动截取。

## Built on

- [Three.js](https://github.com/mrdoob/three.js)（MIT）、[Yuka](https://github.com/Mugen87/yuka)（MIT）、[Howler.js](https://github.com/goldfire/howler.js)（MIT）、[nipplejs](https://github.com/yoannmoinet/nipplejs)（MIT）
- [Fontsource](https://fontsource.org/)（Noto Sans SC / ZCOOL XiaoWei，OFL-1.1）
- [Vite](https://github.com/vitejs/vite)（MIT）、[TypeScript](https://github.com/microsoft/TypeScript)（Apache-2.0）、[Vitest](https://github.com/vitest-dev/vitest)（MIT）、[Playwright](https://github.com/microsoft/playwright)（Apache-2.0）
- [ESLint](https://github.com/eslint/eslint)（MIT）、[Prettier](https://github.com/prettier/prettier)（MIT）、[dependency-cruiser](https://github.com/sverweij/dependency-cruiser)（MIT）、[size-limit](https://github.com/ai/size-limit)（MIT）、[ajv](https://github.com/ajv-validator/ajv)（MIT）
- [Kenney](https://kenney.nl)（CC0 1.0）— 低面数人物与道具
