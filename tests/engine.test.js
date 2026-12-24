'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Util = require('../src/core/util.js');
const Engine = require('../src/core/engine.js');
const { story, badges, theaters } = require('../content/index.js');

const day = (y, m, d) => new Date(y, m - 1, d, 10, 0, 0);
const prologue = story.levels[0];
const level1 = story.levels[1];
const level2 = story.levels[2];

function playLevel(p, level, now, allBadges) {
  Engine.startLevel(p, level.id);
  let guard = 0;
  for (;;) {
    const scene = Engine.currentScene(p, level);
    if (!scene) break;
    if (++guard > 200) throw new Error('场景循环保护触发');
    if (scene.type === 'story') {
      const r = Engine.advanceStory(p, level, scene.id, now, allBadges);
      assert.equal(r.ok, true, `advanceStory 失败：${r.reason}`);
    } else if (scene.type === 'choice') {
      const r = Engine.answerChoice(p, level, scene.id, scene.options[0].id, now, allBadges);
      assert.equal(r.ok, true, `answerChoice 失败：${r.reason}`);
    } else if (scene.type === 'explore') {
      for (const h of scene.hotspots) {
        const r = Engine.visitHotspot(p, level, scene.id, h.id, now, allBadges);
        assert.equal(r.ok, true, `visitHotspot 失败：${r.reason}`);
      }
      const r = Engine.finishExplore(p, level, scene.id, now, allBadges);
      assert.equal(r.ok, true, `finishExplore 失败：${r.reason}`);
    } else if (scene.type === 'order') {
      const board = (scene.stock && scene.stock.board) || 'main';
      const q = scene.quote || {};
      const price = Math.floor(Number(q.last) * 100) / 100;
      const step = board === 'main' || board === 'gem' ? 100 : 1;
      let qty = board === 'star' ? 200 : 100;
      const cash = Number(scene.account && scene.account.cash);
      if (isFinite(cash) && price * qty > cash) {
        qty = Math.floor(cash / price / step) * step;
      }
      const r = Engine.submitOrder(p, level, scene.id, { type: 'limit', price, quantity: qty }, now, allBadges);
      assert.equal(r.ok, true, `submitOrder 失败：${r.reason || r.message}`);
    } else {
      throw new Error(`未知场景类型：${scene.type}`);
    }
  }
  return p;
}

test('新进度：结构完整，初始为 0 经验与村民段位', () => {
  const p = Engine.defaultProgress(day(2026, 12, 17));
  assert.equal(p.version, 1);
  assert.equal(p.xp, 0);
  assert.equal(p.streak.current, 0);
  assert.deepEqual(p.knowledge, {});
  assert.deepEqual(p.badges, {});
  assert.equal(p.settings.sound, true);
  assert.equal(p.settings.storySpeed, 2);
  assert.equal(p.settings.storyVoice, true);
  assert.equal(p.settings.unlockAll, false);
  assert.equal(Engine.getXpInfo(p).rank.name, '村民');
  assert.equal(Engine.getXpInfo(p).nextRank.name, '学徒');
  assert.equal(Engine.getXpInfo(p).toNext, 100);
});

test('对话播放速度：仅接受 0–4 的整数档位，非法值回落到默认 1×（2）', () => {
  const p = Engine.defaultProgress(day(2026, 12, 17));
  assert.equal(p.settings.storySpeed, 2);
  p.settings.storySpeed = 4;
  assert.equal(Engine.ensureProgress(p, day(2026, 12, 17)).settings.storySpeed, 4);
  const badValues = [-1, 5, 1.5, '3', null, undefined];
  for (const bad of badValues) {
    p.settings.storySpeed = bad;
    Engine.ensureProgress(p, day(2026, 12, 17));
    assert.equal(p.settings.storySpeed, 2);
  }
});

test('对话语音播报：默认开启，非布尔值归一化为 true', () => {
  const p = Engine.defaultProgress(day(2026, 12, 17));
  assert.equal(p.settings.storyVoice, true);
  p.settings.storyVoice = false;
  assert.equal(Engine.ensureProgress(p, day(2026, 12, 17)).settings.storyVoice, false);
  const badValues = ['false', 0, 1, null, undefined];
  for (const bad of badValues) {
    p.settings.storyVoice = bad;
    Engine.ensureProgress(p, day(2026, 12, 17));
    assert.equal(p.settings.storyVoice, true);
  }
});

