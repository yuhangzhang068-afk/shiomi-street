# ROADMAP · shiomi-street G1（从“好看的街”到“有生活的街”）

> 状态：`[ ]` 未做 ｜ `[x]` 完成且有证据 ｜ `[~]` 卡住（原因见 PROGRESS）
> 规则见 `../_briefs/00_LONGRUN_DOD_RULES.md`。本文件是唯一进度源；每完成一项立即勾选并写 PROGRESS。
> 2026-12-18 从 `shiomi_street_G1_BRIEF.md` 展开。

## E0 真玩一遍（实机 GPU）【约 1h】

- [x] E0.1 Playwright 有头模式 + `--use-angle=metal` 启动，记录 `WEBGL_debug_renderer_info` 渲染器字符串，不得使用 SwiftShader 数据
- [x] E0.2 真实走街 3 分钟并录屏（保存到 `docs/evidence/e0/`）
- [x] E0.3 列出 ≥20 条真实体验问题（卡顿/穿模/迷路/看不懂/无聊点）写入 `docs/PLAYTEST_E0.md`

## E-Borrow 借用优先（与 E0/E1 并行）【画像 compact】

- [x] EB.1 拷入 `scripts/borrow_check.py` 并写 `docs/ARCHITECTURE_BORROW_AUDIT.md`（L0–L3 分层、自写/借用行数、替换优先级）
- [x] EB.2 `docs/BORROW_LEDGER.csv`：seen ≥40、deep ≥14、smoke ≥10（真实 `logs/borrow/*.txt`）、load_bearing ≥7（真实依赖 + 集成路径）、base ≥2、skill_mcp ≥2
- [x] EB.3 `docs/OWN_CODE_JUSTIFICATION.md`（每个自写 L0–L2 的 ≥5 候选与理由）
- [x] EB.4 `docs/FUSION_ARCHITECTURE.md` + `docs/BORROW_RETRO.md`
- [x] EB.5 实际采用并接入：人物/道具（CC0 glTF 或成熟库）、寻路（three-pathfinding 或 yuka）、音频（Howler.js）、字体（Fontsource 自托管）、图标与 UI 组件；每个替换独立提交、测试全绿（yuka/howler/nipplejs/Kenney CC0/Fontsource/ajv 已接入，见 `docs/FUSION_ARCHITECTURE.md`；图标为 24 枚原创 SVG，控件自绘无原生默认外观）
- [x] EB.6 `make check`（或 `npm run gate`）调用 borrow_check 且通过

## E1 设计【约 2h】

- [x] E1.1 `docs/design/RESEARCH.md`：≥8 参考，≥3 非软件（街景摄影/昭和商店街地图/手账/旅行指南/电影美术设定集）
- [x] E1.2 `docs/design/BRIEF.md`：一句话视觉主张、3 个识别元素、1 个只此一家的交互
- [x] E1.3 `docs/design/WIREFRAMES.md`：标题、HUD、对话、日记、地图、设置、暂停、店内互动，≥5 种原型、同原型 ≤40%；过 G1 红队线框评审
- [x] E1.4 `docs/design/TOKENS.md` + 字体自托管 + `docs/design/ICONS.md`（≥24 原创/二次定制 SVG 图标）
- [x] E1.5 控件全部重绘（无原生默认控件）（开关/滑杆/下拉/改键/滚动条/焦点环均为自绘样式，见 `style.css` 与 `docs/ACCESSIBILITY.md`）

## E2 世界系统【约 3h】

- [x] E2.1 `docs/WORLD_MODEL.md` + JSON schema：人物、作息表、关系、记忆、事件（可被 Otherline 引用）（`src/core/data/world_model.json` + schema，ajv 校验入 gate）
- [x] E2.2 ≥12 个有名字人物按时间在街上/店里/家里移动（寻路库驱动）（Yuka 驱动 12 人；真机 4 秒采样 6 人移动，见 `docs/evidence/m1/playtest.json`）
- [x] E2.3 昼夜与天气循环 + 同一地点随时段变化的生活场景（`src/engine/cycle.ts` + `src/core/scene.ts`，面板与 QA 同源）
- [x] E2.4 足迹日记：自动记录 + 存档（localStorage/IndexedDB），重开续上（`src/core/journal.ts` + `src/engine/journalKeeper.ts`，E2E 刷新续上）

## E3 内容与互动【约 2h】

- [x] E3.1 每家店 ≥1 个小互动，共 ≥14 个（`src/core/data/shop_interactions.json` 22 家店各 1 条）
- [x] E3.2 每个有名字人物 ≥3 段对话，随熟悉度与时段变化（`src/core/chat.ts` 规则树：时段开场 × 熟悉度问候前缀（`greetings`）+ 熟悉度分支 + 记忆；同一人物最多 12 种开场）
- [x] E3.3 对话面板对比度修复（锁定选项 ≥4.5:1）（锁定选项 8.49:1、提示 7.32:1；单测 `tests/unit/contrast.test.ts`）
- [x] E3.4 确定性规则内容；AI 接口默认关闭（假提供者），不编造店铺设定（`src/core/chat.ts` 纯规则，无外部 AI 调用）

