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

---

# 波次 B/C 借用记录（补写于 2026-12-16）

> 说明：波次 B/C 的代码在上次会话上下文被截断前已写入工作区；以下候选评估在提交前补记。星数/更新时间来自 2026-12-16 `gh api search/repositories` 实测；许可证按 GitHub 返回值记录。

## B1 任务数据（JSON 与校验）

| 候选                          | 许可证                                         | 星数  | 最近更新   | 归档 | 能否直接满足                                          | 代价                               |
| ----------------------------- | ---------------------------------------------- | ----- | ---------- | ---- | ----------------------------------------------------- | ---------------------------------- |
| ajv-validator/ajv             | MIT                                            | 14903 | 2026-09-06 | 否   | 可做 JSON Schema 校验                                 | 新增运行时依赖，对 26 条小数据过重 |
| colinhacks/zod                | MIT                                            | 44562 | 2026-12-15 | 否   | 是                                                    | 增加约 10kB gzip 运行时            |
| open-circle/valibot           | MIT                                            | 9170  | 2026-12-15 | 否   | 是                                                    | 同样为校验引入新依赖               |
| sinclairzx81/typebox          | NOASSERTION（TypeBox 实际 MIT，GitHub 未识别） | 7051  | 2026-12-10 | 否   | 是                                                    | 许可证元数据不清晰                 |
| 自写 `parseQuestData`（选择） | 自有                                           | —     | —          | —    | 是：用已有 `QuestDefinition` 类型结构校验，报错带路径 | 约 90 行手写校验                   |

**选择**：自写 `src/core/questData.ts` + `src/core/data/quests.json`（4 主线 + 22 店铺任务，共 26 条）。数据与代码分离，新增任务不改逻辑；错误（重复 id、未知前置、非法目标类型）一次性汇总报错。**未选**：ajv/zod/valibot/typebox（为一个纯静态小表加运行时依赖，收益不足）。

## B2 对话与 NPC

| 候选                        | 许可证 | 星数 | 最近更新   | 归档 | 能否直接满足                                          | 代价                                      |
| --------------------------- | ------ | ---- | ---------- | ---- | ----------------------------------------------------- | ----------------------------------------- |
| y-lohse/inkjs               | MIT    | 684  | 2026-12-06 | 否   | 完整分支叙事脚本                                      | 需学 Ink 语法、序列化格式与手工数据不兼容 |
| YarnSpinnerTool/YarnSpinner | MIT    | 2898 | 2026-11-29 | 否   | 是（偏 Unity/C#）                                     | JS 运行时另寻、体量大                     |
| dialogic-godot/dialogic     | MIT    | 6232 | 2026-11-19 | 否   | 仅 Godot 插件                                         | 不能用于浏览器                            |
| 自写数据驱动对话树（选择）  | 自有   | —    | —          | —    | 是：节点+选项+事件（visit/collect/deliver）+ 选项锁定 | 约 130 行解析，无编辑器                   |
| 无对话系统（纯提示文字）    | —      | —    | —          | —    | 否：不满足「对话树数据驱动」                          | 体验降级                                  |

**选择**：`src/core/data/dialogues.json` + `src/core/dialogue.ts`，4 个 NPC（mina/sho/rin/kaito）每人一棵树，节点带 `textEn` 双语；`pickChoice` 校验索引并返回下一个节点与事件；`src/world/npcs.ts` 程序化人形。**未选**：inkjs（数据格式/运行时成本）、YarnSpinner/dialogic（平台或生态不匹配）。

## B3 收集、成就与存档迁移

| 候选                            | 许可证                                 | 星数  | 最近更新   | 归档 | 能否直接满足                                                | 代价                               |
| ------------------------------- | -------------------------------------- | ----- | ---------- | ---- | ----------------------------------------------------------- | ---------------------------------- |
| localForage/localForage         | Apache-2.0                             | 25794 | 2024-07-30 | 否   | 封装 IndexedDB                                              | 异步 API，对 1 个存档 JSON 过重    |
| jakearchibald/idb-keyval        | NOASSERTION（实际 MIT，GitHub 未识别） | 3263  | 2026-07-08 | 否   | 是                                                          | 需改异步加载流程，许可证元数据不清 |
| dexie/Dexie.js                  | Apache-2.0                             | 14711 | 2026-12-11 | 否   | 是                                                          | 数据库抽象超出需求                 |
| 自写 `save.ts` 版本迁移（选择） | 自有                                   | —     | —          | —    | 是：v0/v1→v2，逐字段校验与归一化，localStorage 异常静默降级 | v2 之后每版需手写迁移              |
| 不迁移旧存档（直接丢弃）        | —                                      | —     | —          | —    | 否：违反「版本迁移」要求                                    | 老玩家进度丢失                     |

