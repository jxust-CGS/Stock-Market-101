# 《股市新手村》关卡内容契约（CONTENT_SPEC）

> 适用对象：关卡内容子 agent。主会话负责引擎、UI、测试、E2E、文档与关卡接线；你只写自己被分配的那一个关卡文件。
> 设计契约总纲见 `DESIGN.md`，规则事实基线见 `docs/FACTS.md`（如已生成；没有时以任务 brief 里的事实清单为准）。

---

## 1. 产品与故事世界观

- 产品：给金融小白的 A 股入门闯关游戏，全部在浏览器本地运行，无账号、无广告、不构成投资建议。
- 主角：**小周**，工作两年、攒下 1 万元，谨慎、爱问“为什么”。
- 配角：**阿杰**，小周的好友，热心但容易相信截图和“消息”；**王姐**，楼下奶茶店老板，在序章用开店入股类比过股票；**旁白**。
- 语气：轻松幽默、生活化，**讲到风险和亏损时收敛**，不恐吓、不煽情、不鼓动。每关结尾要回到“先看懂，再决定”的克制态度。
- 已开放关卡：
  - 序章《这 1 万块怎么放》（阿杰炫耀“内幕消息”，王姐用奶茶店入股讲股票；小周没跟风）。
  - 第 1 关《交易所一日游》（开户、板块、指数、交易时间与 2026-07-06 新规、T+1、涨跌幅、费用、红涨绿跌；小周开了模拟账户）。
  - 第 2 关《阿杰发来一张截图》（K 线四价、成交量、均线、分时图、盘口五档、支撑阻力；小周识破一张“稳赚截图”）。
  - 第 2 关结尾 teaser：“下一关：三份账本——利润表、资产负债表和现金流量表在阿杰的包里等你。”
- 角色名只能使用：`旁白`、`小周`、`阿杰`、`王姐`。

## 2. 交付物与文件所有权

- **唯一允许修改/新建的代码文件**：`content/levels/<levelId>.js`（例如 `content/levels/level3.js`）。
- 可另写一份草稿说明：`docs/content/<levelId>-notes.md`（事实使用清单、存疑点、AI 插图建议），可省略。
- **禁止改动**：`content/` 下其他文件、`content/index.js`、`src/`、`public/`、`tests/`、`tools/`、`README.md`、`DESIGN.md`、其他关卡文件。发现必须先改共享文件才能继续时，停下来在结果里报告给主会话。
- 不要启动服务器或浏览器（主会话统一做集成与浏览器走查）；不要新增依赖。
- 文件编码 UTF-8，无 BOM，行尾与仓库现有文件一致。代码用 IIFE + 单引号风格，缩进 2 空格。

## 3. 关卡包文件模板（UMD，必须逐字保留导出名）

`level3.js` 对应全局名 `VILLAGE_LEVEL_PACK_LEVEL3`；`level4.js`→`VILLAGE_LEVEL_PACK_LEVEL4`；`level5.js`→`VILLAGE_LEVEL_PACK_LEVEL5`；`finale.js`→`VILLAGE_LEVEL_PACK_FINALE`。

```js
/* 股市新手村 · 第 3 关内容包《三份账本》
 * 关卡包契约见 docs/CONTENT_SPEC.md。
 */
(function (root) {
  'use strict';

  var PACK = {
    level: { /* 见 §4 */ },
    cards: [ /* 见 §6 */ ],
    questions: [ /* 见 §7 */ ],
    badge: { /* 见 §8 */ },
    // 可选：theaters: [ /* 同 content/mini-theaters.js 结构，第一版不要求 */ ],
    // 可选（仅终局）：imagePrompt: '英文插图方向提示'（主会话据此生成主视觉）
  };

  root.VILLAGE_LEVEL_PACK_LEVEL3 = PACK;
  if (typeof module === 'object' && module.exports) module.exports = PACK;
})(typeof globalThis !== 'undefined' ? globalThis : this);
```

## 4. `level` 对象

```js
{
  id: 'level3',            // 必填：level3 / level4 / level5 / finale（与文件名一致）
  order: 3,                // 必填：3 / 4 / 5 / 6
  chapter: '主线',
  shortTitle: '第 3 关',
  title: '三份账本',        // 沿用 DESIGN 蓝图标题，或经主会话同意后微调
  subtitle: '一句话副标题（≤16 字）',
  goal: '本关学习目标（一句话）',
  badgeId: 'badge-ledger', // 必须等于本包 badge.id
  completeXp: 50,
  art: 'chart',            // 关卡主视觉场景键，只能取 §5 的 art 枚举
  scenes: [ /* §5 */ ],
  knowledgeCardIds: [ /* 本关 8–10 张卡 id，必须与 cards 完全一致 */ ],
  optional: {
    reviewCardIds: [ /* 必须等于 knowledgeCardIds 集合 */ ],
    practiceQuestionIds: [ /* 7–8 题，q<order>-p1… */ ],
    quizQuestionIds: [ /* 正好 5 题，q<order>-q1… */ ]
  },
  teaser: '下一关：<下一关标题>——<一句话钩子>。' // 最后一关写收束语
}
```

