/* 股市新手村 · 故事脚本（序章 + 第 1–2 关）
 * 场景节点类型：
 *   story  { lines:[{speaker, text}] }
 *   choice { prompt, cardId, xp, options:[{id, text, outcome, quality}] }
 *   explore{ title, intro, hotspots:[{id, label, hint, icon, x, y, cardId}] }
 * quality：best（判断到位）/ ok（再想一步）/ risky（留意误区）
 */
(function (root) {
  var levels = [
    {
      id: 'prologue',
      order: 0,
      chapter: '主线',
      shortTitle: '序章',
      title: '这 1 万块怎么放',
      subtitle: '阿杰的“翻倍股”与王姐的奶茶店',
      goal: '弄明白股票是什么、钱从哪来、风险在哪',
      badgeId: 'badge-clear-mind',
      completeXp: 30,
      art: 'room',
      scenes: [
        {
          id: 'p1',
          type: 'story',
          setting: '周五 · 出租屋',
          art: 'room',
          lines: [
            { speaker: '旁白', text: '小周工作两年，卡里攒下 1 万块。不多，但每一分都是加班换来的。' },
            { speaker: '阿杰', text: '兄弟！内幕消息，这只票稳翻倍！你那 1 万块别躺着了！' },
            { speaker: '旁白', text: '刚要回消息，楼下奶茶店的王姐敲了门：“我想开家分店，你拿 5000 块入伙，占新店 10%。”' },
            { speaker: '小周', text: '一个说翻倍，一个说当股东……这 1 万块到底该怎么放？' }
          ]
        },
        {
          id: 'p2',
          type: 'choice',
          cardId: 'k0-stock',
          xp: 10,
          prompt: '小周问你：“股票到底是什么东西？” 你会怎么解释？',
          options: [
            {
              id: 'a',
              text: '买了它，就成了这家公司的小老板',
              outcome: '没错！一股股票就是公司所有权的一小份。公司赚钱、分红，或者股份被转手，都和你有关。王姐的奶茶店如果拆成 100 份，你买 10 份，就是小股东。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '股票是公司给你打的借条',
              outcome: '借条是债，到期要还本付息；股票是所有权，没有承诺的利息，也不保本。把股票当借条，会低估亏损的可能。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '股票是一张等别人高价接手的彩票',
              outcome: '价格确实可能被转手推高，但股票背后是真实的公司。只盯着“下一棒”，就是把投资做成击鼓传花。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'p3',
          type: 'story',
          setting: '周六 · 奶茶店',
          art: 'shop',
          lines: [
            { speaker: '王姐', text: '入伙就是股东，赚了按份分，亏了也一起扛。账本我都带来了，你先看看。' },
            { speaker: '小周', text: '听起来和股票有点像……可阿杰说，股票只能靠低买高卖赚钱。' }
          ]
        },
        {
          id: 'p4',
          type: 'choice',
          cardId: 'k0-return',
          xp: 10,
          prompt: '阿杰说：“股票只能靠低买高卖，哪有什么分红。” 哪句话更准确？',
          options: [
            {
              id: 'a',
              text: '不全对：回报来自公司分红 + 价格变化',
              outcome: '对。你持有股份，公司赚钱后可以分红；长期看，股价也取决于公司值不值钱。但分红和上涨都不是承诺。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '对，只能赚差价',
              outcome: '差价很重要，但不是全部。像王姐的店，如果每年分利润给你，那也是回报。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '公司一赚钱，股价当天就一定涨',
              outcome: '价格短期受情绪、资金和预期影响，不一定跟利润同步；长期才更贴近公司价值。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'p5',
          type: 'story',
          setting: '周六夜 · 群里',
          art: 'room',
          lines: [
            { speaker: '旁白', text: '阿杰又发来一张截图：“看看人家，三个月翻倍！” 下面还跟着一条帖子——《亏掉 50% 是什么体验》。' },
            { speaker: '小周', text: '等等……亏 50% 之后，要涨多少才能回本？' }
          ]
        },
        {
          id: 'p6',
          type: 'choice',
          cardId: 'k0-risk',
          xp: 10,
          prompt: '亏损 50% 后，需要上涨多少才能回本？',
          options: [
            {
              id: 'a',
              text: '100%',
              outcome: '对：从 50 涨回 100 需要 100%。跌得越深，回本越难——这就是为什么要先看风险。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '50%',
              outcome: '算一算：100 跌 50% 剩 50，要从 50 回到 100，需要涨 100%。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '25%',
              outcome: '亏损和涨幅并不对称：先跌 50%，再涨 50% 只回到 75。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'p7',
          type: 'story',
          setting: '周日 · 奶茶店',
          art: 'shop',
          lines: [
            { speaker: '王姐', text: '开店也一样，哪有一夜暴富。每天多卖几杯，利润再滚进去，慢慢就厚了。' },
            { speaker: '小周', text: '王姐说的是……复利？' }
          ]
        },
        {
          id: 'p8',
          type: 'choice',
          cardId: 'k0-compound',
          xp: 10,
          prompt: '每月存 500 元、年化 6%，按复利 10 年后大约是多少？',
          options: [
            {
              id: 'a',
              text: '约 8.2 万元',
              outcome: '本金 6 万，复利让收益也继续生息，估算约 8.2 万。这是教学示例，不构成收益承诺。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '约 6 万元',
              outcome: '6 万只是本金总和，没算收益再投入。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '约 12 万元',
              outcome: '数字偏乐观了。复利靠时间慢慢滚，不是一拍脑袋翻倍。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'p9',
          type: 'story',
          setting: '周日傍晚 · 出租屋',
          art: 'room',
          lines: [
            { speaker: '旁白', text: '小周把那 1 万块先留在活期里，在手机备忘录写下三句话。' },
            { speaker: '小周', text: '先看风险，再看价值，最后才决定买不买。' },
            { speaker: '旁白', text: '明天，他要去交易所开个户——先弄明白规则，再谈赚钱。' }
          ]
        }
      ],
      knowledgeCardIds: ['k0-stock', 'k0-return', 'k0-risk', 'k0-compound'],
      optional: {
        reviewCardIds: ['k0-stock', 'k0-return', 'k0-risk', 'k0-compound'],
        practiceQuestionIds: ['q0-p1', 'q0-p2', 'q0-p3', 'q0-p4', 'q0-p5', 'q0-p6'],
        quizQuestionIds: ['q0-q1', 'q0-q2', 'q0-q3', 'q0-q4']
      },
      teaser: '下一关：交易所一日游——小周去开户，却在交易所里迷了路。'
    },
    {
      id: 'level1',
      order: 1,
      chapter: '主线',
      shortTitle: '第 1 关',
      title: '交易所一日游',
      subtitle: '开户、看盘、认识规则',
      goal: '点亮交易所地图：板块、指数、时间、T+1、涨跌停、费用、红涨绿跌',
      badgeId: 'badge-map',
      completeXp: 50,
      art: 'exchange',
      scenes: [
        {
          id: 'l1-1',
          type: 'story',
          setting: '周一上午 · 券商营业部',
          art: 'exchange',
          lines: [
            { speaker: '旁白', text: '小周来到券商营业部。大厅里红红绿绿的数字跳个不停，他站在门口有点发懵。' },
            { speaker: '小周', text: '这么多板块、这么多代码……先从哪儿看起？' },
            { speaker: '旁白', text: '门口的导览图写着：“点亮全部热点，解锁交易所地图。”' }
          ]
        },
        {
          id: 'l1-explore',
          type: 'explore',
          title: '交易所探索地图',
          intro: '点击地图上的 7 个热点，把规则装进口袋。全部点亮后就能继续。',
          hotspots: [
            { id: 'boards', label: '四个板块', hint: '主板 / 创业板 / 科创板 / 北交所', icon: 'map', x: 16, y: 24, cardId: 'k1-boards' },
            { id: 'index', label: '主要指数', hint: '大盘的“成绩单”', icon: 'chart', x: 62, y: 14, cardId: 'k1-index' },
            { id: 'hours', label: '交易时间', hint: '几点开盘、几点收盘', icon: 'clock', x: 82, y: 40, cardId: 'k1-hours' },
            { id: 't1', label: 'T+1', hint: '买了当天能卖吗？', icon: 'clock', x: 28, y: 52, cardId: 'k1-t1' },
            { id: 'limits', label: '涨跌停', hint: '一天最多涨跌多少', icon: 'door', x: 66, y: 58, cardId: 'k1-limits' },
            { id: 'fees', label: '交易费用', hint: '佣金 / 印花税 / 过户费', icon: 'receipt', x: 20, y: 78, cardId: 'k1-fees' },
            { id: 'color', label: '红涨绿跌', hint: '颜色里的约定', icon: 'palette', x: 57, y: 84, cardId: 'k1-color' }
          ]
        },
        {
          id: 'l1-2',
          type: 'story',
          setting: '营业部大厅 · 阿杰发来消息',
          art: 'exchange',
          lines: [
            { speaker: '阿杰', text: '看明白了吗？对了，我想开科创板，但我账户里只有 5 万、开户才 3 个月，能直接开吗？' },
            { speaker: '小周', text: '这题……地图上好像刚看过。' }
          ]
        },
        {
          id: 'l1-3',
          type: 'choice',
          cardId: 'k1-boards',
          xp: 10,
          prompt: '小周该怎么回答阿杰？',
          options: [
            {
              id: 'a',
              text: '暂时不能：科创板通常要求 50 万元资产 + 24 个月交易经验',
              outcome: '答得对。个人投资者开通科创板需 50 万元资产 + 24 个月证券交易经验。先攒经验、熟悉规则，不必急着冲进去。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '能：有 5 万块就够了',
              outcome: '5 万够不到科创板门槛。现行常见要求是 50 万元资产 + 24 个月交易经验，具体以交易所和券商为准。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '能：科创板没有门槛',
              outcome: '科创板是硬科技板块，有适当性门槛。没有资产门槛的是主板。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l1-4',
          type: 'choice',
          cardId: 'k1-lot',
          xp: 10,
          prompt: '阿杰又说：“那我先买点主板的，10:00 下单 200 股。” 下列哪个申报数量是对的？',
          options: [
            {
              id: 'a',
              text: '200 股',
              outcome: '对。沪深主板买入须为 100 股（1 手）的整数倍，200 股没问题。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '150 股',
              outcome: '150 股不是 100 股整数倍，主板买入申报无效。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '1 股',
              outcome: '主板买入要 100 股整数倍，1 股不行。科创板、北交所才有“可按 1 股递增”的规则，且起点不同。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l1-5',
          type: 'choice',
          cardId: 'k1-t1',
          xp: 10,
          prompt: '小周上午 10:30 帮阿杰模拟买入 200 股主板股票，下午 14:40 阿杰说：“涨了，快卖！” 能卖吗？',
          options: [
            {
              id: 'a',
              text: '不能卖：T+1，最早下一个交易日才能卖',
              outcome: '对。A 股股票今天买入，最早下一个交易日才能卖出。看着“涨了”却卖不掉，是新手最先遇到的规则之一。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '能卖：下午还没收盘',
              outcome: '收盘前能交易，不等于当天买入的股票能卖。A 股股票实行 T+1。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '涨停就能当天卖',
              outcome: '涨停只说明价格到了当日上限，不改变 T+1 的卖出限制。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l1-6',
          type: 'choice',
          cardId: 'k1-color',
          xp: 10,
          prompt: '阿杰盯着行情屏：“怎么一片红？是不是全在跌？” 小周该怎么解释？',
          options: [
            {
              id: 'a',
              text: '不是：A 股红涨绿跌，红色表示上涨',
              outcome: '对。A 股行情通常红涨绿跌：红色代表较前收盘上涨，绿色代表下跌。别被颜色带偏，看涨跌幅数字最稳。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '对：红色就是跌',
              outcome: '反了。A 股通常是红涨绿跌；国际市场有些习惯相反，所以更要注意约定。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '颜色没用，随便看',
              outcome: '颜色是快速识别涨跌的约定，但涨跌幅数字才是准确依据。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l1-7',
          type: 'choice',
          cardId: 'k1-index',
          xp: 10,
          prompt: '阿杰说：“今天大盘涨了，那我的股票肯定都涨！” 哪里不对？',
          options: [
            {
              id: 'a',
              text: '大盘指数上涨不代表每只股票都涨',
              outcome: '对。指数是一篮子股票的整体表现。上证指数涨了，可能只是权重股在涨，很多个股仍可能下跌。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '对，大盘涨就是全涨',
              outcome: '指数只是整体成绩，不是每只股票的保证。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '大盘和个股没关系',
              outcome: '也有关系：指数反映整体市场环境，但单只股票还受公司自身经营、行业与资金影响。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l1-8',
          type: 'choice',
          cardId: 'k1-hours',
          xp: 10,
          prompt: '阿杰想委托下单，以下哪个时段属于 A 股连续竞价时间？',
          options: [
            {
              id: 'a',
              text: '9:30–11:30 和 13:00–14:57',
              outcome: '对。9:15–9:25 是开盘集合竞价，9:30–11:30 与 13:00–14:57 是连续竞价，14:57–15:00 为收盘集合竞价，之后 15:05–15:30 还有盘后固定价格交易（沪深 A 股及 ETF）。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '9:00–11:30 和 13:00–15:00',
              outcome: '9:00 还没开盘。9:15–9:25 是集合竞价，9:30 才开始连续竞价。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '9:15–15:00 中间不休息',
              outcome: 'A 股午间休市：11:30–13:00 不能连续竞价。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l1-9',
          type: 'choice',
          cardId: 'k1-limits',
          xp: 10,
          prompt: '阿杰问：“沪深主板股票一天最多涨跌多少？ST 呢？” 怎么答？',
          options: [
            {
              id: 'a',
              text: '沪深主板 ±10%（含 ST），创业板、科创板 ±20%',
              outcome: '对。沪深主板股票（含 ST、*ST）自 2026 年 7 月 6 日起统一为 ±10%；创业板、科创板 ±20%，北交所 ±30%。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '所有 A 股股票都是 ±10%',
              outcome: '不同板块规则不同：沪深主板含 ST 为 ±10%，创业板、科创板 ±20%，北交所 ±30%。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '主板 ST 股票还是 ±5%',
              outcome: '这个规则已经更新：自 2026 年 7 月 6 日起，沪深主板 ST、*ST 股票涨跌幅由 ±5% 调整为 ±10%，与主板普通股票一致。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l1-10',
          type: 'choice',
          cardId: 'k1-fees',
          xp: 10,
          prompt: '小周算账：“我 1 万元买入、第二天 1 万元卖出，不涨不跌，会亏钱吗？”',
          options: [
            {
              id: 'a',
              text: '可能会：佣金、过户费、印花税会吃掉一点本金',
              outcome: '对。买入通常付佣金和过户费；卖出还要付印花税（目前 0.05%）和佣金、过户费。即使股价不动，交易成本也在发生。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '不会：不涨不跌就不亏',
              outcome: '忽略了交易费用。频繁交易时，费用会悄悄累积成一笔不小的成本。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '费用只有印花税',
              outcome: '不只是印花税。还有券商佣金、过户费；费率与最低收费以官方和券商为准。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l1-11',
          type: 'story',
          setting: '傍晚 · 营业部门口',
          art: 'exchange',
          lines: [
            { speaker: '旁白', text: '一天逛下来，小周在地图上最后一个热点旁写下：规则先于冲动。' },
            { speaker: '小周', text: '原来“买股票”不只是点一下买入按钮，还有这么多约定。' },
            { speaker: '旁白', text: '手机震了震，阿杰发来一张行情截图：“明天教你看看这张图。”' }
          ]
        }
      ],
      knowledgeCardIds: ['k1-boards', 'k1-index', 'k1-hours', 'k1-t1', 'k1-limits', 'k1-fees', 'k1-color', 'k1-lot'],
      optional: {
        reviewCardIds: ['k1-boards', 'k1-index', 'k1-hours', 'k1-t1', 'k1-limits', 'k1-fees', 'k1-color', 'k1-lot'],
        practiceQuestionIds: ['q1-p1', 'q1-p2', 'q1-p3', 'q1-p4', 'q1-p5', 'q1-p6', 'q1-p7'],
        quizQuestionIds: ['q1-q1', 'q1-q2', 'q1-q3', 'q1-q4', 'q1-q5']
      },
      teaser: '下一关：阿杰发来一张截图——K 线、分时图与成交量在向你招手。'
    },
    {
      id: 'level2',
      order: 2,
      chapter: '第 2 关',
      shortTitle: '第 2 关',
      title: '阿杰发来一张截图',
      subtitle: 'K 线、成交量、均线与盘口，先学会找茬',
      goal: '看懂一张行情图的基本元素，对“稳赚截图”保持怀疑',
      badgeId: 'badge-chart',
      completeXp: 50,
      art: 'chart',
      scenes: [
        {
          id: 'l2-1',
          type: 'story',
          setting: '第二天 · 营业部大厅',
          art: 'chart',
          lines: [
            { speaker: '旁白', text: '第二天，阿杰发来一张行情截图：红红绿绿的柱子挤满屏幕。' },
            { speaker: '阿杰', text: '看到没？这根是大阳线，昨天涨了 8%，明天必涨！跟着我买，稳赚。' },
            { speaker: '小周', text: '先等等……这一根柱子到底在说什么？前面那一大段走势，你怎么没截？' }
          ]
        },
        {
          id: 'l2-2',
          type: 'choice',
          cardId: 'k2-kline',
          xp: 10,
          prompt: '阿杰指着截图上的那根红色 K 线：“一天涨这么多，看懂了吧？”它的“实体”记录的是哪两个价格？',
          options: [
            {
              id: 'a',
              text: '开盘价与收盘价',
              outcome: '对。实体是开盘价与收盘价的区间；收盘高于开盘时，A 股行情里通常显示为红色（阳线）。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '最高价与最低价',
              outcome: '最高价与最低价由上下影线的端点标出，不是实体。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '成交量的大小',
              outcome: '成交量在下方柱状图里，不是 K 线实体。别把价格和成交量两个维度混在一起。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l2-explore',
          type: 'explore',
          title: '行情图找茬门诊',
          mapArt: 'chartMap',
          intro: '阿杰的截图只留下了最近几根 K 线。把图上 7 个热点逐一点开，补全“看一张行情图”该有的信息，再判断他的话有几分可信。',
          hotspots: [
            { id: 'body', label: '实体与影线', hint: '一根 K 线由哪几部分组成？', icon: 'candle', x: 34, y: 49, cardId: 'k2-kline' },
            { id: 'color', label: '红与绿', hint: '颜色到底代表什么？', icon: 'palette', x: 25, y: 37, cardId: 'k2-color' },
            { id: 'volume', label: '成交量', hint: '价格下面的柱子在说什么？', icon: 'chart', x: 52, y: 86, cardId: 'k2-volume' },
            { id: 'intraday', label: '分时图', hint: '当天的价格怎么走？', icon: 'clock', x: 86, y: 26, cardId: 'k2-intraday' },
            { id: 'ma', label: '均线', hint: '穿过 K 线的曲线是什么？', icon: 'trend', x: 58, y: 42, cardId: 'k2-ma' },
            { id: 'depth', label: '盘口五档', hint: '买一卖一能说明什么？', icon: 'stack', x: 10, y: 74, cardId: 'k2-orderbook' },
            { id: 'support', label: '支撑与阻力', hint: '图上两条横线怎么画才有效？', icon: 'anchor', x: 71, y: 57, cardId: 'k2-support' }
          ]
        },
        {
          id: 'l2-3',
          type: 'choice',
          cardId: 'k2-color',
          xp: 10,
          prompt: '群里有人说：“绿柱子就是垃圾股，红柱子就是好公司，颜色越红越该重仓。”你怎么看？',
          options: [
            {
              id: 'a',
              text: '颜色只表示这一根 K 线的涨跌，不能说明公司好坏，更不是重仓理由',
              outcome: '对。红绿描述的是当根 K 线收盘与开盘的关系；公司好坏要看基本面，重仓与否看风险承受能力与计划。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '红色代表公司盈利好，绿色代表亏损',
              outcome: '颜色和公司盈亏没有直接关系。盈利情况要读财报，比如下一关要看的“三份账本”。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '颜色越红越值得重仓',
              outcome: '把颜色当买入强度是危险的。追着红柱子满仓，往往正好接在别人想卖的位置。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l2-4',
          type: 'choice',
          cardId: 'k2-volume',
          xp: 10,
          prompt: '阿杰又说：“放量上涨，说明后面还会继续涨。”成交量放大到底说明了什么？',
          options: [
            {
              id: 'a',
              text: '这段时间成交活跃、换手多，但不能单独决定涨跌方向',
              outcome: '对。放量可能是资金进场，也可能是高位换手；量是结果，不是方向保证，要结合价格位置和基本面。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '资金一定在买，明天必然上涨',
              outcome: '成交里有买有卖，量放大只说明成交多。把它当成“必涨”会忽略高位放量的风险。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '成交量越大，公司越赚钱',
              outcome: '成交量和公司利润是两回事。交易活跃不等于企业盈利。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l2-5',
          type: 'choice',
          cardId: 'k2-ma',
          xp: 10,
          prompt: 'K 线图上几条弯弯的线是什么？阿杰说：“站上 5 日线就稳了。”',
          options: [
            {
              id: 'a',
              text: '均线是过去 N 天收盘价的平均值，是滞后指标，只能辅助观察趋势',
              outcome: '对。MA5 是最近 5 个交易日收盘价的平均，MA20 是 20 日均值。均线可参考，但不是预测工具，也可能失效。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '5 日线是未来 5 天的预测价格',
              outcome: '均线只统计过去，不是预测。把均线当成“预言”，容易在震荡市里反复挨打。',
              quality: 'risky'
            },
            {
              id: 'c',
              text: '均线能精确预测明天的最高价',
              outcome: '均线做不到精确预测。它反映的是一段时间的平均成本，只能辅助看趋势。',
              quality: 'ok'
            }
          ]
        },
        {
          id: 'l2-6',
          type: 'choice',
          cardId: 'k2-intraday',
          xp: 10,
          prompt: '阿杰又发来一张分时图：“看，9:35 就冲上去了！”看分时图时，哪件事更值得做？',
          options: [
            {
              id: 'a',
              text: '看当天价格与均价线的位置、盘中波动和尾盘强弱，并和成交量互相印证',
              outcome: '对。分时图只反映当天走势，要结合成交量和它在前面的位置来看，别被几分钟的拉升带走。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '只看开盘那几分钟，越早冲高越该追',
              outcome: '开盘冲高不等于全天强势。只看几分钟的分时图，容易被早盘的情绪波动误导。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '分时图能展示公司过去 5 年的盈利能力',
              outcome: '分时图只有当天的价格与成交。公司长期盈利能力要看财报，不是分时图能告诉你的。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l2-7',
          type: 'choice',
          cardId: 'k2-orderbook',
          xp: 10,
          prompt: '“买一挂了 3 万手大单，肯定有大资金要拉升！”盘口五档应该怎么读？',
          options: [
            {
              id: 'a',
              text: '五档只是当前申报挂单，可以撤单，不等于真实成交，更不能当作必涨信号',
              outcome: '对。盘口反映的是当下的申报；大单可能撤单，也可能是诱多。它只能作为观察参考。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '买一挂单越多，明天越会涨',
              outcome: '挂单可以撤销，也可能只是排队。把挂单量当成明天的涨跌预测，会误判。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '卖一比买一大，说明公司要退市',
              outcome: '盘口档位大小和公司退市没有直接关系。退市有明确的规则与公告，不是看一档挂单。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l2-8',
          type: 'choice',
          cardId: 'k2-support',
          xp: 10,
          prompt: '阿杰在图上画了两条横线：“这是支撑位，跌到这里一定反弹，闭眼买！”',
          options: [
            {
              id: 'a',
              text: '支撑 / 阻力来自前期高低点或成交密集区，只是可能承接或受阻的区域，跌破后也可能继续跌',
              outcome: '对。支撑与阻力是概率区域，不是铁律；跌破支撑后可能转为阻力，必须配合仓位与止损计划。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '支撑位是交易所规定的、不可能跌破的价格',
              outcome: '交易所不会规定“支撑位”。这是技术分析里的经验概念，随时可能失效。',
              quality: 'risky'
            },
            {
              id: 'c',
              text: '只要碰到支撑位就一定会反弹，可以满仓',
              outcome: '碰到支撑不等于一定反弹，满仓更把一次判断变成全部风险。先想好跌破怎么办。',
              quality: 'ok'
            }
          ]
        },
        {
          id: 'l2-9',
          type: 'choice',
          cardId: 'k2-trap',
          xp: 10,
          prompt: '小周想把截图转给王姐：“阿杰说稳赚，还让我下载一个 App 开户。”你觉得呢？',
          options: [
            {
              id: 'a',
              text: '这是典型的荐股陷阱：只截一段上涨、承诺稳赚、诱导下载陌生 App，应先核实并拒绝转账',
              outcome: '对。局部截图 + 稳赚承诺 + 陌生 App，是常见骗局组合。不转账、不下载，保存证据并向平台或警方举报。',
              quality: 'best'
            },
            {
              id: 'b',
              text: '群里的截图不会骗人，先跟着买一点',
              outcome: '截图可以裁剪、拼接甚至伪造。只凭群友截图下单，等于把判断交给陌生人。',
              quality: 'ok'
            },
            {
              id: 'c',
              text: '先转一点试试，赚了再加仓',
              outcome: '小额试探也是往陌生账户转钱。收益承诺越“稳”，越要警惕；不要转账。',
              quality: 'risky'
            }
          ]
        },
        {
          id: 'l2-10',
          type: 'story',
          setting: '晚上 · 出租屋',
          art: 'room',
          lines: [
            { speaker: '旁白', text: '晚上，小周把阿杰的截图存进“待核实”文件夹，自己重新截了一张完整的行情图。' },
            { speaker: '小周', text: '原来一根 K 线有四个价，红绿只说明当根的涨跌；成交量、均线、盘口，都要和位置一起看。' },
            { speaker: '旁白', text: '阿杰发来消息：“行啊，学会找茬了。明天给你看三份账本，看看公司到底赚不赚钱。”' }
          ]
        }
      ],
      knowledgeCardIds: ['k2-kline', 'k2-color', 'k2-volume', 'k2-intraday', 'k2-ma', 'k2-orderbook', 'k2-support', 'k2-trap'],
      optional: {
        reviewCardIds: ['k2-kline', 'k2-color', 'k2-volume', 'k2-intraday', 'k2-ma', 'k2-orderbook', 'k2-support', 'k2-trap'],
        practiceQuestionIds: ['q2-p1', 'q2-p2', 'q2-p3', 'q2-p4', 'q2-p5', 'q2-p6', 'q2-p7'],
        quizQuestionIds: ['q2-q1', 'q2-q2', 'q2-q3', 'q2-q4', 'q2-q5']
      },
      teaser: '下一关：三份账本——利润表、资产负债表和现金流量表在阿杰的包里等你。'
    }
  ];

  /* 故事地图上的后续主线（锁定展示，起“钩子预告”作用） */
  var future = [
    { id: 'level3', order: 3, shortTitle: '第 3 关', title: '三份账本', hook: '三张报表、PE / PB / ROE、行业与财务陷阱' },
    { id: 'level4', order: 4, shortTitle: '第 4 关', title: '按下买入键', hook: '市价 / 限价、仓位、止损止盈与分散' },
    { id: 'level5', order: 5, shortTitle: '第 5 关', title: '股灾那一夜', hook: '追涨杀跌、羊群效应、锚定与常见骗局' },
    { id: 'finale', order: 6, shortTitle: '终局', title: '时间机器', hook: '回到一段真实历史行情，在不知道结局时做决策' }
  ];

  /* 后续支线（第一版不做，预留入口） */
  var branches = [
    { id: 'hk', title: '港股支线' },
    { id: 'us', title: '美股支线' },
    { id: 'fund', title: '基金支线' },
    { id: 'bond', title: '债券支线' },
    { id: 'gold', title: '黄金支线' }
  ];

  if (typeof module === 'object' && module.exports) {
    module.exports = { levels: levels, future: future, branches: branches };
  }
  root.VILLAGE_LEVELS = levels;
  root.VILLAGE_FUTURE = future;
  root.VILLAGE_BRANCHES = branches;
})(typeof globalThis !== 'undefined' ? globalThis : this);
