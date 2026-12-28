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
const jetsealDecoder = require('../js/jetseal-decoder.js');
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

const OEM_IDS = ['parker', 'htms', 'technetics', 'garlock', 'trelleborg', 'eaton', 'jetseal'];
const PAGES = [
  'index.html',
  'parker.html',
  'htms.html',
  'technetics.html',
  'garlock.html',
  'trelleborg.html',
  'eaton.html',
  'jetseal.html',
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

test('matrix brands include Sonkit + all 7 OEM decoders', () => {
  const ids = matrix.BRANDS.map((b) => b.id);
  assert.deepStrictEqual(ids, ['sonkit', ...OEM_IDS]);
  for (const id of OEM_IDS) {
    const brand = matrix.BRANDS.find((b) => b.id === id);
    assert.strictEqual(brand.href, `/${id}`);
  }
});

test('every covered OEM source code exists in that brand decoder or HELICOFLEX catalog table', () => {
  const tables = {
    parker: parkerSealTypes,
    htms: htmsSealDescriptions,
    technetics: techneticsSeries,
    garlock: garlockTypes,
    trelleborg: trelleborgTypes,
    eaton: eatonSeries,
    jetseal: jetsealDecoder.GEOMETRIES,
  };
  const helicoflex = matrix.TECHNETICS_HELICOFLEX_SERIES;

  for (const product of matrix.PRODUCTS) {
    const sources = product.sources || {};
    for (const oem of OEM_IDS) {
      const codes = sources[oem] || [];
      const cell = product.coverage[oem];
      if (codes.length) {
        assert.ok(cell && cell.covered, `${product.id}/${oem}: sources listed but coverage false`);
      }
      for (const code of codes) {
        if (oem === 'technetics') {
          const kind =
            (product.sourceKind && product.sourceKind.technetics) || 'decoder';
          if (kind === 'helicoflex-manual') {
            assert.ok(
              Object.prototype.hasOwnProperty.call(helicoflex, code),
              `${product.id}/technetics: HELICOFLEX code "${code}" not in TECHNETICS_HELICOFLEX_SERIES`
            );
          } else {
            assert.ok(
              Object.prototype.hasOwnProperty.call(tables.technetics, code),
              `${product.id}/technetics: decoder code "${code}" not in machined-static SERIES`
            );
          }
        } else {
          assert.ok(
            Object.prototype.hasOwnProperty.call(tables[oem], code),
            `${product.id}/${oem}: code "${code}" not in decoder table`
          );
        }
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

test('Technetics HELICOFLEX® rows are present with expected series tags', () => {
  assert.strictEqual(matrix.PRODUCTS.length, 18);

  const spring = matrix.PRODUCTS.find((p) => p.id === 'c-ring-spring');
  assert.ok(spring.coverage.technetics.covered);
  assert.deepStrictEqual(spring.coverage.technetics.tags, ['HN100', 'HN200']);

  const jacketed = matrix.PRODUCTS.find((p) => p.id === 'c-ring-jacketed');
  assert.strictEqual(jacketed.name, 'Jacketed Spring-Energized C-Ring');
  assert.ok(jacketed.coverage.technetics.covered);
  assert.ok(jacketed.coverage.htms.covered);
  assert.deepStrictEqual(jacketed.coverage.htms.tags, ['JCE']);
  assert.deepStrictEqual(jacketed.coverage.technetics.tags, [
    'HN200',
    'HN208 (2-layer)',
  ]);

  const hnv = matrix.PRODUCTS.find((p) => p.id === 'c-ring-knife-hnv');
  assert.ok(hnv);
  assert.strictEqual(hnv.shortName, 'Knife-Edge HNV');
  assert.ok(hnv.coverage.sonkit.covered);
  assert.deepStrictEqual(hnv.coverage.sonkit.tags, ['HNV']);
  assert.ok(hnv.coverage.technetics.covered);
  assert.deepStrictEqual(hnv.coverage.technetics.tags, ['HNV 100', 'HNV 200']);
  for (const oem of ['parker', 'htms', 'garlock', 'trelleborg', 'eaton']) {
    assert.strictEqual(hnv.coverage[oem].covered, false);
  }

  const limiter = matrix.PRODUCTS.find((p) => p.id === 'c-ring-limiter');
  assert.ok(limiter);
  assert.strictEqual(limiter.shortName, 'Limiter C-Ring');
  assert.ok(limiter.coverage.sonkit.covered);
  assert.ok(limiter.coverage.technetics.covered);
  assert.deepStrictEqual(limiter.coverage.technetics.tags, [
    'HL',
    'HLDE',
    'HN208',
  ]);

  const tech = matrix.brandCoverageCounts().find((c) => c.id === 'technetics');
  assert.strictEqual(tech.covered, 5);
  assert.strictEqual(tech.total, 18);
  assert.strictEqual(tech.percent, 28);

  const sonkit = matrix.brandCoverageCounts().find((c) => c.id === 'sonkit');
  assert.strictEqual(sonkit.covered, 18);
  assert.strictEqual(sonkit.percent, 100);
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

test('footnote documents verified-catalog scope including HELICOFLEX®', () => {
  assert.ok(/verified official manufacturer catalogs/i.test(matrix.FOOTNOTE));
  assert.ok(/HELICOFLEX/i.test(matrix.FOOTNOTE));
  assert.ok(/7 OEM decoders/i.test(matrix.FOOTNOTE));
  assert.ok(/Sonkit manufactures full-line/i.test(matrix.FOOTNOTE));
});

test('all decoder pages include Sonkit attribution + legal disclaimer (counter in decoder heroes)', () => {
  for (const page of PAGES) {
    const html = read(page);
    if (page === 'index.html') {
      assert.ok(
        html.includes('sonkit-independent-badge'),
        `${page} missing independent badge`
      );
    } else {
      assert.ok(
        !html.includes('sonkit-independent-badge'),
        `${page} should omit redundant top independent badge (kept in footer)`
      );
      const heroStart = html.indexOf('<div class="hero">');
      const heroEnd = html.indexOf('<div id="language-switcher">', heroStart);
      assert.ok(heroStart >= 0 && heroEnd > heroStart, `${page} missing hero section`);
      assert.ok(
        html.slice(heroStart, heroEnd).includes('id="decodeCounter"'),
        `${page} decodeCounter should sit inside the hero under the page title`
      );
    }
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

test('coverage matrix table header shows Sonkit without a 100% badge', () => {
  const dash = read('js/coverage-dashboard.js');
  const start = dash.indexOf('function renderMatrixTable');
  assert.ok(start >= 0, 'missing renderMatrixTable');
  const end = dash.indexOf('function mount', start);
  assert.ok(end > start, 'could not isolate renderMatrixTable');
  const tableFn = dash.slice(start, end);
  assert.ok(
    !/coverage-full-badge/.test(tableFn),
    'Sonkit table header must not render a 100% coverage-full-badge'
  );
  assert.ok(
    !/title="Full-line coverage">100%/.test(tableFn),
    'Sonkit table header must not include a 100% pill'
  );
  assert.ok(
    /\$\{b\.short\}<\/a>\s*<\/th>/.test(tableFn) ||
      /\$\{b\.short\}<\/a>\n\s*<\/th>/.test(tableFn),
    'brand header cells should end with the brand name link only'
  );
});

test('brand pages strengthen Sonkit quote CTA without dropping inquiry modal', () => {
  for (const page of [
    'parker.html',
    'htms.html',
    'technetics.html',
    'garlock.html',
    'trelleborg.html',
    'eaton.html',
    'jetseal.html',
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
