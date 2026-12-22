/* 股市新手村 · localStorage 进度封装（带 version 校验；容量/隐私模式失败不抛异常）
 * 依赖引擎做结构规范化；不依赖真实时钟（now 由调用方注入）。
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../core/engine.js'));
  } else {
    root.VillageStore = factory(root.VillageEngine);
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Engine) {
  'use strict';

  var STORAGE_KEY = 'stock-village-progress';

  function createMemoryStorage() {
    var data = {};
    return {
      getItem: function (k) {
        return Object.prototype.hasOwnProperty.call(data, k) ? data[k] : null;
      },
      setItem: function (k, v) { data[k] = String(v); },
      removeItem: function (k) { delete data[k]; }
    };
  }

  function getStorage() {
    try {
      if (typeof localStorage !== 'undefined' && localStorage) return localStorage;
    } catch (e) {
      /* 隐私模式等场景访问 localStorage 可能抛错 */
    }
    return createMemoryStorage();
  }

  /**
   * 读取存档。返回 { progress, loaded, reset }：
   * - 无存档 → 新进度，loaded=false
   * - 解析失败 / version 不符 → 新进度，reset=true（旧结构无法安全迁移）
   */
  function load(storage, now) {
    var s = storage || getStorage();
    var raw = null;
    try {
      raw = s.getItem(STORAGE_KEY);
    } catch (e) {
      raw = null;
    }
    if (!raw) {
      return { progress: Engine.defaultProgress(now), loaded: false, reset: false };
    }
    var parsed = null;
    try {
      parsed = JSON.parse(raw);
    } catch (e) {
      parsed = null;
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || parsed.version !== Engine.VERSION) {
      return { progress: Engine.defaultProgress(now), loaded: false, reset: true };
    }
    return { progress: Engine.ensureProgress(parsed, now), loaded: true, reset: false };
  }

  function save(storage, progress) {
    var s = storage || getStorage();
    try {
      s.setItem(STORAGE_KEY, JSON.stringify(progress));
      return true;
    } catch (e) {
      return false;
    }
  }

  function clear(storage) {
    var s = storage || getStorage();
    try {
      s.removeItem(STORAGE_KEY);
      return true;
    } catch (e) {
      return false;
    }
  }

  return {
    STORAGE_KEY: STORAGE_KEY,
    createMemoryStorage: createMemoryStorage,
    getStorage: getStorage,
    load: load,
    save: save,
    clear: clear
  };
});
