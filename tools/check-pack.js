#!/usr/bin/env node
/* 股市新手村 · 关卡内容包自检工具
 * 用法：
 *   node tools/check-pack.js                     检查 content/levels/ 下全部关卡包
 *   node tools/check-pack.js content/levels/level3.js   只检查一个包
 * 退出码：0 通过；1 存在错误。
 * 契约见 docs/CONTENT_SPEC.md（本工具由主会话维护，内容子 agent 不要修改）。
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LEVEL_DIR = path.join(ROOT, 'content', 'levels');

const ICONS = new Set(('coin,trend,shield,sprout,map,chart,candle,clock,door,receipt,palette,' +
  'stack,flame,basket,gift,alert,anchor,repair,spark,lock,check,cross,info,book,trophy,calendar,' +
  'home,soundOn,soundOff,theater,play,replay,back,forward,moon,star').split(','));
const ART = new Set(['home', 'room', 'shop', 'exchange', 'chart', 'chartMap', 'ledgerMap', 'mapBg']);
const SPEAKERS = new Set(['旁白', '小周', '阿杰', '王姐']);
const QUALITIES = new Set(['best', 'ok', 'risky']);
const QUESTION_TYPES = new Set(['single', 'multi', 'boolean', 'order', 'match']);
const BOARDS = new Set(['main', 'gem', 'star', 'bse']);
const LEVEL_IDS = { level3: 3, level4: 4, level5: 5, finale: 6 };
const GLOBAL_SUFFIX = { level3: 'LEVEL3', level4: 'LEVEL4', level5: 'LEVEL5', finale: 'FINALE' };
const BANNED = [
  'ST 股票 ±5%', 'ST 通常 ±5%', 'ST 股票通常 ±5%', '沪深主板 ST 股票通常 ±5%',
  '13:00–15:00 连续竞价', '13:00–15:00 是连续竞价'
];

function checkPack(pack, file, errors, warnings) {
  const err = (msg) => errors.push(msg);
  const warn = (msg) => warnings.push(msg);
  const tag = (s) => (file ? path.basename(file) : '(pack)') + ': ' + s;

  if (!pack || typeof pack !== 'object') { err(tag('模块导出应为对象')); return; }
  const level = pack.level;
  if (!level || typeof level !== 'object') { err(tag('缺少 level')); return; }
  const id = level.id;
  if (!LEVEL_IDS[id]) { err(tag(`level.id 必须是 ${Object.keys(LEVEL_IDS).join(' / ')}，实际 ${id}`)); return; }
  if (file && path.basename(file, '.js') !== id) err(tag(`文件名应与 level.id 一致：${id}.js`));
  const order = LEVEL_IDS[id];
  const expectGlobal = 'VILLAGE_LEVEL_PACK_' + GLOBAL_SUFFIX[id];
  const src = file ? fs.readFileSync(file, 'utf8') : '';
  if (file && !src.includes(expectGlobal)) err(tag(`缺少全局导出 ${expectGlobal}`));
  if (file && !src.includes('module.exports')) err(tag('缺少 module.exports（Node 载入需要）'));

  /* ---------- level 基本字段 ---------- */
  ['shortTitle', 'title', 'subtitle', 'goal', 'badgeId', 'art', 'teaser'].forEach((k) => {
    if (typeof level[k] !== 'string' || !level[k].trim()) err(tag(`level.${k} 缺失`));
  });
  if (level.order !== order) err(tag(`level.order 应为 ${order}，实际 ${level.order}`));
  if (level.chapter !== '主线') err(tag("level.chapter 应为 '主线'"));
  if (!ART.has(level.art)) err(tag(`level.art 非法：${level.art}`));
  if (typeof level.completeXp !== 'number' || level.completeXp <= 0) err(tag('level.completeXp 应为正数'));
  if (!Array.isArray(level.scenes) || !level.scenes.length) { err(tag('level.scenes 为空')); return; }
  if (!Array.isArray(level.knowledgeCardIds)) err(tag('level.knowledgeCardIds 缺失'));

  /* ---------- cards ---------- */
  const cards = Array.isArray(pack.cards) ? pack.cards : [];
  if (cards.length < 8 || cards.length > 10) err(tag(`cards 数量应为 8–10，实际 ${cards.length}`));
  const cardIds = new Set();
  for (const c of cards) {
    if (!c || !c.id) { err(tag('存在缺 id 的卡片')); continue; }
    if (cardIds.has(c.id)) err(tag(`卡片 id 重复：${c.id}`));
    cardIds.add(c.id);
    if (!c.id.startsWith('k' + order + '-')) err(tag(`卡片 id 应以 k${order}- 开头：${c.id}`));
    ['title', 'body', 'detail', 'asOf', 'source'].forEach((k) => {
      if (typeof c[k] !== 'string' || !c[k].trim()) err(tag(`${c.id} 缺少 ${k}`));
    });
    if (!Array.isArray(c.tags) || !c.tags.length) err(tag(`${c.id} 缺少 tags`));
    if (c.icon && !ICONS.has(c.icon)) err(tag(`${c.id} icon 不在图标表中：${c.icon}`));
    if (typeof c.body === 'string' && [...c.body].length > 80) err(tag(`${c.id} body 超过 80 字：${[...c.body].length}`));
  }
  if (Array.isArray(level.knowledgeCardIds)) {
    const kset = new Set(level.knowledgeCardIds);
    if (kset.size !== level.knowledgeCardIds.length) err(tag('knowledgeCardIds 有重复'));
    if (kset.size !== cardIds.size || [...kset].some((x) => !cardIds.has(x))) {
      err(tag('knowledgeCardIds 应与 cards 的 id 集合完全一致'));
    }
    if (level.knowledgeCardIds.length < 8 || level.knowledgeCardIds.length > 10) {
      err(tag(`knowledgeCardIds 数量应为 8–10，实际 ${level.knowledgeCardIds.length}`));
    }
  }

  /* ---------- questions ---------- */
  const questions = Array.isArray(pack.questions) ? pack.questions : [];
  const qIds = new Set();
  for (const q of questions) {
    if (!q || !q.id) { err(tag('存在缺 id 的题目')); continue; }
    if (qIds.has(q.id)) err(tag(`题 id 重复：${q.id}`));
    qIds.add(q.id);
    const practice = q.id.startsWith('q' + order + '-p');
    const quiz = q.id.startsWith('q' + order + '-q');
    if (!practice && !quiz) err(tag(`题 id 应以 q${order}-p 或 q${order}-q 开头：${q.id}`));
    if (!QUESTION_TYPES.has(q.type)) err(tag(`${q.id} 未知题型 ${q.type}`));
    if (!q.prompt || !q.explain) err(tag(`${q.id} 缺少 prompt/explain`));
    if (!Array.isArray(q.tags) || !q.tags.length) err(tag(`${q.id} 缺少 tags`));
    if (![1, 2, 3].includes(q.difficulty)) err(tag(`${q.id} difficulty 应为 1–3`));
    if (q.type === 'single' || q.type === 'multi') {
      if (!Array.isArray(q.options) || q.options.length < 2) { err(tag(`${q.id} 选项不足`)); continue; }
      const optIds = new Set(q.options.map((o) => o.id));
      if (optIds.size !== q.options.length) err(tag(`${q.id} 选项 id 重复`));
      if (q.type === 'single') {
        if (!optIds.has(q.answer)) err(tag(`${q.id} 答案不在选项中`));
      } else {
        if (!Array.isArray(q.answer) || !q.answer.length) err(tag(`${q.id} 多选答案格式错误`));
        else if (new Set(q.answer).size !== q.answer.length) err(tag(`${q.id} 多选答案有重复`));
        else for (const a of q.answer) if (!optIds.has(a)) err(tag(`${q.id} 多选答案 ${a} 不在选项中`));
      }
    } else if (q.type === 'boolean') {
      if (typeof q.answer !== 'boolean') err(tag(`${q.id} 判断题答案应为布尔`));
    } else if (q.type === 'order') {
      if (!Array.isArray(q.items) || q.items.length < 2) { err(tag(`${q.id} 缺少 items`)); continue; }
      const itemIds = q.items.map((i) => i.id);
      if (new Set(itemIds).size !== itemIds.length) err(tag(`${q.id} items id 重复`));
      if (!Array.isArray(q.answer) || [...q.answer].sort().join() !== [...itemIds].sort().join()) {
        err(tag(`${q.id} 排序答案应包含且仅包含全部 items`));
      }
    } else if (q.type === 'match') {
      if (!Array.isArray(q.left) || !Array.isArray(q.right)) { err(tag(`${q.id} 缺少 left/right`)); continue; }
      const leftIds = q.left.map((i) => i.id);
      const rightIds = new Set(q.right.map((i) => i.id));
      if (!q.answer || typeof q.answer !== 'object') err(tag(`${q.id} 配对 answer 缺失`));
      else {
        if (Object.keys(q.answer).sort().join() !== [...leftIds].sort().join()) err(tag(`${q.id} 配对答案键应与 left 一致`));
        for (const v of Object.values(q.answer)) if (!rightIds.has(v)) err(tag(`${q.id} 配对答案值不在 right 中`));
      }
    }
  }
  const opt = level.optional || {};
  ['reviewCardIds', 'practiceQuestionIds', 'quizQuestionIds'].forEach((k) => {
    if (!Array.isArray(opt[k])) err(tag(`optional.${k} 缺失`));
  });
  const practiceIds = opt.practiceQuestionIds || [];
  const quizIds = opt.quizQuestionIds || [];
  if (practiceIds.length < 7 || practiceIds.length > 8) err(tag(`练习数量应为 7–8，实际 ${practiceIds.length}`));
  if (quizIds.length !== 5) err(tag(`测试数量应为 5，实际 ${quizIds.length}`));
  const allRef = practiceIds.concat(quizIds);
  if (new Set(allRef).size !== allRef.length) err(tag('练习与测试 id 不得重复'));
  if (allRef.some((x) => !qIds.has(x))) err(tag('optional 引用了不存在的题目'));
  if (qIds.size !== new Set(allRef).size) err(tag('存在未被 optional 引用的题目（pack.questions 应与练习+测试一一对应）'));
  if (Array.isArray(opt.reviewCardIds)) {
    const rset = new Set(opt.reviewCardIds);
    const kset = new Set(level.knowledgeCardIds || []);
    if (rset.size !== kset.size || [...kset].some((x) => !rset.has(x))) {
      err(tag('reviewCardIds 应等于 knowledgeCardIds'));
    }
  }

  /* ---------- badge ---------- */
  if (!pack.badge || typeof pack.badge !== 'object') err(tag('缺少 badge（每关 1 枚通关勋章）'));
  else {
    const b = pack.badge;
    ['id', 'name', 'category', 'rarity', 'condition', 'desc', 'icon'].forEach((k) => {
      if (typeof b[k] !== 'string' || !b[k].trim()) err(tag(`badge.${k} 缺失`));
    });
    if (b.id && !b.id.startsWith('badge-')) err(tag(`badge.id 应以 badge- 开头：${b.id}`));
    if (b.icon && !ICONS.has(b.icon)) err(tag(`badge.icon 不在图标表中：${b.icon}`));
    if (level.badgeId !== b.id) err(tag(`level.badgeId(${level.badgeId}) 应等于 pack.badge.id(${b.id})`));
    if (typeof b.order !== 'number') err(tag('badge.order 应为数字'));
  }

  /* ---------- scenes ---------- */
  const sceneIds = new Set();
  let choiceCount = 0;
  let orderCount = 0;
  let storyCount = 0;
  for (const sc of level.scenes) {
    if (!sc || !sc.id) { err(tag('存在缺 id 的场景')); continue; }
    if (sceneIds.has(sc.id)) err(tag(`场景 id 重复：${sc.id}`));
    sceneIds.add(sc.id);
    if (!/^l\d+-/.test(sc.id)) err(tag(`场景 id 建议以 l${order}- 开头：${sc.id}`));
    if (!['story', 'choice', 'explore', 'order'].includes(sc.type)) { err(tag(`${sc.id} 未知类型 ${sc.type}`)); continue; }
    if (sc.type === 'story') {
      storyCount += 1;
      if (sc.type === 'story' && !Array.isArray(sc.lines)) { err(tag(`${sc.id} 缺少 lines`)); continue; }
      if (!sc.setting) warn(tag(`${sc.id} 缺少 setting`));
      if (!ART.has(sc.art)) err(tag(`${sc.id} art 非法：${sc.art}`));
      if (sc.lines.length < 2) err(tag(`${sc.id} 台词过少（建议 2–4 行）`));
      for (const line of sc.lines) {
        if (!line || !line.speaker || !line.text) err(tag(`${sc.id} 台词字段缺失`));
        else {
          if (!SPEAKERS.has(line.speaker)) err(tag(`${sc.id} 未知角色 ${line.speaker}（可用：${[...SPEAKERS].join('/')}）`));
          if ([...line.text].length > 80) warn(tag(`${sc.id} 台词超过 80 字（建议 ≤60）：${[...line.text].length}`));
        }
      }
    } else if (sc.type === 'choice') {
      choiceCount += 1;
      if (!sc.prompt || typeof sc.xp !== 'number' || sc.xp < 0) err(tag(`${sc.id} 缺少 prompt/xp`));
      if (!cardIds.has(sc.cardId)) err(tag(`${sc.id} cardId 不在本关知识卡中：${sc.cardId}`));
      if (!Array.isArray(sc.options) || sc.options.length < 2 || sc.options.length > 4) { err(tag(`${sc.id} 选项应为 2–4 个`)); continue; }
      const optIds = new Set();
      let bestN = 0;
      for (const o of sc.options) {
        if (!o.id || !o.text || !o.outcome) err(tag(`${sc.id}/${o.id} 字段缺失`));
        if (optIds.has(o.id)) err(tag(`${sc.id} 选项 id 重复：${o.id}`));
        optIds.add(o.id);
        if (!QUALITIES.has(o.quality)) err(tag(`${sc.id}/${o.id} quality 非法：${o.quality}`));
        if (o.quality === 'best') bestN += 1;
        if (o.text && [...o.text].length > 60) warn(tag(`${sc.id}/${o.id} 选项文案超过 60 字`));
      }
      if (bestN !== 1) err(tag(`${sc.id} 应有且仅有 1 个 quality=best 的选项（实际 ${bestN}）`));
    } else if (sc.type === 'explore') {
      if (!sc.title || !Array.isArray(sc.hotspots) || sc.hotspots.length < 4) { err(tag(`${sc.id} 热点缺失（至少 4 个）`)); continue; }
      if (sc.mapArt && !ART.has(sc.mapArt)) err(tag(`${sc.id} mapArt 非法：${sc.mapArt}`));
      const hsIds = new Set();
      for (const h of sc.hotspots) {
        if (!h.id || !h.label || !h.hint) err(tag(`${sc.id}/${h.id} 字段缺失`));
        if (hsIds.has(h.id)) err(tag(`${sc.id} 热点 id 重复`));
        hsIds.add(h.id);
        if (!cardIds.has(h.cardId)) err(tag(`${sc.id}/${h.id} cardId 不在本关知识卡中：${h.cardId}`));
        if (typeof h.x !== 'number' || h.x < 0 || h.x > 100 || typeof h.y !== 'number' || h.y < 0 || h.y > 100) {
          err(tag(`${sc.id}/${h.id} 坐标应在 0–100`));
        }
        if (h.icon && !ICONS.has(h.icon)) err(tag(`${sc.id}/${h.id} icon 不在图标表中：${h.icon}`));
      }
    } else if (sc.type === 'order') {
      orderCount += 1;
      if (id !== 'level4') err(tag(`${sc.id} order 场景目前只允许用于第 4 关`));
      ['title', 'setting', 'prompt', 'success', 'hint'].forEach((k) => {
        if (typeof sc[k] !== 'string' || !sc[k].trim()) err(tag(`${sc.id} 缺少 ${k}`));
      });
      if (!cardIds.has(sc.cardId)) err(tag(`${sc.id} cardId 不在本关知识卡中：${sc.cardId}`));
      if (typeof sc.xp !== 'number' || sc.xp <= 0) err(tag(`${sc.id} xp 应为正数`));
      const acc = sc.account || {};
      if (typeof acc.cash !== 'number' || acc.cash <= 0) err(tag(`${sc.id} account.cash 应为正数`));
      const stock = sc.stock || {};
      if (!stock.name || !BOARDS.has(stock.board)) err(tag(`${sc.id} stock.name/stock.board 缺失或非法`));
      const q = sc.quote || {};
      ['last', 'ask1', 'prevClose', 'limitUp', 'limitDown'].forEach((k) => {
        if (typeof q[k] !== 'number' || q[k] <= 0) err(tag(`${sc.id} quote.${k} 应为正数`));
      });
      if (q.limitDown > q.limitUp) err(tag(`${sc.id} quote.limitDown 不应大于 limitUp`));
      const od = sc.order || {};
      if (od.side !== 'buy') err(tag(`${sc.id} order.side 第一版只支持 'buy'`));
      if (!['limit', 'market'].includes(od.defaultType)) err(tag(`${sc.id} order.defaultType 非法`));
      if (!Number.isFinite(od.defaultPrice) || !Number.isInteger(od.defaultQuantity) || od.defaultQuantity <= 0) {
        err(tag(`${sc.id} order.defaultPrice/defaultQuantity 非法`));
      }
    }
  }
  if (storyCount < 3) err(tag(`story 场景至少 3 个，实际 ${storyCount}`));
  if (choiceCount < 6 || choiceCount > 9) err(tag(`choice 场景应为 6–9 个，实际 ${choiceCount}`));
  if (id === 'level4' && (orderCount < 1 || orderCount > 2)) err(tag(`第 4 关 order 场景应为 1–2 个，实际 ${orderCount}`));
  if (id !== 'level4' && orderCount > 0) err(tag('非第 4 关不应出现 order 场景'));

  /* ---------- 旧口径禁现 ---------- */
  const flat = JSON.stringify(pack);
  for (const bad of BANNED) if (flat.includes(bad)) err(tag(`出现已废止的旧口径：${bad}`));
  const asOfMissing = cards.filter((c) => !c.asOf || !c.source).length;
  if (asOfMissing) err(tag(`有 ${asOfMissing} 张卡片缺少 asOf/source`));
}