- 场景顺序即玩家体验顺序：第一幕建议 `story` 开场，结尾 `story` 收束；`explore` 0–1 个；第 4 关额外 1–2 个 `order` 场景（见 §5.4）。
- 场景总数建议 10–14 幕；`choice` 6–9 个（建议 8 个）；`story` ≥ 3 个。
- 场景 id 用 `l<order>-<数字>`，例如 `l3-1`、`l4-explore`、`l5-8`；全包唯一。
- 所有 id（卡片 `k<order>-*`、题 `q<order>-p<n>`/`q<order>-q<n>`、场景、热点、选项）必须全库唯一。

## 5. 场景（scene）类型

### 5.1 `story`（剧情/旁白，无选项）

```js
{
  id: 'l3-1', type: 'story',
  setting: '周一午休 · 奶茶店',   // 时间+地点，显示在画面左上角
  art: 'shop',                    // 只能取 art 枚举
  lines: [
    { speaker: '旁白', text: '……' },
    { speaker: '阿杰', text: '……' }
  ]
}
```

- 2–4 行台词；每行建议 ≤60 字（绝对硬限 80 字，超过会告警）。旁白可用全句；角色台词口语化，可带“？”和语气词，但不要网络烂梗。
- 可用 `art` 枚举（现有插画场景）：`home`（户外/新手村）、`room`（夜晚出租屋）、`shop`（奶茶店）、`exchange`（营业部/交易大厅）、`chart`（行情大盘）、`chartMap`（K 线探索地图背景）、`ledgerMap`（三份账本体检单地图背景）、`mapBg`（通用地图）。**不要发明新的 art 名称**。

### 5.2 `choice`（决策剧场，核心玩法）

```js
{
  id: 'l3-3', type: 'choice',
  setting: '周一午休 · 奶茶店',
  art: 'shop',
  prompt: '利润表上写着“净利润 1000 万”，小周最先该看什么？',
  cardId: 'k3-income',   // 必须属于本关 knowledgeCardIds
  xp: 10,
  options: [
    { id: 'a', text: '先看扣掉非经常性损益后还剩多少', quality: 'best',
      outcome: '对。先分清“靠主业赚的”和“卖房卖了赚的”，利润才耐看。' },
    { id: 'b', text: '净利润越高越值得买', quality: 'risky',
      outcome: '只看净利润容易被一次性收益晃到眼睛。' },
    { id: 'c', text: '看不懂就算了，反正有消息', quality: 'ok',
      outcome: '消息会过期，账本不会。留下这个疑问，继续看下去。' }
  ]
}
```

- `options` 2–4 个（建议 3 个），**有且仅有 1 个 `quality: 'best'`**；其余可为 `ok` 或 `risky`。
- 每个选项 `outcome` 必须给出“为什么”，不能只写“答错了”；选项文案建议 ≤40 字（告警阈值 60 字），`outcome` ≤120 字。
- 无论选什么都能继续（无失败结局），不要羞辱玩家（“你太蠢了”之类禁用）。
- 每个 `choice` 的 `cardId` 会在该幕解锁知识卡（+2 成长值），所以 **每个 `choice` 的 cardId 尽量不同**，且建议每张卡至少被一个 `choice` 或 `explore` 热点引用（不要漏卡）。

### 5.3 `explore`（探索/找茬地图，可选，0–1 个）

```js
{
  id: 'l3-explore', type: 'explore',
  setting: '下午 · 奶茶店',
  art: 'shop',
  title: '三份账本找茬',
  intro: '把阿杰那份“漂亮年报”里的 7 个疑点逐一点开。',
  mapArt: 'chartMap',   // 可选：探索地图底图（chartMap / ledgerMap / mapBg；不写则用 chartMap）
  hotspots: [
    { id: 'h1', label: '应收账款', hint: '钱还没收到？', icon: 'receipt', x: 22, y: 38, cardId: 'k3-receivable' }
  ]
}
```

