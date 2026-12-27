/**
 * Shared per-brand decode counter with Solari-style split-flap scoreboard UI.
 * Loads global counts via GET /api/save-query.js?brand=… (Supabase decoder_queries)
 * and persists successful decodes via POST /api/save-query.js.
 * Homepage uses GET ?brand=all for a unified multi-brand scoreboard.
 *
 * Works in the browser (window.DecodeCounter) and in Node tests (module.exports).
 */
'use strict';

var VALID_BRANDS = Object.freeze(['parker', 'htms', 'technetics', 'garlock', 'trelleborg', 'eaton', 'jetseal']);
var MIN_FLAP_DIGITS = 4;
var FLIP_MS = 420;
/** @deprecated Time-window dedup removed; per-user (brand, PN) dedup uses localStorage. */
var DEDUP_MS = 0;
var RECORDED_STORAGE_KEY = 'metalseal_recorded_decodes_v1';
var RECORDED_MAX_ENTRIES = 500;
var STYLE_ID = 'decode-counter-flap-styles';

/** In-memory fallback when localStorage is unavailable (private mode / Node). */
var memoryRecordedFallback = null;

var BRAND_SCOREBOARD = Object.freeze([
  { id: 'parker', label: 'Parker', accent: '#fdb913', href: '/parker' },
  { id: 'htms', label: 'HTMS', accent: '#005ca9', href: '/htms' },
  { id: 'technetics', label: 'Technetics', accent: '#e31b23', href: '/technetics' },
  { id: 'garlock', label: 'Garlock', accent: '#059669', href: '/garlock' },
  { id: 'trelleborg', label: 'Trelleborg', accent: '#1d4ed8', href: '/trelleborg' },
  { id: 'eaton', label: 'Eaton', accent: '#0066b3', href: '/eaton' },
  { id: 'jetseal', label: 'JETSEAL', accent: '#4b5563', href: '/jetseal' }
]);

var HOME_I18N = Object.freeze({
  en: {
    liveDecodes: 'LIVE DECODES',
    liveSubtitle: "Part numbers we've decoded so far",
    total: 'TOTAL'
  },
  zh: {
    liveDecodes: '实时解码',
    liveSubtitle: '我们已解码的料号累计',
    total: '合计'
  },
  ru: {
    liveDecodes: 'ДЕКОДИРОВАНИЯ',
    liveSubtitle: 'Номера деталей, которые мы уже расшифровали',
    total: 'ИТОГО'
  },
  fr: {
    liveDecodes: 'DÉCODAGES LIVE',
    liveSubtitle: 'Numéros de pièces déjà décodés',
    total: 'TOTAL'
  },
  es: {
    liveDecodes: 'DECODIFICACIONES',
    liveSubtitle: 'Números de pieza que hemos decodificado',
    total: 'TOTAL'
  }
});

function normalizeBrand(brand) {
  var b = String(brand || '').toLowerCase().trim();
  return VALID_BRANDS.indexOf(b) !== -1 ? b : null;
}

/**
 * Normalize a part number for per-user decode deduplication.
 */
function normalizePartNumber(partNumber) {
  return String(partNumber || '').toUpperCase().trim();
}

/**
 * Stable storage key for a (brand, part_number) pair.
 */
function recordedDecodeKey(brand, partNumber) {
  var b = normalizeBrand(brand) || String(brand || '').toLowerCase().trim();
  var pn = normalizePartNumber(partNumber);
  if (!b || !pn) return null;
  return b + ':' + pn;
}

function defaultStorage() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage) {
      var probe = '__ms_dc_probe__';
      localStorage.setItem(probe, '1');
      localStorage.removeItem(probe);
      return localStorage;
    }
  } catch (e) {
    // QuotaExceeded / SecurityError / private mode
  }
  return null;
}

/**
 * Persistent per-browser set of recorded `"brand:PN"` keys.
 * Backed by localStorage when available; otherwise an in-memory Set.
 * Caps at RECORDED_MAX_ENTRIES (drops oldest).
 */
