# 第三方清单 · 汐见漫步

本项目以 MIT 许可证发布（见仓库根目录 `LICENSE`）。下列第三方件按原许可证随附，未修改其源码；所有代码依赖均通过 `package-lock.json` 锁定版本，运行时不请求任何 CDN、账号或外部素材。

## 运行时依赖（进入构建产物）

| 名称     | 地址                               | 版本            | 许可证 | 登记日期   | 用途                 | 是否并入产物                    | 版权声明                                                                                                                                 |
| -------- | ---------------------------------- | --------------- | ------ | ---------- | -------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| three.js | https://github.com/mrdoob/three.js | 0.181.2（r181） | MIT    | 2026-12-16 | WebGL 2 三维渲染引擎 | 是（打包进 `dist/assets/*.js`） | Copyright © 2010-2025 three.js authors；许可证文本见 `node_modules/three/LICENSE` 与 https://github.com/mrdoob/three.js/blob/dev/LICENSE |

原项目 `vendor/three.module.min.js`、`vendor/three.core.min.js`、`vendor/THREE-LICENSE.txt` 已在 A1 删除，改为同一版本的 npm 依赖。

## 开发与测试依赖（不进入构建产物）

均为 npm 安装的 devDependencies，MIT / Apache-2.0 / ISC 等宽松许可证；完整版本以 `package-lock.json` 为准。

| 名称                                                                   | 版本约束   | 许可证           | 用途              |
| ---------------------------------------------------------------------- | ---------- | ---------------- | ----------------- |
| vite                                                                   | ^7.3.8     | MIT              | 开发服务器与构建  |
| typescript                                                             | ~5.9.3     | Apache-2.0       | 类型检查          |
| @types/three                                                           | 0.181.0    | MIT              | three.js 类型声明 |
| @types/node                                                            | ^22.0.0    | MIT              | Node 类型声明     |
| vitest、@vitest/coverage-v8                                            | ^3.2.7     | MIT              | 单元测试与覆盖率  |
| jsdom                                                                  | ^26.0.0    | MIT              | 单元测试 DOM 环境 |
| @playwright/test                                                       | ^1.59.1    | Apache-2.0       | 端到端测试        |
| eslint、@eslint/js、typescript-eslint、eslint-config-prettier、globals | ^9.39.5 等 | MIT / Apache-2.0 | 代码质量门禁      |
| prettier                                                               | ^3.6.0     | MIT              | 格式化            |
| dependency-cruiser                                                     | ^18.9.1    | MIT              | 依赖方向检查      |
| size-limit、@size-limit/file                                           | ^14.3.0    | MIT              | 构建体积预算      |

## 素材

- 无外部图片、音频、模型、字体或视频文件。街道、建筑、店内陈设、招牌、铺装、天空均由 `src/world/` 代码生成；文字标识使用系统字体或 Canvas 绘制。
- 环境声与脚步由 `src/audio/streetAudio.ts` 用 Web Audio API 实时合成。
- 未使用 AI 生成的写实图像；仓库内没有位图素材。

## 借鉴的做法（非代码复制）

- CI job 拆分与 `actions/*@v7` 写法参考 `et-teaching-toolbox/.github/workflows/ci.yml`（另一本地仓库，未复制其代码）。
- 隐私扫描的「规则表 + 白名单 + 非零退出 + 脱敏输出」做法参考 `et-teaching-toolbox/scripts/check_no_personal_data.py`，按本项目需要以 Node 重写为 `scripts/privacy-scan.mjs`。