- 热点 5–8 个（建议 6–7 个），坐标 `x`/`y` 为 0–100 的百分比，**手动保证彼此不重叠、不贴边**（x 建议 12–88，y 建议 15–80）。
- 每个热点 `cardId` 必须属于本关知识卡；点击解锁卡片并标记已访问，全部访问后才能继续下一幕。
- `icon` 只取图标表（§9）。`title`、`intro` 面向玩家；`hint` 是热点旁的小标签（≤10 字）。

### 5.4 `order`（模拟下单，仅第 4 关允许 1–2 个）

> 引擎/UI 的 order 场景适配由主会话实现，你按本 schema 把数据写对即可。**只允许第 4 关使用。**

```js
{
  id: 'l4-6', type: 'order',
  title: '帮小周下第一单',
  setting: '周二上午 · 出租屋',
  prompt: '小周看好的“示例公司”（仅教学示例，非真实股票代码）现价 10.00 元，他只想在 9.90 元以下买 100 股。',
  cardId: 'k4-limit',    // 必须属于本关知识卡
  xp: 10,
  account: { cash: 10000 },              // 可用资金（元）
  stock: { name: '阿杰奶茶（示例）', board: 'main' }, // board 只能 main / gem / star / bse
  quote: {
    last: 10.0, ask1: 10.01, prevClose: 10.0,
    limitUp: 11.0, limitDown: 9.0        // 必须与板块涨跌幅规则一致（主板 ±10%，创业板/科创板 ±20%，北交所 ±30%，含 ST 按现行规则）
  },
  order: { side: 'buy', defaultType: 'market', defaultPrice: 10.01, defaultQuantity: 500 }, // 默认选择故意设错，引导玩家改对
  success: '限价 9.90 元买入 100 股：价格没到就一直挂着，成交价不会高于 9.90 元。', // 答对/下单成功后的讲解
  hint: '提示：先想清楚“最多愿意出多少钱”和“一次最少买多少股”，再改默认选项。'
}
```

- `side` 第一版只支持 `'buy'`；`order.defaultType` ∈ `'limit' | 'market'`；`defaultPrice` 正数（按价格最小变动单位 0.01 取整）；`defaultQuantity` 为正整数。
- 默认值应是错的（例如默认市价、默认数量不合规或超预算、默认价格追高），正确答案是数据上的唯一组合（限价 + 合规数量 + 不超预算；价格不高于 `quote.last` 的合理限价区间内，由你在 `success` 里解释清楚）。注意数量合规：主板/创业板 100 股整数倍；科创板 ≥200 股且 1 股递增；北交所 ≥100 股且 1 股递增；资金不足就是错误示范。
- 每个 order 场景都要给出可读的 `hint`；不要在题干里直接泄露答案。

## 6. 知识卡 `cards[]`（每关 8–10 张，建议 8 张）

```js
{
  id: 'k3-income',
  title: '利润表：公司赚了多少',      // ≤14 字
  body: '一段时间内收入减费用后的结果，看主业赚不赚钱，也看利润能不能变成现金。', // 硬限 ≤80 字
  detail: '80–160 字的展开说明：关键概念、易错点、生活化类比。涉及规则要给生效日期与适用范围；涉及口径要给截至时间。',
  tags: ['第3关', '财务报表'],        // 第一项固定 '第3关'（按实际关），其余 1–2 个主题标签
  icon: 'receipt',                    // 只能取 §9 图标表
  asOf: '2026-12',
  source: '企业会计准则——基本准则；交易所投资者教育材料'
}
```

- 每张卡必须有 `asOf`（统一 `'2026-12'`，若引用 2026-07-06 新规等请在 detail 中写生效日）与 `source`（可核查来源，优先官方：证监会、交易所、中证投资者服务中心、财政部/会计准则、国家统计局；不要写“百度百科”“某券商研报”）。
- 数值/规则必须与 `docs/FACTS.md` 或主会话给出的事实清单一致；**不能凭印象写具体数字**。不确定的规则改为定性表述（“按现行规则”），并在 notes 中标注待核。
- 不推荐任何具体股票、基金、理财产品；不预测涨跌；不承诺收益；不出现“稳赚”“必涨”作为正面建议。
- 虚构公司/人物只能作为教学示例，并在正文或 `title` 标注“（示例）”；不要用真实上市公司做负面案例。

## 7. 题库 `questions[]`

题 id：练习 `q<order>-p1…`（7–8 题，建议 7），测试 `q<order>-q1…`（正好 5 题）。每题结构：

