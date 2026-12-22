/* 股市新手村 · 题库（结构化学段：单选 / 多选 / 判断 / 排序 / 配对 / 情景）
 * 题型说明：
 *   single  options:[{id,text}]  answer:'a'
 *   multi   options:[{id,text}]  answer:['a','c']
 *   boolean                       answer:true / false
 *   order   items:[{id,text}]（展示顺序）  answer:['id',...]（正确顺序）
 *   match   left:[{id,text}]  right:[{id,text}]  answer:{ leftId: rightId, ... }
 * 情景题 = prompt 带场景描述的 single / multi / boolean 等。
 */
(function (root) {
  var questions = [
    /* ---------------- 序章 · 这 1 万块怎么放 ---------------- */
    {
      id: 'q0-p1',
      type: 'single',
      prompt: '股票的本质是什么？',
      options: [
        { id: 'a', text: '公司所有权的一小份' },
        { id: 'b', text: '公司向你的借款，到期还本付息' },
        { id: 'c', text: '一种保本保息的理财产品' }
      ],
      answer: 'a',
      explain: '股票代表公司所有权的一部分。公司经营得好，股东可能获得分红与价值提升；经营不好也要一起承担风险，没有保本承诺。',
      tags: ['序章', '基础认知'],
      difficulty: 1
    },
    {
      id: 'q0-p2',
      type: 'boolean',
      prompt: '判断：只要公司今年赚钱，它的股价今天就一定会上涨。',
      answer: false,
      explain: '错。股价短期受市场情绪、资金、预期等影响，不保证当天跟利润同步；长期才更贴近公司真正值多少钱。',
      tags: ['序章', '收益来源'],
      difficulty: 1
    },
    {
      id: 'q0-p3',
      type: 'multi',
      prompt: '股票投资的长期回报，通常可能来自以下哪些？（多选）',
      options: [
        { id: 'a', text: '公司分红' },
        { id: 'b', text: '股份转让的价差' },
        { id: 'c', text: '交易所承诺的保本保息' },
        { id: 'd', text: '公司盈利增长带来的价值提升' }
      ],
      answer: ['a', 'b', 'd'],
      explain: '长期回报主要来自分红、公司价值增长带来的股价提升，以及股份转手时的价差。没有任何机构承诺保本保息。',
      tags: ['序章', '收益来源'],
      difficulty: 2
    },
    {
      id: 'q0-p4',
      type: 'single',
      prompt: '情景：小周以 100 元买入，股价跌到 50 元后想回本。需要上涨多少？',
      options: [
        { id: 'a', text: '50%' },
        { id: 'b', text: '100%' },
        { id: 'c', text: '200%' }
      ],
      answer: 'b',
      explain: '从 50 元回到 100 元需要上涨 100%。先跌 50% 只需跌一半，回本却要翻倍，这就是“先看风险”的原因。',
      tags: ['序章', '风险意识'],
      difficulty: 2
    },
    {
      id: 'q0-p5',
      type: 'order',
      prompt: '排序：把下面三步排成“先看风险、再看价值、最后下单”的合理顺序。',
      items: [
        { id: 's2', text: '再研究公司值不值这个价' },
        { id: 's3', text: '最后决定买多少、什么时候买' },
        { id: 's1', text: '先判断自己能承受多大亏损' }
      ],
      answer: ['s1', 's2', 's3'],
      explain: '顺序是：先判断风险承受能力 → 再研究公司价值 → 最后才决定仓位和买点。顺序反了，容易先被“翻倍”带跑。',
      tags: ['序章', '风险意识'],
      difficulty: 2
    },
    {
      id: 'q0-p6',
      type: 'match',
      prompt: '配对：把概念和它的含义连起来。',
      left: [
        { id: 'stock', text: '股票' },
        { id: 'dividend', text: '分红' },
        { id: 'compound', text: '复利' }
      ],
      right: [
        { id: 'r-profit', text: '公司把利润分给股东' },
        { id: 'r-own', text: '公司所有权的一小份' },
        { id: 'r-interest', text: '收益也继续产生收益' }
      ],
      answer: { stock: 'r-own', dividend: 'r-profit', compound: 'r-interest' },
      explain: '股票是所有权，分红是利润分享，复利是收益再产生收益。三者说的不是同一件事。',
      tags: ['序章', '基础认知'],
      difficulty: 1
    },
    {
      id: 'q0-q1',
      type: 'single',
      prompt: '阿杰在群里说“内幕消息，这只票稳翻倍”，小周最应该先做什么？',
      options: [
        { id: 'a', text: '先弄清这只股票是什么、风险在哪，不凭消息全仓' },
        { id: 'b', text: '立刻把 1 万块全部买入' },
        { id: 'c', text: '借钱加仓，赚了再还' }
      ],
      answer: 'a',
      explain: '“稳赚、翻倍、内幕”都是高风险信号。先弄懂产品与风险，再用闲钱做决策；不要借钱投资。',
      tags: ['序章', '风险意识'],
      difficulty: 1
    },
    {
      id: 'q0-q2',
      type: 'boolean',
      prompt: '判断：股票没有保本承诺；公司经营不好时，股东要承担相应风险。',
      answer: true,
      explain: '对。股东是公司的所有者之一，收益不封顶，亏损也没有保底。理解这一点，才算真正理解股票。',
      tags: ['序章', '风险意识'],
      difficulty: 1
    },
    {
      id: 'q0-q3',
      type: 'single',
      prompt: '每月存 500 元，按年化 6% 复利估算，10 年总本金 6 万元，大约会变成多少？',
      options: [
        { id: 'a', text: '约 8.2 万元' },
        { id: 'b', text: '约 6 万元' },
        { id: 'c', text: '约 12 万元' }
      ],
      answer: 'a',
      explain: '本金 6 万元，按 6% 年化、每月投入的复利估算约 8.19 万元。这是教学示例，不代表真实收益，也不保证盈利。',
      tags: ['序章', '复利'],
      difficulty: 2
    },
    {
      id: 'q0-q4',
      type: 'multi',
      prompt: '以下哪些属于“先看风险”的做法？（多选）',
      options: [
        { id: 'a', text: '只用短期内不用的闲钱投资' },
        { id: 'b', text: '先想清楚自己能承受多大亏损' },
        { id: 'c', text: '把下个月房租也押进去' },
        { id: 'd', text: '不把全部资金放在同一家公司或行业' }
      ],
      answer: ['a', 'b', 'd'],
      explain: '闲钱投资、评估承受能力、适度分散都是先看风险；押上生活费会让你在下跌时被迫卖出，是典型的高风险行为。',
      tags: ['序章', '风险意识'],
      difficulty: 1
    },

    /* ---------------- 第 1 关 · 交易所一日游 ---------------- */
    {
      id: 'q1-p1',
      type: 'single',
      prompt: '科创板股票的代码通常以哪个数字开头？',
      options: [
        { id: 'a', text: '688' },
        { id: 'b', text: '300' },
        { id: 'c', text: '000' }
      ],
      answer: 'a',
      explain: '科创板代码以 688 开头；创业板常见 300、301 开头；000 / 001 等开头通常是深市主板。沪市主板常见 60 开头。',
      tags: ['第1关', '板块'],
      difficulty: 1
    },
    {
      id: 'q1-p2',
      type: 'single',
      prompt: 'A 股上午的连续竞价时间是？',
      options: [
        { id: 'a', text: '9:30–11:30' },
        { id: 'b', text: '9:15–9:25' },
        { id: 'c', text: '13:00–15:00' }
      ],
      answer: 'a',
      explain: '9:15–9:25 是开盘集合竞价，9:30–11:30 与 13:00–14:57 是连续竞价时段，14:57–15:00 为收盘集合竞价；15:05–15:30 还有盘后固定价格交易（沪深 A 股及 ETF）。',
      tags: ['第1关', '交易时间'],
      difficulty: 1
    },
    {
      id: 'q1-p3',
      type: 'boolean',
      prompt: '判断：A 股股票今天买入，今天就可以卖出。',
      answer: false,
      explain: '错。A 股股票实行 T+1，今天买入最早下一个交易日才能卖出。卖出后的资金规则以券商与交易所规定为准。',
      tags: ['第1关', 'T+1'],
      difficulty: 1
    },
    {
      id: 'q1-p4',
      type: 'single',
      prompt: '沪深主板股票的单日涨跌幅限制通常是？',
      options: [
        { id: 'a', text: '±10%' },
        { id: 'b', text: '±20%' },
        { id: 'c', text: '±5%' }
      ],
      answer: 'a',
      explain: '沪深主板股票（含 ST、*ST）通常为 ±10%；创业板、科创板 ±20%；北交所 ±30%。新股上市初期等特殊情形以交易所公告为准。',
      tags: ['第1关', '涨跌幅'],
      difficulty: 1
    },
    {
      id: 'q1-p5',
      type: 'multi',
      prompt: '买卖 A 股股票，通常可能涉及以下哪些费用？（多选）',
      options: [
        { id: 'a', text: '券商佣金' },
        { id: 'b', text: '印花税' },
        { id: 'c', text: '过户费' },
        { id: 'd', text: '交易所收取的“学费”' }
      ],
      answer: ['a', 'b', 'c'],
      explain: '常见费用是佣金（券商收）、印花税（目前仅卖出单边 0.05%）和过户费（0.001%，双向）。费率以官方及券商最新标准为准。',
      tags: ['第1关', '交易费用'],
      difficulty: 2
    },
    {
      id: 'q1-p6',
      type: 'order',
      prompt: '排序：把 A 股一个交易日的时段按先后顺序排列。',
      items: [
        { id: 't3', text: '13:00–14:57 下午连续竞价' },
        { id: 't1', text: '9:15–9:25 开盘集合竞价' },
        { id: 't2', text: '9:30–11:30 上午连续竞价' }
      ],
      answer: ['t1', 't2', 't3'],
      explain: '一天的顺序：开盘集合竞价 → 上午连续竞价 → 下午连续竞价（14:57–15:00 为收盘集合竞价；15:05–15:30 为盘后固定价格交易）。',
      tags: ['第1关', '交易时间'],
      difficulty: 2
    },
    {
      id: 'q1-p7',
      type: 'match',
      prompt: '配对：把板块和它常见的代码前缀连起来。',
      left: [
        { id: 'sh-main', text: '沪市主板' },
        { id: 'sz-main', text: '深市主板' },
        { id: 'chinext', text: '创业板' },
        { id: 'star', text: '科创板' }
      ],
      right: [
        { id: 'r-300', text: '300 / 301' },
        { id: 'r-688', text: '688' },
        { id: 'r-60', text: '60' },
        { id: 'r-00', text: '00' }
      ],
      answer: { 'sh-main': 'r-60', 'sz-main': 'r-00', chinext: 'r-300', star: 'r-688' },
      explain: '沪市主板常见 60 开头，深市主板常见 00 开头，创业板常见 300、301 开头，科创板 688 开头，北交所常见 4、8、92 开头。',
      tags: ['第1关', '板块'],
      difficulty: 2
    },
    {
      id: 'q1-q1',
      type: 'single',
      prompt: '个人投资者想开通创业板交易权限，通常需要满足什么条件？',
      options: [
        { id: 'a', text: '前 20 个交易日日均 10 万元资产 + 24 个月证券交易经验' },
        { id: 'b', text: '前 20 个交易日日均 50 万元资产 + 24 个月证券交易经验' },
        { id: 'c', text: '没有资产与经验门槛' }
      ],
      answer: 'a',
      explain: '按现行规则，创业板通常要求申请开通前 20 个交易日日均资产不低于 10 万元 + 24 个月交易经验；科创板与北交所通常要求日均不低于 50 万元 + 24 个月。具体以交易所与券商最新规定为准。',
      tags: ['第1关', '板块'],
      difficulty: 2
    },
    {
      id: 'q1-q2',
      type: 'single',
      prompt: '在 A 股常用的行情界面里，红色通常表示？',
      options: [
        { id: 'a', text: '股票价格较前收盘上涨' },
        { id: 'b', text: '股票价格较前收盘下跌' },
        { id: 'c', text: '股票全天停牌' }
      ],
      answer: 'a',
      explain: 'A 股行情通常“红涨绿跌”：红色表示上涨，绿色表示下跌。不同市场习惯可能不同，最终以涨跌幅数字为准。',
      tags: ['第1关', '行情常识'],
      difficulty: 1
    },
    {
      id: 'q1-q3',
      type: 'boolean',
      prompt: '判断：沪深主板买入股票，通常以 100 股（1 手）的整数倍申报。',
      answer: true,
      explain: '对。沪深主板买入须为 100 股整数倍；科创板买入 200 股起、可按 1 股递增；北交所 100 股起、可按 1 股递增。',
      tags: ['第1关', '申报数量'],
      difficulty: 1
    },
    {
      id: 'q1-q4',
      type: 'single',
      prompt: '情景：小周 10:30 买入某主板股票，当天 14:40 想卖出。下列说法正确的是？',
      options: [
        { id: 'a', text: '不能卖，A 股股票 T+1，最早下一个交易日才能卖出' },
        { id: 'b', text: '能卖，下午收盘前随时可以卖' },
        { id: 'c', text: '只要股票涨停就能当天卖' }
      ],
      answer: 'a',
      explain: 'A 股股票实行 T+1：今天买入的股票最早下一个交易日才能卖出，涨停也不能改变交易制度。',
      tags: ['第1关', 'T+1'],
      difficulty: 2
    },
    {
      id: 'q1-q5',
      type: 'multi',
      prompt: '关于涨跌幅限制，下列说法正确的有哪些？（多选）',
      options: [
        { id: 'a', text: '创业板股票通常 ±20%' },
        { id: 'b', text: '科创板股票通常 ±20%' },
        { id: 'c', text: '沪深主板 ST 股票通常 ±10%' },
        { id: 'd', text: '所有 A 股股票都是 ±10%' }
      ],
      answer: ['a', 'b', 'c'],
      explain: '沪深主板股票（含 ST、*ST）±10%、创业板与科创板 ±20%、北交所 ±30%。新股上市初期等特殊情形以交易所公告为准，不能一概而论。',
      tags: ['第1关', '涨跌幅'],
      difficulty: 2
    },
    {
      id: 'q2-p1',
      type: 'single',
      prompt: 'K 线的“实体”主要记录哪两个价格？',
      options: [
        { id: 'a', text: '开盘价与收盘价' },
        { id: 'b', text: '最高价与最低价' },
        { id: 'c', text: '成交量与成交额' }
      ],
      answer: 'a',
      explain: '实体是开盘价与收盘价之间的区间；最高价与最低价分别由上下影线的端点标出。',
      tags: ['第2关', 'K线'],
      difficulty: 1
    },
    {
      id: 'q2-p2',
      type: 'single',
      prompt: '某根日 K 线显示：开盘 10 元、收盘 10.6 元、最高 10.8 元、最低 9.8 元。下列说法正确的是？',
      options: [
        { id: 'a', text: '当天最高价是 10.8 元' },
        { id: 'b', text: '当天最低价是 10 元' },
        { id: 'c', text: '当天收盘价高于最高价' }
      ],
      answer: 'a',
      explain: '最高价和最低价由影线端点标出，开盘价与收盘价只决定实体。该 K 线收盘 10.6 元低于最高 10.8 元，最低 9.8 元低于开盘 10 元。',
      tags: ['第2关', 'K线'],
      difficulty: 2
    },
    {
      id: 'q2-p3',
      type: 'boolean',
      prompt: '“放量上涨”说明第二天一定会继续上涨。',
      answer: false,
      explain: '成交量只反映交易活跃程度，不能单独预测方向。放量之后既可能继续涨，也可能在高位换手后回落，需结合价格位置与基本面判断。',
      tags: ['第2关', '量价'],
      difficulty: 1
    },
    {
      id: 'q2-p4',
      type: 'multi',
      prompt: '看分时图时，哪些信息值得关注？（多选）',
      options: [
        { id: 'a', text: '当天开盘后的强弱与盘中波动' },
        { id: 'b', text: '价格线与均价线的相对位置' },
        { id: 'c', text: '公司过去 5 年的盈利能力' },
        { id: 'd', text: '成交量是否同步放大' }
      ],
      answer: ['a', 'b', 'd'],
      explain: '分时图反映当天的价格与成交情况（A、B、D）；公司长期盈利能力来自财报，不是分时图能呈现的。',
      tags: ['第2关', '分时'],
      difficulty: 2
    },
    {
      id: 'q2-p5',
      type: 'single',
      prompt: 'MA20 指的是什么？',
      options: [
        { id: 'a', text: '最近 20 个交易日收盘价的平均值' },
        { id: 'b', text: '未来 20 天的预测价格' },
        { id: 'c', text: '20 家公司的平均股价' }
      ],
      answer: 'a',
      explain: 'MA20 是 20 日均线，即最近 20 个交易日收盘价的平均值，属于滞后指标，只能辅助观察趋势。',
      tags: ['第2关', '均线'],
      difficulty: 1
    },
    {
      id: 'q2-p6',
      type: 'order',
      prompt: '把“看懂一张行情图”的三步按合理顺序排列。',
      items: [
        { id: 'plan', text: '最后问自己：买入理由是什么？止损放在哪？' },
        { id: 'recent', text: '再看最近的 K 线与成交量变化' },
        { id: 'long', text: '先看长期走势，确认它现在处于什么位置' }
      ],
      answer: ['long', 'recent', 'plan'],
      explain: '先看长期位置，再看近期 K 线与成交量，最后回到自己的计划；反过来只盯一根 K 线，容易被截图片段带着走。',
      tags: ['第2关', '方法'],
      difficulty: 2
    },
    {
      id: 'q2-p7',
      type: 'match',
      prompt: '把盘口术语与含义配对。',
      left: [
        { id: 'bid1', text: '买一' },
        { id: 'ask1', text: '卖一' },
        { id: 'depth', text: '五档' }
      ],
      right: [
        { id: 'a', text: '当前申报买入价最高的一档' },
        { id: 'b', text: '当前申报卖出价最低的一档' },
        { id: 'c', text: '买卖各五个申报档位' }
      ],
      answer: { bid1: 'a', ask1: 'b', depth: 'c' },
      explain: '盘口五档是当下的申报挂单，可以撤单，不等于真实成交，也不能保证价格方向。',
      tags: ['第2关', '盘口'],
      difficulty: 2
    },
    {
      id: 'q2-q1',
      type: 'single',
      prompt: '关于“红涨绿跌”，下列说法正确的是？',
      options: [
        { id: 'a', text: 'A 股常用红色表示收盘高于开盘，但颜色不代表未来涨跌' },
        { id: 'b', text: '红色说明公司一定盈利，绿色说明一定亏损' },
        { id: 'c', text: '只要出现绿色，就说明可以抄底' }
      ],
      answer: 'a',
      explain: '红绿只描述当根 K 线的开盘与收盘关系；不同软件或市场配色也可能相反，投资判断要回到价格、成交与基本面。',
      tags: ['第2关', 'K线'],
      difficulty: 1
    },
    {
      id: 'q2-q2',
      type: 'single',
      prompt: '一根 K 线带出较长的上影线，通常说明什么？',
      options: [
        { id: 'a', text: '盘中冲高后在较高价位遇到卖压，但并非必然下跌' },
        { id: 'b', text: '当天收盘价高于最高价' },
        { id: 'c', text: '当天的成交量为零' }
      ],
      answer: 'a',
      explain: '上影线表示价格曾到达更高位置后回落，可能遇到抛压；是否下跌要结合所处位置、成交量与趋势判断，不能单凭一根 K 线下结论。',
      tags: ['第2关', 'K线'],
      difficulty: 2
    },
    {
      id: 'q2-q3',
      type: 'multi',
      prompt: '看到群里转发的“荐股截图”，哪些做法更稳妥？（多选）',
      options: [
        { id: 'a', text: '要求对方给出完整时间段和成交量' },
        { id: 'b', text: '自己核对公开信息与公司基本面' },
        { id: 'c', text: '因为对方承诺稳赚，就尽快转账跟买' },
        { id: 'd', text: '不下载陌生 App，不向陌生账户转账' }
      ],
      answer: ['a', 'b', 'd'],
      explain: '只截一段上涨、隐去长期走势是常见误导；承诺稳赚、诱导下载陌生 App 或转账是典型骗局。完整看图、独立核实、拒绝转账才稳妥。',
      tags: ['第2关', '防坑'],
      difficulty: 2
    },
    {
      id: 'q2-q4',
      type: 'boolean',
      prompt: '均线（如 MA20）能精准预测明天的股价。',
      answer: false,
      explain: '均线是过去收盘价的平均值，属于滞后指标，只能帮助观察趋势，不能精准预测未来价格。',
      tags: ['第2关', '均线'],
      difficulty: 1
    },
    {
      id: 'q2-q5',
      type: 'match',
      prompt: '把“支撑与阻力”的说法配对。',
      left: [
        { id: 'support', text: '支撑位' },
        { id: 'resistance', text: '阻力位' },
        { id: 'break', text: '跌破支撑后' }
      ],
      right: [
        { id: 'a', text: '价格下跌时可能遇到承接的区域' },
        { id: 'b', text: '价格上涨时可能遇到卖压的区域' },
        { id: 'c', text: '该区域可能反过来变成阻力' }
      ],
      answer: { support: 'a', resistance: 'b', break: 'c' },
      explain: '支撑与阻力来自前期高低点或成交密集区，是会失效的概率区域，不是交易所规定的价格；跌破后可能出现支撑转阻力，但并非必然。',
      tags: ['第2关', '技术分析'],
      difficulty: 2
    }
  ];
  if (typeof module === 'object' && module.exports) module.exports = questions;
  root.VILLAGE_QUESTIONS = questions;
})(typeof globalThis !== 'undefined' ? globalThis : this);
