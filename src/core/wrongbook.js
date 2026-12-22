/* 股市新手村 · 错题本（纯函数，日期依赖由调用方注入 now）
 * 规则：练习/测试答错入本；错题本复习答对即“已掌握”（不要求连续对多次）；
 *       再次答错重新排期。复习间隔按累计答错次数取 1 / 3 / 7 / 15 天。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('./util.js'));
  } else {
    root.VillageWrongBook = factory(root.VillageUtil);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Util) {
  'use strict';

  var REVIEW_INTERVALS = [1, 3, 7, 15];

  function defaultWrongBook() {
    return { items: {} };
  }

  function ensureWrongBook(book) {
    var b = book || {};
    if (!b.items || typeof b.items !== 'object' || Array.isArray(b.items)) b.items = {};
    return b;
  }

  function intervalForWrongCount(wrongCount) {
    var idx = Math.max(0, Math.min(wrongCount - 1, REVIEW_INTERVALS.length - 1));
    return REVIEW_INTERVALS[idx];
  }

  function scheduleNext(entry, now, wrongCount) {
    var days = intervalForWrongCount(wrongCount);
    entry.nextReviewAt = Util.dateKey(Util.addDays(now, days));
  }

  /**
   * 记录一次答错（练习 / 测试 / 错题本复习都走这里）。
   * 返回该条错题记录。
   */
  function addWrong(book, questionId, now) {
    var b = ensureWrongBook(book);
    var entry = b.items[questionId];
    if (!entry) {
      entry = {
        questionId: questionId,
        wrongCount: 0,
        reviewCount: 0,
        addedAt: null,
        lastWrongAt: null,
        mastered: false,
        masteredAt: null,
        nextReviewAt: null
      };
      b.items[questionId] = entry;
    }
    var iso = now.toISOString();
    entry.wrongCount = (entry.wrongCount || 0) + 1;
    entry.mastered = false;
    entry.masteredAt = null;
    entry.lastWrongAt = iso;
    if (!entry.addedAt) entry.addedAt = iso;
    scheduleNext(entry, now, entry.wrongCount);
    return entry;
  }

  /**
   * 在错题本中复习一条错题。
   * 答对 → 标记掌握（mastered=true, masteredAt=now, nextReviewAt=null）
   * 答错 → 重新排期（同 addWrong，但计入复习次数）
   * 返回 { mastered, newlyMastered, entry }。
   */
  function reviewAnswer(book, questionId, correct, now) {
    var b = ensureWrongBook(book);
    var entry = b.items[questionId];
    if (!entry) return { mastered: false, newlyMastered: false, entry: null };

    var wasMastered = entry.mastered === true;
    entry.reviewCount = (entry.reviewCount || 0) + 1;

    if (correct) {
      entry.mastered = true;
      entry.masteredAt = now.toISOString();
      entry.nextReviewAt = null;
      return { mastered: true, newlyMastered: !wasMastered, entry: entry };
    }

    entry.wrongCount = (entry.wrongCount || 0) + 1;
    entry.mastered = false;
    entry.masteredAt = null;
    entry.lastWrongAt = now.toISOString();
    scheduleNext(entry, now, entry.wrongCount);
    return { mastered: false, newlyMastered: false, entry: entry };
  }

  /** 全部错题条目（按最近答错时间倒序） */
  function activeEntries(book) {
    var b = ensureWrongBook(book);
    return Object.keys(b.items)
      .map(function (id) { return b.items[id]; })
      .sort(function (x, y) {
        var a = x.lastWrongAt || x.addedAt || '';
        var c = y.lastWrongAt || y.addedAt || '';
        return a < c ? 1 : a > c ? -1 : 0;
      });
  }

  /** 今天（含已到期）应复习的未掌握错题 */
  function dueEntries(book, now) {
    var today = Util.todayKey(now);
    return activeEntries(book).filter(function (e) {
      return !e.mastered && (!e.nextReviewAt || e.nextReviewAt <= today);
    });
  }

  function masteredCount(book) {
    return activeEntries(book).filter(function (e) { return e.mastered; }).length;
  }

  function activeCount(book) {
    return Object.keys(ensureWrongBook(book).items).length;
  }

  return {
    REVIEW_INTERVALS: REVIEW_INTERVALS,
    defaultWrongBook: defaultWrongBook,
    ensureWrongBook: ensureWrongBook,
    intervalForWrongCount: intervalForWrongCount,
    addWrong: addWrong,
    reviewAnswer: reviewAnswer,
    activeEntries: activeEntries,
    dueEntries: dueEntries,
    masteredCount: masteredCount,
    activeCount: activeCount
  };
});
