# 素材来源与许可证（ASSETS）

本项目只使用 **CC0 1.0**（公有领域）外部素材与项目自产素材。所有文件与许可证逐项登记；下载记录与校验值见 `logs/borrow/kenney.txt`。

## 1. 外部 3D 模型（Kenney，CC0 1.0）

- 作者：Kenney（<https://kenney.nl>）
- 许可证：Creative Commons Zero（CC0 1.0）— <https://creativecommons.org/publicdomain/zero/1.0/>，可商用、可修改、无需署名；本项目仍主动署名与登记。
- 获取镜像：<https://github.com/shorepine/kenney>（`3d/` 目录，CC0 全量库镜像；原包来自 kenney.nl）
- 下载时间：2026-12-18；文件 MD5/大小见 `logs/borrow/kenney.txt`
- 存放目录：`public/assets/models/`

| 文件                                          | 来源路径（镜像内）                          | 用途                                  |
| --------------------------------------------- | ------------------------------------------- | ------------------------------------- |
| `characters/character-female-a…f.glb`（6 个） | `3d/mini-characters/character-female-*.glb` | 6 位女性街坊模型（含 idle/walk 动画） |
| `characters/character-male-a…f.glb`（6 个）   | `3d/mini-characters/character-male-*.glb`   | 6 位男性街坊模型（含 idle/walk 动画） |
| `characters/Textures/colormap.png`            | `3d/mini-characters/Textures/colormap.png`  | 人物共享调色板贴图                    |
| `props/lantern.glb`                           | `3d/fantasy-town/lantern.glb`               | 店门口立式灯笼                        |
| `props/bench.glb`                             | `3d/furniture/bench.glb`                    | 街边长椅                              |
| `props/pottedPlant.glb`                       | `3d/furniture/pottedPlant.glb`              | 花室门口盆栽                          |
| `props/flower_purpleA.glb`                    | `3d/nature/flower_purpleA.glb`              | 花室门口花束                          |
| `props/books.glb`                             | `3d/furniture/books.glb`                    | 书房陈设（已下载登记，当前未放置）    |
| `props/Textures/colormap.png`                 | `3d/fantasy-town/Textures/colormap.png`     | 灯笼共享调色板贴图                    |

集成位置：`src/world/characterModels.ts`（GLTFLoader + SkeletonUtils，按需分块）、`src/world/gltfProps.ts`（GLTFLoader）。加载失败时自动退回程序化人形与程序化街道。

## 2. 自产音频（CC0，程序化合成）

由 `scripts/generate-audio.mjs` 生成，不包含任何外部采样；项目以 CC0 1.0 发布这些文件。

| 文件                                     | 用途                   |
| ---------------------------------------- | ---------------------- |
| `public/assets/audio/street-loop.wav`    | 街道底噪（4 s 循环）   |
| `public/assets/audio/rain-loop.wav`      | 雨声（3 s 循环）       |
| `public/assets/audio/interior-music.wav` | 店内音乐盒（4 s 循环） |
| `public/assets/audio/step-stone.wav`     | 石材地面脚步           |
| `public/assets/audio/step-wood.wav`      | 木地板脚步             |

播放由 Howler.js（MIT）完成，见 `docs/BORROW_LEDGER.csv` 的 `howler.js` 行。

## 3. 字体（SIL OFL 1.1，经 Fontsource 自托管）

- Noto Sans SC 400 / 700（SIL OFL 1.1）
- ZCOOL XiaoWei 400（SIL OFL 1.1）

来源：`@fontsource/noto-sans-sc`、`@fontsource/zcool-xiaowei`（npm，Fontsource 打包），许可证随包附带；`src/assets/fonts/` 下为子集文件。

## 4. 自产图形

- 24 枚 24×24 线性 SVG 图标：`src/ui/icons.ts`（原创）。
- 街道、建筑、店铺立面、室内陈设、招牌文字、天空与雨：全部由 `src/world/` 与 `src/engine/` 代码程序化生成。
- 截图与录屏：`docs/screenshots/`、`docs/evidence/`，由本仓库脚本在本地真实运行后截取。