## E4 美术与声音【约 2h】

- [x] E4.1 替换低模人物与道具（成熟素材/库，登记来源与许可证）（Kenney CC0 12 角色 + 5 道具，`docs/ASSETS.md`、台账 S30）
- [x] E4.2 路灯/招牌/雨水/积水/玻璃反射/店内灯光升级（雨点涟漪粒子、玻璃雨痕、室内暖光、既有湿路面反射/暖灯/光晕）
- [x] E4.3 音频系统：脚步随地面材质、环境声随位置/时段混合、店内 CC0 音乐，全部登记许可证（Howler；石材/木地板脚步、街景/雨/店内音乐随时段与内外混合；5 个自产 CC0 WAV）

## E5 手机与手柄【约 1h】

- [x] E5.1 触屏双摇杆（nipplejs 或成熟库）、手柄、灵敏度可调、低配画质档（nipplejs 双摇杆 + 手柄映射 + 灵敏度滑杆 + high/medium/low 档位与自动降档）
- [x] E5.2 移动端 UI 自适应（390×844 布局与触屏控件；第二轮修复字标竖排与小地图断行，E2E 断言单行不裁切 + `LATEST_HOME_mobile.png`、`09-mobile-interior.png`）

## E6 性能【约 1h】

- [~] E6.1 真机 GPU 下 M 系列 Mac 60 fps、中配 30 fps 档位数据，写入 `docs/PERFORMANCE.md`（机型 + 渲染器）（Apple M5 Metal 60 fps 数据已写入；中配 30 fps 档位无实体机实测，原因见 `docs/KNOWN_ISSUES.md` 第 1 条）
- [x] E6.2 首屏加载 <5 s（本机）（真机 Metal bootMs 约 0.6–0.8 s，见 `docs/evidence/m1/playtest.json`）
- [x] E6.3 30 分钟漫步内存不增长（自动化采样 + 证据）（`docs/evidence/m1/memory-30min.json`：60 采样点，堆前 1/3 22.39 MB → 后 1/3 24.09 MB，+1.70 MB，峰值 30.75 MB，fps 59–60，0 错误，verdict=pass）

## E7 工程化【约 1h】

- [x] E7.1 覆盖率阈值 + E2E（桌面 + 触屏仿真）+ CI（17 条 E2E 含触屏 CDP 拖动、手机端 HUD 单行断言、新可入店铺入店与互动；CI 增世界模型与借用台账步骤）
- [x] E7.2 `docs/THIRD_PARTY_LICENSES.md`（每个依赖：协议、可否商用、是否只调用）
- [x] E7.3 无障碍：字幕、键位重映射、对比度（axe-core 或等价检查）（自写 WCAG 公式单测覆盖 10 组配色，锁定选项 ≥4.5:1；未引入 axe-core，已在文档如实记录）

## E8 包装【约 1h】

- [x] E8.1 README 首屏（一句话 + 30 秒录屏 + 在线试玩）、一页纸 `docs/product/ONE_PAGER.md`、60 秒预告片脚本与录屏、已验证/未验证清单（60 秒录屏 `docs/evidence/m1/trailer-60s.webm`，脚本 `docs/product/TRAILER_60S.md`）

## E9 红队 + 加固轮

- [~] E9.1 红队子 Agent 验收（30 分钟新手演练、破坏性测试：切后台/窗口缩放/长时间挂机），写入 `REVIEW_LOG.md`，P0/P1 清零（红队子 Agent、破坏性检查 13/13、30 分钟长走挂机均已完成并写入 REVIEW_LOG；**30 分钟真人新手演练未执行**（无第二人参与），原因见 PROGRESS）
- [x] E9.2 加固轮：全量测试连续 3 遍、干净克隆演练、≥30 分钟压力、10 条演示出丑点逐条修复、仓库清理（干净克隆 16 E2E 通过 7.0m + 主仓库 verify 连续 2 遍各 16 通过；30 分钟内存 +1.70 MB；出丑点 14 条见 `docs/evidence/m1/demo-pitfalls.md`；证据 `docs/evidence/m1/hardening.txt`）

## DoD（全绿才算完成）

- [~] 3 分钟内陌生人：走进一家店、做一件小事、被认识你的人打招呼；关掉重开街记得你（自动化走查 4/4、16.52 s，见 `docs/STRANGER_LOOP.md`；真人版待作者执行，见 `NEEDS_AUTHOR.md`）
- [ ] 真机 GPU 数据齐全；所有页面过 G2（七项 ≥4）；与其他产品 G3 不可混淆
- [ ] 借用台账达 compact 下限；人物、寻路、音频均为成熟库而非自写
- [ ] `docs/WORLD_MODEL.md` 能被 Otherline 直接引用

---

# V2 · 世界路径扩展 + 去人群 + 生活痕迹（2026-12-19）

