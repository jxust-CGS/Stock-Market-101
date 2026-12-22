/* 股市新手村 · 基础工具（纯函数，日期一律由调用方注入 now）
 * 浏览器与 Node 通用（UMD）。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VillageUtil = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var RANKS = [
    { id: 'villager', name: '村民', minXp: 0, blurb: '刚进村，先学会看路' },
    { id: 'apprentice', name: '学徒', minXp: 100, blurb: '看得懂规则，也在学着克制' },
    { id: 'trader', name: '操盘手', minXp: 250, blurb: '会看行情，更会管仓位' },
    { id: 'risk-officer', name: '风控官', minXp: 500, blurb: '先看风险，再看收益' },
    { id: 'independent', name: '独立投资者', minXp: 900, blurb: '有自己的判断和纪律' }
  ];

  var WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  /** 本地日历日期键 YYYY-MM-DD */
  function dateKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function todayKey(now) {
    return dateKey(now || new Date());
  }

  /** 返回 now 之后 days 天的新 Date（本地日历语义） */
  function addDays(now, days) {
    var d = new Date(now.getTime());
    d.setDate(d.getDate() + days);
    return d;
  }

  /** 日期键 +/- days 天，中午计算以避开夏令时边界 */
  function addDaysToKey(key, days) {
    var parts = String(key).split('-').map(Number);
    var d = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0, 0);
    d.setDate(d.getDate() + days);
    return dateKey(d);
  }

  /** b - a 的整天数（按日历日，不受夏令时影响） */
  function daysBetweenKeys(a, b) {
    var pa = String(a).split('-').map(Number);
    var pb = String(b).split('-').map(Number);
    var ua = Date.UTC(pa[0], pa[1] - 1, pa[2]);
    var ub = Date.UTC(pb[0], pb[1] - 1, pb[2]);
    return Math.round((ub - ua) / 86400000);
  }

  /** 本地日期的“自 1970-01-01 起的天数”，用于稳定轮换每日内容 */
  function dayNumber(now) {
    return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
  }

  /** 自然周（周一起）的键，用于每周发放补签卡 */
  function weekKey(now) {
    var d = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0, 0);
    var offset = (d.getDay() + 6) % 7; // 周一 = 0
    d.setDate(d.getDate() - offset);
    return dateKey(d);
  }

  function rankForXp(xp) {
    var cur = RANKS[0];
    for (var i = 0; i < RANKS.length; i++) {
      if (xp >= RANKS[i].minXp) cur = RANKS[i];
    }
    return cur;
  }

  function nextRank(xp) {
    for (var i = 0; i < RANKS.length; i++) {
      if (xp < RANKS[i].minXp) return RANKS[i];
    }
    return null;
  }

  function formatDateCN(key) {
    if (!key) return '';
    var p = String(key).split('-').map(Number);
    return p[0] + ' 年 ' + p[1] + ' 月 ' + p[2] + ' 日';
  }

  function formatTimeCN(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + ' 年 ' + (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
  }

  function weekdayCN(now) {
    return WEEKDAYS[now.getDay()];
  }

  return {
    RANKS: RANKS,
    WEEKDAYS: WEEKDAYS,
    pad2: pad2,
    dateKey: dateKey,
    todayKey: todayKey,
    addDays: addDays,
    addDaysToKey: addDaysToKey,
    daysBetweenKeys: daysBetweenKeys,
    dayNumber: dayNumber,
    weekKey: weekKey,
    rankForXp: rankForXp,
    nextRank: nextRank,
    formatDateCN: formatDateCN,
    formatTimeCN: formatTimeCN,
    weekdayCN: weekdayCN
  };
});
