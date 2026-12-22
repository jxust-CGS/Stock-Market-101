# 终局《时间机器》内容与数据说明

- **关卡包**：`content/levels/finale.js`（level id `finale`，order 6），14 个场景 = 6 幕故事（`l6-1/4/6/8/11/14`）+ 8 次抉择（`l6-2/3/5/7/9/10/12/13`）。没有新增场景类型，沿用 `story / choice`。
- **历史数据**：沪深 300 指数（000300）2020-01-02 至 2020-04-30 的日收盘点位，共 79 个交易日；来自 `docs/research/finale-history-candidate.json`（中证指数官网公开数据，价格指数、不含分红）。
  - 首日 2020-01-02 收 4152.24，末 2020-04-30 收 3912.58；区间 −5.77%。
  - 2020-01-23 收 4003.90 → 2020-02-03 收 3688.36（春节后首个交易日，约 −7.9%）。
  - 2020-03-05 高点 4206.73 → 2020-03-23 低点 3530.31（最大回撤 −16.08%）；此后至 4 月 30 日回升约 +10.8%。
- **叙事原则**：所有点位与日期只作为“正在发生的市场背景”出现；决策后才在结果页揭示随后一段走势，避免用后视镜偏差诱导选择。反复提示：指数点位不等于可直接买卖的产品价格；价格指数不含分红；分批买入不保证收益；历史表现不代表未来。
- **纪律分**：`Engine.disciplineScore(progress, level)` 对已作答的 choice 结算——`best` +2、`ok` +1、`risky` +0，满分 16（8 次抉择）。通关页 `.discipline-card` 展示分数与稳健 / 尚可 / 冒险计数；不代表收益预测。
- **勋章**：`badge-timeline`「时间旅人」（category 心态，rarity 稀有，icon clock，order 9），条件为 `story.finale.completed`（写入 `src/core/badges.js` 的 `conditions`）。
- **自检**：
  - `node tools/check-pack.js content/levels/finale.js` → 0 错误。
  - `node tests/content.test.js` / `node tests/badges.test.js` / `node tests/engine.test.js`（含纪律分单测）/ `node tests/packs.test.js` 全部通过。
  - `node tools/e2e.mjs --level finale ...` → 0 失败、0 控制台报错。
- **截图**：`docs/screenshots/finale-story.png`、`docs/screenshots/finale-complete.png`。
