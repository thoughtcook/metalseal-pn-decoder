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

test('parker.html remaps Wire Ring WI→OWI/WE→OWE and O-Ring types in generateSonkitPN', () => {
  const fn = extractGenerateSonkitPN();
  assert.ok(/WI:\s*['"]OWI['"]/.test(fn) || (/type === ['"]WI['"]/.test(fn) && /OWI/.test(fn)), 'WI→OWI remap missing');
  assert.ok(/WE:\s*['"]OWE['"]/.test(fn) || (/type === ['"]WE['"]/.test(fn) && /OWE/.test(fn)), 'WE→OWE remap missing');
  assert.ok(/OI:\s*['"]OVI['"]/.test(fn), 'OI→OVI remap missing');
  assert.ok(/OE:\s*['"]OVE['"]/.test(fn), 'OE→OVE remap missing');
  assert.ok(/ON:\s*['"]OI['"]/.test(fn), 'ON→OI remap missing');
  assert.ok(/OM:\s*['"]OE['"]/.test(fn), 'OM→OE remap missing');
  assert.ok(/OP:\s*['"]OGI['"]/.test(fn), 'OP→OGI remap missing');
  assert.ok(/OR:\s*['"]OGE['"]/.test(fn), 'OR→OGE remap missing');
  // Input parser sealTypes must still accept WI/WE and O-Ring types
  assert.ok(/"WI":\s*"Metal Wire Ring/.test(html));
  assert.ok(/"WE":\s*"Metal Wire Ring/.test(html));
  assert.ok(/"OI":\s*"Metal O-Ring, ID Vented/.test(html));
  assert.ok(/"OE":\s*"Metal O-Ring, OD Vented/.test(html));
});

test('EOI / MOI Vented Internal O-Ring maps to Sonkit OVI (OD)', () => {
  const outE = runParkerSonkit('EOI-002500-05-01-1-CPC');
  assert.ok(outE.startsWith('OVI-OD'), 'expected OVI-OD prefix for EOI, got: ' + outE);
  const outM = runParkerSonkit('MOI-005000-05-01-1-CPC');
  assert.ok(outM.startsWith('OVI-OD'), 'expected OVI-OD prefix for MOI, got: ' + outM);
});

test('EOE / MOE Vented External O-Ring maps to Sonkit OVE (ID)', () => {
  const outE = runParkerSonkit('EOE-002500-05-01-1-CPC');
  assert.ok(outE.startsWith('OVE-ID'), 'expected OVE-ID prefix for EOE, got: ' + outE);
  const outM = runParkerSonkit('MOE-005000-05-01-1-CPC');
  assert.ok(outM.startsWith('OVE-ID'), 'expected OVE-ID prefix for MOE, got: ' + outM);
});

test('EON / EOM Plain O-Ring maps to Sonkit OI (OD) / OE (ID)', () => {
  const outN = runParkerSonkit('EON-002500-05-01-1-CPC');
  assert.ok(outN.startsWith('OI-OD'), 'expected OI-OD prefix for EON, got: ' + outN);
  const outM = runParkerSonkit('EOM-002500-05-01-1-CPC');
  assert.ok(outM.startsWith('OE-ID'), 'expected OE-ID prefix for EOM, got: ' + outM);
});

test('EOP / EOR Pressure-Filled O-Ring maps to Sonkit OGI (OD) / OGE (ID)', () => {
  const outP = runParkerSonkit('EOP-002500-05-01-1-CPC');
  assert.ok(outP.startsWith('OGI-OD'), 'expected OGI-OD prefix for EOP, got: ' + outP);
  const outR = runParkerSonkit('EOR-002500-05-01-1-CPC');
  assert.ok(outR.startsWith('OGE-ID'), 'expected OGE-ID prefix for EOR, got: ' + outR);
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
