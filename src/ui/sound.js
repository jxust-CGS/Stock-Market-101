/* 股市新手村 · 轻量音效（WebAudio 现场合成，无外部音频文件，可开关）
 * 仅在用户首次交互后创建 AudioContext；不支持或被浏览器拦截时静默跳过。
 */
(function (root) {
  'use strict';

  var ctx = null;

  function getCtx() {
    if (ctx) return ctx;
    try {
      var AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      return ctx;
    } catch (e) {
      return null;
    }
  }

  function tone(ac, freq, start, duration, type, gainValue) {
    var osc = ac.createOscillator();
    var gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime + start);
    gain.gain.setValueAtTime(0.0001, ac.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(gainValue || 0.08, ac.currentTime + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(ac.currentTime + start);
    osc.stop(ac.currentTime + start + duration + 0.02);
  }

  var PRESETS = {
    click: function (ac) { tone(ac, 660, 0, 0.06, 'triangle', 0.05); },
    select: function (ac) { tone(ac, 520, 0, 0.07, 'triangle', 0.05); },
    correct: function (ac) { tone(ac, 660, 0, 0.12, 'sine', 0.07); tone(ac, 880, 0.1, 0.16, 'sine', 0.07); },
    wrong: function (ac) { tone(ac, 220, 0, 0.16, 'sine', 0.06); tone(ac, 180, 0.12, 0.2, 'sine', 0.05); },
    unlock: function (ac) { tone(ac, 700, 0, 0.1, 'triangle', 0.06); tone(ac, 1050, 0.09, 0.16, 'triangle', 0.06); },
    badge: function (ac) { tone(ac, 523, 0, 0.14, 'sine', 0.07); tone(ac, 659, 0.12, 0.14, 'sine', 0.07); tone(ac, 784, 0.24, 0.16, 'sine', 0.08); tone(ac, 1047, 0.38, 0.28, 'sine', 0.08); },
    complete: function (ac) { tone(ac, 523, 0, 0.14, 'triangle', 0.07); tone(ac, 659, 0.13, 0.14, 'triangle', 0.07); tone(ac, 784, 0.26, 0.22, 'triangle', 0.08); },
    patch: function (ac) { tone(ac, 440, 0, 0.1, 'triangle', 0.05); tone(ac, 660, 0.1, 0.14, 'triangle', 0.05); }
  };

  /** 播放一个音效。enabled 为 false 或环境不支持时无操作、不抛错。 */
  function play(name, enabled) {
    if (enabled === false) return false;
    var ac = getCtx();
    if (!ac) return false;
    if (ac.state === 'suspended' && ac.resume) {
      try { ac.resume(); } catch (e) { /* 忽略 */ }
    }
    var preset = PRESETS[name];
    if (!preset) return false;
    try {
      preset(ac);
      return true;
    } catch (e) {
      return false;
    }
  }

  root.VillageSound = {
    play: play,
    names: Object.keys(PRESETS)
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
