/* 股市新手村 · 内容聚合入口（浏览器 + Node 双用）
 *
 * 浏览器：必须在传统内容脚本（badges/cards/questions/mini-theaters/story）与各关卡包
 *        （content/levels/*.js → window.VILLAGE_LEVEL_PACK_LEVEL3 等）之后、src/core 与
 *        src/ui 之前加载，把各关卡包合并进全局数组 VILLAGE_*。
 * Node：   require 本文件直接得到合并后的全部内容：
 *        { cards, questions, badges, theaters, story: { levels, future, branches }, packs }
 * 关卡包契约见 docs/CONTENT_SPEC.md。（本文件由主会话维护，内容子 agent 不要修改。）
 */
(function (root) {
  'use strict';

  var inNode = typeof module === 'object' && module.exports;
  var packs = [];
  var legacy;

  if (inNode) {
    var fs = require('fs');
    var path = require('path');
    legacy = {
      cards: require('./cards.js'),
      questions: require('./questions.js'),
      badges: require('./badges.js'),
      theaters: require('./mini-theaters.js'),
      story: require('./story.js')
    };
    var dir = path.join(__dirname, 'levels');
    if (fs.existsSync(dir)) {
      var files = fs.readdirSync(dir).filter(function (f) { return /\.js$/.test(f); }).sort();
      for (var i = 0; i < files.length; i++) {
        var mod = require(path.join(dir, files[i]));
        if (mod && mod.level && mod.level.id) packs.push(mod);
      }
    }
  } else {
    legacy = {
      cards: root.VILLAGE_CARDS || [],
      questions: root.VILLAGE_QUESTIONS || [],
      badges: root.VILLAGE_BADGES || [],
      theaters: root.VILLAGE_MINI_THEATERS || [],
      story: {
        levels: root.VILLAGE_LEVELS || [],
        future: root.VILLAGE_FUTURE || [],
        branches: root.VILLAGE_BRANCHES || []
      }
    };
    var suffixes = ['LEVEL3', 'LEVEL4', 'LEVEL5', 'FINALE'];
    for (var j = 0; j < suffixes.length; j++) {
      var pack = root['VILLAGE_LEVEL_PACK_' + suffixes[j]];
      if (pack && pack.level && pack.level.id) packs.push(pack);
    }
  }

  function hasId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return true;
    return false;
  }

  function mergeById(list, items) {
    if (!Array.isArray(items)) return;
    for (var i = 0; i < items.length; i++) {
      var it = items[i];
      if (it && it.id && !hasId(list, it.id)) list.push(it);
    }
  }

  var cards = legacy.cards.slice();
  var questions = legacy.questions.slice();
  var badges = legacy.badges.slice();
  var theaters = legacy.theaters.slice();
  var levels = legacy.story.levels.slice();
  var future = legacy.story.future.slice();
  var branches = legacy.story.branches.slice();

  for (var k = 0; k < packs.length; k++) {
    var p = packs[k];
    mergeById(cards, p.cards);
    mergeById(questions, p.questions);
    if (Array.isArray(p.badges)) mergeById(badges, p.badges);
    else if (p.badge && p.badge.id) mergeById(badges, [p.badge]);
    mergeById(theaters, p.theaters);
    mergeById(levels, [p.level]);
  }

  // 已开放关卡不再出现在“筹备中”的 future 列表里
  var levelIds = {};
  for (var a = 0; a < levels.length; a++) levelIds[levels[a].id] = true;
  future = future.filter(function (f) { return !levelIds[f.id]; });

  function byOrder(x, y) { return (x.order || 0) - (y.order || 0); }
  levels.sort(byOrder);
  future.sort(byOrder);

  var result = {
    cards: cards,
    questions: questions,
    badges: badges,
    theaters: theaters,
    story: { levels: levels, future: future, branches: branches },
    packs: packs
  };

  root.VILLAGE_CARDS = cards;
  root.VILLAGE_QUESTIONS = questions;
  root.VILLAGE_BADGES = badges;
  root.VILLAGE_MINI_THEATERS = theaters;
  root.VILLAGE_LEVELS = levels;
  root.VILLAGE_FUTURE = future;
  root.VILLAGE_BRANCHES = branches;
  root.VILLAGE_CONTENT = result;

  if (inNode) module.exports = result;
})(typeof globalThis !== 'undefined' ? globalThis : this);
