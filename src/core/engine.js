/* 股市新手村 · 决策剧场引擎（纯逻辑，无 DOM、无存储；时间一律由调用方注入 now）
 * 职责：进度读写、剧情推进、探索热点、可选复盘/练习/测试结算、错题本复习、每日小剧场。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(
      require('./util.js'),
      require('./streak.js'),
      require('./grading.js'),
      require('./wrongbook.js'),
      require('./badges.js')
    );
  } else {
    root.VillageEngine = factory(
      root.VillageUtil,
      root.VillageStreak,
      root.VillageGrading,
      root.VillageWrongBook,
      root.VillageBadges
    );
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Util, Streak, Grading, WrongBook, Badges) {
  'use strict';

  var VERSION = 1;

  var XP = {
    CARD_UNLOCK: 2,
    REVIEW_FIRST: 5,
    PRACTICE_DONE: 15,
    WRONGBOOK_MASTERED: 5,
    QUIZ_PER_TEN_PERCENT: 10
  };

  /* ---------------- 进度结构与规范化 ---------------- */

  function ensureOptionalState(p, levelId) {
    var o = p.optional[levelId];
    if (!o || typeof o !== 'object' || Array.isArray(o)) {
      o = {};
      p.optional[levelId] = o;
    }
    if (typeof o.reviewDone !== 'boolean') o.reviewDone = false;
    if (typeof o.practiceDone !== 'boolean') o.practiceDone = false;
    if (!o.practiceAnswered || typeof o.practiceAnswered !== 'object' || Array.isArray(o.practiceAnswered)) {
      o.practiceAnswered = {};
    }
    if (typeof o.quizDone !== 'boolean') o.quizDone = false;
    if (typeof o.quizBest !== 'number' || !isFinite(o.quizBest)) o.quizBest = 0;
    if (o.quizLast === undefined || (o.quizLast !== null && (typeof o.quizLast !== 'number' || !isFinite(o.quizLast)))) {
      o.quizLast = null;
    }
    if (!Number.isInteger(o.quizAttempts) || o.quizAttempts < 0) o.quizAttempts = 0;
    return o;
  }

  function ensureLevelState(p, levelId) {
    var st = p.story[levelId];
    if (!st || typeof st !== 'object' || Array.isArray(st)) {
      st = {};
      p.story[levelId] = st;
    }
    if (!Number.isInteger(st.sceneIndex) || st.sceneIndex < 0) st.sceneIndex = 0;
    if (typeof st.started !== 'boolean') st.started = false;
    if (typeof st.completed !== 'boolean') st.completed = false;
    if (typeof st.completedAt !== 'string') st.completedAt = null;
    if (!st.visitedHotspots || typeof st.visitedHotspots !== 'object' || Array.isArray(st.visitedHotspots)) {
      st.visitedHotspots = {};
    }
    if (!st.choices || typeof st.choices !== 'object' || Array.isArray(st.choices)) {
      st.choices = {};
    }
    if (!st.orders || typeof st.orders !== 'object' || Array.isArray(st.orders)) {
      st.orders = {};
    }
    return st;
  }

  /** 原地规范化进度对象；缺失字段补默认，不把缺失值当“已完成”。 */
  function ensureProgress(progress, now) {
    var p = progress && typeof progress === 'object' && !Array.isArray(progress) ? progress : {};
    p.version = VERSION;

    if (typeof p.xp !== 'number' || !isFinite(p.xp) || p.xp < 0) {
      p.xp = Number.isFinite(p.xp) && p.xp > 0 ? Math.floor(p.xp) : 0;
    } else {
      p.xp = Math.floor(p.xp);
    }
    if (typeof p.createdAt !== 'string') p.createdAt = now ? now.toISOString() : null;

    p.streak = Streak.ensureStreak(p.streak);
    p.wrongBook = WrongBook.ensureWrongBook(p.wrongBook);

    if (!p.badges || typeof p.badges !== 'object' || Array.isArray(p.badges)) p.badges = {};
    if (!p.knowledge || typeof p.knowledge !== 'object' || Array.isArray(p.knowledge)) p.knowledge = {};
    if (!p.story || typeof p.story !== 'object' || Array.isArray(p.story)) p.story = {};
    if (!p.optional || typeof p.optional !== 'object' || Array.isArray(p.optional)) p.optional = {};

    if (!p.daily || typeof p.daily !== 'object' || Array.isArray(p.daily)) p.daily = {};
    if (typeof p.daily.lastDate !== 'string') p.daily.lastDate = null;
    if (typeof p.daily.miniTheaterId !== 'string') p.daily.miniTheaterId = null;
    if (typeof p.daily.doneToday !== 'boolean') p.daily.doneToday = false;
    if (typeof p.daily.choice !== 'string') p.daily.choice = null;

    if (!p.settings || typeof p.settings !== 'object' || Array.isArray(p.settings)) p.settings = {};
    if (typeof p.settings.sound !== 'boolean') p.settings.sound = true;
    if (!Number.isInteger(p.settings.storySpeed) || p.settings.storySpeed < 0 || p.settings.storySpeed > 4) p.settings.storySpeed = 2;
    if (typeof p.settings.storyVoice !== 'boolean') p.settings.storyVoice = true;
    if (typeof p.settings.unlockAll !== 'boolean') p.settings.unlockAll = false;

    if (!p.stats || typeof p.stats !== 'object' || Array.isArray(p.stats)) p.stats = {};
    if (!Number.isInteger(p.stats.choicesAnswered) || p.stats.choicesAnswered < 0) p.stats.choicesAnswered = 0;
    if (!Number.isInteger(p.stats.hotspotsVisited) || p.stats.hotspotsVisited < 0) p.stats.hotspotsVisited = 0;
    if (!Number.isInteger(p.stats.practiceAnswered) || p.stats.practiceAnswered < 0) p.stats.practiceAnswered = 0;
    if (!Number.isInteger(p.stats.quizzesTaken) || p.stats.quizzesTaken < 0) p.stats.quizzesTaken = 0;

    return p;
  }

  function defaultProgress(now) {
    return ensureProgress({}, now);
  }

  /* ---------------- 内部小工具 ---------------- */

  function addXp(p, n) {
    if (n > 0) p.xp += n;
  }

  function unlockCard(p, cardId, now) {
    if (!cardId) return false;
    if (p.knowledge[cardId]) return false;
    p.knowledge[cardId] = now.toISOString();
    return true;
  }

  function markStudied(p, now) {
    return Streak.recordStudyDay(p.streak, now);
  }

  function finalize(p, allBadges, now) {
    return Badges.evaluateBadges(p, allBadges, now);
  }

  function completeCurrentLevel(p, level, now) {
    var st = ensureLevelState(p, level.id);
    if (st.completed) return { levelCompleted: false, bonusXp: 0 };
    st.completed = true;
    st.completedAt = now.toISOString();
    var bonus = level.completeXp || 0;
    addXp(p, bonus);
    return { levelCompleted: true, bonusXp: bonus };
  }

  /* ---------------- 每日状态 ---------------- */

  /**
   * 跨天同步：重置每日小剧场、按日期稳定轮换当天小剧场、每周补签卡发放。
   * 不改变连续学习 current（断签在下次 markStudied 时结算）。
   */
  function syncDaily(progress, now, theaters) {
    var p = ensureProgress(progress, now);
    var list = Array.isArray(theaters) ? theaters : [];
    var today = Util.todayKey(now);
    var patchGained = Streak.grantWeeklyPatch(p.streak, now);
    var newDay = false;

    if (p.daily.lastDate !== today) {
      newDay = true;
      p.daily.lastDate = today;
      p.daily.doneToday = false;
      p.daily.choice = null;
      if (list.length > 0) {
        var idx = ((Util.dayNumber(now) % list.length) + list.length) % list.length;
        p.daily.miniTheaterId = list[idx].id;
      } else {
        p.daily.miniTheaterId = null;
      }
    } else if (!p.daily.miniTheaterId && list.length > 0) {
      var idx2 = ((Util.dayNumber(now) % list.length) + list.length) % list.length;
      p.daily.miniTheaterId = list[idx2].id;
    }

    return {
      newDay: newDay,
      patchGained: patchGained,
      patchCards: p.streak.patchCards,
      theaterId: p.daily.miniTheaterId
    };
  }

  function getTodayTheater(progress, theaters, now) {
    var p = ensureProgress(progress, now);
    var list = Array.isArray(theaters) ? theaters : [];
    if (list.length === 0) return null;
    if (p.daily.miniTheaterId) {
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === p.daily.miniTheaterId) return list[i];
      }
    }
    var idx = ((Util.dayNumber(now) % list.length) + list.length) % list.length;
    return list[idx];
  }

  /* ---------------- 主线关卡 ---------------- */

  function startLevel(progress, levelId) {
    var p = ensureProgress(progress);
    var st = ensureLevelState(p, levelId);
    if (!st.completed) st.started = true;
    return st;
  }

  function currentScene(progress, level) {
    var p = ensureProgress(progress);
    var st = ensureLevelState(p, level.id);
    if (st.completed || st.sceneIndex >= level.scenes.length) return null;
    return level.scenes[st.sceneIndex];
  }

  function answerChoice(progress, level, sceneId, optionId, now, allBadges) {
    var p = ensureProgress(progress, now);
    var st = ensureLevelState(p, level.id);
    if (st.completed) return { ok: false, reason: 'level-completed' };
    var idx = st.sceneIndex;
    var scene = level.scenes[idx];
    if (!scene || scene.id !== sceneId) return { ok: false, reason: 'not-current-scene' };
    if (scene.type !== 'choice') return { ok: false, reason: 'not-choice' };
    var option = null;
    var options = scene.options || [];
    for (var i = 0; i < options.length; i++) {
      if (options[i].id === optionId) { option = options[i]; break; }
    }
    if (!option) return { ok: false, reason: 'invalid-option' };

    st.choices[sceneId] = optionId;
    p.stats.choicesAnswered += 1;

    var xpGained = scene.xp || 0;
    var cardUnlocked = false;
    if (scene.cardId && unlockCard(p, scene.cardId, now)) {
      cardUnlocked = true;
      xpGained += XP.CARD_UNLOCK;
    }
    addXp(p, xpGained);
    st.sceneIndex = idx + 1;

    var study = markStudied(p, now);

    var levelCompleted = false;
    if (st.sceneIndex >= level.scenes.length) {
      var c = completeCurrentLevel(p, level, now);
      levelCompleted = c.levelCompleted;
      xpGained += c.bonusXp;
    }

    var newBadges = finalize(p, allBadges, now);
    var next = st.sceneIndex < level.scenes.length ? level.scenes[st.sceneIndex] : null;

    return {
      ok: true,
      option: option,
      xpGained: xpGained,
      cardUnlocked: cardUnlocked,
      levelCompleted: levelCompleted,
      nextSceneId: next ? next.id : null,
      usedPatch: study.usedPatch,
      autoPatched: study.autoPatched,
      newBadges: newBadges
    };
  }

  function advanceStory(progress, level, sceneId, now, allBadges) {
    var p = ensureProgress(progress, now);
    var st = ensureLevelState(p, level.id);
    if (st.completed) return { ok: false, reason: 'level-completed' };
    var idx = st.sceneIndex;
    var scene = level.scenes[idx];
    if (!scene || scene.id !== sceneId) return { ok: false, reason: 'not-current-scene' };
    if (scene.type !== 'story') return { ok: false, reason: 'not-story' };

    st.sceneIndex = idx + 1;
    var study = markStudied(p, now);

    var xpGained = 0;
    var levelCompleted = false;
    if (st.sceneIndex >= level.scenes.length) {
      var c = completeCurrentLevel(p, level, now);
      levelCompleted = c.levelCompleted;
      xpGained += c.bonusXp;
    }

    var newBadges = finalize(p, allBadges, now);
    var next = st.sceneIndex < level.scenes.length ? level.scenes[st.sceneIndex] : null;

    return {
      ok: true,
      xpGained: xpGained,
      levelCompleted: levelCompleted,
      nextSceneId: next ? next.id : null,
      usedPatch: study.usedPatch,
      autoPatched: study.autoPatched,
      newBadges: newBadges
    };
  }

  /* ---------------- 模拟下单（order 场景） ---------------- */

  /** 校验 order 场景的下单输入；不修改进度。规则口径见 docs/CONTENT_SPEC.md §5.4。 */
  function validateOrder(scene, input) {
    var errs = [];
    var o = input && typeof input === 'object' ? input : {};
    var q = (scene && scene.quote) || {};
    var acct = (scene && scene.account) || {};
    var stock = (scene && scene.stock) || {};
    var type = o.type === 'limit' || o.type === 'market' ? o.type : null;
    var price = typeof o.price === 'number' ? o.price : Number(o.price);
    var qty = typeof o.quantity === 'number' ? o.quantity : Number(o.quantity);

    if (type !== 'limit') {
      errs.push('这单请用限价委托：把最多愿意出的价格写进委托，成交价不会高于它。');
    }
    if (!isFinite(price) || price <= 0) {
      errs.push('委托价格要填大于 0 的数字。');
    } else {
      if (Math.abs(price * 100 - Math.round(price * 100)) > 1e-6) {
        errs.push('委托价格的最小变动单位是 0.01 元。');
      }
      if (isFinite(q.limitDown) && price < q.limitDown - 1e-9) {
        errs.push('委托价格不能低于当日跌停价 ' + Number(q.limitDown).toFixed(2) + ' 元。');
      }
      if (isFinite(q.limitUp) && price > q.limitUp + 1e-9) {
        errs.push('委托价格不能高于当日涨停价 ' + Number(q.limitUp).toFixed(2) + ' 元。');
      }
      if (isFinite(q.last) && price > q.last + 1e-9) {
        errs.push('委托价别追高：限价买入价不要高于现价 ' + Number(q.last).toFixed(2) + ' 元。');
      }
    }
    if (!isFinite(qty) || qty <= 0 || Math.floor(qty) !== qty) {
      errs.push('委托数量必须是正整数。');
    } else {
      var board = stock.board || 'main';
      if (board === 'main' || board === 'gem') {
        if (qty % 100 !== 0) errs.push('主板 / 创业板买入数量须为 100 股（1 手）的整数倍。');
      } else if (board === 'star') {
        if (qty < 200) errs.push('科创板买入数量至少 200 股。');
      } else if (board === 'bse') {
        if (qty < 100) errs.push('北交所买入数量至少 100 股。');
      }
    }
    if (isFinite(price) && isFinite(qty) && price > 0 && qty > 0 && isFinite(acct.cash)) {
      if (price * qty > acct.cash + 1e-9) {
        errs.push('按 ' + price.toFixed(2) + ' 元 × ' + qty + ' 股算，金额 ' + (price * qty).toFixed(2) + ' 元，超过可用资金 ' + Number(acct.cash).toFixed(2) + ' 元。');
      }
    }
    if (isFinite(price) && isFinite(qty) && price > 0 && qty > 0 && scene && scene.budget != null && isFinite(scene.budget)) {
      var fees = scene.fees || {};
      var amount = price * qty;
      var round2 = function (v) { return Math.round(v * 100) / 100; };
      var comm = typeof fees.commissionRate === 'number' ? amount * fees.commissionRate : 0;
      if (fees.commissionMin != null) comm = Math.max(comm, fees.commissionMin);
      var transfer = typeof fees.transferRate === 'number' ? amount * fees.transferRate : 0;
      var stamp = typeof fees.stampRate === 'number' && scene.order && scene.order.side === 'sell' ? amount * fees.stampRate : 0;
      var total = round2(amount + round2(comm) + round2(transfer) + round2(stamp));
      if (total > Number(scene.budget) + 1e-9) {
        errs.push('按 ' + price.toFixed(2) + ' 元 × ' + qty + ' 股算，含示例费用共 ' + total.toFixed(2) + ' 元，超过本单预算 ' + Number(scene.budget).toFixed(2) + ' 元。');
      }
    }
    return { ok: errs.length === 0, errors: errs, message: errs[0] || '', type: type, price: price, quantity: qty };
  }

  /** 提交模拟下单；合法则记入 orders、发成长值并推进到下一幕。 */
  function submitOrder(progress, level, sceneId, input, now, allBadges) {
    var p = ensureProgress(progress, now);
    var st = ensureLevelState(p, level.id);
    if (st.completed) return { ok: false, reason: 'level-completed' };
    var idx = st.sceneIndex;
    var scene = level.scenes[idx];
    if (!scene || scene.id !== sceneId) return { ok: false, reason: 'not-current-scene' };
    if (scene.type !== 'order') return { ok: false, reason: 'not-order' };

    var check = validateOrder(scene, input);
    if (!check.ok) {
      return { ok: false, reason: 'invalid-order', message: check.message, errors: check.errors };
    }

    st.orders[sceneId] = {
      type: check.type,
      price: check.price,
      quantity: check.quantity,
      submittedAt: now instanceof Date ? now.toISOString() : null
    };
    p.stats.choicesAnswered += 1;

    var xpGained = scene.xp || 0;
    var cardUnlocked = false;
    if (scene.cardId && unlockCard(p, scene.cardId, now)) {
      cardUnlocked = true;
      xpGained += XP.CARD_UNLOCK;
    }
    addXp(p, xpGained);
    st.sceneIndex = idx + 1;

    var study = markStudied(p, now);

    var levelCompleted = false;
    if (st.sceneIndex >= level.scenes.length) {
      var c = completeCurrentLevel(p, level, now);
      levelCompleted = c.levelCompleted;
      xpGained += c.bonusXp;
    }

    var newBadges = finalize(p, allBadges, now);
    var next = st.sceneIndex < level.scenes.length ? level.scenes[st.sceneIndex] : null;

    return {
      ok: true,
      success: scene.success || '',
      order: { type: check.type, price: check.price, quantity: check.quantity },
      xpGained: xpGained,
      cardUnlocked: cardUnlocked,
      levelCompleted: levelCompleted,
      nextSceneId: next ? next.id : null,
      usedPatch: study.usedPatch,
      autoPatched: study.autoPatched,
      newBadges: newBadges
    };
  }

  function visitHotspot(progress, level, sceneId, hotspotId, now, allBadges) {
    var p = ensureProgress(progress, now);
    var st = ensureLevelState(p, level.id);
    if (st.completed) return { ok: false, reason: 'level-completed' };
    var idx = st.sceneIndex;
    var scene = level.scenes[idx];
    if (!scene || scene.id !== sceneId) return { ok: false, reason: 'not-current-scene' };
    if (scene.type !== 'explore') return { ok: false, reason: 'not-explore' };

    var hotspots = scene.hotspots || [];
    var hotspot = null;
    for (var i = 0; i < hotspots.length; i++) {
      if (hotspots[i].id === hotspotId) { hotspot = hotspots[i]; break; }
    }
    if (!hotspot) return { ok: false, reason: 'invalid-hotspot' };
    if (st.visitedHotspots[hotspotId]) return { ok: false, reason: 'already-visited' };

    st.visitedHotspots[hotspotId] = true;
    p.stats.hotspotsVisited += 1;

    var xpGained = 0;
    var cardUnlocked = false;
    if (hotspot.cardId && unlockCard(p, hotspot.cardId, now)) {
      cardUnlocked = true;
      xpGained += XP.CARD_UNLOCK;
    }
    addXp(p, xpGained);

    var study = markStudied(p, now);
    var newBadges = finalize(p, allBadges, now);

    var visitedCount = 0;
    for (var j = 0; j < hotspots.length; j++) {
      if (st.visitedHotspots[hotspots[j].id]) visitedCount += 1;
    }

    return {
      ok: true,
      xpGained: xpGained,
      cardUnlocked: cardUnlocked,
      visitedCount: visitedCount,
      totalHotspots: hotspots.length,
      allVisited: visitedCount === hotspots.length,
      usedPatch: study.usedPatch,
      autoPatched: study.autoPatched,
      newBadges: newBadges
    };
  }

  function finishExplore(progress, level, sceneId, now, allBadges) {
    var p = ensureProgress(progress, now);
    var st = ensureLevelState(p, level.id);
    if (st.completed) return { ok: false, reason: 'level-completed' };
    var idx = st.sceneIndex;
    var scene = level.scenes[idx];
    if (!scene || scene.id !== sceneId) return { ok: false, reason: 'not-current-scene' };
    if (scene.type !== 'explore') return { ok: false, reason: 'not-explore' };

    var hotspots = scene.hotspots || [];
    for (var i = 0; i < hotspots.length; i++) {
      if (!st.visitedHotspots[hotspots[i].id]) {
        return { ok: false, reason: 'hotspots-remaining', remaining: hotspots.length };
      }
    }

    st.sceneIndex = idx + 1;
    var study = markStudied(p, now);

    var xpGained = 0;
    var levelCompleted = false;
    if (st.sceneIndex >= level.scenes.length) {
      var c = completeCurrentLevel(p, level, now);
      levelCompleted = c.levelCompleted;
      xpGained += c.bonusXp;
    }

    var newBadges = finalize(p, allBadges, now);
    var next = st.sceneIndex < level.scenes.length ? level.scenes[st.sceneIndex] : null;

    return {
      ok: true,
      xpGained: xpGained,
      levelCompleted: levelCompleted,
      nextSceneId: next ? next.id : null,
      usedPatch: study.usedPatch,
      autoPatched: study.autoPatched,
      newBadges: newBadges
    };
  }

  /* ---------------- 总结幕可选内容 ---------------- */

  function applyReviewComplete(progress, levelId, now, allBadges) {
    var p = ensureProgress(progress, now);
    var o = ensureOptionalState(p, levelId);
    var xpGained = 0;
    var alreadyDone = o.reviewDone;
    if (!o.reviewDone) {
      o.reviewDone = true;
      xpGained = XP.REVIEW_FIRST;
      addXp(p, xpGained);
    }
    var study = markStudied(p, now);
    var newBadges = finalize(p, allBadges, now);
    return {
      xpGained: xpGained,
      alreadyDone: alreadyDone,
      usedPatch: study.usedPatch,
      autoPatched: study.autoPatched,
      newBadges: newBadges
    };
  }

  /**
   * 练习结算：answers = [{ questionId, correct }]。
   * 答错入错题本；整组练习首次答完 +15 XP（重做不再给分，答错仍会更新错题本）。
   */
  function applyPracticeResult(progress, level, answers, now, allBadges) {
    var p = ensureProgress(progress, now);
    var o = ensureOptionalState(p, level.id);
    var list = Array.isArray(answers) ? answers : [];
    var wrongIds = [];

    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (!a || !a.questionId) continue;
      o.practiceAnswered[a.questionId] = true;
      p.stats.practiceAnswered += 1;
      if (!a.correct) {
        WrongBook.addWrong(p.wrongBook, a.questionId, now);
        wrongIds.push(a.questionId);
      }
    }

    var ids = (level.optional && level.optional.practiceQuestionIds) || [];
    var allDone = ids.length > 0 && ids.every(function (id) { return o.practiceAnswered[id] === true; });
    var xpGained = 0;
    if (allDone && !o.practiceDone) {
      o.practiceDone = true;
      xpGained += XP.PRACTICE_DONE;
      addXp(p, xpGained);
    }

    var study = markStudied(p, now);
    var newBadges = finalize(p, allBadges, now);

    return {
      xpGained: xpGained,
      allDone: allDone,
      practiceDone: o.practiceDone,
      wrongIds: wrongIds,
      usedPatch: study.usedPatch,
      autoPatched: study.autoPatched,
      newBadges: newBadges
    };
  }

  /**
   * 测试结算：answers = [{ questionId, correct }]。
   * 答错入错题本；成绩取最高分，按“最高分每提高 10%（向下取整）奖励 10 XP”。
   */
  function applyQuizResult(progress, level, answers, now, allBadges) {
    var p = ensureProgress(progress, now);
    var list = Array.isArray(answers) ? answers : [];
    var wrongIds = [];
    var correctCount = 0;

    for (var i = 0; i < list.length; i++) {
      var a = list[i];
      if (!a || !a.questionId) continue;
      if (a.correct) {
        correctCount += 1;
      } else {
        WrongBook.addWrong(p.wrongBook, a.questionId, now);
        wrongIds.push(a.questionId);
      }
    }

    var total = list.length;
    var score = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    var o = ensureOptionalState(p, level.id);
    var prevBest = o.quizBest || 0;
    var best = Math.max(prevBest, score);
    var xpGained = Math.floor((best - prevBest) / 10) * XP.QUIZ_PER_TEN_PERCENT;
    if (xpGained < 0) xpGained = 0;
    if (xpGained > 0) addXp(p, xpGained);

    o.quizBest = best;
    o.quizLast = score;
    o.quizDone = true;
    o.quizAttempts += 1;
    p.stats.quizzesTaken += 1;

    var study = markStudied(p, now);
    var newBadges = finalize(p, allBadges, now);

    return {
      score: score,
      best: best,
      xpGained: xpGained,
      wrongIds: wrongIds,
      usedPatch: study.usedPatch,
      autoPatched: study.autoPatched,
      newBadges: newBadges
    };
  }

  /* ---------------- 错题本复习 ---------------- */

  function applyWrongBookReview(progress, questionId, correct, now, allBadges) {
    var p = ensureProgress(progress, now);
    var res = WrongBook.reviewAnswer(p.wrongBook, questionId, correct, now);
    if (!res.entry) return { ok: false, reason: 'not-in-wrongbook' };

    var xpGained = 0;
    if (res.newlyMastered) {
      xpGained = XP.WRONGBOOK_MASTERED;
      addXp(p, xpGained);
    }

    var study = markStudied(p, now);
    var newBadges = finalize(p, allBadges, now);

    return {
      ok: true,
      mastered: res.mastered,
      newlyMastered: res.newlyMastered,
      xpGained: xpGained,
      usedPatch: study.usedPatch,
      autoPatched: study.autoPatched,
      newBadges: newBadges
    };
  }

  /* ---------------- 每日小剧场 ---------------- */

  function applyDailyTheater(progress, theater, optionId, now, allBadges) {
    var p = ensureProgress(progress, now);
    if (!theater) return { ok: false, reason: 'no-theater' };
    if (p.daily.miniTheaterId !== theater.id) return { ok: false, reason: 'not-today-theater' };
    if (p.daily.doneToday) return { ok: false, reason: 'done-today' };

    var options = theater.options || [];
    var option = null;
    for (var i = 0; i < options.length; i++) {
      if (options[i].id === optionId) { option = options[i]; break; }
    }
    if (!option) return { ok: false, reason: 'invalid-option' };

    p.daily.doneToday = true;
    p.daily.choice = optionId;

    var xpGained = theater.xp || 0;
    var cardUnlocked = false;
    if (theater.cardId && unlockCard(p, theater.cardId, now)) {
      cardUnlocked = true;
      xpGained += XP.CARD_UNLOCK;
    }
    addXp(p, xpGained);

    var study = markStudied(p, now);
    var newBadges = finalize(p, allBadges, now);

    return {
      ok: true,
      option: option,
      xpGained: xpGained,
      cardUnlocked: cardUnlocked,
      usedPatch: study.usedPatch,
      autoPatched: study.autoPatched,
      newBadges: newBadges
    };
  }

  /* ---------------- 聚合查询 ---------------- */

  function getXpInfo(progress) {
    var p = ensureProgress(progress);
    var rank = Util.rankForXp(p.xp);
    var next = Util.nextRank(p.xp);
    return {
      xp: p.xp,
      rank: rank,
      nextRank: next,
      toNext: next ? Math.max(0, next.minXp - p.xp) : 0
    };
  }

  function getDueCount(progress, now) {
    var p = ensureProgress(progress);
    return WrongBook.dueEntries(p.wrongBook, now).length;
  }

  /**
   * 纪律分（终局结算用）：按已做出的抉择统计。
   * best = 2 分、ok = 1 分、risky = 0 分；只用于这一关的复盘，不是收益预测。
   */
  function disciplineScore(progress, level) {
    var p = ensureProgress(progress);
    var st = p.story[level.id];
    var score = 0, max = 0, best = 0, ok = 0, risky = 0, answered = 0;
    var scenes = level.scenes || [];
    for (var i = 0; i < scenes.length; i++) {
      if (scenes[i].type !== 'choice') continue;
      max += 2;
      var chosen = st && st.choices ? st.choices[scenes[i].id] : null;
      if (!chosen) continue;
      var option = null;
      var options = scenes[i].options || [];
      for (var j = 0; j < options.length; j++) {
        if (options[j].id === chosen) { option = options[j]; break; }
      }
      if (!option) continue;
      answered += 1;
      if (option.quality === 'best') { best += 1; score += 2; }
      else if (option.quality === 'ok') { ok += 1; score += 1; }
      else { risky += 1; }
    }
    return { score: score, max: max, best: best, ok: ok, risky: risky, answered: answered };
  }

  return {
    VERSION: VERSION,
    XP: XP,
    defaultProgress: defaultProgress,
    ensureProgress: ensureProgress,
    ensureLevelState: ensureLevelState,
    ensureOptionalState: ensureOptionalState,
    syncDaily: syncDaily,
    getTodayTheater: getTodayTheater,
    startLevel: startLevel,
    currentScene: currentScene,
    answerChoice: answerChoice,
    advanceStory: advanceStory,
    validateOrder: validateOrder,
    submitOrder: submitOrder,
    visitHotspot: visitHotspot,
    finishExplore: finishExplore,
    applyReviewComplete: applyReviewComplete,
    applyPracticeResult: applyPracticeResult,
    applyQuizResult: applyQuizResult,
    applyWrongBookReview: applyWrongBookReview,
    applyDailyTheater: applyDailyTheater,
    getXpInfo: getXpInfo,
    getDueCount: getDueCount,
    disciplineScore: disciplineScore,
    gradeQuestion: Grading.gradeQuestion
  };
});
