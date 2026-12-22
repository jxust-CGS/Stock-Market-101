'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { cards, questions, badges, theaters, story } = require('../content/index.js');

const cardIds = new Set(cards.map((c) => c.id));
const questionIds = new Set(questions.map((q) => q.id));
const badgeIds = new Set(badges.map((b) => b.id));

test('知识卡：数量与字段完整、body 不超过 80 字、id 唯一', () => {
  assert.equal(cards.length, 57);
  const seen = new Set();
  for (const c of cards) {
    assert.ok(c.id && !seen.has(c.id), `重复或缺失 id：${c.id}`);
    seen.add(c.id);
    assert.ok(c.title && c.body && c.detail, `${c.id} 字段缺失`);
    assert.ok(Array.isArray(c.tags) && c.tags.length > 0, `${c.id} 缺少 tags`);
    assert.ok([...c.body].length <= 80, `${c.id} body 超过 80 字：${[...c.body].length}`);
  }
});

test('题库：83 题，id 唯一，答案结构合法', () => {
  assert.equal(questions.length, 83);
  const seen = new Set();
  for (const q of questions) {
    assert.ok(q.id && !seen.has(q.id), `重复或缺失 id：${q.id}`);
    seen.add(q.id);
    assert.ok(q.prompt && q.explain, `${q.id} 缺少 prompt/explain`);
    assert.ok(['single', 'multi', 'boolean', 'order', 'match'].includes(q.type), `${q.id} 未知题型 ${q.type}`);
    if (q.type === 'single' || q.type === 'multi') {
      assert.ok(Array.isArray(q.options) && q.options.length >= 2, `${q.id} 选项不足`);
      const optIds = new Set(q.options.map((o) => o.id));
      assert.equal(optIds.size, q.options.length, `${q.id} 选项 id 重复`);
      if (q.type === 'single') {
        assert.ok(optIds.has(q.answer), `${q.id} 答案不在选项中`);
      } else {
        assert.ok(Array.isArray(q.answer) && q.answer.length >= 1, `${q.id} 多选答案格式错误`);
        for (const a of q.answer) assert.ok(optIds.has(a), `${q.id} 多选答案 ${a} 不在选项中`);
      }
    } else if (q.type === 'boolean') {
      assert.equal(typeof q.answer, 'boolean', `${q.id} 判断题答案应为布尔`);
    } else if (q.type === 'order') {
      const itemIds = q.items.map((i) => i.id);
      assert.equal(new Set(itemIds).size, itemIds.length, `${q.id} items id 重复`);
      assert.deepEqual([...q.answer].sort(), [...itemIds].sort(), `${q.id} 排序答案应包含且仅包含全部 items`);
    } else if (q.type === 'match') {
      const leftIds = q.left.map((i) => i.id);
      const rightIds = new Set(q.right.map((i) => i.id));
      assert.deepEqual(Object.keys(q.answer).sort(), [...leftIds].sort(), `${q.id} 配对答案键应与 left 一致`);
      for (const v of Object.values(q.answer)) assert.ok(rightIds.has(v), `${q.id} 配对答案值不在 right 中`);
    }
  }
});

test('勋章：9 枚、字段完整、id 唯一', () => {
  assert.equal(badges.length, 9);
  assert.deepEqual(
    badges.map((b) => b.id).sort(),
    ['badge-calm', 'badge-chart', 'badge-clear-mind', 'badge-fix', 'badge-ledger', 'badge-map', 'badge-order', 'badge-streak-3', 'badge-timeline']
  );
  for (const b of badges) {
    assert.ok(b.name && b.category && b.rarity && b.condition && b.desc, `${b.id} 字段缺失`);
  }
});

test('每日小剧场：5 条、选项/知识卡引用合法', () => {
  assert.ok(theaters.length >= 3 && theaters.length <= 5, `数量应在 3–5 条：${theaters.length}`);
  assert.equal(new Set(theaters.map((t) => t.id)).size, theaters.length);
  for (const t of theaters) {
    assert.ok(t.title && t.scene.length > 0 && t.prompt, `${t.id} 字段缺失`);
    assert.ok(Array.isArray(t.options) && t.options.length >= 2, `${t.id} 选项不足`);
    for (const o of t.options) {
      assert.ok(o.id && o.text && o.outcome, `${t.id}/${o.id} 字段缺失`);
      assert.ok(['best', 'ok', 'risky'].includes(o.quality), `${t.id}/${o.id} quality 非法`);
    }
    assert.equal(new Set(t.options.map((o) => o.id)).size, t.options.length, `${t.id} 选项 id 重复`);
    assert.ok(cardIds.has(t.cardId), `${t.id} 引用了不存在的知识卡 ${t.cardId}`);
    assert.ok(t.xp > 0, `${t.id} xp 应大于 0`);
  }
});