```js
{
  id: 'q3-p1',
  type: 'single',            // single / multi / boolean / order / match
  prompt: '……',
  options: [{ id: 'a', text: '……' }, { id: 'b', text: '……' }, { id: 'c', text: '……' }],
  answer: 'b',               // single：选项 id 字符串
  explain: '……',             // 必须解释为什么，不要只报答案
  tags: ['第3关', '利润表'],
  difficulty: 1              // 1 入门 / 2 进阶 / 3 挑战
}
```

| 题型 | 额外字段 | answer 形态 |
|---|---|---|
| `single` | `options` 2–4 个，id 唯一 | 一个选项 id 字符串 |
| `multi` | `options` 3–5 个，id 唯一 | 选项 id 数组（≥1 个，无重复，顺序无关） |
| `boolean` | 无 | `true` / `false` |
| `order` | `items: [{id, text}, …]` 2–5 个 | 正确顺序的 item id 数组（必须包含且仅包含全部 items） |
| `match` | `left: [{id, text}]`、`right: [{id, text}]`；两侧 id 各自唯一 | `{ [leftId]: rightId, … }`，键覆盖全部 left，值必须在 right 中 |

- 所有题目必须 `prompt`（≤80 字）与 `explain`（建议 60–140 字，≤200 字），并带 `tags`（第一项 `'第3关'` 之类）与 `difficulty`（1–3）。
- 练习覆盖知识卡主干，测试混合难度且至少有 1 道需要综合判断；避免四个选项全是同一意思、避免“以上都对/都不对”式偷懒选项；选项长度尽量均衡。
- 计分口径（引擎实现，供你编写时知悉）：练习首轮完成 +15；测试只按“相对历史最佳分的提升”按每 10% 加 10 成长值；做错题会进错题本。题干/解析不要承诺具体成长值。
- 每题答案必须唯一且无歧义；解析里引用规则口径要与 `docs/FACTS.md` 一致（例如 ST 涨跌幅、交易时间、申报数量）。
- **禁用旧口径**（测试会断言）：`ST 股票 ±5%`、`ST 通常 ±5%`、`ST 股票通常 ±5%`、`沪深主板 ST 股票通常 ±5%`、`13:00–15:00 连续竞价`、`13:00–15:00 是连续竞价`。涉及涨跌幅、交易时间、ST 时按 `docs/FACTS.md` 现行口径。

## 8. 通关勋章 `badge`（每关 1 枚）

```js
{
  id: 'badge-ledger',
  name: '账本侦探',
  category: '知识',     // 知识 / 纪律 / 心态（与现有勋章风格一致）
  rarity: '稀有',       // 普通 / 稀有
  condition: '完成第 3 关主线',
  desc: '三份报表、四个指标——你开始用数字而不是消息看公司。', // 面向玩家的一句话，≤40 字
  icon: 'receipt',
  order: 6              // 现有 5 枚截至 order 5，新关按 6、7、8…（终局 9）顺延
}
```

- 勋章是否达成由主会话在 `src/core/badges.js` 实现（完成本关主线即解锁），你只需写好定义并保证 `level.badgeId === badge.id`。
- 图标可复用 §9 现有图标，不新增图标名（如需新图标，在 notes 里写明，主会话补图）。

## 9. 图标表（icon 只能取以下之一）

`coin, trend, shield, sprout, map, chart, candle, clock, door, receipt, palette, stack, flame, basket, gift, alert, anchor, repair, spark, lock, check, cross, info, book, trophy, calendar, home, soundOn, soundOff, theater, play, replay, back, forward, moon, star`

## 10. 数值与成长值口径（写内容时知悉，不必在文案里承诺）

- 解锁任意知识卡 +2（选择题的 cardId、探索热点各一次）；`choice` 场景答完即得 `xp`（统一写 10，不因选项质量扣分）；通关主线 +`completeXp`（统一 50）；总结幕可选：复盘首次 +5、练习首次完成 +15、测试每提高 10% +10、错题本答对 +5；每日小剧场 +20（若写 `theaters`）。
- 段位：村民 0 / 学徒 100 / 操盘手 250 / 风控官 500 / 独立判断 900。

## 11. 自检与验收（提交前必做）

