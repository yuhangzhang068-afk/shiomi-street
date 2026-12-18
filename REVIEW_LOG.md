# REVIEW_LOG · shiomi-street

> 红队发现按 P0/P1/P2 记录；P0/P1 未修复不得关闭 Epic。

| 日期       | 阶段 | 级别 | 发现                                                                                | 状态                                                                                       |
| ---------- | ---- | ---- | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| 2026-12-18 | E9.1 | P2   | E6.1 勾选但中配 30 fps 档位无实体机实测，存在过度声称风险                           | 已改 `[~]` 并在 `docs/KNOWN_ISSUES.md` 第 1 条、`docs/PERFORMANCE.md` 写明                 |
| 2026-12-18 | E9.1 | P2   | 手柄/实体手机/读屏未人工验收；E7.3 未引入 axe-core（用等价 WCAG 公式单测替代）      | 已在 `docs/ACCESSIBILITY.md`、`docs/KNOWN_ISSUES.md` 如实记录，E7.3 按“或等价检查”口径勾选 |
| 2026-12-18 | E9.1 | P2   | `docs/WORLD_MODEL.md` 日记上限写 50 条，实现为 80 条                                | 已改为 80 条                                                                               |
| 2026-12-18 | E9.1 | P2   | 街坊踱步后会与 E2E 固定传送点错位（对话测试曾命中结衣、收集测试可能被街坊抢占提示） | 测试改为按 NPC 实时坐标/重试传送，非产品逻辑放水；两用例已复跑通过                         |
| 2026-12-18 | E9.1 | P2   | `npm run check:borrow` 对 jsdom 报许可证 NOASSERTION 警告                           | 人工确认 jsdom 为 MIT，已登记 `docs/THIRD_PARTY_LICENSES.md`；不影响通过                   |
| 2026-12-18 | 初始 | —    | 待 E9 红队验收填写                                                                  | —                                                                                          |

## 2026-12-18 · G1 切片（shiomi E1.1–E1.4 第一版，未过闸门）

- 新增：`docs/design/{RESEARCH,BRIEF,WIREFRAMES,TOKENS,ICONS,REVIEW}.md`；`src/assets/fonts/`（Noto Sans SC 400/700 子集 + ZCOOL XiaoWei 子集，均 OFL 1.1，自托管）；`src/ui/icons.ts` 扩为 24 枚统一 24×24 线性图标。
- 改动：`style.css` 顶部 `@font-face` 并把正文从 Inter 切到 Noto Sans SC，品牌/标题用 ZCOOL XiaoWei；`scripts/privacy-scan.mjs` 放行自托管字体。
- 验证：`npm run gate` 绿；单测 10 文件 89 条通过；`vite build` 成功（CSS 3.22 kB / JS 175.65 kB gzip）。
- 结论：G1 未通过（临时评分 G1 3 / G2 3 / G3 2 / G4 2 / G5 3 / G6 2 / G7 3）；E1.5、E2–E9 未做，下轮从对话面板对比度与纸页面板开始。

## 2026-12-18 · G1 收尾（E1.5–E9 主体完成）

### 红队子 Agent 审查结论（只读）

- **A 过度声称**：仅 E6.1（中配 30 fps 档位无实体机数据）、E5.1/E5.2 与 E7.3 的验收口径需说明；未发现"声称已接入但实际未接入"的借用项。
- **B 硬规则违规**：未发现。隐私扫描白名单与二进制素材放行仅限已登记素材（Kenney CC0 / 自产音频 / 自产截图）；源码无 emoji 图标、无原生默认控件外观、无 `backdrop-filter` 糊屏；未发现硬编码通过测试的假实现。
- **C 已核实为真**：yuka/howler/nipplejs/Fontsource/ajv/Kenney 均已真实安装、有冒烟日志与集成路径；`.size-limit.json` 与 `docs/PERFORMANCE.md` 读数一致；`docs/evidence/m1/playtest.json` 记录了 Apple M5 Metal 60 fps、bootMs 657 ms、12 街坊 6 人移动。
- **处理**：E6.1 改为 `[~]`；其余在 KNOWN_ISSUES/ACCESSIBILITY 如实记录；补 `tests/unit/contrast.test.ts` 与触屏 E2E。

### 破坏性检查与加固

- 见 `docs/evidence/m1/destructive.json`（窗口缩放、切后台再回前台、连续开关面板、快速改键、暂停恢复、刷新恢复）。
- 30 分钟长走内存采样见 `docs/evidence/m1/memory-30min.json`。
- 全量测试连续 3 遍与干净克隆构建见 `docs/evidence/m1/hardening.txt`。

## 2026-12-19 · 第二轮（回应初评 `shiomi_G2_initial_20261219.md`）

| 初评项           | 分值 | 处理                                                                                                    | 证据                                                                        |
| ---------------- | ---- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| 细节：手机端 HUD | 3    | 390×844 下字标改单行、小地图地点名与距离不断行、当前位置移到左上避开摇杆；E2E 断言单行且不裁切          | `style.css`、`LATEST_HOME_mobile.png`、`09-mobile-interior.png`             |
| 细节：街面斜带   | 3    | 对照实验定位为方向光楼影；抬高光源并降傍晚太阳权重，楼影落到人行道/路缘；设计说明入库                   | `docs/design/SHADOWS.md`、`LATEST_CORE_desktop.png`                         |
| 功能：可入店铺   | 3    | 4 家 → 11 家（新增汽水、器物、游戏厅、唱片 4 类共 7 家），每家沿用店内小互动；营业时间覆盖默认傍晚时段  | `src/world/catalog.ts`、`shopInterior.ts`、`05-map.png`、单测/E2E           |
| 功能：规则对话   | 3    | 开场 = 熟悉度前缀（陌生/点头/熟悉）× 时段台词，同一人物最多 12 种；另补「把明信片交给米娜」交付选项文案 | `world_model.json`、`chat.ts`、单测 `e3-content.test.ts`、`03-dialogue.png` |
| 功能：3 分钟闭环 | 3    | 自动化走查脚本 + 计分表，4/4、16.52 s；真人版 `[~]` 写入 `NEEDS_AUTHOR.md`                              | `docs/STRANGER_LOOP.md`、`docs/evidence/m1/stranger-loop.json`              |
| 补评截图         | —    | 重拍 01–08，新增 09 手机端室内，联系表入库                                                              | `docs/screenshots/CONTACT_SHEET.md`                                         |

## 2026-12-19 · V2（去人群、世界路径、生活痕迹）

- 作者新架构：删除全部人形模型；生活痕迹替代人群；商业街→石拱桥→神社石阶→山坡小径→山顶古堡 390 m；5 chunk 按需加载与回退；hero 资产由作者/Claude 在 Blender 交付（本窗口只写 `docs/design/WORLD_PATH.md` 与占位）。
- 自动验证：单测 18 文件 144/144；E2E 18/18（新增世界路径 chunk 加载/回退/无人类）；路径自动走通 77.14 s；陌生人闭环 4/4、4.24 s；真机 Metal 54.7–60.2 fps、`humanoids: 0`；借用台账 compact 达标（49/46/19/11/2/2）。
- 待作者/评审 `[~]`：10 秒试片确认；hero 资产交付；三张 vista 的 G2 盲评与 G3-V2 身份；3 分钟陌生人闭环真人版；推送部署与线上核对；实体手机/手柄/读屏/集成显卡。详见 `NEEDS_AUTHOR.md`。