test('开放所有关卡：默认关闭，布尔值原样保留，非布尔值归一化为 false', () => {
  const p = Engine.defaultProgress(day(2026, 12, 17));
  assert.equal(p.settings.unlockAll, false);
  p.settings.unlockAll = true;
  assert.equal(Engine.ensureProgress(p, day(2026, 12, 17)).settings.unlockAll, true);
  const badValues = ['true', 1, 0, null, undefined];
  for (const bad of badValues) {
    p.settings.unlockAll = bad;
    Engine.ensureProgress(p, day(2026, 12, 17));
    assert.equal(p.settings.unlockAll, false);
  }
});

test('序章：仅走主线（不点任何可选内容）即可通关并拿“清醒入场”', () => {
  const now = day(2026, 12, 17);
  const p = Engine.defaultProgress(now);
  playLevel(p, prologue, now, badges);

  assert.equal(p.story.prologue.completed, true);
  assert.equal(p.story.prologue.completedAt, now.toISOString());
  assert.equal(Engine.currentScene(p, prologue), null);
  // 4 个决策 ×10 + 4 张新卡 ×2 + 关卡完成 30
  assert.equal(p.xp, 4 * 10 + 4 * 2 + 30);
  assert.equal(Object.keys(p.knowledge).length, 4);
  assert.ok(p.badges['badge-clear-mind']);
  assert.equal(p.badges['badge-map'], undefined);
  assert.equal(Object.keys(p.wrongBook.items).length, 0, '不点可选内容不产生错题');
  assert.equal(p.streak.current, 1);
  assert.equal(p.optional.prologue, undefined, '未点可选就不创建可选记录');
});

test('序章 + 第 1 关全部通关：经验、图鉴与两枚主线勋章正确', () => {
  const now = day(2026, 12, 17);
  const p = Engine.defaultProgress(now);
  playLevel(p, prologue, now, badges);
  playLevel(p, level1, now, badges);

  assert.equal(p.story.level1.completed, true);
  // 第 1 关：8 个决策 ×10 + 8 张新卡 ×2 + 完成 50
  assert.equal(p.xp, 78 + 8 * 10 + 8 * 2 + 50);
  assert.equal(Object.keys(p.knowledge).length, 12);
  assert.ok(p.badges['badge-map']);
  assert.ok(p.badges['badge-clear-mind']);
  assert.deepEqual(
    Object.keys(p.badges).sort(),
    ['badge-clear-mind', 'badge-map']
  );
});

test('三关全部通关：第 2 关经验、图鉴与读图入门勋章正确', () => {
  const now = day(2026, 12, 17);
  const p = Engine.defaultProgress(now);
  playLevel(p, prologue, now, badges);
  playLevel(p, level1, now, badges);
  playLevel(p, level2, now, badges);

  assert.equal(p.story.level2.completed, true);
  // 第 2 关：8 个决策 ×10 + 8 张新卡 ×2 + 完成 50
  assert.equal(p.xp, 78 + 146 + 8 * 10 + 8 * 2 + 50);
  assert.equal(Object.keys(p.knowledge).length, 20);
  assert.ok(p.badges['badge-chart']);
  assert.deepEqual(
    Object.keys(p.badges).sort(),
    ['badge-chart', 'badge-clear-mind', 'badge-map']
  );
});

test('同一天重复推进不重复计连击与补签卡；跨天显示第 2 天', () => {
  const d1 = day(2026, 12, 17);
  const d2 = day(2026, 12, 18);
  const p = Engine.defaultProgress(d1);
  Engine.startLevel(p, 'prologue');
  assert.equal(Engine.advanceStory(p, prologue, 'p1', d1, badges).ok, true);
  const day2Start = p.streak.lastDate;
  assert.equal(day2Start, '2026-12-17');
  assert.equal(p.streak.current, 1);

  // 当前场景是选择 p2，先作答再推进 p3
  assert.equal(Engine.answerChoice(p, prologue, 'p2', 'a', d1, badges).ok, true);
  assert.equal(Engine.advanceStory(p, prologue, 'p3', d1, badges).ok, true); // 同日继续
  assert.equal(p.streak.current, 1);
  assert.equal(p.streak.totalDays, 1);

  // 次日：先答选择 p4，再推进故事 p5
  assert.equal(Engine.answerChoice(p, prologue, 'p4', 'a', d2, badges).ok, true);
  assert.equal(Engine.advanceStory(p, prologue, 'p5', d2, badges).ok, true); // 次日
  assert.equal(p.streak.current, 2);
  assert.equal(p.streak.lastDate, '2026-12-18');
  assert.equal(p.streak.totalDays, 2);
});

