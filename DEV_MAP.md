# DEV_MAP · 《股市新手村》开发地图（给主会话/维护者）

> 用途：任何会话接手时先看这一页。产品是零构建、零依赖的静态 Web + Node 静态服务器；进度存浏览器 `localStorage`。
> 设计契约见 `DESIGN.md`，内容契约见 `docs/CONTENT_SPEC.md`，规则事实见 `docs/FACTS.md`。

## 1. 运行与验证命令

```powershell
# 启动（默认 127.0.0.1:3000；可 PORT=3012 node server.js）
npm start

# 单测：沙箱里 npm test（node --test 需 spawn 子进程）可能 EPERM，逐文件直接跑最稳。
# 当前测试文件（每加一个关包，packs.test.js 会自动覆盖覆盖契约）：
node tests/content.test.js
node tests/grading.test.js
node tests/streak.test.js
node tests/wrongbook.test.js
node tests/badges.test.js
node tests/engine.test.js
node tests/store.test.js
node tests/server.test.js
node tests/packs.test.js
node tests/speech.test.js
node tests/order.test.js
# 语速/语音/场景动画相关另有 DOM 测试（见 tests/ 目录实际文件）

# 内容包自检（内容 agent 与集成前都跑）
node tools/check-pack.js
node tools/check-pack.js content/levels/level3.js
```

- 语法检查：`node --check <file>`；内容包会被 `tests/packs.test.js` 通用校验（调用 `tools/check-pack.js` 的 `checkPack`）。
- 真实浏览器走查：`node tools/e2e.mjs --level level3`（见 §6；需本机 Chrome/Edge 与可用的服务端口）。
- 沙箱注意：headless Chrome 需要自由权限 + 工作区内的 profile 目录；用自定义 `--user-data-dir` 指定，不要用系统临时目录；结束后按 PID 精确结束自己启动的进程并删临时目录。

## 2. 目录与职责

```
studyPlan/
├─ content/               内容（纯数据 + 极薄 UMD 包装）
│  ├─ cards.js            序章+第1+2关+小剧场 知识卡（25 张）
│  ├─ questions.js        序章+第1+2关 题库（34 题）
│  ├─ badges.js           基础勋章定义（5 枚，含错题/连续学习）
│  ├─ mini-theaters.js    每日小剧场（5 条）
│  ├─ story.js            序章/第1/2 关剧情 + FUTURE 预览 + 支线
│  ├─ index.js            聚合入口（Node 扫描 levels/*.js；浏览器读全局并合并）
│  └─ levels/<id>.js      单关内容包（已接入 level3/level4/level5/finale，主线六关 + 终局全部开放）
├─ src/
│  ├─ core/               纯逻辑，UMD 双导出，无 DOM 依赖
│  │   ├─ util.js         日期键/段位/格式化
│  │   ├─ streak.js       连续学习、每周补签卡（最多 2 张）
│  │   ├─ grading.js      gradeQuestion(q, response) 各题型判分
│  │   ├─ wrongbook.js    错题本与间隔复习
│  │   ├─ badges.js       勋章判定（条件硬编码在 conditions()）
│  │   └─ engine.js       进度状态机：startLevel/answerChoice/advanceStory/visitHotspot/finishExplore/
│  │                      validateOrder/submitOrder（order 场景判分与推进）/
│  │                      applyReviewComplete/applyPracticeResult/applyQuizResult/applyWrongBookReview/
│  │                      applyDailyTheater/syncDaily/getTodayTheater/getXpInfo/
│  │                      disciplineScore（终局纪律分结算）/gradeQuestion…
│  ├─ store/progress-store.js   localStorage + 版本失效 + 内存回退
│  └─ ui/
│      ├─ illustrations.js SVG 场景与图标（ICONS；场景键：home/room/shop/exchange/chart/chartMap/mapBg/ledgerMap）
│      ├─ sound.js        WebAudio 轻音效
│      ├─ speech.js       语音朗读封装（rateFor/estimate/pickVoice/speak/cancel/supported）
│      └─ app.js          hash SPA + 全部页面渲染与事件（最大文件，改前先 grep 动作名）
├─ public/                index.html（脚本加载顺序）+ css/app.css（全部样式）
├─ tests/                 node:test 测试（详见 §1）
├─ tools/                 check-pack.js（内容包校验）；e2e.mjs（CDP 走查，见 §6）
├─ docs/                  CONTENT_SPEC.md / FACTS.md / research/ / content/notes / screenshots/
├─ DESIGN.md / README.md  设计契约 / 用户文档（计数、范围、验证记录要同步）
├─ server.js / package.json
└─ DEV_MAP.md             本文件
```

### 脚本加载顺序（public/index.html，勿乱）

`content/badges.js → cards.js → questions.js → mini-theaters.js → story.js →（各 content/levels/<id>.js）→ content/index.js → src/core/{util,streak,grading,wrongbook,badges,engine}.js → src/store/progress-store.js → src/ui/{illustrations,sound,speech,app}.js`