**选择**：沿用已有 `save.ts` 升到 `SAVE_VERSION=2`，新增 weather/quests/collected/achievements/settings；`migrateSave` 兼容 v0 扁平存档与 v1；新 `collectibles.json`（6 件）+ `achievements.ts`（6 个成就）。**未选**：localForage/idb-keyval/Dexie（异步存储与体积都不划算）、弃档（不符合要求）。

## B4 天气与营业时间

| 候选                                          | 许可证 | 星数 | 最近更新   | 归档 | 能否直接满足                                                    | 代价                     |
| --------------------------------------------- | ------ | ---- | ---------- | ---- | --------------------------------------------------------------- | ------------------------ |
| creativelifeform/three-nebula                 | MIT    | 1259 | 2026-10-22 | 否   | 粒子特效（雨/雪）                                               | 引入整套粒子系统，~20kB+ |
| tsparticles/tsparticles                       | MIT    | 9172 | 2026-12-15 | 否   | 是                                                              | 全功能引擎，体积远超需求 |
| Alchemist0823/three.quarks                    | MIT    | 1482 | 2026-11-18 | 否   | 是                                                              | 同上，另有 ts 配置成本   |
| 自写 `LineSegments` 雨幕 + 营业时段表（选择） | 自有   | —    | —          | —    | 是：900 段线段雨滴，`weather.ts` 定义品类营业时段与雨天提前收摊 | 仅雨/晴两种              |
| 仅切换雾色（无粒子）                          | —      | —    | —          | —    | 否：没有可见的雨                                                | 表现力弱                 |

**选择**：`src/core/weather.ts`（OPEN_HOURS、closingMinutes、isShopOpen、clockMinutes、weatherLabel/openLabel）+ `src/engine/weather.ts`（900 条线段雨滴，随 `rainBlend` 过渡）；地图面板显示营业/休息状态。**未选**：three-nebula/tsparticles/three.quarks（粒子库对简单雨幕过重）、仅雾色（无雨滴可见）。

## B5 音频与音量设置

| 候选                            | 许可证     | 星数  | 最近更新   | 归档 | 能否直接满足                                          | 代价                                         |
| ------------------------------- | ---------- | ----- | ---------- | ---- | ----------------------------------------------------- | -------------------------------------------- |
| goldfire/howler.js              | MIT        | 25488 | 2025-11-23 | 否   | 音频播放/静音                                         | 需额外音频文件，违背「全部合成」             |
| Tonejs/Tone.js                  | MIT        | 15061 | 2026-12-13 | 否   | 可合成环境声                                          | 体积大（~100kB+），现有 Web Audio 合成已够用 |
| 自扩展 `streetAudio.ts`（选择） | 自有       | —     | —          | —    | 是：主音量、静音、雨声、店内声场，全部 Web Audio 合成 | 音色较简单                                   |
| PannerNode 3D 声场              | 浏览器 API | —     | —          | —    | 空间定位更好                                          | 需要每声源调度，当前仅需室内/室外切换        |
| 保留原音频（无音量/静音/雨声）  | —          | —     | —          | —    | 否：不满足音量/静音设置                               | 需求缺口                                     |

**选择**：在原有纯合成 `src/audio/streetAudio.ts` 上增加 `setVolume/setMuted/setWeather/setInterior/state`；设置里音量滑杆与静音开关。**未选**：howler.js（外部素材）、Tone.js（体积）、3D Panner（复杂度超出室内外两个声场）。

## B6 触屏、手柄与改键

| 候选                                              | 许可证     | 星数  | 最近更新   | 归档 | 能否直接满足                                                                     | 代价                          |
| ------------------------------------------------- | ---------- | ----- | ---------- | ---- | -------------------------------------------------------------------------------- | ----------------------------- |
| yoannmoinet/nipplejs                              | MIT        | 1955  | 2026-05-26 | 否   | 虚拟摇杆                                                                         | 引入 dom 层库，现有摇杆已可用 |
| jaywcjlove/hotkeys-js                             | MIT        | 7135  | 2026-11-24 | 否   | 快捷键                                                                           | 不支持运行时改键的持久化映射  |
| ccampbell/mousetrap                               | Apache-2.0 | 11767 | 2023-03-15 | 否   | 快捷键                                                                           | 更新停滞，无手柄              |
| 自写 `core/input.ts` 绑定表 + Gamepad API（选择） | 自有       | —     | —          | —    | 是：14 动作、`rebind` 冲突处理、`normalizeBindings`、`padToInput` 死区与按键映射 | 无手柄震动/菜单扩展           |
| 仅默认键位不可改                                  | —          | —     | —          | —    | 否：不满足按键自定义                                                             | 无障碍缺口                    |

