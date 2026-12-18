# 一页纸 · 汐见漫步（Shiomi Street）

## 一句话

**用第一人称从雨后的现代商业街走到山顶古堡：22 家店各有小事可做，屏幕里没有人形，人的存在藏在亮窗、炊烟、猫与店主留言里。**

## 是什么

- 3D 第一人称步行探索小品：约 199 米长的步行街（两侧各 11 家店），向北经河上石拱桥、神社石阶与鸟居、山坡小径到山顶古堡，全程约 390 米、步行约 3 分钟。
- 不用打怪、不用闯关：走、看、进店、做一件小事、读一条店主留言，然后接着走。
- 浏览器直接打开即玩（WebGL 2），支持桌面键鼠 / 触屏双摇杆 / 标准手柄，中英双语。
- V2 起**屏幕里没有任何人形模型**（自动扫描 `humanoids = 0`）；人的存在靠生活痕迹：亮窗、蒸汽与炊烟、猫、自行车、灯笼、门口小物与店内声音。

## 三个识别元素

1. **雨后的暖灯街面**：湿漉漉的路面反射着暖色窗灯与灯笼，雨点落在石板上泛起涟漪；Bloom 让暮色里的灯窗与古堡暖光更柔和。
2. **会记得你的街**：进店做一件小事后，店主留言会从「陌生」变成「点头 / 熟悉」档，随时段变化；关掉重开，足迹日记与熟悉度仍在。
3. **一段通向古堡的路**：石桥（灯柱与河面）→ 朱红鸟居与石阶 → 山坡小径 → 暮色亮灯的山顶古堡；三张主 vista（街景、石桥、古堡）。

## 玩家在 5 分钟里会做什么

1. 从南街入口出发，听到雨声与脚步，看到亮窗、蒸汽、门口小物与猫。
2. 走进灯里咖啡，闻一闻今日咖啡豆（店内小互动），店主留言随熟悉度变化并写入日记。
3. 沿街逛 22 家店：看橱窗、看营业状态，进 11 家可入店铺，完成店里的小互动。
4. 向北走过北街广场与石桥，登神社石阶穿过鸟居，沿山坡小径走到山顶古堡庭院。
5. 按 B 翻开足迹日记，看看读过哪些店主留言；按 M 看街区导览与此刻所在位置。

## 技术与素材（可复跑验证）

- TypeScript 严格模式、Vite 7、Three.js 0.181。
- 借用并接入成熟库：Howler.js（音频）、nipplejs（触屏摇杆）、postprocessing（Bloom）、Fontsource（字体自托管）、ajv（世界模型 schema 校验）、gltf-transform（hero glb 压缩管线）。
- 素材：Poly Haven CC0 HDRI + 3 张 1K 贴图；Kenney CC0 非人物道具（灯笼/长椅/盆栽/花/书堆）；5 个程序化合成的 CC0 音效；街道、室内、生活痕迹与世界路径占位由代码程序化生成；hero 资产（石桥/鸟居石阶/古堡/灯组/主店铺立面）由作者/Claude 在 Blender 制作交付（当前 `[~]`）。
- 所有来源与许可证登记在 `docs/ASSETS.md`、`docs/THIRD_PARTY_LICENSES.md`、`docs/BORROW_LEDGER.csv`；世界路径契约见 `docs/design/WORLD_PATH.md`。

## 已验证（有证据）

- `npm run verify`：gate（隐私/ESLint/格式/行数/依赖方向/世界模型/借用台账/类型检查）+ 144 单测 + 构建 + 体积预算 + 18 条 E2E。
- 真机 GPU（Apple M5，Metal）：首屏 0.78 s，街面 60.0 fps，绘制调用约 251 / 帧，`humanoids: 0`；石桥/神社/山坡/古堡 54.7–60.1 fps；证据 `docs/evidence/v2/playtest.json`。
- 路径自动走通：`scripts/path-walk.mjs` 77.14 s 跑到古堡庭院，无卡住、0 错误；`docs/evidence/v2/path-walk.json`。
- 3 分钟陌生人闭环自动走查：进店 → 小事 → 店主留言 → 关掉重开记得你，4/4；`docs/evidence/v2/stranger-loop.json`。
- 10 秒生活痕迹试片：`docs/evidence/v2/teaser-10s.webm`（作者确认 `[~]`）。
- 截图：`docs/screenshots/V2_VISTA_street.png`、`V2_VISTA_bridge.png`、`V2_VISTA_castle.png`、`LATEST_HOME_desktop.png`、`LATEST_CORE_desktop.png`、`LATEST_HOME_mobile.png`。

## 未验证 / 已知限制

- 三张 vista 的 G2 盲评（七项 ≥4）与 G3-V2 身份由作者/评审者执行（`[~]`）。
- hero 资产尚未交付，当前桥/神社/古堡为同尺寸程序化占位（`[~]`）。
- 未在实体手机、实体手柄、读屏软件、集成显卡上做人工验收。
- 11 家店可入室内，其余 11 家为沿街橱窗观看。
- 店主留言为规则驱动的确定性文本（不接 AI），不会自由生成新内容。
- 在线试玩部署依赖 GitHub Pages（CI 推送 main 后生效），本地可用 `npm start` 运行。

## 60 秒预告片

见 `docs/product/TRAILER_60S.md`（分镜脚本与录屏路径）；V2 10 秒试片见 `docs/evidence/v2/teaser-10s.webm`。