- 新关卡包接入浏览器必须两步：文件放 `content/levels/<id>.js` + `public/index.html` 里在 `content/index.js` 之前加 `<script src="content/levels/<id>.js"></script>`。缺标签会被 `tests/packs.test.js` 抓到。
- 所有资源引用必须用**相对路径**（不以 `/` 开头）：GitHub Pages 部署在 `/Stock-Market-101/` 子路径下，根绝对路径会 404；`tests/packs.test.js` 有对应断言。`tools/e2e.mjs` 本地仍按根路径访问（服务端把 `/css/` 映射到 `public/css/`）。
- Node 侧只需 `require('../content/index.js')`；它扫描 `content/levels/*.js` 并合并。
- 内容全局名：`VILLAGE_CARDS / VILLAGE_QUESTIONS / VILLAGE_BADGES / VILLAGE_MINI_THEATERS / VILLAGE_LEVELS / VILLAGE_FUTURE / VILLAGE_BRANCHES / VILLAGE_CONTENT`；关包全局名 `VILLAGE_LEVEL_PACK_LEVEL3 / _LEVEL4 / _LEVEL5 / _FINALE`。

## 3. 进度数据模型（localStorage: `stock-village-progress`，VERSION 变更会重置）

```
{
  version, createdAt,
  xp, streak: {current,best,lastDate,patchCards,patchWeek},
  badges: {badgeId: iso}, knowledge: {cardId: iso},
  story: { <levelId>: { started, sceneIndex, completed, completedAt, visitedHotspots:{}, choices:{} } },
  optional: { <levelId>: { reviewDone, practiceDone, practiceAnswered:{}, quizDone, quizBest, quizLast, quizAttempts, quizAnswered? } },
  wrongBook: { items: { questionId: {questionId,wrongCount,reviewCount,addedAt,lastWrongAt,mastered,masteredAt,nextReviewAt} } },
  daily: { lastDate, miniTheaterId, doneToday, choice },
  settings: { sound: true, storySpeed: 2, storyVoice: true, unlockAll: false },
  stats: { choicesAnswered, cardsUnlocked, dailyTheaters, wrongAnswers, reviewsDone, … }
}
```

- 新增关卡不需要改进度结构（engine 的 `ensureProgress/ensureLevelState/ensureOptionalState` 按 levelId 动态建状态）。
- **勋章判定是硬编码的**：`src/core/badges.js` 的 `conditions(progress)` 目前只列出已有勋章 id；新关通关勋章必须在其中加一行 `'badge-xxx': !!(story.levelN && story.levelN.completed)`，否则永远拿不到。`tests/badges.test.js` / `tests/engine.test.js` 里有旧断言（如“只通序章+第1关时只应有 2 枚勋章”）需要按新关数量更新。
- 新场景类型 `order`（第 4 关模拟下单）已实现：`engine.js` 的 `validateOrder(scene, input)` / `submitOrder(progress, level, sceneId, input, now, allBadges)`（校验委托类型、价格、板块申报数量、涨跌停、资金与预算；返回 `{ok, errors, message, type, price, quantity}` 或推进结果）；`app.js` 订单表单渲染与事件（`order-type` / `submit-order` / `[data-order-field]`）；`app.css` `.order-*` 样式；`tests/order.test.js` 覆盖 11 条边界。
- 终局纪律分：`engine.js` 的 `disciplineScore(progress, level)` 按已作答的 choice 结算，best +2 / ok +1 / risky +0，满分 = 2 × 选择数（终局 8 次抉择 → 16），返回 `{score,max,best,ok,risky,answered}`；`app.js` 的 `completeBody` 在 `level.id === 'finale'` 时渲染“.discipline-card”结算卡片；已由 `tests/engine.test.js` 单测覆盖。

## 4. 新增/开启一关的集成清单（主会话）

1. 收内容 agent 的 `content/levels/<id>.js`（或自己写），跑 `node tools/check-pack.js content/levels/<id>.js` 必须 0 错误。
2. `public/index.html` 加脚本标签（`content/index.js` 之前）。
3. 同步 `tests/content.test.js` 的硬编码快照：`cards.length`、`questions.length`、`badges.length` 与勋章 id 列表、`levels.length` 与 id 顺序、`story.future.length`、`countChoices` 断言、`story.future` 不再含已开放关卡（packs.test 也会查）。
4. `src/core/badges.js` 加新关勋章条件；更新 `tests/badges.test.js`、`tests/engine.test.js`、`tests/wrongbook.test.js` 中受影响断言（引擎测试用 `playLevel` 推进新关时，注意 explore 热点要全点、choice 要 answer 后再 advance、order 新类型若测试跑到需适配）。
5. `src/ui/app.js`：
   - 首页主线卡片默认从 `VILLAGE_LEVELS` 动态渲染；检查 `levelArt/mapArt` 之类 helper 是否按 id 写死（如 `prologue→home, level1→exchange, level2→chart`），为新关补映射（关包 `level.art` 可用 `chart` 等；探索场景 `mapArt` 用 `chartMap`/`mapBg`）。
   - 搜索硬编码旧文案：`第一版`、`序章与第 1 关`、`第 3 关` 筹备中、`第 2 关` 里程碑等（grep 全仓），更新范围说明与“下一关已开放/筹备中”判断逻辑。
   - 新场景类型（`order`）渲染、事件委托 `data-action` 分支、语音/动画 key 规则（`scene:<levelId>:<sceneId>` / `daily:<id>`）。
   - 首页/总结页 `nextFuture` 逻辑：通关后下一关若已开放应给“进入下一关”按钮而非“筹备中”。
