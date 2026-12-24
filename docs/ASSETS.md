# 素材来源与许可证（ASSETS）

本项目只使用 **CC0 1.0**（公有领域）外部素材与项目自产素材。所有文件与许可证逐项登记；下载记录与校验值见 `logs/borrow/kenney.txt` 与 `logs/borrow/polyhaven.txt`。

## 1. 外部 3D 模型（Kenney，CC0 1.0，仅非人物小件）

- 作者：Kenney（<https://kenney.nl>）
- 许可证：Creative Commons Zero（CC0 1.0）— <https://creativecommons.org/publicdomain/zero/1.0/>，可商用、可修改、无需署名；本项目仍主动署名与登记。
- 获取镜像：<https://github.com/shorepine/kenney>（`3d/` 目录，CC0 全量库镜像；原包来自 kenney.nl）
- 下载时间：2026-12-18；文件 MD5/大小见 `logs/borrow/kenney.txt`
- 存放目录：`public/assets/models/props/`

| 文件                          | 来源路径（镜像内）                      | 用途                               |
| ----------------------------- | --------------------------------------- | ---------------------------------- |
| `props/lantern.glb`           | `3d/fantasy-town/lantern.glb`           | 店门口立式灯笼                     |
| `props/bench.glb`             | `3d/furniture/bench.glb`                | 街边长椅                           |
| `props/pottedPlant.glb`       | `3d/furniture/pottedPlant.glb`          | 花室门口盆栽                       |
| `props/flower_purpleA.glb`    | `3d/nature/flower_purpleA.glb`          | 花室门口花束                       |
| `props/books.glb`             | `3d/furniture/books.glb`                | 书房陈设（已下载登记，当前未放置） |
| `props/Textures/colormap.png` | `3d/fantasy-town/Textures/colormap.png` | 灯笼共享调色板贴图                 |

**V2 删除记录**：按作者 V2 要求「屏幕里不得出现人形模型」，`public/assets/models/characters/` 下 12 个 mini-characters 人物 glb 与 `colormap.png` 已全部删除，Yuka 寻路依赖已卸载；`src/world/sceneAudit.ts` 与 E2E/单测自动扫描场景图确认 `humanoids = 0`。

集成位置：`src/world/gltfProps.ts`（GLTFLoader 按需分块）。加载失败时自动退回程序化街道小件。

## 2. 外部 HDRI 与贴图（Poly Haven，CC0 1.0）

- 作者：Poly Haven（<https://polyhaven.com>）
- 许可证：CC0 1.0 Universal（public domain dedication），可商用、可修改、无需署名；本项目主动登记。
- 下载时间：2026-12-19；SHA-256 与字节数见 `logs/borrow/polyhaven.txt` 与 `public/assets/polyhaven/CREDITS.txt`
- 存放目录：`public/assets/polyhaven/`

| 文件                            | 来源页面                                         | 用途                                                    |
| ------------------------------- | ------------------------------------------------ | ------------------------------------------------------- |
| `kloppenheim_02_puresky_1k.hdr` | <https://polyhaven.com/a/kloppenheim_02_puresky> | 黄昏天空 HDRI，经 PMREM 作为 `scene.environment` 环境光 |

集成位置：`src/engine/environment.ts`（HDRI + PMREM）。加载失败时保留程序化颜色材质，不阻断游玩。

2026-12-20 起不再随站点分发 3 张照片级漫反射贴图（`stone_wall_04` / `grey_roof_tiles` / `oak_wood_planks` 的 1K JPG）：按日漫风美术方向（`06` 号 §1“不是照片级 PBR”），占位体与世界地形改为世界色板的卡通材质，石/瓦/木/灰泥的手绘贴图由各 hero 资产自带。原下载记录与 SHA-256 仍保留在 `logs/borrow/polyhaven.txt`。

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

## 5. 自产图形与 hero 资产占位