1. 运行：`node tools/check-pack.js content/levels/<你的文件>.js`，必须 **错误 0**（提醒尽量清掉）。它会校验：导出名、level/badge/card/question/scene 字段、计数、id 前缀与唯一、答案结构、图标/角色/art 枚举、question 引用一致性、body ≤80 字、旧口径禁现、order schema。
2. 运行载入自检：`node -e "const p=require('./content/levels/<id>.js'); console.log(p.level.id, p.cards.length, p.questions.length, p.level.scenes.length)"`，必须正常输出（不能依赖浏览器全局）。
3. 逐题自答一遍：把每道题当考生做，确认 **答案唯一、选项没有两个都对的模糊情况**；把每个 `choice` 的 options 检查一遍 `best` 恰好 1 个。
4. 连续性检查：开场衔接上一关 teaser；结尾 `teaser` 指向下一关（见 §13 给定文案）；主角动机合理（小周谨慎、阿杰容易上头、王姐用开店类比）。
5. 事实检查：所有规则/数字/日期在 `docs/FACTS.md`（或 brief 事实清单）里能找到依据；没有依据的改成定性表述并在 notes 标注。
6. 字数与可读性：卡片 body ≤80 字；台词 ≤80 字（建议 ≤60）；选项 ≤60 字（建议 ≤40）；中文全角标点、数字与单位统一（`±10%`、`T+1`、`15:05–15:30` 用连接号 `–`）。
7. **不要运行**浏览器、服务器，也不要修改共享文件；你只需报告结果。

## 12. 禁止清单

- 改动分配给自己的文件之外的文件；新增第三方依赖；发明新的 `art` 场景名、角色名、图标名。
- 旧规则口径（ST ±5% 等，见 §7）；未核实的具体数字（佣金比例写成“通常”、不同券商自定）。
- 具体的荐股/基金/理财产品推荐、收益承诺、择时预测；用真实公司做负面案例。
- 低俗/歧视/恐吓/羞辱玩家的文案；“你太笨了”“不买就穷一辈子”之类。
- 直接复制现有题目的题干只改一两个字（避免重复）；大段 Markdown 语法（内容为纯文本，换行用 `\n` 仅在 detail 必要时使用，建议不用）。

## 13. 各关主题与衔接（以 DESIGN 蓝图为准）

| 关卡 | 标题 | 主题范围 | 衔接/teaser | 建议勋章 |
|---|---|---|---|---|
| 第 3 关 | 三份账本 | 利润表、资产负债表、现金流量表；PE / PB / ROE / 股息率；行业与竞争（定性）；常见财务陷阱（应收、存货、非经常性损益、现金流与利润背离、商誉等）；多指标一起看 | 接第 2 关 teaser“三份账本”；teaser 指向第 4 关《按下买入键》：“下一关：按下买入键——小周第一次自己下单，先搞懂限价、市价和仓位。” | `badge-ledger` 账本侦探（稀有，知识，icon `receipt`，order 6） |
| 第 4 关 | 按下买入键 | 限价/市价与申报规则（含现行主板/创业板/科创板/北交所数量单位）、仓位管理、止损止盈、分散、风险承受能力、杠杆/融资融券门槛与风险；1–2 个 `order` 模拟下单；含“2026-12 现行规则” | 接第 3 关 teaser；teaser 指向第 5 关《股灾那一夜》：“下一关：股灾那一夜——当群里都在喊‘这次不一样’，小周还能守住自己的纪律吗？” | `badge-order` 下单有度（稀有，知识/纪律，icon `anchor` 或 `shield`，order 7） |
| 第 5 关 | 股灾那一夜 | 追涨杀跌、损失厌恶、羊群效应、锚定、过度自信、禀赋效应等行为偏差；市场下跌时的心态；常见骗局（荐股群、杀猪盘、“内幕消息”、稳赚截图、代客理财）；分散与长期纪律的再强调（不重复第 4 关交易规则细节） | 接第 4 关 teaser；teaser 指向终局《时间机器》：“终局：时间机器——回到一段真实的历史行情，在不知道结局时做判断。” | `badge-calm` 情绪掌舵（稀有，心态，icon `flame` 或 `shield`，order 8） |
| 终局 | 时间机器 | 综合运用、虚拟账户回放、按纪律分结算 | 主会话另行派发（需先定历史数据与回放机制） | 主会话定 |

> 关卡标题、勋章 id/名称可在你提交时提出微调建议，由主会话统一裁定；未裁定前按上表执行。

## 14. 完成后的回报格式

请在最终回复中给出：
- 写入的文件路径与阶段统计（卡片/题/场景/决策/探索/order 各多少）；
- `node tools/check-pack.js` 的最后一行结果（错误/提醒数）；
- 使用到的事实与来源要点（版块/规则/日期），以及你在 `docs/FACTS.md` 之外补充查证的点；
- 任何待主会话接线或决定的事项（例如新图标、标题调整、需要引擎支持的行为）；
- 仍未解决的疑问或风险（如有）。
