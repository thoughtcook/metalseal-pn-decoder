/**
 * Unit tests for GET/POST /api/save-query (counts + RLS-safe insert).
 */
'use strict';

const assert = require('assert');
const fs = require('fs');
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

/**
 * Mock insert builder that fails the test if .select() / .single() are chained
 * (those trigger INSERT…RETURNING which breaks anon RLS).
 */
function mockInsertSupabase(capture) {
  const builder = {
    insert: function (rows) {
      capture.inserted = rows;
      capture.selectCalled = false;
      capture.singleCalled = false;
      const chain = {
        select: function () {
          capture.selectCalled = true;
          throw new Error('RLS violation: .select() must not be chained after insert');
        },
        single: function () {
          capture.singleCalled = true;
          throw new Error('RLS violation: .single() must not be chained after insert');
        },
        then: function (onFulfilled, onRejected) {
          return Promise.resolve({ error: null }).then(onFulfilled, onRejected);
        },
        catch: function (onRejected) {
          return Promise.resolve({ error: null }).catch(onRejected);
        }
      };
      return chain;
    }
  };
  return {
    from: function (table) {
      capture.table = table;
      return builder;
    }
  };
}

async function run() {
  console.log('save-query API count + insert endpoints\n');

  await test('ALLOWED_TYPES lists all seven live brands including jetseal', function () {
    assert.deepStrictEqual(api.ALLOWED_TYPES, [
      'parker',
      'htms',
      'technetics',
      'garlock',
      'trelleborg',
      'eaton',
      'jetseal'
    ]);
  });

  await test('source file insert does not chain .select()/.single()', function () {
    var src = fs.readFileSync(path.join(__dirname, '..', 'api', 'save-query.js'), 'utf8');
    // The insert block must not use RETURNING via .select().single()
    assert.ok(src.includes(".from('decoder_queries')"), 'missing decoder_queries insert');
    assert.ok(src.includes('.insert(['), 'missing insert call');
    assert.ok(
      !/\.insert\(\[[\s\S]*?\]\)\s*\n\s*\.select\(\)/.test(src),
      'insert still chains .select() — breaks anon RLS'
    );
    assert.ok(
      !/\.insert\(\[[\s\S]*?\]\)\s*\n\s*\.select\(\)\s*\n\s*\.single\(\)/.test(src),
      'insert still chains .select().single()'
    );
  });

  await test('fetchAllDecodeCounts runs all seven brands in parallel and sums totals', async function () {
    const calls = [];
    const result = await api.fetchAllDecodeCounts({}, api.ALLOWED_TYPES, async function (_sb, brand) {
      calls.push(brand);
      const map = {
        parker: 10,
        htms: 20,
        technetics: 30,
        garlock: 40,
        trelleborg: 50,
        eaton: 60,
        jetseal: 70
      };
      return { count: map[brand], source: 'rpc', warning: null };
    });
    assert.deepStrictEqual(calls.slice().sort(), api.ALLOWED_TYPES.slice().sort());
    assert.strictEqual(calls.length, 7);
    assert.deepStrictEqual(result.counts, {
      parker: 10,
      htms: 20,
      technetics: 30,
      garlock: 40,
      trelleborg: 50,
      eaton: 60,
      jetseal: 70
    });
    assert.strictEqual(result.total, 280);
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
    assert.strictEqual(result.counts.eaton, 7);
    assert.strictEqual(result.total, 42);
    assert.strictEqual(result.source, 'rpc');
    assert.ok(result.warnings && result.warnings.htms);
  });

  await test('GET brand=all returns all seven brands, total, source and cache headers', async function () {
    const counts = {
      parker: 11,
      htms: 22,
      technetics: 33,
      garlock: 44,
      trelleborg: 55,
      eaton: 66,
      jetseal: 77
    };
    const res = mockRes();
    await api.handleGetCounts(
      { query: { brand: 'all' } },
      res,
      {
        createSupabase: function () { return {}; },
        fetchAllDecodeCounts: async function (_sb, brands) {
          assert.deepStrictEqual(brands, api.ALLOWED_TYPES);
          assert.ok(brands.indexOf('eaton') !== -1);
          return {
            counts: counts,
            total: 308,
            source: 'rpc',
            warnings: null
          };
        }
      }
    );
    assert.strictEqual(res.state.statusCode, 200);
    assert.strictEqual(res.state.body.success, true);
    assert.deepStrictEqual(res.state.body.counts, counts);
    assert.strictEqual(res.state.body.total, 308);
    assert.strictEqual(res.state.body.source, 'rpc');
    assert.ok(Object.prototype.hasOwnProperty.call(res.state.body.counts, 'eaton'));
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
      trelleborg: 5,
      eaton: 6
    };
    await api.handleGetCounts(
      { query: { brand: 'all' } },
      res,
      {
        createSupabase: function () { return {}; },
        fetchAllDecodeCounts: async function (_sb, brands) {
          assert.deepStrictEqual(brands, api.ALLOWED_TYPES);
          return { counts: counts, total: 21, source: 'table', warnings: null };
        }
      }
    );
    assert.strictEqual(res.state.body.total, 21);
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

  await test('POST inserts part_number without .select()/.single() (RLS-safe)', async function () {
    const capture = {};
    const res = mockRes();
    await api.handlePostSave(
      {
        body: {
          part_number: 'eci-003160-12-14-6-cpc',
          decoder_type: 'parker',
          language: 'zh',
          decoded_data: { ok: true }
        },
        headers: { 'user-agent': 'test-agent', 'x-forwarded-for': '1.2.3.4' },
        socket: {}
      },
      res,
      {
        createSupabase: function () {
          return mockInsertSupabase(capture);
        },
        fetchDecodeCount: async function () {
          return { count: 99, source: 'rpc', warning: null };
        }
      }
    );

    assert.strictEqual(capture.table, 'decoder_queries');
    assert.strictEqual(capture.selectCalled, false);
    assert.strictEqual(capture.singleCalled, false);
    assert.ok(Array.isArray(capture.inserted));
    assert.strictEqual(capture.inserted.length, 1);
    assert.strictEqual(capture.inserted[0].part_number, 'ECI-003160-12-14-6-CPC');
    assert.strictEqual(capture.inserted[0].decoder_type, 'parker');
    assert.strictEqual(capture.inserted[0].language, 'zh');
    assert.deepStrictEqual(capture.inserted[0].decoded_data, { ok: true });
    assert.strictEqual(capture.inserted[0].ip_address, '1.2.3.4');
    assert.strictEqual(res.state.statusCode, 200);
    assert.strictEqual(res.state.body.success, true);
    assert.strictEqual(res.state.body.part_number, 'ECI-003160-12-14-6-CPC');
    assert.strictEqual(res.state.body.count, 99);
    assert.strictEqual(res.state.body.query_id, undefined);
  });

  await test('POST accepts eaton decoder_type', async function () {
    const capture = {};
    const res = mockRes();
    await api.handlePostSave(
      {
        body: {
          part_number: '614A91-0036-C',
          decoder_type: 'eaton',
          language: 'en',
          decoded_data: { family: 'C-Ring' }
        },
        headers: {},
        socket: {}
      },
      res,
      {
        createSupabase: function () {
          return mockInsertSupabase(capture);
        },
        fetchDecodeCount: async function (_sb, brand) {
          assert.strictEqual(brand, 'eaton');
          return { count: 3, source: 'rpc', warning: null };
        }
      }
    );
    assert.strictEqual(capture.inserted[0].decoder_type, 'eaton');
    assert.strictEqual(capture.inserted[0].part_number, '614A91-0036-C');
    assert.strictEqual(res.state.body.part_number, '614A91-0036-C');
    assert.strictEqual(res.state.body.count, 3);
  });

  console.log('\nResults: ' + passed + ' passed, ' + failed + ' failed');
  if (failed > 0) process.exit(1);
}

run().catch(function (err) {
  console.error(err);
  process.exit(1);
});