test('主线关卡：场景/热点/引用完整且类型合法', () => {
  const levels = story.levels;
  assert.equal(levels.length, 7);
  assert.deepEqual(levels.map((l) => l.id), ['prologue', 'level1', 'level2', 'level3', 'level4', 'level5', 'finale']);

  const allSceneIds = new Set();
  for (const level of levels) {
    assert.ok(level.title && level.goal && level.teaser, `${level.id} 字段缺失`);
    assert.ok(badgeIds.has(level.badgeId), `${level.id} 引用了不存在的勋章 ${level.badgeId}`);
    assert.ok(Array.isArray(level.scenes) && level.scenes.length > 0);

    const choiceCount = { n: 0 };
    for (const scene of level.scenes) {
      assert.ok(scene.id && !allSceneIds.has(scene.id), `场景 id 重复：${scene.id}`);
      allSceneIds.add(scene.id);
      assert.ok(['story', 'choice', 'explore', 'order'].includes(scene.type), `${scene.id} 未知类型 ${scene.type}`);

      if (scene.type === 'story') {
        assert.ok(Array.isArray(scene.lines) && scene.lines.length > 0, `${scene.id} 缺少台词`);
        for (const line of scene.lines) {
          assert.ok(line.speaker && line.text, `${scene.id} 台词字段缺失`);
        }
      } else if (scene.type === 'choice') {
        choiceCount.n += 1;
        assert.ok(scene.prompt && scene.xp >= 0, `${scene.id} 缺少 prompt/xp`);
        assert.ok(cardIds.has(scene.cardId), `${scene.id} 引用了不存在的知识卡 ${scene.cardId}`);
        assert.ok(Array.isArray(scene.options) && scene.options.length >= 2, `${scene.id} 选项不足`);
        const optIds = new Set();
        for (const o of scene.options) {
          assert.ok(o.id && o.text && o.outcome, `${scene.id}/${o.id} 字段缺失`);
          assert.ok(!optIds.has(o.id), `${scene.id} 选项 id 重复`);
          optIds.add(o.id);
          assert.ok(['best', 'ok', 'risky'].includes(o.quality), `${scene.id}/${o.id} quality 非法`);
        }
      } else if (scene.type === 'explore') {
        assert.ok(scene.title && Array.isArray(scene.hotspots) && scene.hotspots.length > 0, `${scene.id} 热点缺失`);
        const hsIds = new Set();
        for (const h of scene.hotspots) {
          assert.ok(h.id && h.label && h.hint, `${scene.id}/${h.id} 字段缺失`);
          assert.ok(!hsIds.has(h.id), `${scene.id} 热点 id 重复`);
          hsIds.add(h.id);
          assert.ok(cardIds.has(h.cardId), `${scene.id}/${h.id} 引用了不存在的知识卡 ${h.cardId}`);
          assert.ok(typeof h.x === 'number' && h.x >= 0 && h.x <= 100, `${scene.id}/${h.id} x 坐标非法`);
          assert.ok(typeof h.y === 'number' && h.y >= 0 && h.y <= 100, `${scene.id}/${h.id} y 坐标非法`);
        }
      } else if (scene.type === 'order') {
        assert.ok(scene.account && scene.stock && scene.quote && scene.order, `${scene.id} 下单字段缺失`);
        assert.ok(isFinite(scene.quote.last) && scene.quote.last > 0, `${scene.id} 现价非法`);
        assert.ok(['main', 'gem', 'star', 'bse'].includes(scene.stock.board), `${scene.id} 板块非法`);
      }
    }
    assert.ok(choiceCount.n > 0, `${level.id} 没有决策场景`);

    for (const cid of level.knowledgeCardIds) assert.ok(cardIds.has(cid), `${level.id} knowledgeCardIds 引用不存在：${cid}`);
    const opt = level.optional;
    assert.ok(opt, `${level.id} 缺少 optional`);
    for (const cid of opt.reviewCardIds) assert.ok(cardIds.has(cid), `${level.id} reviewCardIds 引用不存在：${cid}`);
    for (const qid of opt.practiceQuestionIds) assert.ok(questionIds.has(qid), `${level.id} 练习引用不存在：${qid}`);
    for (const qid of opt.quizQuestionIds) assert.ok(questionIds.has(qid), `${level.id} 测试引用不存在：${qid}`);
  }
});

test('主线预览与支线占位数据存在', () => {
  assert.ok(Array.isArray(story.future));
  assert.equal(story.future.length, 0, '主线含终局已全部开放，筹备列表应为空');
  assert.ok(Array.isArray(story.branches) && story.branches.length === 5);
  assert.equal(new Set(story.future.map((f) => f.id)).size, story.future.length);
});

test('序章、第 1–5 关与终局决策数量对应（4 / 8 / 8 / 8 / 8 / 9 / 8）', () => {
  const byId = new Map(story.levels.map((l) => [l.id, l]));
  const countChoices = (l) => l.scenes.filter((s) => s.type === 'choice').length;
  assert.equal(countChoices(byId.get('prologue')), 4);
  assert.equal(countChoices(byId.get('level1')), 8);
  assert.equal(countChoices(byId.get('level2')), 8);
  assert.equal(countChoices(byId.get('level3')), 8);
  assert.equal(countChoices(byId.get('level4')), 8);
  assert.equal(countChoices(byId.get('level5')), 9);
  assert.equal(countChoices(byId.get('finale')), 8);
});

