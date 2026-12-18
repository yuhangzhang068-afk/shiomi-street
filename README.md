# 汐见漫步 · Shiomi Street

**用第一人称从雨后的现代商业街走到山顶古堡：22 家店各有小事可做；屏幕里没有人形，人的存在藏在亮窗、炊烟、猫与店主留言里。**

## 在线试玩

**<https://yuhangzhang068-afk.github.io/shiomi-street/>**

- 推送 `main` 后由 `.github/workflows/pages.yml` 自动构建 `dist/` 并发布到 GitHub Pages；需要支持 WebGL 2 的浏览器。
- 若链接尚未生效或想自己部署：见 [NEEDS_AUTHOR.md](NEEDS_AUTHOR.md) 的推送/部署步骤与线上核对命令；本地可直接 `npm ci && npm run build && npm start`。
- `dist/` 已实测可在普通静态服务器的任意子路径直接托管（见 `docs/evidence/m1/static-host.txt`）。

![街面（傍晚小雨，真机 Metal 运行截图）](docs/screenshots/LATEST_CORE_desktop.png)

30 秒录屏：[`docs/screenshots/demo.webm`](docs/screenshots/demo.webm) ｜ V2 10 秒试片：[`docs/evidence/v2/teaser-10s.webm`](docs/evidence/v2/teaser-10s.webm) ｜ 一页纸：[`docs/product/ONE_PAGER.md`](docs/product/ONE_PAGER.md)

| 标题界面（桌面）                                      | 标题界面（移动端）                                   |
| ----------------------------------------------------- | ---------------------------------------------------- |
| ![标题桌面](docs/screenshots/LATEST_HOME_desktop.png) | ![标题移动](docs/screenshots/LATEST_HOME_mobile.png) |

| V2 街景 vista                                 | V2 石桥 vista                                 | V2 古堡 vista                                 |
| --------------------------------------------- | --------------------------------------------- | --------------------------------------------- |
| ![街景](docs/screenshots/V2_VISTA_street.png) | ![石桥](docs/screenshots/V2_VISTA_bridge.png) | ![古堡](docs/screenshots/V2_VISTA_castle.png) |

## 这是什么

- **一条会延伸的路**：约 199 米商业街 → 北街广场 → 河上石拱桥（灯柱与河面）→ 神社石阶与朱红鸟居 → 山坡小径 → 山顶古堡（暮色亮灯），全程约 390 米、步行约 3 分钟；三张主 vista（街景、石桥、古堡）。
- **没有人的街，却有生活**（V2）：屏幕里不出现任何人形模型（自动扫描 `humanoids = 0`）；亮窗、炊烟/蒸汽、猫、自行车、灯笼、门口小物、店内声音与**店主留言**代替人群。
- **22 家店、11 家可入**：两侧各 11 家店，其中 11 家可走进室内（咖啡、花室、书房、汽水、器物、游戏厅、唱片、便利店、冰室、工房、乐器）；22 家店各有至少 1 个店内小互动，另有主线与店铺任务 26 条；足迹日记自动记录到访、店主留言、拾取与店内互动，刷新/重开仍在。
- **店主留言**（替代 NPC 对话）：`src/core/data/shop_notes.json`，22 家店 × 4 时段（清晨/午后/傍晚/夜里）× 3 档熟悉度前缀（陌生/点头/熟悉），同一家店最多 12 种组合；确定性规则文本，不接大模型。
- **分段按需加载**：世界分 `street / bridge / shrine / hillside / castle` 5 个 chunk，按 z 坐标加载与卸载；LOD 切换细节；hero 资产未交付时回退同尺寸占位并记入 `chunks.fallback`。
- **暮色与雨**：昼夜与小雨循环；雨天地面有涟漪与玻璃雨痕，湿路面实时反射街灯；Poly Haven CC0 HDRI 环境光 + postprocessing Bloom 泛光；店内进入后暖光渐亮。
- 桌面键鼠 / 触屏双摇杆（nipplejs）/ 标准手柄；中英双语；全键位自定义；减少动效、高对比度、字幕。
- 音频由 Howler.js 播放：街道底噪、雨声、店内音乐盒、石材/木地板脚步随位置与时段混合。
- 非人物道具为 Kenney CC0 低面数模型（灯笼/长椅/盆栽/花/书堆），GLTFLoader 按需分块加载；加载失败自动退回程序化街道。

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
- `npm run test:e2e`：Playwright 18 场景（桌面 + 触屏仿真 + 世界路径），首次前需 `npm run browser:install`
- 真机演练与自动走查：`node scripts/milestone-playtest.mjs v2`、`node scripts/path-walk.mjs v2`、`node scripts/stranger-loop.mjs v2`、`node scripts/teaser.mjs v2`、`node scripts/screenshots.mjs`
- 资产：`npm run check:hero`（校验 hero manifest/交付文件）、`npm run assets:optimize`（gltf-transform 压缩 hero glb；无文件时跳过）

## 操作

