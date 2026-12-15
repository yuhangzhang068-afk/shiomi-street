# 借用记录 · 汐见漫步

规则：每一项升级先搜开源候选（至少 5 个），列出许可证、星数、最近更新、是否归档、能否直接满足、体积与依赖代价；写明选择理由与未选原因。星数与版本为 2026-12-16 用 `gh api`（只读 GET）与 npm registry 查询所得，未做估算。

已采用的第三方依赖统一登记在 [docs/THIRD_PARTY.md](../THIRD_PARTY.md)。

## A1 迁到 Vite + 严格 TypeScript，按模块分层

**需求**：把原先手写 `<script type="module">` + 随包 vendored Three.js 的单页 JS 迁到带类型检查、打包与开发服务器的工程结构，并按引擎 / 世界生成 / 交互领域 / 界面 / 音频分层。

### 构建工具候选

| 候选                  | 许可证                        | 星数  | 最近更新   | 归档 | 能否直接满足                                        | 代价                                   |
| --------------------- | ----------------------------- | ----- | ---------- | ---- | --------------------------------------------------- | -------------------------------------- |
| vitejs/vite           | MIT                           | 84502 | 2026-12-15 | 否   | 是：零配置 TS、`base: './'`、preview、`import.meta` | dev 依赖，lock 约 1 个中型依赖树       |
| webpack/webpack       | MIT                           | 66011 | 活跃       | 否   | 可以，但要另配 ts-loader、html 插件、dev server     | 配置量与依赖数明显更大                 |
| parcel-bundler/parcel | MIT                           | 44037 | 活跃       | 否   | 可以，零配置                                        | 二进制 watcher 依赖重，CI 不如 Vite 稳 |
| evanw/esbuild         | MIT                           | 40262 | 活跃       | 否   | 只能打包，不含 dev server / preview / HTML 处理     | 要自己拼脚本                           |
| rollup/rollup         | NOASSERTION（API 查询未归一） | 26312 | 活跃       | 否   | Vite 的底层，直接使用需自写插件链                   | 配置量大且许可证字段需人工核对         |
| swc-project/swc       | Apache-2.0                    | 34225 | 活跃       | 否   | 偏编译转译，不提供页面开发服务器                    | 不匹配                                 |
| privatenumber/tsx     | MIT                           | 12287 | 活跃       | 否   | 只跑 Node TS 脚本，不能打包浏览器                   | 不匹配                                 |

**选择**：`vite@^7.3.8`（安装锁定 7.3.8）。理由：与 Three.js 的 ESM 直接兼容；`vite build` 输出带哈希的静态产物，正好服务 A5 体积预算与 D3 静态部署；`vite preview` 可作为 E2E 的本地服务。npm 当时最新为 8.4.4，未采用主版本跳变，选 7.x 稳定线以降低生态插件风险。`base: './'` 让产物可放任意子路径。

### 类型系统候选

| 候选                 | 许可证                          | 星数   | 最近更新 | 归档 | 能否直接满足                                         | 代价                            |
| -------------------- | ------------------------------- | ------ | -------- | ---- | ---------------------------------------------------- | ------------------------------- |
| microsoft/TypeScript | Apache-2.0                      | 112051 | 活跃     | 否   | 是：`strict`、`noUnusedLocals`、`noUnusedParameters` | 仅 dev 依赖，零运行时体积       |
| swc-project/swc      | Apache-2.0                      | 34225  | 活跃     | 否   | 可转译但不做类型检查                                 | 仍需 tsc 做检查                 |
| evanw/esbuild        | MIT                             | 40262  | 活跃     | 否   | 同上，只剥离类型                                     | 不满足「类型检查 0 错误」的验收 |
| oxc-project/oxlint   | 查询返回 None（未找到独立仓库） | —      | —        | —    | 是 linter 不是类型检查器                             | 证据不足，不选用                |

**选择**：`typescript@~5.9.3`（npm 最新 7.0.2 为原生重写预览线，保守选 5.9）。`tsconfig.json` 开 `strict`、`noUnusedLocals`、`noUnusedParameters`、`noFallthroughCasesInSwitch`、`noImplicitOverride`、`isolatedModules`，`include` 同时覆盖 `src`、`tests` 与配置文件。类型检查命令 `tsc --noEmit`。

