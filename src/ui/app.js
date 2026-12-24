/* 股市新手村 · 界面交互（无框架，hash 路由）
 * 约定：
 * - 所有业务状态变更都经由 VillageEngine；本文件只负责渲染与临时会话状态。
 * - 练习 / 测试在整组答完时才结算；错题本复习每题即时记录。
 * - 时间一律通过 now() 注入，方便以后测试。
 */
(function (root) {
  'use strict';

  var doc = root.document;
  if (!doc) return;

  var Util = root.VillageUtil;
  var Engine = root.VillageEngine;
  var Store = root.VillageStore;
  var Ill = root.VillageIllustrations;
  var Sound = root.VillageSound;
  var Speech = root.VillageSpeech;
  var BadgesCore = root.VillageBadges;
  var WrongBook = root.VillageWrongBook;
  var Streak = root.VillageStreak;

  var BADGES = root.VILLAGE_BADGES || [];
  var CARDS = root.VILLAGE_CARDS || [];
  var QUESTIONS = root.VILLAGE_QUESTIONS || [];
  var THEATERS = root.VILLAGE_MINI_THEATERS || [];
  var LEVELS = root.VILLAGE_LEVELS || [];
  var FUTURE = root.VILLAGE_FUTURE || [];
  var BRANCHES = root.VILLAGE_BRANCHES || [];

  var BOOL_OPTIONS = [
    { id: 'true', text: '正确' },
    { id: 'false', text: '错误' }
  ];

  /* 场景动画与语音：5 档速度，0.5× / 0.75× / 1× / 1.5× / 2×，默认 1×（索引 2），
   * 同时作用于画面节奏与语音语速。 */
  var STORY_SPEEDS = [0.5, 0.75, 1, 1.5, 2];
  var STORY_SPEED_LABELS = ['0.5×', '0.75×', '1×', '1.5×', '2×'];
  var STORY_VISUAL_CHAR_MS = 110;
  var STORY_MIN_LINE_MS = 1500;
  var STORY_LINE_GAP_MS = 280;

  function indexBy(list, key) {
    var out = {};
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i][key]) out[list[i][key]] = list[i];
    }
    return out;
  }

  var CARD_BY_ID = indexBy(CARDS, 'id');
  var QUESTION_BY_ID = indexBy(QUESTIONS, 'id');
  var BADGE_BY_ID = indexBy(BADGES, 'id');
  var LEVEL_BY_ID = indexBy(LEVELS, 'id');
  var THEATER_BY_ID = indexBy(THEATERS, 'id');

  var appEl = doc.getElementById('app');
  var modalRoot = doc.getElementById('modal-root');
  var toastRoot = doc.getElementById('toast-root');
  var soundBtn = doc.getElementById('sound-toggle');

  var app = {
    storage: null,
    progress: null,
    loaded: false,
    reset: false,
    route: null,
    session: null,
    playOutcome: null,
    activeHotspot: null,
    atlasFilter: 'all',
    modal: null,
    badgeQueue: [],
    lastFocus: null,
    storyTimer: null,
    storyKey: null,
    storyRun: 0,
    orderForm: null
  };

  /* ---------------- 小工具 ---------------- */

  function now() {
    return new Date();
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      if (c === '&') return '&amp;';
      if (c === '<') return '&lt;';
      if (c === '>') return '&gt;';
      if (c === '"') return '&quot;';
      return '&#39;';
    });
  }

  function icon(name, cls) {
    return Ill.icon(name, cls);
  }

  function sortedLevels() {
    return LEVELS.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
  }

  function nextMainLevel(level) {
    var list = sortedLevels();
    var i = list.indexOf(level);
    if (i < 0 || i >= list.length - 1) return null;
    return list[i + 1];
  }

  function firstIncompleteLevel() {
    var list = sortedLevels();
    for (var i = 0; i < list.length; i++) {
      if (!isLevelCompleted(list[i].id)) return list[i];
    }
    return null;
  }

  function isLevelCompleted(levelId) {
    return !!(app.progress.story[levelId] && app.progress.story[levelId].completed);
  }

  function isLevelStarted(levelId) {
    var st = app.progress.story[levelId];
    return !!(st && st.started);
  }

  function levelUnlocked(level) {
    if (app.progress && app.progress.settings && app.progress.settings.unlockAll === true) return true;
    var list = sortedLevels();
    for (var i = 0; i < list.length; i++) {
      if (list[i].order < level.order && !isLevelCompleted(list[i].id)) return false;
    }
    return true;
  }

  function badgeTone(id) {
    if (id === 'badge-map') return 'blue';
    if (id === 'badge-chart') return 'gold';
    if (id === 'badge-ledger') return 'gold';
    if (id === 'badge-order') return 'blue';
    if (id === 'badge-calm') return 'green';
    if (id === 'badge-timeline') return 'gold';
    if (id === 'badge-fix') return 'green';
    return '';
  }

  function cardTitle(cardId) {
    var card = CARD_BY_ID[cardId];
    return card ? card.title : '知识卡';
  }

  function speakerClass(name) {
    if (name === '旁白') return 'narrator';
    if (name === '小周') return 'zhou';
    if (name === '阿杰') return 'jie';
    if (name === '王姐') return 'wang';
    return '';
  }

  function shortDate(key) {
    if (!key) return '';
    var p = String(key).split('-');
    return Number(p[1]) + ' 月 ' + Number(p[2]) + ' 日';
  }

  function tagList(tags) {
    if (!tags || !tags.length) return '';
    return tags.map(function (t) { return '<span class="tag">' + esc(t) + '</span>'; }).join('');
  }

  function pageHead(eyebrow, title, lead) {
    return '<header class="page-head">' +
      (eyebrow ? '<div class="eyebrow">' + eyebrow + '</div>' : '') +
      '<h1>' + title + '</h1>' +
      (lead ? '<p class="lead">' + lead + '</p>' : '') +
      '</header>';
  }

  function playHead(level, backHref, backLabel, rightHtml) {
    return '<div class="play-head">' +
      '<a class="btn btn-ghost btn-sm" href="' + backHref + '">' + icon('back') + esc(backLabel) + '</a>' +
      '<h1 class="play-title">' + esc(level ? level.shortTitle + ' · ' + level.title : '') + '</h1>' +
      (rightHtml || '') +
      '</div>';
  }

  function emptyState(iconName, title, text, actionsHtml) {
    return '<div class="empty">' + icon(iconName) +
      '<h3>' + esc(title) + '</h3>' +
      '<p>' + text + '</p>' +
      (actionsHtml ? '<div class="row center-row">' + actionsHtml + '</div>' : '') +
      '</div>';
  }

  /* ---------------- 提示 / 音效 / 存档 ---------------- */

  function toast(text, type) {
    if (!toastRoot) return;
    var t = doc.createElement('div');
    t.className = 'toast' + (type ? ' ' + type : '');
    t.textContent = text;
    toastRoot.appendChild(t);
    root.setTimeout(function () {
      t.classList.add('out');
      root.setTimeout(function () {
        if (t.parentNode) t.parentNode.removeChild(t);
      }, 320);
    }, 2400);
  }

  function playSound(name) {
    if (!Sound) return;
    var enabled = app.progress && app.progress.settings ? app.progress.settings.sound !== false : true;
    Sound.play(name, enabled);
  }

  function save() {
    var ok = Store.save(app.storage, app.progress);
    if (!ok) toast('进度保存失败：浏览器可能禁用了本地存储', 'error');
    return ok;
  }

  /* ---------------- 场景动画与语音播报 ---------------- */

  function storySpeedIndex() {
    var v = app.progress && app.progress.settings ? app.progress.settings.storySpeed : 2;
    return Number.isInteger(v) && v >= 0 && v < STORY_SPEEDS.length ? v : 2;
  }

  function storySpeedFactor() {
    return STORY_SPEEDS[storySpeedIndex()];
  }

  function speechSupported() {
    return !!(Speech && Speech.supported && Speech.supported());
  }

  function storyVoiceEnabled() {
    var v = app.progress && app.progress.settings ? app.progress.settings.storyVoice : true;
    return v !== false;
  }

  function canSpeakNow() {
    return speechSupported() && storyVoiceEnabled();
  }

  function storyVisualMs(text) {
    var len = String(text || '').length;
    return Math.max(STORY_MIN_LINE_MS, len * STORY_VISUAL_CHAR_MS) / storySpeedFactor();
  }

  function estimateSpeechMs(text) {
    var len = String(text || '').length;
    return (Math.max(1400, len * 240) / storySpeedFactor()) + 500;
  }

  function speedControlsHtml() {
    var current = storySpeedIndex();
    var out = '<div class="story-speed" role="group" aria-label="播放速度">' +
      '<span class="story-speed-label">' + icon('clock') + '播放速度</span>';
    for (var i = 0; i < STORY_SPEEDS.length; i++) {
      out += '<button class="speed-chip' + (i === current ? ' is-active' : '') + '" type="button" ' +
        'aria-pressed="' + (i === current ? 'true' : 'false') + '" ' +
        'data-action="set-story-speed" data-speed="' + i + '">' + STORY_SPEED_LABELS[i] + '</button>';
    }
    return out + '</div>';
  }

  function voiceToggleHtml() {
    var on = storyVoiceEnabled();
    var supported = speechSupported();
    return '<button class="speed-chip voice-chip' + (on ? ' is-active' : '') + '" type="button" ' +
      'aria-pressed="' + (on ? 'true' : 'false') + '" data-action="toggle-story-voice"' +
      (supported ? '' : ' disabled title="当前浏览器不支持语音合成"') + '>' +
      icon(on ? 'soundOn' : 'soundOff') + (on ? '语音开' : '语音关') + '</button>';
  }

  function storyPlayerHtml(key) {
    return '<div class="story-player" data-story-player data-story-key="' + esc(key) + '">' +
      '<div class="story-player-main">' +
        '<button class="btn btn-ghost btn-sm story-replay" type="button" data-action="replay-story">' + icon('replay') + '重播场景</button>' +
        voiceToggleHtml() +
        '<span class="story-status" data-story-status aria-live="polite"></span>' +
      '</div>' +
      speedControlsHtml() +
    '</div>';
  }

  /* 舞台：插画 + 对话框覆盖层 + 隐藏台词脚本。每日小剧场与剧情共用。 */
  function storyStageHtml(artName, lines, opts) {
    opts = opts || {};
    lines = lines || [];
    var first = lines[0] || { speaker: '旁白', text: '' };
    var script = '';
    for (var i = 0; i < lines.length; i++) {
      var sp = lines[i].speaker || '旁白';
      script += '<span data-story-script-line data-speaker="' + esc(sp) + '">' + esc(lines[i].text || '') + '</span>';
    }
    return '<div class="scene-stage" data-story-stage data-art="' + esc(artName) + '">' +
      (opts.setting ? '<div class="stage-location">' + icon('theater') + esc(opts.setting) + '</div>' : '') +
      '<div class="scene-art stage-art" aria-hidden="true">' + Ill.scene(artName) + '</div>' +
      '<div class="dialogue-box" data-story-dialogue aria-live="polite">' +
        '<span class="dialogue-speaker speaker ' + speakerClass(first.speaker || '旁白') + '" data-story-speaker>' + esc(first.speaker || '旁白') + '</span>' +
        '<p class="dialogue-text" data-story-text>' + esc(first.text || '') + '</p>' +
      '</div>' +
      '<div class="story-script" hidden data-story-script>' + script + '</div>' +
    '</div>';
  }

  function stopStoryAnimation() {
    app.storyRun = (app.storyRun || 0) + 1;
    if (app.storyTimer) {
      root.clearTimeout(app.storyTimer);
      app.storyTimer = null;
    }
    if (Speech && Speech.cancel) Speech.cancel();
  }

  function setStoryStatus(text) {
    var el = appEl.querySelector('[data-story-status]');
    if (el) el.textContent = text;
  }

  function showStoryLine(line, stage, dialogue) {
    var sp = line.speaker || '旁白';
    var spCls = speakerClass(sp);
    var spEl = dialogue.querySelector('[data-story-speaker]');
    var textEl = dialogue.querySelector('[data-story-text]');
    if (spEl) {
      spEl.textContent = sp;
      spEl.className = 'dialogue-speaker speaker ' + spCls;
    }
    if (textEl) textEl.textContent = line.text || '';
    dialogue.classList.remove('is-enter');
    void dialogue.offsetWidth;
    dialogue.classList.add('is-enter');
    if (spCls && spCls !== 'narrator') stage.setAttribute('data-speaking', spCls);
    else stage.removeAttribute('data-speaking');
  }

  function startStoryAnimation(mode) {
    stopStoryAnimation();
    var player = appEl.querySelector('[data-story-player]');
    var stage = appEl.querySelector('[data-story-stage]');
    if (!player || !stage) { app.storyKey = null; return; }
    var key = player.getAttribute('data-story-key') || '';
    var script = stage.querySelector('[data-story-script]');
    var lineEls = script ? Array.prototype.slice.call(script.querySelectorAll('[data-story-script-line]')) : [];
    var lines = lineEls.map(function (el) {
      return { speaker: el.getAttribute('data-speaker') || '旁白', text: el.textContent || '' };
    });
    if (!lines.length) return;
    var dialogue = stage.querySelector('[data-story-dialogue]');
    if (!dialogue) return;

    if (mode === 'auto' && app.storyKey === key) {
      showStoryLine(lines[lines.length - 1], stage, dialogue);
      stage.classList.add('is-playing');
      stage.removeAttribute('data-speaking');
      setStoryStatus('已播放完，可点重播');
      return;
    }
    app.storyKey = key;
    stage.classList.remove('is-playing');
    void stage.offsetWidth;
    stage.classList.add('is-playing');

    var run = app.storyRun;
    var idx = 0;

    function finishPlayback() {
      if (run !== app.storyRun) return;
      stage.removeAttribute('data-speaking');
      setStoryStatus('已播放完，可点重播');
    }

    function nextLine() {
      if (run !== app.storyRun) return;
      idx += 1;
      if (idx >= lines.length) { finishPlayback(); return; }
      app.storyTimer = root.setTimeout(function () {
        app.storyTimer = null;
        if (run !== app.storyRun) return;
        playLine();
      }, STORY_LINE_GAP_MS);
    }

    function playLine() {
      if (run !== app.storyRun) return;
      var line = lines[idx];
      showStoryLine(line, stage, dialogue);
      var isLast = idx === lines.length - 1;
      var spoken = false;
      var ended = false;
      function lineDone() {
        if (ended || run !== app.storyRun) return;
        ended = true;
        if (app.storyTimer) { root.clearTimeout(app.storyTimer); app.storyTimer = null; }
        if (isLast) finishPlayback();
        else nextLine();
      }
      if (canSpeakNow()) {
        var safetyMs = Math.max(3000, Math.round(estimateSpeechMs(line.text || '') * 1.8));
        spoken = Speech.speak({
          text: line.text || '',
          speaker: line.speaker || '旁白',
          factor: storySpeedFactor(),
          onend: lineDone,
          onerror: function () {
            if (ended || run !== app.storyRun) return;
            /* 语音被浏览器拦截或失败时退回纯定时推进，避免整幕瞬间跳完 */
            if (app.storyTimer) { root.clearTimeout(app.storyTimer); app.storyTimer = null; }
            setStoryStatus('播放中 · 第 ' + (idx + 1) + ' / ' + lines.length + ' 句');
            app.storyTimer = root.setTimeout(lineDone, storyVisualMs(line.text || ''));
          }
        });
        if (spoken && !ended && !app.storyTimer) app.storyTimer = root.setTimeout(lineDone, safetyMs);
      }
      if (!spoken) {
        app.storyTimer = root.setTimeout(lineDone, storyVisualMs(line.text || ''));
      }
      setStoryStatus((spoken ? '语音播放中' : '播放中') + ' · 第 ' + (idx + 1) + ' / ' + lines.length + ' 句');
    }

    playLine();
  }

  function handleReplayStory() {
    if (!appEl.querySelector('[data-story-player]')) return;
    playSound('click');
    stopStoryAnimation();
    startStoryAnimation('replay');
  }

  function handleSetStorySpeed(el) {
    var idx = Number(el.getAttribute('data-speed'));
    if (!Number.isInteger(idx) || idx < 0 || idx >= STORY_SPEEDS.length) return;
    var changed = storySpeedIndex() !== idx;
    app.progress.settings.storySpeed = idx;
    save();
    playSound('select');
    if (!changed) return;
    var hasPlayer = !!appEl.querySelector('[data-story-player]');
    render({ keepScroll: true, storyMode: hasPlayer ? 'replay' : 'auto' });
  }

  function handleToggleStoryVoice() {
    if (!speechSupported()) {
      toast('当前浏览器不支持语音播报', 'info');
      return;
    }
    app.progress.settings.storyVoice = !storyVoiceEnabled();
    save();
    playSound('select');
    var hasPlayer = !!appEl.querySelector('[data-story-player]');
    render({ keepScroll: true, storyMode: hasPlayer ? 'replay' : 'auto' });
  }

  function handleToggleUnlockAll() {
    var next = !(app.progress.settings.unlockAll === true);
    app.progress.settings.unlockAll = next;
    save();
    playSound('click');
    toast(next ? '已开放所有关卡' : '已恢复按顺序解锁', 'info');
    render({ keepScroll: true });
  }

  /* ---------------- 勋章弹窗 / 通用弹窗 ---------------- */

  function queueBadges(list) {
    if (!list || !list.length) return;
    for (var i = 0; i < list.length; i++) {
      if (list[i]) app.badgeQueue.push(list[i]);
    }
    showNextBadgeModal();
  }

  function showNextBadgeModal() {
    if (app.modal || app.badgeQueue.length === 0) return;
    var def = app.badgeQueue.shift();
    openBadgeModal(def);
  }

  function openModal(innerHtml, opts) {
    opts = opts || {};
    app.lastFocus = doc.activeElement;
    app.modal = { type: opts.type || 'generic' };
    modalRoot.innerHTML = '<div class="modal-overlay" data-action="modal-overlay">' +
      '<div class="modal ' + (opts.className || '') + '" role="dialog" aria-modal="true" aria-label="' + esc(opts.label || '提示') + '">' +
      innerHtml +
      '</div></div>';
    doc.documentElement.style.overflow = 'hidden';
    var focusEl = modalRoot.querySelector('[data-autofocus]') ||
      modalRoot.querySelector('.modal button, .modal a[href], .modal select');
    if (focusEl && focusEl.focus) focusEl.focus();
  }

  function closeModal() {
    if (!app.modal) return;
    modalRoot.innerHTML = '';
    app.modal = null;
    doc.documentElement.style.overflow = '';
    if (app.lastFocus && doc.contains(app.lastFocus) && app.lastFocus.focus) {
      try { app.lastFocus.focus(); } catch (e) { /* 忽略 */ }
    } else if (appEl && appEl.focus) {
      try { appEl.focus({ preventScroll: true }); } catch (e2) { /* 忽略 */ }
    }
    app.lastFocus = null;
    if (app.badgeQueue.length > 0) showNextBadgeModal();
  }

  function openBadgeModal(def) {
    var tone = badgeTone(def.id);
    var html =
      '<button class="modal-close" type="button" data-action="modal-close" aria-label="关闭">' + icon('cross') + '</button>' +
      '<div class="eyebrow center">' + icon('trophy') + '新勋章解锁</div>' +
      '<div class="badge-big' + (tone ? ' ' + tone : '') + '">' + icon(def.icon) + '</div>' +
      '<h2>' + esc(def.name) + '</h2>' +
      '<div class="badge-meta center">' +
        '<span class="pill gold">' + esc(def.rarity || '勋章') + '</span>' +
        '<span class="pill">' + esc(def.category || '成长') + '</span>' +
      '</div>' +
      '<p class="badge-desc">' + esc(def.desc || '') + '</p>' +
      '<p class="badge-cond">达成条件：' + esc(def.condition || '') + '</p>' +
      '<div class="modal-actions">' +
        '<button class="btn btn-primary" type="button" data-action="modal-close" data-autofocus>' + icon('check') + '收下勋章</button>' +
      '</div>';
    openModal(html, { type: 'badge', className: 'modal-badge', label: '新勋章解锁：' + def.name });
    playSound('badge');
  }

  function openCardModal(cardId) {
    var card = CARD_BY_ID[cardId];
    if (!card) return;
    var metaParts = [];
    if (card.asOf) metaParts.push('规则截至 ' + card.asOf);
    if (card.source) metaParts.push('来源：' + card.source);
    var html =
      '<button class="modal-close" type="button" data-action="modal-close" aria-label="关闭">' + icon('cross') + '</button>' +
      '<div class="modal-card">' +
        '<div class="card-top">' +
          '<div class="card-icon">' + icon(card.icon || 'info') + '</div>' +
          '<div><div class="eyebrow">知识卡</div><h2>' + esc(card.title) + '</h2></div>' +
        '</div>' +
        '<div class="modal-body">' + esc(card.body) + '</div>' +
        (card.detail ? '<p class="modal-detail">' + esc(card.detail) + '</p>' : '') +
        '<div class="chips mt-8">' + tagList(card.tags) + '</div>' +
        (metaParts.length ? '<p class="modal-meta">' + esc(metaParts.join(' · ')) + '</p>' : '') +
      '</div>' +
      '<div class="modal-actions">' +
        '<button class="btn btn-primary" type="button" data-action="modal-close" data-autofocus>' + icon('check') + '知道了</button>' +
      '</div>';
    openModal(html, { type: 'card', className: 'modal-card-wrap', label: '知识卡：' + card.title });
  }

  function openResetModal() {
    var html =
      '<button class="modal-close" type="button" data-action="modal-close" aria-label="关闭">' + icon('cross') + '</button>' +
      '<div class="eyebrow center">' + icon('alert') + '重置进度</div>' +
      '<h2>确认要重置吗？</h2>' +
      '<p class="lead center-row">这会清除这台设备上的成长值、勋章、知识卡、错题本与闯关进度，且不能恢复。</p>' +
      '<div class="modal-actions">' +
        '<button class="btn btn-ghost" type="button" data-action="modal-close" data-autofocus>先不重置</button>' +
        '<button class="btn btn-danger-soft" type="button" data-action="reset-confirm">' + icon('alert') + '确认重置</button>' +
      '</div>';
    openModal(html, { type: 'reset', label: '确认重置进度' });
  }

  /* ---------------- 路由 ---------------- */

  function parseRoute() {
    var raw = (root.location.hash || '').replace(/^#\/?/, '');
    var parts = raw.split('/').filter(function (s) { return s.length > 0; });
    function seg(i) {
      if (!parts[i]) return '';
      try { return decodeURIComponent(parts[i]); } catch (e) { return parts[i]; }
    }
    if (parts.length === 0) return { name: 'home' };
    switch (seg(0)) {
      case 'home': return { name: 'home' };
      case 'level': return { name: 'level', id: seg(1) };
      case 'complete': return { name: 'complete', id: seg(1) };
      case 'summary': return { name: 'summary', id: seg(1) };
      case 'review': return { name: 'review', id: seg(1) };
      case 'practice': return { name: 'practice', id: seg(1) };
      case 'quiz': return { name: 'quiz', id: seg(1) };
      case 'atlas': return { name: 'atlas' };
      case 'badges': return { name: 'badges' };
      case 'daily': return { name: 'daily' };
      case 'settings': return { name: 'settings' };
      case 'wrongbook': return seg(1) === 'review' ? { name: 'wrongbook-review' } : { name: 'wrongbook' };
      default: return { name: 'not-found' };
    }
  }

  function go(hash) {
    if (root.location.hash === hash) {
      app.session = null;
      app.playOutcome = null;
      app.activeHotspot = null;
      render();
    } else {
      root.location.hash = hash;
    }
  }

  function onHashChange() {
    app.session = null;
    app.playOutcome = null;
    app.activeHotspot = null;
    render();
  }

  function activeNavKey(route) {
    switch (route.name) {
      case 'atlas': return 'atlas';
      case 'wrongbook': case 'wrongbook-review': return 'wrongbook';
      case 'badges': return 'badges';
      case 'daily': return 'daily';
      case 'settings': return 'settings';
      default: return 'home';
    }
  }

  function hydrateChrome() {
    var icons = doc.querySelectorAll('[data-icon]');
    for (var i = 0; i < icons.length; i++) {
      var name = icons[i].getAttribute('data-icon');
      icons[i].innerHTML = icon(name);
    }
    if (soundBtn) {
      var on = app.progress.settings.sound !== false;
      soundBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      soundBtn.setAttribute('aria-label', on ? '关闭音效' : '开启音效');
      var span = soundBtn.querySelector('[data-icon]');
      if (span) {
        span.setAttribute('data-icon', on ? 'soundOn' : 'soundOff');
        span.innerHTML = icon(on ? 'soundOn' : 'soundOff');
      }
    }
    if (app.route) {
      var key = activeNavKey(app.route);
      var links = doc.querySelectorAll('#topnav a[data-route]');
      for (var j = 0; j < links.length; j++) {
        var isActive = links[j].getAttribute('data-route') === key;
        links[j].classList.toggle('active', isActive);
        if (isActive) links[j].setAttribute('aria-current', 'page');
        else links[j].removeAttribute('aria-current');
      }
    }
  }

  function render(opts) {
    opts = opts || {};
    var y = root.pageYOffset || 0;
    app.route = parseRoute();
    appEl.innerHTML = routeView(app.route);
    hydrateChrome();
    if (opts.keepScroll) {
      root.scrollTo(0, y);
    } else {
      root.scrollTo(0, 0);
      if (appEl.focus) {
        try { appEl.focus({ preventScroll: true }); } catch (e) { /* 忽略 */ }
      }
    }
    if (opts.focus) {
      var target = appEl.querySelector(opts.focus);
      if (target && target.focus) {
        try { target.focus({ preventScroll: true }); } catch (e2) { /* 忽略 */ }
        if (opts.keepScroll && target.scrollIntoView) {
          try { target.scrollIntoView({ block: 'nearest' }); } catch (e3) { /* 忽略 */ }
        }
      }
    }
    startStoryAnimation(opts.storyMode || 'auto');
  }

  function routeView(route) {
    switch (route.name) {
      case 'home': return viewHome();
      case 'level': return viewLevel(route.id);
      case 'complete': return viewComplete(route.id);
      case 'summary': return viewSummary(route.id);
      case 'review': return viewReview(route.id);
      case 'practice': return viewPractice(route.id);
      case 'quiz': return viewQuiz(route.id);
      case 'atlas': return viewAtlas();
      case 'wrongbook': return viewWrongbook();
      case 'wrongbook-review': return viewWrongbookReview();
      case 'badges': return viewBadges();
      case 'daily': return viewDaily();
      case 'settings': return viewSettings();
      default: return viewNotFound();
    }
  }

  /* ---------------- 首页 ---------------- */

  function viewHome() {
    var p = app.progress;
    var n = now();
    var xpInfo = Engine.getXpInfo(p);
    var levels = sortedLevels();
    var firstOpen = firstIncompleteLevel();
    var unlockAll = !!(p.settings && p.settings.unlockAll === true);
    var knowledgeCount = 0;
    for (var k in p.knowledge) if (Object.prototype.hasOwnProperty.call(p.knowledge, k) && CARD_BY_ID[k]) knowledgeCount += 1;
    var earnedCount = BadgesCore.earnedCount(p);
    var dueCount = Engine.getDueCount(p, n);
    var theater = Engine.getTodayTheater(p, THEATERS, n);
    var dailyDone = !!p.daily.doneToday;

    var xpPct = 100;
    var rankLine = '已达到最高等级，继续保持自己的判断和纪律。';
    if (xpInfo.nextRank) {
      var span = xpInfo.nextRank.minXp - xpInfo.rank.minXp;
      var earned = xpInfo.xp - xpInfo.rank.minXp;
      xpPct = span > 0 ? Math.max(0, Math.min(100, Math.round((earned / span) * 100))) : 100;
      rankLine = '距离「' + xpInfo.nextRank.name + '」还差 ' + xpInfo.toNext + ' 成长值（' + xpInfo.nextRank.minXp + '）';
    }

    var cta;
    if (firstOpen) {
      cta = '<a class="btn btn-primary btn-lg" href="#/level/' + esc(firstOpen.id) + '">' +
        icon('play') + (isLevelStarted(firstOpen.id) ? '继续闯关' : '开始闯关') + ' · ' + esc(firstOpen.shortTitle) + '</a>';
    } else {
      var lastLevel = levels[levels.length - 1];
      cta = '<a class="btn btn-primary btn-lg" href="#/summary/' + esc(lastLevel.id) + '">' + icon('book') + '去总结幕</a>';
    }

    var hero =
      '<section class="hero">' +
        '<div class="hero-copy">' +
          '<div class="eyebrow">' + icon('sprout') + '金融小白的第一堂股市课</div>' +
          '<h1>跟着小周，用 <em>1 万元</em> 闯一遍股市新手村</h1>' +
      '<p class="lead">一个写给金融小白的闯关小游戏：在故事里做决定，在错误里长记性，顺手收集知识卡和勋章。主线六关与终局《时间机器》已全部开放，全部在浏览器本地运行。</p>' +
          '<div class="hero-actions">' + cta +
            '<a class="btn btn-ghost btn-lg" href="#/badges">' + icon('trophy') + '勋章墙</a>' +
            '<a class="btn btn-ghost btn-lg" href="#/atlas">' + icon('book') + '知识图鉴</a>' +
          '</div>' +
        '</div>' +
        '<div class="hero-art">' + Ill.scene('home') + '</div>' +
      '</section>';

    var stats =
      '<div class="stat-row">' +
        '<div class="stat"><div class="stat-num">' + xpInfo.xp + '</div><div class="stat-label">' + icon('star') + '成长值 · ' + esc(xpInfo.rank.name) + '</div></div>' +
        '<div class="stat"><div class="stat-num">' + (p.streak.current || 0) + ' 天</div><div class="stat-label">' + icon('flame') + '连续学习 · 最佳 ' + (p.streak.best || 0) + ' 天</div></div>' +
        '<div class="stat"><div class="stat-num">' + earnedCount + ' / ' + BADGES.length + '</div><div class="stat-label">' + icon('trophy') + '已获得勋章</div></div>' +
        '<div class="stat"><div class="stat-num">' + dueCount + ' 道</div><div class="stat-label">' + icon('book') + '今天到期的错题</div></div>' +
      '</div>';

    var rankbar =
      '<div class="rankbar">' +
        '<div class="rankbar-head">' +
          '<div><span class="rankbar-name">' + esc(xpInfo.rank.name) + '</span> <span class="small muted">' + esc(xpInfo.rank.blurb || '') + '</span></div>' +
          '<span class="patch-note">' + icon('calendar') + '补签卡 ' + (p.streak.patchCards || 0) + ' / ' + (Streak ? Streak.MAX_PATCH_CARDS : 2) + '</span>' +
        '</div>' +
        '<div class="progress"><span style="width:' + xpPct + '%"></span></div>' +
        '<p class="small muted mt-8">' + esc(rankLine) + ' · 当前成长值 ' + xpInfo.xp + '</p>' +
      '</div>';

    var daily;
    if (theater) {
      daily =
        '<section class="daily-banner">' +
          '<div>' +
            '<div class="eyebrow">' + icon('theater') + '今日小剧场' + (dailyDone ? ' · 已完成' : '') + '</div>' +
            '<h3>' + esc(theater.title) + '</h3>' +
            '<p>' + (dailyDone ? '今天的 3 分钟小故事已经看完啦，明天会有新的一则。' : '每天 3 分钟，看一个小故事，选一个回答：答完 +' + (theater.xp || 0) + ' 成长值，并点亮一张知识卡。') + '</p>' +
          '</div>' +
          '<a class="btn ' + (dailyDone ? 'btn-gold' : 'btn-primary') + '" href="#/daily">' +
            icon(dailyDone ? 'check' : 'play') + (dailyDone ? '回顾今日小剧场' : '去看小剧场') +
          '</a>' +
        '</section>';
    } else {
      daily = '';
    }

    var quick =
      '<div class="quick-grid mt-16">' +
        '<a class="quick-card" href="#/atlas"><span class="card-icon">' + icon('book') + '</span><span><strong>知识图鉴</strong><span>已点亮 ' + knowledgeCount + ' / ' + CARDS.length + ' 张</span></span></a>' +
        '<a class="quick-card" href="#/wrongbook"><span class="card-icon">' + icon('repair') + '</span><span><strong>错题本</strong><span>' + (dueCount > 0 ? dueCount + ' 道今天到期' : '暂无到期错题') + '</span></span></a>' +
        '<a class="quick-card" href="#/badges"><span class="card-icon">' + icon('trophy') + '</span><span><strong>勋章墙</strong><span>已获得 ' + earnedCount + ' / ' + BADGES.length + ' 枚</span></span></a>' +
        '<a class="quick-card" href="#/settings"><span class="card-icon">' + icon('calendar') + '</span><span><strong>设置与说明</strong><span>音效、存档与规则说明</span></span></a>' +
      '</div>';

    var levelCards = '';
    for (var i = 0; i < levels.length; i++) {
      var level = levels[i];
      var completed = isLevelCompleted(level.id);
      var current = !completed && (level === firstOpen || unlockAll);
      var locked = !completed && !current;
      var cls = completed ? 'completed' : (current ? 'current' : 'locked');
      var badge = BADGE_BY_ID[level.badgeId];
      var opt = level.optional || {};
      var st = p.story[level.id] || {};

      var foot;
      if (completed) {
        foot = '<span class="pill green">' + icon('check') + '已完成</span>' +
          '<a class="btn btn-soft btn-sm" href="#/summary/' + esc(level.id) + '">' + icon('book') + '总结幕</a>';
      } else if (current) {
        foot = '<span class="pill brand">' + (st.started ? '进行中' : '可开始') + '</span>' +
          '<span class="level-progress-text">已完成 ' + (st.sceneIndex || 0) + ' / ' + level.scenes.length + ' 幕</span>' +
          '<a class="btn btn-primary" href="#/level/' + esc(level.id) + '">' + icon('play') + (st.started ? '继续闯关' : '开始闯关') + '</a>';
      } else {
        foot = '<span class="pill">' + icon('lock') + '未解锁</span>' +
          '<button class="btn btn-ghost btn-sm" type="button" disabled>' + icon('lock') + '先完成上一关</button>';
      }

      levelCards +=
        '<div class="level-card ' + cls + '">' +
          '<div class="level-num">' + esc(level.shortTitle) + '</div>' +
          '<div>' +
            '<h3 class="level-title">' + esc(level.title) + '</h3>' +
            '<p class="level-sub">' + esc(level.subtitle) + '</p>' +
            '<p class="level-goal">' + icon('star') + '<span>' + esc(level.goal) + '</span></p>' +
            '<div class="level-meta">' +
              '<span class="tag">' + (level.knowledgeCardIds || []).length + ' 张知识卡</span>' +
              '<span class="tag">' + (opt.practiceQuestionIds || []).length + ' 道练习</span>' +
              '<span class="tag">' + (opt.quizQuestionIds || []).length + ' 道测试</span>' +
              '<span class="tag">+' + (level.completeXp || 0) + ' 成长值</span>' +
              (badge ? '<span class="tag">勋章 · ' + esc(badge.name) + '</span>' : '') +
            '</div>' +
          '</div>' +
          '<div class="level-foot">' + foot + '</div>' +
        '</div>';
    }

    var future = FUTURE.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var futureItems = '';
    for (var f = 0; f < future.length; f++) {
      futureItems +=
        '<div class="future-item">' + icon('lock') +
          '<div><strong>' + esc(future[f].shortTitle + ' · ' + future[f].title) + '</strong>' +
          '<span>' + esc(future[f].hook) + '</span></div>' +
        '</div>';
    }
    var branches = '';
    for (var b = 0; b < BRANCHES.length; b++) {
      branches += '<span class="pill">' + icon('lock') + esc(BRANCHES[b].title) + '</span>';
    }

    return '<div class="page">' +
      hero + stats + rankbar + daily + quick +
      '<section class="section">' +
        '<div class="section-head"><h2 class="section-title">主线关卡</h2>' +
          '<span class="small muted">主线六关 + 终局《时间机器》已全部开放 · 支线筹备中</span></div>' +
        '<div class="level-list">' + levelCards + '</div>' +
      '</section>' +
      (future.length ? '<section class="section">' +
        '<div class="section-head"><h2 class="section-title">后面的故事（筹备中）</h2></div>' +
        '<div class="future-list">' + futureItems + '</div>' +
      '</section>' : '') +
      '<section class="section">' +
        '<div class="section-head"><h2 class="section-title">后续支线（筹备中）</h2></div>' +
        '<div class="branch-row">' + branches + '</div>' +
      '</section>' +
    '</div>';
  }

  /* ---------------- 关卡游玩 ---------------- */

  function viewLevel(levelId) {
    var level = LEVEL_BY_ID[levelId];
    if (!level) return viewNotFound();
    if (!levelUnlocked(level)) return viewLockedLevel(level);
    if (app.playOutcome && app.playOutcome.levelId === level.id) return viewPlayOutcome(level);
    if (isLevelCompleted(level.id)) return '<div class="play">' + completeBody(level) + '</div>';

    var st = app.progress.story[level.id];
    if (!st || !st.started) {
      Engine.startLevel(app.progress, level.id);
      save();
    }
    var scene = Engine.currentScene(app.progress, level);
    if (!scene) return '<div class="play">' + completeBody(level) + '</div>';
    var stNow = app.progress.story[level.id];
    return renderSceneView(level, scene, stNow);
  }

  function viewLockedLevel(level) {
    var list = sortedLevels();
    var prev = null;
    for (var i = 0; i < list.length; i++) {
      if (list[i].order < level.order) prev = list[i];
    }
    return '<div class="play">' +
      pageHead(icon('lock') + '主线关卡', esc(level.shortTitle + ' · ' + level.title), '故事线是按顺序展开的；先走完上一关，这一关才会解锁。') +
      emptyState('lock', prev ? '先完成《' + prev.title + '》' : '这一关还没解锁',
        '主线六关与终局《时间机器》均已开放；支线故事正在筹备中。',
        (prev ? '<a class="btn btn-primary" href="#/level/' + esc(prev.id) + '">' + icon('play') + '去' + esc(prev.shortTitle) + '</a>' : '') +
        '<a class="btn btn-ghost" href="#/">' + icon('home') + '回首页</a>') +
      '</div>';
  }

  function nextSceneIsLast(level, st) {
    return (st.sceneIndex || 0) >= level.scenes.length - 1;
  }

  function renderSceneView(level, scene, st) {
    var total = level.scenes.length;
    var done = st.sceneIndex || 0;
    var pct = total > 0 ? Math.max(0, Math.min(100, Math.round((done / total) * 100))) : 0;
    var artName = scene.art || level.art || 'home';
    var artBlock = scene.type === 'story'
      ? storyStageHtml(artName, scene.lines || [], { setting: scene.setting || '剧情' })
      : '<div class="scene-art">' + Ill.scene(artName) + '</div>';

    return '<div class="play">' +
      playHead(level, '#/', '首页', '<a class="btn btn-ghost btn-sm" href="#/summary/' + esc(level.id) + '">' + icon('book') + '总结幕</a>') +
      '<div class="play-progress">' +
        '<span class="pct">已完成 ' + done + ' / ' + total + ' 幕</span>' +
        '<div class="progress"><span style="width:' + pct + '%"></span></div>' +
        '<span class="pct">' + pct + '%</span>' +
      '</div>' +
      '<div class="scene-panel">' +
        artBlock +
        '<div class="scene-body">' + renderSceneBody(level, scene, st) + '</div>' +
      '</div>' +
    '</div>';
  }

  function renderSceneBody(level, scene, st) {
    if (scene.type === 'story') {
      var transcript = '';
      var src = scene.lines || [];
      for (var i = 0; i < src.length; i++) {
        var sp = src[i].speaker || '旁白';
        var spCls = speakerClass(sp);
        transcript += '<p class="transcript-line">' +
          '<span class="speaker ' + spCls + '">' + esc(sp) + '</span>' +
          '<span class="transcript-text">' + esc(src[i].text) + '</span>' +
          '</p>';
      }
      var last = nextSceneIsLast(level, st);
      return storyPlayerHtml('scene:' + level.id + ':' + scene.id) +
        (transcript
          ? '<details class="story-transcript"><summary>' + icon('book') + '查看本幕台词</summary>' +
              '<div class="transcript-body">' + transcript + '</div></details>'
          : '') +
        '<div class="continue-row">' +
          '<button class="btn btn-primary btn-lg" type="button" data-action="advance-story" data-scene="' + esc(scene.id) + '" data-autofocus>' +
            (last ? '完成本关' : '继续') + icon('forward') +
          '</button>' +
        '</div>';
    }

    if (scene.type === 'choice') {
      var opts = '';
      var list = scene.options || [];
      for (var j = 0; j < list.length; j++) {
        opts += '<button class="option-btn" type="button" data-action="play-option" data-scene="' + esc(scene.id) + '" data-option="' + esc(list[j].id) + '"' +
          (j === 0 ? ' data-autofocus' : '') + '>' +
          '<span class="opt-key">' + String.fromCharCode(65 + j) + '</span>' +
          '<span>' + esc(list[j].text) + '</span>' +
          '</button>';
      }
      return '<div class="scene-setting">' + icon('theater') + esc(scene.setting || '做个决定') + '</div>' +
        '<h2 class="scene-prompt">' + esc(scene.prompt) + '</h2>' +
        '<p class="question-hint">选一个最接近你想法的回答，看看会发生什么。</p>' +
        '<div class="choice-list">' + opts + '</div>';
    }

    if (scene.type === 'explore') {
      var visited = st.visitedHotspots || {};
      var hotspots = scene.hotspots || [];
      var visitedCount = 0;
      for (var m = 0; m < hotspots.length; m++) if (visited[hotspots[m].id]) visitedCount += 1;
      var allVisited = hotspots.length > 0 && visitedCount === hotspots.length;

      var pins = '';
      for (var h = 0; h < hotspots.length; h++) {
        var hs = hotspots[h];
        var isVisited = !!visited[hs.id];
        var isActive = app.activeHotspot === hs.id;
        var x = Number(hs.x);
        var y = Number(hs.y);
        if (!isFinite(x)) x = 50;
        if (!isFinite(y)) y = 50;
        pins += '<button class="hotspot' + (isVisited ? ' visited' : '') + (isActive ? ' active' : '') + '" type="button" ' +
          'style="left:' + x + '%;top:' + y + '%" ' +
          'data-action="visit-hotspot" data-scene="' + esc(scene.id) + '" data-hotspot="' + esc(hs.id) + '" ' +
          'aria-label="' + esc(hs.label + (isVisited ? '，已点亮' : '，未点亮')) + '">' +
          '<span class="hotspot-pin">' + icon(hs.icon || 'info') + '</span>' +
          '<span class="hotspot-label">' + esc(hs.label) + '</span>' +
          '</button>';
      }

      var panel = '';
      if (app.activeHotspot) {
        var activeHs = null;
        for (var a = 0; a < hotspots.length; a++) {
          if (hotspots[a].id === app.activeHotspot) { activeHs = hotspots[a]; break; }
        }
        var card = activeHs ? CARD_BY_ID[activeHs.cardId] : null;
        if (activeHs && card) {
          panel = '<div class="hotspot-panel"><div class="card">' +
            '<div class="card-top">' +
              '<div class="card-icon">' + icon(card.icon || 'info') + '</div>' +
              '<div><div class="card-title">' + esc(card.title) + '</div><div class="small muted">' + esc(activeHs.hint || '') + '</div></div>' +
            '</div>' +
            '<div class="card-body">' + esc(card.body) + '</div>' +
            (card.detail ? '<p class="small muted mt-8">' + esc(card.detail) + '</p>' : '') +
            '<div class="card-tags">' + tagList(card.tags) + '</div>' +
            '<div class="continue-row"><button class="btn btn-gold btn-sm" type="button" data-action="open-card" data-card="' + esc(card.id) + '">' +
              icon('book') + '在知识卡里查看' +
            '</button></div>' +
          '</div></div>';
        }
      }

      var remain = hotspots.length - visitedCount;
      return '<div class="scene-setting blue">' + icon('map') + '探索地图</div>' +
        '<h2 class="scene-prompt">' + esc(scene.title || '探索地图') + '</h2>' +
        '<p class="explore-intro">' + esc(scene.intro || '') + '</p>' +
        '<div class="map-stage">' +
          '<div class="map-bg">' + Ill.scene(scene.mapArt || 'mapBg') + '</div>' +
          pins +
        '</div>' +
        '<div class="map-progress">' +
          '<span>已点亮 <strong>' + visitedCount + '</strong> / ' + hotspots.length + ' 处</span>' +
          (allVisited ? '<span class="pill green">' + icon('check') + '全部点亮</span>' : '<span class="small muted">还有 ' + remain + ' 处没点亮，点一点地图上的图标</span>') +
        '</div>' +
        panel +
        '<div class="explore-actions continue-row">' +
          '<button class="btn btn-primary btn-lg" type="button" data-action="finish-explore" data-scene="' + esc(scene.id) + '"' +
            (allVisited ? ' data-autofocus' : ' disabled') + '>' +
            icon('forward') + (allVisited ? '继续冒险' : '点亮全部热点后继续') +
          '</button>' +
        '</div>';
    }

    if (scene.type === 'order') {
      return orderSceneHtml(level, scene, st);
    }

    return '<p class="muted">这一场景暂时无法显示。</p>';
  }

  function qualityTag(quality) {
    var label = quality === 'best' ? '判断到位' : (quality === 'risky' ? '留意误区' : '再想一步');
    var cls = quality === 'best' ? 'best' : (quality === 'risky' ? 'risky' : 'ok');
    return '<span class="quality-tag ' + cls + '">' + label + '</span>';
  }

  function xpNote(xp, plainText) {
    if (xp > 0) return '<span class="xp-note">' + icon('spark') + '+' + xp + ' 成长值</span>';
    if (plainText) return '<span class="xp-note plain">' + esc(plainText) + '</span>';
    return '';
  }

  var BOARD_LABELS = { main: '沪深主板', gem: '创业板', star: '科创板', bse: '北交所' };

  function fmtPrice(v) {
    var n = Number(v);
    return v !== '' && v !== null && isFinite(n) ? n.toFixed(2) : '—';
  }

  function orderEstimateText() {
    var f = app.orderForm;
    if (!f) return '';
    if (f.type !== 'limit') return '市价委托不填价格，按市场可成交价格成交（可能有滑点）。';
    var p = Number(f.price);
    var q = Number(f.quantity);
    if (!isFinite(p) || !isFinite(q) || p <= 0 || q <= 0) return '填好价格和数量后，这里会算出预估金额。';
    return '预估金额 ' + (p * q).toFixed(2) + ' 元（粗算，未含交易费用）。';
  }

  function orderFeesNote(scene) {
    var f = (scene && scene.fees) || null;
    if (!f) return '';
    var pct = function (v) { return (v * 100).toFixed(3).replace(/\.?0+$/, '') + '%'; };
    var parts = [];
    if (typeof f.commissionRate === 'number') {
      parts.push('佣金 ' + pct(f.commissionRate) + (f.commissionMin != null ? '（最低 ' + f.commissionMin + ' 元）' : '') + '，买卖双向');
    }
    if (typeof f.transferRate === 'number') parts.push('过户费 ' + pct(f.transferRate) + '，买卖双向');
    if (typeof f.stampRate === 'number') parts.push('印花税 ' + pct(f.stampRate) + '，仅卖出');
    if (!parts.length) return '';
    return '示例费用：' + parts.join('；') + '（四舍五入到分，实际以券商为准）。';
  }

  function orderSceneHtml(level, scene, st) {
    if (!app.orderForm || app.orderForm.sceneId !== scene.id) {
      var od = scene.order || {};
      app.orderForm = {
        sceneId: scene.id,
        type: od.defaultType === 'market' ? 'market' : 'limit',
        price: od.defaultPrice != null ? String(od.defaultPrice) : '',
        quantity: od.defaultQuantity != null ? String(od.defaultQuantity) : '',
        error: null
      };
    }
    var f = app.orderForm;
    var acct = scene.account || {};
    var stock = scene.stock || {};
    var q = scene.quote || {};
    var isLimit = f.type === 'limit';
    var board = BOARD_LABELS[stock.board] || 'A 股';
    return '<div class="scene-setting blue">' + icon('receipt') + '模拟下单</div>' +
      '<h2 class="scene-prompt">' + esc(scene.title || '模拟下单') + '</h2>' +
      (scene.setting ? '<p class="question-hint">' + esc(scene.setting) + '</p>' : '') +
      (scene.prompt ? '<p class="order-prompt">' + esc(scene.prompt) + '</p>' : '') +
      '<div class="order-quote">' +
        '<div class="order-quote-top">' +
          '<span class="order-stock">' + esc(stock.name || '示例股票') + '<span class="pill">' + esc(board) + '</span></span>' +
          '<span class="order-cash">可用资金 <strong>' + fmtPrice(acct.cash) + '</strong> 元' +
            (scene.budget != null ? ' · 本单预算 <strong>' + fmtPrice(scene.budget) + '</strong> 元' : '') + '</span>' +
        '</div>' +
        '<div class="order-quote-grid">' +
          '<span>现价 <strong>' + fmtPrice(q.last) + '</strong></span>' +
          '<span>卖一 <strong>' + fmtPrice(q.ask1) + '</strong></span>' +
          '<span>涨停 <strong>' + fmtPrice(q.limitUp) + '</strong></span>' +
          '<span>跌停 <strong>' + fmtPrice(q.limitDown) + '</strong></span>' +
        '</div>' +
      '</div>' +
      '<div class="order-form">' +
        '<div class="order-field">' +
          '<span class="order-label" id="order-type-label">委托类型</span>' +
          '<div class="order-types" role="group" aria-labelledby="order-type-label">' +
            '<button class="option-btn order-type' + (isLimit ? ' selected' : '') + '" type="button" data-action="order-type" data-value="limit" aria-pressed="' + (isLimit ? 'true' : 'false') + '">' +
              '<span class="opt-key">限</span>' +
              '<span class="order-type-text">限价委托<small>指定价格或更优才成交</small></span>' +
            '</button>' +
            '<button class="option-btn order-type' + (!isLimit ? ' selected' : '') + '" type="button" data-action="order-type" data-value="market" aria-pressed="' + (!isLimit ? 'true' : 'false') + '">' +
              '<span class="opt-key">市</span>' +
              '<span class="order-type-text">市价委托<small>不指定价格，按市场价成交</small></span>' +
            '</button>' +
          '</div>' +
        '</div>' +
        '<div class="order-row">' +
          '<label class="order-field"><span class="order-label">委托价格（元）</span>' +
            '<input class="order-input" id="order-price" data-order-field="price" type="number" inputmode="decimal" min="0.01" step="0.01" value="' + esc(f.price) + '"' + (isLimit ? '' : ' disabled') + '>' +
          '</label>' +
          '<label class="order-field"><span class="order-label">委托数量（股）</span>' +
            '<input class="order-input" id="order-quantity" data-order-field="quantity" type="number" inputmode="numeric" min="1" step="1" value="' + esc(f.quantity) + '">' +
          '</label>' +
        '</div>' +
        '<div class="order-estimate" id="order-estimate" aria-live="polite">' + esc(orderEstimateText()) + '</div>' +
        (orderFeesNote(scene) ? '<div class="order-fees">' + icon('info') + '<span>' + esc(orderFeesNote(scene)) + '</span></div>' : '') +
      '</div>' +
      (f.error
        ? '<div class="feedback wrong order-error" id="order-error" role="alert"><div class="feedback-title">' + icon('alert') + '这一单还不能提交</div><p class="explain">' + esc(f.error) + '</p></div>'
        : '<div class="feedback wrong order-error" id="order-error" role="alert" hidden></div>') +
      (scene.hint ? '<p class="small muted mt-8 order-hint">' + icon('info') + ' ' + esc(scene.hint) + '</p>' : '') +
      '<div class="continue-row">' +
        '<button class="btn btn-primary btn-lg" type="button" data-action="submit-order" data-scene="' + esc(scene.id) + '" data-autofocus>' + icon('check') + '提交模拟下单</button>' +
      '</div>';
  }

  function viewPlayOutcome(level) {
    var o = app.playOutcome;
    var option = o.option || {};
    var quality = option.quality || 'ok';
    var continueLabel = o.levelCompleted ? '查看通关页' : '继续剧情';
    return '<div class="play">' +
      '<div class="play-head">' +
        '<a class="btn btn-ghost btn-sm" href="#/">' + icon('back') + '首页</a>' +
        '<h1 class="play-title">' + esc(level.shortTitle + ' · ' + level.title) + '</h1>' +
      '</div>' +
      '<div class="scene-panel"><div class="scene-body">' +
        '<div class="eyebrow">' + icon(o.kind === 'order' ? 'receipt' : 'theater') + esc(o.eyebrow || '结果揭晓') + '</div>' +
        '<div class="outcome quality-' + esc(quality) + '">' +
          '<div class="outcome-head">' + qualityTag(quality) + (o.optionText ? '<span class="small muted">你选了：' + esc(o.optionText) + '</span>' : '') + '</div>' +
          '<p class="outcome-text">' + esc(option.outcome || '') + '</p>' +
          '<div class="continue-row">' +
            xpNote(o.xpGained || 0) +
            (o.cardId ? '<button class="btn btn-gold btn-sm" type="button" data-action="open-card" data-card="' + esc(o.cardId) + '">' + icon('book') + (o.cardUnlocked ? '解锁了知识卡 · 查看' : '回顾知识卡') + '</button>' : '') +
          '</div>' +
        '</div>' +
        (o.levelCompleted ? '<p class="small muted mt-16">这一关的故事已经走完了，去看看你的通关奖励吧。</p>' : '') +
        '<div class="continue-row">' +
          '<button class="btn btn-primary btn-lg" type="button" data-action="play-continue" data-autofocus>' + esc(continueLabel) + icon('forward') + '</button>' +
        '</div>' +
      '</div></div>' +
    '</div>';
  }

  /* ---------------- 通关页 ---------------- */

  function completeBody(level) {
    var badge = BADGE_BY_ID[level.badgeId];
    var earned = badge && BadgesCore.isEarned(app.progress, badge.id);
    var cards = level.knowledgeCardIds || [];
    var unlocked = [];
    for (var i = 0; i < cards.length; i++) {
      if (app.progress.knowledge[cards[i]] && CARD_BY_ID[cards[i]]) unlocked.push(CARD_BY_ID[cards[i]]);
    }
    var next = nextMainLevel(level);
    var nextFuture = FUTURE.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); })[0];

    var cardChips = '';
    for (var j = 0; j < unlocked.length; j++) {
      cardChips += '<button class="chip" type="button" data-action="open-card" data-card="' + esc(unlocked[j].id) + '">' + esc(unlocked[j].title) + '</button>';
    }

    var disciplineBlock = '';
    if (level.id === 'finale') {
      var ds = Engine.disciplineScore(app.progress, level);
      disciplineBlock =
        '<div class="discipline-card">' +
          '<div class="eyebrow">' + icon('shield') + '纪律分结算</div>' +
          '<div class="discipline-score"><strong>' + ds.score + '</strong><span> / ' + ds.max + '</span></div>' +
          '<p class="small muted">每次抉择按纪律给分：稳健 +2、尚可 +1、冒险 +0。它只记录你守住计划的次数，不是收益预测。</p>' +
          '<div class="result-stats">' +
            '<span class="pill blue">稳健 ' + ds.best + '</span>' +
            '<span class="pill gold">尚可 ' + ds.ok + '</span>' +
            '<span class="pill">冒险 ' + ds.risky + '</span>' +
          '</div>' +
        '</div>';
    }

    var actions =
      '<a class="btn btn-primary btn-lg" href="#/summary/' + esc(level.id) + '">' + icon('book') + '去总结幕</a>' +
      (next
        ? '<a class="btn btn-ghost btn-lg" href="#/level/' + esc(next.id) + '">' + icon('forward') + '继续下一关 · ' + esc(next.shortTitle) + '</a>'
        : '<span class="pill">' + icon('lock') + esc(nextFuture ? nextFuture.shortTitle + ' 正在筹备中' : '当前主线已通关') + '</span>') +
      '<a class="btn btn-ghost btn-lg" href="#/">' + icon('home') + '回首页</a>';

    var badgeBlock = '';
    if (badge) {
      badgeBlock =
        '<div class="badge-big' + (badgeTone(badge.id) ? ' ' + badgeTone(badge.id) : '') + '">' + icon(badge.icon) + '</div>' +
        '<div class="eyebrow center">' + icon('trophy') + (earned ? '获得勋章' : '勋章即将解锁') + '</div>' +
        '<h2>' + esc(badge.name) + '</h2>' +
        '<p class="badge-desc">' + esc(badge.desc || '') + '</p>';
    }

    return '<div class="complete-hero">' +
      '<div class="eyebrow center">' + icon('spark') + '关卡通关</div>' +
      '<h1>' + esc(level.shortTitle + ' · ' + level.title) + '</h1>' +
      '<p class="lead">' + esc(level.subtitle || '') + '</p>' +
      badgeBlock +
      '<div class="result-stats">' +
        '<span class="pill gold">' + icon('spark') + '+' + (level.completeXp || 0) + ' 成长值</span>' +
        '<span class="pill blue">' + icon('book') + '知识卡 ' + unlocked.length + ' / ' + cards.length + ' 已点亮</span>' +
        (badge ? '<span class="pill green">' + icon('trophy') + '勋章 · ' + esc(badge.name) + '</span>' : '') +
      '</div>' +
      (unlocked.length ? '<div class="chips center mt-8">' + cardChips + '</div>' : '') +
      (level.teaser ? '<div class="teaser">' + icon('forward') + ' ' + esc(level.teaser) + '</div>' : '') +
      disciplineBlock +
      '<div class="complete-actions">' + actions + '</div>' +
      '<p class="small muted mt-16">总结幕里的复盘、练习和测试都是可选的：不做也能继续下一关；做了，知识会更牢。</p>' +
    '</div>';
  }

  function viewComplete(levelId) {
    var level = LEVEL_BY_ID[levelId];
    if (!level) return viewNotFound();
    if (!isLevelCompleted(level.id)) return viewLevel(levelId);
    return '<div class="play">' + completeBody(level) + '</div>';
  }

  /* ---------------- 总结幕 ---------------- */

  function notYetView(level, what) {
    return '<div class="play">' +
      pageHead('总结幕', '先完成' + esc(level.shortTitle) + '，再来' + esc(what), '复盘、练习和测试都在通关后开放。') +
      '<div class="empty">' + icon('lock') +
        '<h3>这一关还没通关</h3>' +
        '<p>先把《' + esc(level.title) + '》的故事走完，总结幕就会亮起来。</p>' +
        '<div class="row center-row">' +
          '<a class="btn btn-primary" href="#/level/' + esc(level.id) + '">' + icon('play') + '去闯关</a>' +
          '<a class="btn btn-ghost" href="#/">' + icon('home') + '回首页</a>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function viewSummary(levelId) {
    var level = LEVEL_BY_ID[levelId];
    if (!level) return viewNotFound();
    if (!isLevelCompleted(level.id)) return notYetView(level, '看总结幕');

    var o = Engine.ensureOptionalState(app.progress, level.id);
    var opt = level.optional || {};
    var practiceIds = opt.practiceQuestionIds || [];
    var quizIds = opt.quizQuestionIds || [];
    var reviewCount = (opt.reviewCardIds || []).length;
    var practiceAnswered = 0;
    for (var i = 0; i < practiceIds.length; i++) {
      if (o.practiceAnswered[practiceIds[i]]) practiceAnswered += 1;
    }
    var dueCount = Engine.getDueCount(app.progress, now());
    var next = nextMainLevel(level);
    var nextFuture = FUTURE.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); })[0];

    var reviewCard =
      '<div class="card summary-card">' +
        '<div class="card-top"><div class="card-icon">' + icon('book') + '</div>' +
          '<div><h3>复盘学习</h3><span class="small muted">' + reviewCount + ' 张知识卡</span></div></div>' +
        '<div class="card-body">把这一关用到的概念再顺一遍：温故，才能在下一次判断时想得起来。</div>' +
        '<div class="chips">' +
          '<span class="pill ' + (o.reviewDone ? 'green' : '') + '">' + (o.reviewDone ? icon('check') + '已完成' : '还没看') + '</span>' +
          '<span class="pill gold">首次 +5 成长值</span>' +
        '</div>' +
        '<a class="btn btn-primary" href="#/review/' + esc(level.id) + '">' + icon('book') + (o.reviewDone ? '再看一遍' : '去复盘') + '</a>' +
      '</div>';

    var practiceCard =
      '<div class="card summary-card">' +
        '<div class="card-top"><div class="card-icon">' + icon('repair') + '</div>' +
          '<div><h3>练习</h3><span class="small muted">' + practiceIds.length + ' 道题</span></div></div>' +
        '<div class="card-body">用几道题把知识过一遍手。答错自动进错题本；首次完成整组练习 +15 成长值，重做不重复给分。</div>' +
        '<div class="chips">' +
          '<span class="pill ' + (o.practiceDone ? 'green' : '') + '">' + (practiceIds.length ? '已答 ' + practiceAnswered + ' / ' + practiceIds.length : '暂无题目') + '</span>' +
          (o.practiceDone ? '<span class="pill green">' + icon('check') + '已结算</span>' : '<span class="pill gold">首次整组 +15 成长值</span>') +
        '</div>' +
        (practiceIds.length
          ? '<a class="btn btn-primary" href="#/practice/' + esc(level.id) + '">' + icon('play') + (o.practiceDone ? '再做一次' : (practiceAnswered > 0 ? '继续练习' : '开始练习')) + '</a>'
          : '<span class="pill">这一关暂时没有练习</span>') +
      '</div>';

    var quizCard =
      '<div class="card summary-card">' +
        '<div class="card-top"><div class="card-icon">' + icon('trophy') + '</div>' +
          '<div><h3>单元测试</h3><span class="small muted">' + quizIds.length + ' 道题</span></div></div>' +
        '<div class="card-body">一次小测，看看这一关记住了多少。成绩取最高分，每提高 10% 奖励 10 成长值；答错同样进错题本。</div>' +
        '<div class="chips">' +
          (o.quizDone
            ? '<span class="pill green">' + icon('check') + '最高分 ' + o.quizBest + ' 分 · 已测 ' + o.quizAttempts + ' 次</span>'
            : '<span class="pill">还没测</span>') +
          '<span class="pill gold">每提高 10% +10 成长值</span>' +
        '</div>' +
        (quizIds.length
          ? '<a class="btn btn-primary" href="#/quiz/' + esc(level.id) + '">' + icon('play') + (o.quizDone ? '再测一次' : '开始测试') + '</a>'
          : '<span class="pill">这一关暂时没有测试</span>') +
      '</div>';

    var continueCard;
    if (next) {
      continueCard =
        '<div class="card summary-card">' +
          '<div class="card-top"><div class="card-icon">' + icon('forward') + '</div>' +
            '<div><h3>继续故事</h3><span class="small muted">' + esc(next.shortTitle) + '</span></div></div>' +
          '<div class="card-body">' + esc(next.title) + '——' + esc(next.subtitle || '') + '</div>' +
          '<div class="chips"><span class="pill brand">' + icon('play') + '下一关已解锁</span></div>' +
          '<a class="btn btn-primary" href="#/level/' + esc(next.id) + '">' + icon('forward') + '去' + esc(next.shortTitle) + '</a>' +
        '</div>';
    } else {
      var finaleDone = !nextFuture;
      continueCard =
        '<div class="card summary-card">' +
          '<div class="card-top"><div class="card-icon">' + icon(finaleDone ? 'trophy' : 'lock') + '</div>' +
            '<div><h3>继续故事</h3><span class="small muted">' + (finaleDone ? '主线完结' : '筹备中') + '</span></div></div>' +
          '<div class="card-body">' + (nextFuture ? esc(nextFuture.shortTitle + ' · ' + nextFuture.title) + '——' + esc(nextFuture.hook) : '主线六关与终局《时间机器》已全部走完。支线故事还在筹备中。') + '</div>' +
          '<div class="chips"><span class="pill">' + icon(finaleDone ? 'trophy' : 'lock') + (finaleDone ? '主线已通关' : '后面的故事正在筹备') + '</span></div>' +
          '<div class="row"><a class="btn btn-ghost" href="#/">' + icon('home') + '回首页</a><a class="btn btn-soft" href="#/badges">' + icon('trophy') + '看勋章墙</a></div>' +
        '</div>';
    }

    return '<div class="play">' +
      '<div class="play-head">' +
        '<a class="btn btn-ghost btn-sm" href="#/">' + icon('back') + '首页</a>' +
        '<h1 class="play-title">总结幕 · ' + esc(level.shortTitle) + '</h1>' +
        '<a class="btn btn-ghost btn-sm" href="#/complete/' + esc(level.id) + '">' + icon('trophy') + '通关页</a>' +
      '</div>' +
      pageHead('总结幕', '这一关，你走完了', '想再学一遍、练一练，还是直接进入下一关？都可以。可选内容不做也能继续故事线；错题本只收纳练习和测试里的错题。') +
      '<div class="grid grid-2">' + reviewCard + practiceCard + quizCard + continueCard + '</div>' +
      (level.teaser ? '<div class="teaser">' + icon('forward') + ' ' + esc(level.teaser) + '</div>' : '') +
      '<div class="row mt-16">' +
        '<a class="btn btn-ghost" href="#/wrongbook">' + icon('repair') + '错题本（今天到期 ' + dueCount + ' 道）</a>' +
        '<a class="btn btn-ghost" href="#/atlas">' + icon('book') + '知识图鉴</a>' +
        '<a class="btn btn-ghost" href="#/">' + icon('home') + '回首页</a>' +
      '</div>' +
    '</div>';
  }

  /* ---------------- 复盘学习 ---------------- */

  function viewReview(levelId) {
    var level = LEVEL_BY_ID[levelId];
    if (!level) return viewNotFound();
    if (!isLevelCompleted(level.id)) return notYetView(level, '复盘学习');

    var o = Engine.ensureOptionalState(app.progress, level.id);
    var ids = (level.optional && level.optional.reviewCardIds) || [];
    var cards = '';
    for (var i = 0; i < ids.length; i++) {
      var card = CARD_BY_ID[ids[i]];
      if (!card) continue;
      cards += '<div class="card">' +
        '<div class="card-top">' +
          '<div class="card-icon">' + icon(card.icon || 'info') + '</div>' +
          '<div class="card-title">' + esc(card.title) + '</div>' +
        '</div>' +
        '<div class="card-body">' + esc(card.body) + '</div>' +
        (card.detail ? '<p class="small muted mt-8">' + esc(card.detail) + '</p>' : '') +
        '<div class="card-tags">' + tagList(card.tags) + '</div>' +
      '</div>';
    }

    return '<div class="play">' +
      '<div class="play-head">' +
        '<a class="btn btn-ghost btn-sm" href="#/summary/' + esc(level.id) + '">' + icon('back') + '总结幕</a>' +
        '<h1 class="play-title">复盘学习 · ' + esc(level.shortTitle) + '</h1>' +
      '</div>' +
      pageHead('复盘学习', '把这一关的知识卡顺一遍', '不用背，扫一眼每张卡的一句话结论，再读读解释。看完点“我学完了”就算完成。') +
      '<div class="grid grid-2">' + cards + '</div>' +
      '<div class="continue-row mt-16">' +
        '<button class="btn ' + (o.reviewDone ? 'btn-ghost' : 'btn-primary') + ' btn-lg" type="button" data-action="review-complete" data-level="' + esc(level.id) + '" data-autofocus>' +
          icon('check') + (o.reviewDone ? '已复盘 · 返回总结幕' : '我学完了') +
        '</button>' +
        (o.reviewDone
          ? '<span class="small muted">复盘已完成；再看一遍不会重复给成长值。</span>'
          : '<span class="xp-note">' + icon('spark') + '首次完成复盘 +5 成长值</span>') +
      '</div>' +
    '</div>';
  }

  /* ---------------- 练习 / 测试 / 错题复习 会话 ---------------- */

  function emptyCurrent() {
    return { picked: null, match: {} };
  }

  function startSession(kind, levelId, ids) {
    app.session = {
      kind: kind,
      levelId: levelId || null,
      ids: ids.slice(),
      index: 0,
      answers: [],
      current: emptyCurrent(),
      feedback: null,
      result: null,
      mastered: 0,
      xpSummary: 0
    };
  }

  function currentQuestion() {
    var s = app.session;
    if (!s) return null;
    return QUESTION_BY_ID[s.ids[s.index]] || null;
  }

  function viewPractice(levelId) {
    var level = LEVEL_BY_ID[levelId];
    if (!level) return viewNotFound();
    if (!isLevelCompleted(level.id)) return notYetView(level, '做练习');
    if (!app.session || app.session.kind !== 'practice' || app.session.levelId !== levelId) {
      var ids = ((level.optional && level.optional.practiceQuestionIds) || []).filter(function (id) {
        return !!QUESTION_BY_ID[id];
      });
      if (ids.length === 0) {
        return pageHead('练习', '这一关暂时没有练习', '以后会补上更多题目。') +
          '<div class="row"><a class="btn btn-primary" href="#/summary/' + esc(level.id) + '">' + icon('back') + '返回总结幕</a></div>';
      }
      startSession('practice', levelId, ids);
    }
    if (app.session.result) return renderPracticeResult(level, app.session);
    return renderQuestionView(level, app.session, '练习', '#/summary/' + levelId);
  }

  function viewQuiz(levelId) {
    var level = LEVEL_BY_ID[levelId];
    if (!level) return viewNotFound();
    if (!isLevelCompleted(level.id)) return notYetView(level, '做测试');
    if (!app.session || app.session.kind !== 'quiz' || app.session.levelId !== levelId) {
      var ids = ((level.optional && level.optional.quizQuestionIds) || []).filter(function (id) {
        return !!QUESTION_BY_ID[id];
      });
      if (ids.length === 0) {
        return pageHead('单元测试', '这一关暂时没有测试', '以后会补上更多题目。') +
          '<div class="row"><a class="btn btn-primary" href="#/summary/' + esc(level.id) + '">' + icon('back') + '返回总结幕</a></div>';
      }
      startSession('quiz', levelId, ids);
    }
    if (app.session.result) return renderQuizResult(level, app.session);
    return renderQuestionView(level, app.session, '单元测试', '#/summary/' + levelId);
  }

  function viewWrongbookReview() {
    if (!app.session || app.session.kind !== 'wrongbook') {
      var due = WrongBook.dueEntries(app.progress.wrongBook, now()).map(function (e) {
        return e.questionId;
      }).filter(function (id) {
        return !!QUESTION_BY_ID[id];
      });
      if (due.length === 0) {
        return pageHead('错题复习', '今天没有到期的错题', '错题按间隔排期复习：到期后会自动出现在这里。现在去闯关或看知识图鉴吧。') +
          '<div class="row">' +
            '<a class="btn btn-primary" href="#/wrongbook">' + icon('back') + '回错题本</a>' +
            '<a class="btn btn-ghost" href="#/">' + icon('home') + '回首页</a>' +
          '</div>';
      }
      startSession('wrongbook', null, due);
    }
    if (app.session.result) return renderWrongbookResult(app.session);
    return renderQuestionView(null, app.session, '错题复习', '#/wrongbook');
  }

  function sessionHint(kind) {
    if (kind === 'practice') return '答错自动进错题本；首次完成整组练习 +15 成长值（重做不重复给分）。答完最后一题后统一结算，中途离开不保存本次作答。';
    if (kind === 'quiz') return '成绩取最高分；最高分每提高 10% 奖励 10 成长值，答错进错题本。答完最后一题后统一结算，中途离开不保存本次作答。';
    if (kind === 'wrongbook') return '每答完一题即时记录；答对即点亮为“已掌握”，再答错会重新排期。';
    return '';
  }

  function renderQuestionView(level, s, kindLabel, backHref) {
    var q = currentQuestion();
    if (!q) {
      return pageHead(kindLabel, '题目加载失败', '题库里找不到这道题，先回到上一页吧。') +
        '<div class="row"><a class="btn btn-primary" href="' + backHref + '">' + icon('back') + '返回</a></div>';
    }
    var total = s.ids.length;
    var num = s.index + 1;
    var pct = total > 0 ? Math.round((s.answers.length / total) * 100) : 0;
    var backLabel = s.kind === 'wrongbook' ? '回错题本' : '回总结幕';

    var header =
      '<div class="play">' +
        '<div class="play-head">' +
          '<a class="btn btn-ghost btn-sm" href="' + backHref + '" title="离开后本次未结算的作答不保留">' + icon('back') + backLabel + '</a>' +
          '<h1 class="play-title">' + esc(kindLabel + (level ? ' · ' + level.shortTitle : '')) + '</h1>' +
          '<span class="small muted">第 ' + num + ' / ' + total + ' 题</span>' +
        '</div>' +
        '<div class="play-progress">' +
          '<span class="pct">已答 ' + s.answers.length + ' / ' + total + '</span>' +
          '<div class="progress"><span style="width:' + pct + '%"></span></div>' +
          '<span class="pct">' + pct + '%</span>' +
        '</div>' +
        '<p class="small muted mb-16">' + esc(sessionHint(s.kind)) + '</p>';

    var diff = q.difficulty === 1 ? '入门' : (q.difficulty === 2 ? '进阶' : (q.difficulty === 3 ? '挑战' : ''));
    var tags = '<div class="q-tags">' +
      tagList(q.tags) +
      (diff ? '<span class="tag">难度 · ' + diff + '</span>' : '') +
      '</div>';

    var card =
      '<div class="q-card" role="group" aria-label="' + esc(kindLabel + ' 第 ' + num + ' 题') + '">' +
        '<div class="q-top">' +
          '<span class="pill brand">' + icon('repair') + esc(kindLabel) + '</span>' +
          '<span class="q-count">第 ' + num + ' / ' + total + ' 题</span>' +
        '</div>' +
        '<h2 class="q-prompt">' + esc(q.prompt) + '</h2>' +
        tags +
        renderQuestionInput(q, s) +
        (s.feedback ? renderFeedback(q, s) : '') +
        '<div class="q-actions">' +
          (!s.feedback
            ? '<button class="btn btn-primary btn-lg" type="button" data-action="q-submit" data-autofocus>' + icon('check') + '提交答案</button>'
            : '<button class="btn btn-primary btn-lg" type="button" data-action="q-next" data-autofocus>' + (s.index === total - 1 ? '查看结果' : '下一题') + icon('forward') + '</button>') +
        '</div>' +
      '</div>';

    return header + card + '</div>';
  }

  function renderQuestionInput(q, s) {
    var cur = s.current;
    var seen = !!s.feedback;
    var dis = seen ? ' disabled' : '';
    var disCls = seen ? ' q-disabled' : '';
    var letters = 'ABCDEFGH';
    var i, html;

    if (q.type === 'single' || q.type === 'boolean') {
      var opts = q.type === 'boolean' ? BOOL_OPTIONS : (q.options || []);
      var pickedId = q.type === 'boolean'
        ? (cur.picked === true ? 'true' : (cur.picked === false ? 'false' : null))
        : cur.picked;
      html = '<div class="choice-list">';
      for (i = 0; i < opts.length; i++) {
        var selected = pickedId === String(opts[i].id);
        html += '<button class="option-btn' + (selected ? ' selected' : '') + disCls + '" type="button" ' +
          'data-action="q-option" data-value="' + esc(opts[i].id) + '" aria-pressed="' + (selected ? 'true' : 'false') + '"' + dis + '>' +
          '<span class="opt-key">' + letters.charAt(i) + '</span>' +
          '<span>' + esc(opts[i].text) + '</span>' +
          '</button>';
      }
      return html + '</div>';
    }

    if (q.type === 'multi') {
      var opts2 = q.options || [];
      var picked = Array.isArray(cur.picked) ? cur.picked : [];
      return '<p class="question-hint">多选题：可以选多个，选好后再提交。</p>' +
        '<div class="choice-list">' +
        opts2.map(function (opt, idx) {
          var sel = picked.indexOf(opt.id) >= 0;
          return '<button class="option-btn multi' + (sel ? ' selected' : '') + disCls + '" type="button" ' +
            'data-action="q-option" data-value="' + esc(opt.id) + '" aria-pressed="' + (sel ? 'true' : 'false') + '"' + dis + '>' +
            '<span class="opt-key">' + letters.charAt(idx) + '</span>' +
            '<span>' + esc(opt.text) + '</span>' +
            '</button>';
        }).join('') +
        '</div>';
    }

    if (q.type === 'order') {
      var items = q.items || [];
      var pickedIds = Array.isArray(cur.picked) ? cur.picked : [];
      return '<p class="order-hint">按你认为正确的顺序依次点击；再次点击已选中的步骤可以取消。</p>' +
        '<div>' +
        items.map(function (item) {
          var pos = pickedIds.indexOf(item.id);
          return '<button class="order-item' + (pos >= 0 ? ' picked' : '') + disCls + '" type="button" ' +
            'data-action="order-item" data-value="' + esc(item.id) + '"' + dis + '>' +
            '<span class="order-no">' + (pos >= 0 ? (pos + 1) : '·') + '</span>' +
            '<span>' + esc(item.text) + '</span>' +
            '</button>';
        }).join('') +
        '</div>';
    }

    if (q.type === 'match') {
      var left = q.left || [];
      var right = q.right || [];
      var match = cur.match || {};
      return '<p class="question-hint">为左侧每一项选择右侧对应的含义。</p>' +
        '<div class="match-list">' +
        left.map(function (l, idx) {
          var selVal = match[l.id] || '';
          var optionsHtml = '<option value="">请选择…</option>' +
            right.map(function (r) {
              return '<option value="' + esc(r.id) + '"' + (selVal === r.id ? ' selected' : '') + '>' + esc(r.text) + '</option>';
            }).join('');
          return '<div class="match-row">' +
            '<span class="match-left">' + letters.charAt(idx) + '. ' + esc(l.text) + '</span>' +
            '<span class="arrow">→</span>' +
            '<select class="match-select" data-match="' + esc(l.id) + '" aria-label="为「' + esc(l.text) + '」选择配对"' + dis + '>' + optionsHtml + '</select>' +
            '</div>';
        }).join('') +
        '</div>';
    }

    return '<p class="muted">这道题的题型暂不支持。</p>';
  }

  function answerText(q) {
    var letters = 'ABCDEFGH';
    var i;
    if (q.type === 'boolean') return q.answer ? '正确' : '错误';
    if (q.type === 'single') {
      var opts = q.options || [];
      for (i = 0; i < opts.length; i++) {
        if (opts[i].id === q.answer) return letters.charAt(i) + '. ' + opts[i].text;
      }
      return String(q.answer);
    }
    if (q.type === 'multi') {
      var opts2 = q.options || [];
      var parts = [];
      var ans = q.answer || [];
      for (var a = 0; a < ans.length; a++) {
        for (i = 0; i < opts2.length; i++) {
          if (opts2[i].id === ans[a]) parts.push(letters.charAt(i) + '. ' + opts2[i].text);
        }
      }
      return parts.join('；');
    }
    if (q.type === 'order') {
      var items = q.items || [];
      var ans2 = q.answer || [];
      var seq = [];
      for (var o = 0; o < ans2.length; o++) {
        for (i = 0; i < items.length; i++) {
          if (items[i].id === ans2[o]) seq.push(items[i].text);
        }
      }
      return seq.join(' → ');
    }
    if (q.type === 'match') {
      var left = q.left || [];
      var right = q.right || [];
      var pairs = [];
      for (var k = 0; k < left.length; k++) {
        var rid = q.answer ? q.answer[left[k].id] : null;
        var rtext = '';
        for (i = 0; i < right.length; i++) {
          if (right[i].id === rid) rtext = right[i].text;
        }
        pairs.push(left[k].text + ' → ' + rtext);
      }
      return pairs.join('；');
    }
    return '';
  }

  function renderFeedback(q, s) {
    var fb = s.feedback;
    var extra = '';
    if (s.kind === 'wrongbook') {
      if (fb.correct) {
        extra = '<p class="xp-note plain mt-8">' + icon('spark') + '已点亮为“已掌握”' + (fb.xpGained > 0 ? ' · +' + fb.xpGained + ' 成长值' : ' · 之前已掌握，本次不再重复给分') + '</p>';
      } else {
        extra = '<p class="small muted mt-8">这道题已经重新排期，过几天再来复习。</p>';
      }
    }
    return '<div class="feedback ' + (fb.correct ? 'correct' : 'wrong') + '" role="status">' +
      '<div class="feedback-title">' + icon(fb.correct ? 'check' : 'cross') + (fb.correct ? '答对了' : '再想想') + '</div>' +
      (fb.correct ? '' : '<p class="correct-answer"><strong>正确答案：</strong>' + esc(answerText(q)) + '</p>') +
      '<p class="explain">' + esc(q.explain || '') + '</p>' +
      extra +
      '</div>';
  }

  function wrongList(ids) {
    if (!ids || ids.length === 0) return '<p class="small muted mt-8">这次全部答对，漂亮！</p>';
    var html = '<div class="result-block"><strong>这次做错的题</strong><ul class="wrong-list">';
    for (var i = 0; i < ids.length; i++) {
      var q = QUESTION_BY_ID[ids[i]];
      html += '<li>' + icon('alert') + '<span>' + esc(q ? q.prompt : ids[i]) + '</span></li>';
    }
    return html + '</ul></div>';
  }

  function resultActions(levelId, kind, wrongIds) {
    var due = Engine.getDueCount(app.progress, now());
    return '<div class="result-actions">' +
      '<a class="btn btn-primary" href="#/summary/' + esc(levelId) + '">' + icon('back') + '返回总结幕</a>' +
      '<button class="btn btn-ghost" type="button" data-action="retry-session" data-kind="' + kind + '" data-level="' + esc(levelId) + '">' + icon('play') + '再做一次</button>' +
      ((wrongIds && wrongIds.length > 0) || due > 0
        ? '<a class="btn btn-soft" href="#/wrongbook">' + icon('repair') + '看错题本</a>'
        : '') +
      '</div>';
  }

  function renderPracticeResult(level, s) {
    var r = s.result;
    var wrongCount = s.total - s.correctCount;
    return '<div class="play">' +
      '<div class="play-head">' +
        '<a class="btn btn-ghost btn-sm" href="#/summary/' + esc(level.id) + '">' + icon('back') + '回总结幕</a>' +
        '<h1 class="play-title">练习 · ' + esc(level.shortTitle) + '</h1>' +
      '</div>' +
      '<div class="result-card">' +
        '<div class="eyebrow center">' + icon('repair') + '练习结算</div>' +
        '<div class="result-title">练习完成</div>' +
        '<div class="result-score">' + s.correctCount + ' / ' + s.total + '</div>' +
        '<p class="muted">答对的题数</p>' +
        '<div class="result-stats">' +
          '<span class="pill blue">' + icon('check') + '答对 ' + s.correctCount + '</span>' +
          '<span class="pill risk">' + icon('cross') + '答错 ' + wrongCount + '</span>' +
          (r.xpGained > 0
            ? '<span class="xp-note">' + icon('spark') + '+' + r.xpGained + ' 成长值 · 首次完成整组练习</span>'
            : '<span class="xp-note plain">本组练习已经结算过，重做不重复给分</span>') +
        '</div>' +
        wrongList(r.wrongIds) +
        '<p class="small muted mt-16">答错的题已经收进错题本；过几天复习答对，就会点亮为“已掌握”。</p>' +
        resultActions(level.id, 'practice', r.wrongIds) +
      '</div>' +
    '</div>';
  }

  function renderQuizResult(level, s) {
    var r = s.result;
    var wrongCount = s.total - s.correctCount;
    var title = r.score === 100 ? '满分通关！' : (r.score >= 60 ? '测试完成' : '测试完成，再查漏补缺');
    return '<div class="play">' +
      '<div class="play-head">' +
        '<a class="btn btn-ghost btn-sm" href="#/summary/' + esc(level.id) + '">' + icon('back') + '回总结幕</a>' +
        '<h1 class="play-title">单元测试 · ' + esc(level.shortTitle) + '</h1>' +
      '</div>' +
      '<div class="result-card">' +
        '<div class="eyebrow center">' + icon('trophy') + '测试结算</div>' +
        '<div class="result-title">' + esc(title) + '</div>' +
        '<div class="result-score">' + r.score + '<span class="small"> 分</span></div>' +
        '<div class="result-stats">' +
          '<span class="pill blue">' + icon('check') + '本次答对 ' + s.correctCount + ' / ' + s.total + '</span>' +
          '<span class="pill gold">' + icon('star') + '最高分 ' + r.best + ' 分</span>' +
          (r.xpGained > 0
            ? '<span class="xp-note">' + icon('spark') + '+' + r.xpGained + ' 成长值 · 最高分提高</span>'
            : '<span class="xp-note plain">最高分没有变化，不重复给分</span>') +
        '</div>' +
        wrongList(r.wrongIds) +
        '<p class="small muted mt-16">测试成绩只看最高分；答错的题收进错题本，复习答对后就会点亮为已掌握。</p>' +
        resultActions(level.id, 'quiz', r.wrongIds) +
      '</div>' +
    '</div>';
  }

  function renderWrongbookResult(s) {
    var r = s.result;
    var wrongCount = s.total - s.correctCount;
    return '<div class="play">' +
      '<div class="play-head">' +
        '<a class="btn btn-ghost btn-sm" href="#/wrongbook">' + icon('back') + '回错题本</a>' +
        '<h1 class="play-title">错题复习</h1>' +
      '</div>' +
      '<div class="result-card">' +
        '<div class="eyebrow center">' + icon('repair') + '错题复习结算</div>' +
        '<div class="result-title">复习完成</div>' +
        '<div class="result-score">' + s.correctCount + ' / ' + s.total + '</div>' +
        '<p class="muted">答对的题数</p>' +
        '<div class="result-stats">' +
          '<span class="pill green">' + icon('check') + '新掌握 ' + s.mastered + ' 题</span>' +
          '<span class="pill risk">' + icon('cross') + '答错 ' + wrongCount + ' 题，已重新排期</span>' +
          (s.xpSummary > 0 ? '<span class="xp-note">' + icon('spark') + '+' + s.xpSummary + ' 成长值</span>' : '') +
        '</div>' +
        '<p class="small muted mt-16">答对的题已经点亮为“已掌握”；答错的题会按间隔排期，到期后再次出现在错题本里。</p>' +
        '<div class="result-actions">' +
          '<a class="btn btn-primary" href="#/wrongbook">' + icon('repair') + '回错题本</a>' +
          '<a class="btn btn-ghost" href="#/">' + icon('home') + '回首页</a>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------------- 错题本 ---------------- */

  function viewWrongbook() {
    var n = now();
    var book = app.progress.wrongBook;
    var entries = WrongBook.activeEntries(book);
    var total = WrongBook.activeCount(book);
    var mastered = WrongBook.masteredCount(book);
    var due = WrongBook.dueEntries(book, n);
    var today = Util.todayKey(n);

    var head = pageHead(icon('repair') + '错题本', '错题本',
      '在这里，错误不是扣分项，而是下一次判断的垫脚石：练习和测试里答错的题会自动收进来；复习中答对，就点亮为“已掌握”。');

    var stats = '<div class="wb-stats">' +
      '<span class="pill">' + icon('book') + '共 ' + total + ' 道错题</span>' +
      '<span class="pill green">' + icon('check') + '已掌握 ' + mastered + ' 道</span>' +
      '<span class="pill ' + (due.length > 0 ? 'gold' : '') + '">' + icon('calendar') + '今天到期 ' + due.length + ' 道</span>' +
      '<button class="btn btn-sm btn-ghost" type="button" data-action="open-wrongbook-schedule">' + icon('info') + '复习规则</button>' +
      '</div>';

    if (entries.length === 0) {
      return '<div class="page">' + head + stats +
        emptyState('book', '还没有错题——这是好事',
          '在总结幕的练习或单元测试里答错的题，会自动收进这里。之后复习答对，就会点亮为“已掌握”并拿到“知错能改”勋章。',
          '<a class="btn btn-primary" href="#/">' + icon('play') + '去闯关</a>') +
        '<p class="small muted mt-16">复习间隔按累计答错次数取 1 / 3 / 7 / 15 天；复习中答对即标记已掌握，再答错会重新排期。</p>' +
      '</div>';
    }

    var dueBanner = '';
    if (due.length > 0) {
      dueBanner = '<div class="panel row-between mb-16">' +
        '<div><strong>今天有 ' + due.length + ' 道错题到期</strong><p class="small muted">花 3 分钟复习一下，比收藏一堆“以后再看”有用得多。</p></div>' +
        '<a class="btn btn-primary" href="#/wrongbook/review">' + icon('play') + '开始复习（' + due.length + '）</a>' +
        '</div>';
    }

    var items = '';
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      var q = QUESTION_BY_ID[e.questionId];
      if (!q) continue;
      var dueToday = !e.mastered && (!e.nextReviewAt || e.nextReviewAt <= today);
      var statusText = e.mastered ? '已掌握' : (dueToday ? '今天到期' : '待复习');
      var statusCls = e.mastered ? 'green' : (dueToday ? 'risk' : '');
      var note;
      if (e.mastered) {
        note = '已掌握于 ' + Util.formatTimeCN(e.masteredAt);
      } else if (e.nextReviewAt) {
        note = '下次复习：' + shortDate(e.nextReviewAt) + (dueToday ? '（今天已到期）' : '');
      } else {
        note = '今天可以复习';
      }
      items += '<div class="wb-item' + (e.mastered ? ' mastered' : '') + '">' +
        '<div class="wb-meta">' +
          '<span class="pill ' + statusCls + '">' + (e.mastered ? icon('check') : '') + statusText + '</span>' +
          '<span class="tag">答错 ' + e.wrongCount + ' 次</span>' +
          tagList((q.tags || []).slice(0, 2)) +
        '</div>' +
        '<p class="wb-prompt">' + esc(q.prompt) + '</p>' +
        '<p class="wb-note">' + esc(note) + '</p>' +
        '</div>';
    }

    return '<div class="page">' + head + stats + dueBanner +
      '<div class="wb-list">' + items + '</div>' +
      '<p class="small muted mt-16">规则：答错后按累计答错次数安排复习间隔（1 / 3 / 7 / 15 天）；复习中答对即标记已掌握，再答错会重新排期并重新计算间隔。</p>' +
    '</div>';
  }

  function openScheduleModal() {
    var intervals = WrongBook.REVIEW_INTERVALS || [1, 3, 7, 15];
    var html =
      '<button class="modal-close" type="button" data-action="modal-close" aria-label="关闭">' + icon('cross') + '</button>' +
      '<div class="modal-card">' +
        '<div class="eyebrow">复习规则</div>' +
        '<h2>错题本怎么用？</h2>' +
        '<div class="modal-body">1. 在练习或单元测试里答错的题，会自动收进错题本。<br>2. 到期后，在错题本点“开始复习”，答对一道就点亮一道（标记为“已掌握”）。<br>3. 复习中答错的题会重新排期；累计答错越多，间隔越长。</div>' +
        '<p class="modal-detail">当前复习间隔（按累计答错次数）：第 1 次 ' + intervals[0] + ' 天，第 2 次 ' + intervals[1] + ' 天，第 3 次 ' + intervals[2] + ' 天，第 4 次及以后 ' + intervals[3] + ' 天。答对即掌握，不要求连续答对多次。</p>' +
      '</div>' +
      '<div class="modal-actions"><button class="btn btn-primary" type="button" data-action="modal-close" data-autofocus>知道了</button></div>';
    openModal(html, { type: 'schedule', label: '错题复习规则' });
  }

  /* ---------------- 勋章墙 ---------------- */

  function badgeProgressText(def) {
    var p = app.progress;
    switch (def.id) {
      case 'badge-clear-mind':
        return '当前：序章' + (isLevelCompleted('prologue') ? '已完成' : '未完成');
      case 'badge-map':
        return '当前：第 1 关' + (isLevelCompleted('level1') ? '已完成' : '未完成');
      case 'badge-chart':
        return '当前：第 2 关' + (isLevelCompleted('level2') ? '已完成' : '未完成');
      case 'badge-ledger':
        return '当前：第 3 关' + (isLevelCompleted('level3') ? '已完成' : '未完成');
      case 'badge-order':
        return '当前：第 4 关' + (isLevelCompleted('level4') ? '已完成' : '未完成');
      case 'badge-calm':
        return '当前：第 5 关' + (isLevelCompleted('level5') ? '已完成' : '未完成');
      case 'badge-timeline':
        return '当前：终局' + (isLevelCompleted('finale') ? '已完成' : '未完成');
      case 'badge-fix':
        return '当前：错题本已掌握 ' + WrongBook.masteredCount(p.wrongBook) + ' 题';
      case 'badge-streak-3':
        return '当前：最佳连续学习 ' + (p.streak.best || 0) + ' / 3 天';
      default:
        return '';
    }
  }

  function viewBadges() {
    var p = app.progress;
    var earned = BadgesCore.earnedCount(p);
    var list = BADGES.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); });
    var cards = '';
    for (var i = 0; i < list.length; i++) {
      var def = list[i];
      var got = BadgesCore.isEarned(p, def.id);
      var tone = badgeTone(def.id);
      cards += '<article class="badge-card' + (got ? '' : ' locked') + '">' +
        '<div class="badge-emblem' + (tone ? ' ' + tone : '') + '">' + icon(def.icon || 'star') + '</div>' +
        '<div>' +
          '<h3 class="badge-name">' + esc(def.name) + '</h3>' +
          '<div class="badge-meta">' +
            '<span class="pill gold">' + esc(def.rarity || '勋章') + '</span>' +
            '<span class="pill">' + esc(def.category || '成长') + '</span>' +
            (got ? '<span class="pill green">' + icon('check') + '已获得</span>' : '<span class="pill">' + icon('lock') + '未获得</span>') +
          '</div>' +
          '<p class="badge-desc">' + esc(def.desc || '') + '</p>' +
          '<p class="badge-cond">达成条件：' + esc(def.condition || '') + '</p>' +
          (got
            ? '<p class="badge-date">' + icon('check') + ' 获得于 ' + esc(Util.formatTimeCN(p.badges[def.id])) + '</p>'
            : '<p class="badge-cond">' + esc(badgeProgressText(def)) + '</p>') +
        '</div>' +
        '</article>';
    }

    return '<div class="page">' +
      pageHead(icon('trophy') + '勋章墙', '勋章墙',
        '勋章记录你在“看懂风险、认识规则、纠正错误、持续学习”上的进展；达成条件由进度自动判定，已获得的勋章不会收回。') +
      '<div class="wb-stats">' +
        '<span class="pill gold">' + icon('trophy') + '已获得 ' + earned + ' / ' + BADGES.length + ' 枚</span>' +
        '<span class="pill">' + icon('spark') + '成长值 ' + p.xp + '</span>' +
        '<span class="pill">' + icon('flame') + '最佳连续 ' + (p.streak.best || 0) + ' 天</span>' +
      '</div>' +
      '<div class="badge-grid">' + cards + '</div>' +
      '<p class="small muted mt-16">小提示：连续学习每天首次完成任一内容（剧情、热点、练习、测试、复盘、小剧场、错题复习）就记 1 天；断签时如果持有补签卡，会自动使用，最多持有 2 张，每周发放 1 张。</p>' +
    '</div>';
  }

  /* ---------------- 知识图鉴 ---------------- */

  function cardGroup(card) {
    var id = String(card.id || '');
    if (id.indexOf('k0-') === 0) return '序章';
    if (id.indexOf('k1-') === 0) return '第 1 关';
    if (id.indexOf('kd-') === 0) return '每日小剧场';
    return '其他';
  }

  function viewAtlas() {
    var p = app.progress;
    var unlockedCount = 0;
    var i;
    for (i = 0; i < CARDS.length; i++) if (p.knowledge[CARDS[i].id]) unlockedCount += 1;

    var filters = [
      { id: 'all', label: '全部' },
      { id: 'k0', label: '序章' },
      { id: 'k1', label: '第 1 关' },
      { id: 'kd', label: '每日小剧场' },
      { id: 'unlocked', label: '已解锁' },
      { id: 'locked', label: '未解锁' }
    ];
    var filterRow = '';
    for (i = 0; i < filters.length; i++) {
      var isActive = app.atlasFilter === filters[i].id;
      filterRow += '<button class="chip' + (isActive ? ' is-active' : '') + '" type="button" data-action="select-atlas-filter" data-filter="' + filters[i].id + '" aria-pressed="' + (isActive ? 'true' : 'false') + '">' +
        esc(filters[i].label) + '</button>';
    }

    var cards = '';
    for (i = 0; i < CARDS.length; i++) {
      var card = CARDS[i];
      var unlocked = !!p.knowledge[card.id];
      var f = app.atlasFilter;
      if (f === 'k0' && cardGroup(card) !== '序章') continue;
      if (f === 'k1' && cardGroup(card) !== '第 1 关') continue;
      if (f === 'kd' && cardGroup(card) !== '每日小剧场') continue;
      if (f === 'unlocked' && !unlocked) continue;
      if (f === 'locked' && unlocked) continue;

      if (unlocked) {
        cards += '<button class="atlas-card" type="button" data-action="open-card" data-card="' + esc(card.id) + '">' +
          '<div class="card-top">' +
            '<div class="card-icon">' + icon(card.icon || 'info') + '</div>' +
            '<div class="atlas-title">' + esc(card.title) + '</div>' +
          '</div>' +
          '<div class="atlas-body">' + esc(card.body) + '</div>' +
          '<div class="card-tags">' + tagList(card.tags) + '</div>' +
          '</button>';
      } else {
        cards += '<div class="atlas-card locked">' +
          '<div class="card-top">' +
            '<div class="card-icon">' + icon('lock') + '</div>' +
            '<div class="atlas-title">？？？</div>' +
          '</div>' +
          '<div class="atlas-body">在「' + esc(cardGroup(card)) + '」的剧情、探索或小剧场中点亮这张知识卡。</div>' +
          '<span class="atlas-lock">' + icon('lock') + '尚未解锁</span>' +
          '</div>';
      }
    }

    if (!cards) cards = emptyState('book', '这个分类下暂时没有卡片', '换一个筛选条件试试。', '');

    return '<div class="page">' +
      pageHead(icon('book') + '知识图鉴', '知识图鉴',
        '每张卡都是一句能带走的结论。在剧情、探索地图或每日小剧场里点亮它；解锁后可以在这里随时回顾。') +
      '<div class="wb-stats">' +
        '<span class="pill gold">' + icon('book') + '已点亮 ' + unlockedCount + ' / ' + CARDS.length + ' 张</span>' +
        '<span class="small muted">规则数值截至 2026 年 12 月，以交易所与券商最新公告为准</span>' +
      '</div>' +
      '<div class="filter-row" role="group" aria-label="筛选知识卡">' + filterRow + '</div>' +
      '<div class="atlas-grid">' + cards + '</div>' +
    '</div>';
  }

  /* ---------------- 每日小剧场 ---------------- */

  function theaterArt(id) {
    if (id === 'daily-chase') return 'exchange';
    if (id === 'daily-scam') return 'home';
    if (id === 'daily-pullback' || id === 'daily-chase') return 'exchange';
    return 'shop';
  }

  function viewDaily() {
    var n = now();
    var theater = Engine.getTodayTheater(app.progress, THEATERS, n);
    if (!theater) {
      return pageHead(icon('theater') + '每日小剧场', '今日小剧场', '小剧场每天轮换一则。') +
        emptyState('theater', '今天没有小剧场', '内容正在准备中，明天再来看看。', '<a class="btn btn-primary" href="#/">' + icon('home') + '回首页</a>');
    }
    var done = !!app.progress.daily.doneToday;
    var chosen = null;
    if (done && app.progress.daily.choice) {
      var opts = theater.options || [];
      for (var i = 0; i < opts.length; i++) {
        if (opts[i].id === app.progress.daily.choice) { chosen = opts[i]; break; }
      }
    }
    var card = theater.cardId ? CARD_BY_ID[theater.cardId] : null;

    var sceneLines = (theater.scene || []).map(function (text) {
      return { speaker: '旁白', text: text };
    });
    var theaterSetting = (theater.tag || '每日小剧场') + ' · ' + Util.formatDateCN(Util.todayKey(n));

    var body =
      '<h2 class="scene-prompt">' + esc(theater.title) + '</h2>' +
      storyPlayerHtml('daily:' + theater.id + ':' + Util.todayKey(n)) +
      '<h2 class="scene-prompt mt-16">' + esc(theater.prompt) + '</h2>';

    if (!done) {
      body += '<p class="question-hint">选一个回答，看看会怎样。完成后 +' + (theater.xp || 0) + ' 成长值' + (card ? '，并点亮一张知识卡。' : '。') + '</p>' +
        '<div class="choice-list">' +
        (theater.options || []).map(function (opt, idx) {
          return '<button class="option-btn" type="button" data-action="daily-option" data-option="' + esc(opt.id) + '"' + (idx === 0 ? ' data-autofocus' : '') + '>' +
            '<span class="opt-key">' + String.fromCharCode(65 + idx) + '</span>' +
            '<span>' + esc(opt.text) + '</span>' +
            '</button>';
        }).join('') +
        '</div>';
    } else if (chosen) {
      body += '<div class="outcome quality-' + esc(chosen.quality || 'ok') + '">' +
        '<div class="outcome-head">' + qualityTag(chosen.quality || 'ok') + '<span class="small muted">你选了：' + esc(chosen.text) + '</span></div>' +
        '<p class="outcome-text">' + esc(chosen.outcome || '') + '</p>' +
        '<div class="continue-row">' +
          '<span class="xp-note">' + icon('check') + '今日已完成 · +' + (theater.xp || 0) + ' 成长值</span>' +
          (card
            ? '<button class="btn btn-gold btn-sm" type="button" data-action="open-card" data-card="' + esc(card.id) + '">' + icon('book') + (app.progress.knowledge[card.id] ? '查看已点亮的「' + esc(card.title) + '」' : '查看知识卡') + '</button>'
            : '') +
        '</div>' +
        '</div>' +
        '<div class="continue-row mt-16">' +
          '<a class="btn btn-primary" href="#/">' + icon('home') + '回首页</a>' +
          '<a class="btn btn-ghost" href="#/atlas">' + icon('book') + '去知识图鉴</a>' +
          '<span class="small muted">明天会有新的一则小剧场。</span>' +
        '</div>';
    } else {
      body += '<div class="outcome quality-ok"><p class="outcome-text">今天的每日小剧场已经完成了，明天再来看看新的一则。</p>' +
        '<div class="continue-row">' +
          '<a class="btn btn-primary" href="#/">' + icon('home') + '回首页</a>' +
          '<a class="btn btn-ghost" href="#/atlas">' + icon('book') + '去知识图鉴</a>' +
        '</div></div>';
    }

    return '<div class="play">' +
      pageHead(icon('theater') + '每日小剧场', '每天 3 分钟，看一个小故事',
        '小剧场每天轮换一则，答完 +' + (theater.xp || 0) + ' 成长值并点亮一张知识卡；第二天回来还有新的。') +
      '<div class="scene-panel">' +
        storyStageHtml(theaterArt(theater.id), sceneLines, { setting: theaterSetting }) +
        '<div class="scene-body">' + body + '</div>' +
      '</div>' +
    '</div>';
  }

  /* ---------------- 设置 ---------------- */

  function viewSettings() {
    var p = app.progress;
    var soundOn = p.settings.sound !== false;
    var speechOk = speechSupported();
    var voiceOn = p.settings.storyVoice !== false;
    var unlockAllOn = p.settings.unlockAll === true;
    var activeCount = WrongBook.activeCount(p.wrongBook);
    var masteredCount = WrongBook.masteredCount(p.wrongBook);
    return '<div class="page">' +
      pageHead(icon('calendar') + '设置', '设置与说明', '进度保存在这台设备的浏览器里，不会上传到任何服务器。') +
      '<div class="panel">' +
        '<div class="setting-row">' +
          '<div><h3>音效</h3><p>轻量合成音效，仅在点击、答题和获得奖励时播放；关闭后完全静音。</p></div>' +
          '<button class="switch" type="button" role="switch" aria-checked="' + (soundOn ? 'true' : 'false') + '" aria-label="音效开关" data-action="toggle-sound"></button>' +
        '</div>' +
        '<div class="setting-row">' +
          '<div><h3>对话语音播报</h3><p>' +
            (speechOk
              ? '进入剧情与每日小剧场时自动朗读当前台词，使用浏览器内置中文语音；播放条上可随时开关，语速跟随下方播放速度。'
              : '当前浏览器不支持语音合成（speechSynthesis），剧情会只播放场景动画与字幕。') +
          '</p></div>' +
          '<button class="switch" type="button" role="switch" aria-checked="' + (voiceOn ? 'true' : 'false') + '" aria-label="对话语音播报开关" data-action="toggle-story-voice"' +
            (speechOk ? '' : ' disabled') + '></button>' +
        '</div>' +
        '<div class="setting-row">' +
          '<div><h3>播放速度</h3><p>剧情与每日小剧场的画面节奏与语音语速，共 5 档；调整后全局生效，并记住上次选择。</p></div>' +
          speedControlsHtml() +
        '</div>' +
        '<div class="setting-row">' +
          '<div><h3>开放所有关卡</h3><p>打开后，主线六关与终局《时间机器》都可以直接进入，不必按顺序通关；关闭后恢复按顺序解锁。已获得的成长值、勋章与学习进度不受影响。</p></div>' +
          '<button class="switch" type="button" role="switch" aria-checked="' + (unlockAllOn ? 'true' : 'false') + '" aria-label="开放所有关卡开关" data-action="toggle-unlock-all"></button>' +
        '</div>' +
        '<div class="setting-row">' +
          '<div><h3>存档</h3><p>进度保存在浏览器 localStorage。换浏览器、使用无痕模式或清除站点数据后，进度不会保留。</p></div>' +
          '<button class="btn btn-danger-soft" type="button" data-action="reset-progress">' + icon('alert') + '重置进度</button>' +
        '</div>' +
      '</div>' +
      '<section class="section">' +
        '<div class="section-head"><h2 class="section-title">关于这款学习小游戏</h2></div>' +
        '<div class="panel">' +
          '<p><strong>股市新手村</strong>：主线六关与终局已全部开放（序章《这 1 万块怎么放》、第 1 关《交易所一日游》、第 2 关《阿杰发来一张截图》、第 3 关《三份账本》、第 4 关《按下买入键》、第 5 关《股灾那一夜》、终局《时间机器》），含知识图鉴、错题本、勋章墙、每日小剧场与连续学习记录。</p>' +
          '<p class="small muted">内容为面向零基础学习者的简化整理：交易时间、涨跌幅、费用、T+1 等规则以交易所与券商最新公告为准（知识卡标注截至 2026 年 12 月）。所有情节与人物均为虚构，示例收益不代表真实收益。</p>' +
          '<p class="small muted">终局《时间机器》回放区间为沪深300 价格指数 2020-01-02 至 2020-04-30 的日收盘点位（资料来源：中证指数官网），仅用于教学回放，历史表现不代表未来。</p>' +
          '<p class="small muted">本站内容仅用于学习，不构成任何投资建议。投资有风险，入市需谨慎。</p>' +
          '<div class="wb-stats">' +
            '<span class="pill">' + icon('book') + '错题 ' + activeCount + ' 道（已掌握 ' + masteredCount + '）</span>' +
            '<span class="pill">' + icon('spark') + '成长值 ' + p.xp + '</span>' +
            '<span class="pill">' + icon('flame') + '连续学习 ' + (p.streak.current || 0) + ' 天</span>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<div class="row mt-16"><a class="btn btn-ghost" href="#/">' + icon('home') + '回首页</a></div>' +
    '</div>';
  }

  function viewNotFound() {
    return pageHead('404', '这个页面不存在', '可能是链接写错了，或者内容已经搬家。') +
      '<div class="row"><a class="btn btn-primary" href="#/">' + icon('home') + '回首页</a></div>';
  }

  /* ---------------- 结果处理 ---------------- */

  function reasonText(reason) {
    switch (reason) {
      case 'level-completed': return '这一关已经通关了';
      case 'not-current-scene': return '剧情已经推进了，请刷新页面';
      case 'not-choice': return '当前不是选择场景';
      case 'invalid-option': return '这个选项不存在';
      case 'already-visited': return '这个热点已经点亮过了';
      case 'invalid-hotspot': return '这个热点不存在';
      case 'hotspots-remaining': return '还有热点没点亮';
      case 'not-in-wrongbook': return '这道题不在错题本里';
      case 'done-today': return '今天的小剧场已经完成了';
      case 'not-today-theater': return '今天的小剧场换了一则，刷新试试';
      case 'no-theater': return '今天没有小剧场';
      default: return '操作没有成功，请再试一次';
    }
  }

  function handleResult(res, opts) {
    opts = opts || {};
    if (!res) return;
    if (res.xpGained > 0 && !opts.silentXp) toast('+' + res.xpGained + ' 成长值', 'xp');
    if (res.autoPatched > 0) toast('自动使用 ' + res.autoPatched + ' 张补签卡，连续学习保住了', 'info');
    else if (res.usedPatch) toast('使用 1 张补签卡，连续学习保住了', 'info');
    if (res.newBadges && res.newBadges.length) {
      queueBadges(res.newBadges);
    }
  }

  /* ---------------- 动作 ---------------- */

  function handleToggleSound() {
    app.progress.settings.sound = !(app.progress.settings.sound !== false);
    save();
    playSound('click');
    render({ keepScroll: true });
  }

  function handleResetConfirm() {
    app.badgeQueue = [];
    Store.clear(app.storage);
    app.progress = Engine.defaultProgress(now());
    Engine.syncDaily(app.progress, now(), THEATERS);
    save();
    modalRoot.innerHTML = '';
    app.modal = null;
    doc.documentElement.style.overflow = '';
    app.lastFocus = null;
    app.session = null;
    app.playOutcome = null;
    app.activeHotspot = null;
    toast('进度已重置，重新出发吧', 'info');
    if (root.location.hash === '#/' || root.location.hash === '' || root.location.hash === '#') render();
    else root.location.hash = '#/';
  }

  function handleAdvanceStory(el) {
    var level = LEVEL_BY_ID[app.route.id];
    if (!level) return;
    var sceneId = el.getAttribute('data-scene');
    var res = Engine.advanceStory(app.progress, level, sceneId, now(), BADGES);
    if (!res.ok) { toast(reasonText(res.reason), 'error'); return; }
    save();
    handleResult(res);
    playSound('click');
    if (res.levelCompleted) go('#/complete/' + level.id);
    else render();
  }

  function handlePlayOption(el) {
    var level = LEVEL_BY_ID[app.route.id];
    if (!level) return;
    var sceneId = el.getAttribute('data-scene');
    var optionId = el.getAttribute('data-option');
    var scene = null;
    for (var i = 0; i < level.scenes.length; i++) {
      if (level.scenes[i].id === sceneId) { scene = level.scenes[i]; break; }
    }
    var res = Engine.answerChoice(app.progress, level, sceneId, optionId, now(), BADGES);
    if (!res.ok) { toast(reasonText(res.reason), 'error'); return; }
    save();
    app.playOutcome = {
      levelId: level.id,
      sceneId: sceneId,
      option: res.option,
      optionText: res.option.text,
      cardId: scene ? scene.cardId : null,
      cardUnlocked: res.cardUnlocked,
      xpGained: res.xpGained,
      levelCompleted: res.levelCompleted
    };
    handleResult(res, { silentXp: true });
    if (res.newBadges && res.newBadges.length) {
      /* 勋章弹窗会播放 badge 音效 */
    } else if (res.cardUnlocked) {
      playSound('unlock');
      toast('解锁知识卡：' + cardTitle(app.playOutcome.cardId), 'info');
    } else if (res.option.quality === 'best') {
      playSound('correct');
    } else if (res.option.quality === 'risky') {
      playSound('wrong');
    } else {
      playSound('select');
    }
    render({ focus: '[data-action="play-continue"]' });
  }

  function handleOrderType(el) {
    var f = app.orderForm;
    if (!f) return;
    var val = el.getAttribute('data-value') === 'market' ? 'market' : 'limit';
    if (f.type === val) return;
    f.type = val;
    f.error = null;
    playSound('select');
    render({ keepScroll: true, focus: '[data-action="order-type"][data-value="' + val + '"]' });
  }

  function handleSubmitOrder(el) {
    var level = LEVEL_BY_ID[app.route.id];
    if (!level) return;
    var sceneId = el.getAttribute('data-scene');
    var f = app.orderForm;
    if (!f || f.sceneId !== sceneId) return;
    var res = Engine.submitOrder(app.progress, level, sceneId, { type: f.type, price: Number(f.price), quantity: Number(f.quantity) }, now(), BADGES);
    if (!res.ok) {
      if (res.reason === 'invalid-order') {
        f.error = res.message || '下单信息需要调整。';
        playSound('wrong');
        render({ keepScroll: true, focus: '[data-action="submit-order"]' });
        return;
      }
      toast(reasonText(res.reason), 'error');
      return;
    }
    var scene = null;
    for (var i = 0; i < level.scenes.length; i++) {
      if (level.scenes[i].id === sceneId) { scene = level.scenes[i]; break; }
    }
    app.orderForm = null;
    save();
    app.playOutcome = {
      levelId: level.id,
      sceneId: sceneId,
      kind: 'order',
      eyebrow: '模拟下单 · 结果揭晓',
      option: { quality: 'best', outcome: res.success || '下单成功。' },
      optionText: '限价委托 · 价格 ' + Number(res.order.price).toFixed(2) + ' 元 × ' + res.order.quantity + ' 股',
      cardId: scene ? scene.cardId : null,
      cardUnlocked: res.cardUnlocked,
      xpGained: res.xpGained,
      levelCompleted: res.levelCompleted
    };
    handleResult(res, { silentXp: true });
    if (res.newBadges && res.newBadges.length) {
      /* 勋章弹窗会播放 badge 音效 */
    } else if (res.cardUnlocked) {
      playSound('unlock');
      toast('解锁知识卡：' + cardTitle(app.playOutcome.cardId), 'info');
    } else {
      playSound('correct');
    }
    render({ focus: '[data-action="play-continue"]' });
  }

  function handlePlayContinue() {
    var o = app.playOutcome;
    app.playOutcome = null;
    playSound('click');
    if (o && o.levelCompleted) {
      go('#/complete/' + o.levelId);
    } else {
      render();
    }
  }

  function handleVisitHotspot(el) {
    var level = LEVEL_BY_ID[app.route.id];
    if (!level) return;
    var sceneId = el.getAttribute('data-scene');
    var hotspotId = el.getAttribute('data-hotspot');
    var res = Engine.visitHotspot(app.progress, level, sceneId, hotspotId, now(), BADGES);
    app.activeHotspot = hotspotId;
    if (!res.ok) {
      if (res.reason === 'already-visited') {
        playSound('click');
        render({ keepScroll: true });
      } else {
        toast(reasonText(res.reason), 'error');
      }
      return;
    }
    save();
    handleResult(res, { silentXp: true });
    var scene = null;
    for (var i = 0; i < level.scenes.length; i++) {
      if (level.scenes[i].id === sceneId) { scene = level.scenes[i]; break; }
    }
    var hs = null;
    if (scene && scene.hotspots) {
      for (var j = 0; j < scene.hotspots.length; j++) {
        if (scene.hotspots[j].id === hotspotId) { hs = scene.hotspots[j]; break; }
      }
    }
    if (res.cardUnlocked) {
      playSound('unlock');
      toast('解锁知识卡：' + cardTitle(hs ? hs.cardId : null), 'info');
    } else {
      playSound('select');
    }
    render({ keepScroll: true });
  }

  function handleFinishExplore(el) {
    var level = LEVEL_BY_ID[app.route.id];
    if (!level) return;
    var sceneId = el.getAttribute('data-scene');
    var res = Engine.finishExplore(app.progress, level, sceneId, now(), BADGES);
    if (!res.ok) {
      toast(res.reason === 'hotspots-remaining' ? '还有热点没点亮，把地图走完再继续' : reasonText(res.reason), 'error');
      return;
    }
    save();
    handleResult(res);
    playSound('click');
    if (res.levelCompleted) go('#/complete/' + level.id);
    else render();
  }

  function handleReviewComplete(el) {
    var levelId = el.getAttribute('data-level');
    if (!levelId || !LEVEL_BY_ID[levelId]) return;
    var res = Engine.applyReviewComplete(app.progress, levelId, now(), BADGES);
    save();
    handleResult(res, { silentXp: true });
    playSound(res.xpGained > 0 ? 'complete' : 'click');
    if (res.xpGained > 0) toast('+' + res.xpGained + ' 成长值 · 完成复盘学习', 'xp');
    go('#/summary/' + levelId);
  }

  function handleQOption(el) {
    var s = app.session;
    if (!s || s.feedback || s.result) return;
    var q = currentQuestion();
    if (!q) return;
    var value = el.getAttribute('data-value');
    if (q.type === 'single' || q.type === 'boolean') {
      s.current.picked = q.type === 'boolean' ? (value === 'true') : value;
      playSound('select');
      render({ keepScroll: true, focus: '[data-action="q-option"][data-value="' + cssEscape(value) + '"]' });
    } else if (q.type === 'multi') {
      if (!Array.isArray(s.current.picked)) s.current.picked = [];
      var idx = s.current.picked.indexOf(value);
      if (idx >= 0) s.current.picked.splice(idx, 1);
      else s.current.picked.push(value);
      playSound('select');
      render({ keepScroll: true, focus: '[data-action="q-option"][data-value="' + cssEscape(value) + '"]' });
    }
  }

  function cssEscape(v) {
    return String(v).replace(/["\\]/g, '\\$&');
  }

  function handleOrderItem(el) {
    var s = app.session;
    if (!s || s.feedback || s.result) return;
    var q = currentQuestion();
    if (!q || q.type !== 'order') return;
    var value = el.getAttribute('data-value');
    if (!Array.isArray(s.current.picked)) s.current.picked = [];
    var idx = s.current.picked.indexOf(value);
    if (idx >= 0) s.current.picked.splice(idx, 1);
    else s.current.picked.push(value);
    playSound('select');
    render({ keepScroll: true, focus: '[data-action="order-item"][data-value="' + cssEscape(value) + '"]' });
  }

  function isAnswered(q, cur) {
    if (q.type === 'single' || q.type === 'boolean') {
      return cur.picked !== null && cur.picked !== undefined;
    }
    if (q.type === 'multi') {
      return Array.isArray(cur.picked) && cur.picked.length > 0;
    }
    if (q.type === 'order') {
      return Array.isArray(cur.picked) && cur.picked.length === (q.items || []).length;
    }
    if (q.type === 'match') {
      var left = q.left || [];
      for (var i = 0; i < left.length; i++) {
        if (!cur.match || !cur.match[left[i].id]) return false;
      }
      return left.length > 0;
    }
    return false;
  }

  function buildResponse(q, cur) {
    if (q.type === 'boolean' || q.type === 'single') return cur.picked;
    if (q.type === 'multi') return Array.isArray(cur.picked) ? cur.picked.slice() : [];
    if (q.type === 'order') return Array.isArray(cur.picked) ? cur.picked.slice() : [];
    if (q.type === 'match') {
      var out = {};
      var left = q.left || [];
      for (var i = 0; i < left.length; i++) {
        if (cur.match && cur.match[left[i].id]) out[left[i].id] = cur.match[left[i].id];
      }
      return out;
    }
    return null;
  }

  function handleQSubmit() {
    var s = app.session;
    if (!s || s.feedback || s.result) return;
    var q = currentQuestion();
    if (!q) return;
    if (!isAnswered(q, s.current)) {
      var msg = '先把这道题答完再提交';
      if (q.type === 'multi') msg = '至少选择一项再提交';
      else if (q.type === 'order') msg = '请把全部 ' + ((q.items || []).length) + ' 个步骤按顺序点完';
      else if (q.type === 'match') msg = '还有配对没有选好';
      toast(msg, 'info');
      return;
    }
    var response = buildResponse(q, s.current);
    var grade = Engine.gradeQuestion(q, response);
    var fb = { correct: grade.correct, response: response, xpGained: 0 };
    if (s.kind === 'wrongbook') {
      var wres = Engine.applyWrongBookReview(app.progress, q.id, grade.correct, now(), BADGES);
      if (wres.ok) {
        fb.xpGained = wres.xpGained || 0;
        if (wres.newlyMastered) s.mastered += 1;
        s.xpSummary += wres.xpGained || 0;
        save();
        handleResult(wres);
      }
    }
    s.answers.push({ questionId: q.id, correct: grade.correct });
    s.feedback = fb;
    playSound(grade.correct ? 'correct' : 'wrong');
    render({ keepScroll: true, focus: '[data-action="q-next"]' });
  }

  function finalizeSession() {
    var s = app.session;
    if (!s || s.result) return;
    var level = s.levelId ? LEVEL_BY_ID[s.levelId] : null;
    var correctCount = 0;
    for (var i = 0; i < s.answers.length; i++) if (s.answers[i].correct) correctCount += 1;

    if (s.kind === 'practice') {
      if (!level) return;
      var res = Engine.applyPracticeResult(app.progress, level, s.answers, now(), BADGES);
      save();
      handleResult(res);
      s.result = {
        kind: 'practice',
        correctCount: correctCount,
        total: s.ids.length,
        xpGained: res.xpGained || 0,
        wrongIds: res.wrongIds || []
      };
      playSound('complete');
    } else if (s.kind === 'quiz') {
      if (!level) return;
      var res2 = Engine.applyQuizResult(app.progress, level, s.answers, now(), BADGES);
      save();
      handleResult(res2);
      s.result = {
        kind: 'quiz',
        correctCount: correctCount,
        total: s.ids.length,
        xpGained: res2.xpGained || 0,
        score: res2.score,
        best: res2.best,
        wrongIds: res2.wrongIds || []
      };
      playSound('complete');
    } else if (s.kind === 'wrongbook') {
      s.result = {
        kind: 'wrongbook',
        correctCount: correctCount,
        total: s.ids.length,
        mastered: s.mastered,
        xpSummary: s.xpSummary
      };
      playSound('complete');
    }
  }

  function handleQNext() {
    var s = app.session;
    if (!s || !s.feedback || s.result) return;
    if (s.index < s.ids.length - 1) {
      s.index += 1;
      s.current = emptyCurrent();
      s.feedback = null;
      playSound('click');
      render({ focus: '[data-action="q-option"], [data-action="order-item"], [data-match]' });
    } else {
      finalizeSession();
      render();
    }
  }

  function handleRetrySession(el) {
    var kind = el.getAttribute('data-kind');
    var levelId = el.getAttribute('data-level');
    if (kind === 'wrongbook') {
      app.session = null;
      render();
      return;
    }
    var level = LEVEL_BY_ID[levelId];
    if (!level) return;
    var opt = level.optional || {};
    var ids = (kind === 'quiz' ? (opt.quizQuestionIds || []) : (opt.practiceQuestionIds || [])).filter(function (id) {
      return !!QUESTION_BY_ID[id];
    });
    if (!ids.length) { toast('这一关暂时没有可做的题', 'info'); return; }
    startSession(kind, levelId, ids);
    playSound('click');
    render({ focus: '[data-action="q-option"], [data-action="order-item"], [data-match]' });
  }

  function handleDailyOption(el) {
    var theater = Engine.getTodayTheater(app.progress, THEATERS, now());
    if (!theater) return;
    var optionId = el.getAttribute('data-option');
    var res = Engine.applyDailyTheater(app.progress, theater, optionId, now(), BADGES);
    if (!res.ok) { toast(reasonText(res.reason), 'error'); return; }
    save();
    handleResult(res, { silentXp: true });
    if (res.newBadges && res.newBadges.length) {
      /* 勋章弹窗会播放 badge 音效 */
    } else if (res.cardUnlocked) {
      playSound('unlock');
      toast('解锁知识卡：' + cardTitle(theater.cardId), 'info');
    } else if (res.option.quality === 'best') {
      playSound('correct');
    } else if (res.option.quality === 'risky') {
      playSound('wrong');
    } else {
      playSound('select');
    }
    render({ focus: '[data-action="open-card"]' });
  }

  /* ---------------- 事件委托 ---------------- */

  function onClick(e) {
    var target = e.target;
    if (!target || !target.closest) return;
    var el = target.closest('[data-action]');
    if (!el) return;
    if (el.disabled) return;
    var action = el.getAttribute('data-action');

    switch (action) {
      case 'modal-overlay':
        if (e.target === el) closeModal();
        break;
      case 'modal-close':
        closeModal();
        break;
      case 'toggle-sound':
        handleToggleSound();
        break;
      case 'replay-story':
        handleReplayStory();
        break;
      case 'set-story-speed':
        handleSetStorySpeed(el);
        break;
      case 'toggle-story-voice':
        handleToggleStoryVoice();
        break;
      case 'toggle-unlock-all':
        handleToggleUnlockAll();
        break;
      case 'reset-progress':
        openResetModal();
        break;
      case 'reset-confirm':
        handleResetConfirm();
        break;
      case 'select-atlas-filter':
        app.atlasFilter = el.getAttribute('data-filter') || 'all';
        playSound('click');
        render({ keepScroll: true });
        break;
      case 'open-card':
        openCardModal(el.getAttribute('data-card'));
        break;
      case 'open-wrongbook-schedule':
        openScheduleModal();
        break;
      case 'advance-story':
        handleAdvanceStory(el);
        break;
      case 'play-option':
        handlePlayOption(el);
        break;
      case 'play-continue':
        handlePlayContinue();
        break;
      case 'order-type':
        handleOrderType(el);
        break;
      case 'submit-order':
        handleSubmitOrder(el);
        break;
      case 'visit-hotspot':
        handleVisitHotspot(el);
        break;
      case 'finish-explore':
        handleFinishExplore(el);
        break;
      case 'review-complete':
        handleReviewComplete(el);
        break;
      case 'q-option':
        handleQOption(el);
        break;
      case 'order-item':
        handleOrderItem(el);
        break;
      case 'q-submit':
        handleQSubmit();
        break;
      case 'q-next':
        handleQNext();
        break;
      case 'retry-session':
        handleRetrySession(el);
        break;
      case 'daily-option':
        handleDailyOption(el);
        break;
      default:
        break;
    }
  }

  function onChange(e) {
    var el = e.target;
    if (!el || el.tagName !== 'SELECT' || !el.hasAttribute('data-match')) return;
    var s = app.session;
    if (!s || s.feedback || s.result) return;
    var leftId = el.getAttribute('data-match');
    var val = el.value;
    if (!s.current.match) s.current.match = {};
    if (!val) delete s.current.match[leftId];
    else s.current.match[leftId] = val;
    playSound('select');
  }

  function onKeyDown(e) {
    if ((e.key === 'Escape' || e.key === 'Esc') && app.modal) {
      e.preventDefault();
      closeModal();
    }
  }

  function onInput(e) {
    var el = e.target;
    if (!el || !el.getAttribute || !el.hasAttribute('data-order-field')) return;
    var f = app.orderForm;
    if (!f) return;
    f[el.getAttribute('data-order-field')] = el.value;
    if (f.error) {
      f.error = null;
      var box = doc.getElementById('order-error');
      if (box) { box.hidden = true; box.innerHTML = ''; }
    }
    var est = doc.getElementById('order-estimate');
    if (est) est.textContent = orderEstimateText();
  }

  /* ---------------- 启动 ---------------- */

  function boot() {
    if (!Util || !Engine || !Store || !Ill || !BadgesCore || !WrongBook) return;
    app.storage = Store.getStorage();
    var loaded = Store.load(app.storage, now());
    app.progress = loaded.progress;
    app.loaded = loaded.loaded;
    app.reset = loaded.reset;
    var sync = Engine.syncDaily(app.progress, now(), THEATERS);
    save();

    if (soundBtn) soundBtn.addEventListener('click', handleToggleSound);
    doc.addEventListener('click', onClick);
    doc.addEventListener('change', onChange);
    doc.addEventListener('input', onInput);
    doc.addEventListener('keydown', onKeyDown);
    root.addEventListener('hashchange', onHashChange);

    render();

    if (app.reset) {
      toast('存档版本不兼容，已重新开始', 'info');
    } else if (sync.patchGained > 0) {
      toast('新的一周：获得 1 张补签卡（最多持有 ' + (Streak ? Streak.MAX_PATCH_CARDS : 2) + ' 张）', 'info');
    }
  }

  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', boot);
  else boot();
})(typeof globalThis !== 'undefined' ? globalThis : this);
