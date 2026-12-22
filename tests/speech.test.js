const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');

const calls = [];
const fakeVoices = [
  { name: 'English Voice', lang: 'en-US', localService: true },
  { name: 'Microsoft Xiaoxiao Online', lang: 'zh-CN', localService: false },
  { name: 'Microsoft Huihui Desktop', lang: 'zh-CN', localService: true }
];
globalThis.SpeechSynthesisUtterance = function (text) {
  this.text = text;
};
globalThis.speechSynthesis = {
  getVoices() { return fakeVoices; },
  addEventListener() {},
  speak(u) { calls.push(u); },
  cancel() { calls.push('cancel'); }
};
require(path.join(__dirname, '..', 'src/ui/speech.js'));
const Speech = globalThis.VillageSpeech;

test('语音模块：5 档速度映射到 0.5–2.0 的语速', () => {
  assert.equal(Speech.rateFor(0.5), 0.5);
  assert.equal(Speech.rateFor(0.75), 0.71);
  assert.equal(Speech.rateFor(1), 0.95);
  assert.equal(Speech.rateFor(1.5), 1.43);
  assert.equal(Speech.rateFor(2), 1.9);
  assert.equal(Speech.rateFor('bad'), 0.95);
});

test('语音模块：角色音高不同，旁白最稳', () => {
  assert.ok(Speech.pitchFor('小周') > Speech.pitchFor('旁白'));
  assert.ok(Speech.pitchFor('阿杰') > Speech.pitchFor('旁白'));
  assert.ok(Speech.pitchFor('王姐') > Speech.pitchFor('旁白'));
  assert.equal(Speech.pitchFor('未知'), Speech.pitchFor('旁白'));
});

test('语音模块：朗读中文台词并选择中文语音', () => {
  assert.equal(Speech.supported(), true);
  let ended = null;
  const ok = Speech.speak({
    text: '  你好，股市新手村  ',
    speaker: '小周',
    factor: 2,
    onend: (r) => { ended = r; }
  });
  assert.equal(ok, true);
  const u = calls[calls.length - 1];
  assert.equal(u.text, '你好，股市新手村');
  assert.equal(u.lang, 'zh-CN');
  assert.equal(u.rate, 1.9);
  assert.equal(u.pitch, Speech.pitchFor('小周'));
  assert.equal(u.voice, fakeVoices[1]);
  u.onend();
  assert.equal(ended, 'end');
});

test('语音模块：空文本不朗读，取消会调用 cancel', () => {
  const before = calls.length;
  assert.equal(Speech.speak({ text: '   ' }), false);
  assert.equal(calls.length, before);
  Speech.cancel();
  assert.equal(calls[calls.length - 1], 'cancel');
});

test('语音模块：onerror 会通知调用方', () => {
  let failed = null;
  Speech.speak({
    text: '测试失败通知',
    speaker: '旁白',
    factor: 1,
    onerror: (r) => { failed = r; }
  });
  const u = calls[calls.length - 1];
  u.onerror({ error: 'synthesis-failed' });
  assert.equal(failed, 'synthesis-failed');
});
