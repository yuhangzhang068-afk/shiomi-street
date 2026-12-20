# NEEDS_AUTHOR · 需要作者本人完成的事项

> 规则：未实际执行的事项一律标 `[~]`，不得写成已验证。

## 1. 英雄资产观感（F1，非阻塞）

- 当前：`hero_bridge` 已交付日漫风；其余 6 件（`torii_steps` / `castle` / `lamps` / 三间店）待本窗口按序交付。
- 每件交付后会给出 `docs/screenshots/hero_<name>_*.png`（三机位）与 6 角度渲染；请作者看一眼回复“可以 / 要改哪里”。状态：`[~]`。

## 2. 区域过渡录屏复核（F2）

- 四段 20 秒漫步录屏存 `docs/evidence/f2/`，本窗口逐段自查后交 Claude 复核；作者可抽看。状态：`[~]`。

## 3. 展示物签收（F3，非阻塞）

- 三张主 vista、60 秒自动镜头录屏、每件资产建模过程页；请作者点头。状态：`[~]`。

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