**选择**：`src/core/input.ts`（DEFAULT_BINDINGS 14 动作、rebind 占用键置空、normalizeBindings、padToInput、actionLabel/keyLabel）+ `StreetHub.captureRebind` + 设置面板逐项改键 + 主循环轮询 `navigator.getGamepads()[0]` 的互动/暂停边沿。**未选**：nipplejs/hotkeys-js/Mousetrap（无改键冲突语义或维护停滞）、不可改键（无障碍缺口）。

## C1 性能预算、面板与自动降级

| 候选                                                                    | 许可证     | 星数 | 最近更新   | 归档 | 能否直接满足                                                                           | 代价                                   |
| ----------------------------------------------------------------------- | ---------- | ---- | ---------- | ---- | -------------------------------------------------------------------------------------- | -------------------------------------- |
| mrdoob/stats.js                                                         | MIT        | 9163 | 2024-10-11 | 否   | 帧率面板                                                                               | 只显示 FPS，无绘制调用/堆内存/预算判定 |
| TheoTheDev/three-perf                                                   | MIT        | 62   | 2025-06-09 | 否   | Three.js 性能面板                                                                      | 星数少，仍无自定预算与降档联动         |
| GoogleChrome/web-vitals                                                 | Apache-2.0 | 8727 | 2026-11-12 | 否   | 网页指标                                                                               | 不覆盖 WebGL 帧率/绘制调用             |
| 自写 `performance.ts` + `ui/perfPanel.ts` + `qualitySampler.ts`（选择） | 自有       | —    | —          | —    | 是：预算（fps 45/绘制 220/堆 256MB）、三档 pixelRatio 上限、只降不升自动降档、P 键面板 | 无历史曲线                             |
| 不做预算/降档                                                           | —          | —    | —          | —    | 否：不满足 C1                                                                          | 低端设备可能卡死                       |

**选择**：`src/core/performance.ts`（PERF_BUDGET、TIER_PIXEL_RATIO_CAP、nextQualityTier、evaluatePerformance）+ `src/engine/qualitySampler.ts`（每 1.5s 评估，档位只降不升，连续慢帧再压 ratio 至 0.76 下限）+ P 键面板。**未选**：stats.js/three-perf/web-vitals（不提供预算判定与自动降档）。

## C2 加载体验

| 候选                                         | 许可证            | 星数  | 最近更新           | 归档 | 能否直接满足                                         | 代价                                   |
| -------------------------------------------- | ----------------- | ----- | ------------------ | ---- | ---------------------------------------------------- | -------------------------------------- |
| rstacruz/nprogress                           | MIT               | 26310 | 2022-06-04         | 否   | 顶部进度条                                           | 长期未更新，需自己驱动阶段百分比       |
| CodeByZach/pace                              | MIT               | 15581 | 2026-11-23         | 否   | 自动进度条                                           | 以资源加载事件推断，不反映世界装配阶段 |
| Three.js LoadingManager                      | MIT（three 内置） | —     | 2026 随 three r181 | 否   | 管理资源加载                                         | 本项目世界为程序化生成，无外部资源事件 |
| 自写进度条 `#loading-bar` + `bootMs`（选择） | 自有              | —     | —                  | —    | 是：阶段 8→22→38→62→74→90→100，首帧记录 bootMs 入 QA | 百分比是阶段估算而非字节               |
| 无进度直接等待                               | —                 | —     | —                  | —    | 否：加载期长且无反馈                                 | 体验差                                 |

**选择**：`hud.setLoadingProgress(percent, lang)` 驱动 `#loading-text/#loading-bar`，boot 各阶段推进，首帧 `bootMs` 记入 QA 与性能面板依据。**未选**：nprogress（陈旧）、pace（无阶段钩子）、LoadingManager（无外部资源）、无进度（体验差）。

## C3 无障碍

