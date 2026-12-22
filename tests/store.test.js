'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../src/core/engine.js');
const Store = require('../src/store/progress-store.js');

const now = new Date(2026, 11, 17, 10, 0, 0);

test('无存档 → 新进度，loaded=false', () => {
  const storage = Store.createMemoryStorage();
  const r = Store.load(storage, now);
  assert.equal(r.loaded, false);
  assert.equal(r.reset, false);
  assert.equal(r.progress.version, 1);
  assert.equal(r.progress.xp, 0);
  assert.equal(r.progress.settings.sound, true);
});

test('保存后读取：进度与字段保持一致', () => {
  const storage = Store.createMemoryStorage();
  const p = Engine.defaultProgress(now);
  p.xp = 88;
  p.story.prologue = { sceneIndex: 3, started: true, completed: false, completedAt: null, visitedHotspots: {}, choices: { p2: 'a' } };
  p.knowledge['k0-stock'] = now.toISOString();
  p.settings.sound = false;
  assert.equal(Store.save(storage, p), true);

  const r = Store.load(storage, now);
  assert.equal(r.loaded, true);
  assert.equal(r.reset, false);
  assert.equal(r.progress.xp, 88);
  assert.equal(r.progress.story.prologue.sceneIndex, 3);
  assert.equal(r.progress.story.prologue.choices.p2, 'a');
  assert.equal(r.progress.knowledge['k0-stock'], now.toISOString());
  assert.equal(r.progress.settings.sound, false);
});

test('损坏的 JSON → 重置为新进度并标记 reset', () => {
  const storage = Store.createMemoryStorage();
  storage.setItem(Store.STORAGE_KEY, '{not-json');
  const r = Store.load(storage, now);
  assert.equal(r.loaded, false);
  assert.equal(r.reset, true);
  assert.equal(r.progress.xp, 0);
});

test('version 不符 → 不加载旧结构，重置为新进度', () => {
  const storage = Store.createMemoryStorage();
  storage.setItem(Store.STORAGE_KEY, JSON.stringify({ version: 99, xp: 500 }));
  const r = Store.load(storage, now);
  assert.equal(r.loaded, false);
  assert.equal(r.reset, true);
  assert.equal(r.progress.xp, 0);
});

test('旧存档缺字段时被规范化补齐（不把缺失当已完成）', () => {
  const storage = Store.createMemoryStorage();
  storage.setItem(Store.STORAGE_KEY, JSON.stringify({ version: 1 }));
  const r = Store.load(storage, now);
  assert.equal(r.loaded, true);
  assert.equal(r.progress.xp, 0);
  assert.deepEqual(r.progress.badges, {});
  assert.equal(r.progress.streak.current, 0);
  assert.equal(r.progress.daily.doneToday, false);
  assert.equal(r.progress.story.prologue, undefined);
});

test('clear 后回到无存档状态', () => {
  const storage = Store.createMemoryStorage();
  const p = Engine.defaultProgress(now);
  p.xp = 10;
  Store.save(storage, p);
  assert.equal(Store.clear(storage), true);
  const r = Store.load(storage, now);
  assert.equal(r.loaded, false);
  assert.equal(r.progress.xp, 0);
});

test('存储抛错时不崩溃：load 返回新进度，save/clear 返回 false', () => {
  const broken = {
    getItem() { throw new Error('denied'); },
    setItem() { throw new Error('quota'); },
    removeItem() { throw new Error('denied'); }
  };
  const r = Store.load(broken, now);
  assert.equal(r.loaded, false);
  assert.equal(r.progress.xp, 0);
  const p = Engine.defaultProgress(now);
  assert.equal(Store.save(broken, p), false);
  assert.equal(Store.clear(broken), false);
});
