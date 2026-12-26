#!/usr/bin/env node
'use strict';

/**
 * Parker Sonkit conversion checks for Wire Ring OWI/OWE remapping.
 * Parker decode logic is inline in parker.html; this test verifies the
 * Sonkit output prefix mapping without requiring a browser DOM.
 */
const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'parker.html'), 'utf8');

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

function extractGenerateSonkitPN() {
  const start = html.indexOf('function generateSonkitPN()');
  assert.ok(start >= 0, 'generateSonkitPN missing');
  // Capture through the return template and closing brace of the function.
  const slice = html.slice(start);
  const endMatch = slice.match(/^function generateSonkitPN\(\)[\s\S]*?\n    \}/);
  assert.ok(endMatch, 'could not extract generateSonkitPN body');
  return endMatch[0];
}

/**
 * Minimal harness: re-run generateSonkitPN with a mocked input element and
 * stubbed Parker table globals that the function reads.
 */
function runParkerSonkit(pn) {
  const fnSrc = extractGenerateSonkitPN();
  const sandbox = {
    document: {
      getElementById: function () {
        return { value: pn };
      },
    },
    data_CRing: {},
    data_SpringC: {},
    data_ERing: {},
    data_URing: {},
    data_ORing: {},
    data_CRingAxial: {},
    materials: {
      '01': 'Stainless Steel 304',
      '14': 'Alloy 718',
    },
    platingThickness: {
      C: { min: 0.001, max: 0.002 },
    },
    toMM: function (inches) {
      return inches * 25.4;
    },
  };
  // eslint-disable-next-line no-new-func
  const runner = new Function(
    'document',
    'data_CRing',
    'data_SpringC',
    'data_ERing',
    'data_URing',
    'data_ORing',
    'data_CRingAxial',
    'materials',
    'platingThickness',
    'toMM',
    fnSrc + '\nreturn generateSonkitPN();'
  );
  return runner(
    sandbox.document,
    sandbox.data_CRing,
    sandbox.data_SpringC,
    sandbox.data_ERing,
    sandbox.data_URing,
    sandbox.data_ORing,
    sandbox.data_CRingAxial,
    sandbox.materials,
    sandbox.platingThickness,
    sandbox.toMM
  );
}

test('parker.html remaps Wire Ring WI→OWI and WE→OWE in generateSonkitPN', () => {
  const fn = extractGenerateSonkitPN();
  assert.ok(/type === ['"]WI['"]/.test(fn) && /OWI/.test(fn), 'WI→OWI remap missing');
  assert.ok(/type === ['"]WE['"]/.test(fn) && /OWE/.test(fn), 'WE→OWE remap missing');
  // Input parser sealTypes must still accept WI/WE
  assert.ok(/"WI":\s*"Metal Wire Ring/.test(html));
  assert.ok(/"WE":\s*"Metal Wire Ring/.test(html));
});

test('EWI Wire Ring Sonkit output uses OWI prefix', () => {
  // Constructed English WI PN (same format as other Parker Engineered Seals).
  const out = runParkerSonkit('EWI-003160-12-14-6-CPC');
  assert.ok(out, 'empty Sonkit output');
  assert.ok(out.startsWith('OWI-'), 'expected OWI prefix, got: ' + out);
  assert.ok(!out.startsWith('WI-'), 'must not emit bare WI');
});

test('EWE Wire Ring Sonkit output uses OWE prefix', () => {
  const out = runParkerSonkit('EWE-003160-12-14-6-CPC');
  assert.ok(out, 'empty Sonkit output');
  assert.ok(out.startsWith('OWE-'), 'expected OWE prefix, got: ' + out);
  assert.ok(!out.startsWith('WE-'), 'must not emit bare WE');
});

test('non-Wire Parker types keep their Sonkit type code (CI unchanged)', () => {
  const out = runParkerSonkit('ECI-003160-12-14-6-CPC');
  assert.ok(out.startsWith('CI-'), 'expected CI prefix, got: ' + out);
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
