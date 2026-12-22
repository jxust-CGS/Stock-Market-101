'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { gradeQuestion } = require('../src/core/grading.js');

test('单选：仅匹配答案 id 为正确', () => {
  const q = { type: 'single', options: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }], answer: 'a' };
  assert.equal(gradeQuestion(q, 'a').correct, true);
  assert.equal(gradeQuestion(q, 'b').correct, false);
  assert.equal(gradeQuestion(q, null).correct, false);
  assert.equal(gradeQuestion(q, undefined).correct, false);
});

test('判断：严格布尔相等', () => {
  const q = { type: 'boolean', answer: false };
  assert.equal(gradeQuestion(q, false).correct, true);
  assert.equal(gradeQuestion(q, true).correct, false);
  assert.equal(gradeQuestion(q, 'false').correct, false);
});

test('多选：集合相等，与顺序无关', () => {
  const q = { type: 'multi', answer: ['a', 'c', 'd'] };
  assert.equal(gradeQuestion(q, ['d', 'a', 'c']).correct, true);
  assert.equal(gradeQuestion(q, ['a', 'c']).correct, false);
  assert.equal(gradeQuestion(q, ['a', 'b', 'c', 'd']).correct, false);
  assert.equal(gradeQuestion(q, ['a', 'a', 'c', 'd']).correct, false); // 重复项视为非法
  assert.equal(gradeQuestion(q, 'acd').correct, false);
  assert.equal(gradeQuestion(q, [1, 2]).correct, false);
});

test('排序：逐位相等', () => {
  const q = { type: 'order', answer: ['s1', 's2', 's3'] };
  assert.equal(gradeQuestion(q, ['s1', 's2', 's3']).correct, true);
  assert.equal(gradeQuestion(q, ['s1', 's3', 's2']).correct, false);
  assert.equal(gradeQuestion(q, ['s1', 's2']).correct, false);
  assert.equal(gradeQuestion(q, 's1').correct, false);
});

test('配对：所有项映射一致且无多余键', () => {
  const q = { type: 'match', answer: { stock: 'r-own', dividend: 'r-profit' } };
  assert.equal(gradeQuestion(q, { stock: 'r-own', dividend: 'r-profit' }).correct, true);
  assert.equal(gradeQuestion(q, { dividend: 'r-profit', stock: 'r-own' }).correct, true);
  assert.equal(gradeQuestion(q, { stock: 'r-own', dividend: 'r-own' }).correct, false);
  assert.equal(gradeQuestion(q, { stock: 'r-own' }).correct, false);
  assert.equal(gradeQuestion(q, { stock: 'r-own', dividend: 'r-profit', extra: 'x' }).correct, false);
  assert.equal(gradeQuestion(q, []).correct, false);
});
