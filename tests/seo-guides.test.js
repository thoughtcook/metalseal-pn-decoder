#!/usr/bin/env node
'use strict';

const assert = require('assert');
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const SITE = 'https://www.metalseal-pn-decoder.com';
const INDEXNOW_KEY = '02d32b3e7a690cb987c86a936e75fce8';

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
  const m = html.match(
    /<link[^>]+rel=["']canonical["'][^>]*href=["']([^"']+)["'][^>]*>|<link[^>]+href=["']([^"']+)["'][^>]*rel=["']canonical["'][^>]*>/i
  );
  return m ? m[1] || m[2] : null;
}

function titleText(html) {
  const m = html.match(/<title>([^<]*)<\/title>/i);
  return m ? m[1].trim() : null;
}

function sitemapLocs() {
  const xml = read('sitemap.xml');
  const locs = [];
  const re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let m;
  while ((m = re.exec(xml))) locs.push(m[1].trim());
  return locs;
}

function urlToFile(loc) {
  assert.ok(loc.startsWith(SITE + '/'), `unexpected host in ${loc}`);
  let rel = loc.slice((SITE + '/').length);
  if (rel === '' || rel === '/') return 'index.html';
  if (rel.endsWith('/')) rel += 'index.html';
  return rel;
}

const EXPECTED_URLS = [
  `${SITE}/`,
  `${SITE}/parker.html`,
  `${SITE}/htms.html`,
  `${SITE}/technetics.html`,
  `${SITE}/garlock.html`,
  `${SITE}/trelleborg.html`,
  `${SITE}/eaton.html`,
  `${SITE}/guides/`,
  `${SITE}/guides/parker-c-ring-part-number.html`,
  `${SITE}/guides/parker-o-ring-part-number.html`,
  `${SITE}/guides/parker-e-ring-u-ring-wire-ring.html`,
  `${SITE}/guides/parker-metal-seal-material-plating-codes.html`,
  `${SITE}/guides/htms-metal-o-ring-oi-ovi-ogi.html`,
  `${SITE}/guides/htms-metal-c-ring-ci-ce-cse-jce.html`,
  `${SITE}/guides/htms-specialty-radial-oysterseal-commaseal.html`,
  `${SITE}/guides/trelleborg-wills-rings-o-mot-mov-mow.html`,
  `${SITE}/guides/trelleborg-wills-rings-c-mcx-mcy.html`,
  `${SITE}/guides/trelleborg-wills-rings-material-coating-codes.html`,
  `${SITE}/guides/eaton-c-seal-61-62-63-decoder.html`,
  `${SITE}/guides/eaton-e-seal-66-69-decoder.html`,
  `${SITE}/guides/eaton-boss-seal-80-and-plating-codes.html`,
  `${SITE}/guides/garlock-mor4-metal-o-ring-decoder.html`,
  `${SITE}/guides/garlock-metal-o-ring-material-plating.html`,
  `${SITE}/guides/technetics-machined-static-metal-seals.html`,
  `${SITE}/guides/technetics-helicoflex-hn-hnv-cross-reference.html`,
  `${SITE}/guides/metal-o-ring-vs-c-ring-vs-e-ring.html`,
  `${SITE}/guides/parker-metal-seal-cross-reference.html`,
  `${SITE}/guides/htms-metal-seal-cross-reference.html`,
  `${SITE}/guides/trelleborg-wills-rings-cross-reference.html`,
  `${SITE}/guides/eaton-metal-seal-cross-reference.html`,
  `${SITE}/guides/garlock-metal-o-ring-cross-reference.html`,
  `${SITE}/guides/technetics-metal-seal-cross-reference.html`,
];

test('sitemap.xml lists exactly 32 canonical URLs', () => {
  const locs = sitemapLocs();
  assert.strictEqual(locs.length, 32, `expected 32 URLs, got ${locs.length}`);
  for (const u of EXPECTED_URLS) {
    assert.ok(locs.includes(u), `missing ${u}`);
  }
  assert.ok(read('sitemap.xml').includes('<lastmod>2026-12-27</lastmod>'));
});

test('every sitemap URL maps to an existing HTML file', () => {
  for (const loc of sitemapLocs()) {
    const file = urlToFile(loc);
    assert.ok(exists(file), `missing file for ${loc} → ${file}`);
  }
});

const guideFiles = fs
  .readdirSync(path.join(root, 'guides'))
  .filter((f) => f.endsWith('.html'))
  .sort();

test('guides/ contains hub + 24 guide pages (25 HTML files)', () => {
  assert.strictEqual(guideFiles.length, 25);
  assert.ok(guideFiles.includes('index.html'));
});

test('guide pages have unique titles, descriptions, matching canonicals, JSON-LD, badge, disclaimer', () => {
  const titles = new Set();
  const descs = new Set();

  for (const file of guideFiles) {
    const rel = path.join('guides', file);
    const html = read(rel);
    const title = titleText(html);
    const desc = metaContent(html, 'name', 'description');
    const canon = canonicalHref(html);
    const expectedCanon =
      file === 'index.html' ? `${SITE}/guides/` : `${SITE}/guides/${file}`;

    assert.ok(title && title.length > 10, `${rel} title missing/short`);
    assert.ok(!titles.has(title), `duplicate title: ${title}`);
    titles.add(title);

    assert.ok(desc && desc.length > 40, `${rel} description missing/short`);
    assert.ok(!descs.has(desc), `duplicate description on ${rel}`);
    descs.add(desc);

    assert.strictEqual(canon, expectedCanon, `${rel} canonical mismatch`);

    const blocks = extractJsonLdBlocks(html);
    assert.ok(blocks.length >= 1, `${rel} missing JSON-LD`);
    const nodes = blocks.flatMap(flattenGraph);
    assert.ok(hasType(nodes, 'BreadcrumbList'), `${rel} missing BreadcrumbList`);
    assert.ok(hasType(nodes, 'TechArticle'), `${rel} missing TechArticle`);
    assert.ok(hasType(nodes, 'FAQPage'), `${rel} missing FAQPage`);

    assert.ok(
      html.includes('Independent Metal Seal Decoder') && html.includes('Powered by'),
      `${rel} missing Sonkit independent badge`
    );
    assert.ok(
      html.includes('Trademark &amp; Engineering Cross-Reference Disclaimer') ||
        html.includes('Trademark & Engineering Cross-Reference Disclaimer'),
      `${rel} missing trademark disclaimer`
    );
    assert.ok(
      html.includes('Suggested Equivalents') || html.includes('Suggested Equivalent'),
      `${rel} missing Suggested Equivalent language`
    );
  }
});

test('guide pages have zero broken internal relative links', () => {
  for (const file of guideFiles) {
    const rel = path.join('guides', file);
    const html = read(rel);
    const hrefs = [];
    const re = /href=["']([^"'#]+)["']/gi;
    let m;
    while ((m = re.exec(html))) {
      const href = m[1];
      if (/^(https?:|mailto:|tel:)/i.test(href)) continue;
      hrefs.push(href);
    }
    for (const href of hrefs) {
      const bare = href.split('?')[0].split('#')[0];
      if (!bare) continue;
      const target = path.normalize(path.join(root, 'guides', bare));
      assert.ok(
        fs.existsSync(target),
        `${rel} broken relative link ${href} → ${path.relative(root, target)}`
      );
    }
  }
});

test('IndexNow key file exists and matches ping-indexnow.mjs', () => {
  const keyFile = `${INDEXNOW_KEY}.txt`;
  assert.ok(exists(keyFile), `missing ${keyFile}`);
  const onDisk = read(keyFile).trim();
  assert.strictEqual(onDisk, INDEXNOW_KEY);
  assert.strictEqual(onDisk.length, 32);
  assert.ok(/^[0-9a-f]{32}$/.test(onDisk));

  const script = read('scripts/ping-indexnow.mjs');
  assert.ok(script.includes(`KEY = '${INDEXNOW_KEY}'`) || script.includes(`KEY = "${INDEXNOW_KEY}"`));
  assert.ok(script.includes('api.indexnow.org/indexnow'));
  assert.ok(script.includes('www.metalseal-pn-decoder.com'));
  assert.ok(script.includes('keyLocation'));
});

test('portal and brand pages link to guides', () => {
  const index = read('index.html');
  assert.ok(index.includes('href="guides/"') || index.includes("href='guides/'"));
  assert.ok(index.includes('Engineering Reference'));
  for (const brand of ['parker', 'htms', 'technetics', 'garlock', 'trelleborg', 'eaton']) {
    const html = read(`${brand}.html`);
    assert.ok(html.includes('related-guides-bar'), `${brand}.html missing related-guides-bar`);
    assert.ok(html.includes('guides/'), `${brand}.html missing guides links`);
  }
});

test('guide pages keep high-contrast quote CTA and unclipped dark hero', () => {
  for (const file of guideFiles) {
    const html = read(path.join('guides', file));
    assert.ok(
      html.includes('background: #0F172A') || html.includes('background:#0F172A'),
      `${file} hero should be solid dark, not a mid-cut gradient`
    );
    assert.ok(!/guide-main \{[^}]*margin:\s*-/.test(html), `${file} guide-main must not use negative margin`);
    assert.ok(!html.includes('#F6F7F9 55%') && !html.includes('#F6F7F9 50%'), `${file} still has clipped hero gradient`);
    if (html.includes('btn-sonkit-quote')) {
      assert.ok(
        html.includes('background: #ffffff !important') && html.includes('color: #0f766e !important'),
        `${file} quote CTA must be white bg + teal text`
      );
    }
  }
});

test('llms.txt lists guides hub and key series / cross-reference pages', () => {
  const txt = read('llms.txt');
  assert.ok(txt.includes('/guides/'));
  for (const slug of [
    'parker-c-ring-part-number.html',
    'htms-metal-o-ring-oi-ovi-ogi.html',
    'trelleborg-wills-rings-o-mot-mov-mow.html',
    'eaton-c-seal-61-62-63-decoder.html',
    'garlock-mor4-metal-o-ring-decoder.html',
    'technetics-machined-static-metal-seals.html',
    'metal-o-ring-vs-c-ring-vs-e-ring.html',
    'parker-metal-seal-cross-reference.html',
  ]) {
    assert.ok(txt.includes(slug), `llms.txt missing ${slug}`);
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
