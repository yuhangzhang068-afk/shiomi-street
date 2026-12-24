# 追踪表 · 最终验收条目到证据

每行一个条目。“证据”列里反引号括起的是仓库内路径，`npm run check:trace` 会核对它们确实存在；状态写在 `docs/GAP_P6.md`。

| 编号 | 条目                     | 证据                                                                                | 复现命令                               |
| ---- | ------------------------ | ----------------------------------------------------------------------------------- | -------------------------------------- |
| S1.1 | 7 个英雄资产交付         | `public/models/hero/manifest.json`                                                  | `npm run check:hero`                   |
| S1.2 | 资产多角度渲染与场内截图 | `docs/screenshots`、`assets-src/_lib/shopfront.py`                                  | `assets-src/rebuild.sh <资产> preview` |
| S2.1 | 路径自动走通             | `scripts/path-walk.mjs`、`tests/e2e/street.spec.ts`                                 | `npm run test:e2e`                     |
| S2.2 | 随机路线模糊测试与高度   | `tests/e2e/fuzz.spec.ts`                                                            | `npm run test:e2e`                     |
| S2.3 | 人形为零                 | `src/world/sceneAudit.ts`、`tests/e2e/fuzz.spec.ts`                                 | `npm run test:e2e`                     |
| S2.4 | 生活痕迹                 | `src/world/pathTraces.ts`、`tests/unit/pathTraces.test.ts`                          | `npm run test:unit`                    |
| S3.1 | 帧率采样                 | `scripts/perf-sample.mjs`、`docs/evidence/p6/perf.json`                             | `node scripts/perf-sample.mjs`         |
| S3.2 | 体积预算                 | `.size-limit.json`                                                                  | `npm run check:bundle`                 |
| S4.1 | 冻结截图集               | `scripts/review-shots.mjs`、`docs/evidence/p6/shots/MANIFEST.json`                  | `node scripts/review-shots.mjs`        |
| S5.1 | 多层环境声               | `src/audio/streetAudio.ts`、`tests/e2e/street.spec.ts`                              | `npm run test:e2e`                     |
| S6.1 | 预告片                   | `scripts/trailer.mjs`、`docs/evidence/p6/trailer.webm`                              | `node scripts/trailer.mjs`             |
| S6.2 | 项目页、技术说明、许可证 | `docs/project/index.html`、`docs/TECHNICAL_NOTE.md`、`docs/THIRD_PARTY_LICENSES.md` | 本地打开项目页                         |
| S7.1 | 借用台账                 | `docs/BORROW_LEDGER.csv`                                                            | `npm run check:borrow`                 |
| S7.2 | 测试与覆盖率             | `tests/unit`、`tests/e2e`                                                           | `npm run test:unit`                    |
| S7.3 | 安全                     | `scripts/privacy-scan.mjs`、`package-lock.json`                                     | `npm audit`                            |
| S7.4 | 文档                     | `README.md`、`docs/ARCHITECTURE.md`、`docs/KNOWN_ISSUES.md`                         | 阅读                                   |