- 24 枚 24×24 线性 SVG 图标：`src/ui/icons.ts`（原创）。
- 街道、建筑、店铺立面、室内陈设、招牌文字、天空与雨：全部由 `src/world/` 与 `src/engine/` 代码程序化生成。
- 生活痕迹：`src/world/traces.ts`（亮窗、蒸汽/炊烟、门口小物、猫）与 `src/world/street.ts`（自行车、灯笼等）程序化生成。
- 世界路径占位：`src/world/chunkWorld.ts` 生成石桥/鸟居石阶/山坡小径/山顶古堡的同尺寸占位几何；**hero 资产（`hero_bridge.glb` 等 7 个）由作者/Claude 在 Blender 制作交付**，规格见 `docs/design/WORLD_PATH.md` 与 `public/models/hero/manifest.json`，到货后放入 `public/models/hero/` 并把 manifest 状态改为 `delivered` 即自动替换占位。
- 截图与录屏：`docs/screenshots/`、`docs/evidence/`，由本仓库脚本在本地真实运行后截取。

### 5.1 hero 资产（Blender 5.2 脚本程序化原创，CC0-1.0；2026-12-20 起为日漫风）

| 资产                 | 文件                                      | 三角面（主网格 + 描边外壳） | 源码与贴图                                                                                                     | 状态                                                        |
| -------------------- | ----------------------------------------- | --------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| 汐见桥（双拱石桥）   | `public/models/hero/hero_bridge.glb`      | 7,476（6,160 + 1,316）      | `assets-src/hero_bridge/`（`build_bridge.py`、`make_tex.py`、`tex_web/`）+ 共享库 `assets-src/_lib/`           | 日漫风 v2 已交付（2026-12-20；形体沿用 Claude 的写实风 v1） |
| 鸟居石阶与山顶小社殿 | `public/models/hero/hero_torii_steps.glb` | 10,436（9,096 + 1,340）     | `assets-src/hero_torii_steps/`（`build_torii_steps.py`、`make_tex.py`、`tex_web/`）+ 共享库 `assets-src/_lib/` | 日漫风已交付（2026-12-20）                                  |
| 山顶灯守古堡         | `public/models/hero/hero_castle.glb`      | 24,274（20,268 + 4,006）    | `assets-src/hero_castle/`（`build_castle.py`、`make_tex.py`、`tex_web/`）+ 共享库 `assets-src/_lib/`           | 日漫风已交付（2026-12-20）                                  |
| 石灯笼组             | `public/models/hero/hero_lamps.glb`       | 1,000（822 + 178）          | `assets-src/hero_lamps/`（`build_lamps.py`、`make_tex.py`、`tex_web/`）+ 共享库 `assets-src/_lib/`             | 日漫风已交付（2026-12-20）                                  |

三间店（2026-12-24 交付）：

| 资产     | 文件                                     | 三角面（主网格 + 描边外壳） | 源码                                                          |
| -------- | ---------------------------------------- | --------------------------- | ------------------------------------------------------------- |
| 灯里咖啡 | `public/models/hero/hero_shop_akari.glb` | 11,730（10,934 + 796）      | `assets-src/hero_shop_akari/`、`assets-src/_lib/shopfront.py` |
| 千页书房 | `public/models/hero/hero_shop_sen.glb`   | 17,022（15,670 + 1,352）    | `assets-src/hero_shop_sen/`、`assets-src/_lib/shopfront.py`   |
| 潮汐商店 | `public/models/hero/hero_shop_ushio.glb` | 8,554（8,290 + 264）        | `assets-src/hero_shop_ushio/`、`assets-src/_lib/shopfront.py` |

招牌文字由 `make_tex.py` 用 ZCOOL XiaoWei 与 Noto Sans SC（均为 SIL OFL 1.1）绘进贴图。

