'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Badges = require('../src/core/badges.js');
const WrongBook = require('../src/core/wrongbook.js');
const allBadges = require('../content/index.js').badges;

const now = new Date(2026, 11, 17, 10, 0, 0);

function freshProgress() {
  return {
    xp: 0,
    streak: { current: 0, best: 0, lastDate: null, patchCards: 0 },
    badges: {},
    story: {},
    wrongBook: WrongBook.defaultWrongBook()
  };
}

test('完成序章主线 → 颁发清醒入场', () => {
  const p = freshProgress();
  p.story.prologue = { completed: true };
  const got = Badges.evaluateBadges(p, allBadges, now);
  assert.deepEqual(got.map((b) => b.id), ['badge-clear-mind']);
  assert.equal(p.badges['badge-clear-mind'], now.toISOString());
  assert.equal(Badges.evaluateBadges(p, allBadges, now).length, 0, '不会重复颁发');
});

test('完成第 1 关主线 → 颁发地图开荒', () => {
  const p = freshProgress();
  p.story.level1 = { completed: true };
  const got = Badges.evaluateBadges(p, allBadges, now);
  assert.deepEqual(got.map((b) => b.id), ['badge-map']);
});

test('完成第 2 关主线 → 颁发读图入门', () => {
  const p = freshProgress();
  p.story.level2 = { completed: true };
  const got = Badges.evaluateBadges(p, allBadges, now);
  assert.deepEqual(got.map((b) => b.id), ['badge-chart']);
});

test('错题本中有已掌握题 → 颁发知错能改', () => {
  const p = freshProgress();
  WrongBook.addWrong(p.wrongBook, 'q1', now);
  assert.equal(Badges.evaluateBadges(p, allBadges, now).length, 0, '只答错不算');
  WrongBook.reviewAnswer(p.wrongBook, 'q1', true, now);
  const got = Badges.evaluateBadges(p, allBadges, now);
  assert.deepEqual(got.map((b) => b.id), ['badge-fix']);
});

test('连续学习 best ≥ 3 → 颁发三日不辍', () => {
  const p = freshProgress();
  p.streak.best = 2;
  assert.equal(Badges.evaluateBadges(p, allBadges, now).length, 0);
  p.streak.best = 3;
  const got = Badges.evaluateBadges(p, allBadges, now);
  assert.deepEqual(got.map((b) => b.id), ['badge-streak-3']);
});

test('勋章永不回收：条件不再满足也保留', () => {
  const p = freshProgress();
  p.story.prologue = { completed: true };
  Badges.evaluateBadges(p, allBadges, now);
  p.story.prologue.completed = false;
  assert.equal(Badges.isEarned(p, 'badge-clear-mind'), true);
  assert.equal(Badges.evaluateBadges(p, allBadges, now).length, 0);
  assert.equal(Badges.earnedCount(p), 1);
});

test('无条件满足时不颁发；conditions 可单独查询', () => {
  const p = freshProgress();
  assert.deepEqual(Badges.evaluateBadges(p, allBadges, now), []);
  assert.deepEqual(Badges.conditions(p), {
    'badge-clear-mind': false,
    'badge-map': false,
    'badge-chart': false,
    'badge-ledger': false,
    'badge-order': false,
    'badge-calm': false,
    'badge-timeline': false,
    'badge-fix': false,
    'badge-streak-3': false
  });
});