| 输入          | 功能                                                                                 |
| ------------- | ------------------------------------------------------------------------------------ |
| WASD / 方向键 | 前进、后退、横移                                                                     |
| 鼠标          | 转动视角（锁定不可用时按住拖动）                                                     |
| Shift + 移动  | 奔跑                                                                                 |
| E             | 拾取最近收集物 / 打开店内小互动（读店主留言）                                        |
| B / J / M / H | 足迹日记 / 任务与成就 / 街区导览 / 操作说明                                          |
| N / R         | 昼夜切换 / 小雨与晴天切换                                                            |
| P / L         | 性能面板 / 中英切换                                                                  |
| Esc           | 暂停、释放鼠标或关闭面板                                                             |
| 顶栏按钮      | 声音、昼夜、导览、足迹日记、帮助、设置（音量/静音/减少动效/高对比度/字幕/改键/语言） |
| 触屏          | 左下摇杆移动、右下摇杆视角、右侧「跑」键                                             |
| 手柄          | 左摇杆移动、RT 奔跑、A 互动、Start 暂停                                              |

以上按键均可在设置面板中自定义并随存档保存。进度写入浏览器本地存储（存档兼容旧档；日记独立键 `shiomi-street.journal`）。

## 游戏内容

- **世界模型**：`src/core/data/world_model.json`（18 个地点、12 位人物文本设定与分时段作息、关系、记忆、事件、天气与时钟规则），JSON Schema 由 `npm run check:world`（ajv）校验；V2 运行时不再渲染人物，人物设定仅作文本数据保留。
- **生活痕迹**：`src/world/traces.ts`（12 扇亮窗、6 个蒸汽/炊烟发射器、8 处门口小物、4 只猫）与 `street.ts`（自行车、灯笼）；亮窗与蒸汽随夜晚混合度变化。
- **世界路径**：`src/core/chunks.ts`（5 个 chunk 的锚点、可行走走廊、路面标高、路径进度）与 `src/world/chunkWorld.ts`（石桥/鸟居石阶/山坡/古堡占位几何、贴图、hero 加载与回退、LOD）；契约 `docs/design/WORLD_PATH.md`。
- **店主留言**：`src/core/data/shop_notes.json` + `src/core/shopNotes.ts`；熟悉度存 `journal.familiarity[店名]`，做店内小事 +1；日记条目 `kind: 'note'`。
- **店铺小互动**：`src/core/data/shop_interactions.json`，22 家店各 1 条（含中英文本与店内结果），完成后写入日记。
- **任务与成就**：`src/core/data/quests.json`，4 条主线 + 22 家店小任务；6 个成就。
- **收集**：6 件收集物（4 件在店内、2 件在街上）。
- **音频**：5 个程序化合成 CC0 WAV（`scripts/generate-audio.mjs`），Howler.js 播放（`src/audio/howlerEngine.ts`）。
- **性能**：每 1.5 秒采样，低于预算自动降画质档位（只降不升）；P 键查看读数；预算见 `docs/PERFORMANCE.md`。

## 已验证（有证据）

| 项目                        | 结果                                                                                                       | 证据                                   |
| --------------------------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| `npm run gate`              | 通过（隐私 0 命中、ESLint/Prettier/行数/依赖方向/世界模型/借用台账/类型检查全绿）                          | 本机 2026-12-19 实测                   |
| `npm run test:unit`         | 18 文件 144/144 通过（含 chunk 加载/回退、无人类扫描、店主留言、hero 资产决策、11 家可入店铺名单）         | `coverage/`                            |
| `npm run test:e2e`          | 18/18 通过（含世界路径 chunk 加载/回退、humanoids=0、店主留言、手机端 HUD 单行断言）                       | 本机 2026-12-19 实测                   |
| 真机 GPU（Apple M5，Metal） | 首屏 0.78 s；街面 60.0 fps、draws ≈251、triangles ≈459k、`humanoids: 0`；石桥/神社/山坡/古堡 54.7–60.1 fps | `docs/evidence/v2/playtest.json`       |
| 3 分钟路径自动走通          | 从南入口 Shift+W 跑到古堡庭院，77.14 s，y 1.67→16.71，0 错误，`pass: true`（步行约 152 s）                 | `docs/evidence/v2/path-walk.json`      |
| 3 分钟陌生人闭环            | 自动走查 4/4，4.24 s（进店→小事→店主留言→关掉重开记得你）                                                  | `docs/evidence/v2/stranger-loop.json`  |
| 10 秒生活痕迹试片           | `docs/evidence/v2/teaser-10s.webm`（9.13 s，街口傍晚小雨，作者确认 `[~]`）                                 | `docs/evidence/v2/teaser.json`         |
| hero 资产与压缩管线         | manifest 7 项占位校验通过；gltf-transform 脚本对样例 glb 验证可运行；hero glb 待交付 `[~]`                 | `docs/evidence/v2/gltf-transform.json` |
| 借用台账                    | compact 达标：seen 49 / deep 46 / smoke 19 / load_bearing 11 / base 2 / skill_mcp 2                        | `npm run check:borrow`                 |
| 体积预算                    | 首屏 JS 212.18 kB / 215 kB gzip；按需分块 37.11 / 40；3D 分块 15.1 / 20；CSS 4.67 / 15；HTML 1.46 / 5      | `npm run check:bundle`                 |
| 截图联系表                  | LATEST 3 张 + V2 vista 3 张 + 功能 01–09（03 改为店主留言、09 手机端室内）                                 | `docs/screenshots/CONTACT_SHEET.md`    |