- 交付约定：局部原点 = `manifest.json` 的 `anchor`（桥为 `[0, 0, -128]`），运行时 `chunkWorld.ts` 加载后按锚点平移；桥面顶高度与 `pathElevation` 一致（`2.4·sin(π·t)`）；栏墙柱位置与占位桥一致（每 4 m 一根，顶高 +0.92），占位灯笼继续放在柱顶。
- 加载后只隐藏占位桥体（桥面带、侧墙、桥墩、端柱），河面与两岸保留。
- 描边外壳是同一 GLB 里的 `outline_*` 网格（三角面 ≤ 主网格的 30%），运行时用深靛紫反向外壳材质，相机 70 m 外关闭。
- 风格（06 号美术方向）：GLB 只带手绘低频 baseColor 贴图（WebP 1024/512，由 `make_tex.py` + `assets-src/_lib/paint.py` 生成：大石块、大块铺石、素石）与顶点色，不带法线/金属度贴图，不用 Draco；整份 GLB 490 KB。运行时由 `src/world/toonStyle.ts` 统一换成卡通材质。
- 一条命令重建：`assets-src/rebuild.sh hero_bridge`（贴图 → Blender 无头导出 → 直接写入 `public/models/hero/`）；`assets-src/rebuild.sh hero_bridge preview` 渲染 6 角度卡通预览到 `assets-src/hero_bridge/out/`。
- 校验：`npm run check:hero` 解析 GLB 实测三角面、包围盒、贴图尺寸、材质与描边比例，与 manifest 逐项比对（数字不是手抄的）。
- `hero_torii_steps`：锚点 `[0, 0, -160]`（局部 zL = 世界 z + 160），包围盒 `[9.72, 13.237, 56.03]`，覆盖世界 z -156 → -212。下鸟居 z=-163（base y=0.711）、18 级石阶（顶高 = `pathElevation`，z -160→-196）、过渡两级与平台（y=6.6，z -198→-212）、上鸟居 z=-198.5（×0.82）、小社殿中心 z=-208.4（石基座、朱柱、障子门与侧窗暖光、注连绳与纸垂、檐下灯笼、赛钱箱、四坡和瓦屋顶）。两侧每 4 m 一座石灯笼座（x=±3.65，z=-162-4k，座面 = 脚下高度 + 0.62），座面由 `hero_lamps` 石灯笼占用。
- `hero_torii_steps` 接入：`chunkWorld.ts` 的 `buildShrine` 把石阶/平台/挡墙/灯座/两座鸟居/小社殿占位视觉拆进 `stand`（hero 加载后隐藏），神社段地形网格留在 core，用 `ridgeProfile/ridgeHeight` 与桥岸、山坡逐格同高；GLB 约 684 KB，贴图 11 张 WebP（roof 1024，其余 512/256）。
- `hero_castle`：锚点 `[0, 15, -304]`（局部 yL = 世界 y - 15、zL = 世界 z + 304），包围盒 `[28.851, 31.32, 50.747]`。南侧庭院地面顶面 yL=0（世界 y=15，zL 12→44 即 z -292→-260），石砌基座/挡土墙、铺地与浅色中线、两侧及南侧围墙压顶、院门（双柱、木额、匾额、瓦檐与两盏挂灯）、6 座石灯（x=±7.55，z=-285/-275.5/-266）。主体底层石墙（zL -4→12）+ 上层木骨架灰泥（zL -3.4→11.65），四角圆塔（x=±11.25，zL=9.4 与 -2.35，进深 14 边、四坡瓦顶 + 宝珠），中央主塔（zL 1.8→12，顶 yL 27.1 含宝珠），正门（三级台阶、石套木门、暖光横披窗、门廊瓦檐、壁灯）。共 41 扇窗（暖窗 28、暗窗 13），含主立面、主塔中央大窗、圆塔南向/外侧窗与西侧山墙窗，全部带木框与窗棂。
- `hero_castle` 接入：`buildCastle` 全部占位视觉（庭院、院门、塔楼、主楼、窗与屋顶）拆进 `stand`，hero 加载后隐藏；资产自带庭院地面（顶面 y=15）与 `pathElevation` 齐平，山坡小径 z=-260 直接接院门。GLB 约 1.44 MB，贴图 11 张 WebP（roof 1024，其余 512/256/128）。

- `hero_lamps`：单体石灯笼，原点 = 底面中心（y=0），总高 2.44 m，包围盒 `[1.27, 2.44, 1.277]`；两层方石座、八棱石柱双箍、中台、木框暖光灯室（`toro_glow` 自发光）、四坡和瓦小顶与八棱宝珠。GLB 约 77 KB，贴图 5 张 WebP（256/128）。
- `hero_lamps` 接入：位置表 `lampSpots(chunk)`（`src/core/chunks.ts`）共 34 处——桥两端柱顶 4 盏（x=±3.6，z=-101/-155，y=3.4，×0.62）、石阶两侧灯座 18 盏（x=±3.65，z=-162-4k，y=脚下高度+0.62）、山坡小径 12 盏（z=-214..-258 每 4 m，左右交替、路侧 ±2.35，y=脚下高度-0.2），全部落在可行走走廊外；`src/world/heroLamps.ts` 加载一次并把模板网格卡通化，再按分段生成 `InstancedMesh`（描边随距离开关），`chunkWorld.ts` 移除占位灯笼组；未交付或加载失败保留占位。e2e 断言 `chunks.heroLamps`。
