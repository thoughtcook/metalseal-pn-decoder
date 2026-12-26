/**
 * Unit tests for GET /api/save-query count endpoints (single brand + brand=all).
 */
'use strict';

const assert = require('assert');
const path = require('path');
const api = require(path.join(__dirname, '..', 'api', 'save-query.js'));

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
        console.error('    ' + (err && err.stack ? err.stack : err));
      });
    }
    passed += 1;
    console.log('  ✓ ' + name);
    return Promise.resolve();
  } catch (err) {
    failed += 1;
    console.error('  ✗ ' + name);
    console.error('    ' + (err && err.stack ? err.stack : err));
    return Promise.resolve();
  }
}

function mockRes() {
  const state = { statusCode: 200, headers: {}, body: null };
  return {
    state: state,
    setHeader: function (k, v) {
      state.headers[k] = v;
    },
    status: function (code) {
      state.statusCode = code;
      return this;
    },
    json: function (payload) {
      state.body = payload;
      return this;
    },
    end: function () {
      return this;
    }
  };
}

async function run() {
  console.log('save-query API count endpoints\n');

  await test('ALLOWED_TYPES lists the five live brands', function () {
    assert.deepStrictEqual(api.ALLOWED_TYPES, [
      'parker',
      'htms',
      'technetics',
      'garlock',
      'trelleborg'
    ]);
  });

  await test('fetchAllDecodeCounts runs brands in parallel and sums totals', async function () {
    const calls = [];
    const result = await api.fetchAllDecodeCounts({}, api.ALLOWED_TYPES, async function (_sb, brand) {
      calls.push(brand);
      const map = { parker: 10, htms: 20, technetics: 30, garlock: 40, trelleborg: 50 };
      return { count: map[brand], source: 'rpc', warning: null };
    });
    assert.deepStrictEqual(calls.slice().sort(), api.ALLOWED_TYPES.slice().sort());
    assert.strictEqual(calls.length, 5);
    assert.deepStrictEqual(result.counts, {
      parker: 10,
      htms: 20,
      technetics: 30,
      garlock: 40,
      trelleborg: 50
    });
    assert.strictEqual(result.total, 150);
    assert.strictEqual(result.source, 'rpc');
  });

  await test('fetchAllDecodeCounts tolerates per-brand failures like single-brand GET', async function () {
    const result = await api.fetchAllDecodeCounts({}, api.ALLOWED_TYPES, async function (_sb, brand) {
      if (brand === 'htms') {
        return { count: null, source: 'table', warning: 'unavailable' };
      }
      return { count: 7, source: 'rpc', warning: null };
    });
    assert.strictEqual(result.counts.htms, null);
    assert.strictEqual(result.counts.parker, 7);
    assert.strictEqual(result.total, 28);
    assert.strictEqual(result.source, 'rpc');
    assert.ok(result.warnings && result.warnings.htms);
  });

  await test('GET brand=all returns counts, total, source and cache headers', async function () {
    const counts = {
      parker: 11,
      htms: 22,
      technetics: 33,
      garlock: 44,
      trelleborg: 55
    };
    const res = mockRes();
    await api.handleGetCounts(
      { query: { brand: 'all' } },
      res,
      {
        createSupabase: function () { return {}; },
        fetchAllDecodeCounts: async function () {
          return {
            counts: counts,
            total: 165,
            source: 'rpc',
            warnings: null
          };
        }
      }
    );
    assert.strictEqual(res.state.statusCode, 200);
    assert.strictEqual(res.state.body.success, true);
    assert.deepStrictEqual(res.state.body.counts, counts);
    assert.strictEqual(res.state.body.total, 165);
    assert.strictEqual(res.state.body.source, 'rpc');
    assert.strictEqual(
      res.state.headers['Cache-Control'],
      's-maxage=15, stale-while-revalidate=30'
    );
  });

  await test('GET brand=all total matches summation of brand counts', async function () {
    const res = mockRes();
    const counts = {
      parker: 1,
      htms: 2,
      technetics: 3,
      garlock: 4,
      trelleborg: 5
    };
    await api.handleGetCounts(
      { query: { brand: 'all' } },
      res,
      {
        createSupabase: function () { return {}; },
        fetchAllDecodeCounts: async function (_sb, brands) {
          assert.deepStrictEqual(brands, api.ALLOWED_TYPES);
          return { counts: counts, total: 15, source: 'table', warnings: null };
        }
      }
    );
    assert.strictEqual(res.state.body.total, 15);
    const sum = Object.values(res.state.body.counts).reduce(function (a, b) { return a + b; }, 0);
    assert.strictEqual(sum, res.state.body.total);
  });

  await test('GET single-brand remains compatible and uses no-store cache', async function () {
    const res = mockRes();
    await api.handleGetCounts(
      { query: { brand: 'parker' } },
      res,
      {
        createSupabase: function () { return {}; },
        fetchDecodeCount: async function (_sb, brand) {
          assert.strictEqual(brand, 'parker');
          return { count: 42, source: 'rpc', warning: null };
        }
      }
    );
    assert.strictEqual(res.state.statusCode, 200);
    assert.strictEqual(res.state.body.success, true);
    assert.strictEqual(res.state.body.brand, 'parker');
    assert.strictEqual(res.state.body.count, 42);
    assert.strictEqual(res.state.body.source, 'rpc');
    assert.strictEqual(res.state.headers['Cache-Control'], 'no-store');
  });

  await test('GET invalid brand returns 400', async function () {
    const res = mockRes();
    await api.handleGetCounts(
      { query: { brand: 'acme' } },
      res,
      { createSupabase: function () { return {}; } }
    );
    assert.strictEqual(res.state.statusCode, 400);
    assert.strictEqual(res.state.body.success, false);
    assert.ok(String(res.state.body.error).includes('Invalid brand'));
  });

  console.log('\nResults: ' + passed + ' passed, ' + failed + ' failed');
  if (failed > 0) process.exit(1);
}

run().catch(function (err) {
  console.error(err);
  process.exit(1);
});
