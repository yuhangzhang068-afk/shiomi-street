# NEEDS_AUTHOR · 需要作者本人完成的事项

> 规则：未实际执行的事项一律标 `[~]`，不得写成已验证。自动化能覆盖的部分已附命令与证据。

## 1. V2 生活痕迹 10 秒试片确认 `[~]`

- 状态：`[~]` 待作者确认「冷清感被补上」的方向。
- 试片：`docs/evidence/v2/teaser-10s.webm`（9.13 s，街口傍晚小雨，Metal 真机录制）；抽帧：`docs/evidence/v2/teaser-frame.png`、`teaser-frame-2.png`。
- 内容：亮窗、门口蒸汽/炊烟（6 个发射器）、门口小物（木箱/伞桶/牛奶瓶/猫碗 8 处）、猫 4 只、灯笼、雨幕与湿路反射；无任何人形模型（`humanoids: 0`）。
- 请作者看完后回复「通过 / 调整方向」；如需调亮窗密度、蒸汽强度或猫的位置，改 `src/world/traces.ts`。

## 2. Hero 资产交付与替换 `[~]`

- 状态：`[~]` 等待作者/Claude 用 Blender 建模并交付 glTF；当前全部为同尺寸占位（`status: "placeholder"`），运行时自动回退占位并记入 `chunks.fallback`。
- 规格与锚点：`docs/design/WORLD_PATH.md`、`public/models/hero/manifest.json`（7 个资产：`hero_bridge.glb`、`hero_torii_steps.glb`、`hero_castle.glb`、`hero_lamps.glb`、`hero_shop_akari.glb`、`hero_shop_sen.glb`、`hero_shop_ushio.glb`）。
- 交付流程：
  1. 把 `hero_<name>.glb` 放进 `public/models/hero/`，原点在底面中心，≤30k 三角面，贴图 ≤2048（KTX2/Draco）。
  2. 在 `manifest.json` 填 `triangles`、`source`、`license`，把 `status` 改为 `"delivered"`。
  3. 运行 `npm run check:hero` 与 `npm run assets:optimize`（gltf-transform weld/dedup/prune；当前无 hero glb 时自动跳过，日志见 `docs/evidence/v2/gltf-transform.json`）。
  4. 构建后 `chunkWorld` 会自动用 GLTFLoader 加载 hero 并替换占位；`?qa` 的 `chunks.heroLoaded` 应列出对应 chunk。

## 3. 三张 V2 远景 G2 独立盲评 `[~]`

- 状态：`[~]` 未执行；截图已备好（只给截图与评分表，不附说明）：
  - 街景：`docs/screenshots/V2_VISTA_street.png`
  - 石桥：`docs/screenshots/V2_VISTA_bridge.png`
  - 古堡：`docs/screenshots/V2_VISTA_castle.png`
- 验收线：七项均 ≥4（构图、光影、材质、空间纵深、暮色氛围、生活痕迹、完成度）；评审表沿用 `docs/design/REVIEW.md` 的 G2 表。

## 4. 3 分钟陌生人闭环真人走查 `[~]`

- 状态：`[~]` 未执行（自动化走查已通过：4/4，用时与证据见 `docs/STRANGER_LOOP.md` 与 `docs/evidence/v2/stranger-loop.json`）。
- 怎么做：
  1. 打开在线试玩（见第 5 节）或本地 `npm start` 后的 `http://127.0.0.1:4318/`，用隐身窗口/清空站点数据。
  2. 按 `docs/STRANGER_LOOP.md` 的「走查脚本」计时执行 6 步（V2：进店 → 小事 → 读店主留言 → 关掉重开仍记得你）。
  3. 在下方记录表填写每项通过情况与用时；每项 1 分，4/4 且 ≤180 秒通过。
- 记录表：

| 日期 | 设备/浏览器 | 进店 | 做小事 | 读店主留言 | 记得你 | 用时 | 备注 |
| ---- | ----------- | ---- | ------ | ---------- | ------ | ---- | ---- |
| [~]  | [~]         | [~]  | [~]    | [~]        | [~]    | [~]  | [~]  |

## 5. 推送与 GitHub Pages 部署 `[~]`

