# NEEDS_AUTHOR · 需要作者本人完成的事项

> 规则：未实际执行的事项一律标 `[~]`，不得写成已验证。自动化能覆盖的部分已附命令与证据。

## 1. 3 分钟陌生人闭环真人走查 `[~]`

- 状态：`[~]` 未执行（自动化走查已通过：4/4，用时 16.52 s，见 `docs/STRANGER_LOOP.md` 与 `docs/evidence/m1/stranger-loop.json`）。
- 怎么做：
  1. 打开在线试玩（见第 2 节）或本地 `npm start` 后的 `http://127.0.0.1:4318/`，用隐身窗口/清空站点数据。
  2. 按 `docs/STRANGER_LOOP.md` 的「走查脚本」计时执行 6 步。
  3. 在下方记录表填写每项通过情况与用时；每项 1 分，4/4 且 ≤180 秒通过。
- 记录表：

| 日期 | 设备/浏览器 | 进店 | 做小事 | 打招呼 | 记得你 | 用时 | 备注 |
| ---- | ----------- | ---- | ------ | ------ | ------ | ---- | ---- |
| [~]  | [~]         | [~]  | [~]    | [~]    | [~]    | [~]  | [~]  |

## 2. 推送与 GitHub Pages 部署 `[~]`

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
  npm run verify              # 本地全量验证（gate + 130 单测 + build + bundle + 17 E2E）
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

  # 3) 关键静态素材（人物/道具 glb、5 个音频）可达
  for f in models/characters/character-male-a.glb models/props/lantern.glb audio/street-loop.wav audio/rain-loop.wav audio/interior-music.wav audio/step-stone.wav audio/step-wood.wav; do
    curl -sS -o /dev/null -w "%{http_code} $f\n" "https://yuhangzhang068-afk.github.io/shiomi-street/assets/$f"
  done
  ```
  浏览器手工核对：打开在线地址 → 标题界面 → 开始漫步 → 进店按 E → 刷新后日记仍在；手机 390×844 下顶栏「汐见街」与右下「南街入口 / 001 m」单行不裁切。
- 结果记录：`[~]` 待作者填写推送时间、Actions 运行链接与线上核对输出。

## 3. 其他仍待真机人工验收 `[~]`

- 实体手机触屏（双摇杆/「跑」键/小地图与顶栏）`[~]`
- 实体手柄（左摇杆/RT/A/Start）`[~]`
- 读屏软件与整页无障碍审计 `[~]`
- 听感（5 个 CC0 音频的混合与音量）`[~]`
- 中配设备 30 fps 档位 `[~]`