**未验证 / 已知限制**：三张 vista 的 G2 盲评与 G3-V2 身份 `[~]`；10 秒试片作者确认 `[~]`；hero 资产（石桥/鸟居石阶/古堡/灯组/主店铺立面）待作者/Claude 在 Blender 交付 `[~]`；未在实体手机、实体手柄、读屏软件、集成显卡上人工验收；3 分钟陌生人闭环真人版未执行；中配 30 fps 档位无实体机数据；GitHub Actions 与 Pages 远端未在本机触发；店主留言为确定性规则文本（不接大模型）；在线试玩依赖 GitHub Pages 部署状态。

## 文档

| 文档                                                                                  | 内容                                                                                 |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `docs/product/PRODUCT.md`、`docs/product/ONE_PAGER.md`、`docs/product/TRAILER_60S.md` | 产品文档、一页纸、预告片脚本                                                         |
| `docs/design/WORLD_PATH.md`                                                           | V2 世界坐标系、chunk 锚点/包围盒/走廊、镜头与光照约定、hero 资产规格                 |
| `docs/WORLD_MODEL.md`                                                                 | 世界模型字段、引用方式、校验规则、店主留言数据                                       |
| `docs/ARCHITECTURE.md`、`docs/FUSION_ARCHITECTURE.md`                                 | 分层、模块职责、借用件融合方式                                                       |
| `docs/PERFORMANCE.md`                                                                 | 性能预算、真机实测、30 分钟内存                                                      |
| `docs/ACCESSIBILITY.md`                                                               | 无障碍清单与对比度验证                                                               |
| `docs/ASSETS.md`、`docs/THIRD_PARTY_LICENSES.md`、`docs/BORROW_LEDGER.csv`            | 素材来源（Poly Haven / Kenney 非人物 / 自产）、第三方许可证、借用台账                |
| `docs/BORROW_RETRO.md`、`docs/OWN_CODE_JUSTIFICATION.md`                              | 借用复盘、自写代码理由                                                               |
| `docs/design/`                                                                        | 设计研究、简报、线框、设计令牌、图标、阴影说明、世界路径契约                         |
| `docs/KNOWN_ISSUES.md`、`REVIEW_LOG.md`、`PROGRESS.md`                                | 已知问题、评审记录、进度                                                             |
| `docs/STRANGER_LOOP.md`、`NEEDS_AUTHOR.md`                                            | 3 分钟陌生人闭环脚本与计分表；待作者事项（试片确认/英雄资产/盲评/真人走查/推送部署） |
| `docs/screenshots/CONTACT_SHEET.md`                                                   | 全部截图联系表（LATEST + V2 vista + 01–09）                                          |

## AI 辅助开发说明

本项目的实现、重构、测试与文档由 AI 编程助手在作者张宇航的指令与验收下完成；作者负责需求、方向决策、实机验收与最终发布。所有代码、测试输出与体积数字均可在本仓库复跑验证。街道、建筑、室内陈设、招牌、生活痕迹、天空与雨由 Three.js 代码程序化生成；世界路径当前为同尺寸程序化占位（hero 资产待交付）；非人物道具为 Kenney CC0 模型，HDRI 与贴图来自 Poly Haven CC0（登记见 `docs/ASSETS.md`）；截图与录屏由 Playwright 在本地真实运行（Metal GPU 或软件渲染）自动截取。

## Built on

- [Three.js](https://github.com/mrdoob/three.js)（MIT）、[postprocessing](https://github.com/pmndrs/postprocessing)（Zlib）、[Howler.js](https://github.com/goldfire/howler.js)（MIT）、[nipplejs](https://github.com/yoannmoinet/nipplejs)（MIT）
- [Fontsource](https://fontsource.org/)（Noto Sans SC / ZCOOL XiaoWei，OFL-1.1）
- [Vite](https://github.com/vitejs/vite)（MIT）、[TypeScript](https://github.com/microsoft/TypeScript)（Apache-2.0）、[Vitest](https://github.com/vitest-dev/vitest)（MIT）、[Playwright](https://github.com/microsoft/playwright)（Apache-2.0）
- [ESLint](https://github.com/eslint/eslint)（MIT）、[Prettier](https://github.com/prettier/prettier)（MIT）、[dependency-cruiser](https://github.com/sverweij/dependency-cruiser)（MIT）、[size-limit](https://github.com/ai/size-limit)（MIT）、[ajv](https://github.com/ajv-validator/ajv)（MIT）、[gltf-transform](https://github.com/donmccurdy/glTF-Transform)（MIT）
- [Kenney](https://kenney.nl)（CC0 1.0）— 非人物道具；[Poly Haven](https://polyhaven.com)（CC0 1.0）— HDRI 与贴图
