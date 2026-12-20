# 汐见街 · Shiomi Street

**一件可漫步的日漫风 3D 场景作品：从雨后的现代商业街走到石桥、鸟居石阶、山顶神社与古堡——没有互动与任务，屏幕里不出现人形；只求模型好看、空间有艺术感、区域之间过渡自然。**

## 一键运行

需要 Node.js 22 或更高版本。

```sh
npm ci
npm run build
npm start        # 预览构建产物：http://127.0.0.1:4318/
# 或开发模式
npm run dev
```

构建产物在 `dist/`（`base: './'`），可放到任意静态服务器任意子路径；浏览器需支持 WebGL 2。

![石桥（日漫风 hero_bridge，真机 Metal 运行截图）](docs/screenshots/hero_bridge_approach.png)

## 世界

- **一条连续的漫步路径**（约 390 m）：商业街（z 100→-100）→ 石拱桥（-100→-156）→ 鸟居与 18 级石阶（-156→-212）→ 山坡小径（-212→-260）→ 山顶古堡庭院（-260→-320）。分段按需加载，英雄资产未就绪时回退同尺寸占位并记入 `chunks.fallback`。
- **日漫风格层**（06 号）：`src/world/toonStyle.ts` 统一换卡通材质（3 阶渐变、边缘光、深靛紫描边外壳）、世界色板 `toonPalette.ts`、调色与 Bloom；`hero_bridge`（7,476 三角面）、`hero_torii_steps`（10,436 三角面）、`hero_castle`（24,274 三角面）与 `hero_lamps`（1,000 三角面，实例化）已按日漫风交付，均含描边外壳。
- **无人类**：屏幕里不出现任何人形模型（`sceneAudit` 自动扫描，`humanoids = 0`）；生活感由亮窗、炊烟/蒸汽、猫、灯笼、门口小物等环境细节承担。
- **暮色与雨**：昼夜与小雨循环、湿路反射、Bloom、Poly Haven CC0 HDRI 环境光；Howler.js 播放 5 个程序化合成 CC0 音频（街、雨、店、石、木）。
- **漫步与兼容**：WASD/方向键 + 鼠标，Shift 奔跑；触屏双摇杆（nipplejs）与手柄；N 昼夜、R 晴雨、Esc 暂停、P 性能面板、L 中英切换。
- 互动相关代码（店铺互动点、任务、收集、店主留言）仍在仓库里但已移出验收，不属于本作品的体验；见 `FORM_PLAN.md`。

## 验证命令

```sh
npm run gate          # 隐私扫描 + ESLint + Prettier + 行数 + 依赖方向 + 世界模型 + 借用台账 + typecheck
npm run test:unit     # Vitest + 覆盖率
npm run build && npm run check:bundle
npm run check:hero    # hero manifest 与 GLB 实测（三角面/包围盒/贴图/许可证）
PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright npm run test:e2e   # 13 条
npm run assets:optimize   # gltf-transform weld/dedup/prune
```

- 真机截图：`node scripts/hero-shots.mjs scripts/shots/<资产>.json docs/screenshots`（有头 Chromium + Metal，Playwright 自带浏览器）。
- 路径自动走通：`node scripts/path-walk.mjs`。

## 现状（F0 基线）

- 世界路径与分段加载、碰撞、脚底高度、昼夜/雨/音频、触屏与存档已有实现与测试；互动移出验收后 `gate` / `test:unit` / `build` / `check:bundle` 通过。
- `hero_bridge`、`hero_torii_steps`、`hero_castle`、`hero_lamps` 已交付；其余 3 件英雄资产（三间店）当前为占位，F1 按序交付。
- 已知限制见 `docs/KNOWN_ISSUES.md`；待作者事项见 `NEEDS_AUTHOR.md`；下一步见 `NEXT_ACTION.md`。

## 文档

| 文档                                                                       | 内容                                                    |
| -------------------------------------------------------------------------- | ------------------------------------------------------- |
| `FORM_PLAN.md`、`PLAN.md`、`NEXT_ACTION.md`                                | 北极星与基线、实施细则、唯一下一步                      |
| `DECISIONS.md`、`HANDOFF.md`、`AUTHOR_FACTS.md`、`NEEDS_AUTHOR.md`         | 决策记录、环境/命令/坑、作者事实、待作者事项            |
| `docs/design/WORLD_PATH.md`                                                | 坐标系、chunk 锚点/走廊、脚底高度、镜头与 hero 资产规格 |
| `docs/design/ART_DIRECTION.md`                                             | 日漫美术方向、色板 token、构图与动效原则                |
| `docs/ARCHITECTURE.md`、`docs/FUSION_ARCHITECTURE.md`                      | 分层与模块职责、借用件融合                              |
| `docs/ASSETS.md`、`docs/THIRD_PARTY_LICENSES.md`、`docs/BORROW_LEDGER.csv` | 素材来源、许可证、借用台账                              |
| `docs/PERFORMANCE.md`、`docs/KNOWN_ISSUES.md`                              | 性能实测与预算、已知问题                                |
| `docs/screenshots/CONTACT_SHEET.md`                                        | 截图联系表                                              |

## AI 辅助开发说明

本项目的实现、重构、测试与文档由 AI 编程助手在作者张宇航的指令与验收下完成；作者负责方向决策、实机验收与发布。街道、建筑、天空与雨由 Three.js 代码生成；英雄资产由 Blender + Python 脚本在仓库内建模并导出 GLB/WebP；非人物道具为 Kenney CC0，HDRI 与贴图来自 Poly Haven CC0；截图由 Playwright 本地真实运行截取。

## Built on

- [Three.js](https://github.com/mrdoob/three.js)（MIT）、[postprocessing](https://github.com/pmndrs/postprocessing)（Zlib）、[Howler.js](https://github.com/goldfire/howler.js)（MIT）、[nipplejs](https://github.com/yoannmoinet/nipplejs)（MIT）
- [Fontsource](https://fontsource.org/)（Noto Sans SC / ZCOOL XiaoWei，OFL-1.1）
- [Vite](https://github.com/vitejs/vite)、[TypeScript](https://github.com/microsoft/TypeScript)、[Vitest](https://github.com/vitest-dev/vitest)、[Playwright](https://github.com/microsoft/playwright)、[ESLint](https://github.com/eslint/eslint)、[Prettier](https://github.com/prettier/prettier)、[dependency-cruiser](https://github.com/sverweij/dependency-cruiser)、[size-limit](https://github.com/ai/size-limit)、[ajv](https://github.com/ajv-validator/ajv)、[gltf-transform](https://github.com/donmccurdy/glTF-Transform)（MIT）
- [Kenney](https://kenney.nl)（CC0 1.0）、[Poly Haven](https://polyhaven.com)（CC0 1.0）
