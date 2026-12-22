'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Util = require('../src/core/util.js');
const WrongBook = require('../src/core/wrongbook.js');

const day = (d) => new Date(2026, 11, d, 10, 0, 0);

test('答错入本：按累计答错次数排 1/3/7/15 天复习', () => {
  const book = WrongBook.defaultWrongBook();
  let e = WrongBook.addWrong(book, 'q1', day(17));
  assert.equal(e.wrongCount, 1);
  assert.equal(e.nextReviewAt, Util.dateKey(Util.addDays(day(17), 1)));
  assert.equal(e.mastered, false);
  assert.equal(e.addedAt, day(17).toISOString());

  e = WrongBook.addWrong(book, 'q1', day(17));
  assert.equal(e.wrongCount, 2);
  assert.equal(e.nextReviewAt, Util.dateKey(Util.addDays(day(17), 3)));
  e = WrongBook.addWrong(book, 'q1', day(17));
  assert.equal(e.nextReviewAt, Util.dateKey(Util.addDays(day(17), 7)));
  e = WrongBook.addWrong(book, 'q1', day(17));
  assert.equal(e.nextReviewAt, Util.dateKey(Util.addDays(day(17), 15)));
  e = WrongBook.addWrong(book, 'q1', day(17));
  assert.equal(e.wrongCount, 5);
  assert.equal(e.nextReviewAt, Util.dateKey(Util.addDays(day(17), 15)), '超过 4 次仍取最长间隔 15 天');
});

test('错题本复习答对 → 标记掌握；只首次新掌握提示', () => {
  const book = WrongBook.defaultWrongBook();
  WrongBook.addWrong(book, 'q1', day(17));
  const r1 = WrongBook.reviewAnswer(book, 'q1', true, day(18));
  assert.equal(r1.mastered, true);
  assert.equal(r1.newlyMastered, true);
  assert.equal(r1.entry.nextReviewAt, null);
  assert.equal(r1.entry.masteredAt, day(18).toISOString());
  assert.equal(r1.entry.reviewCount, 1);

  const r2 = WrongBook.reviewAnswer(book, 'q1', true, day(19));
  assert.equal(r2.mastered, true);
  assert.equal(r2.newlyMastered, false);
  assert.equal(r2.entry.reviewCount, 2);
});

test('掌握后再次答错 → 取消掌握并重新排期', () => {
  const book = WrongBook.defaultWrongBook();
  WrongBook.addWrong(book, 'q1', day(17)); // 第 1 次错 → 1 天
  WrongBook.reviewAnswer(book, 'q1', true, day(18));
  const r = WrongBook.reviewAnswer(book, 'q1', false, day(20)); // 复习又错 → 第 2 次错 → 3 天
  assert.equal(r.mastered, false);
  assert.equal(r.newlyMastered, false);
  assert.equal(r.entry.wrongCount, 2);
  assert.equal(r.entry.masteredAt, null);
  assert.equal(r.entry.nextReviewAt, Util.dateKey(Util.addDays(day(20), 3)));
});

test('复习不存在的题返回空结果', () => {
  const book = WrongBook.defaultWrongBook();
  const r = WrongBook.reviewAnswer(book, 'nope', true, day(17));
  assert.equal(r.entry, null);
  assert.equal(r.mastered, false);
  assert.equal(r.newlyMastered, false);
});

test('到期列表：未到期的未掌握题不出现，已掌握题不出现', () => {
  const book = WrongBook.defaultWrongBook();
  WrongBook.addWrong(book, 'q1', day(17)); // 下次 12-18
  WrongBook.addWrong(book, 'q2', day(15)); // 第 1 次错：下次 12-16
  WrongBook.addWrong(book, 'q2', day(15)); // 再错一次：下次 12-18
  WrongBook.addWrong(book, 'q3', day(10)); // 11 号到期
  WrongBook.reviewAnswer(book, 'q3', true, day(12)); // 已掌握

  const due17 = WrongBook.dueEntries(book, day(17)).map((e) => e.questionId);
  assert.deepEqual(due17.sort(), []);

  const due18 = WrongBook.dueEntries(book, day(18)).map((e) => e.questionId);
  assert.deepEqual(due18.sort(), ['q1', 'q2']);
});

test('activeEntries 按最近一次答错时间倒序；统计正确', () => {
  const book = WrongBook.defaultWrongBook();
  WrongBook.addWrong(book, 'q1', day(15));
  WrongBook.addWrong(book, 'q2', day(17));
  WrongBook.addWrong(book, 'q3', day(16));
  assert.deepEqual(WrongBook.activeEntries(book).map((e) => e.questionId), ['q2', 'q3', 'q1']);
  assert.equal(WrongBook.activeCount(book), 3);
  assert.equal(WrongBook.masteredCount(book), 0);
  WrongBook.reviewAnswer(book, 'q1', true, day(18));
  assert.equal(WrongBook.masteredCount(book), 1);
});
