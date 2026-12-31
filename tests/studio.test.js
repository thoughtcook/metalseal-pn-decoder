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

test('Homepage comments section and live scoreboard are directly visible (not collapsed inside details)', () => {
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  assert.doesNotMatch(html, /<details[^>]*>\s*<summary>\s*Feedback and sharing\s*<\/summary>/i);
  assert.match(html, /<section class="comments-section" id="comments"/);
  const brandSection = html.match(/<section id="brand-selection"[\s\S]*?<\/section>/)?.[0] || '';
  assert.match(brandSection, /id="brandScoreboard"/);
  const catalogsDetails = html.match(/<details id="catalogs"[\s\S]*?<\/details>/)?.[0] || '';
  assert.doesNotMatch(catalogsDetails, /id="brandScoreboard"/);
  assert.match(html, /fetch\(`\/api\/get-comments\?page=/);
  assert.match(html, /fetch\('\/api\/submit-comment'/);
  assert.doesNotMatch(html, /\/api\/(?:get-comments|submit-comment)\.js/);
  assert.match(html, /escapeHtml\(comment\.company_name\)/);
  assert.match(html, /typeof grecaptcha !== 'undefined'/);
});