6. `tests/server.test.js` 的静态文件白名单相关用例（新关脚本可访问）；新增 `content/levels/*` 不需要改 server（`/content/` 已在白名单）。
7. 用 `node tools/e2e.mjs --level <id>` 走完新关全流程（真实浏览器、0 console error、桌面+手机视口截图），至少覆盖：开场动画/重播/变速、全部 choice、explore 全热点、order（如有）、通关页勋章、总结幕 4 入口、错题本/图鉴联动。
8. 文档同步：`README.md`（范围、内容计数、结构、测试统计、走查记录、截图）、`DESIGN.md`（§13 交付状态、任何偏差）、`docs/FACTS.md`（新用到的规则口径）、必要时截图 `docs/screenshots/`。
9. 清理临时文件/进程（`.tmp-*`、CDP profile、自启 server/Chrome），结束前跑一次全部测试文件汇总。

## 5. 内容子 agent 边界（并行时）

- 每个内容 agent 只写 `content/levels/<id>.js`（+可选的 `docs/content/<id>-notes.md`），共享文件一律不动；事实以 `docs/FACTS.md` 为准，无依据的数字不写。
- 主会话等 `facts-research` 完成 `docs/FACTS.md` 后再派发内容任务；一次最多 3 个内容 agent（L3/L4/L5），各自文件互不重叠。
- 关包集成按 L3 → L4 → L5 → 终局 顺序由主会话逐关做，便于每次只调一套测试/文档/E2E。
- 内容包契约（字段、计数、图标表、art/角色枚举、order schema、禁用旧口径、check-pack 命令）全部在 `docs/CONTENT_SPEC.md`。

## 6. 浏览器 E2E（tools/e2e.mjs）

- 无外部依赖：Node 22+ 原生 `fetch`/`WebSocket` + Chrome DevTools Protocol。
- 用法：先起服务（如 `PORT=3000 node server.js`），再以自由权限启动 headless Chrome（`--headless=new --remote-debugging-port=<port> --user-data-dir=<工作区内路径> about:blank`），然后：
  ```powershell
  node tools/e2e.mjs --level level3 --cdp http://127.0.0.1:9333 --base http://127.0.0.1:3000 --out .e2e
  ```
  脚本会新建标签页、清空 localStorage、从首页进入指定关卡，按当前关包数据推进（story→继续/choice→选项/explore→热点→finish/order→按 hint 尝试），做完整主线 + 通关页 + 总结幕 4 入口 + 基础导航，输出 `consoleErrors`、`result.json` 与截图；退出码 1 表示有断言失败或 console error。
  若目标关未解锁，脚本会先用引擎把之前的主线关卡快速通关（不跑其总结幕/小剧场），再以真实 UI 走查目标关。
- 已验证：2026-12-22 用 `--level level2`（18 步）、`--level level3`（19 步）、`--level level4`（14 步，含模拟下单非法提交提示与合法提交）、`--level level5`（13 步）、`--level finale`（14 步）跑通：主线、通关页、总结幕 4 入口、练习（首题故意答错）、测试 100 分、错题本、每日小剧场、手机视口均通过，console errors 0、failures 0、退出码 0；终局最终成长值 1126、知识卡 53、勋章 7 枚（含 `badge-timeline`），通关页纪律分 16 / 16。
- `order` 场景：脚本按 `scene.answer` 的示例答案填写表单（非法提交用市价/未改默认值触发内联错误提示后再改合法）；若未来新增 `order` 关请提供可判分的 `answer` 或适配 `tryOrder`。语音/动画断言参考既有单测与 `tests/speech.test.js`。

## 7. 已知坑与约定

- 测试里的硬编码数量/列表是“契约快照”，加关必须一起改；`content.test.js` 还断言 2026-07-06 新规与旧口径禁现。
- 部分 UI 文案带“第一版”（范围说明），加关后要全仓 grep 同步；README/DESIGN 同。
- `src/ui/app.js` 很大，改前先 grep 路由/`data-action`/文案；`badgeTone`、`levelArt` 等映射表按 id 写死。
- 语音：浏览器无 `speechSynthesis` 或朗读失败时会降级为可视化定时；自动播放首句前有约 300ms 延迟；全局语速档位 0.5/0.75/1/1.5/2（`settings.storySpeed` 0–4），`settings.storyVoice` 默认 true。
- 规则口径以 `docs/FACTS.md` 为准（截至 2026-12）；禁止再出现 ST ±5%、13:00–15:00 连续竞价等旧口径。
- 工作区**不是 git 仓库**；改动靠文件所有权与清单管理，不要假设能 `git checkout` 恢复。