test('非法操作被拒绝且不改变进度', () => {
  const now = day(2026, 12, 17);
  const p = Engine.defaultProgress(now);
  Engine.startLevel(p, 'prologue');

  // 当前是 p1（story），直接回答后面的决策被拒绝
  let r = Engine.answerChoice(p, prologue, 'p2', 'a', now, badges);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not-current-scene');
  assert.equal(p.xp, 0);
  assert.equal(p.story.prologue.sceneIndex, 0);

  // 当前是 story，调用 advanceStory 用错 sceneId 被拒绝
  r = Engine.advanceStory(p, prologue, 'p2', now, badges);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not-current-scene');

  // 推进到 p2 后选择不存在的选项被拒绝
  Engine.advanceStory(p, prologue, 'p1', now, badges);
  r = Engine.answerChoice(p, prologue, 'p2', 'zzz', now, badges);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'invalid-option');
  assert.equal(p.story.prologue.sceneIndex, 1);
  assert.equal(p.xp, 0);

  // 已完成关卡再操作被拒绝
  const now2 = day(2026, 12, 18);
  const p2 = Engine.defaultProgress(now2);
  playLevel(p2, prologue, now2, badges);
  r = Engine.answerChoice(p2, prologue, 'p2', 'a', now2, badges);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'level-completed');
});

test('探索地图：热点未点完不能继续；重复点击不加经验；全部点亮后可前进', () => {
  const now = day(2026, 12, 17);
  const p = Engine.defaultProgress(now);
  Engine.startLevel(p, 'level1');
  Engine.advanceStory(p, level1, 'l1-1', now, badges); // 进入 l1-explore

  let r = Engine.finishExplore(p, level1, 'l1-explore', now, badges);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'hotspots-remaining');

  const exploreScene = level1.scenes.find((s) => s.id === 'l1-explore');
  const xpBefore = p.xp;
  r = Engine.visitHotspot(p, level1, 'l1-explore', 'boards', now, badges);
  assert.equal(r.ok, true);
  assert.equal(r.cardUnlocked, true);
  assert.equal(r.xpGained, 2);
  assert.equal(r.totalHotspots, 7);
  assert.equal(p.xp, xpBefore + 2);

  r = Engine.visitHotspot(p, level1, 'l1-explore', 'boards', now, badges);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'already-visited');
  assert.equal(p.xp, xpBefore + 2, '重复点击不加经验');

  r = Engine.visitHotspot(p, level1, 'l1-explore', 'nope', now, badges);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'invalid-hotspot');

  for (const h of exploreScene.hotspots) {
    if (h.id !== 'boards') {
      assert.equal(Engine.visitHotspot(p, level1, 'l1-explore', h.id, now, badges).ok, true);
    }
  }
  r = Engine.finishExplore(p, level1, 'l1-explore', now, badges);
  assert.equal(r.ok, true);
  assert.equal(Engine.currentScene(p, level1).id, 'l1-2');
});

test('总结幕·复盘学习：首次 +5 XP，重复不再给经验', () => {
  const now = day(2026, 12, 17);
  const p = Engine.defaultProgress(now);
  let r = Engine.applyReviewComplete(p, 'prologue', now, badges);
  assert.equal(r.xpGained, 5);
  assert.equal(r.alreadyDone, false);
  r = Engine.applyReviewComplete(p, 'prologue', now, badges);
  assert.equal(r.xpGained, 0);
  assert.equal(r.alreadyDone, true);
  assert.equal(p.xp, 5);
  assert.equal(p.optional.prologue.reviewDone, true);
});

test('总结幕·练习：答错入错题本；整组首次完成 +15 XP；重做不加分', () => {
  const now = day(2026, 12, 17);
  const p = Engine.defaultProgress(now);
  const ids = prologue.optional.practiceQuestionIds;

  const first = ids.map((qid, i) => ({ questionId: qid, correct: i !== ids.length - 1 }));
  let r = Engine.applyPracticeResult(p, prologue, first, now, badges);
  assert.equal(r.allDone, true);
  assert.equal(r.practiceDone, true);
  assert.equal(r.xpGained, 15);
  assert.deepEqual(r.wrongIds, [ids[ids.length - 1]]);
  assert.equal(p.xp, 15);
  assert.equal(p.wrongBook.items[ids[ids.length - 1]].wrongCount, 1);

  const second = ids.map((qid) => ({ questionId: qid, correct: true }));
  r = Engine.applyPracticeResult(p, prologue, second, now, badges);
  assert.equal(r.xpGained, 0, '重做不再给完成奖励');
  assert.equal(r.practiceDone, true);
  assert.equal(p.xp, 15);
});

