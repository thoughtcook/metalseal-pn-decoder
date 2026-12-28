#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const { decodeTechnetics } = require('../js/technetics-decoder.js');
const { decodeGarlock } = require('../js/garlock-decoder.js');
const { decodeTrelleborg } = require('../js/trelleborg-decoder.js');
const { decodeEaton } = require('../js/eaton-decoder.js');
const { decodeJetseal } = require('../js/jetseal-decoder.js');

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

function exists(rel) {
  return fs.existsSync(path.join(root, rel));
}

function extractJsonLdBlocks(html) {
  const blocks = [];
  const re = /<script\s+type=["']application\/ld\+json["']>\s*([\s\S]*?)\s*<\/script>/gi;
  let m;
  while ((m = re.exec(html))) {
    blocks.push(JSON.parse(m[1]));
  }
  return blocks;
}

function flattenGraph(doc) {
  if (Array.isArray(doc)) return doc;
  if (doc && Array.isArray(doc['@graph'])) return doc['@graph'];
  return doc ? [doc] : [];
}

function hasType(nodes, typeName) {
  return nodes.some((n) => {
    const t = n && n['@type'];
    if (Array.isArray(t)) return t.includes(typeName);
    return t === typeName;
  });
}

function metaContent(html, attrName, attrValue) {
  const re = new RegExp(
    `<meta[^>]+${attrName}=["']${attrValue}["'][^>]*content=["']([^"']*)["'][^>]*>|<meta[^>]+content=["']([^"']*)["'][^>]*${attrName}=["']${attrValue}["'][^>]*>`,
    'i'
  );
  const m = html.match(re);
  return m ? m[1] || m[2] : null;
}

function canonicalHref(html) {
  const m = html.match(/<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>|<link[^>]+href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*>/i);
  return m ? m[1] || m[2] : null;
}

function extractWorkedExampleCodes(html, brand) {
  // Prefer codes listed inside #geo-reference worked examples as <code>...</code>
  const section = html.match(/id=["']geo-reference["'][\s\S]*?(?=<section|<\/body>)/i);
  const chunk = section ? section[0] : html;
  const codes = new Set();
  const codeRe = /<code>([^<]+)<\/code>/g;
  let m;
  while ((m = codeRe.exec(chunk))) {
    const v = m[1].trim();
    if (brand === 'parker' && /^[EM][A-Z]{2}-/.test(v)) codes.add(v);
    if (brand === 'htms' && /^[A-Z]{2,3}-/.test(v)) codes.add(v);
    if (brand === 'technetics' && /^\d{4}-/.test(v)) codes.add(v);
    if (brand === 'garlock' && /^U[0-9A-X]/i.test(v)) codes.add(v);
    if (brand === 'trelleborg' && /^M[OC][TVWXY]/i.test(v)) codes.add(v);
    if (brand === 'eaton' && /^(61|62|63|66|67|68|69|80).+-\d{4}-C$/i.test(v)) codes.add(v);
    if (brand === 'jetseal' && /^J[A-Z]{2}\s?\d{5}-/i.test(v)) codes.add(v);
  }
  return [...codes];
}

function extractFillExamples(html) {
  const out = [];
  const re = /fillExample\(['"]([^'"]+)['"]\)/g;
  let m;
  while ((m = re.exec(html))) out.push(m[1]);
  return out;
}

function parseParker(pn, tables) {
  const input = String(pn).trim().toUpperCase();
  const regex = /^([EM])([A-Z]{2})-?(\d{5,7})-?(\d{1,2})-?(\d{2})-?(\d)(?:-?([A-Z0-9]{1,5}))?$/;
  const match = input.match(regex);
  assert.ok(match, `Parker PN does not match regex: ${pn}`);
  const type = match[2];
  const material = match[5];
  const temper = match[6];
  assert.ok(tables.sealTypes[type], `Unknown Parker seal type ${type}`);
  assert.ok(tables.materials[material], `Unknown Parker material ${material}`);
  assert.ok(tables.tempers[temper], `Unknown Parker temper ${temper}`);
  return true;
}

function parseHtms(pn, tables) {
  const input = String(pn).trim().toUpperCase();
  const parts = input.split('-');
  assert.ok(parts.length >= 6, `HTMS PN needs >=6 segments: ${pn}`);
  const type = parts[0];
  assert.ok(tables.sealDescriptions[type], `Unknown HTMS type ${type}`);
  const matParts = parts[3].split('/');
  assert.ok(matParts[0] in tables.materials, `Unknown HTMS base material ${matParts[0]}`);
  if (matParts[1] != null) {
    assert.ok(matParts[1] in tables.materials, `Unknown HTMS spring material ${matParts[1]}`);
  }
  assert.ok(tables.heatTreatments[parts[4]], `Unknown HTMS heat treatment ${parts[4]}`);
  return true;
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

// --- Root discovery files ---
test('robots.txt allows bots and declares sitemap', () => {
  const txt = read('robots.txt');
  assert.ok(/User-agent:\s*\*/i.test(txt));
  for (const bot of ['OAI-SearchBot', 'GPTBot', 'PerplexityBot', 'ClaudeBot']) {
    assert.ok(txt.includes(bot), `Missing ${bot}`);
  }
  assert.ok(txt.includes('Sitemap: https://www.metalseal-pn-decoder.com/sitemap.xml'));
});

test('sitemap.xml lists core decoder URLs with lastmod 2026-12-27', () => {
  const xml = read('sitemap.xml');
  for (const loc of [
    'https://www.metalseal-pn-decoder.com/',
    'https://www.metalseal-pn-decoder.com/parker',
    'https://www.metalseal-pn-decoder.com/htms',
    'https://www.metalseal-pn-decoder.com/technetics',
    'https://www.metalseal-pn-decoder.com/garlock',
    'https://www.metalseal-pn-decoder.com/trelleborg',
    'https://www.metalseal-pn-decoder.com/eaton',
    'https://www.metalseal-pn-decoder.com/jetseal',
    'https://www.metalseal-pn-decoder.com/guides/',
  ]) {
    assert.ok(xml.includes(`<loc>${loc}</loc>`), `Missing ${loc}`);
  }
  assert.ok(xml.includes('<lastmod>2026-12-27</lastmod>'));
});

test('llms.txt indexes all brand decoders and verified examples', () => {
  const txt = read('llms.txt');
  for (const brand of ['Parker', 'HTMS', 'Technetics', 'Garlock', 'Trelleborg', 'Eaton', 'JETSEAL']) {
    assert.ok(txt.includes(brand), `llms.txt missing ${brand}`);
  }
  for (const pn of [
    'ECI-003160-12-14-6-CPC',
    'CI-009931-3.96M-2/0-1-SN50',
    '9200-187-10250-12 08-(T)',
    'U2312-03625SEA',
    'MOTCG1000-1HS',
    '614A91-0036-C',
    'JCI 02707-030101-SSA',
  ]) {
    assert.ok(txt.includes(pn), `llms.txt missing example ${pn}`);
  }
  assert.ok(txt.includes('https://www.metalseal-pn-decoder.com/parker'));
  assert.ok(txt.includes('MOR 4'));
  assert.ok(txt.includes('9900247GBGA0425'));
  assert.ok(txt.includes('TF100-35D'));
});

// --- Page SEO ---
const pages = [
  { file: 'index.html', canonical: 'https://www.metalseal-pn-decoder.com/', faq: false, types: ['WebSite', 'ItemList'] },
  { file: 'parker.html', canonical: 'https://www.metalseal-pn-decoder.com/parker', faq: true, types: ['WebApplication', 'FAQPage'] },
  { file: 'htms.html', canonical: 'https://www.metalseal-pn-decoder.com/htms', faq: true, types: ['WebApplication', 'FAQPage'] },
  { file: 'technetics.html', canonical: 'https://www.metalseal-pn-decoder.com/technetics', faq: true, types: ['WebApplication', 'FAQPage'] },
  { file: 'garlock.html', canonical: 'https://www.metalseal-pn-decoder.com/garlock', faq: true, types: ['WebApplication', 'FAQPage'] },
  { file: 'trelleborg.html', canonical: 'https://www.metalseal-pn-decoder.com/trelleborg', faq: true, types: ['WebApplication', 'FAQPage'] },
  { file: 'eaton.html', canonical: 'https://www.metalseal-pn-decoder.com/eaton', faq: true, types: ['WebApplication', 'FAQPage'] },
  { file: 'jetseal.html', canonical: 'https://www.metalseal-pn-decoder.com/jetseal', faq: true, types: ['WebApplication', 'FAQPage'] },
];

for (const page of pages) {
  test(`${page.file} has canonical, description, parseable JSON-LD`, () => {
    const html = read(page.file);
    assert.strictEqual(canonicalHref(html), page.canonical);
    const desc = metaContent(html, 'name', 'description');
    assert.ok(desc && desc.length > 40, 'meta description missing/short');
    const blocks = extractJsonLdBlocks(html);
    assert.ok(blocks.length >= 1, 'JSON-LD missing');
    const nodes = blocks.flatMap(flattenGraph);
    for (const t of page.types) {
      assert.ok(hasType(nodes, t), `${page.file} missing @type ${t}`);
    }
    if (page.faq) {
      assert.ok(hasType(nodes, 'FAQPage'), `${page.file} missing FAQPage`);
      assert.ok(/id=["']geo-reference["']/.test(html), `${page.file} missing geo-reference`);
    }
  });
}

// --- Media assets ---
test('index.html preview videos reference existing lightweight assets', () => {
  const html = read('index.html');
  assert.ok(!html.includes('preview.gif'), 'GIF embeds should be removed from index.html');
  const brands = ['parker', 'htms', 'technetics', 'garlock', 'trelleborg', 'eaton', 'jetseal'];
  // Original GIF byte sizes (pre-conversion). Brands without a legacy GIF use a
  // 2.5 MB baseline so the lightweight video must stay under ~875 KB total.
  const gifBytes = {
    parker: 2593316,
    htms: 5113477,
    technetics: 6742953,
    garlock: 11235007,
    trelleborg: 2500000,
    eaton: 2500000,
    jetseal: 2500000,
  };
  for (const b of brands) {
    assert.ok(html.includes(`${b}-preview.webm`));
    assert.ok(html.includes(`${b}-preview.mp4`));
    assert.ok(html.includes(`${b}-preview-poster.webp`));
    assert.ok(exists(`${b}-preview.webm`), `missing ${b}-preview.webm`);
    assert.ok(exists(`${b}-preview.mp4`), `missing ${b}-preview.mp4`);
    assert.ok(exists(`${b}-preview-poster.webp`), `missing ${b}-preview-poster.webp`);
    const total =
      fs.statSync(path.join(root, `${b}-preview.webm`)).size +
      fs.statSync(path.join(root, `${b}-preview.mp4`)).size +
      fs.statSync(path.join(root, `${b}-preview-poster.webp`)).size;
    assert.ok(total < gifBytes[b] * 0.35, `${b} media not dramatically smaller than GIF (${total} vs ${gifBytes[b]})`);
  }
  assert.ok(html.includes('IntersectionObserver') || html.includes('preview-video'), 'preview video markup/observer expected');
});

test('legacy preview GIFs are removed from the site root', () => {
  for (const b of ['parker', 'htms', 'technetics', 'garlock', 'trelleborg', 'eaton', 'jetseal']) {
    assert.ok(!exists(`${b}-preview.gif`), `${b}-preview.gif should be deleted`);
  }
});

// --- ?pn= wiring ---
test('?pn= auto-decode is wired on all seven brand pages', () => {
  const checks = [
    ['parker.html', 'partNumberInput', 'decodeParker'],
    ['htms.html', 'htmsInput', 'decodeHTMS'],
    ['technetics.html', 'techneticsInput', 'decodeTechneticsUI'],
    ['garlock.html', 'garlockInput', 'decodeGarlockUI'],
    ['trelleborg.html', 'trelleborgInput', 'decodeTrelleborgUI'],
    ['eaton.html', 'eatonInput', 'decodeEatonUI'],
    ['jetseal.html', 'jetsealInput', 'decodeJetsealUI'],
  ];
  for (const [file, inputId, decodeFn] of checks) {
    const html = read(file);
    assert.ok(html.includes('applyPnQueryParam') || /URLSearchParams[\s\S]*get\(['"]pn['"]\)/.test(html), `${file} missing ?pn= handler`);
    assert.ok(html.includes(inputId), `${file} missing input ${inputId}`);
    assert.ok(html.includes(decodeFn), `${file} missing decode call ${decodeFn}`);
  }
});

// --- Worked examples decode ---
test('Parker worked / fill examples parse against decoder tables', () => {
  const html = read('parker.html');
  const tables = {
    sealTypes: extractObjectLiteral(html, 'sealTypes'),
    materials: extractObjectLiteral(html, 'materials'),
    tempers: extractObjectLiteral(html, 'tempers'),
  };
  const examples = [...new Set([...extractFillExamples(html), ...extractWorkedExampleCodes(html, 'parker')])];
  assert.ok(examples.length >= 4, 'expected >=4 Parker examples');
  for (const pn of examples) parseParker(pn, tables);
});

test('HTMS worked / fill examples parse against decoder tables', () => {
  const html = read('htms.html');
  const tables = {
    sealDescriptions: extractObjectLiteral(html, 'sealDescriptions'),
    materials: extractObjectLiteral(html, 'materials'),
    heatTreatments: extractObjectLiteral(html, 'heatTreatments'),
  };
  const examples = [...new Set([...extractFillExamples(html), ...extractWorkedExampleCodes(html, 'htms')])];
  assert.ok(examples.length >= 3, 'expected >=3 HTMS examples');
  for (const pn of examples) parseHtms(pn, tables);
});

test('Technetics worked / fill examples decode via TechneticsDecoder', () => {
  const html = read('technetics.html');
  const examples = [...new Set([...extractFillExamples(html), ...extractWorkedExampleCodes(html, 'technetics')])];
  assert.ok(examples.length >= 5, 'expected >=5 Technetics examples');
  for (const pn of examples) {
    const result = decodeTechnetics(pn);
    assert.ok(result.ok, `Technetics decode failed for ${pn}: ${result.error}`);
  }
});

test('Garlock worked / fill examples decode via GarlockDecoder', () => {
  const html = read('garlock.html');
  const examples = [...new Set([...extractFillExamples(html), ...extractWorkedExampleCodes(html, 'garlock')])];
  assert.ok(examples.length >= 4, 'expected >=4 Garlock examples');
  for (const pn of examples) {
    const result = decodeGarlock(pn);
    assert.ok(result.ok, `Garlock decode failed for ${pn}: ${result.error}`);
  }
});

test('Trelleborg worked / fill examples decode via TrelleborgDecoder', () => {
  const html = read('trelleborg.html');
  const examples = [...new Set([...extractFillExamples(html), ...extractWorkedExampleCodes(html, 'trelleborg')])];
  assert.ok(examples.length >= 7, 'expected >=7 Trelleborg examples');
  for (const pn of examples) {
    const result = decodeTrelleborg(pn);
    assert.ok(result.ok, `Trelleborg decode failed for ${pn}: ${result.error}`);
  }
});

test('Eaton worked / fill examples decode via EatonDecoder', () => {
  const html = read('eaton.html');
  const examples = [...new Set([...extractFillExamples(html), ...extractWorkedExampleCodes(html, 'eaton')])];
  assert.ok(examples.length >= 5, 'expected >=5 Eaton examples');
  for (const pn of examples) {
    const result = decodeEaton(pn);
    // Allow partial success for documented catalog edge cases (e.g. boss 0036) only if not used as fillExample
    assert.ok(result.ok || result.partial, `Eaton decode failed for ${pn}: ${result.error}`);
    if (!result.ok) {
      // fillExamples should still be fully ok
      const fills = extractFillExamples(html);
      if (fills.includes(pn)) {
        assert.ok(result.ok, `fillExample ${pn} must fully decode: ${result.error}`);
      }
    }
  }
});

test('brand pages include cross-links and inquiry CTA', () => {
  for (const file of ['parker.html', 'htms.html', 'technetics.html', 'garlock.html', 'trelleborg.html', 'eaton.html', 'jetseal.html']) {
    const html = read(file);
    assert.ok(html.includes('href="/"'), `${file} missing home link`);
    assert.ok(/openInquiryModal|btn-send-inquiry|Send Inquiry/i.test(html), `${file} missing inquiry CTA`);
    assert.ok(html.includes('href="/trelleborg"') || file === 'trelleborg.html', `${file} missing Trelleborg cross-link`);
    assert.ok(html.includes('href="/eaton"') || file === 'eaton.html', `${file} missing Eaton cross-link`);
  }
});

test('JETSEAL worked / fill examples decode via JetsealDecoder', () => {
  const html = read('jetseal.html');
  const examples = [...new Set([...extractFillExamples(html), ...extractWorkedExampleCodes(html, 'jetseal')])];
  assert.ok(examples.length >= 5, 'expected >=5 JETSEAL examples');
  for (const pn of examples) {
    const r = decodeJetseal(pn);
    assert.strictEqual(r.ok, true, `JETSEAL example failed: ${pn} — ${r.error}`);
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);

