'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../src/core/engine.js');

const NOW = new Date(2026, 11, 22, 10, 0, 0);

function makeScene(overrides) {
  return Object.assign({
    id: 't-order',
    type: 'order',
    title: '试一单',
    prompt: '下个限价单',
    cardId: null,
    xp: 15,
    account: { cash: 5000 },
    stock: { name: '示例股份', board: 'main' },
    quote: { last: 10.00, ask1: 10.02, prevClose: 9.90, limitUp: 10.89, limitDown: 8.91 },
    order: { side: 'buy', defaultType: 'market', defaultPrice: 9.5, defaultQuantity: 50 },
    success: '下单成功。'
  }, overrides || {});
}

function makeLevel(scene, extraScenes) {
  return {
    id: 'order-test',
    badgeId: null,
    completeXp: 50,
    scenes: [scene].concat(extraScenes || [{ id: 't-story', type: 'story', lines: [] }]),
    knowledgeCardIds: [],
    optional: { reviewCardIds: [], practiceQuestionIds: [], quizQuestionIds: [] }
  };
}

function started(scene, extraScenes) {
  const level = makeLevel(scene, extraScenes);
  const p = Engine.defaultProgress(NOW);
  Engine.startLevel(p, level.id);
  return { p, level };
}

test('validateOrder：主板限价单合规时通过', () => {
  const r = Engine.validateOrder(makeScene(), { type: 'limit', price: 10.00, quantity: 100 });
  assert.equal(r.ok, true);
  assert.deepEqual(r.errors, []);
});

test('validateOrder：市价委托被拒绝并给出原因', () => {
  const r = Engine.validateOrder(makeScene(), { type: 'market', price: '', quantity: 100 });
  assert.equal(r.ok, false);
  assert.match(r.message, /限价/);
});

test('validateOrder：价格越界、非最小变动单位、超过现价都拒绝', () => {
  const scene = makeScene();
  assert.equal(Engine.validateOrder(scene, { type: 'limit', price: 10.001, quantity: 100 }).ok, false);
  assert.equal(Engine.validateOrder(scene, { type: 'limit', price: 8.90, quantity: 100 }).ok, false);
  assert.equal(Engine.validateOrder(scene, { type: 'limit', price: 10.90, quantity: 100 }).ok, false);
  assert.equal(Engine.validateOrder(scene, { type: 'limit', price: 10.20, quantity: 100 }).ok, false);
  assert.equal(Engine.validateOrder(scene, { type: 'limit', price: 0, quantity: 100 }).ok, false);
  assert.equal(Engine.validateOrder(scene, { type: 'limit', price: 9.99, quantity: 100 }).ok, true);
});

test('validateOrder：各板块申报数量规则', () => {
  const main = makeScene();
  assert.equal(Engine.validateOrder(main, { type: 'limit', price: 10, quantity: 150 }).ok, false);
  assert.equal(Engine.validateOrder(main, { type: 'limit', price: 10, quantity: 100 }).ok, true);

  const gem = makeScene({ stock: { name: '示例创业', board: 'gem' } });
  assert.equal(Engine.validateOrder(gem, { type: 'limit', price: 10, quantity: 150 }).ok, false);
  assert.equal(Engine.validateOrder(gem, { type: 'limit', price: 10, quantity: 200 }).ok, true);

  const star = makeScene({ stock: { name: '示例科创', board: 'star' } });
  assert.equal(Engine.validateOrder(star, { type: 'limit', price: 10, quantity: 100 }).ok, false);
  assert.equal(Engine.validateOrder(star, { type: 'limit', price: 10, quantity: 201 }).ok, true);

  const bse = makeScene({ stock: { name: '示例北交', board: 'bse' } });
  assert.equal(Engine.validateOrder(bse, { type: 'limit', price: 10, quantity: 50 }).ok, false);
  assert.equal(Engine.validateOrder(bse, { type: 'limit', price: 10, quantity: 101 }).ok, true);

  assert.equal(Engine.validateOrder(main, { type: 'limit', price: 10, quantity: 0 }).ok, false);
  assert.equal(Engine.validateOrder(main, { type: 'limit', price: 10, quantity: 100.5 }).ok, false);
});

test('validateOrder：金额超过可用资金被拒绝', () => {
  const scene = makeScene({ account: { cash: 600 } });
  const r = Engine.validateOrder(scene, { type: 'limit', price: 10, quantity: 100 });
  assert.equal(r.ok, false);
  assert.match(r.message, /超过可用资金/);
});