| 候选                                                          | 许可证  | 星数 | 最近更新   | 归档 | 能否直接满足                                                                                       | 代价                                 |
| ------------------------------------------------------------- | ------- | ---- | ---------- | ---- | -------------------------------------------------------------------------------------------------- | ------------------------------------ |
| dequelabs/axe-core                                            | MPL-2.0 | 8029 | 2026-12-15 | 否   | 自动审计规则                                                                                       | 仅检测，不能实现功能；MPL 许可需注意 |
| focus-trap/focus-trap                                         | MIT     | 1564 | 2026-12-09 | 否   | 面板焦点陷阱                                                                                       | 当前面板仅需把焦点还给开始按钮       |
| 自写 `reduce-motion`/`contrast` 类 + `aria-live` 字幕（选择） | 自有    | —    | —          | —    | 是：减少动效（镜头晃动/收集物旋转/世界动画）、高对比度 CSS 变量、字幕 `#subtitles` aria-live、改键 | 对比度未跑完整 WCAG 审计             |
| a11y-dialog                                                   | MIT     | —    | —          | —    | 是                                                                                                 | 新依赖，样式需重写                   |
| 不做                                                          | —       | —    | —          | —    | 否：不满足 C3                                                                                      | 无障碍缺口                           |

**选择**：设置项 `reduceMotion/highContrast/subtitles` 贯穿引擎与 CSS，`#subtitles` 字幕播报天气/环境提示，面板关闭后焦点回 `#start`，全键位可改（见 B6）；检查清单 `docs/ACCESSIBILITY.md`。**未选**：axe-core（MPL 且仅审计，未纳入依赖）、focus-trap/a11y-dialog（超出需求）、不做（不合要求）。

## C4 中英双语

| 候选                                             | 许可证                              | 星数 | 最近更新   | 归档 | 能否直接满足                                                                   | 代价                                                           |
| ------------------------------------------------ | ----------------------------------- | ---- | ---------- | ---- | ------------------------------------------------------------------------------ | -------------------------------------------------------------- |
| i18next/i18next                                  | MIT                                 | 8674 | 2026-12-15 | 否   | 是                                                                             | 运行时依赖 + 插件生态，双语文案 ~110 条偏重                    |
| lingui/js-lingui                                 | MIT                                 | 5950 | 2026-12-14 | 否   | 是                                                                             | 需构建期抽取/编译流程                                          |
| formatjs/formatjs（intl-messageformat）          | MIT（formatjs 整体 BSD-3/ISC 混合） | —    | 2026 活跃  | 否   | ICU 消息格式                                                                   | 对简单 `{name}` 占位符过重；旧仓库 `intl-messageformat` 已归档 |
| 自写 `i18n.ts` 字典 + `applyDomLanguage`（选择） | 自有                                | —    | —          | —    | 是：中英字典、`t(lang,key,args)`、`data-i18n` 刷新、L 键切换、英文缺词回退中文 | 无复数规则                                                     |
| 仅硬编码中文                                     | —                                   | —    | —          | —    | 否：不满足 C4                                                                  | 需求缺口                                                       |

**选择**：`src/core/i18n.ts`（约 110 key，中英成对）+ `src/ui/i18nDom.ts` + 设置语言下拉 + `L` 键切换；地图/任务/设置/对话/提示/Toast/面板全部走 `t()`；店铺英文名用 `s.en`。**未选**：i18next/lingui/formatjs（依赖与编译成本高，文案量小）。

**依赖记录**：以上候选均未新增安装依赖；波次 B/C 新代码 100% 自写（three 保持 0.181.2 不变），故 THIRD_PARTY 清单无变化。

---

# 波次 D 借用记录（2026-12-16）

## D1 文档与决策记录

| 候选                       | 许可证 | 星数            | 最近更新 | 归档 | 能否直接满足                                       | 代价                                      |
| -------------------------- | ------ | --------------- | -------- | ---- | -------------------------------------------------- | ----------------------------------------- |
| adr-tools                  | MIT    | 约 3.5k（未核） | —        | 否   | 生成 ADR 编号与目录                                | 命令行工具，模板简单可手写                |
| madge / dependency-cruiser | MIT    | —               | —        | 否   | 依赖图/架构图                                      | dependency-cruiser 已在 A2 使用，直接复用 |
| Mermaid                    | MIT    | —               | —        | 否   | 画架构图                                           | 需渲染工具，纯文本表格在仓库内更易读      |
| 手写 Markdown 文档（选择） | 自有   | —               | —        | —    | 是：ARCHITECTURE/PERFORMANCE/KNOWN_ISSUES/ADR 五篇 | 无自动同步，需随代码维护                  |
| 不做文档                   | —      | —               | —        | —    | 否：不满足 D1                                      | 验收不通过                                |

**选择**：手写 `docs/ARCHITECTURE.md`、`docs/adr/0001–0005`、`docs/PERFORMANCE.md`、`docs/KNOWN_ISSUES.md`，复用 A2 的 dependency-cruiser 输出作为依赖约束依据。**未选**：adr-tools/Mermaid（模板与图形收益低）。