test('总结幕·测试：按最佳分每提高 10% 给 10 XP；答错入错题本', () => {
  const now = day(2026, 12, 17);
  const p = Engine.defaultProgress(now);
  const ids = prologue.optional.quizQuestionIds;

  let r = Engine.applyQuizResult(p, prologue, ids.map((qid) => ({ questionId: qid, correct: false })), now, badges);
  assert.equal(r.score, 0);
  assert.equal(r.best, 0);
  assert.equal(r.xpGained, 0);
  assert.equal(r.wrongIds.length, ids.length);
  assert.equal(Object.keys(p.wrongBook.items).length, ids.length);
  assert.equal(p.optional.prologue.quizAttempts, 1);

  // 4 题中的 3 题答对：75% → floor(7.5) × 10 = 70 XP
  r = Engine.applyQuizResult(
    p,
    prologue,
    ids.map((qid, i) => ({ questionId: qid, correct: i !== 0 })),
    now,
    badges
  );
  assert.equal(r.score, 75);
  assert.equal(r.best, 75);
  assert.equal(r.xpGained, 70);
  assert.equal(p.xp, 70);

  // 满分 100%：提升 25% → 再 +20 XP
  r = Engine.applyQuizResult(p, prologue, ids.map((qid) => ({ questionId: qid, correct: true })), now, badges);
  assert.equal(r.score, 100);
  assert.equal(r.best, 100);
  assert.equal(r.xpGained, 20);
  assert.equal(p.xp, 90);
  assert.equal(p.optional.prologue.quizBest, 100);

  // 重考同样满分：不再给经验
  r = Engine.applyQuizResult(p, prologue, ids.map((qid) => ({ questionId: qid, correct: true })), now, badges);
  assert.equal(r.xpGained, 0);
  assert.equal(p.xp, 90);
  assert.equal(p.optional.prologue.quizAttempts, 4);
});

test('错题本复习：答对标记掌握、首次掌握 +5 XP 并解锁“知错能改”', () => {
  const now = day(2026, 12, 17);
  const p = Engine.defaultProgress(now);
  const ids = prologue.optional.practiceQuestionIds;
  Engine.applyPracticeResult(
    p,
    prologue,
    ids.map((qid) => ({ questionId: qid, correct: false })),
    now,
    badges
  );
  const qid = ids[0];
  const xpBefore = p.xp;

  let r = Engine.applyWrongBookReview(p, qid, true, now, badges);
  assert.equal(r.ok, true);
  assert.equal(r.mastered, true);
  assert.equal(r.newlyMastered, true);
  assert.equal(r.xpGained, 5);
  assert.equal(p.xp, xpBefore + 5);
  assert.equal(p.wrongBook.items[qid].mastered, true);
  assert.deepEqual(r.newBadges.map((b) => b.id), ['badge-fix']);
  assert.ok(p.badges['badge-fix']);

  r = Engine.applyWrongBookReview(p, qid, true, now, badges);
  assert.equal(r.newlyMastered, false);
  assert.equal(r.xpGained, 0);
  assert.equal(r.newBadges.length, 0);

  r = Engine.applyWrongBookReview(p, 'not-a-question', true, now, badges);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not-in-wrongbook');
});

test('每日小剧场：每天只可答一次；跨天重置并按日期轮换；连续 3 天解锁“三日不辍”', () => {
  const d1 = day(2026, 12, 17);
  const p = Engine.defaultProgress(d1);

  let s = Engine.syncDaily(p, d1, theaters);
  assert.equal(s.newDay, true);
  assert.equal(s.patchGained, 1);
  const t1 = Engine.getTodayTheater(p, theaters, d1);
  assert.ok(t1);
  assert.equal(p.daily.miniTheaterId, t1.id);

  const other = theaters.find((t) => t.id !== t1.id);
  let r = Engine.applyDailyTheater(p, other, other.options[0].id, d1, badges);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not-today-theater');

  r = Engine.applyDailyTheater(p, t1, t1.options[0].id, d1, badges);
  assert.equal(r.ok, true);
  assert.equal(r.xpGained, 22, '20 XP + 新知识卡 2 XP');
  assert.equal(p.daily.doneToday, true);
  assert.equal(p.daily.choice, t1.options[0].id);
  assert.equal(p.streak.current, 1);

  r = Engine.applyDailyTheater(p, t1, t1.options[0].id, d1, badges);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'done-today');

  const d2 = day(2026, 12, 18);
  s = Engine.syncDaily(p, d2, theaters);
  assert.equal(s.newDay, true);
  assert.equal(s.patchGained, 0);
  assert.equal(p.daily.doneToday, false);
  const t2 = Engine.getTodayTheater(p, theaters, d2);
  assert.notEqual(t2.id, t1.id, '按日期轮换到下一个');
  r = Engine.applyDailyTheater(p, t2, t2.options[0].id, d2, badges);
  assert.equal(r.ok, true);
  assert.equal(p.streak.current, 2);

  const d3 = day(2026, 12, 19);
  Engine.syncDaily(p, d3, theaters);
  const t3 = Engine.getTodayTheater(p, theaters, d3);
  assert.notEqual(t3.id, t2.id);
  r = Engine.applyDailyTheater(p, t3, t3.options[0].id, d3, badges);
  assert.equal(r.ok, true);
  assert.equal(p.streak.current, 3);
  assert.equal(p.streak.best, 3);
  assert.ok(r.newBadges.some((b) => b.id === 'badge-streak-3'), '第 3 天达成即时颁发');
  assert.ok(p.badges['badge-streak-3']);
});

