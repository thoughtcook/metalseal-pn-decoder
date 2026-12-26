/**
 * Unit tests for the shared per-brand decode counter module.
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

  await test('parseCountResponse reads numeric and string counts', function () {
    assert.strictEqual(DecodeCounter.parseCountResponse({ count: 42 }), 42);
    assert.strictEqual(DecodeCounter.parseCountResponse({ count: '7' }), 7);
    assert.strictEqual(DecodeCounter.parseCountResponse({ count: 'nope' }), null);
    assert.strictEqual(DecodeCounter.parseCountResponse({}), null);
    assert.strictEqual(DecodeCounter.parseCountResponse(null), null);
  });

  await test('initial count load sets count from API', async function () {
    var changes = [];
    var counter = DecodeCounter.createDecodeCounter({
      brand: 'parker',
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
  });

  await test('+1 increment on valid/successful decode record', async function () {
    var posts = [];
    var counter = DecodeCounter.createDecodeCounter({
      brand: 'htms',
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
    assert.strictEqual(posts.length, 1);
    assert.strictEqual(posts[0].body.decoder_type, 'htms');
    assert.strictEqual(posts[0].body.language, 'zh');
    assert.strictEqual(posts[0].body.part_number, 'CI-009931-3.96M-2/0-1-SN50');
  });

  await test('no increment when recordSuccessfulDecode is not called (invalid decode path)', async function () {
    var fetchCalls = 0;
    var counter = DecodeCounter.createDecodeCounter({
      brand: 'garlock',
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

  await test('dedup avoids double-counting the same PN within the debounce window', async function () {
    var posts = 0;
    var counter = DecodeCounter.createDecodeCounter({
      brand: 'technetics',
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
  });

  await test('graceful offline/error fallback keeps decoder usable', async function () {
    var errors = [];
    var counter = DecodeCounter.createDecodeCounter({
      brand: 'parker',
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

  await test('all six decoder pages wire the shared counter module', function () {
    var fs = require('fs');
    var root = path.join(__dirname, '..');
    var pages = [
      ['parker.html', 'parker'],
      ['htms.html', 'htms'],
      ['technetics.html', 'technetics'],
      ['garlock.html', 'garlock'],
      ['trelleborg.html', 'trelleborg'],
      ['eaton.html', 'eaton']
    ];
    pages.forEach(function (pair) {
      var file = pair[0];
      var brand = pair[1];
      var html = fs.readFileSync(path.join(root, file), 'utf8');
      assert.ok(html.includes('js/decode-counter.js'), file + ' missing decode-counter.js');
      assert.ok(html.includes('id="decodeCounter"'), file + ' missing counter root');
      assert.ok(html.includes('id="decodeCounterValue"'), file + ' missing counter value');
      assert.ok(html.includes("brand: '" + brand + "'") || html.includes('brand: "' + brand + '"'), file + ' missing brand mount');
      assert.ok(html.includes('record: false'), file + ' missing language-change skip-record');
      assert.ok(html.includes('decodeCounterLabel'), file + ' missing i18n counter label');
      var locale = JSON.parse(fs.readFileSync(path.join(root, 'locales', brand + '-en.json'), 'utf8'));
      assert.ok(locale.decodeCounterLabel, brand + '-en.json missing decodeCounterLabel');
    });
  });

  console.log('\nResults: ' + passed + ' passed, ' + failed + ' failed');
  if (failed > 0) process.exit(1);
}

run().catch(function (err) {
  console.error(err);
  process.exit(1);
});