### 三维引擎

原项目已 vendored `three@r181` 两个压缩文件（`three.module.min.js`、`three.core.min.js`）与 LICENSE。改为 npm 依赖 `three@0.181.2` + `@types/three@0.181.0`：同一版本、同一许可证（MIT），获得 TypeScript 类型；删除 `vendor/` 与手写 `serve.mjs`（后者由 `vite preview` 取代）。原 `src/*.js` 拆分为：

- `src/core/`：纯函数领域层（types、rng、collision、movement、daynight、navigation、save、quests），不依赖 three 与 DOM；
- `src/world/`：程序化世界生成（random、materials、kit、catalog、surfaces、shopInterior、shopFacade、details、street、walkers、world.ts）；
- `src/audio/`：Web Audio 合成环境声与脚步；
- `src/ui/`：DOM 工具、图标、HUD、小地图、面板；
- `src/engine/`：sky、lighting、halos、game.ts（主循环 / 输入 / 存档 / QA）；
- `src/main.ts`：入口。

**新增行为**：`localStorage` 存档（键 `shiomi-street.save`，v1，兼容 v0 扁平结构迁移），暂停与 `pagehide` 时写入；`visited` 记录到过的店铺；`?qa` 模式暴露只读 `streetQA()` 与测试专用 `teleport`。普通地址不暴露接口（E2E 有用例）。视觉与场景参数未改动，仅把随包引擎换成同版本 npm 包。

**未选**：webpack / parcel / esbuild / rollup（配置或依赖代价更大）；TypeScript 7 与 Vite 8（主版本过新）。

---

## A2 代码质量门禁

**需求**：一条 `npm run gate` 同时跑隐私扫描、ESLint、Prettier、文件行数上限、依赖方向、类型检查；并对每类规则做「故意违规必须失败」的实测。

### Lint / 格式候选

| 候选                                | 许可证                          | 星数  | 最近更新 | 归档 | 能否直接满足                         | 代价                                                             |
| ----------------------------------- | ------------------------------- | ----- | -------- | ---- | ------------------------------------ | ---------------------------------------------------------------- |
| eslint/eslint                       | MIT                             | 27708 | 活跃     | 否   | 是：flat config、TS 规则、自定义忽略 | dev 依赖                                                         |
| biomejs/biome                       | Apache-2.0                      | 26369 | 活跃     | 否   | 可以：lint + format 一体             | TS 规则覆盖与 typescript-eslint 有差距，且另需替换 Prettier 习惯 |
| dprint/dprint                       | MIT                             | 4161  | 活跃     | 否   | 只做格式化                           | 不覆盖 lint                                                      |
| typescript-eslint/typescript-eslint | MIT                             | 16492 | 活跃     | 否   | 是：`recommended` 类型感知无关规则   | 配合 ESLint                                                      |
| prettier/prettier                   | MIT                             | 52811 | 活跃     | 否   | 是：`--check` 作为门禁               | 与 ESLint 冲突规则由 eslint-config-prettier 关闭                 |
| oxc-project/oxlint                  | 查询返回 None（未找到独立仓库） | —     | —        | —    | 未知                                 | 证据不足，不选                                                   |

**选择**：`eslint@^9.39.5` + `typescript-eslint@^8.46.0` + `eslint-config-prettier@^10.2.0`（flat config 直接用 `typescript-eslint` 包，不再装 `@typescript-eslint/*` 分体包），`prettier@^3.6.0`（单引号、行宽 120）。`.prettierignore` 排除 `dist/coverage/test-results/docs/evidence/package-lock.json`。

### 文件行数候选