## D2 README 首屏与截图录屏

| 候选                                                 | 许可证     | 星数 | 最近更新                   | 归档 | 能否直接满足                                             | 代价                           |
| ---------------------------------------------------- | ---------- | ---- | -------------------------- | ---- | -------------------------------------------------------- | ------------------------------ |
| Playwright `page.screenshot` + `recordVideo`（选择） | Apache-2.0 | —    | 随 @playwright/test 1.59.1 | 否   | 是：真实运行画面截图 8 张 + webm 录屏，失败/成功都可复现 | 软件渲染帧率低、色泽不代表真机 |
| asciinema / ffmpeg 桌面录制                          | Apache/GPL | —    | —                          | 否   | 可录真实 GPU 画面                                        | 需人工在真机桌面操作           |
| shields.io 徽章                                      | —          | —    | —                          | —    | 仅装饰                                                   | 外部图片请求，隐私扫描会拦     |
| AI 生成示意图                                        | —          | —    | —                          | —    | 违反「不使用 AI 生成写实图像」且属虚假截图               | 禁用                           |
| GIPHY/GitHub 图床                                    | —          | —    | —                          | —    | 外链                                                     | 需公开推送，未批准             |

**选择**：用本项目已安装的 Playwright 在本地预览上真实运行并截图（`docs/screenshots/01…08*.png`）与录制 1.9 MB 的 `demo.webm`；README 首屏展示截图、表格化操作/门禁实测/文档索引与 AI 辅助开发说明；在线试玩链接留占位并标明未部署（D3 需批准）。为让自产截图入库，`scripts/privacy-scan.mjs` 仅对 `docs/screenshots/*.png|webm` 白名单放行，其他二进制素材仍拦截。**未选**：桌面真机录屏（需人工）、外部徽章/图床（外部请求或需推送）、AI 生成图（禁止）。

## D3 部署（未执行）

| 候选                         | 许可证    | 星数 | 最近更新 | 归档 | 能否直接满足                 | 代价                                         |
| ---------------------------- | --------- | ---- | -------- | ---- | ---------------------------- | -------------------------------------------- |
| GitHub Pages（Actions 部署） | —         | —    | —        | —    | 需推送与 Pages 权限          | **需要作者/Claude 批准，本步未执行、未打勾** |
| Netlify / Vercel             | 商业 SaaS | —    | —        | —    | 需账号授权                   | 需批准与密钥                                 |
| 本地 `npm start`             | —         | —    | —        | —    | 是（已可用）                 | 非公开在线试玩                               |
| 任意静态服务器拷贝 `dist/`   | —         | —    | —        | —    | 是（`base:'./'` 支持子路径） | 需用户自备服务器                             |
| itch.io                      | 商业平台  | —    | —        | —    | 需账号                       | 需批准                                       |

**结论**：D3 属需批准事项，按提示词不自行部署、不推送；`dist/` 与相对 `base` 已就绪，批准后可直接部署。**未选**：任何自行发布路径。

## D4 隐私扫描与许可

| 候选                                    | 许可证   | 星数           | 最近更新 | 归档 | 能否直接满足                                                                        | 代价                        |
| --------------------------------------- | -------- | -------------- | -------- | ---- | ----------------------------------------------------------------------------------- | --------------------------- |
| 自写 `scripts/privacy-scan.mjs`（选择） | 自有     | —              | —        | —    | 是：扫描 git 待入库文本中的本机路径/邮箱/手机号/密钥/URL 与非白名单二进制，非零退出 | 正则规则需维护              |
| gitleaks                                | MIT      | 约 18k（未核） | —        | 否   | 密钥专项强                                                                          | 需安装/配置，不查路径与素材 |
| trufflehog                              | AGPL-3.0 | —              | —        | 否   | 密钥/熵扫描                                                                         | AGPL 许可与网络验证服务     |
| check_no_personal_data.py（ET 项目）    | 自有     | —              | —        | —    | 针对学生数据                                                                        | 规则不适用                  |
| 人工 `git grep` 检查                    | —        | —              | —        | —    | 辅助                                                                                | 易漏、不可复现              |

**选择**：沿用自写隐私扫描并新增 `docs/screenshots/` 自产截图/录屏白名单，扫描 0 命中；MIT 许可证（作者张宇航）与 `docs/THIRD_PARTY.md` 已入库且在 README/架构文档中保持最新；候选库（ajv/zod/inkjs/localForage 等）均未安装，第三方清单无新增。**未选**：gitleaks/trufflehog（额外安装或 AGPL）、人工检查（不可复现）。
