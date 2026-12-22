/* 股市新手村 · 连续学习 / 补签卡（纯函数，日期依赖由调用方注入 now） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./util.js'));
  } else {
    root.VillageStreak = factory(root.VillageUtil);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Util) {
  'use strict';

  var MAX_PATCH_CARDS = 2;

  function defaultStreak() {
    return {
      current: 0,
      best: 0,
      lastDate: null,
      patchCards: 0,
      patchWeek: null,
      totalDays: 0
    };
  }

  /** 补齐字段，返回同一个对象（便于进度对象原地规范化） */
  function ensureStreak(streak) {
    var s = streak || {};
    if (!Number.isInteger(s.current) || s.current < 0) s.current = 0;
    if (!Number.isInteger(s.best) || s.best < 0) s.best = 0;
    if (typeof s.lastDate !== 'string') s.lastDate = null;
    if (!Number.isInteger(s.patchCards) || s.patchCards < 0) s.patchCards = 0;
    if (s.patchCards > MAX_PATCH_CARDS) s.patchCards = MAX_PATCH_CARDS;
    if (typeof s.patchWeek !== 'string') s.patchWeek = null;
    if (!Number.isInteger(s.totalDays) || s.totalDays < 0) s.totalDays = 0;
    if (s.best < s.current) s.best = s.current;
    return s;
  }

  /** 每个自然周可领 1 张补签卡，最多持有 2 张；返回本次新增张数（0 或 1） */
  function grantWeeklyPatch(streak, now) {
    var s = ensureStreak(streak);
    var wk = Util.weekKey(now);
    if (s.patchWeek === wk) return 0;
    var gained = 0;
    if (s.patchCards < MAX_PATCH_CARDS) {
      s.patchCards += 1;
      gained = 1;
    }
    s.patchWeek = wk;
    return gained;
  }

  /**
   * 记录“今天学习了”。
   * - 同一天重复记录：幂等，不计连击、不重复发补签卡。
   * - 距上次 1 天：连击 +1。
   * - 中断 1 天以上：若缺口 ≤ 持有补签卡，则自动消耗补签卡、连击 +1；
   *   否则连击重置为 1。
   * 返回 { changed, usedPatch, autoPatched, current, best, patchCards }。
   */
  function recordStudyDay(streak, now) {
    var s = ensureStreak(streak);
    grantWeeklyPatch(s, now);

    var today = Util.todayKey(now);
    if (s.lastDate === today) {
      return {
        changed: false,
        usedPatch: false,
        autoPatched: 0,
        current: s.current,
        best: s.best,
        patchCards: s.patchCards
      };
    }

    var usedPatch = false;
    var autoPatched = 0;

    if (!s.lastDate) {
      s.current = 1;
    } else {
      var gap = Util.daysBetweenKeys(s.lastDate, today);
      if (gap <= 0) {
        /* 时钟被往回调：不改变已有连续记录 */
        return {
          changed: false,
          usedPatch: false,
          autoPatched: 0,
          current: s.current,
          best: s.best,
          patchCards: s.patchCards
        };
      } else if (gap === 1) {
        s.current += 1;
      } else {
        var missed = gap - 1;
        if (missed <= s.patchCards) {
          s.patchCards -= missed;
          autoPatched = missed;
          usedPatch = true;
          s.current += 1;
        } else {
          s.current = 1;
        }
      }
    }

    s.lastDate = today;
    if (s.current > s.best) s.best = s.current;
    s.totalDays += 1;

    return {
      changed: true,
      usedPatch: usedPatch,
      autoPatched: autoPatched,
      current: s.current,
      best: s.best,
      patchCards: s.patchCards
    };
  }

  return {
    MAX_PATCH_CARDS: MAX_PATCH_CARDS,
    defaultStreak: defaultStreak,
    ensureStreak: ensureStreak,
    grantWeeklyPatch: grantWeeklyPatch,
    recordStudyDay: recordStudyDay
  };
});