| 候选                           | 许可证           | 星数 | 最近更新 | 归档 | 能否直接满足                                           | 代价               |
| ------------------------------ | ---------------- | ---- | -------- | ---- | ------------------------------------------------------ | ------------------ |
| ESLint `max-lines` 规则        | MIT（随 eslint） | —    | —        | 否   | 是：可设 `.ts` ≤500 行且 `skipBlankLines/skipComments` | 零新增依赖         |
| eslint-plugin-sonarjs          | LGPL（未并入）   | —    | —        | —    | 复杂度类规则，非行数门禁                               | 许可证不合，不并入 |
| 自写 `scripts/check-lines.mjs` | 自有             | —    | —        | —    | 是：输出超限文件与行号、非零退出                       | 约 30 行 Node 脚本 |

**选择**：用自写 `scripts/check-lines.mjs` 做独立门禁（src 下 `.ts` 每文件 ≤500 行），原因：输出格式可控，且能在 A2 故意违规演示里独立失败；ESLint 的 `max-lines` 规则也保留可选项但未启用以免双重报错。未选 sonarjs（许可证）。

### 依赖方向候选

| 候选                                | 许可证               | 星数  | 最近更新   | 归档 | 能否直接满足                                                     | 代价                                     |
| ----------------------------------- | -------------------- | ----- | ---------- | ---- | ---------------------------------------------------------------- | ---------------------------------------- |
| sverweij/dependency-cruiser         | MIT                  | 7538  | 活跃       | 否   | 是：`forbidden` 规则可精确表达分层，`--output-type err` 非零退出 | dev 依赖，纯 JS                          |
| pahen/madge                         | MIT                  | 10193 | 2026-01-21 | 否   | 能查循环依赖，但分层禁止规则表达弱                               | 需另写脚本                               |
| import-js/eslint-plugin-import      | MIT                  | 5955  | 活跃       | 否   | 可做 `no-restricted-imports` 等价规则                            | 依赖 ESLint 解析器配置，跨包路径限制繁琐 |
| javierbrea/eslint-plugin-boundaries | MIT                  | 1032  | 7.4.5      | 否   | 可以：架构层元数据                                               | 星数低、维护活跃度弱，配置嵌套深         |
| TypeScript project references       | Apache-2.0（随 tsc） | —     | —          | 否   | 只能约束编译依赖，不阻止运行时 import 方向                       | 需拆多个 tsconfig                        |

**选择**：`dependency-cruiser@^18.9.1`，规则文件 `.dependency-cruiser.cjs`：`no-circular`；`core` 只依赖 `core` 且禁 npm（`core-no-npm`、`core-is-pure`）；`audio` 只依赖 `audio|core`；`world` 只依赖 `world|core|node_modules`；`ui` 只依赖 `ui|core`；`engine` 只依赖 `engine|core|world|ui|audio|node_modules`；`main.ts` 只依赖 `engine|ui|core`；src 下不允许其他分层。实测 31 模块 70 依赖无违规。

### 体积预算候选

| 候选                       | 许可证     | 星数 | 最近更新 | 归档 | 能否直接满足                                                          | 代价                        |
| -------------------------- | ---------- | ---- | -------- | ---- | --------------------------------------------------------------------- | --------------------------- |
| ai/size-limit              | MIT        | 7062 | 活跃     | 否   | 是：`.size-limit.json` + `@size-limit/file`，支持 gzip 上限与非零退出 | 两个 dev 依赖               |
| bundlewatch/bundlewatch    | MIT        | 445  | 活跃     | 否   | 可以，主要面向远程基线对比                                            | 星数低，需额外基线服务/文件 |
| GoogleChrome/lighthouse-ci | Apache-2.0 | 7190 | 活跃     | 否   | 做性能指标而非纯体积                                                  | 需跑浏览器，CI 慢且重       |
| relative-ci/bundle-stats   | MIT        | 673  | 活跃     | 否   | 偏报告可视化                                                          | 不直接当门禁                |
| 自写 Node gzip 脚本        | 自有       | —    | —        | —    | 可以                                                                  | 没有 size-limit 的报告格式  |

**选择**：`size-limit@^14.3.0` + `@size-limit/file@^14.3.0`，`npm run check:bundle`。实测 JS gzip 155.17 kB（限 200 kB）、CSS 2.21 kB（限 15 kB）、HTML 1.27 kB（限 5 kB）。

