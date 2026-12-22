# PROGRESS · 汐见街执行日志（只追加）

> 契约文件（`standards/10`、`standards/36` R2）。时间、动作、命令摘要、提交哈希。

- `2026-12-22 02:05` [F2 基线] 提交 `bcb3e8e` 完成 F2 区域过渡（12 通道连续大气曲线、3 条 20s 录屏、3 张 vista），停在作者审美检查点；`stash@{0}` 保留 F1.4 商店 WIP 未动。
- `2026-12-22 21:20` [F3 启动] 读完 `38`、`00`、`10`、`36`、`42`、`43` 与 `docs/evidence/f2/REPORT.md`；盘点基线：`hygiene_check` 0 WARN，`check:bundle` 首屏 213.96/215 kB、按需 38.38/40 kB；定位突现/闪烁根因（chunk 硬显隐、hero 与 stand 瞬间切换、detail 与 outline 无滞回、阴影未 texel 对齐、山坡地形刺穿路径 Z-fighting、camera near=0.065/far=260 过窄）。
- `2026-12-22 21:24` [F3 基线] 新增 `scripts/check_pop.py` 与 `scripts/f3-capture.mjs`，后台采集未修改前的 60 s 基线录屏（`.cache/f3-before/`），并补齐根目录 `MISSION.md` 与 `PROGRESS.md`（R2/R3/R7）。
- `2026-12-22 21:35` [F3-D1] 完成去突现/闪烁与神社碰撞：chunk 加载/卸载边距 135/165 m、Bayer 4×4 互补抖动淡入（0.6 s）、detail/kit/outline 均加 ≥15% 滞回、阴影 texel 对齐、`near=0.14/far=950`、山脊中心下压与民居窗门旋正、桥橘猫抬高、`SHRINE_COLLIDERS` 阻挡穿墙。`gate` 全绿，`test:unit` 21 文件 168 条全过。
- `2026-12-22 21:41` [F3-D2] 完成汐见观景台与多层远景（近山—远山—海湾—沿岸天际线—柔边雾带—日出/日落太阳盘与体积光束），经两轮实机审图修复硬边圆锥光束、过曝太阳光斑、穿台树木/民居与错层台阶 Z-fighting。
- `2026-12-22 21:47` [F3-D3] 完成起伏噪声三区混合地面（草/土/岩）+ 256px 手绘细节贴图，录制昼/夜两条 60 s 路径视频与日出/日落/俯视成品图；`check_pop` 前 47 s 直线段：基线 1 突变帧 → 修复后昼/夜均 0 突变帧、闪烁 0.0；生成 `before_after_pop.webm` 与两张前后对比图；写入 `REPORT.md` 与 `DECISIONS.md` 演化复盘，停在作者审美检查点。
