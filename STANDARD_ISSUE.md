# STANDARD_ISSUE · 发现的标准问题（只提出，不自行改标准）

> 依据 `10_长程执行手册与接力协议.md` §3：“发现标准有误 → 写 STANDARD_ISSUE.md，按原标准继续”。处理人：Claude（标准维护）。

## SI-01 英雄资产压缩口径三处不一致

- `P6_shiomi-street.md` S1：贴图“KTX2 或 WebP，**网格 Draco**”。
- `05_汐见街英雄资产交付包.md` §2：推荐 1024 WebP（`EXT_texture_webp`），**不用 Draco**。
- `docs/design/WORLD_PATH.md` §6：推荐 KTX2（BasisU）或 WebP，**网格可用 Draco**；`public/models/hero/manifest.json` 顶层 `compression` 写的是 `"draco + ktx2 (or webp fallback)"`。
- 参考实现 `hero_bridge.glb`（Claude 交付）：WebP 贴图、无 Draco。
- 建议：以 05 为准，把 P6 S1 与 WORLD_PATH §6 改为“贴图 WebP 或 KTX2（≤ 2048）；网格不压缩（≤ 30k 三角面已足够小，避免引入 Draco 解码器体积）”；manifest 的 `compression` 字段同步改。本窗口在 Clarify 之前按 05 执行（见 `DECISIONS.md` D-001）。

## SI-02 P6 S1 的“+Z 朝南”与 `lamps` / `shop_*` 的朝向约定未写明

- S1 写“原点 = manifest 的 anchor（局部 = 世界 − anchor），+Z 朝南”，05 §2 同。对桥、鸟居、古堡成立；但 `lamps` 是多位置复用的灯笼组、`shop_akari` / `shop_sen` 在西侧（门面朝东）、`shop_ushio` 在东侧（门面朝西）。
- 建议：补一句“局部 +Z = 资产正面法线；西侧门面 +Z 朝东、东侧门面 +Z 朝西，运行时按 manifest 的 `rotationY` 放置”。本窗口按此理解实现，并在 manifest 增加 `rotationY` 扩展字段（0 / ±π/2）。

## SI-03 `hero_lamps` 的 anchor 与 bbox 和“多位置复用”不匹配

- manifest 里 `lamps` 的 anchor 是 `(0,0,-128)`、bbox `8.0×4.5×2.0`（像一组横跨桥面的灯）；05 §3 又写“一组石灯笼（桥头与神社共用）”，§4 要求按位置表克隆。
- 建议：anchor 改为 `(0,0,0)`（局部原点 = 单盏灯笼底面中心），bbox 写单盏或单组的实际尺寸；位置表放 manifest 扩展字段 `instances`。本窗口在 T-S1.3 按“单组、原点在组底面中心、anchor (0,0,0)”实现并更新 manifest，不改其他资产。

## SI-04 G-AES / 风格一致 / G-BLIND 的评审通道不在本窗口

- 04 号与 05 号都写评审由 Antigravity（Gemini）做，出包方式是 `docs/review/gaes_pack/<资产名>/READY`。P6 的通过线需要“3 位独立评审 / ≥ 2 个模型族”，目前只指派了 1 位评审员。
- 建议：Claude 补齐另外 2 位（Opus、GPT）的评审安排，或在 VERDICT 里记录评审员数量不足。本窗口只出包、如实标 `[~]`。
