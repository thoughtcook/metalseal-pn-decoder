#!/usr/bin/env node
'use strict';

/**
 * Coverage matrix integrity tests.
 * Ensures dashboard data matches verified decoder type/series tables
 * and that Sonkit is 100% covered across all product categories.
 */

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const matrix = require('../js/coverage-matrix.js');
const { SERIES: techneticsSeries } = require('../js/technetics-decoder.js');
const { TYPES: garlockTypes } = require('../js/garlock-decoder.js');
const { TYPES: trelleborgTypes } = require('../js/trelleborg-decoder.js');
const eatonDecoder = require('../js/eaton-decoder.js');
const eatonSeries = Object.assign(
  {},
  eatonDecoder.C_SEAL_TYPES,
  eatonDecoder.E_SEAL_TYPES,
  { '80': { family: 'Boss C-Seal' } }
);

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log('✓', name);
  } catch (err) {
    failed += 1;
    console.error('✗', name);
    console.error(' ', err && err.message ? err.message : err);
  }
}

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function extractObjectLiteral(html, name) {
  const start = html.indexOf(`const ${name} = {`);
  assert.ok(start >= 0, `Missing const ${name}`);
  let i = html.indexOf('{', start);
  let depth = 0;
  let end = -1;
  for (; i < html.length; i++) {
    const ch = html[i];
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  assert.ok(end > 0, `Unclosed object ${name}`);
  // eslint-disable-next-line no-new-func
  return Function(`"use strict"; return (${html.slice(html.indexOf('{', start), end + 1)});`)();
}

const parkerHtml = read('parker.html');
const htmsHtml = read('htms.html');
const parkerSealTypes = extractObjectLiteral(parkerHtml, 'sealTypes');
const htmsSealDescriptions = extractObjectLiteral(htmsHtml, 'sealDescriptions');

const OEM_IDS = ['parker', 'htms', 'technetics', 'garlock', 'trelleborg', 'eaton'];
const PAGES = [
  'index.html',
  'parker.html',
  'htms.html',
  'technetics.html',
  'garlock.html',
  'trelleborg.html',
  'eaton.html',
];

test('Sonkit is 100% covered across every product row', () => {
  assert.strictEqual(matrix.isSonkitFullLine(), true);
  for (const p of matrix.PRODUCTS) {
    assert.strictEqual(
      p.coverage.sonkit.covered,
      true,
      `Sonkit missing coverage for ${p.id}`
    );
  }
  const sonkit = matrix.brandCoverageCounts().find((c) => c.id === 'sonkit');
  assert.strictEqual(sonkit.percent, 100);
  assert.strictEqual(sonkit.covered, matrix.PRODUCTS.length);
});

test('matrix brands include Sonkit + all 6 OEM decoders', () => {
  const ids = matrix.BRANDS.map((b) => b.id);
  assert.deepStrictEqual(ids, ['sonkit', ...OEM_IDS]);
  for (const id of OEM_IDS) {
    const brand = matrix.BRANDS.find((b) => b.id === id);
    assert.ok(brand.href.endsWith(`${id === 'technetics' ? 'technetics' : id}.html`) || brand.href.includes(id));
  }
});

test('every covered OEM source code exists in that brand decoder table', () => {
  const tables = {
    parker: parkerSealTypes,
    htms: htmsSealDescriptions,
    technetics: techneticsSeries,
    garlock: garlockTypes,
    trelleborg: trelleborgTypes,
    eaton: eatonSeries,
  };

  for (const product of matrix.PRODUCTS) {
    const sources = product.sources || {};
    for (const oem of OEM_IDS) {
      const codes = sources[oem] || [];
      const cell = product.coverage[oem];
      if (codes.length) {
        assert.ok(cell && cell.covered, `${product.id}/${oem}: sources listed but coverage false`);
      }
      for (const code of codes) {
        assert.ok(
          Object.prototype.hasOwnProperty.call(tables[oem], code),
          `${product.id}/${oem}: code "${code}" not in decoder table`
        );
      }
      if (cell && cell.covered) {
        assert.ok(
          codes.length > 0,
          `${product.id}/${oem}: covered=true but no source codes documented`
        );
      }
    }
  }
});

test('OEM coverage counts match covered product rows', () => {
  const counts = matrix.brandCoverageCounts();
  for (const row of counts) {
    const expected = matrix.PRODUCTS.filter(
      (p) => p.coverage[row.id] && p.coverage[row.id].covered
    ).length;
    assert.strictEqual(row.covered, expected, `${row.id} covered count mismatch`);
    assert.strictEqual(row.total, matrix.PRODUCTS.length);
  }
});

test('manufacturersForProduct always includes Sonkit when product exists', () => {
  for (const p of matrix.PRODUCTS) {
    const makers = matrix.manufacturersForProduct(p.id);
    assert.ok(makers.some((m) => m.id === 'sonkit'), `Sonkit missing for ${p.id}`);
  }
});

test('footnote documents verified-catalog scope', () => {
  assert.ok(/verified official manufacturer catalogs/i.test(matrix.FOOTNOTE));
  assert.ok(/Sonkit manufactures full-line/i.test(matrix.FOOTNOTE));
});

test('all 7 pages include Sonkit independent badge + legal disclaimer', () => {
  for (const page of PAGES) {
    const html = read(page);
    assert.ok(
      html.includes('sonkit-independent-badge'),
      `${page} missing independent badge`
    );
    assert.ok(
      html.includes('https://www.sonkitsealing.com/'),
      `${page} missing Sonkit link`
    );
    assert.ok(
      /rel=["']noopener["']/.test(html),
      `${page} missing rel=noopener`
    );
    assert.ok(
      html.includes('not affiliated with, sponsored by, authorized by, or endorsed by'),
      `${page} missing affiliation disclaimer`
    );
    assert.ok(
      html.includes('Suggested Equivalents') || html.includes('Suggested Equivalent'),
      `${page} missing Suggested Equivalent language`
    );
    assert.ok(
      html.includes('Parker Hannifin') && html.includes('Eaton'),
      `${page} disclaimer missing OEM list`
    );
  }
});

test('index.html mounts coverage dashboard assets', () => {
  const html = read('index.html');
  assert.ok(html.includes('id="coverage-dashboard"'));
  assert.ok(html.includes('js/coverage-matrix.js'));
  assert.ok(html.includes('js/coverage-dashboard.js'));
  assert.ok(html.includes('CoverageDashboard.mount'));
  assert.ok(html.includes('Why Cross-Reference with Sonkit?'));
  assert.ok(html.includes('Request a Quote / Engineering Cross-Check'));
});

test('brand pages strengthen Sonkit quote CTA without dropping inquiry modal', () => {
  for (const page of [
    'parker.html',
    'htms.html',
    'technetics.html',
    'garlock.html',
    'trelleborg.html',
    'eaton.html',
  ]) {
    const html = read(page);
    assert.ok(html.includes('openInquiryModal'), `${page} missing inquiry modal hook`);
    assert.ok(
      html.includes('Request Sonkit Quote / Engineering Cross-Check') ||
        html.includes('btnSendInquiry'),
      `${page} missing quote CTA`
    );
    assert.ok(html.includes('btn-sonkit-quote'), `${page} missing quote button class`);
  }
});

test('Parker / HTMS matrix codes are subsets of seal type tables', () => {
  const parkerCodes = new Set();
  const htmsCodes = new Set();
  for (const p of matrix.PRODUCTS) {
    for (const c of p.sources.parker || []) parkerCodes.add(c);
    for (const c of p.sources.htms || []) htmsCodes.add(c);
  }
  for (const c of parkerCodes) {
    assert.ok(parkerSealTypes[c], `Parker matrix code missing from sealTypes: ${c}`);
  }
  for (const c of htmsCodes) {
    assert.ok(htmsSealDescriptions[c], `HTMS matrix code missing from sealDescriptions: ${c}`);
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
