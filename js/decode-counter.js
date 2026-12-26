/**
 * Shared per-brand decode counter.
 * Loads global counts via GET /api/save-query.js?brand=… (Supabase decoder_queries)
 * and persists successful decodes via POST /api/save-query.js.
 *
 * Works in the browser (window.DecodeCounter) and in Node tests (module.exports).
 */
'use strict';

var VALID_BRANDS = Object.freeze(['parker', 'htms', 'technetics', 'garlock', 'trelleborg', 'eaton']);
var DEDUP_MS = 800;

function normalizeBrand(brand) {
  var b = String(brand || '').toLowerCase().trim();
  return VALID_BRANDS.indexOf(b) !== -1 ? b : null;
}

function formatCount(n, locale) {
  // Number(null) === 0 in JS — treat null/undefined/blank as unavailable.
  if (n === null || n === undefined || n === '') return '—';
  var num = Number(n);
  if (!Number.isFinite(num) || num < 0) return '—';
  var whole = Math.floor(num);
  try {
    return whole.toLocaleString(locale || undefined);
  } catch (e) {
    return String(whole);
  }
}

function parseCountResponse(payload) {
  if (!payload || typeof payload !== 'object') return null;
  var raw = payload.count;
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return Math.max(0, Math.floor(raw));
  }
  if (typeof raw === 'string' && raw.trim() !== '') {
    var parsed = Number(raw);
    if (Number.isFinite(parsed)) return Math.max(0, Math.floor(parsed));
  }
  return null;
}

function createDecodeCounter(options) {
  var opts = options || {};
  var brand = normalizeBrand(opts.brand);
  if (!brand) {
    throw new Error('Invalid brand for decode counter');
  }

  var fetchImpl = opts.fetch;
  if (!fetchImpl && typeof fetch !== 'undefined') {
    fetchImpl = fetch.bind(typeof globalThis !== 'undefined' ? globalThis : window);
  }

  var countUrl = opts.countUrl || '/api/save-query.js';
  var saveUrl = opts.saveUrl || '/api/save-query.js';
  var getLanguage = typeof opts.getLanguage === 'function' ? opts.getLanguage : function () { return 'en'; };

  var count = null;
  var lastRecordKey = null;
  var lastRecordAt = 0;

  function notify() {
    if (typeof opts.onChange === 'function') {
      opts.onChange(count);
    }
  }

  function getCount() {
    return count;
  }

  function setCount(n) {
    if (typeof n !== 'number' || !Number.isFinite(n)) return;
    count = Math.max(0, Math.floor(n));
    notify();
  }

  function bumpLocal() {
    if (count === null) return false;
    setCount(count + 1);
    return true;
  }

  async function load() {
    if (!fetchImpl) return null;
    try {
      var res = await fetchImpl(countUrl + '?brand=' + encodeURIComponent(brand), {
        method: 'GET',
        headers: { Accept: 'application/json' }
      });
      if (!res || !res.ok) return null;
      var data = await res.json();
      var parsed = parseCountResponse(data);
      if (parsed === null) return null;
      setCount(parsed);
      return parsed;
    } catch (err) {
      if (typeof opts.onError === 'function') opts.onError(err);
      return null;
    }
  }

  async function recordSuccessfulDecode(partNumber, decodedData) {
    var pn = String(partNumber || '').trim();
    if (!pn) {
      return { recorded: false, reason: 'empty', count: count };
    }

    var now = Date.now();
    var key = pn.toUpperCase();
    if (lastRecordKey === key && now - lastRecordAt < DEDUP_MS) {
      return { recorded: false, reason: 'dedup', count: count };
    }
    lastRecordKey = key;
    lastRecordAt = now;

    // Optimistic UI bump only when a real server count was loaded (no fabricated seeds).
    bumpLocal();

    if (!fetchImpl) {
      return { recorded: true, persisted: false, count: count };
    }

    try {
      var res = await fetchImpl(saveUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          part_number: pn,
          decoder_type: brand,
          language: getLanguage() || 'en',
          decoded_data: decodedData == null ? null : decodedData
        })
      });
      var data = null;
      try {
        data = await res.json();
      } catch (parseErr) {
        data = null;
      }
      var serverCount = parseCountResponse(data);
      if (serverCount !== null) setCount(serverCount);
      return {
        recorded: true,
        persisted: !!(data && data.success !== false),
        count: count
      };
    } catch (err) {
      if (typeof opts.onError === 'function') opts.onError(err);
      return { recorded: true, persisted: false, count: count };
    }
  }

  return {
    brand: brand,
    load: load,
    recordSuccessfulDecode: recordSuccessfulDecode,
    getCount: getCount,
    setCount: setCount,
    bumpLocal: bumpLocal,
    formatCount: function (n, locale) {
      return formatCount(n === undefined ? count : n, locale);
    }
  };
}

function resolveEl(ref, fallback) {
  if (!ref) return fallback || null;
  if (typeof ref === 'string') {
    if (typeof document === 'undefined') return null;
    return document.querySelector(ref);
  }
  return ref;
}

function mount(options) {
  var opts = options || {};
  var root = resolveEl(opts.root);
  var valueEl = resolveEl(opts.valueEl, root ? root.querySelector('.decode-counter-value') : null);

  function hide() {
    if (!root) return;
    root.hidden = true;
    root.setAttribute('aria-hidden', 'true');
  }

  function show(n) {
    if (valueEl) {
      valueEl.textContent = formatCount(
        n,
        opts.locale || (typeof opts.getLanguage === 'function' ? opts.getLanguage() : undefined)
      );
    }
    if (root) {
      root.hidden = false;
      root.setAttribute('aria-hidden', 'false');
    }
  }

  hide();

  var counter = createDecodeCounter({
    brand: opts.brand,
    fetch: opts.fetch,
    countUrl: opts.countUrl,
    saveUrl: opts.saveUrl,
    getLanguage: opts.getLanguage,
    onError: opts.onError,
    onChange: function (n) {
      if (n === null || n === undefined) {
        hide();
      } else {
        show(n);
      }
      if (typeof opts.onChange === 'function') opts.onChange(n);
    }
  });

  counter.load();
  return counter;
}

var api = {
  VALID_BRANDS: VALID_BRANDS,
  DEDUP_MS: DEDUP_MS,
  normalizeBrand: normalizeBrand,
  formatCount: formatCount,
  parseCountResponse: parseCountResponse,
  createDecodeCounter: createDecodeCounter,
  mount: mount
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
}
if (typeof window !== 'undefined') {
  window.DecodeCounter = api;
}