test('跨天同步：未学习日不凭空增加连击；同一自然周不重复发补签卡', () => {
  const d1 = day(2026, 12, 17); // 周四
  const p = Engine.defaultProgress(d1);
  Engine.syncDaily(p, d1, theaters);
  assert.equal(p.streak.patchCards, 1);

  const d2 = day(2026, 12, 18);
  const s = Engine.syncDaily(p, d2, theaters);
  assert.equal(s.patchGained, 0);
  assert.equal(p.streak.current, 0, '没有学习动作就不增加连击');
  assert.equal(p.streak.patchCards, 1);

  const nextWeek = day(2026, 12, 21); // 下周一
  const s2 = Engine.syncDaily(p, nextWeek, theaters);
  assert.equal(s2.patchGained, 1);
  assert.equal(p.streak.patchCards, 2);
});

test('错题到期数量查询', () => {
  const now = day(2026, 12, 17);
  const p = Engine.defaultProgress(now);
  const ids = prologue.optional.practiceQuestionIds;
  Engine.applyPracticeResult(p, prologue, ids.map((qid) => ({ questionId: qid, correct: false })), now, badges);
  assert.equal(Engine.getDueCount(p, now), 0, '当天答错的题次日才到期');
  assert.equal(Engine.getDueCount(p, day(2026, 12, 18)), ids.length);
});

test('大段跨天 + 缺卡：断签重置，不回收已有勋章与图谱', () => {
  const d1 = day(2026, 12, 7);
  const p = Engine.defaultProgress(d1);
  playLevel(p, prologue, d1, badges);
  assert.equal(p.badges['badge-clear-mind'] !== undefined, true);

  // 12-07 学习后中断到 12-20：缺口 12 天，1 张补签卡不够
  const later = day(2026, 12, 20);
  Engine.syncDaily(p, later, theaters);
  const t = Engine.getTodayTheater(p, theaters, later);
  const r = Engine.applyDailyTheater(p, t, t.options[0].id, later, badges);
  assert.equal(r.ok, true);
  assert.equal(p.streak.current, 1);
  assert.equal(p.streak.best, 1);
  assert.ok(p.badges['badge-clear-mind'], '旧勋章仍在');
  for (const id of ['k0-stock', 'k0-return', 'k0-risk', 'k0-compound']) {
    assert.ok(p.knowledge[id], `图谱不丢：${id}`);
  }
});

test('gradeQuestion 通过引擎暴露', () => {
  assert.equal(Engine.gradeQuestion({ type: 'boolean', answer: true }, true).correct, true);
});

test('终局纪律分：按 best/ok/risky 结算，满分 2 × 选择数', () => {
  const now = day(2026, 12, 17);
  const p = Engine.defaultProgress(now);
  const finale = story.levels.find((l) => l.id === 'finale');
  const choiceScenes = finale.scenes.filter((s) => s.type === 'choice');
  assert.equal(choiceScenes.length, 8);
  assert.deepEqual(Engine.disciplineScore(p, finale), { score: 0, max: 16, best: 0, ok: 0, risky: 0, answered: 0 });

  const plan = ['best', 'best', 'best', 'ok', 'ok', 'risky', 'risky'];
  p.story.finale = { sceneIndex: 0, started: true, completed: false, visitedHotspots: [], choices: {} };
  for (let i = 0; i < plan.length; i++) {
    const sc = choiceScenes[i];
    const opt = sc.options.find((o) => o.quality === plan[i]);
    assert.ok(opt, `第 ${i + 1} 个选择缺少 ${plan[i]} 选项`);
    p.story.finale.choices[sc.id] = opt.id;
  }
  const r = Engine.disciplineScore(p, finale);
  assert.equal(r.max, 16);
  assert.equal(r.score, 8);
  assert.equal(r.best, 3);
  assert.equal(r.ok, 2);
  assert.equal(r.risky, 2);
  assert.equal(r.answered, 7);
});
