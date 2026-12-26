/**
 * Catalog-verified tests for Technetics Group Machined Static Metal Seals decoder.
 * Samples and expected fields come from the official Machined Metal Seals Catalog PDF.
 */
'use strict';

const assert = require('assert');
const path = require('path');
const { decodeTechnetics } = require(path.join(__dirname, '..', 'js', 'technetics-decoder.js'));

function assertOk(pn, message) {
  const result = decodeTechnetics(pn);
  assert.strictEqual(result.ok, true, message || `expected success for ${pn}: ${result.error}`);
  return result;
}

function assertFail(pn, message) {
  const result = decodeTechnetics(pn);
  assert.strictEqual(result.ok, false, message || `expected failure for ${pn}`);
  assert.ok(result.error && String(result.error).length > 0, 'error message required');
  // No NaN leakage in serialized output
  const json = JSON.stringify(result);
  assert.ok(!json.includes('NaN'), `NaN must not appear for ${pn}: ${json}`);
  return result;
}

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failed += 1;
    console.error(`  ✗ ${name}`);
    console.error(`    ${err.message}`);
  }
}

console.log('Technetics machined static metal seals decoder\n');

// --- Five official catalog sample part numbers ---

test('9200-187-10250-12 08-(T) — page 17 ordering example', () => {
  const r = assertOk('9200-187-10250-12 08-(T)');
  assert.strictEqual(r.series, '9200');
  assert.strictEqual(r.crossSectionCode, '187');
  assert.strictEqual(r.crossSection, '3/16"');
  assert.strictEqual(r.nominalOdIn, '10.250');
  assert.strictEqual(r.materialCode, '12');
  assert.strictEqual(r.material, 'Custom 455');
  assert.strictEqual(r.coatingCode, '08');
  assert.strictEqual(r.coating, 'PTFE');
  assert.strictEqual(r.coatingThickness, '.0020"');
  assert.strictEqual(r.pressureTest, true);
});

test('8100-18-01-03 (T) — page 18 ordering example', () => {
  const r = assertOk('8100-18-01-03 (T)');
  assert.strictEqual(r.series, '8100');
  assert.strictEqual(r.dashSize, '18');
  assert.strictEqual(r.sealOd, '1.187');
  assert.strictEqual(r.cavityOd, '1.191');
  assert.strictEqual(r.cavityId, '1.017');
  assert.strictEqual(r.cavityHeight, '.096');
  assert.strictEqual(r.materialCode, '01');
  assert.strictEqual(r.material, 'INCONEL X-750');
  assert.strictEqual(r.coatingCode, '03');
  assert.strictEqual(r.coating, 'Gold');
  assert.strictEqual(r.coatingThickness, '.0003"');
  assert.strictEqual(r.pressureTest, true);
});

test('8100-24-1201 — page 12 Custom 455 material example', () => {
  const r = assertOk('8100-24-1201');
  assert.strictEqual(r.series, '8100');
  assert.strictEqual(r.dashSize, '24');
  assert.strictEqual(r.sealOd, '1.562');
  assert.strictEqual(r.cavityOd, '1.566');
  assert.strictEqual(r.cavityId, '1.392');
  assert.strictEqual(r.cavityHeight, '.096');
  assert.strictEqual(r.materialCode, '12');
  assert.strictEqual(r.material, 'Custom 455');
  assert.strictEqual(r.coatingCode, '01');
  assert.strictEqual(r.coating, 'Silver');
  assert.strictEqual(r.coatingThickness, '.0003"');
  assert.strictEqual(r.pressureTest, false);
});

test('8100-24-0103 — page 13 gold plating example', () => {
  const r = assertOk('8100-24-0103');
  assert.strictEqual(r.series, '8100');
  assert.strictEqual(r.dashSize, '24');
  assert.strictEqual(r.materialCode, '01');
  assert.strictEqual(r.material, 'INCONEL X-750');
  assert.strictEqual(r.coatingCode, '03');
  assert.strictEqual(r.coating, 'Gold');
  assert.strictEqual(r.coatingThickness, '.0003"');
  assert.strictEqual(r.pressureTest, false);
});

test('9300-036-0307 — page 19 coding example', () => {
  const r = assertOk('9300-036-0307');
  assert.strictEqual(r.series, '9300');
  assert.strictEqual(r.dashSize, '036');
  assert.strictEqual(r.cavityOd, '2.504');
  assert.strictEqual(r.dashGroup, '006 thru 036');
  assert.strictEqual(r.materialCode, '03');
  assert.strictEqual(r.material, 'INCONEL 718');
  assert.strictEqual(r.coatingCode, '07');
  assert.strictEqual(r.coating, 'Recrystalized Nickel');
  assert.strictEqual(r.coatingThickness, '.0010"');
  assert.strictEqual(r.pressureTest, false);
});

// --- Alternate punctuation / spacing ---

