/* 股市新手村 · 判分（纯函数，支持 single / multi / boolean / order / match） */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.VillageGrading = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function sortedCopy(arr) {
    return (Array.isArray(arr) ? arr : []).slice().sort();
  }

  function sameArray(a, b) {
    if (a.length !== b.length) return false;
    for (var i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return false;
    }
    return true;
  }

  function sameMap(answer, response) {
    var keys = Object.keys(answer || {});
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (!response || response[k] !== answer[k]) return false;
    }
    return true;
  }

  /**
   * 对一道题作答判分。
   * 未作答（undefined / null）一律判错，不抛异常。
   * 返回 { correct: boolean }。
   */
  function gradeQuestion(question, response) {
    if (!question) return { correct: false };
    if (response === undefined || response === null) return { correct: false };

    switch (question.type) {
      case 'single':
      case 'boolean':
        return { correct: response === question.answer };
      case 'multi':
        if (!Array.isArray(response)) return { correct: false };
        if (response.some(function (x) { return typeof x !== 'string'; })) return { correct: false };
        return { correct: sameArray(sortedCopy(response), sortedCopy(question.answer)) };
      case 'order':
        if (!Array.isArray(response)) return { correct: false };
        return { correct: sameArray(response, question.answer || []) };
      case 'match':
        if (typeof response !== 'object' || Array.isArray(response)) return { correct: false };
        if (Object.keys(response).length !== Object.keys(question.answer || {}).length) {
          return { correct: false };
        }
        return { correct: sameMap(question.answer, response) };
      default:
        return { correct: false };
    }
  }

  return {
    gradeQuestion: gradeQuestion
  };
});
