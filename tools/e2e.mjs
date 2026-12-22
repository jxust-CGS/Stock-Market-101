#!/usr/bin/env node
/* 股市新手村 · 通用关卡 E2E（原生 CDP，无第三方依赖）
 *
 * 用法：
 *   node tools/e2e.mjs --level level3 --cdp http://127.0.0.1:9333 --base http://127.0.0.1:3000 --out .e2e
 *
 * 前置：
 *   1) 启动静态服务：PORT=3000 node server.js
 *   2) 用工作区内 profile 启动 headless Chrome：
 *      chrome --headless=new --remote-debugging-port=9333 --user-data-dir=.tmp-chrome-profile about:blank
 *
 * 流程：清空 localStorage → 首页 → 指定关卡主线（剧情/决策/探索）→ 通关页 → 总结幕 → 复盘 → 练习（首题故意错）
 *       → 测试（全对）→ 错题本 → 每日小剧场 → 图鉴/勋章墙/设置 → 手机视口无横向溢出。
 * 产出：<out>/result.json、若干截图；有失败或 console error 时退出码为 1。
 * 说明：order 场景（第 4 关）需主会话先接入引擎/UI 后在此补 tryOrder 的实际交互；未适配时脚本会明确失败。
 */
import fs from 'node:fs';
import path from 'node:path';

function parseArgs(argv) {
  const out = { level: 'level3', cdp: 'http://127.0.0.1:9333', base: 'http://127.0.0.1:3000', out: '.e2e' };
  for (let i = 0; i < argv.length; i += 2) {
    const k = argv[i];
    const v = argv[i + 1];
    if (k === '--level') out.level = v;
    else if (k === '--cdp') out.cdp = v.replace(/\/$/, '');
    else if (k === '--base') out.base = v.replace(/\/$/, '');
    else if (k === '--out') out.out = v;
  }
  return out;
}

const args = parseArgs(process.argv.slice(2));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const outDir = path.resolve(args.out);
fs.mkdirSync(outDir, { recursive: true });

const shots = [];
const failures = [];
const consoleErrors = [];
let seq = 0;
let ws;
const pending = new Map();

function fail(msg) { failures.push(msg); console.log('  [FAIL] ' + msg); }
function ok(msg) { console.log('  [ok] ' + msg); }

async function connect() {
  const list = await (await fetch(args.cdp + '/json/list')).json();
  let target = list.find((t) => t.type === 'page');
  if (!target) {
    target = await (await fetch(args.cdp + '/json/new?about:blank', { method: 'PUT' })).json();
  }
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = (e) => rej(new Error('CDP 连接失败: ' + (e && e.message))); });
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); return; }
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
      consoleErrors.push(m.params.args.map((a) => a.value !== undefined ? a.value : (a.description || '')).join(' '));
    } else if (m.method === 'Runtime.exceptionThrown') {
      consoleErrors.push('EXCEPTION: ' + (m.params.exceptionDetails.exception && m.params.exceptionDetails.exception.description || m.params.exceptionDetails.text));
    } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
      consoleErrors.push('LOG: ' + m.params.entry.text);
    }
  };
  for (const domain of ['Page', 'Runtime', 'Log']) {
    await send(domain + '.enable');
  }
}

function send(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++seq;
    pending.set(id, (m) => { if (m.error) reject(new Error(method + ': ' + JSON.stringify(m.error))); else resolve(m.result); });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error('evaluate 失败: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text) + '\n' + expression.slice(0, 200));
  return r.result ? r.result.value : undefined;
}

async function waitFor(expr, timeout = 8000, interval = 120) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    try { if (await evaluate(expr)) return true; } catch (e) { /* 页面切换中 */ }
    await sleep(interval);
  }
  return false;
}

