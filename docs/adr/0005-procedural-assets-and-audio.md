# ADR-0005：程序化图形与音频，不使用外部素材或 AI 写实图像

- 状态：接受（2026-12-16）
- 背景：作品集需避免版权与隐私问题，原项目本身就是程序化生成；任务禁止 AI 生成写实图像。
- 决策：所有立面、招牌、纹理、室内陈设、NPC 人形、收集物由 Three.js 几何/CanvasTexture 生成；雨幕 900 条 LineSegments；音效用 Web Audio 合成（`streetAudio.ts`），不引 howler.js/Tone.js（候选见 BORROW_LOG B4/B5）。仓库内图片仅为 `docs/screenshots/` 下由 Playwright 实机截取的截图与录屏。
- 理由：运行时零外部请求，隐私扫描 0 命中；体积可控（JS gzip 174.58 kB）。
- 代价：视觉与音色偏简约；截图录屏由自动脚本生成（软件渲染），不代表真机画质/帧率。
