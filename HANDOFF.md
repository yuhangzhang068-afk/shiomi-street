# HANDOFF · 如何恢复（环境、命令、坑、脚本用途）

> 接手顺序见 `_briefs/standards/10_长程执行手册与接力协议.md` §2：读标准 → 读 `NEXT_ACTION.md` / `PLAN.md` / 末 80 行 / `git log -20` → 跑闸门 → 从 `NEXT_ACTION.md` 继续，不向作者提问。
> 本仓库是**汐见街唯一的执行窗口**；ET Lab 在另一个窗口，不要碰。

## 1. 环境

| 项                 | 值                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- |
| 仓库               | `~/WORK/GitHub_Staging/shiomi-street`（分支 `main`，**不推送**）                                                    |
| Node               | 每个 shell 先 `export PATH=/usr/local/bin:$PATH`（v24.19；需要 ≥ 22）                                               |
| e2e 浏览器         | 共用 `$HOME/Library/Caches/ms-playwright`（不要在各仓库 `.cache` 里各装一份）                                       |
| Blender 5.2.5      | `~/CreativeStudio/bin/blender`（包装脚本，经 `resource-guard` 串行，占 4 GB）                                       |
| 贴图脚本 Python    | `/opt/anaconda3/bin/python3`（numpy 2.3.5 + Pillow 13.0.0；系统 python3 没有 numpy/PIL）                            |
| 真机 GPU 截图/录像 | Playwright 有头 + `--use-angle=metal`（`scripts/screenshots.mjs` 的写法）；e2e 用 SwiftShader                       |
| 规格               | `_briefs/standards/P6_shiomi-street.md`、`05_汐见街英雄资产交付包.md`、`08_美学与设计标准.md`、`11_前期调研规范.md` |

## 2. 命令

```sh
export PATH=/usr/local/bin:$PATH
npm run check:hero            # manifest 与 GLB 登记（delivered 数、三角面预算）
npm run gate                  # privacy + lint + prettier + 行数 + 依赖方向 + 世界模型 + 借用台账 + typecheck
npm run test:unit             # vitest + 覆盖率（core ≥ 85%）
npm run build && npm run check:bundle
PLAYWRIGHT_BROWSERS_PATH=$HOME/Library/Caches/ms-playwright npm run test:e2e   # 13 条，约 6 分钟，占用 4317 端口
```

重建某个 hero 资产（一条命令，输出到 `assets-src/<资产>/out/`，再复制到 `public/models/hero/`）：

```sh
/opt/anaconda3/bin/python3 assets-src/<资产>/make_tex.py        # 贴图 → tex_web/*.webp
~/CreativeStudio/bin/blender -b -P assets-src/<资产>/build_<资产>.py            # 导出 GLB
~/CreativeStudio/bin/blender -b -P assets-src/<资产>/build_<资产>.py -- preview  # 预览渲染 out/prev_*.png
```

## 2b. 日漫风格层（先读 06 号）

- `src/world/toonPalette.ts`：世界色板 token 与纯参数（单测锁色值）；`src/world/toonStyle.ts`：`toonify(model)`、`toonMaterial()`、描边外壳。资产 GLB 只带 baseColor 贴图 + 自发光 + 顶点色，运行时统一换卡通材质。
- 描边：GLB 里名为 `outline*` 的网格（或材质名含 `outline`）被视为外壳，运行时用深靛紫 `BackSide` 材质，相机 70 m 外关闭；外壳三角面 ≤ 主网格的 30%。
- 材质名决定高光/边缘光强度：`glow|lamp|window|paper|lantern` → 灯光类（自发光随昼夜）；`roof|tile`、`wood|timber|bark`、`vermilion|lacquer`、`plaster`、`paving|path|deck`、`water`、`leaf|grass`；其余按石材。非发光材质别用 `glow/window/lamp` 这类词。
- 体积预算很紧：首屏 212.4/215 kB，按需 37.4/40 kB；新代码先想放哪个分块，不要让 Rollup 生成不在 `.size-limit.json` 清单里的共享块。

## 2c. 建模管线（日漫风）

- 共享库 `assets-src/_lib/hero.py`：`Model` / `Part` / `Outline`、`box / prism / revolve / grid / strip_x / roof`、焊接倒角、描边外壳、导出与 EEVEE 卡通预览；`roof()` 的 `ridge` 沿 x（0 = 攒尖，2a = 两坡），中心参数 `cx/cz` 必须传；`assets-src/_lib/paint.py`：手绘贴图（`ashlar / flagstones / tiles / wood / plaster / lacquer / mottle`）。
- 资产目录 `assets-src/hero_<名字>/`：`build_<名字>.py` + `make_tex.py` + `tex_web/`；输出 `public/models/hero/hero_<名字>.glb`。
- 一条命令：`assets-src/rebuild.sh hero_<名字>`（导出）或 `assets-src/rebuild.sh hero_<名字> preview`（6 角度预览到 `out/`）。
- 导出后：把 `HERO_STATS` 打印的三角面（总数与主/外壳）和包围盒写进 `manifest.json`，跑 `npm run check:hero`（实测比对）。`manifest.json` 的 bbox 必须用 check 实测值（有的轴与 HERO_STATS 差 1–2 mm）。GLB 里只能有 baseColor 贴图 + 自发光（强度 1–3）+ 顶点色，材质单面，名字别撞人形词。
- 截图：`scripts/shots/<名字>.json` 配机位 → `node scripts/hero-shots.mjs scripts/shots/<名字>.json docs/screenshots`；评审包：`node scripts/review-pack.mjs <名字> scripts/shots/hero_<名字>.json "docs/screenshots/hero_<名字>_render_*.png"`（生成 `docs/review/gaes_pack/<名字>/` + `READY`）。
- 注意：`export_keep_originals` 只在 `AUTO` 格式下生效，与 `WEBP` 同用会导出 1×1 占位图；Blender 导入会生成 `__pycache__`（已 gitignore）。