function createRecordedDecodeStore(options) {
  var opts = options || {};
  var storageKey = opts.storageKey || RECORDED_STORAGE_KEY;
  var maxEntries = typeof opts.maxEntries === 'number' && opts.maxEntries > 0
    ? opts.maxEntries
    : RECORDED_MAX_ENTRIES;
  var storage = opts.storage === undefined ? defaultStorage() : opts.storage;
  var memoryOnly = !storage;

  if (memoryOnly && !memoryRecordedFallback) {
    memoryRecordedFallback = [];
  }

  function readList() {
    if (memoryOnly) {
      return memoryRecordedFallback.slice();
    }
    try {
      var raw = storage.getItem(storageKey);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(function (k) { return typeof k === 'string' && k.indexOf(':') > 0; });
    } catch (e) {
      return [];
    }
  }

  function writeList(list) {
    var trimmed = list.slice(-maxEntries);
    if (memoryOnly) {
      memoryRecordedFallback = trimmed;
      return;
    }
    try {
      storage.setItem(storageKey, JSON.stringify(trimmed));
    } catch (e) {
      // Fall back to process-local memory for the rest of this session.
      memoryOnly = true;
      if (!memoryRecordedFallback) memoryRecordedFallback = [];
      memoryRecordedFallback = trimmed;
    }
  }

  function has(key) {
    if (!key) return false;
    return readList().indexOf(key) !== -1;
  }

  function add(key) {
    if (!key) return false;
    var list = readList();
    if (list.indexOf(key) !== -1) return false;
    list.push(key);
    writeList(list);
    return true;
  }

  function size() {
    return readList().length;
  }

  function clear() {
    writeList([]);
  }

  return {
    has: has,
    add: add,
    size: size,
    clear: clear,
    storageKey: storageKey,
    maxEntries: maxEntries,
    usesMemory: function () { return memoryOnly; }
  };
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

/**
 * Zero-pad integer counts for split-flap tiles (min 4 digits, expands for 5+).
 */
function formatFlapDigits(n, minDigits) {
  var min = typeof minDigits === 'number' && minDigits > 0 ? minDigits : MIN_FLAP_DIGITS;
  if (n === null || n === undefined || n === '') return null;
  var num = Number(n);
  if (!Number.isFinite(num) || num < 0) return null;
  var whole = Math.floor(num);
  var s = String(whole);
  while (s.length < min) s = '0' + s;
  return s;
}

/**
 * Diff two padded digit strings for flip transitions.
 * Shorter strings are left-padded with '0' to the longer length (min 4).
 */
function flapDigitTransitions(fromDigits, toDigits, minDigits) {
  var min = typeof minDigits === 'number' && minDigits > 0 ? minDigits : MIN_FLAP_DIGITS;
  var a = fromDigits == null ? '' : String(fromDigits);
  var b = toDigits == null ? '' : String(toDigits);
  var len = Math.max(a.length, b.length, min);
  while (a.length < len) a = '0' + a;
  while (b.length < len) b = '0' + b;
  var out = [];
  for (var i = 0; i < len; i++) {
    out.push({
      from: a.charAt(i),
      to: b.charAt(i),
      changed: a.charAt(i) !== b.charAt(i)
    });
  }
  return out;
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

function parseAllCountsResponse(payload) {
  if (!payload || typeof payload !== 'object' || !payload.counts || typeof payload.counts !== 'object') {
    return null;
  }
  var counts = {};
  var total = 0;
  var any = false;
  for (var i = 0; i < VALID_BRANDS.length; i++) {
    var brand = VALID_BRANDS[i];
    var raw = payload.counts[brand];
    var n = null;
    if (typeof raw === 'number' && Number.isFinite(raw)) n = Math.max(0, Math.floor(raw));
    else if (typeof raw === 'string' && raw.trim() !== '') {
      var parsed = Number(raw);
      if (Number.isFinite(parsed)) n = Math.max(0, Math.floor(parsed));
    }
    counts[brand] = n;
    if (n !== null) {
      any = true;
      total += n;
    }
  }
  if (!any) return null;
  var declared = payload.total;
  if (typeof declared === 'number' && Number.isFinite(declared)) {
    total = Math.max(0, Math.floor(declared));
  }
  return { counts: counts, total: total, source: payload.source || null };
}

function prefersReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (e) {
    return false;
  }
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
  var lastRecordedPN = null;
  var recordedStore = opts.recordedStore || createRecordedDecodeStore({
    storage: opts.storage,
    storageKey: opts.storageKey,
    maxEntries: opts.maxEntries
  });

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

  /**
   * Per-user permanent dedup for (brand, PN): skip POST/counter bump if this
   * browser already recorded the same normalized part number for this brand
   * (localStorage-backed; survives reload / A→B→A).
   */
  function shouldRecordDecode(partNumber) {
    var key = recordedDecodeKey(brand, partNumber);
    if (!key) return false;
    return !recordedStore.has(key);
  }

  function markRecorded(partNumber) {
    var key = recordedDecodeKey(brand, partNumber);
    if (!key) return null;
    recordedStore.add(key);
    lastRecordedPN = normalizePartNumber(partNumber);
    return key;
  }

  function getLastRecordedPN() {
    return lastRecordedPN;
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

    if (!shouldRecordDecode(pn)) {
      return { recorded: false, reason: 'dedup', count: count };
    }
    markRecorded(pn);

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
    shouldRecordDecode: shouldRecordDecode,
    markRecorded: markRecorded,
    getLastRecordedPN: getLastRecordedPN,
    recordedStore: recordedStore,
    getCount: getCount,
    setCount: setCount,
    bumpLocal: bumpLocal,
    formatCount: function (n, locale) {
      return formatCount(n === undefined ? count : n, locale);
    },
    formatFlapDigits: function (n, minDigits) {
      return formatFlapDigits(n === undefined ? count : n, minDigits);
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

function ensureStyles() {
  if (typeof document === 'undefined') return;
  var existing = document.getElementById(STYLE_ID);
  var style = existing || document.createElement('style');
  style.id = STYLE_ID;
  /*
   * Split-flap halves use an explicit tile height H (--sf-h):
   *   .sf-digit { height: H }
   *   .sf-half / .sf-flap { height: H/2; overflow:hidden }
   *   .sf-char { height: H; line-height: H; text-align:center }
   * Top window:  char at top:0          → exact top 50% of glyph
   * Bottom window: char at top: -H/2    → exact bottom 50% of glyph
   * Digit vertical center lands on the hinge seam.
   */
  style.textContent = [
    /* Brushed metallic gray / machined steel scoreboard — contrasts cleanly on white pages */
    '.decode-counter{text-align:center;margin:0 0 20px;font-size:0.85em;color:#334155;letter-spacing:0.01em;}',
    '.decode-counter[hidden]{display:none!important;}',
    '.decode-counter-board{display:inline-flex;align-items:center;gap:10px;padding:8px 12px;border-radius:10px;',
    'background:linear-gradient(180deg,#e4e8ef 0%,#d5dce6 52%,#c9d2df 100%);',
    'border:1px solid #aeb8c7;',
    'box-shadow:inset 0 1px 0 rgba(255,255,255,0.75),0 4px 14px rgba(15,23,42,0.08);',
    'max-width:100%;}',
    '.decode-counter-live{width:7px;height:7px;border-radius:50%;background:#10b981;box-shadow:0 0 0 0 rgba(16,185,129,0.45);',
    'flex:0 0 auto;animation:dc-live-pulse 1.6s ease-out infinite;}',
    '@keyframes dc-live-pulse{0%{box-shadow:0 0 0 0 rgba(16,185,129,0.45);}70%{box-shadow:0 0 0 8px rgba(16,185,129,0);}100%{box-shadow:0 0 0 0 rgba(16,185,129,0);}}',
    '.decode-counter-label{color:#1e293b;font-size:0.92em;white-space:nowrap;font-weight:600;}',
    '.decode-counter-value,.sf-digits{display:inline-flex;align-items:center;gap:3px;margin:0;',
    'font-variant-numeric:tabular-nums;line-height:1;}',

    /* Decoder-page tile size: H=36px — keep fixed H / top:calc(H/-2) alignment */
    '.sf-digit{--sf-h:36px;--sf-w:26px;--sf-font:1.35rem;',
    'position:relative;width:var(--sf-w);height:var(--sf-h);perspective:240px;flex:0 0 auto;',
    'font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,"Liberation Mono","Courier New",monospace;',
    'font-size:var(--sf-font);color:#f8fafc;border-radius:3px;background:#3d4756;',
    'box-shadow:inset 0 0 0 1px #2a3340,inset 0 1px 0 rgba(255,255,255,0.18),0 1px 3px rgba(15,23,42,0.28);overflow:hidden;}',
    '.sf-digit::before,.sf-digit::after{content:"";position:absolute;top:50%;width:3px;height:7px;margin-top:-3.5px;',
    'background:#9aa5b5;z-index:5;border-radius:1px;box-shadow:0 0 0 1px rgba(15,23,42,0.25);}',
    '.sf-digit::before{left:-1px;}.sf-digit::after{right:-1px;}',

    '.sf-half,.sf-flap{position:absolute;left:0;width:100%;height:50%;overflow:hidden;}',
    '.sf-top{top:0;z-index:1;background:linear-gradient(180deg,#4e5968 0%,#3d4756 100%);',
    'box-shadow:inset 0 1px 0 rgba(255,255,255,0.22);}',
    '.sf-bottom{top:50%;z-index:1;background:linear-gradient(180deg,#36404e 0%,#455060 100%);',
    'box-shadow:inset 0 -1px 0 rgba(15,23,42,0.35);}',

    /* Full-height glyph (H) inside a half-height (H/2) clipping window */
    '.sf-char{position:absolute;left:0;top:0;width:100%;height:var(--sf-h);',
    'line-height:var(--sf-h);text-align:center;font-weight:700;letter-spacing:0;color:#f8fafc;',
    'display:block;text-shadow:0 1px 0 rgba(15,23,42,0.35);}',
    '.sf-top .sf-char,.sf-flap-top .sf-char{top:0;}',
    '.sf-bottom .sf-char,.sf-flap-bottom .sf-char{top:calc(var(--sf-h) / -2);}',

    '.sf-seam{position:absolute;left:0;right:0;top:50%;height:1px;margin-top:-0.5px;',
    'background:rgba(15,23,42,0.55);z-index:4;pointer-events:none;',
    'box-shadow:0 1px 0 rgba(255,255,255,0.14);}',

    '.sf-flap{backface-visibility:hidden;transform-style:preserve-3d;z-index:3;}',
    '.sf-flap-top{top:0;transform-origin:center bottom;border-bottom:1px solid rgba(15,23,42,0.55);',
    'background:linear-gradient(180deg,#4e5968 0%,#3d4756 100%);}',
    '.sf-flap-bottom{top:50%;transform-origin:center top;transform:rotateX(90deg);',
    'background:linear-gradient(180deg,#36404e 0%,#455060 100%);}',
    '.sf-digit.is-flipping .sf-flap-top{animation:sf-flip-top ' + FLIP_MS + 'ms ease-in forwards;}',
    '.sf-digit.is-flipping .sf-flap-bottom{animation:sf-flip-bottom ' + FLIP_MS + 'ms ease-out forwards;}',
    '@keyframes sf-flip-top{0%{transform:rotateX(0deg);}100%{transform:rotateX(-90deg);}}',
    '@keyframes sf-flip-bottom{0%{transform:rotateX(90deg);}100%{transform:rotateX(0deg);}}',
    '@media (prefers-reduced-motion:reduce){',
    '.decode-counter-live{animation:none;}.sf-digit.is-flipping .sf-flap-top,.sf-digit.is-flipping .sf-flap-bottom{animation:none;transform:none;}',
    '}',

    /* Homepage unified scoreboard — brushed metal card; tile H=28px; total H=24px */
    '.brand-scoreboard{margin:0 0 28px;padding:14px 16px;border-radius:12px;',
    'background:linear-gradient(180deg,#e4e8ef 0%,#d5dce6 52%,#c9d2df 100%);',
    'border:1px solid #aeb8c7;',
    'box-shadow:inset 0 1px 0 rgba(255,255,255,0.75),0 4px 14px rgba(15,23,42,0.08);color:#1e293b;}',
    '.brand-scoreboard[hidden]{display:none!important;}',
    '.brand-scoreboard .sf-digit{--sf-h:28px;--sf-w:20px;--sf-font:1.05rem;}',
    '.brand-scoreboard-header{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;flex-wrap:wrap;}',
    '.brand-scoreboard-title{display:inline-flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;max-width:100%;}',
    '.brand-scoreboard-heading{display:inline-flex;align-items:center;gap:8px;font-size:0.78rem;font-weight:700;',
    'letter-spacing:0.12em;text-transform:uppercase;color:#1e293b;white-space:nowrap;}',
    '.brand-scoreboard-subtitle{font-size:12.5px;font-weight:500;line-height:1.35;color:#334155;',
    'letter-spacing:0;text-transform:none;max-width:100%;}',
    '.brand-scoreboard-total{display:inline-flex;align-items:center;gap:8px;font-size:0.78rem;color:#334155;font-weight:600;}',
    '.brand-scoreboard-total .sf-digit{--sf-h:24px;--sf-w:17px;--sf-font:0.92rem;}',
    /* 7 brands: tablet 3-col / 4+3, desktop auto-fit */
    '.brand-scoreboard-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;}',
    '@media (min-width:900px){.brand-scoreboard-grid{grid-template-columns:repeat(4,minmax(0,1fr));}}',
    '@media (min-width:1200px){.brand-scoreboard-grid{grid-template-columns:repeat(7,minmax(0,1fr));}}',
    '.brand-score-cell{display:flex;flex-direction:column;align-items:center;gap:8px;padding:10px 8px;border-radius:8px;',
    'text-decoration:none;color:inherit;',
    'background:linear-gradient(180deg,#eef1f6 0%,#dfe5ee 100%);border:1px solid #b8c2d0;',
    'box-shadow:inset 0 1px 0 rgba(255,255,255,0.7);',
    'transition:transform 0.2s ease,background 0.2s ease,border-color 0.2s ease,box-shadow 0.2s ease;min-width:0;}',
    '.brand-score-cell:hover{transform:translateY(-2px);',
    'background:linear-gradient(180deg,#f3f5f9 0%,#d5dde8 100%);border-color:#a7b3c4;',
    'box-shadow:inset 0 1px 0 rgba(255,255,255,0.85),0 4px 10px rgba(15,23,42,0.08);}',
    '.brand-score-name{font-size:0.78rem;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;color:#1e293b;',
    'white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%;',
    'border-bottom:2px solid var(--brand-accent,#888);padding-bottom:2px;}',
    '@media (max-width:560px){',
    '.brand-scoreboard{padding:12px;margin-bottom:20px;}',
    '.brand-scoreboard-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;}',
    '.brand-scoreboard .sf-digit,.brand-scoreboard-total .sf-digit{--sf-h:24px;--sf-w:17px;--sf-font:0.92rem;}',
    '.decode-counter-board{gap:8px;padding:7px 10px;}',
    '.decode-counter-label{font-size:0.82em;}',
    '.decode-counter .sf-digit{--sf-h:30px;--sf-w:22px;--sf-font:1.15rem;}',
    '}'
  ].join('');
  if (!existing) document.head.appendChild(style);
}

function createDigitEl(digit) {
  var el = document.createElement('span');
  el.className = 'sf-digit';
  el.setAttribute('data-digit', digit);
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML =
    '<span class="sf-half sf-top"><span class="sf-char">' + digit + '</span></span>' +
    '<span class="sf-half sf-bottom"><span class="sf-char">' + digit + '</span></span>' +
    '<span class="sf-seam" aria-hidden="true"></span>';
  return el;
}

function setDigitStatic(digitEl, digit) {
  digitEl.setAttribute('data-digit', digit);
  var chars = digitEl.querySelectorAll('.sf-char');
  for (var i = 0; i < chars.length; i++) chars[i].textContent = digit;
  var flaps = digitEl.querySelectorAll('.sf-flap');
  for (var j = 0; j < flaps.length; j++) {
    if (flaps[j].parentNode) flaps[j].parentNode.removeChild(flaps[j]);
  }
  digitEl.classList.remove('is-flipping');
}

function flipDigit(digitEl, nextDigit) {
  var prev = digitEl.getAttribute('data-digit') || '0';
  if (prev === nextDigit) {
    setDigitStatic(digitEl, nextDigit);
    return;
  }
  if (prefersReducedMotion()) {
    setDigitStatic(digitEl, nextDigit);
    return;
  }

  // Clear any in-flight flip.
  var oldFlaps = digitEl.querySelectorAll('.sf-flap');
  for (var i = 0; i < oldFlaps.length; i++) {
    if (oldFlaps[i].parentNode) oldFlaps[i].parentNode.removeChild(oldFlaps[i]);
  }

  // Bottom static shows the new digit immediately (revealed by flap).
  var bottomChar = digitEl.querySelector('.sf-bottom .sf-char');
  if (bottomChar) bottomChar.textContent = nextDigit;

  var topFlap = document.createElement('span');
  topFlap.className = 'sf-flap sf-flap-top';
  topFlap.innerHTML = '<span class="sf-char">' + prev + '</span>';

  var bottomFlap = document.createElement('span');
  bottomFlap.className = 'sf-flap sf-flap-bottom';
  bottomFlap.innerHTML = '<span class="sf-char">' + nextDigit + '</span>';

  digitEl.appendChild(topFlap);
  digitEl.appendChild(bottomFlap);
  digitEl.classList.add('is-flipping');
  digitEl.setAttribute('data-digit', nextDigit);

  window.setTimeout(function () {
    setDigitStatic(digitEl, nextDigit);
  }, FLIP_MS + 30);
}

/**
 * Render or update a split-flap digit strip inside `container`.
 * Returns the current digit string shown.
 */
function renderFlapDigits(container, nextCount, options) {
  var opts = options || {};
  var minDigits = opts.minDigits || MIN_FLAP_DIGITS;
  var animate = opts.animate !== false;
  var next = formatFlapDigits(nextCount, minDigits);
  if (!container || next === null) return null;

  var prev = container.getAttribute('data-flap-value');
  container.setAttribute('aria-label', String(nextCount));
  var transitions = flapDigitTransitions(prev == null ? null : prev, next, minDigits);

  // Rebuild digit nodes when length changes.
  var digits = container.querySelectorAll('.sf-digit');
  if (digits.length !== transitions.length) {
    container.textContent = '';
    container.classList.add('sf-digits');
    for (var i = 0; i < transitions.length; i++) {
      container.appendChild(createDigitEl(transitions[i].from));
    }
    digits = container.querySelectorAll('.sf-digit');
  }

  for (var d = 0; d < transitions.length; d++) {
    var t = transitions[d];
    var el = digits[d];
    if (!el) continue;
    if (!animate || prev == null || !t.changed) {
      setDigitStatic(el, t.to);
    } else {
      flipDigit(el, t.to);
    }
  }

  container.setAttribute('data-flap-value', next);
  container.setAttribute('aria-label', String(Math.floor(Number(nextCount))));
  return next;
}

function mount(options) {
  var opts = options || {};
  ensureStyles();

  var root = resolveEl(opts.root);
  var valueEl = resolveEl(opts.valueEl, root ? root.querySelector('.decode-counter-value') : null);

  // Upgrade plain markup into scoreboard housing if needed.
  if (root && !root.querySelector('.decode-counter-board')) {
    var labelEl = root.querySelector('[data-i18n="decodeCounterLabel"]') || root.querySelector('.decode-counter-label');
    var existingValue = valueEl;
    var board = document.createElement('div');
    board.className = 'decode-counter-board';

    var live = document.createElement('span');
    live.className = 'decode-counter-live';
    live.setAttribute('aria-hidden', 'true');
    board.appendChild(live);

    if (labelEl) {
      labelEl.classList.add('decode-counter-label');
      board.appendChild(labelEl);
    }

    if (!existingValue) {
      existingValue = document.createElement('div');
      existingValue.className = 'decode-counter-value';
      existingValue.id = 'decodeCounterValue';
    } else {
      // Convert <strong> to a digit host without losing the id.
      if (existingValue.tagName === 'STRONG') {
        var host = document.createElement('div');
        host.className = 'decode-counter-value sf-digits';
        host.id = existingValue.id || 'decodeCounterValue';
        existingValue = host;
      } else {
        existingValue.classList.add('sf-digits');
      }
    }
    board.appendChild(existingValue);
    root.textContent = '';
    root.appendChild(board);
    valueEl = existingValue;
  } else if (valueEl) {
    valueEl.classList.add('sf-digits');
  }

  function hide() {
    if (!root) return;
    root.hidden = true;
    root.setAttribute('aria-hidden', 'true');
  }

  function show(n) {
    if (valueEl) {
      var prev = valueEl.getAttribute('data-flap-value');
      // First paint: animate from 0000 → live count for a scoreboard feel.
      if (prev == null && typeof n === 'number') {
        renderFlapDigits(valueEl, 0, { animate: false });
        // Force a frame so the flip animation can run.
        if (typeof window !== 'undefined' && window.requestAnimationFrame) {
          window.requestAnimationFrame(function () {
            renderFlapDigits(valueEl, n, { animate: true });
          });
        } else {
          renderFlapDigits(valueEl, n, { animate: true });
        }
      } else {
        renderFlapDigits(valueEl, n, { animate: true });
      }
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

function homeLabels(lang) {
  var key = String(lang || 'en').toLowerCase().slice(0, 2);
  return HOME_I18N[key] || HOME_I18N.en;
}

/**
 * Mount the unified multi-brand scoreboard on the homepage.
 */
function mountBrandScoreboard(options) {
  var opts = options || {};
  ensureStyles();

  var root = resolveEl(opts.root);
  if (!root) return null;

  var brands = opts.brands || BRAND_SCOREBOARD;
  var fetchImpl = opts.fetch;
  if (!fetchImpl && typeof fetch !== 'undefined') {
    fetchImpl = fetch.bind(typeof globalThis !== 'undefined' ? globalThis : window);
  }
  var countUrl = opts.countUrl || '/api/save-query.js';
  var lang = opts.lang || (typeof navigator !== 'undefined' && navigator.language) || 'en';
  var labels = homeLabels(lang);

  root.hidden = true;
  root.classList.add('brand-scoreboard');
  root.innerHTML =
    '<div class="brand-scoreboard-header">' +
      '<div class="brand-scoreboard-title">' +
        '<span class="brand-scoreboard-heading">' +
          '<span class="decode-counter-live" aria-hidden="true"></span>' +
          '<span data-scoreboard-label="live">' + labels.liveDecodes + '</span>' +
        '</span>' +
        '<span class="brand-scoreboard-subtitle" data-scoreboard-label="subtitle">' +
          labels.liveSubtitle +
        '</span>' +
      '</div>' +
      '<div class="brand-scoreboard-total">' +
        '<span data-scoreboard-label="total">' + labels.total + '</span>' +
        '<div class="sf-digits" data-scoreboard-total></div>' +
      '</div>' +
    '</div>' +
    '<div class="brand-scoreboard-grid" data-scoreboard-grid></div>';

  var grid = root.querySelector('[data-scoreboard-grid]');
  var totalEl = root.querySelector('[data-scoreboard-total]');
  var cellValueEls = {};

  for (var i = 0; i < brands.length; i++) {
    var b = brands[i];
    var cell = document.createElement('a');
    cell.className = 'brand-score-cell';
    cell.href = b.href;
    cell.style.setProperty('--brand-accent', b.accent);
    cell.setAttribute('data-brand', b.id);
    cell.innerHTML =
      '<span class="brand-score-name">' + b.label + '</span>' +
      '<div class="sf-digits" data-brand-value="' + b.id + '"></div>';
    grid.appendChild(cell);
    cellValueEls[b.id] = cell.querySelector('[data-brand-value]');
  }

  async function load() {
    if (!fetchImpl) return null;
    try {
      var res = await fetchImpl(countUrl + '?brand=all', {
        method: 'GET',
        headers: { Accept: 'application/json' }
      });
      if (!res || !res.ok) return null;
      var data = await res.json();
      var parsed = parseAllCountsResponse(data);
      if (!parsed) return null;

      for (var j = 0; j < brands.length; j++) {
        var id = brands[j].id;
        var n = parsed.counts[id];
        if (n !== null && cellValueEls[id]) {
          renderFlapDigits(cellValueEls[id], 0, { animate: false });
          (function (el, value) {
            if (typeof window !== 'undefined' && window.requestAnimationFrame) {
              window.requestAnimationFrame(function () {
                renderFlapDigits(el, value, { animate: true });
              });
            } else {
              renderFlapDigits(el, value, { animate: true });
            }
          })(cellValueEls[id], n);
        }
      }
      if (totalEl) {
        renderFlapDigits(totalEl, 0, { animate: false });
        if (typeof window !== 'undefined' && window.requestAnimationFrame) {
          window.requestAnimationFrame(function () {
            renderFlapDigits(totalEl, parsed.total, { animate: true });
          });
        } else {
          renderFlapDigits(totalEl, parsed.total, { animate: true });
        }
      }
      root.hidden = false;
      root.setAttribute('aria-hidden', 'false');
      if (typeof opts.onLoad === 'function') opts.onLoad(parsed);
      return parsed;
    } catch (err) {
      if (typeof opts.onError === 'function') opts.onError(err);
      root.hidden = true;
      return null;
    }
  }

  load();
  return { load: load, root: root, brands: brands };
}

var api = {
  VALID_BRANDS: VALID_BRANDS,
  BRAND_SCOREBOARD: BRAND_SCOREBOARD,
  MIN_FLAP_DIGITS: MIN_FLAP_DIGITS,
  FLIP_MS: FLIP_MS,
  DEDUP_MS: DEDUP_MS,
  RECORDED_STORAGE_KEY: RECORDED_STORAGE_KEY,
  RECORDED_MAX_ENTRIES: RECORDED_MAX_ENTRIES,
  normalizeBrand: normalizeBrand,
  normalizePartNumber: normalizePartNumber,
  recordedDecodeKey: recordedDecodeKey,
  createRecordedDecodeStore: createRecordedDecodeStore,
  formatCount: formatCount,
  formatFlapDigits: formatFlapDigits,
  flapDigitTransitions: flapDigitTransitions,
  parseCountResponse: parseCountResponse,
  parseAllCountsResponse: parseAllCountsResponse,
  renderFlapDigits: renderFlapDigits,
  createDecodeCounter: createDecodeCounter,
  mount: mount,
  mountBrandScoreboard: mountBrandScoreboard,
  homeLabels: homeLabels
};

if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
}
if (typeof window !== 'undefined') {
  window.DecodeCounter = api;
}
