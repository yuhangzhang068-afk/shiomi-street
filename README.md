# 汐见漫步 · Shiomi Street

用第一人称逛一条雨后的现代商业步行街。南端起步时是傍晚，往北经过咖啡馆、花室、书房、食堂、服饰店、游戏厅和放映室。全街两侧各 11 家店，步行活动范围约 199 米。街道、人物、店内陈设、招牌图形、铺装和天空均由项目代码生成，不加载任何外部素材。

TypeScript 严格模式 · Vite 构建 · Three.js r181 · Vitest 单元测试 · Playwright 端到端测试 · ESLint / Prettier / 依赖方向 / 体积预算门禁 · GitHub Actions CI。

## 快速开始

需要 Node.js 22 或更高版本（本机实测 v22.23.2）。

```sh
npm ci
npm run build
npm start        # 预览构建产物：http://127.0.0.1:4318/
# 或者开发模式（热更新）
npm run dev
```

`npm start` 是 `vite preview`，只监听 `127.0.0.1:4318`；默认 4173 端口在本机被其它项目占用，所以换了端口。构建产物在 `dist/`，`base: './'`，可以放到任意静态服务器的任意子路径下。游戏需要支持 WebGL 2 的浏览器。

### 一键验证

```sh
npm run gate         # 隐私扫描 + ESLint + Prettier + 行数 + 依赖方向 + 类型检查
npm run test:unit    # Vitest 55 个用例 + 覆盖率阈值
npm run build        # tsc --noEmit && vite build
npm run check:bundle # size-limit 体积预算
PLAYWRIGHT_BROWSERS_PATH=.cache/ms-playwright npx playwright install chromium   # 首次
npm run test:e2e     # Playwright 8 个用例（自动起 4317 端口预览）
```

或者 `npm run verify` 一次跑完以上全部。

## 操作

| 输入          | 功能                                         |
| ------------- | -------------------------------------------- |
| WASD 或方向键 | 前进、后退、横移                             |
| 鼠标          | 转动视角。浏览器限制鼠标锁定时，按住鼠标拖动 |
| Shift + 移动  | 奔跑                                         |
| Esc           | 暂停、释放鼠标，或关闭当前面板               |
| N             | 切换上午和傍晚的光照、天空与路面反光         |
| M / H         | 街区导览 / 操作说明                          |
| 顶栏扬声器    | 开关程序合成的环境底声与脚步声，初始静音     |

触屏设备开始漫步后，左下摇杆负责移动，滑动场景转向，按住「跑」加速。右下角小地图的箭头显示位置和朝向。进度会写入浏览器本地存储，暂停或离开页面时保存，下次打开自动恢复。

## 四家可入店铺

从南入口出发，左边是西侧，右边是东侧。走进敞开的门洞即可入店，左下位置名称随之更新。

| 门牌      | 店铺     | 室内可见                                       |
| --------- | -------- | ---------------------------------------------- |
| 01 · 西侧 | 灯里咖啡 | 外摆桌椅、咖啡机、杯碟、黑板菜单、木护墙和吊灯 |
| 02 · 东侧 | 潮汐商店 | 成排饮料、货架、中岛和收银台                   |
| 03 · 西侧 | 青禾花室 | 多层次盆花、陈列区和花艺工作台                 |
| 05 · 西侧 | 千页书房 | 分层书架、不同书脊、中央陈列架和柜台           |

其余 18 家可从沿街橱窗观看。按 M 可查看完整店名和东西两侧的排列。玩家与建筑、橱窗、主要家具及街道设施进行碰撞检测。左、右移动会沿障碍边缘滑动。

## 实现与架构

源码按依赖方向分层，由 `dependency-cruiser` 在门禁里强制（`core` 不得依赖 three 或 DOM，`ui` 不得依赖 `world` 等）：

| 目录          | 职责                                                                                                                                |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `src/core/`   | 纯函数领域层：类型、种子随机、碰撞（`canPass`）、移动（`stepMovement`）、昼夜插值、导航与店铺归属、存档与迁移、任务日志             |
| `src/world/`  | 程序化世界生成：随机、材质与纹理、几何工具、22 家店铺配置、玻璃与水面反射、店铺立面与室内、街道家具、行人、`buildWorld(scene)` 装配 |
| `src/audio/`  | Web Audio 实时合成的环境声与脚步                                                                                                    |
| `src/ui/`     | DOM 工具、图标、HUD、小地图、导览与帮助面板                                                                                         |
| `src/engine/` | 天空、灯光、光晕、`game.ts`（渲染器、输入、主循环、存档、QA 测量接口）                                                              |
| `src/main.ts` | 启动入口                                                                                                                            |

