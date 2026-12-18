# 第三方许可证清单（THIRD_PARTY_LICENSES）

> 规则：每个依赖写清协议、是否可商用、使用方式（`嵌入` = 打包进产物 / `调用` = 仅在开发或运行期调用）、登记位置。
> 所有运行时依赖均为宽松许可（MIT / ISC / BSD / Apache-2.0 / OFL-1.1 / CC0-1.0），可用于商业闭源或开源发布。

## 1. 运行时依赖（打包进产物或随站点分发）

| 依赖                      | 版本    | 协议                       | 可商用 | 使用方式 | 用途                                      | 备注                                                                   |
| ------------------------- | ------- | -------------------------- | ------ | -------- | ----------------------------------------- | ---------------------------------------------------------------------- |
| three                     | 0.181.2 | MIT                        | 是     | 嵌入     | 3D 渲染、场景、后处理反射                 | 台账 S02（base，承重）                                                 |
| yuka                      | 0.7.8   | MIT                        | 是     | 嵌入     | 12 位街坊的寻路与转向（Graph/FollowPath） | 台账 S14（load_bearing，按需分块）                                     |
| howler                    | 2.2.4   | MIT                        | 是     | 嵌入     | 音景/脚步/店内音乐的加载、混音与声像      | 台账 S12（load_bearing，按需分块）                                     |
| nipplejs                  | 1.0.4   | MIT                        | 是     | 嵌入     | 触屏双摇杆                                | 台账 S17（load_bearing，按需分块）                                     |
| @fontsource/noto-sans-sc  | 5.3.2   | MIT（包）/ OFL-1.1（字体） | 是     | 嵌入     | 中文正文与界面字体（400/700，自托管）     | 台账 S24；字体许可证随 `node_modules/@fontsource/noto-sans-sc/LICENSE` |
| @fontsource/zcool-xiaowei | 5.3.1   | MIT（包）/ OFL-1.1（字体） | 是     | 嵌入     | 标题与招牌字体（400，自托管）             | 同上                                                                   |

## 2. 运行时素材（随站点分发，非 npm）

| 素材                                                          | 来源                                           | 协议                | 可商用 | 使用方式 | 登记位置                                             |
| ------------------------------------------------------------- | ---------------------------------------------- | ------------------- | ------ | -------- | ---------------------------------------------------- |
| Kenney mini-characters（12 个 glb）                           | shorepine/kenney 镜像（原 kenney.nl）          | CC0-1.0             | 是     | 嵌入     | 台账 S30、`docs/ASSETS.md`、`logs/borrow/kenney.txt` |
| Kenney 道具（lantern/bench/pottedPlant/flower_purpleA/books） | 同上                                           | CC0-1.0             | 是     | 嵌入     | 同上                                                 |
| 5 个 WAV 音效（街景/雨/音乐盒/石材/木地板）                   | 本项目 `scripts/generate-audio.mjs` 程序化合成 | CC0-1.0（项目发布） | 是     | 嵌入     | `docs/ASSETS.md`                                     |
| 24 枚线性 SVG 图标                                            | 本项目 `src/ui/icons.ts` 原创                  | MIT（随项目）       | 是     | 嵌入     | `docs/design/ICONS.md`                               |

## 3. 开发与测试依赖（不进入产物）

| 依赖                                                                       | 版本           | 协议       | 可商用 | 使用方式 | 用途                      |
| -------------------------------------------------------------------------- | -------------- | ---------- | ------ | -------- | ------------------------- |
| vite                                                                       | 7.3.8          | MIT        | 是     | 调用     | 构建与预览服务            |
| typescript                                                                 | 5.9.3          | Apache-2.0 | 是     | 调用     | 类型检查                  |
| vitest / @vitest/coverage-v8                                               | 3.2.7          | MIT        | 是     | 调用     | 单元测试与覆盖率          |
| @playwright/test                                                           | 1.59.1         | Apache-2.0 | 是     | 调用     | 端到端与真机 GPU 演练     |
| eslint / @eslint/js / typescript-eslint / eslint-config-prettier / globals | 9.x / 8.x      | MIT        | 是     | 调用     | 代码检查                  |
| prettier                                                                   | 3.6.0          | MIT        | 是     | 调用     | 格式化                    |
| dependency-cruiser                                                         | 18.9.1         | MIT        | 是     | 调用     | 架构分层门禁              |
| ajv                                                                        | 8.20.0         | MIT        | 是     | 调用     | 世界模型 JSON Schema 校验 |
| size-limit / @size-limit/file                                              | 14.3.0         | MIT        | 是     | 调用     | 体积预算门禁              |
| jsdom                                                                      | 26.0.0         | MIT        | 是     | 调用     | 单元测试 DOM 环境         |
| @types/three / @types/node                                                 | 0.181.0 / 22.x | MIT        | 是     | 调用     | 类型声明                  |

## 4. 明确未采用的候选

- **axe-core（MPL-2.0）**：仅在台账 S23 评估，未安装；无障碍对比度用项目自写脚本与单元测试验证（见 `docs/ACCESSIBILITY.md`）。
- **three-pathfinding（MIT）**：评估后保留 reference；街道为线性街道图，采用 yuka 一个寻路库即可（同类只选一个）。
- **lucide / phosphor-icons**：仅作图标风格参考，未打包；项目使用原创 SVG 图标。

## 5. 检查方式

- `npm run check:borrow` 校验台账中每个 `adopt` 行的许可证是否在宽松白名单（MIT/ISC/BSD/Apache-2.0/0BSD/CC0/OFL）。
- `npm run privacy` 扫描仓库内是否出现未登记的外部资源 URL、二进制素材与个人信息。
- 新增依赖时必须同步更新本文件与 `docs/BORROW_LEDGER.csv`。
