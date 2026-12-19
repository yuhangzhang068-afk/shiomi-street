# NEXT_ACTION · 唯一的下一步

> 每完成一个任务立刻重写本文件（≤ 10 行）。风格：日漫风 A（新海诚式背景美术 + 轻度卡通渲染），见 `06_汐见街美术方向_日漫风.md`。

- **做什么**：T-S1.0b `hero_bridge` 重做日漫风（06 §4）。
- **在哪**：新建共享建模库 `assets-src/_lib/hero.py`（面片/倒角盒/棱柱/旋转体/和式屋顶、焊接倒角、描边外壳、卡通材质、导出与预览）与 `assets-src/_lib/paint.py`（手绘低频贴图：大石块、铺石、瓦、木、灰泥、朱漆）；`assets-src/hero_bridge/{build_bridge.py,make_tex.py}` 改用共享库并重导出 `public/models/hero/hero_bridge.glb`；`scripts/optimize-gltf.mjs` 注册 WebP 扩展。
- **不变量**：形体、尺寸、桥面高度曲线 `y_top(zL)=2.4·sin(π(28−zL)/56)`、柱位（z=26−4k，x=±2.90，顶高 +0.92）、端柱、锚点 `[0,0,-128]`。
- **怎么验证**：`npm run check:hero`；`npm run gate`、`test:unit`、`build`、`check:bundle`（按需分块 ≤ 40 kB）；`npm run test:e2e -g "世界路径"`；`npm run assets:optimize` 能读；`node scripts/hero-shots.mjs scripts/shots/hero_bridge.json docs/screenshots`（≥ 3 机位 + hideHud 近景）；Blender 6 角度预览。
- **做完更新**：勾 `PLAN.md` T-S1.0b；`manifest.json`（triangles/bbox 实测）、`docs/ASSETS.md` §5.1、`docs/THIRD_PARTY_LICENSES.md`、`PROGRESS.md`；截图集 → `docs/review/gaes_pack/hero_bridge/` + `touch READY`；commit `feat(s1.0b): …`；重写本文件为 T-S1.1（torii_steps）。