test('validateOrder：含示例费用的总金额超过本单预算被拒绝', () => {
  const scene = makeScene({
    account: { cash: 10000 },
    budget: 1000,
    fees: { commissionRate: 0.0003, commissionMin: 5, transferRate: 0.00001, stampRate: 0.0005, note: '示例费率' }
  });
  // 10.00 × 100 = 1000 + 佣金 5.00 + 过户费 0.01 = 1005.01 > 1000
  const r = Engine.validateOrder(scene, { type: 'limit', price: 10, quantity: 100 });
  assert.equal(r.ok, false);
  assert.match(r.message, /超过本单预算/);
  // 9.90 × 100 = 990 + 5.00 + 0.01 = 995.01 <= 1000
  assert.equal(Engine.validateOrder(scene, { type: 'limit', price: 9.9, quantity: 100 }).ok, true);
});

test('submitOrder：非法下单不改进度、不记录订单', () => {
  const { p, level } = started(makeScene());
  const beforeXp = p.xp;
  const r = Engine.submitOrder(p, level, 't-order', { type: 'limit', price: 10, quantity: 50 }, NOW);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'invalid-order');
  assert.ok(r.message.length > 0);
  assert.equal(p.story['order-test'].sceneIndex, 0);
  assert.deepEqual(p.story['order-test'].orders, {});
  assert.equal(p.xp, beforeXp);
  assert.equal(p.stats.choicesAnswered, 0);
});

test('submitOrder：合法下单记录订单、发放成长值并推进到下一幕', () => {
  const { p, level } = started(makeScene());
  const r = Engine.submitOrder(p, level, 't-order', { type: 'limit', price: 10.0, quantity: 100 }, NOW);
  assert.equal(r.ok, true);
  assert.equal(r.success, '下单成功。');
  assert.deepEqual(r.order, { type: 'limit', price: 10, quantity: 100 });
  assert.equal(r.nextSceneId, 't-story');
  assert.equal(r.levelCompleted, false);
  const st = p.story['order-test'];
  assert.equal(st.sceneIndex, 1);
  assert.equal(st.orders['t-order'].type, 'limit');
  assert.equal(st.orders['t-order'].price, 10);
  assert.equal(st.orders['t-order'].quantity, 100);
  assert.equal(st.orders['t-order'].submittedAt, NOW.toISOString());
  assert.equal(p.xp, 15);
  assert.equal(p.stats.choicesAnswered, 1);
  assert.ok(p.streak.current >= 1, '下单应计入当日学习');

  // 已不是当前幕：重复提交被拒绝
  const again = Engine.submitOrder(p, level, 't-order', { type: 'limit', price: 10, quantity: 100 }, NOW);
  assert.equal(again.ok, false);
  assert.equal(again.reason, 'not-current-scene');
  assert.equal(p.stats.choicesAnswered, 1);
});

test('submitOrder：order 是最后一幕时通关并发放 completeXp', () => {
  const level = makeLevel(makeScene(), []);
  const p = Engine.defaultProgress(NOW);
  Engine.startLevel(p, level.id);
  const r = Engine.submitOrder(p, level, 't-order', { type: 'limit', price: 10, quantity: 100 }, NOW);
  assert.equal(r.ok, true);
  assert.equal(r.levelCompleted, true);
  assert.equal(r.nextSceneId, null);
  assert.equal(p.story['order-test'].completed, true);
  assert.equal(p.story['order-test'].orders['t-order'].price, 10);
  assert.equal(p.xp, 15 + 50);
});

test('submitOrder：带 cardId 时解锁知识卡并加 2 点成长值', () => {
  const scene = makeScene({ cardId: 'k1-hours' });
  const { p, level } = started(scene);
  const r = Engine.submitOrder(p, level, 't-order', { type: 'limit', price: 10, quantity: 100 }, NOW);
  assert.equal(r.ok, true);
  assert.equal(r.cardUnlocked, true);
  assert.equal(r.xpGained, 17);
  assert.ok(p.knowledge['k1-hours']);
  // 第二轮不再重复解锁卡片
  const p2 = Engine.defaultProgress(NOW);
  p2.knowledge['k1-hours'] = NOW.toISOString();
  Engine.startLevel(p2, level.id);
  const r2 = Engine.submitOrder(p2, level, 't-order', { type: 'limit', price: 10, quantity: 100 }, NOW);
  assert.equal(r2.cardUnlocked, false);
  assert.equal(r2.xpGained, 15);
});

test('submitOrder：非当前幕被拒绝', () => {
  const { p, level } = started(makeScene());
  const r = Engine.submitOrder(p, level, 'nope', { type: 'limit', price: 10, quantity: 100 }, NOW);
  assert.equal(r.ok, false);
  assert.equal(r.reason, 'not-current-scene');
});
