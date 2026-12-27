/**
 * Unit tests for the shared per-brand decode counter + split-flap scoreboard module.
 */
'use strict';

const assert = require('assert');
const path = require('path');
const DecodeCounter = require(path.join(__dirname, '..', 'js', 'decode-counter.js'));

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    const result = fn();
    if (result && typeof result.then === 'function') {
      return result.then(function () {
        passed += 1;
        console.log('  ✓ ' + name);
      }).catch(function (err) {
        failed += 1;
        console.error('  ✗ ' + name);
        console.error('    ' + err.message);
      });
    }
    passed += 1;
    console.log('  ✓ ' + name);
    return Promise.resolve();
  } catch (err) {
    failed += 1;
    console.error('  ✗ ' + name);
    console.error('    ' + err.message);
    return Promise.resolve();
  }
}

function mockFetchSequence(handlers) {
  var i = 0;
  return function (url, init) {
    var handler = handlers[i++];
    if (!handler) {
      return Promise.reject(new Error('Unexpected fetch: ' + url));
    }
    return Promise.resolve(handler(url, init || {}));
  };
}

function jsonResponse(status, body) {
  return {
    ok: status >= 200 && status < 300,
    status: status,
    json: function () {
      return Promise.resolve(body);
    }
  };
}

function memoryStorage() {
  var map = Object.create(null);
  return {
    getItem: function (k) { return Object.prototype.hasOwnProperty.call(map, k) ? map[k] : null; },
    setItem: function (k, v) { map[k] = String(v); },
    removeItem: function (k) { delete map[k]; }
  };
}

