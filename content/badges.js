/* 股市新手村 · 勋章定义（5 枚）
 * 是否达成由 src/core/badges.js 依据可验证的进度数据用代码判定，不靠人工发放。
 */
(function (root) {
  var badges = [
    {
      id: 'badge-clear-mind',
      name: '清醒入场',
      category: '知识',
      rarity: '普通',
      condition: '完成序章主线',
      desc: '先看懂风险，再谈收益——你已经迈出了第一步。',
      icon: 'door',
      order: 1
    },
    {
      id: 'badge-map',
      name: '地图开荒',
      category: '知识',
      rarity: '稀有',
      condition: '完成第 1 关主线',
      desc: '板块、时间、T+1、涨跌停、费用——交易所的规则地图被你点亮了。',
      icon: 'map',
      order: 2
    },
    {
      id: 'badge-chart',
      name: '读图入门',
      category: '知识',
      rarity: '稀有',
      condition: '完成第 2 关主线',
      desc: 'K 线、成交量、均线与盘口——看懂一张行情图，不只听别人喊涨跌。',
      icon: 'candle',
      order: 3
    },
    {
      id: 'badge-fix',
      name: '知错能改',
      category: '纪律',
      rarity: '普通',
      condition: '在可选练习 / 测试中做错的题，于错题本复习中答对',
      desc: '错误不是扣分项，是下一次判断的垫脚石。',
      icon: 'repair',
      order: 4
    },
    {
      id: 'badge-streak-3',
      name: '三日不辍',
      category: '坚持',
      rarity: '普通',
      condition: '连续学习 3 天',
      desc: '每天一点点，比偶尔的冲刺更接近独立判断。',
      icon: 'spark',
      order: 5
    }
  ];
  if (typeof module === 'object' && module.exports) module.exports = badges;
  root.VILLAGE_BADGES = badges;
})(typeof globalThis !== 'undefined' ? globalThis : this);