async function click(selector) {
  return evaluate(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) return 'missing';
    if (el.disabled) return 'disabled';
    el.click();
    return 'clicked';
  })()`);
}

async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  const file = path.join(outDir, name + '.png');
  fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  shots.push(name + '.png');
}

async function closeModals() {
  for (let i = 0; i < 2; i++) {
    const got = await click('[data-action="modal-close"]');
    if (got !== 'clicked') break;
    await sleep(200);
  }
}

async function go(hash, wait = 420) {
  await evaluate(`location.hash = ${JSON.stringify(hash)}`);
  await sleep(wait);
  await closeModals();
}

async function getLevelState(levelId) {
  return evaluate(`(() => {
    try {
      const level = VILLAGE_LEVELS.find((l) => l.id === ${JSON.stringify(levelId)});
      if (!level) return { error: 'level not found' };
      const loaded = VillageStore.load(localStorage, new Date());
      const p = loaded.progress;
      const sc = VillageEngine.currentScene(p, level);
      return {
        hash: location.hash,
        completed: !!(p.story[${JSON.stringify(levelId)}] && p.story[${JSON.stringify(levelId)}].completed),
        scene: sc,
        optional: p.optional[${JSON.stringify(levelId)}] || null,
        badgeId: level.badgeId,
        badgeEarned: !!(p.badges && p.badges[level.badgeId]),
        badges: Object.keys(p.badges || {}),
        xp: p.xp,
        settings: p.settings
      };
    } catch (e) { return { error: String(e && e.stack || e) }; }
  })()`);
}

async function getQuestionsByIds(ids) {
  return evaluate(`(() => {
    const ids = ${JSON.stringify(ids)};
    return ids.map((id) => {
      const q = VILLAGE_QUESTIONS.find((x) => x.id === id);
      return q ? { id: q.id, type: q.type, answer: q.answer, options: q.options, items: q.items, left: q.left, right: q.right } : null;
    });
  })()`);
}

async function answerQuestion(q, wrong) {
  if (!q) throw new Error('题目缺失');
  const ans = q.answer;
  if (q.type === 'single' || q.type === 'boolean') {
    const opts = q.type === 'boolean' ? [{ id: 'true' }, { id: 'false' }] : q.options;
    let pick = String(ans);
    if (wrong) {
      const alt = opts.find((o) => String(o.id) !== pick);
      if (alt) pick = String(alt.id);
    }
    await click('[data-action="q-option"][data-value=' + JSON.stringify(pick) + ']');
    await sleep(70);
  } else if (q.type === 'multi') {
    let picks = Array.isArray(ans) ? ans.slice() : [];
    const allIds = (q.options || []).map((o) => String(o.id));
    if (wrong) {
      const comp = allIds.filter((x) => picks.indexOf(x) < 0);
      picks = comp.length ? [comp[0]] : (picks.length > 1 ? [picks[0]] : picks);
    }
    for (const p of picks) {
      await click('[data-action="q-option"][data-value=' + JSON.stringify(String(p)) + ']');
      await sleep(70);
    }
  } else if (q.type === 'order') {
    let order = Array.isArray(ans) ? ans.slice() : [];
    if (wrong) order = order.slice().reverse();
    for (const id of order) {
      await click('[data-action="order-item"][data-value=' + JSON.stringify(String(id)) + ']');
      await sleep(70);
    }
  } else if (q.type === 'match') {
    const left = q.left || [];
    const right = q.right || [];
    for (let i = 0; i < left.length; i++) {
      const lid = String(left[i].id);
      const rid = wrong ? right[(i + 1) % right.length].id : q.answer[left[i].id];
      await evaluate(`(() => {
        const el = document.querySelector('select[data-match=' + JSON.stringify(${JSON.stringify(lid)}) + ']');
        if (!el) return false;
        el.value = ${JSON.stringify(String(rid))};
        el.dispatchEvent(new Event('change', { bubbles: true }));
        return true;
      })()`);
      await sleep(70);
    }
  } else {
    throw new Error('未知题型 ' + q.type);
  }
  const sub = await click('[data-action="q-submit"]');
  if (sub !== 'clicked') throw new Error('找不到或无法点击提交按钮(' + q.id + ')');
  await sleep(140);
  const next = await click('[data-action="q-next"]');
  if (next !== 'clicked') throw new Error('找不到或无法点击下一题按钮(' + q.id + ')');
  await sleep(180);
}

async function runSession(kind, levelId, questions, wrongFirst) {
  const had = await waitFor('!!document.querySelector(".q-card")', 5000);
  if (!had) throw new Error(kind + ' 未出现题目卡片');
  for (let i = 0; i < questions.length; i++) {
    await answerQuestion(questions[i], wrongFirst && i === 0);
  }
  await sleep(250);
}

async function main() {
  console.log(`[e2e] level=${args.level} cdp=${args.cdp} base=${args.base} out=${outDir}`);
  await connect();
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: args.base + '/' });
  await waitFor('!!window.VILLAGE_CONTENT && !!document.querySelector("#app")', 10000);
  await evaluate('localStorage.clear()');
  await send('Page.reload', { ignoreCache: true });
  await waitFor('!!window.VILLAGE_CONTENT && !!document.querySelector("#app")', 10000);
  await sleep(350);

  // 关卡按顺序解锁：目标关之前的关卡用引擎快速通关（只走主线，不跑总结幕/小剧场），
  // 以便单独验收目标关；这不影响对目标关“真实 UI 驱动”的走查。
  const seed = await evaluate(`(() => {
    const target = VILLAGE_LEVELS.find((l) => l.id === ${JSON.stringify(args.level)});
    if (!target) return { error: 'no-level' };
    const loaded = VillageStore.load(localStorage, new Date());
    const p = loaded.progress;
    const now = new Date();
    const allBadges = VILLAGE_BADGES;
    const prev = VILLAGE_LEVELS.filter((l) => l.order < target.order).sort((a, b) => a.order - b.order);
    for (const level of prev) {
      if (p.story[level.id] && p.story[level.id].completed) continue;
      VillageEngine.startLevel(p, level.id);
      let guard = 0;
      while (guard++ < 80) {
        const sc = VillageEngine.currentScene(p, level);
        if (!sc) break;
        if (sc.type === 'story') {
          VillageEngine.advanceStory(p, level, sc.id, now, allBadges);
        } else if (sc.type === 'choice') {
          const best = (sc.options || []).find((o) => o.quality === 'best') || sc.options[0];
          const r = VillageEngine.answerChoice(p, level, sc.id, best.id, now, allBadges);
          if (!r || !r.ok) break;
        } else if (sc.type === 'explore') {
          for (const h of sc.hotspots) VillageEngine.visitHotspot(p, level, sc.id, h.id, now, allBadges);
          const r = VillageEngine.finishExplore(p, level, sc.id, now, allBadges);
          if (!r || !r.ok) break;
        } else if (sc.type === 'order') {
          const board = (sc.stock && sc.stock.board) || 'main';
          const q = sc.quote || {};
          const ans = sc.answer && sc.answer.type === 'limit' ? sc.answer : null;
          const price = ans ? Number(ans.price) : Math.floor(Number(q.last) * 100) / 100;
          const step = board === 'main' || board === 'gem' ? 100 : 1;
          let qty = ans ? Number(ans.quantity) : (board === 'star' ? 200 : 100);
          const cash = Number(sc.account && sc.account.cash);
          if (!ans && isFinite(cash) && price * qty > cash) qty = Math.floor(cash / price / step) * step;
          const r = VillageEngine.submitOrder(p, level, sc.id, { type: 'limit', price, quantity: qty }, now, allBadges);
          if (!r || !r.ok) break;
        } else {
          break;
        }
      }
    }
    VillageEngine.syncDaily(p, now, VILLAGE_MINI_THEATERS);
    VillageStore.save(localStorage, p);
    return { prev: prev.map((l) => l.id), xp: p.xp };
  })()`);
  if (seed && seed.error) throw new Error('前置关卡预置失败：' + seed.error);
  if (seed && seed.prev && seed.prev.length) {
    console.log('[e2e] 已用引擎快速通关前置关卡：' + seed.prev.join(', '));
    await send('Page.reload', { ignoreCache: true });
    await waitFor('!!window.VILLAGE_CONTENT && !!document.querySelector("#app")', 10000);
    await sleep(350);
  }

  const meta = await evaluate(`(() => {
    const level = VILLAGE_LEVELS.find((l) => l.id === ${JSON.stringify(args.level)});
    if (!level) return null;
    return { id: level.id, title: level.title, badgeId: level.badgeId, scenes: level.scenes.length,
      practice: level.optional.practiceQuestionIds, quiz: level.optional.quizQuestionIds };
  })()`);
  if (!meta) throw new Error('未找到关卡 ' + args.level);
  console.log(`[e2e] ${meta.id}《${meta.title}》 场景 ${meta.scenes}，练习 ${meta.practice.length}，测试 ${meta.quiz.length}`);

  // 首页
  await go('#/', 450);
  await shot('01-home');

  // 进入关卡：先检查场景动画/播放器（若有 story 开场）
  await evaluate(`location.hash = '#/level/' + ${JSON.stringify(args.level)}`);
  await sleep(500);
  await closeModals();
  const hasStage = await evaluate('!!document.querySelector(".story-stage") || !!document.querySelector(".scene-panel")');
  if (hasStage) {
    await waitFor('!!document.querySelector(".story-stage")', 3000);
    await sleep(300);
    const stageInfo = await evaluate(`(() => {
      const p = VillageStore.load(localStorage, new Date()).progress;
      return { hasStage: !!document.querySelector(".story-stage"), dialogue: (document.querySelector(".dialogue-box") || {}).textContent || "",
        hasReplay: !!document.querySelector('[data-action="replay-story"]'), speed: p.settings && p.settings.storySpeed };
    })()`);
    if (stageInfo.hasStage) {
      if (!stageInfo.dialogue.trim()) fail('场景舞台已渲染但对话盒为空');
      if (!stageInfo.hasReplay) fail('场景舞台缺少“重播场景”按钮');
      await shot('02-level-start');
      const sp = await click('[data-action="set-story-speed"][data-speed="4"]');
      if (sp !== 'clicked') fail('找不到语速档按钮');
      await sleep(160);
      await evaluate('location.hash = "#/settings"');
      await sleep(300);
      const spd = await evaluate('VillageStore.load(localStorage, new Date()).progress.settings.storySpeed');
      if (spd !== 4) fail('全局语速未写入进度：' + spd);
      else ok('全局语速切换 2× 生效');
      await evaluate('location.hash = "#/level/" + ' + JSON.stringify(args.level));
      await sleep(350);
      await click('[data-action="replay-story"]');
      await sleep(200);
      await shot('03-level-replay');
      // 恢复默认语速，避免影响后续截图/自动化节奏
      const back = await click('[data-action="set-story-speed"][data-speed="2"]');
      if (back !== 'clicked') await evaluate('(() => { const p = VillageStore.load(localStorage, new Date()).progress; p.settings.storySpeed = 2; VillageStore.save(localStorage, p); })()');
    }
  }

  // 驱动主线
  let steps = 0;
  let shotChoice = false, shotExplore = false;
  for (; steps < 320; steps++) {
    const st = await getLevelState(args.level);
    if (st.error) { fail('读取进度失败：' + st.error); break; }
    if (!st.hash.startsWith('#/level/')) break;
    const sc = st.scene;
    if (!sc) { if (st.completed) break; await sleep(150); continue; }
    if (sc.type === 'story') {
      const r = await click('[data-action="advance-story"]:not([disabled])');
      if (r !== 'clicked') { await closeModals(); await sleep(150); }
      else await sleep(170);
    } else if (sc.type === 'choice') {
      if (!shotChoice) { await shot('04-choice'); shotChoice = true; }
      const best = (sc.options || []).find((o) => o.quality === 'best') || sc.options[0];
      const r1 = await click('[data-action="play-option"][data-option=' + JSON.stringify(String(best.id)) + ']');
      if (r1 !== 'clicked') { fail('决策选项点击失败：' + sc.id); break; }
      await sleep(170);
      const r2 = await click('[data-action="play-continue"]:not([disabled])');
      if (r2 !== 'clicked') { fail('决策结果继续按钮失败：' + sc.id); break; }
      await sleep(170);
    } else if (sc.type === 'explore') {
      if (!shotExplore) {
        const first = await click('[data-action="visit-hotspot"]:not(.visited)');
        await sleep(160);
        await shot('05-explore');
        shotExplore = true;
        if (first !== 'clicked') {
          const fin = await click('[data-action="finish-explore"]:not([disabled])');
          if (fin === 'clicked') { await sleep(170); continue; }
        }
        continue;
      }
      const nextHs = await click('[data-action="visit-hotspot"]:not(.visited)');
      if (nextHs === 'clicked') { await sleep(150); continue; }
      const fin = await click('[data-action="finish-explore"]:not([disabled])');
      if (fin !== 'clicked') { await closeModals(); await sleep(150); continue; }
      await sleep(170);
    } else if (sc.type === 'order') {
      const board = (sc.stock && sc.stock.board) || 'main';
      const q = sc.quote || {};
      const ans = sc.answer && sc.answer.type === 'limit' ? sc.answer : null;
      const price = ans ? Number(ans.price) : Math.floor(Number(q.last) * 100) / 100;
      const step = board === 'main' || board === 'gem' ? 100 : 1;
      let qty = ans ? Number(ans.quantity) : (board === 'star' ? 200 : 100);
      const cash = Number(sc.account && sc.account.cash);
      if (!ans && isFinite(cash) && price * qty > cash) qty = Math.floor(cash / price / step) * step;

      // 先故意选市价委托，验证界面内联拒绝原因
      await click('[data-action="order-type"][data-value="market"]');
      await sleep(150);
      const bad = await click('[data-action="submit-order"]:not([disabled])');
      if (bad !== 'clicked') { fail('order 提交按钮点击失败：' + sc.id); break; }
      await sleep(160);
      const errShown = await evaluate(`(() => {
        const box = document.getElementById('order-error');
        return !!box && !box.hidden && box.textContent.trim().length > 0;
      })()`);
      if (!errShown) { fail('order 非法委托未显示内联校验原因：' + sc.id); break; }
      await shot('05b-order-error');

      // 改为限价委托并填入合规价格与数量
      await click('[data-action="order-type"][data-value="limit"]');
      await sleep(160);
      const filled = await evaluate(`(() => {
        const set = (sel, v) => {
          const el = document.querySelector(sel);
          if (!el) return false;
          el.value = v;
          el.dispatchEvent(new Event('input', { bubbles: true }));
          return true;
        };
        return set('#order-price', ${JSON.stringify(String(price))}) && set('#order-quantity', ${JSON.stringify(String(qty))});
      })()`);
      if (!filled) { fail('order 表单填写失败：' + sc.id); break; }
      await sleep(100);
      await shot('05c-order-form');
      const submit = await click('[data-action="submit-order"]:not([disabled])');
      if (submit !== 'clicked') { fail('order 提交按钮点击失败：' + sc.id); break; }
      await sleep(170);
      const cont = await click('[data-action="play-continue"]:not([disabled])');
      if (cont !== 'clicked') { fail('order 结果继续按钮失败：' + sc.id); break; }
      await sleep(170);
    } else {
      fail('未知场景类型：' + sc.type + '（' + sc.id + '）');
      break;
    }
  }
  await closeModals();
  let st = await getLevelState(args.level);
  if (!st.completed) {
    fail(`主线未通关（steps=${steps}, hash=${st.hash}, completed=${st.completed}）`);
  } else {
    ok(`主线通关（${steps} 步），成长值 ${st.xp}，勋章 ${st.badges.join(',')}`);
    if (!st.badgeEarned) fail('通关但未获得本关勋章 ' + st.badgeId);
    if (st.hash.indexOf('#/complete/') !== 0) await go('#/complete/' + args.level, 450);
    await sleep(300);
    await closeModals();
    await waitFor('!!document.querySelector(".complete-hero, .page")', 3000);
    await shot('06-complete');
  }

  // 总结幕
  await go('#/summary/' + args.level, 450);
  const summaryOk = await evaluate(`(() => {
    const cards = document.querySelectorAll('.summary-card').length;
    const hasReview = !!document.querySelector('a[href^="#/review/"]');
    const hasPractice = !!document.querySelector('a[href^="#/practice/"]');
    const hasQuiz = !!document.querySelector('a[href^="#/quiz/"]');
    return cards >= 4 && hasReview && hasPractice && hasQuiz;
  })()`);
  if (!summaryOk) fail('总结幕未正常渲染');
  await shot('07-summary');

  // 复盘
  await go('#/review/' + args.level, 450);
  const revBtn = await click('[data-action="review-complete"]');
  if (revBtn === 'clicked') {
    await sleep(350);
    const revDone = await evaluate(`(() => { const p = VillageStore.load(localStorage, new Date()).progress; return !!(p.optional[${JSON.stringify(args.level)}] && p.optional[${JSON.stringify(args.level)}].reviewDone); })()`);
    if (!revDone) fail('复盘未记为完成'); else ok('复盘完成');
  } else {
    fail('找不到复盘完成按钮（可能已复盘或页面异常）');
  }

  // 练习（首题故意答错，生成错题本条目）
  const practiceQs = await getQuestionsByIds(meta.practice);
  if (practiceQs.some((q) => !q)) fail('练习题目数据缺失');
  await evaluate(`location.hash = '#/practice/' + ${JSON.stringify(args.level)}`);
  await sleep(500);
  try {
    await runSession('practice', args.level, practiceQs, true);
    const o = await evaluate(`VillageStore.load(localStorage, new Date()).progress.optional[${JSON.stringify(args.level)}]`);
    if (!o || !o.practiceDone) fail('练习未完成'); else ok('练习完成（首题故意答错）');
    await shot('08-practice-result');
  } catch (e) { fail('练习流程失败：' + e.message); }

  // 单元测试（全对）
  const quizQs = await getQuestionsByIds(meta.quiz);
  if (quizQs.some((q) => !q)) fail('测试题目数据缺失');
  await evaluate(`location.hash = '#/quiz/' + ${JSON.stringify(args.level)}`);
  await sleep(500);
  try {
    await runSession('quiz', args.level, quizQs, false);
    const o = await evaluate(`VillageStore.load(localStorage, new Date()).progress.optional[${JSON.stringify(args.level)}]`);
    if (!o || o.quizBest !== 100) fail('测试未取得 100 分：' + (o && o.quizBest)); else ok('测试 100 分');
  } catch (e) { fail('测试流程失败：' + e.message); }

  // 错题本
  await go('#/wrongbook', 450);
  const wb = await evaluate(`(() => {
    const p = VillageStore.load(localStorage, new Date()).progress;
    const items = Object.keys((p.wrongBook && p.wrongBook.items) || {});
    return { count: items.length, text: (document.querySelector('#app') || {}).innerText || '' };
  })()`);
  if (!wb.count) fail('错题本没有记录（首题答错应产生 1 条）');
  else ok('错题本记录数：' + wb.count);
  await shot('09-wrongbook');

  // 每日小剧场
  await go('#/daily', 550);
  const dailyOpts = await evaluate('document.querySelectorAll("[data-action=\\"daily-option\\"]").length');
  if (dailyOpts > 0) {
    await click('[data-action="daily-option"]');
    await sleep(300);
    const dailyDone = await evaluate('VillageStore.load(localStorage, new Date()).progress.daily.doneToday');
    if (!dailyDone) fail('每日小剧场未记为完成'); else ok('每日小剧场完成');
  } else ok('每日小剧场今日已完成或无可选项');

  // 其它页面
  for (const [hash, key] of [['#/atlas', 'atlas'], ['#/badges', 'badges'], ['#/settings', 'settings'], ['#/', 'home']]) {
    await go(hash, 380);
    const nonEmpty = await evaluate('((document.querySelector("#app") || {}).innerText || "").trim().length > 20');
    if (!nonEmpty) fail('页面渲染为空：' + hash);
    if (key === 'badges') await shot('10-badges');
  }

  // 手机视口：总结幕无横向溢出
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await go('#/summary/' + args.level, 500);
  const overflow = await evaluate('({ sw: document.documentElement.scrollWidth, iw: window.innerWidth })');
  if (overflow.sw > overflow.iw + 1) fail(`手机视口横向溢出：${overflow.sw} > ${overflow.iw}`);
  else ok(`手机视口无横向溢出（${overflow.sw}/${overflow.iw}）`);
  await shot('11-mobile-summary');
  await send('Emulation.clearDeviceMetricsOverride');

  // 汇总
  await sleep(250);
  const finalState = await evaluate(`(() => {
    const p = VillageStore.load(localStorage, new Date()).progress;
    const o = p.optional[${JSON.stringify(args.level)}] || {};
    return { xp: p.xp, badges: Object.keys(p.badges || {}), knowledge: Object.keys(p.knowledge || {}).length,
      wrongBook: Object.keys((p.wrongBook && p.wrongBook.items) || {}).length,
      practiceDone: !!o.practiceDone, quizBest: o.quizBest || 0, dailyDone: !!p.daily.doneToday };
  })()`);
  const result = {
    level: args.level, title: meta.title, at: new Date().toISOString(),
    steps, failures, consoleErrors, screenshots: shots, finalState
  };
  fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(result, null, 2));
  console.log('\n[e2e] 最终状态：' + JSON.stringify(finalState));
  console.log('[e2e] console errors: ' + (consoleErrors.length ? JSON.stringify(consoleErrors) : '0'));
  console.log('[e2e] failures: ' + failures.length);
  console.log('[e2e] 截图 ' + shots.length + ' 张，结果写入 ' + path.join(outDir, 'result.json'));
  if (consoleErrors.length) failures.push('console errors: ' + consoleErrors.join(' | '));
  ws.close();
  process.exitCode = failures.length ? 1 : 0;
}

main().catch((e) => {
  console.error('[e2e] 运行异常：', e);
  const result = { level: args.level, failures: failures.concat([String(e && e.stack || e)]), consoleErrors, screenshots: shots };
  fs.writeFileSync(path.join(outDir, 'result.json'), JSON.stringify(result, null, 2));
  try { if (ws) ws.close(); } catch (e2) { /* ignore */ }
  process.exitCode = 1;
});