test('9200 spaced and concatenated material/coating forms', () => {
  const spaced = assertOk('9200-187-10250-12 08-(T)');
  const hyphen = assertOk('9200-187-10250-12-08-(T)');
  const concat = assertOk('9200-187-10250-1208-(T)');
  assert.strictEqual(spaced.materialCode, '12');
  assert.strictEqual(hyphen.materialCode, '12');
  assert.strictEqual(concat.materialCode, '12');
  assert.strictEqual(spaced.coatingCode, '08');
  assert.strictEqual(hyphen.coatingCode, '08');
  assert.strictEqual(concat.coatingCode, '08');
});

test('(T) optional with or without hyphen/space', () => {
  assert.strictEqual(assertOk('8100-18-01-03(T)').pressureTest, true);
  assert.strictEqual(assertOk('8100-18-01-03-(T)').pressureTest, true);
  assert.strictEqual(assertOk('8100-18-01-03 (T)').pressureTest, true);
  assert.strictEqual(assertOk('8100-18-0103').pressureTest, false);
});

// --- External-pressure / alternate series ---

test('external-pressure series 8101 / 9101 / 9201 / 9301', () => {
  const s8101 = assertOk('8101-18-01-03');
  assert.strictEqual(s8101.series, '8101');
  assert.ok(/external/i.test(s8101.seriesDescription));

  const s9101 = assertOk('9101-24-0103');
  assert.strictEqual(s9101.series, '9101');
  assert.ok(/external|vacuum/i.test(s9101.seriesDescription));

  const s9201 = assertOk('9201-187-10250-12 08');
  assert.strictEqual(s9201.series, '9201');
  assert.ok(/external/i.test(s9201.seriesDescription));

  const s9301 = assertOk('9301-036-0307');
  assert.strictEqual(s9301.series, '9301');
  assert.strictEqual(s9301.cavityId, '2.364');
  assert.ok(/external/i.test(s9301.seriesDescription));
});

test('1100 series (page 18 diagram)', () => {
  const r = assertOk('1100-18-01-03');
  assert.strictEqual(r.series, '1100');
  assert.strictEqual(r.dashSize, '18');
  assert.strictEqual(r.sealOd, '1.187');
  assert.ok(/bellows|pressure balanced|1100/i.test(r.seriesDescription));
});

test('9100 internal-pressure series', () => {
  const r = assertOk('9100-24-0108');
  assert.strictEqual(r.series, '9100');
  assert.strictEqual(r.coating, 'PTFE');
  assert.ok(/internal/i.test(r.seriesDescription));
});

// --- Special-order / unassigned / not-used codes ---

test('material 08 Not Used, 05 Special Order; coating 05 / 09 / 10', () => {
  const m08 = assertOk('9300-036-0800');
  assert.strictEqual(m08.materialCode, '08');
  assert.ok(/not used/i.test(m08.material));

  const m05 = assertOk('9300-036-0500');
  assert.strictEqual(m05.material, 'SPECIAL ORDER');

  const c05 = assertOk('9300-036-0105');
  assert.strictEqual(c05.coatingCode, '05');
  assert.strictEqual(c05.coating, 'SPECIAL ORDER');

  const c09 = assertOk('9300-036-0109');
  assert.strictEqual(c09.coatingCode, '09');
  assert.strictEqual(c09.coatingUnassigned, true);
  assert.ok(!c09.coating || c09.coating === '' || /unassigned|blank|not assigned/i.test(c09.coating));

  const c10 = assertOk('9300-036-0110');
  assert.strictEqual(c10.coatingCode, '10');
  assert.strictEqual(c10.coatingUnassigned, true);
});

test('catalog quirks: dash -28 equal OD/cavity; dash -40 printed cavity OD', () => {
  const d28 = assertOk('8100-28-0100');
  assert.strictEqual(d28.sealOd, '1.875');
  assert.strictEqual(d28.cavityOd, '1.875');

  const d40 = assertOk('8100-40-0100');
  assert.strictEqual(d40.sealOd, '3.375');
  assert.strictEqual(d40.cavityOd, '3.279'); // as printed — do not "correct"
});

test('no dash -3 in 8100 table', () => {
  assertFail('8100-3-0100');
});

// --- Malformed / partial inputs ---

test('malformed and partial inputs fail gracefully', () => {
  assertFail('');
  assertFail('   ');
  assertFail('8100');
  assertFail('8100-18');
  assertFail('8100-18-01');
  assertFail('9999-18-01-03');
  assertFail('HELICOFLEX-HN');
  assertFail('9200-999-10250-1208');
  assertFail('9300-999-0307');
  assertFail('abc');
  assertFail('8100-18-99-03'); // unknown material on this path still may fail or warn — material 99 not catalogued
});

test('partial numeric garbage does not yield NaN fields', () => {
  const cases = ['9200-187-ABCD-1208', '8100-XX-0103', '9300-036-XX07', null, undefined, '8100-18-01-03-(T)-EXTRA'];
  for (const pn of cases) {
    const r = decodeTechnetics(pn);
    const json = JSON.stringify(r);
    assert.ok(!json.includes('NaN'), `NaN in ${pn}: ${json}`);
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