**证据**：`docs/evidence/A2-gate-failures.txt` 记录 6 类故意违规的 exit code 与报错摘录（未使用变量、格式不符、501 行文件、core 引入 three 两条、ui 引入 world），以及删除违规文件后 `npm run gate` 恢复 exit 0；输出中的本机绝对路径已脱敏。

**未选**：biome / dprint（生态与规则差距）、sonarjs（LGPL）、madge / eslint-plugin-import / eslint-plugin-boundaries（分层表达或维护度不如 dependency-cruiser）、bundlewatch / lighthouse-ci / bundle-stats（不直接当体积门禁）。

**自行决定**：文件行数门禁用自写脚本而非 ESLint `max-lines`，因为需要独立、可读的失败信息；两者语义相同。

---

## A3 单元测试（Vitest）

**需求**：对碰撞、移动、昼夜、导航、存档、任务（含 RNG 与 UI 目录渲染）写单元测试并产出覆盖率报告。

| 候选              | 许可证 | 星数  | 最近更新 | 归档 | 能否直接满足                                                        | 代价                            |
| ----------------- | ------ | ----- | -------- | ---- | ------------------------------------------------------------------- | ------------------------------- |
| vitest-dev/vitest | MIT    | 17612 | 活跃     | 否   | 是：与 Vite 配置共用，`environment: jsdom` 可测 DOM 模块，v8 覆盖率 | dev 依赖                        |
| jestjs/jest       | MIT    | 45463 | 活跃     | 否   | 可以，但需 babel/ts-jest 转译与独立 ESM 配置                        | 与 Vite 7 的 ESM 配置磨合成本高 |
| istanbuljs/nyc    | ISC    | 5757  | 活跃     | 否   | 仅覆盖率                                                            | 需配合 Jest/Mocha               |
| bcoe/c8           | ISC    | 2131  | 活跃     | 否   | 仅覆盖率                                                            | 需配合 node:test                |
| node:test + tsx   | MIT    | —     | —        | 否   | 可以跑 TS 测试                                                      | 无 jsdom、无内置覆盖率，需拼装  |

**选择**：`vitest@^3.2.7` + `@vitest/coverage-v8@^3.2.7` + `jsdom@^26`（npm 最新 5.1.2 未采用，保守取 3.x）。`vitest.config.ts`：`include: tests/unit`，覆盖率 include `src/core/**`、`src/ui/sheets.ts`、`src/ui/icons.ts`、`src/ui/dom.ts`、`src/world/catalog.ts`，排除纯类型 `src/core/types.ts`；阈值 `src/core/**` 行/语句/函数 95%、分支 90%。报告输出 `coverage/`（text、json-summary、html）。

**实测**：8 个测试文件，55 个用例全部通过；覆盖率全量 99.71% 语句 / 98.02% 分支 / 100% 函数（core 99.59%，ui 100%，catalog 100%）。

**未选**：Jest（转译配置成本）、nyc / c8（需自拼框架）、node:test（缺 jsdom 与覆盖率）。

---

## A4 端到端测试（Playwright）

**需求**：用真实浏览器覆盖加载、移动、入店、昼夜、暂停、地图、存档恢复，失败自动截图。

| 候选                    | 许可证     | 星数   | 最近更新 | 归档 | 能否直接满足                                                                         | 代价                               |
| ----------------------- | ---------- | ------ | -------- | ---- | ------------------------------------------------------------------------------------ | ---------------------------------- |
| microsoft/playwright    | Apache-2.0 | 102581 | 活跃     | 否   | 是：`webServer` 自动起 preview、`screenshot: 'only-on-failure'`、trace、失败重试关闭 | 浏览器约 588 MB 装在项目 `.cache/` |
| cypress-io/cypress      | MIT        | 51063  | 活跃     | 否   | 可以，但 Electron 对 WebGL2 支持与 headless 截图不如 Chromium + SwiftShader 稳       | 二进制更重                         |
| puppeteer/puppeteer     | Apache-2.0 | 95961  | 活跃     | 否   | 底层可控，但需自写断言/重试/报告                                                     | 工程量大                           |
| webdriverio/webdriverio | MIT        | 9900   | 活跃     | 否   | 可以                                                                                 | 配置多，生态以 W3C 协议为主        |
| 自写 headless 脚本      | 自有       | —      | —        | —    | 可以                                                                                 | 无报告与截图管理                   |

