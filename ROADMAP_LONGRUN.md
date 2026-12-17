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
- [ ] EB.5 实际采用并接入：人物/道具（CC0 glTF 或成熟库）、寻路（three-pathfinding 或 yuka）、音频（Howler.js）、字体（Fontsource 自托管）、图标与 UI 组件；每个替换独立提交、测试全绿
- [x] EB.6 `make check`（或 `npm run gate`）调用 borrow_check 且通过

## E1 设计【约 2h】

- [x] E1.1 `docs/design/RESEARCH.md`：≥8 参考，≥3 非软件（街景摄影/昭和商店街地图/手账/旅行指南/电影美术设定集）
- [x] E1.2 `docs/design/BRIEF.md`：一句话视觉主张、3 个识别元素、1 个只此一家的交互
- [x] E1.3 `docs/design/WIREFRAMES.md`：标题、HUD、对话、日记、地图、设置、暂停、店内互动，≥5 种原型、同原型 ≤40%；过 G1 红队线框评审
- [x] E1.4 `docs/design/TOKENS.md` + 字体自托管 + `docs/design/ICONS.md`（≥24 原创/二次定制 SVG 图标）
- [ ] E1.5 控件全部重绘（无原生默认控件）

## E2 世界系统【约 3h】

- [ ] E2.1 `docs/WORLD_MODEL.md` + JSON schema：人物、作息表、关系、记忆、事件（可被 Otherline 引用）
- [ ] E2.2 ≥12 个有名字人物按时间在街上/店里/家里移动（寻路库驱动）
- [ ] E2.3 昼夜与天气循环 + 同一地点随时段变化的生活场景
- [ ] E2.4 足迹日记：自动记录 + 存档（localStorage/IndexedDB），重开续上

## E3 内容与互动【约 2h】

- [ ] E3.1 每家店 ≥1 个小互动，共 ≥14 个
- [ ] E3.2 每个有名字人物 ≥3 段对话，随熟悉度与时段变化
- [ ] E3.3 对话面板对比度修复（锁定选项 ≥4.5:1）
- [ ] E3.4 确定性规则内容；AI 接口默认关闭（假提供者），不编造店铺设定

## E4 美术与声音【约 2h】

- [ ] E4.1 替换低模人物与道具（成熟素材/库，登记来源与许可证）
- [ ] E4.2 路灯/招牌/雨水/积水/玻璃反射/店内灯光升级
- [ ] E4.3 音频系统：脚步随地面材质、环境声随位置/时段混合、店内 CC0 音乐，全部登记许可证

## E5 手机与手柄【约 1h】

- [ ] E5.1 触屏双摇杆（nipplejs 或成熟库）、手柄、灵敏度可调、低配画质档
- [ ] E5.2 移动端 UI 自适应

## E6 性能【约 1h】

- [ ] E6.1 真机 GPU 下 M 系列 Mac 60 fps、中配 30 fps 档位数据，写入 `docs/PERFORMANCE.md`（机型 + 渲染器）
- [ ] E6.2 首屏加载 <5 s（本机）
- [ ] E6.3 30 分钟漫步内存不增长（自动化采样 + 证据）

## E7 工程化【约 1h】

- [ ] E7.1 覆盖率阈值 + E2E（桌面 + 触屏仿真）+ CI
- [ ] E7.2 `docs/THIRD_PARTY_LICENSES.md`（每个依赖：协议、可否商用、是否只调用）
- [ ] E7.3 无障碍：字幕、键位重映射、对比度（axe-core 或等价检查）

## E8 包装【约 1h】

- [ ] E8.1 README 首屏（一句话 + 30 秒录屏 + 在线试玩）、一页纸 `docs/product/ONE_PAGER.md`、60 秒预告片脚本与录屏、已验证/未验证清单

## E9 红队 + 加固轮

- [ ] E9.1 红队子 Agent 验收（30 分钟新手演练、破坏性测试：切后台/窗口缩放/长时间挂机），写入 `REVIEW_LOG.md`，P0/P1 清零
- [ ] E9.2 加固轮：全量测试连续 3 遍、干净克隆演练、≥30 分钟压力、10 条演示出丑点逐条修复、仓库清理

## DoD（全绿才算完成）

- [ ] 3 分钟内陌生人：走进一家店、做一件小事、被认识你的人打招呼；关掉重开街记得你
- [ ] 真机 GPU 数据齐全；所有页面过 G2（七项 ≥4）；与其他产品 G3 不可混淆
- [ ] 借用台账达 compact 下限；人物、寻路、音频均为成熟库而非自写
- [ ] `docs/WORLD_MODEL.md` 能被 Otherline 直接引用