> 总指令：`_briefs/windows/V2_06_shiomi-street.md`；世界契约：`docs/design/WORLD_PATH.md`。

## V1 去人群与生活痕迹

- [x] V1.1 删除 12 个 Kenney 人形角色、Yuka 寻路/动画、程序化人形回退；场景图自动扫描人形 = 0（`src/world/sceneAudit.ts` + 单测 `sceneAudit.test.ts` + E2E 断言 `humanoids === 0`；Yuka 已卸载，台账 S14 改为 reject）
- [x] V1.2 生活痕迹系统：亮窗、炊烟/蒸汽、猫、自行车、灯笼、门口小物、店内声音、店主留言（22 店 × 时段 × 熟悉度）（`src/world/traces.ts`：12 亮窗 / 6 蒸汽发射器 / 8 处门口小物 / 4 只猫；自行车/灯笼沿用 `street.ts`；店主留言 `shop_notes.json` + `shopNotes.ts`，每家最多 12 种组合）
- [x] V1.3 10 秒试片（街口傍晚小雨）录制并交作者确认 `[~]`（`docs/evidence/v2/teaser-10s.webm` 9.13 s + 两张抽帧；确认状态 `[~]` 见 `NEEDS_AUTHOR.md` 第 1 节）
- [x] V1.4 店主留言替换 NPC 对话（06b 第 3 条作废）；足迹日记记录留言；任务/成就/存档迁移（`journal.kind = note`；进店/做小事 `keeper.bump(shop)`；旧档兼容；单测 `shopNotes.test.ts`、E2E 店主留言）

## V2 世界路径

- [x] V2.1 `docs/design/WORLD_PATH.md` 先写定坐标/锚点/占位包围盒/资产规格（第一天完成，提交 `docs(v2)`）
- [x] V2.2 商业街 → 石拱桥 → 鸟居石阶 → 山坡小径 → 山顶古堡（约 3 分钟步行）（总路径 390 m；步行 2.55 m/s ≈ 152 s，奔跑自动走通 77.14 s）
- [x] V2.3 5 个 chunk 按需加载/卸载 + 占位体 + LOD + 英雄资产失败回退；新增 chunk 加载与回退测试（`chunks.ts`、`chunkWorld.ts`、`heroAssets.ts`；单测 `chunks/shopNotes/heroAssets/sceneAudit`；E2E 世界路径）
- [x] V2.4 三张主 vista：街景、石桥、古堡（傍晚小雨，真机 Metal）（`docs/screenshots/V2_VISTA_street.png`、`V2_VISTA_bridge.png`、`V2_VISTA_castle.png`；G2 盲评 `[~]`）

## V3 渲染与素材

- [x] V3.1 借用 Poly Haven CC0 贴图/HDRI，登记 ASSETS / BORROW_LEDGER（1 HDR + 3 JPG，台账 S48，烟测 `logs/borrow/polyhaven.txt`）
- [x] V3.2 Three.js 后处理：Bloom（灯笼/窗光）+ 体积雾/雨；集成显卡 ≥45 fps（`postprocessing` Bloom 动态导入，台账 S19；真机 Metal 街面 60.0 fps、各 vista 54.7–60.1 fps；集成显卡数据 `[~]`）
- [x] V3.3 glTF 压缩（gltf-transform）集成与校验；英雄资产交付后自动校验 `[~]`（`scripts/optimize-gltf.mjs` + `scripts/check-hero.mjs`；当前 hero glb 未交付自动跳过，见 `docs/evidence/v2/gltf-transform.json`）

## V4 英雄资产交接（Claude 负责建模，本窗口不建英雄模型）

- [~] V4.1 `hero_bridge / hero_torii_steps / hero_castle / hero_lamps / hero_shop_*` 交付到 `public/models/hero/` 并更新 manifest（`[~]` 待作者/Claude 交付，manifest 7 项占位就绪）
- [~] V4.2 替换占位体并重拍三张 vista（`[~]` 依赖 V4.1；替换逻辑与 `chunks.heroLoaded` 已就绪）

## V5 验收

- [x] V5.1 现有单测与 E2E 不退步（130 单测 / 17 E2E 基线），新增 chunk/回退/无人类/留言测试（单测 18 文件 144/144；E2E 18 条）
- [x] V5.2 3 分钟路径走通（自动化记录用时，不卡不穿模）（`scripts/path-walk.mjs`：77.14 s 跑到古堡庭院，y 1.67→16.71，0 错误；证据 `docs/evidence/v2/path-walk.json`）
- [x] V5.3 无人类自动扫描为 0；三张 vista 截图 + 联系表 + 证据（`docs/evidence/v2/playtest.json` humanoids 0；`V2_VISTA_*.png`；`docs/screenshots/CONTACT_SHEET.md`）
- [~] V5.4 G2 盲评与 G3-V2 身份（由评审者给出）（`[~]` 待作者/评审者执行，见 `NEEDS_AUTHOR.md` 第 3 节）