## 3. 坐标与约定（建模前必读）

- 世界：x 东、y 上、z 南；玩家从 z=+100 往 -z 走。Blender 坐标 = (x, −z, y)。
- 资产局部原点 = manifest `anchor`；运行时 `model.position.set(anchor)`。
- 脚底高度 = `src/core/chunks.ts` 的 `pathElevation(0, z)`：桥 `2.4·sin(π·t)`；石阶 z -160→-196 线性 0→6.4，z -196→-198 升到 6.6，之后 6.6；山坡 `6.6 + 8.4·smoothstep`；山顶 15。
- 可行走半宽：桥 2.7、石阶 2.3、平台 4.4、庭院 7。
- `chunkWorld.ts`：有 `stand` 组的 chunk，hero 加载后只隐藏 `stand`（地形留 `core`）；没有 `stand` 的整块 `core` 隐藏 —— **所以新资产的占位体要拆进 `stand`，或者资产自带全部可见内容**。
- 屏幕里不得出现人形：`sceneAudit.ts` 按名字/几何类型扫描（`npc|character|humanoid|person|…`、`capsule`），GLB 节点名别踩这些词。

## 4. 脚本用途

| 脚本                             | 用途                                                                                                                                                                                                                                    |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scripts/check-hero.mjs`         | hero manifest 校验（解析 GLB 实测三角面/包围盒/贴图/许可证）                                                                                                                                                                            |
| `scripts/optimize-gltf.mjs`      | gltf-transform weld/dedup/prune，输出 `docs/evidence/v2/gltf-transform.json`                                                                                                                                                            |
| `scripts/path-walk.mjs`          | 自动走通世界路径（奔跑档）                                                                                                                                                                                                              |
| `scripts/screenshots.mjs`        | 重拍 `docs/screenshots` 功能截图                                                                                                                                                                                                        |
| `scripts/milestone-playtest.mjs` | 真机取证 + 三张 vista                                                                                                                                                                                                                   |
| `scripts/privacy-scan.mjs`       | 入库文件的隐私/素材扫描（自产素材白名单在文件里）                                                                                                                                                                                       |
| `scripts/borrow_check.py`        | 借用台账硬指标                                                                                                                                                                                                                          |
| `scripts/hero-shots.mjs`         | 实机截图（有头 Chromium + Metal）：`node scripts/hero-shots.mjs scripts/shots/<资产>.json docs/screenshots`；机位表在 `scripts/shots/`                                                                                                  |
| `scripts/f2-transition.mjs`      | F2 过渡取证（headless Chromium，`channel: 'chromium'`，Metal）：录 3 条 20 秒漫步 + 3 张 vista 到 `docs/evidence/f2/`，逐 100 ms 读 QA 审计连续性，自动 SSIM 裁切对齐与突变帧重录；先 `npm run build` 并确保 `ffmpeg`/`ffprobe` 在 PATH |

## 5. 已知的坑

- `npm` 不在默认 PATH：必须先 `export PATH=/usr/local/bin:$PATH`。
- e2e 与 `vite preview` 端口 4317；跑 e2e 时别同时起 preview。
- `scripts/hero-shots.mjs` 用 `vite preview` 读 `dist/`：改了 GLB 或源码后先 `npm run build` 再截图，否则拍到的仍是旧构建（本次屋顶修正后踩过一次）。
- `src/` 单文件 ≤ 500 行（`check:lines`），`chunkWorld.ts` 已 411 行：新逻辑放 `chunkBuilder.ts` 或新文件。
- `prettier --check .` 覆盖全仓库（含 md/json）：写完文件跑 `npx prettier --write <file>`。
- `privacy-scan` 会扫所有入库文本：文档里不要出现指向本机用户目录的绝对路径、邮箱、未白名单 URL。
- `assets-src/*/tex/`（PNG 原图）不入库，只入库 `tex_web/*.webp`。
- Blender 导出用 `export_image_format="WEBP"`；`bpy.ops.export_scene.gltf` 参数不认时脚本会自动去掉该参数重试。
- `scripts/f2-transition.mjs` 需先把 `$HOME/CreativeStudio/bin` 加进 PATH（ffmpeg/ffprobe）且先 `npm run build`；自起 `vite preview` 4347，别与 e2e 的 4317 冲突；raw 录屏留在 `.cache/f2-video/`（已 gitignore）。
- `privacy-scan` 的自产素材白名单只允许 `docs/evidence/<一层>/<文件>`：证据子目录（如 `before/`）会被判 WARN，对比基线放 `.cache/`。

## 6. 评审通道

- 北极星是漫步式场景（`FORM_PLAN.md`）：每件 hero 资产交付后出三机位截图 + 6 角度渲染，自审并写明与日漫背景的差距，作者看一眼说“可以/要改哪里”。
- 区域过渡三条录屏 + 三张 vista 交作者审美检查点（`docs/evidence/f2/REPORT.md`；原 Claude 复核槽位按 12-21 指令改为作者看审美，D-021），通过前不做商店与其余资产；本窗口不自评自过。
