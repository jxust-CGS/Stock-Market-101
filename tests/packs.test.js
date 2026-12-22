'use strict';

/* 关卡内容包契约测试：对 content/index.js 合并进来的全部 pack 做通用校验。
 * 契约细节见 docs/CONTENT_SPEC.md；单包可先用 node tools/check-pack.js 自查。
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { packs, story, cards, questions, badges } = require('../content/index.js');
const { checkPack } = require('../tools/check-pack.js');

test('关卡包：数量为 4 个、id 唯一', () => {
  assert.ok(Array.isArray(packs), 'packs 应为数组');
  assert.equal(packs.length, 4, `当前应有 4 个关卡包：${packs.length}`);
  const ids = packs.map((p) => p && p.level && p.level.id);
  assert.equal(new Set(ids).size, ids.length, '关卡包 level.id 重复');
});

test('关卡包：每个包满足内容契约（图标/计数/引用/字数额外条件）', () => {
  for (const pack of packs) {
    const errors = [];
    const warnings = [];
    checkPack(pack, null, errors, warnings);
    assert.deepEqual(errors, [], `关卡包 ${pack && pack.level && pack.level.id} 未通过契约校验：\n` + errors.join('\n'));
  }
});

test('关卡包：已合并进主线并出现在 index.html 脚本中', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  const levelIds = new Set(story.levels.map((l) => l.id));
  for (const pack of packs) {
    const id = pack.level.id;
    assert.ok(levelIds.has(id), `content/index.js 未把 ${id} 合并进 story.levels`);
    assert.ok(html.includes('src="content/levels/' + id + '.js"'), `public/index.html 缺少 ${id} 的脚本标签`);
  }
  // 已开放关卡不再留在 future 预览里
  const openIds = new Set(story.levels.map((l) => l.id));
  for (const f of story.future) assert.ok(!openIds.has(f.id), `story.future 仍包含已开放关卡 ${f.id}`);
});

test('关卡包：卡片/题库/勋章合并后不重复', () => {
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length, '合并后的知识卡 id 有重复');
  assert.equal(new Set(questions.map((q) => q.id)).size, questions.length, '合并后的题 id 有重复');
  assert.equal(new Set(badges.map((b) => b.id)).size, badges.length, '合并后的勋章 id 有重复');
});

test('index.html：资源引用为相对路径（兼容 GitHub Pages 子路径）', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'), 'utf8');
  assert.ok(!/(?:src|href)\s*=\s*["']\/(?!\/)/.test(html), 'index.html 不应出现以 / 开头的根绝对资源路径');
  assert.ok(html.includes('href="css/app.css"'), '应使用相对路径引用样式');
  assert.ok(html.includes('src="src/ui/app.js"'), '应使用相对路径引用脚本');
});