- **渲染**：Three.js 0.181.2（r181，MIT）与 WebGL 2。木纹、砖石、铺装、窗面、印刷物与织物招牌均为程序生成；叶簇使用程序化网格；地面积水通过低分辨率平面反射采样当前场景。
- **建筑**：由独立的店铺配置组合开间、层数、外墙、屋顶、窗带、拱廊、遮阳棚、灯箱、标识和商品陈列；可入店铺与街面共用同一个连续三维空间。
- **光照**：半球光、带阴影的方向光、附近店内的点光源和灯具光晕；昼夜切换平滑插值。
- **性能**：按街段和材质合批，重复物件实例化；远处减少小物件与树叶细节；反射限频更新；持续低帧率时自动降低渲染分辨率。
- **资源**：运行时没有 CDN、账号、业务后端、付费 API 或外部素材请求。

## 质量门禁

| 命令                   | 检查                                                                                         | 当前结果                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `npm run privacy`      | `git ls-files` 文件中的本机路径、邮箱、手机号、密钥、非白名单 URL、二进制素材                | 0 命中                                                                                 |
| `npm run lint`         | ESLint 9 flat config + typescript-eslint recommended                                         | 0 错误                                                                                 |
| `npm run format:check` | Prettier                                                                                     | 通过                                                                                   |
| `npm run check:lines`  | `src/**/*.ts` 每文件 ≤ 500 行                                                                | 通过                                                                                   |
| `npm run check:arch`   | dependency-cruiser 无循环、分层方向                                                          | 31 模块 70 依赖，0 违规                                                                |
| `npm run typecheck`    | `tsc --noEmit`（strict、noUnusedLocals、noUnusedParameters）                                 | 0 错误                                                                                 |
| `npm run test:unit`    | Vitest + v8 覆盖率                                                                           | 55/55 通过；全量 99.71% 行 / 98.02% 分支；core 行 99.59% / 分支 97.72%（阈值 95 / 90） |
| `npm run check:bundle` | size-limit：JS gzip ≤ 200 kB、CSS ≤ 15 kB、HTML ≤ 5 kB                                       | JS 155.17 kB、CSS 2.21 kB、HTML 1.27 kB                                                |
| `npm run test:e2e`     | Playwright：加载、移动、入店、昼夜、暂停、地图、存档恢复、无 QA 参数不暴露接口；失败自动截图 | 8/8 通过（Chromium headless + SwiftShader 软件渲染，约 2.1 分钟）                      |

每类门禁都做过「故意违规必须失败」实测，见 `docs/evidence/A2-gate-failures.txt`；E2E 实测输出与失败截图验证见 `docs/evidence/A4-e2e.txt`。

**CI**：`.github/workflows/ci.yml` 分四个 job（gates / unit / build / e2e），push、PR 与手动触发。本地已按相同命令逐条跑通；**远端 GitHub Actions 尚未执行**（仓库未推送，推送与 GitHub Pages 部署需作者批准）。

**`?qa` 调试接口**：在地址末尾加 `?qa` 后，浏览器控制台可调用 `streetQA()` 查看位置、朝向、帧率、绘制调用、三角形数和当前位置名，测试还用它做 `teleport(x, z, yaw?)`；正常地址不暴露该接口（有 E2E 用例保证）。

## 文档

- 产品文档（用户画像、核心需求、路线图、指标）：`docs/product/PRODUCT.md`
- 架构文档、决策记录、性能报告、已知问题：见 `docs/`（D1）
- 借用记录（每一步的候选对比与选型理由）：`docs/research/BORROW_LOG.md`
- 第三方清单：`docs/THIRD_PARTY.md`
- 许可证：MIT，见 `LICENSE`

## AI 辅助开发说明

本项目的实现、重构、测试与文档由 AI 编程助手（豆包 / Doubao）在作者张宇航的指令与验收下完成；作者负责需求、方向决策、实机验收与最终发布。所有代码、测试输出与体积数字均可在本仓库复跑验证，文档中的结论以仓库内证据文件与实际命令输出为准。项目**没有**使用 AI 生成的写实图像；场景与图形全部由 Three.js 程序化生成。

## Built on

- [Three.js](https://github.com/mrdoob/three.js)（MIT）— 3D 渲染
- [Vite](https://github.com/vitejs/vite)（MIT）、[TypeScript](https://github.com/microsoft/TypeScript)（Apache-2.0）
- [Vitest](https://github.com/vitest-dev/vitest)（MIT）、[Playwright](https://github.com/microsoft/playwright)（Apache-2.0）
- [ESLint](https://github.com/eslint/eslint)（MIT）、[Prettier](https://github.com/prettier/prettier)（MIT）、[dependency-cruiser](https://github.com/sverweij/dependency-cruiser)（MIT）、[size-limit](https://github.com/ai/size-limit)（MIT）
