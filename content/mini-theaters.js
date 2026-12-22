/* 股市新手村 · 每日小剧场（内容数据）
 * 第一版内置 5 条，按日期轮换；答完给 20 XP 与一张知识卡。
 * 每条：情境两段 + 一个决策 + 3 个选项（quality: best / ok / risky）。
 */
(function (root) {
  'use strict';

  var MINI_THEATERS = [
    {
      id: 'daily-chase',
      title: '追涨的奶茶券',
      tag: '追涨',
      scene: [
        '下午两点，工位群里突然刷屏：“XX 概念又涨停了，今天不上车就晚了！”',
        '小周打开软件，那只股票今天已经涨了 9%，分时线还在往上冲。他手指悬在“买入”上。'
      ],
      prompt: '你给小周什么建议？',
      options: [
        {
          id: 'a',
          text: '先看它为什么涨、公司赚不赚钱；看不懂就不买',
          outcome: '小周关掉软件，把这只股票加入观察名单。看不懂的热闹，不凑。',
          quality: 'best'
        },
        {
          id: 'b',
          text: '先不买，等它回调一点再看看',
          outcome: '至少没有冲进去。但“回调”不等于便宜，还是要看公司值不值这个价。',
          quality: 'ok'
        },
        {
          id: 'c',
          text: '再不买就来不及了，先上车再说',
          outcome: '小周在 9% 的位置冲了进去，收盘回落到 3%。追高的滋味，他记住了。',
          quality: 'risky'
        }
      ],
      cardId: 'kd-chase',
      xp: 20
    },
    {
      id: 'daily-spread',
      title: '一买一卖的“差价”',
      tag: '交易成本',
      scene: [
        '小周发现一只股票买一价 10.02 元、卖一价 10.00 元，心想：“我刚买就浮亏 0.2%？”',
        '他还没下单，交易软件已经算好了佣金和印花税。'
      ],
      prompt: '为什么一买一卖，账户先缩水了？',
      options: [
        {
          id: 'a',
          text: '买卖之间本来就有价差，加上佣金、印花税等成本',
          outcome: '对。价差和费用是交易自带的“摩擦力”，频繁买卖会被它一点点吃掉。',
          quality: 'best'
        },
        {
          id: 'b',
          text: '软件出 bug 了',
          outcome: '不是 bug。买卖价格之间有价差，交易还有费用。',
          quality: 'ok'
        },
        {
          id: 'c',
          text: '庄家故意坑我',
          outcome: '先别把账算到别人头上。买卖价差和合规费用是公开规则。',
          quality: 'risky'
        }
      ],
      cardId: 'kd-spread',
      xp: 20
    },
    {
      id: 'daily-dividend',
      title: '分红那天的“暴跌”',
      tag: '分红除权',
      scene: [
        '某只股票今天除权除息，股价一下子跌了 3%。群里有人喊：“分红就是个骗局！”',
        '小周打开账户，发现现金多了一笔，股票市值相应少了一点。'
      ],
      prompt: '分红到底有没有让小周“白拿钱”？',
      options: [
        {
          id: 'a',
          text: '没有白拿。除权除息后股价会相应调整，总资产没凭空变多',
          outcome: '对。分红是公司把利润分给股东，钱从公司账上转到你账上，股价随之调整。',
          quality: 'best'
        },
        {
          id: 'b',
          text: '白拿了，是公司送钱',
          outcome: '不是白拿。除权除息会调整股价，你的总资产在那一刻并没有凭空增加。',
          quality: 'ok'
        },
        {
          id: 'c',
          text: '骗局，应该立刻卖掉',
          outcome: '别急着下结论。分红本身不创造额外财富，但公司的盈利能力和分红意愿值得研究。',
          quality: 'risky'
        }
      ],
      cardId: 'kd-dividend',
      xp: 20
    },
    {
      id: 'daily-scam',
      title: '“稳赚 30%”的群',
      tag: '防骗',
      scene: [
        '小周被拉进一个“内部交流群”，管理员晒出盈利截图：“跟着老师买，月收益 30%。”',
        '对方说名额有限，今天就要转钱锁定。'
      ],
      prompt: '小周该怎么做？',
      options: [
        {
          id: 'a',
          text: '不信、不转钱，退出群聊，必要时举报',
          outcome: '正确。承诺高收益、催促转账、要求私下打款，都是典型危险信号。',
          quality: 'best'
        },
        {
          id: 'b',
          text: '先观望一下，不转钱也不多聊',
          outcome: '守住钱袋子是对的。也可以顺手退出并举报，避免以后被打扰。',
          quality: 'ok'
        },
        {
          id: 'c',
          text: '先投一点试试，赚了再加码',
          outcome: '危险。“先小赚后大亏”就是这类骗局的惯用套路，投进去就可能拿不回来。',
          quality: 'risky'
        }
      ],
      cardId: 'kd-scam',
      xp: 20
    },
    {
      id: 'daily-pullback',
      title: '“便宜了”还是“变差了”',
      tag: '下跌判断',
      scene: [
        '一只小周关注了很久的股票从 20 元跌到 14 元，群里说：“都跌 30% 了，还不抄底？”',
        '小周打开公告，看到公司上季度利润下滑，还有一笔大额应收账款。'
      ],
      prompt: '股价跌得多，就代表便宜吗？',
      options: [
        {
          id: 'a',
          text: '不一定。先看跌幅是情绪还是公司变差，估值和基本面都要查',
          outcome: '对。便宜与否要和公司的赚钱能力比，跌得多可能是估值回归，也可能是基本面恶化。',
          quality: 'best'
        },
        {
          id: 'b',
          text: '跌了这么多，少量试试也可以',
          outcome: '如果只是“因为跌得多”就买，还是在猜底。先看懂再决定。',
          quality: 'ok'
        },
        {
          id: 'c',
          text: '跌了 30% 肯定便宜，越跌越买',
          outcome: '越跌越买的前提是公司真的值这个价。只看跌幅，容易接住下落的刀。',
          quality: 'risky'
        }
      ],
      cardId: 'kd-pullback',
      xp: 20
    }
  ];

  if (typeof module === 'object' && module.exports) module.exports = MINI_THEATERS;
  root.VILLAGE_MINI_THEATERS = MINI_THEATERS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
