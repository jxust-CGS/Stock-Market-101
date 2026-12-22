/* 股市新手村 · 勋章判定（纯函数，条件写死在代码里，不依赖内容自述）
 * 已得勋章永不回收：进度里一旦记录，之后条件变化也不删除。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./wrongbook.js'));
  } else {
    root.VillageBadges = factory(root.VillageWrongBook);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (WrongBook) {
  'use strict';

  /** 各勋章当前是否满足条件（可验证的进度事实） */
  function conditions(progress) {
    var p = progress || {};
    var story = p.story || {};
    return {
      'badge-clear-mind': !!(story.prologue && story.prologue.completed),
      'badge-map': !!(story.level1 && story.level1.completed),
      'badge-chart': !!(story.level2 && story.level2.completed),
      'badge-ledger': !!(story.level3 && story.level3.completed),
      'badge-order': !!(story.level4 && story.level4.completed),
      'badge-calm': !!(story.level5 && story.level5.completed),
      'badge-timeline': !!(story.finale && story.finale.completed),
      'badge-fix': WrongBook.masteredCount(p.wrongBook) > 0,
      'badge-streak-3': !!(p.streak && p.streak.best >= 3)
    };
  }

  /**
   * 检查并颁发勋章。返回本次新解锁的勋章定义数组（按 allBadges 顺序）。
   * progress.badges 记录 { [badgeId]: unlockedAt(ISO) }。
   */
  function evaluateBadges(progress, allBadges, now) {
    var p = progress;
    if (!p.badges || typeof p.badges !== 'object' || Array.isArray(p.badges)) p.badges = {};
    var met = conditions(p);
    var newly = [];
    var defs = Array.isArray(allBadges) ? allBadges : [];
    for (var i = 0; i < defs.length; i++) {
      var def = defs[i];
      if (!def || !def.id) continue;
      if (!met[def.id]) continue;
      if (p.badges[def.id]) continue;
      p.badges[def.id] = now.toISOString();
      newly.push(def);
    }
    return newly;
  }

  function isEarned(progress, badgeId) {
    return !!(progress && progress.badges && progress.badges[badgeId]);
  }

  function earnedCount(progress) {
    if (!progress || !progress.badges) return 0;
    return Object.keys(progress.badges).length;
  }

  return {
    conditions: conditions,
    evaluateBadges: evaluateBadges,
    isEarned: isEarned,
    earnedCount: earnedCount
  };
});