async function run() {
  console.log('Decode counter shared module\n');

  await test('normalizeBrand accepts known slugs and rejects others', function () {
    assert.strictEqual(DecodeCounter.normalizeBrand('Parker'), 'parker');
    assert.strictEqual(DecodeCounter.normalizeBrand('HTMS'), 'htms');
    assert.strictEqual(DecodeCounter.normalizeBrand('technetics'), 'technetics');
    assert.strictEqual(DecodeCounter.normalizeBrand('garlock'), 'garlock');
    assert.strictEqual(DecodeCounter.normalizeBrand('Trelleborg'), 'trelleborg');
    assert.strictEqual(DecodeCounter.normalizeBrand('Eaton'), 'eaton');
    assert.strictEqual(DecodeCounter.normalizeBrand('acme'), null);
    assert.strictEqual(DecodeCounter.normalizeBrand(''), null);
  });

  await test('formatCount formats integers and handles invalid input', function () {
    assert.strictEqual(DecodeCounter.formatCount(0), '0');
    assert.strictEqual(DecodeCounter.formatCount(12), '12');
    assert.strictEqual(DecodeCounter.formatCount(1234, 'en-US'), '1,234');
    assert.strictEqual(DecodeCounter.formatCount(-1), '—');
    assert.strictEqual(DecodeCounter.formatCount(NaN), '—');
    assert.strictEqual(DecodeCounter.formatCount(null), '—');
  });

  await test('formatFlapDigits zero-pads to 4 and expands for 5+', function () {
    assert.strictEqual(DecodeCounter.formatFlapDigits(0), '0000');
    assert.strictEqual(DecodeCounter.formatFlapDigits(42), '0042');
    assert.strictEqual(DecodeCounter.formatFlapDigits(1234), '1234');
    assert.strictEqual(DecodeCounter.formatFlapDigits(12345), '12345');
    assert.strictEqual(DecodeCounter.formatFlapDigits(7, 6), '000007');
    assert.strictEqual(DecodeCounter.formatFlapDigits(null), null);
    assert.strictEqual(DecodeCounter.formatFlapDigits(-3), null);
  });

  await test('flapDigitTransitions marks changed digits and pads length', function () {
    var t = DecodeCounter.flapDigitTransitions('0000', '0042');
    assert.strictEqual(t.length, 4);
    assert.strictEqual(t[0].changed, false);
    assert.strictEqual(t[1].changed, false);
    assert.strictEqual(t[2].from, '0');
    assert.strictEqual(t[2].to, '4');
    assert.strictEqual(t[2].changed, true);
    assert.strictEqual(t[3].from, '0');
    assert.strictEqual(t[3].to, '2');
    assert.strictEqual(t[3].changed, true);

    var expand = DecodeCounter.flapDigitTransitions('9999', '10000');
    assert.strictEqual(expand.length, 5);
    assert.strictEqual(expand[0].from, '0');
    assert.strictEqual(expand[0].to, '1');
    assert.strictEqual(expand[0].changed, true);
  });

  await test('parseCountResponse reads numeric and string counts', function () {
    assert.strictEqual(DecodeCounter.parseCountResponse({ count: 42 }), 42);
    assert.strictEqual(DecodeCounter.parseCountResponse({ count: '7' }), 7);
    assert.strictEqual(DecodeCounter.parseCountResponse({ count: 'nope' }), null);
    assert.strictEqual(DecodeCounter.parseCountResponse({}), null);
    assert.strictEqual(DecodeCounter.parseCountResponse(null), null);
  });

  await test('parseAllCountsResponse sums brand counts for homepage scoreboard', function () {
    var parsed = DecodeCounter.parseAllCountsResponse({
      success: true,
      counts: { parker: 10, htms: '20', technetics: 0, garlock: 5, trelleborg: 15, eaton: 8, jetseal: 3 },
      total: 61,
      source: 'rpc'
    });
    assert.ok(parsed);
    assert.strictEqual(parsed.counts.parker, 10);
    assert.strictEqual(parsed.counts.htms, 20);
    assert.strictEqual(parsed.counts.eaton, 8);
    assert.strictEqual(parsed.counts.jetseal, 3);
    assert.strictEqual(parsed.total, 61);
    assert.strictEqual(parsed.source, 'rpc');
    assert.strictEqual(DecodeCounter.parseAllCountsResponse({}), null);
  });

  await test('BRAND_SCOREBOARD is ordered and data-driven for homepage (7 brands)', function () {
    assert.deepStrictEqual(
      DecodeCounter.BRAND_SCOREBOARD.map(function (b) { return b.id; }),
      ['parker', 'htms', 'technetics', 'garlock', 'trelleborg', 'eaton', 'jetseal']
    );
    DecodeCounter.BRAND_SCOREBOARD.forEach(function (b) {
      assert.ok(b.label);
      assert.ok(b.accent);
      assert.ok(b.href === '/' + b.id);
    });
  });

  await test('homeLabels covers all five project languages', function () {
    assert.strictEqual(DecodeCounter.homeLabels('en').liveDecodes, 'LIVE DECODES');
    assert.strictEqual(
      DecodeCounter.homeLabels('en').liveSubtitle,
      "Part numbers we've decoded so far"
    );
    assert.ok(DecodeCounter.homeLabels('zh').liveDecodes);
    assert.ok(DecodeCounter.homeLabels('zh').liveSubtitle);
    assert.ok(DecodeCounter.homeLabels('ru').total);
    assert.ok(DecodeCounter.homeLabels('ru').liveSubtitle);
    assert.ok(DecodeCounter.homeLabels('fr').liveDecodes);
    assert.ok(DecodeCounter.homeLabels('es').liveSubtitle);
    assert.strictEqual(DecodeCounter.homeLabels('de').liveDecodes, 'LIVE DECODES');
    assert.strictEqual(
      DecodeCounter.homeLabels('de').liveSubtitle,
      "Part numbers we've decoded so far"
    );
  });

  await test('scoreboard subtitle styles stay muted and not all-caps', function () {
    var fs = require('fs');
    var src = fs.readFileSync(path.join(__dirname, '..', 'js', 'decode-counter.js'), 'utf8');
    assert.ok(src.includes('brand-scoreboard-subtitle'), 'missing subtitle class');
    assert.ok(src.includes("Part numbers we've decoded so far"), 'missing English subtitle copy');
    assert.ok(src.includes('color:#334155'), 'missing dark-slate subtitle color for metallic panel');
    assert.ok(src.includes('font-size:12.5px'), 'missing ~12.5px subtitle size');
    assert.ok(src.includes('text-transform:none'), 'subtitle must not inherit all-caps');
  });

  await test('initial count load sets count from API', async function () {
    var changes = [];
    var counter = DecodeCounter.createDecodeCounter({
      brand: 'parker',
      storage: memoryStorage(),
      fetch: mockFetchSequence([
        function () {
          return jsonResponse(200, { success: true, brand: 'parker', count: 17 });
        }
      ]),
      onChange: function (n) {
        changes.push(n);
      }
    });
    var loaded = await counter.load();
    assert.strictEqual(loaded, 17);
    assert.strictEqual(counter.getCount(), 17);
    assert.deepStrictEqual(changes, [17]);
    assert.strictEqual(counter.formatFlapDigits(), '0017');
  });

  await test('+1 increment on valid/successful decode record', async function () {
    var posts = [];
    var counter = DecodeCounter.createDecodeCounter({
      brand: 'htms',
      storage: memoryStorage(),
      getLanguage: function () {
        return 'zh';
      },
      fetch: mockFetchSequence([
        function () {
          return jsonResponse(200, { success: true, count: 10 });
        },
        function (url, init) {
          posts.push({ url: url, body: JSON.parse(init.body) });
          return jsonResponse(200, { success: true, query_id: 99, count: 11 });
        }
      ])
    });
    await counter.load();
    assert.strictEqual(counter.getCount(), 10);
    var result = await counter.recordSuccessfulDecode('CI-009931-3.96M-2/0-1-SN50', { ok: true });
    assert.strictEqual(result.recorded, true);
    assert.strictEqual(result.persisted, true);
    assert.strictEqual(counter.getCount(), 11);
    assert.strictEqual(counter.formatFlapDigits(), '0011');
    assert.strictEqual(posts.length, 1);
    assert.strictEqual(posts[0].body.decoder_type, 'htms');
    assert.strictEqual(posts[0].body.language, 'zh');
    assert.strictEqual(posts[0].body.part_number, 'CI-009931-3.96M-2/0-1-SN50');
  });

  await test('no increment when recordSuccessfulDecode is not called (invalid decode path)', async function () {
    var fetchCalls = 0;
    var counter = DecodeCounter.createDecodeCounter({
      brand: 'garlock',
      storage: memoryStorage(),
      fetch: function () {
        fetchCalls += 1;
        return Promise.resolve(jsonResponse(200, { success: true, count: 3 }));
      }
    });
    await counter.load();
    assert.strictEqual(counter.getCount(), 3);
    // Invalid decode pages simply skip calling recordSuccessfulDecode.
    assert.strictEqual(fetchCalls, 1);
    assert.strictEqual(counter.getCount(), 3);
  });

  await test('normalizePartNumber uppercases and trims', function () {
    assert.strictEqual(DecodeCounter.normalizePartNumber('  eci-003160-12-14-6-cpc  '), 'ECI-003160-12-14-6-CPC');
    assert.strictEqual(DecodeCounter.normalizePartNumber(''), '');
  });

  await test('recordedDecodeKey builds brand:PN keys', function () {
    assert.strictEqual(
      DecodeCounter.recordedDecodeKey('Parker', '  eci-003160-12-14-6-cpc '),
      'parker:ECI-003160-12-14-6-CPC'
    );
    assert.strictEqual(DecodeCounter.recordedDecodeKey('parker', ''), null);
  });

  await test('identical decode is permanently deduped per user (A → A)', async function () {
    var posts = 0;
    var storage = memoryStorage();
    var counter = DecodeCounter.createDecodeCounter({
      brand: 'technetics',
      storage: storage,
      fetch: mockFetchSequence([
        function () {
          return jsonResponse(200, { success: true, count: 5 });
        },
        function () {
          posts += 1;
          return jsonResponse(200, { success: true, count: 6 });
        },
        function () {
          posts += 1;
          return jsonResponse(200, { success: true, count: 7 });
        }
      ])
    });
    await counter.load();
    var first = await counter.recordSuccessfulDecode('9200-187-10250-12 08-(T)');
    var second = await counter.recordSuccessfulDecode('9200-187-10250-12 08-(T)');
    assert.strictEqual(first.recorded, true);
    assert.strictEqual(second.recorded, false);
    assert.strictEqual(second.reason, 'dedup');
    assert.strictEqual(posts, 1);
    assert.strictEqual(counter.getCount(), 6);
    assert.strictEqual(counter.getLastRecordedPN(), '9200-187-10250-12 08-(T)');
    assert.strictEqual(counter.shouldRecordDecode('9200-187-10250-12 08-(T)'), false);
    assert.ok(storage.getItem(DecodeCounter.RECORDED_STORAGE_KEY).indexOf('technetics:9200-187-10250-12 08-(T)') !== -1);
  });

  await test('A → B records; A → B → A skips second A (permanent per brand+PN)', async function () {
    var posts = [];
    var storage = memoryStorage();
    var counter = DecodeCounter.createDecodeCounter({
      brand: 'parker',
      storage: storage,
      fetch: mockFetchSequence([
        function () {
          return jsonResponse(200, { success: true, count: 10 });
        },
        function (url, init) {
          posts.push(JSON.parse(init.body).part_number);
          return jsonResponse(200, { success: true, count: 11 });
        },
        function (url, init) {
          posts.push(JSON.parse(init.body).part_number);
          return jsonResponse(200, { success: true, count: 12 });
        },
        function () {
          posts.push('SHOULD_NOT_POST');
          return jsonResponse(200, { success: true, count: 13 });
        }
      ])
    });
    await counter.load();
    var a1 = await counter.recordSuccessfulDecode('ECI-003160-12-14-6-CPC');
    var b = await counter.recordSuccessfulDecode('EOI-002500-05-01-1-CPC');
    var a2 = await counter.recordSuccessfulDecode('eci-003160-12-14-6-cpc');
    assert.strictEqual(a1.recorded, true);
    assert.strictEqual(b.recorded, true);
    assert.strictEqual(a2.recorded, false);
    assert.strictEqual(a2.reason, 'dedup');
    assert.deepStrictEqual(posts, [
      'ECI-003160-12-14-6-CPC',
      'EOI-002500-05-01-1-CPC'
    ]);
    assert.strictEqual(counter.getCount(), 12);
  });

  await test('recorded decode set persists across re-initialization with same storage', async function () {
    var storage = memoryStorage();
    var posts = 0;
    var first = DecodeCounter.createDecodeCounter({
      brand: 'eaton',
      storage: storage,
      fetch: mockFetchSequence([
        function () { return jsonResponse(200, { success: true, count: 3 }); },
        function () {
          posts += 1;
          return jsonResponse(200, { success: true, count: 4 });
        }
      ])
    });
    await first.load();
    var r1 = await first.recordSuccessfulDecode('614A91-0036-C');
    assert.strictEqual(r1.recorded, true);
    assert.strictEqual(posts, 1);

    // Simulate page reload: new counter instance, same localStorage
    var second = DecodeCounter.createDecodeCounter({
      brand: 'eaton',
      storage: storage,
      fetch: mockFetchSequence([
        function () { return jsonResponse(200, { success: true, count: 4 }); },
        function () {
          posts += 1;
          return jsonResponse(200, { success: true, count: 5 });
        }
      ])
    });
    await second.load();
    var r2 = await second.recordSuccessfulDecode('614A91-0036-C');
    assert.strictEqual(r2.recorded, false);
    assert.strictEqual(r2.reason, 'dedup');
    assert.strictEqual(posts, 1);
    assert.strictEqual(second.getCount(), 4);
    assert.strictEqual(second.shouldRecordDecode('614A91-0036-C'), false);
  });

  await test('recorded store caps at RECORDED_MAX_ENTRIES (drops oldest)', function () {
    var storage = memoryStorage();
    var store = DecodeCounter.createRecordedDecodeStore({ storage: storage, maxEntries: 3 });
    store.add('parker:A');
    store.add('parker:B');
    store.add('parker:C');
    store.add('parker:D');
    assert.strictEqual(store.size(), 3);
    assert.strictEqual(store.has('parker:A'), false);
    assert.strictEqual(store.has('parker:B'), true);
    assert.strictEqual(store.has('parker:D'), true);
  });

  await test('brushed metallic scoreboard styles are injected (gunmetal flaps + silver panel)', function () {
    var fs = require('fs');
    var src = fs.readFileSync(path.join(__dirname, '..', 'js', 'decode-counter.js'), 'utf8');
    assert.ok(src.includes('linear-gradient(180deg,#e4e8ef 0%,#d5dce6 52%,#c9d2df 100%)'), 'missing brushed metal panel gradient');
    assert.ok(src.includes('border:1px solid #aeb8c7'), 'missing machined metallic border');
    assert.ok(src.includes('inset 0 1px 0 rgba(255,255,255,0.75)'), 'missing specular inner highlight');
    assert.ok(src.includes('linear-gradient(180deg,#4e5968 0%,#3d4756 100%)'), 'missing gunmetal top flap');
    assert.ok(src.includes('linear-gradient(180deg,#36404e 0%,#455060 100%)'), 'missing gunmetal bottom flap');
    assert.ok(src.includes('color:#f8fafc'), 'missing off-white digit color');
    assert.ok(src.includes('rgba(15,23,42,0.55)'), 'missing hinge crease');
    assert.ok(src.includes('top:calc(var(--sf-h) / -2)'), 'missing fixed H/-2 flap alignment');
    assert.ok(src.includes('linear-gradient(180deg,#eef1f6 0%,#dfe5ee 100%)'), 'missing metallic brand cell surface');
    assert.ok(src.includes('color:#1e293b'), 'missing dark-slate label typography');
  });

  await test('index.html Eaton Launch Decoder has brand btn-select styling', function () {
    var fs = require('fs');
    var html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    assert.ok(html.includes('class="brand-card eaton"'), 'missing Eaton brand card');
    assert.ok(/\.eaton\s+\.btn-select\s*\{[^}]*background:\s*var\(--eaton-blue\)/.test(html), 'missing .eaton .btn-select brand color');
    assert.ok(html.includes('--eaton-blue'), 'missing --eaton-blue CSS variable');
    var eatonCard = html.slice(html.indexOf('class="brand-card eaton"'));
    eatonCard = eatonCard.slice(0, eatonCard.indexOf('</a>') + 4);
    assert.ok(eatonCard.includes('class="btn-select"'), 'Eaton card missing btn-select class');
    assert.ok(eatonCard.includes('Launch Decoder'), 'Eaton card missing Launch Decoder label');
  });

  await test('index.html all Launch Decoder pills are styled (cards + preview sections)', function () {
    var fs = require('fs');
    var html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    var cardBrands = [
      { cls: 'parker', varName: '--parker-gold' },
      { cls: 'htms', varName: '--htms-blue' },
      { cls: 'tech', varName: '--technetics-red' },
      { cls: 'garlock', varName: '--garlock-emerald' },
      { cls: 'trelleborg', varName: '--trelleborg-indigo' },
      { cls: 'eaton', varName: '--eaton-blue' },
      { cls: 'jetseal', varName: '--jetseal-steel' }
    ];
    // Preview demo tabs/videos exist for the six brands that shipped recorded demos.
    // JETSEAL is on the brand grid + scoreboard; preview media can land in a follow-up.
    var previewBrands = [
      { cls: 'parker', varName: '--parker-gold' },
      { cls: 'htms', varName: '--htms-blue' },
      { cls: 'tech', varName: '--technetics-red' },
      { cls: 'garlock', varName: '--garlock-emerald' },
      { cls: 'trelleborg', varName: '--trelleborg-indigo' },
      { cls: 'eaton', varName: '--eaton-blue' }
    ];

    assert.ok(/\.btn-select\s*\{[^}]*border-radius:\s*50px/.test(html) || /\.btn-select\s*\{[^}]*padding:/.test(html), 'btn-select base pill style missing');
    assert.ok(/\.preview-btn\s*\{[^}]*border-radius:\s*50px/.test(html), 'preview-btn pill border-radius missing');

    cardBrands.forEach(function (b) {
      var cardRe = new RegExp('class="brand-card ' + b.cls + '"');
      assert.ok(cardRe.test(html), 'missing brand card .' + b.cls);
      var styleRe = new RegExp('\\.' + b.cls + '\\s+\\.btn-select\\s*\\{[^}]*background:\\s*var\\(' + b.varName + '\\)');
      assert.ok(styleRe.test(html), 'missing card pill color for .' + b.cls);
    });

    previewBrands.forEach(function (b) {
      var itemRe = new RegExp('class="preview-item ' + b.cls + '"');
      assert.ok(itemRe.test(html), 'missing preview-item .' + b.cls);
      var styleRe = new RegExp(
        '\\.preview-item\\.' + b.cls + '\\s+\\.preview-btn\\s*\\{[^}]*background:\\s*var\\(' + b.varName + '\\)'
      );
      assert.ok(styleRe.test(html), 'missing preview pill color for .' + b.cls);
      var chunkStart = html.indexOf('class="preview-item ' + b.cls + '"');
      assert.ok(chunkStart >= 0, 'preview chunk not found for ' + b.cls);
      var chunk = html.slice(chunkStart, chunkStart + 900);
      assert.ok(chunk.includes('class="preview-btn"'), b.cls + ' preview missing preview-btn class');
      assert.ok(chunk.includes('Launch Decoder'), b.cls + ' preview missing Launch Decoder label');
    });
  });

  await test('graceful offline/error fallback keeps decoder usable', async function () {
    var errors = [];
    var counter = DecodeCounter.createDecodeCounter({
      brand: 'parker',
      storage: memoryStorage(),
      fetch: function () {
        return Promise.reject(new Error('network down'));
      },
      onError: function (err) {
        errors.push(err.message);
      }
    });
    var loaded = await counter.load();
    assert.strictEqual(loaded, null);
    assert.strictEqual(counter.getCount(), null);

    var result = await counter.recordSuccessfulDecode('ECI-003160-12-14-6-CPC', { ok: true });
    assert.strictEqual(result.recorded, true);
    assert.strictEqual(result.persisted, false);
    // No fabricated seed count when backend never loaded.
    assert.strictEqual(counter.getCount(), null);
    assert.ok(errors.length >= 1);
  });

  await test('createDecodeCounter rejects invalid brand', function () {
    assert.throws(function () {
      DecodeCounter.createDecodeCounter({ brand: 'acme' });
    }, /Invalid brand/);
  });

  await test('all seven decoder pages wire the shared counter module', function () {
    var fs = require('fs');
    var root = path.join(__dirname, '..');
    var pages = [
      ['parker.html', 'parker'],
      ['htms.html', 'htms'],
      ['technetics.html', 'technetics'],
      ['garlock.html', 'garlock'],
      ['trelleborg.html', 'trelleborg'],
      ['eaton.html', 'eaton'],
      ['jetseal.html', 'jetseal']
    ];
    pages.forEach(function (pair) {
      var file = pair[0];
      var brand = pair[1];
      var html = fs.readFileSync(path.join(root, file), 'utf8');
      assert.ok(html.includes('js/decode-counter.js'), file + ' missing decode-counter.js');
      assert.ok(html.includes('id="decodeCounter"'), file + ' missing counter root');
      assert.ok(html.includes('id="decodeCounterValue"'), file + ' missing counter value');
      assert.ok(html.includes('decode-counter-board'), file + ' missing split-flap board markup');
      assert.ok(html.includes("brand: '" + brand + "'") || html.includes('brand: "' + brand + '"'), file + ' missing brand mount');
      assert.ok(html.includes('record: false'), file + ' missing language-change skip-record');
      assert.ok(html.includes('decodeCounterLabel'), file + ' missing i18n counter label');
      var locale = JSON.parse(fs.readFileSync(path.join(root, 'locales', brand + '-en.json'), 'utf8'));
      assert.ok(locale.decodeCounterLabel, brand + '-en.json missing decodeCounterLabel');
      ['zh', 'ru', 'fr', 'es'].forEach(function (lang) {
        var loc = JSON.parse(fs.readFileSync(path.join(root, 'locales', brand + '-' + lang + '.json'), 'utf8'));
        assert.ok(loc.decodeCounterLabel, brand + '-' + lang + '.json missing decodeCounterLabel');
      });
    });
  });

  await test('index.html mounts unified multi-brand scoreboard', function () {
    var fs = require('fs');
    var html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
    assert.ok(html.includes('id="brandScoreboard"'), 'missing brandScoreboard root');
    assert.ok(html.includes('js/decode-counter.js'), 'index missing decode-counter.js');
    assert.ok(html.includes('mountBrandScoreboard'), 'index missing mountBrandScoreboard call');
    assert.ok(html.includes('BRAND_SCOREBOARD'), 'index missing BRAND_SCOREBOARD config');
  });

  console.log('\nResults: ' + passed + ' passed, ' + failed + ' failed');
  if (failed > 0) process.exit(1);
}

run().catch(function (err) {
  console.error(err);
  process.exit(1);
});
