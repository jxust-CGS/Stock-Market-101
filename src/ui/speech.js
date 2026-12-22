/* 语音播报：使用浏览器内置 Web Speech API（speechSynthesis），不依赖外部服务。
 * 支持度取决于浏览器与系统语音包；不可用时调用方应退回纯定时播放。 */
(function (root) {
  'use strict';

  var BASE_RATE = 0.95;
  var SPEAKER_PITCH = { '旁白': 0.9, '小周': 1.16, '阿杰': 1.0, '王姐': 1.07 };
  var voices = [];
  var chosen = null;

  function synth() {
    return root.speechSynthesis && root.SpeechSynthesisUtterance ? root.speechSynthesis : null;
  }

  function supported() {
    return !!synth();
  }

  function clamp(n, lo, hi) {
    return Math.max(lo, Math.min(hi, n));
  }

  /* 5 档倍率 → speechSynthesis rate（0.5–2.0），与画面节奏共用同一倍率 */
  function rateFor(factor) {
    var f = typeof factor === 'number' && isFinite(factor) && factor > 0 ? factor : 1;
    return Math.round(clamp(BASE_RATE * f, 0.5, 2) * 100 + 1e-6) / 100;
  }

  function pitchFor(speaker) {
    return SPEAKER_PITCH[speaker] || SPEAKER_PITCH['旁白'];
  }

  function pickVoice(list) {
    if (!list || !list.length) return null;
    var zh = list.filter(function (v) { return /^zh/i.test(v.lang || ''); });
    if (!zh.length) zh = list;
    var prefer = ['Xiaoxiao', 'Xiaoyi', 'Yunxi', 'Yunjian', 'Huihui', 'Yaoyao', 'Kangkang',
      'Google 普通话', 'Google 國語', 'Ting-Ting', 'Mei-Jia', 'Sin-ji'];
    for (var i = 0; i < prefer.length; i++) {
      for (var j = 0; j < zh.length; j++) {
        if (String(zh[j].name || '').indexOf(prefer[i]) !== -1) return zh[j];
      }
    }
    var local = zh.filter(function (v) { return v.localService; });
    return local[0] || zh[0] || null;
  }

  function refreshVoices() {
    var s = synth();
    voices = [];
    if (s) {
      try { voices = s.getVoices() || []; } catch (e) { voices = []; }
    }
    chosen = pickVoice(voices);
  }

  if (supported()) {
    try {
      synth().addEventListener('voiceschanged', refreshVoices);
    } catch (e) {
      try { synth().onvoiceschanged = refreshVoices; } catch (e2) { /* ignore */ }
    }
    refreshVoices();
  }

  function cancel() {
    var s = synth();
    if (!s) return;
    try { s.cancel(); } catch (e) { /* ignore */ }
  }

  /* 朗读一句；成功交给队列返回 true。结束/失败通过 onend(result) 通知调用方。 */
  function speak(opts) {
    var s = synth();
    if (!s) return false;
    opts = opts || {};
    var text = String(opts.text || '').replace(/\s+/g, ' ').trim();
    if (!text) return false;
    var u;
    try {
      u = new root.SpeechSynthesisUtterance(text);
    } catch (e) {
      return false;
    }
    u.lang = 'zh-CN';
    u.rate = rateFor(opts.factor);
    u.pitch = pitchFor(opts.speaker);
    u.volume = 1;
    var voice = chosen || pickVoice(voices);
    if (voice) u.voice = voice;
    u.onend = function () {
      if (typeof opts.onend === 'function') opts.onend('end');
    };
    u.onerror = function (ev) {
      if (typeof opts.onerror === 'function') opts.onerror((ev && ev.error) || 'error');
    };
    try {
      s.speak(u);
      return true;
    } catch (e) {
      return false;
    }
  }

  root.VillageSpeech = {
    supported: supported,
    speak: speak,
    cancel: cancel,
    rateFor: rateFor,
    pitchFor: pitchFor,
    voiceName: function () { return chosen ? chosen.name : null; }
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
