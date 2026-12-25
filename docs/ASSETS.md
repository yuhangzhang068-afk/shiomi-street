# 素材来源与许可证（ASSETS）

本项目只使用 **CC0 1.0**（公有领域）外部素材与项目自产素材。所有文件与许可证逐项登记；

## 1. 外部 3D 模型（Kenney，CC0 1.0，仅非人物小件）

- 作者：Kenney（<https://kenney.nl>）
- 许可证：Creative Commons Zero（CC0 1.0）— <https://creativecommons.org/publicdomain/zero/1.0/>，可商用、可修改、无需署名；本项目仍主动署名与登记。
- 获取镜像：<https://github.com/shorepine/kenney>（`3d/` 目录，CC0 全量库镜像；原包来自 kenney.nl）
- 下载时间：2026-12-18
- 存放目录：`public/assets/models/props/`

| 文件                          | 来源路径（镜像内）                      | 用途               |
| ----------------------------- | --------------------------------------- | ------------------ |
| `props/lantern.glb`           | `3d/fantasy-town/lantern.glb`           | 店门口立式灯笼     |
| `props/bench.glb`             | `3d/furniture/bench.glb`                | 街边长椅           |
| `props/pottedPlant.glb`       | `3d/furniture/pottedPlant.glb`          | 花室门口盆栽       |
| `props/flower_purpleA.glb`    | `3d/nature/flower_purpleA.glb`          | 花室门口花束       |
| `props/books.glb`             | `3d/furniture/books.glb`                | 书房陈设（备用）   |
| `props/Textures/colormap.png` | `3d/fantasy-town/Textures/colormap.png` | 灯笼共享调色板贴图 |

集成位置：`src/world/gltfProps.ts`（GLTFLoader 按需分块）。加载失败时自动退回程序化街道小件。

## 2. 外部 HDRI 与贴图（Poly Haven，CC0 1.0）

- 作者：Poly Haven（<https://polyhaven.com>）
- 许可证：CC0 1.0 Universal（public domain dedication），可商用、可修改、无需署名；本项目主动登记。
- 下载时间：2026-12-19；SHA-256 与字节数见 `public/assets/polyhaven/CREDITS.txt`
- 存放目录：`public/assets/polyhaven/`

| 文件                            | 来源页面                                         | 用途                                                    |
| ------------------------------- | ------------------------------------------------ | ------------------------------------------------------- |
| `kloppenheim_02_puresky_1k.hdr` | <https://polyhaven.com/a/kloppenheim_02_puresky> | 黄昏天空 HDRI，经 PMREM 作为 `scene.environment` 环境光 |

集成位置：`src/engine/environment.ts`（HDRI + PMREM）。加载失败时保留程序化颜色材质，不阻断游玩。

## 3. 自产音频（CC0，程序化合成）

由 `scripts/generate-audio.mjs` 生成，不包含任何外部采样；项目以 CC0 1.0 发布这些文件。

| 文件                                     | 用途                   |
| ---------------------------------------- | ---------------------- |
| `public/assets/audio/street-loop.wav`    | 街道底噪（4 s 循环）   |
| `public/assets/audio/rain-loop.wav`      | 雨声（3 s 循环）       |
| `public/assets/audio/interior-music.wav` | 店内音乐盒（4 s 循环） |
| `public/assets/audio/step-stone.wav`     | 石材地面脚步           |
| `public/assets/audio/step-wood.wav`      | 木地板脚步             |

播放使用浏览器原生 Web Audio（`src/audio/audioEngine.ts`）。环境层另有 `water-loop`、`wind-loop`、`bell-loop`、`birds-loop` 四个素材，同由 `scripts/generate-audio.mjs` 程序化生成（CC0）。

## 4. 字体（SIL OFL 1.1，经 Fontsource 自托管）

- Noto Sans SC 400 / 700（SIL OFL 1.1）
- ZCOOL XiaoWei 400（SIL OFL 1.1）

来源：`@fontsource/noto-sans-sc`、`@fontsource/zcool-xiaowei`（npm，Fontsource 打包），许可证随包附带；`src/assets/fonts/` 下为子集文件。

## 5. 自产图形与模型

- 24 枚 24×24 线性 SVG 图标：`src/ui/icons.ts`（原创）。
- 街道、建筑、店铺立面、室内陈设、招牌文字、天空与雨：全部由 `src/world/` 与 `src/engine/` 代码程序化生成。
- 生活痕迹：`src/world/traces.ts`（亮窗、蒸汽/炊烟、门口小物、猫）与 `src/world/street.ts`（自行车、灯笼等）程序化生成。
- 7 件主要模型由 Blender 脚本建模（见 §5.1），清单见 `public/models/hero/manifest.json`；模型加载失败时回退到代码生成的几何。
- 截图与预告片：`docs/evidence/`，由本仓库脚本在本地真实运行后截取。

### 5.1 hero 资产（Blender 5.2 脚本程序化原创，CC0-1.0；2026-12-20 起为日漫风）

| 资产                 | 文件                                      | 三角面（主网格 + 描边外壳） | 源码与贴图                                                                                                     | 风格   |
| -------------------- | ----------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------- | ------ |
| 汐见桥（双拱石桥）   | `public/models/hero/hero_bridge.glb`      | 7,476（6,160 + 1,316）      | `assets-src/hero_bridge/`（`build_bridge.py`、`make_tex.py`、`tex_web/`）+ 共享库 `assets-src/_lib/`           | 日漫风 |
| 鸟居石阶与山顶小社殿 | `public/models/hero/hero_torii_steps.glb` | 10,436（9,096 + 1,340）     | `assets-src/hero_torii_steps/`（`build_torii_steps.py`、`make_tex.py`、`tex_web/`）+ 共享库 `assets-src/_lib/` | 日漫风 |
| 山顶灯守古堡         | `public/models/hero/hero_castle.glb`      | 24,274（20,268 + 4,006）    | `assets-src/hero_castle/`（`build_castle.py`、`make_tex.py`、`tex_web/`）+ 共享库 `assets-src/_lib/`           | 日漫风 |
| 石灯笼组             | `public/models/hero/hero_lamps.glb`       | 1,000（822 + 178）          | `assets-src/hero_lamps/`（`build_lamps.py`、`make_tex.py`、`tex_web/`）+ 共享库 `assets-src/_lib/`             | 日漫风 |

三间店：

| 资产     | 文件                                     | 三角面（主网格 + 描边外壳） | 源码                                                          |
| -------- | ---------------------------------------- | --------------------------- | ------------------------------------------------------------- |
| 灯里咖啡 | `public/models/hero/hero_shop_akari.glb` | 11,730（10,934 + 796）      | `assets-src/hero_shop_akari/`、`assets-src/_lib/shopfront.py` |
| 千页书房 | `public/models/hero/hero_shop_sen.glb`   | 17,022（15,670 + 1,352）    | `assets-src/hero_shop_sen/`、`assets-src/_lib/shopfront.py`   |
| 潮汐商店 | `public/models/hero/hero_shop_ushio.glb` | 8,554（8,290 + 264）        | `assets-src/hero_shop_ushio/`、`assets-src/_lib/shopfront.py` |

招牌文字由 `make_tex.py` 用 ZCOOL XiaoWei 与 Noto Sans SC（均为 SIL OFL 1.1）绘进贴图。

- 一条命令重建单个资产：`assets-src/rebuild.sh hero_<名称>`；`npm run check:hero` 实测三角面、包围盒、贴图与清单比对。
