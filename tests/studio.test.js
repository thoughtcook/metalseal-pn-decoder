const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { detect, normalize } = require('../js/studio.js');

for (const brand of ['parker','htms','jetseal','technetics','garlock','trelleborg','eaton']) {
  test('Route all published ' + brand + ' sample buttons', () => {
    const html = fs.readFileSync(path.join(__dirname,'..',brand+'.html'),'utf8');
    const examples = [...html.matchAll(/onclick="fillExample\('([^']+)'\)"/g)];
    assert.ok(examples.length > 0);
    for (const [, sample] of examples) {
      assert.equal(detect(normalize(sample)), brand, sample);
      assert.equal(detect(normalize(' ' + sample.toLowerCase().replaceAll('-',' – ') + ' ')), brand, sample);
    }
    assert.match(html,/addEventListener\('translationsReady', function applyPnQueryParam/);
  });
}

test('Distinguish HTMS JCE and JETSEAL JCE by catalog syntax', () => {
  assert.equal(detect('JCE-005000-4.00M-2/E-1-S50'),'htms');
  assert.equal(detect('JCE 02707-030101-SSA'),'jetseal');
});

test('Incomplete or unidentified prefixes leave the manufacturer undecided', () => {
  for (const s of ['','JCE','ECI','ABC-111111-12-1-6','614','hello','U2312-','MOT']) {
    assert.equal(detect(normalize(s)),null);
  }
});