test('第 3–5 关与终局：知识卡、练习与测试数量，模拟下单只出现在第 4 关', () => {
  const byId = new Map(story.levels.map((l) => [l.id, l]));
  const expect = { level3: [8, 7, 5], level4: [8, 7, 5], level5: [8, 8, 5], finale: [8, 7, 5] };
  for (const id of Object.keys(expect)) {
    const l = byId.get(id);
    assert.ok(l, `缺少关卡 ${id}`);
    assert.equal(l.knowledgeCardIds.length, expect[id][0], `${id} 知识卡数量`);
    assert.equal(l.optional.practiceQuestionIds.length, expect[id][1], `${id} 练习数量`);
    assert.equal(l.optional.quizQuestionIds.length, expect[id][2], `${id} 测试数量`);
    for (const cid of l.knowledgeCardIds) {
      const card = cards.find((c) => c.id === cid);
      assert.ok(card, `${id} 引用了不存在的知识卡 ${cid}`);
      assert.ok(card.asOf, `${cid} 缺少 asOf`);
    }
  }
  const orders = (id) => byId.get(id).scenes.filter((s) => s.type === 'order');
  assert.equal(orders('level3').length, 0);
  assert.equal(orders('level4').length, 2);
  assert.equal(orders('level5').length, 0);
  assert.equal(orders('finale').length, 0);
  for (const s of orders('level4')) {
    assert.ok(s.answer && s.answer.type === 'limit', `${s.id} 应给出可校验的示例答案`);
  }
});

test('第 2 关：8 张知识卡、7 道练习、5 道测试，知识卡带口径与来源', () => {
  const level2 = story.levels.find((l) => l.id === 'level2');
  assert.equal(level2.knowledgeCardIds.length, 8);
  assert.equal(level2.optional.practiceQuestionIds.length, 7);
  assert.equal(level2.optional.quizQuestionIds.length, 5);
  for (const cid of level2.knowledgeCardIds) {
    assert.ok(cid.startsWith('k2-'), `${cid} 应为第 2 关知识卡`);
    const card = cards.find((c) => c.id === cid);
    assert.ok(card.asOf && card.source, `${cid} 缺少 asOf/source 口径标注`);
  }
  const explore = level2.scenes.find((s) => s.type === 'explore');
  assert.equal(explore.mapArt, 'chartMap');
  assert.equal(explore.hotspots.length, 7);
});

test('规则口径：2026-07-06 新规已同步且无 ST ±5% 旧口径残留', () => {
  const contentText = [
    ...cards.map((c) => `${c.title}\n${c.body}\n${c.detail}`),
    ...questions.map((q) => {
      const opts = (q.options || []).map((o) => o.text).join('\n');
      return `${q.prompt}\n${q.explain}\n${opts}`;
    })
  ].join('\n');
  const storyTheaterText = JSON.stringify(story.levels) + JSON.stringify(theaters);
  const scenarioText = contentText + storyTheaterText;

  for (const stale of ['ST 股票 ±5%', 'ST 通常 ±5%', 'ST 股票通常 ±5%', '沪深主板 ST 股票通常 ±5%']) {
    assert.ok(!scenarioText.includes(stale), `仍残留旧口径：${stale}`);
  }
  assert.ok(!scenarioText.includes('13:00–15:00 是连续竞价'), '仍残留旧的连续竞价时段口径');
  assert.ok(!scenarioText.includes('13:00–15:00 连续竞价'), '仍残留旧的连续竞价时段口径');

  const limits = cards.find((c) => c.id === 'k1-limits');
  assert.ok(limits.body.includes('含 ST') && limits.body.includes('±10%'), '涨跌幅卡未写明主板含 ST ±10%');
  assert.ok(limits.detail.includes('2026 年 7 月 6 日') && limits.detail.includes('±10%'), '涨跌幅卡缺新规生效日期');

  const hours = cards.find((c) => c.id === 'k1-hours');
  assert.ok(hours.body.includes('14:57') && hours.body.includes('盘后固定价格交易'), '交易时间卡缺连续竞价截止或盘后交易');
  assert.ok(hours.detail.includes('15:05–15:30') && hours.detail.includes('北交所股票暂不实施'), '交易时间卡盘后适用范围不完整');

  const q5 = questions.find((q) => q.id === 'q1-q5');
  const optC = q5.options.find((o) => o.id === 'c');
  assert.ok(optC.text.includes('±10%'), 'q1-q5 选项 c 未更新为 ST ±10%');

  const l1 = story.levels.find((l) => l.id === 'level1');
  const stChoice = l1.scenes.find((s) => s.id === 'l1-9');
  assert.ok(stChoice.options.some((o) => o.outcome.includes('2026 年 7 月 6 日')), '剧情 l1-9 未说明新规生效日期');
});