**选择**：`@playwright/test@^1.59.1`（npm 最新 1.66.0 未采用）。`playwright.config.ts`：专用端口 4317（`reuseExistingServer: false`，因为本机 4173 被另一个项目占用，早期冒烟曾误连到他人页面，已由自动化测试发现并改用专用端口），`workers: 1`、`retries: 0`，Chromium 启动参数 `--use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist` 让无 GPU 环境也走 WebGL2 软件渲染。断言全部用 `expect.poll` 等等待条件而不是固定睡眠（软件渲染下帧率低，`dt` 每帧封顶 0.1 s）。

**实测**：`tests/e2e/street.spec.ts` 8 个用例全绿（2.1 分钟）；失败截图经由临时必失败用例验证生成 `test-failed-1.png`，随后删除临时用例。证据 `docs/evidence/A4-e2e.txt`。

**未选**：Cypress（WebGL2 headless 稳定性）、Puppeteer / WebdriverIO / 自写脚本（报告、重试、截图、trace 要自己拼）。

---

## A5 CI 与体积预算

**需求**：`.github/workflows/ci.yml` 每次提交跑隐私扫描、门禁、类型、单元测试、构建、体积预算、端到端测试，并在失败时上传截图；本地按同一命令跑通。

| 候选                                                                     | 许可证             | 星数 | 最近更新                                                                | 归档 | 能否直接满足                                                  | 代价                               |
| ------------------------------------------------------------------------ | ------------------ | ---- | ----------------------------------------------------------------------- | ---- | ------------------------------------------------------------- | ---------------------------------- |
| GitHub Actions（actions/checkout@v7、setup-node@v7、upload-artifact@v7） | MIT（官方 action） | —    | checkout 最新 release v7.0.1，setup-node v7.2.0，upload-artifact v7.0.2 | 否   | 是：与仓库托管同平台，四 job 并行，artifact 存覆盖率/失败截图 | 需推送后才能远程验证（本轮不推送） |
| GitLab CI                                                                | MIT（Runner）      | —    | —                                                                       | 否   | 需在 GitLab 建镜像仓库                                        | 与 GitHub 托管目标不符             |
| Cirrus CI                                                                | BSD-2（配置格式）  | —    | —                                                                       | 否   | 可以                                                          | 生态与 GitHub 集成少               |
| Buildkite                                                                | 商业 SaaS          | —    | —                                                                       | 否   | 可以                                                          | 需账号/密钥，属 D0                 |
| 本地 git hook + 自写脚本                                                 | 自有               | —    | —                                                                       | —    | 仅本地                                                        | 不是 CI，无法在托管平台复验        |

**选择**：GitHub Actions，参照 `et-teaching-toolbox/.github/workflows/ci.yml` 的 job 拆分（门禁、单元、构建、E2E）与 `actions/*@v7` 写法，不照抄其学生数据隐私脚本。四个 job：`gates`（privacy→lint→format→lines→arch→typecheck）、`unit`（`test:unit`，上传 `coverage/`）、`build`（`build` + `check:bundle`，上传 `dist/`）、`e2e`（`npx playwright install --with-deps chromium` 装到 `.cache/ms-playwright`，跑 `test:e2e`，失败上传 `test-results/`）。Node 22（本机实测 v22.23.2）。

**本地验证**：在本机按 job 顺序逐条执行 `npm run privacy`、`gate`、`test:unit`、`build`、`check:bundle`、`test:e2e` 全部成功；**GitHub 远端 Actions 未执行**，因为不设远程、不推送（需作者/Claude 批准）。体积预算由 `size-limit` 承担（见 A2）。

**未选**：GitLab CI / Cirrus / Buildkite（平台不符或需账号）、本地 hook（不是 CI）。