function loadPack(file) {
  delete require.cache[require.resolve(file)];
  return require(file);
}

function main() {
  const args = process.argv.slice(2);
  let files = args.filter((a) => !a.startsWith('--'));
  if (!files.length) {
    if (!fs.existsSync(LEVEL_DIR)) {
      console.log('还没有关卡包（content/levels/ 不存在或为空）。');
      return 0;
    }
    files = fs.readdirSync(LEVEL_DIR).filter((f) => /\.js$/.test(f)).sort().map((f) => path.join(LEVEL_DIR, f));
  }
  files = files.map((f) => path.resolve(f));
  let totalErrors = 0;
  let totalWarnings = 0;
  for (const file of files) {
    if (!fs.existsSync(file)) { console.error(`文件不存在：${file}`); totalErrors += 1; continue; }
    const errors = [];
    const warnings = [];
    let pack;
    try {
      pack = loadPack(file);
    } catch (e) {
      errors.push(`${path.basename(file)}: 载入失败：${e.message}`);
    }
    if (pack) checkPack(pack, file, errors, warnings);
    const rel = path.relative(ROOT, file);
    if (!errors.length) {
      const lv = pack && pack.level;
      console.log(`✓ ${rel}（${lv ? lv.id + ' ' + lv.title + '：' + (pack.cards || []).length + ' 卡 / ' + (pack.questions || []).length + ' 题 / ' + lv.scenes.length + ' 场景' : 'ok'}）`);
    } else {
      console.log(`✗ ${rel}（${errors.length} 个错误）`);
      for (const e of errors) console.log('  [错误] ' + e);
    }
    for (const w of warnings) console.log('  [提醒] ' + w);
    totalErrors += errors.length;
    totalWarnings += warnings.length;
  }
  console.log(`\n合计：${files.length} 个文件，错误 ${totalErrors}，提醒 ${totalWarnings}`);
  return totalErrors ? 1 : 0;
}

if (require.main === module) process.exitCode = main();

module.exports = { checkPack, ICONS, ART, SPEAKERS, QUALITIES, QUESTION_TYPES, BOARDS, BANNED };