本轮硬规则：不推送、不部署、不注册账号。以下步骤需作者本人在有远端权限的环境执行。

- 当前状态：本地 `main` 已提交；远端 `origin` 与 GitHub Pages 部署状态在本机未验证（`[~]`）。
- 部署方式：仓库已带 `.github/workflows/pages.yml`，推送到 `main` 后自动构建 `dist/` 并发布到 GitHub Pages；产物 `base: './'`，也可直接放到任意静态服务器/子路径。
- 本地静态托管自检（可选，推送前确认 `dist/` 不依赖 Vite preview；本机已验证见 `docs/evidence/m1/static-host.txt`）：
  ```sh
  npm ci && npm run build
  rm -rf /tmp/shiomi-static && mkdir -p /tmp/shiomi-static/shiomi-street && cp -r dist /tmp/shiomi-static/shiomi-street/
  (cd /tmp/shiomi-static && python3 -m http.server 4360 --bind 127.0.0.1 &) ; sleep 1
  curl -sS -o /dev/null -w "%{http_code}\n" http://127.0.0.1:4360/shiomi-street/   # 期望 200
  ```
- 推送步骤（在仓库根目录）：
  ```sh
  git status --short          # 应为空
  git log --oneline -5
  npm run verify              # 本地全量验证（gate + 144 单测 + build + bundle + 18 E2E）
  git remote -v               # 确认 origin 指向目标仓库
  git push origin main
  ```
- 确认 Pages 设置：GitHub 仓库 → Settings → Pages → Source 选 **GitHub Actions**（工作流已存在，无需手动建分支）。
- 查看部署：仓库 → Actions → `Deploy to GitHub Pages` 应显示绿色；完成后地址为
  `https://yuhangzhang068-afk.github.io/shiomi-street/`（若仓库名/账号不同，以 Pages 页面显示的 URL 为准）。
- 线上核对命令（推送后执行）：
  ```sh
  # 1) 首页与标题可达（期望 HTTP 200 且 HTML 含“汐见街”）
  curl -sS -o /tmp/shiomi-index.html -w "%{http_code}\n" https://yuhangzhang068-afk.github.io/shiomi-street/
  grep -o "汐见街[^<]*" /tmp/shiomi-index.html | head -1

  # 2) 首屏 JS/CSS 与字体、音频资源可访问（期望全部 200）
  grep -oE '\./assets/[^"]+' /tmp/shiomi-index.html | sort -u | while read -r p; do
    curl -sS -o /dev/null -w "%{http_code} $p\n" "https://yuhangzhang068-afk.github.io/shiomi-street/${p#./}"
  done

  # 3) 关键静态素材（Poly Haven HDRI/贴图、hero manifest、非人物道具、5 个音频）可达
  for f in polyhaven/kloppenheim_02_puresky_1k.hdr polyhaven/stone_wall_04_diff_1k.jpg models/props/lantern.glb models/hero/manifest.json audio/street-loop.wav audio/rain-loop.wav audio/interior-music.wav audio/step-stone.wav audio/step-wood.wav; do
    curl -sS -o /dev/null -w "%{http_code} $f\n" "https://yuhangzhang068-afk.github.io/shiomi-street/assets/$f"
  done
  ```
  浏览器手工核对：打开在线地址 → 标题界面 → 开始漫步 → 进店按 E 读店主留言 → 刷新后日记仍在；一路向北走到石桥/神社/古堡；手机 390×844 下顶栏「汐见街」与右下「南街入口 / 001 m」单行不裁切。
- 结果记录：`[~]` 待作者填写推送时间、Actions 运行链接与线上核对输出。

## 6. 其他仍待真机人工验收 `[~]`

- 实体手机触屏（双摇杆/「跑」键/小地图与顶栏）与手机端帧率 `[~]`
- 实体手柄（左摇杆/RT/A/Start）`[~]`
- 读屏软件与整页无障碍审计 `[~]`
- 听感（5 个 CC0 音频的混合与音量）`[~]`
- 中配/集成显卡设备 ≥45 fps 档位 `[~]`（本机 Apple M5 Metal 实测 54.7–60.2 fps，不能代替集成显卡）
