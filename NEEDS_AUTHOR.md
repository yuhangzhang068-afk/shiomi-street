# NEEDS_AUTHOR · 需要作者本人完成的事项

> 规则：未实际执行的事项一律标 `[~]`，不得写成已验证。

## 1. 英雄资产观感（F1，非阻塞）

- 当前：`hero_bridge`、`hero_torii_steps`、`hero_castle`、`hero_lamps` 已交付；三间店（F1.4–F1.6）按检查点暂停，待 F2 通过后再做。
- 每件交付后会给出 `docs/screenshots/hero_<name>_*.png`（三机位）与 6 角度渲染；请作者看一眼回复“可以 / 要改哪里”。状态：`[~]`。

## 2. 区域过渡录屏复核（F2，检查点）

- 三条 20 秒漫步录屏（街→桥、桥→鸟居、石阶→古堡；原定四段按 12-21 指令并为三条）与三张 vista 存 `docs/evidence/f2/`，自查报告见 `docs/evidence/f2/REPORT.md`（§5 列了哪里不够好）。
- 请作者看三条录屏与三张 vista，回复“可以 / 哪里不自然要改”；**作者通过前不做商店（F1.4–F1.6）与其余资产**。状态：`[~]`。

## 3. F3 检查点、包体积裁定与真人冷测（R12）

- 请检视 `docs/evidence/f3/` 的昼/夜 60 s 录屏、修复前后对照（`before_after_pop.webm` / `before_after_exit.png` / `before_after_bridge.png`）、观景台日出/日落/俯视成品图与 `REPORT.md` §6。状态：`[~]`。
- `.size-limit.json` 裁定：已撤回。包体已瘦身到原上限内（D-027），无需作者决定。状态：`[x]`。
- 真人静默冷测（`standards/36` R12）：请安排 ≥3 位真人不插话试玩并记录卡点（本机环境无法替代）。状态：`[~]`。

## 4. 真机实测（F4）

- 作者笔记本集显 ≥ 30 fps（记录机型/浏览器/帧率）。状态：`[~]`。
- 作者实体手机竖屏触控漫步与帧率（iOS Safari / Android Chrome / 微信内置浏览器任一）。状态：`[~]`。
- 打开到走上石桥 ≤ 30 秒、兼容矩阵自动部分由本窗口跑 Playwright 记录；真机部分待作者。状态：`[~]`。

## 5. 推送与 GitHub Pages 部署 `[~]`

本轮硬规则：不推送、不部署、不注册账号。以下步骤需作者本人在有远端权限的环境执行。

- 当前状态：本地 `main` 已提交；远端 `origin` 与 GitHub Pages 部署状态在本机未验证（`[~]`）。
- 推送步骤（在仓库根目录）：

  ```sh
  git status --short          # 应为空
  git log --oneline -5
  export PATH=/usr/local/bin:$PATH
  npm run gate && npm run test:unit && npm run build && npm run check:bundle && npm run check:hero
  git push origin main
  ```

- 确认 Pages 设置：GitHub 仓库 → Settings → Pages → Source 选 **GitHub Actions**（工作流已存在）。
- 结果记录：`[~]` 待作者填写推送时间、Actions 运行链接与线上核对输出。

## 2026-12-25 交付后仍需作者

- 是否推送并发布到 GitHub Pages（步骤见上文）。
- 是否允许联网升级开发依赖（`npm audit` 含高危与严重级；运行时依赖为 0）。
- 观感终审、声音听感、实体手机与集显帧率、真人试用。
