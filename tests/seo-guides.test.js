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
  if (rel.endsWith('/')) return rel + 'index.html';
  if (!path.extname(rel)) return rel + '.html';
  return rel;
}

const EXPECTED_URLS = [
  `${SITE}/`,
  `${SITE}/parker`,
  `${SITE}/htms`,
  `${SITE}/technetics`,
  `${SITE}/garlock`,
  `${SITE}/trelleborg`,
  `${SITE}/eaton`,
  `${SITE}/jetseal`,
  `${SITE}/guides/`,
  `${SITE}/guides/parker-c-ring-part-number`,
  `${SITE}/guides/parker-o-ring-part-number`,
  `${SITE}/guides/parker-e-ring-u-ring-wire-ring`,
  `${SITE}/guides/parker-metal-seal-material-plating-codes`,
  `${SITE}/guides/htms-metal-o-ring-oi-ovi-ogi`,
  `${SITE}/guides/htms-metal-c-ring-ci-ce-cse-jce`,
  `${SITE}/guides/htms-specialty-radial-oysterseal-commaseal`,
  `${SITE}/guides/trelleborg-wills-rings-o-mot-mov-mow`,
  `${SITE}/guides/trelleborg-wills-rings-c-mcx-mcy`,
  `${SITE}/guides/trelleborg-wills-rings-material-coating-codes`,
  `${SITE}/guides/eaton-c-seal-61-62-63-decoder`,
  `${SITE}/guides/eaton-e-seal-66-69-decoder`,
  `${SITE}/guides/eaton-boss-seal-80-and-plating-codes`,
  `${SITE}/guides/garlock-mor4-metal-o-ring-decoder`,
  `${SITE}/guides/garlock-metal-o-ring-material-plating`,
  `${SITE}/guides/technetics-machined-static-metal-seals`,
  `${SITE}/guides/technetics-helicoflex-hn-hnv-cross-reference`,
  `${SITE}/guides/metal-o-ring-vs-c-ring-vs-e-ring`,
  `${SITE}/guides/parker-metal-seal-cross-reference`,
  `${SITE}/guides/htms-metal-seal-cross-reference`,
  `${SITE}/guides/trelleborg-wills-rings-cross-reference`,
  `${SITE}/guides/eaton-metal-seal-cross-reference`,
  `${SITE}/guides/garlock-metal-o-ring-cross-reference`,
  `${SITE}/guides/technetics-metal-seal-cross-reference`,
];

test('vercel.json enables cleanUrls', () => {
  const cfg = JSON.parse(read('vercel.json'));
  assert.strictEqual(cfg.cleanUrls, true);
});

test('sitemap.xml lists exactly 33 canonical URLs', () => {
  const locs = sitemapLocs();
  assert.strictEqual(locs.length, 33, `expected 33 URLs, got ${locs.length}`);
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
      file === 'index.html'
        ? `${SITE}/guides/`
        : `${SITE}/guides/${file.replace(/\.html$/, '')}`;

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
      let target;
      if (bare === '/') {
        target = path.join(root, 'index.html');
      } else if (bare.startsWith('/')) {
        const sub = bare.slice(1);
        target = sub.endsWith('/')
          ? path.join(root, sub, 'index.html')
          : path.extname(sub)
            ? path.join(root, sub)
            : path.join(root, sub + '.html');
      } else {
        target = path.normalize(path.join(root, 'guides', bare));
      }
      assert.ok(
        fs.existsSync(target),
        `${rel} broken internal link ${href} → ${path.relative(root, target)}`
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
  assert.ok(index.includes('href="/guides/"') || index.includes("href='/guides/'"));
  assert.ok(index.includes('Engineering Reference'));
  for (const brand of ['parker', 'htms', 'technetics', 'garlock', 'trelleborg', 'eaton']) {
    const html = read(`${brand}.html`);
    assert.ok(html.includes('related-guides-bar'), `${brand}.html missing related-guides-bar`);
    assert.ok(html.includes('/guides/'), `${brand}.html missing guides links`);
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
        html.includes('background: #ffffff !important') && html.includes('color: #104db9 !important'),
        `${file} quote CTA must be white bg + high-contrast studio blue text`
      );
    }
  }
});

test('llms.txt lists guides hub and key series / cross-reference pages', () => {
  const txt = read('llms.txt');
  assert.ok(txt.includes('/guides/'));
  for (const slug of [
    '/guides/parker-c-ring-part-number',
    '/guides/htms-metal-o-ring-oi-ovi-ogi',
    '/guides/trelleborg-wills-rings-o-mot-mov-mow',
    '/guides/eaton-c-seal-61-62-63-decoder',
    '/guides/garlock-mor4-metal-o-ring-decoder',
    '/guides/technetics-machined-static-metal-seals',
    '/guides/metal-o-ring-vs-c-ring-vs-e-ring',
    '/guides/parker-metal-seal-cross-reference',
  ]) {
    assert.ok(txt.includes(slug), `llms.txt missing ${slug}`);
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) process.exit(1);
