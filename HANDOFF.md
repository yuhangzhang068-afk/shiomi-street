# HANDOFF · 如何恢复（环境、命令、坑、脚本用途）

> 接手顺序见 `_briefs/standards/10_长程执行手册与接力协议.md` §2：读标准 → 读 `NEXT_ACTION.md` / `PLAN.md` / `PROGRESS.md` 末 80 行 / `git log -20` → 跑闸门 → 从 `NEXT_ACTION.md` 继续，不向作者提问。
> 本仓库是**汐见街唯一的执行窗口**；ET Lab 在另一个窗口，不要碰。

## 1. 环境

| 项                 | 值                                                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------------------------------- |
| 仓库               | `~/WORK/GitHub_Staging/shiomi-street`（分支 `main`，**不推送**）                                                    |
| Node               | 每个 shell 先 `export PATH=/usr/local/bin:$PATH`（v24.19；需要 ≥ 22）                                               |
| e2e 浏览器         | `PLAYWRIGHT_BROWSERS_PATH=.cache/ms-playwright`                                                                     |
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
PLAYWRIGHT_BROWSERS_PATH=.cache/ms-playwright npm run test:e2e   # 18 条，约 9 分钟，占用 4317 端口
make accept QUICK=1           # 全闸门（T-M0.3 建成后）
```

重建某个 hero 资产（一条命令，输出到 `assets-src/<资产>/out/`，再复制到 `public/models/hero/`）：

```sh
/opt/anaconda3/bin/python3 assets-src/<资产>/make_tex.py        # 贴图 → tex_web/*.webp
~/CreativeStudio/bin/blender -b -P assets-src/<资产>/build_<资产>.py            # 导出 GLB
~/CreativeStudio/bin/blender -b -P assets-src/<资产>/build_<资产>.py -- preview  # 预览渲染 out/prev_*.png
```

## 3. 坐标与约定（建模前必读）

- 世界：x 东、y 上、z 南；玩家从 z=+100 往 -z 走。Blender 坐标 = (x, −z, y)。
- 资产局部原点 = manifest `anchor`；运行时 `model.position.set(anchor)`。
- 脚底高度 = `src/core/chunks.ts` 的 `pathElevation(0, z)`：桥 `2.4·sin(π·t)`；石阶 z -160→-196 线性 0→6.4，z -196→-198 升到 6.6，之后 6.6；山坡 `6.6 + 8.4·smoothstep`；山顶 15。
- 可行走半宽：桥 2.7、石阶 2.3、平台 4.4、庭院 7。
- `chunkWorld.ts`：有 `stand` 组的 chunk，hero 加载后只隐藏 `stand`（地形留 `core`）；没有 `stand` 的整块 `core` 隐藏 —— **所以新资产的占位体要拆进 `stand`，或者资产自带全部可见内容**。
- 屏幕里不得出现人形：`sceneAudit.ts` 按名字/几何类型扫描（`npc|character|humanoid|person|…`、`capsule`），GLB 节点名别踩这些词。

## 4. 脚本用途

| 脚本                             | 用途                                                                         |
| -------------------------------- | ---------------------------------------------------------------------------- |
| `scripts/check-hero.mjs`         | hero manifest 校验（T-S1.7 会升级为解析 GLB 实测）                           |
| `scripts/optimize-gltf.mjs`      | gltf-transform weld/dedup/prune，输出 `docs/evidence/v2/gltf-transform.json` |
| `scripts/path-walk.mjs`          | 自动走通世界路径（奔跑档）                                                   |
| `scripts/stranger-loop.mjs`      | 3 分钟陌生人闭环自动走查（灯里咖啡）                                         |
| `scripts/screenshots.mjs`        | 重拍 `docs/screenshots` 功能截图                                             |
| `scripts/milestone-playtest.mjs` | 真机取证 + 三张 vista                                                        |
| `scripts/privacy-scan.mjs`       | 入库文件的隐私/素材扫描（自产素材白名单在文件里）                            |
| `scripts/borrow_check.py`        | 借用台账硬指标                                                               |
| `scripts/accept.py` + `Makefile` | `make accept`（T-M0.3 建）                                                   |

## 5. 已知的坑

- `npm` 不在默认 PATH：必须先 `export PATH=/usr/local/bin:$PATH`。
- e2e 与 `vite preview` 端口 4317；跑 e2e 时别同时起 preview。
- `src/` 单文件 ≤ 500 行（`check:lines`），`chunkWorld.ts` 已 411 行：新逻辑放 `chunkBuilder.ts` 或新文件。
- `prettier --check .` 覆盖全仓库（含 md/json）：写完文件跑 `npx prettier --write <file>`。
- `privacy-scan` 会扫所有入库文本：文档里不要出现指向本机用户目录的绝对路径、邮箱、未白名单 URL。
- `assets-src/*/tex/`（PNG 原图）不入库，只入库 `tex_web/*.webp`。
- Blender 导出用 `export_image_format="WEBP"`；`bpy.ops.export_scene.gltf` 参数不认时脚本会自动去掉该参数重试。

## 6. 评审通道

- 美学评审由 Antigravity 做：每个资产截图集放 `docs/review/gaes_pack/<资产名>/`，并新建空文件 `READY`；评审意见写 `docs/review/GAES_gemini.md`，出现后按差异清单修改。
- 本窗口不自评自过；等评审期间继续下一个资产。
