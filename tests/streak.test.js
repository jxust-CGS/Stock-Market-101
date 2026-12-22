'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Util = require('../src/core/util.js');
const Streak = require('../src/core/streak.js');

const day = (y, m, d) => new Date(y, m - 1, d, 10, 0, 0);

test('首次学习：连击 1，同时领到本周 1 张补签卡', () => {
  const s = Streak.defaultStreak();
  const r = Streak.recordStudyDay(s, day(2026, 12, 7));
  assert.equal(r.changed, true);
  assert.equal(s.current, 1);
  assert.equal(s.best, 1);
  assert.equal(s.totalDays, 1);
  assert.equal(s.lastDate, '2026-12-07');
  assert.equal(s.patchCards, 1);
  assert.equal(s.patchWeek, '2026-12-07');
});

test('同一天重复学习幂等', () => {
  const s = Streak.defaultStreak();
  Streak.recordStudyDay(s, day(2026, 12, 7));
  Streak.recordStudyDay(s, day(2026, 12, 7));
  const r = Streak.recordStudyDay(s, day(2026, 12, 7));
  assert.equal(r.changed, false);
  assert.equal(s.current, 1);
  assert.equal(s.totalDays, 1);
  assert.equal(s.patchCards, 1);
});

test('连续两天：连击递增', () => {
  const s = Streak.defaultStreak();
  Streak.recordStudyDay(s, day(2026, 12, 7));
  const r = Streak.recordStudyDay(s, day(2026, 12, 8));
  assert.equal(r.usedPatch, false);
  assert.equal(s.current, 2);
  assert.equal(s.best, 2);
  assert.equal(s.lastDate, '2026-12-08');
});

test('中断 1 天且有补签卡：自动消耗补签卡、连击继续', () => {
  const s = Streak.defaultStreak();
  Streak.recordStudyDay(s, day(2026, 12, 7));
  assert.equal(s.patchCards, 1);
  const r = Streak.recordStudyDay(s, day(2026, 12, 9)); // 缺口 1 天
  assert.equal(r.usedPatch, true);
  assert.equal(r.autoPatched, 1);
  assert.equal(s.patchCards, 0);
  assert.equal(s.current, 2);
});

test('中断超过持有的补签卡：连击重置为 1，best 保留', () => {
  const s = Streak.defaultStreak();
  Streak.recordStudyDay(s, day(2026, 12, 7));
  Streak.recordStudyDay(s, day(2026, 12, 8));
  Streak.recordStudyDay(s, day(2026, 12, 9));
  assert.equal(s.best, 3);
  const r = Streak.recordStudyDay(s, day(2026, 12, 13)); // 缺口 3 天，只有 1 张卡
  assert.equal(r.usedPatch, false);
  assert.equal(s.current, 1);
  assert.equal(s.best, 3);
  assert.equal(s.patchCards, 1); // 没被消耗
});

test('跨周自动领补签卡，库存上限 2 张', () => {
  const s = Streak.defaultStreak();
  assert.equal(Streak.grantWeeklyPatch(s, day(2026, 12, 7)), 1);
  assert.equal(Streak.grantWeeklyPatch(s, day(2026, 12, 8)), 0); // 同一周不重复
  assert.equal(Streak.grantWeeklyPatch(s, day(2026, 12, 14)), 1);
  assert.equal(s.patchCards, 2);
  assert.equal(Streak.grantWeeklyPatch(s, day(2026, 12, 21)), 0); // 已封顶
  assert.equal(s.patchCards, 2);
  assert.equal(s.patchWeek, '2026-12-21');
});

test('持有 2 张补签卡时可跨 2 天缺口', () => {
  const s = Streak.defaultStreak();
  Streak.recordStudyDay(s, day(2026, 12, 7));
  Streak.grantWeeklyPatch(s, day(2026, 12, 14));
  assert.equal(s.patchCards, 2);
  const r = Streak.recordStudyDay(s, day(2026, 12, 16)); // 从 12-07 到 12-16，缺口 8 天，卡不够
  assert.equal(r.usedPatch, false);
  assert.equal(s.current, 1);
});

test('补签可用于跨 1 天缺口（两次周二/周四）', () => {
  const s = Streak.defaultStreak();
  Streak.recordStudyDay(s, day(2026, 12, 7)); // 1 张
  Streak.grantWeeklyPatch(s, day(2026, 12, 14)); // 第 2 张
  Streak.recordStudyDay(s, day(2026, 12, 9)); // 缺口 1（12-08 未学），消耗 1
  assert.equal(s.current, 2);
  assert.equal(s.patchCards, 1);
  const r = Streak.recordStudyDay(s, day(2026, 12, 11)); // 缺口 1（12-10 未学），消耗 1
  assert.equal(r.usedPatch, true);
  assert.equal(s.current, 3);
  assert.equal(s.patchCards, 0);
});

test('时钟回拨不改变已有记录', () => {
  const s = Streak.defaultStreak();
  Streak.recordStudyDay(s, day(2026, 12, 10));
  const r = Streak.recordStudyDay(s, day(2026, 12, 8));
  assert.equal(r.changed, false);
  assert.equal(s.lastDate, '2026-12-10');
  assert.equal(s.current, 1);
});

test('日期工具：daysBetweenKeys / weekKey 以周一为起点', () => {
  assert.equal(Util.daysBetweenKeys('2026-12-07', '2026-12-09'), 2);
  assert.equal(Util.weekKey(day(2026, 12, 7)), '2026-12-07'); // 周一
  assert.equal(Util.weekKey(day(2026, 12, 13)), '2026-12-07'); // 周日仍属该周
  assert.equal(Util.weekKey(day(2026, 12, 14)), '2026-12-14'); // 下周一
});

test('段位随经验映射', () => {
  assert.equal(Util.rankForXp(0).name, '村民');
  assert.equal(Util.rankForXp(99).name, '村民');
  assert.equal(Util.rankForXp(100).name, '学徒');
  assert.equal(Util.rankForXp(900).name, '独立投资者');
  assert.equal(Util.nextRank(900), null);
});
