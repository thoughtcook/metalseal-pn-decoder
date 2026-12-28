#!/usr/bin/env node
/**
 * Static Programmatic SEO / GEO guide generator.
 *
 * STRICT DATA INTEGRITY: every code table, syntax rule, and Sonkit Suggested
 * Equivalent is extracted from verified decoder sources in this repo
 * (parker.html, htms.html, js/*-decoder.js, js/coverage-matrix.js).
 * Never invent part-number codes, materials, thicknesses, or tolerances.
 */
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const outDir = path.join(root, 'guides');

const SITE = 'https://www.metalseal-pn-decoder.com';
const LASTMOD = '2026-12-27';

const BADGE =
  'Independent Metal Seal Decoder &amp; Cross-Reference Tool — Powered by <a href="https://www.sonkitsealing.com/" target="_blank" rel="noopener">Sonkit Sealing</a>';

const DISCLAIMER_TITLE = 'Trademark &amp; Engineering Cross-Reference Disclaimer';
const DISCLAIMER_HTML = `
            <p><strong>metalseal-pn-decoder.com</strong> is an independent engineering reference and cross-reference tool operated by <strong>Sonkit Sealing</strong>. It is <strong>not affiliated with, sponsored by, authorized by, or endorsed by</strong> Parker Hannifin, HTMS (High Tech Metal Seals), Technetics Group, Garlock, Trelleborg Sealing Solutions, Eaton, or JETSEAL.</p>
            <p>All brand names, trademarks, and series designations are the property of their respective owners and are used solely for identification and cross-reference purposes (nominative fair use).</p>
            <p>Decoded outputs and Sonkit cross-reference part numbers are <strong>Suggested Equivalents</strong> for engineering reference only — not guaranteed drop-in replacements. Final seal selection, groove dimensions, materials, and certifications (aerospace, nuclear, high-pressure, etc.) must be verified against engineering drawings and actual operating conditions.</p>`;

/* -------------------------------------------------------------------------- */
/* Source extractors                                                          */
/* -------------------------------------------------------------------------- */

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

function extractObjectLiteral(src, name) {
  const start = src.indexOf(`const ${name} = {`);
  if (start < 0) throw new Error(`Missing const ${name}`);
  let i = src.indexOf('{', start);
  let depth = 0;
  let end = -1;
  for (; i < src.length; i++) {
    if (src[i] === '{') depth += 1;
    else if (src[i] === '}') {
      depth -= 1;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  if (end < 0) throw new Error(`Unclosed ${name}`);
  // eslint-disable-next-line no-new-func
  return Function(`"use strict"; return (${src.slice(src.indexOf('{', start), end + 1)});`)();
}

function extractParkerGenerateSonkit() {
  const html = read('parker.html');
  const start = html.indexOf('function generateSonkitPN()');
  const slice = html.slice(start);
  const m = slice.match(/^function generateSonkitPN\(\)[\s\S]*?\n    \}/);
  if (!m) throw new Error('Parker generateSonkitPN missing');
  return m[0];
}

function extractHtmsGenerateSonkit() {
  const html = read('htms.html');
  const start = html.indexOf('function generateSonkitPN()');
  const slice = html.slice(start);
  const m = slice.match(/^function generateSonkitPN\(\)[\s\S]*?\n    \}/);
  if (!m) throw new Error('HTMS generateSonkitPN missing');
  return m[0];
}

function loadCatalog() {
  const parkerHtml = read('parker.html');
  const htmsHtml = read('htms.html');
  const coverage = require('../js/coverage-matrix.js');
  const garlock = require('../js/garlock-decoder.js');
  const trelleborg = require('../js/trelleborg-decoder.js');
  const eaton = require('../js/eaton-decoder.js');
  const technetics = require('../js/technetics-decoder.js');

  const parker = {
    sealTypes: extractObjectLiteral(parkerHtml, 'sealTypes'),
    materials: extractObjectLiteral(parkerHtml, 'materials'),
    tempers: extractObjectLiteral(parkerHtml, 'tempers'),
    platings: extractObjectLiteral(parkerHtml, 'platings'),
    platingThickness: extractObjectLiteral(parkerHtml, 'platingThickness'),
    data_CRing: extractObjectLiteral(parkerHtml, 'data_CRing'),
    data_SpringC: extractObjectLiteral(parkerHtml, 'data_SpringC'),
    data_ERing: extractObjectLiteral(parkerHtml, 'data_ERing'),
    data_URing: extractObjectLiteral(parkerHtml, 'data_URing'),
    data_ORing: extractObjectLiteral(parkerHtml, 'data_ORing'),
    data_CRingAxial: extractObjectLiteral(parkerHtml, 'data_CRingAxial'),
  };

  const htms = {
    sealDescriptions: extractObjectLiteral(htmsHtml, 'sealDescriptions'),
    materials: extractObjectLiteral(htmsHtml, 'materials'),
    heatTreatments: extractObjectLiteral(htmsHtml, 'heatTreatments'),
    platingMaterials: extractObjectLiteral(htmsHtml, 'platingMaterials'),
    platingThicknessMap: extractObjectLiteral(htmsHtml, 'platingThicknessMap'),
    wallThicknessMap: extractObjectLiteral(htmsHtml, 'wallThicknessMap'),
    jceThicknessMap: extractObjectLiteral(htmsHtml, 'jceThicknessMap'),
  };

  function parkerSonkit(pn) {
    const fnSrc = extractParkerGenerateSonkit();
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
      `${fnSrc}\nreturn generateSonkitPN();`
    );
    return runner(
      { getElementById: () => ({ value: pn }) },
      parker.data_CRing,
      parker.data_SpringC,
      parker.data_ERing,
      parker.data_URing,
      parker.data_ORing,
      parker.data_CRingAxial,
      parker.materials,
      parker.platingThickness,
      (inches) => inches * 25.4
    );
  }

  function htmsSonkit(pn) {
    const fnSrc = extractHtmsGenerateSonkit();
    // eslint-disable-next-line no-new-func
    const runner = new Function(
      'document',
      'materials',
      'wallThicknessMap',
      'jceThicknessMap',
      'heatTreatments',
      'platingThicknessMap',
      'platingMaterials',
      `${fnSrc}\nreturn generateSonkitPN();`
    );
    return runner(
      { getElementById: (id) => (id === 'htmsInput' ? { value: pn } : null) },
      htms.materials,
      htms.wallThicknessMap,
      htms.jceThicknessMap,
      htms.heatTreatments,
      htms.platingThicknessMap,
      htms.platingMaterials
    );
  }

  return {
    parker,
    htms,
    coverage,
    garlock,
    trelleborg,
    eaton,
    technetics,
    parkerSonkit,
    htmsSonkit,
  };
}

/* -------------------------------------------------------------------------- */
/* HTML helpers                                                               */
/* -------------------------------------------------------------------------- */

function esc(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function tableHtml(headers, rows) {
  const head = headers.map((h) => `<th>${esc(h)}</th>`).join('');
  const body = rows
    .map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`)
    .join('\n');
  return `<div class="table-wrap"><table class="code-table">\n<thead><tr>${head}</tr></thead>\n<tbody>\n${body}\n</tbody>\n</table></div>`;
}

function kvRows(obj, codeLabel = 'Code', valueLabel = 'Description') {
  return Object.entries(obj).map(([k, v]) => {
    const label = typeof v === 'string' ? v : v.name || v.label || JSON.stringify(v);
    return [`<code>${esc(k)}</code>`, esc(label)];
  });
}

function stripHtml(p) {
  return String(p || '').replace(/\.html$/i, '');
}

function guideUrlPath(slug) {
  if (!slug || slug === 'index.html') return '/guides/';
  return `/guides/${stripHtml(slug)}`;
}

function cleanHref(href) {
  if (!href || /^(https?:|mailto:|tel:|#)/i.test(href)) return href;
  if (href === '../index.html' || href === 'index.html' && false) return '/';
  if (href === 'index.html') return '/guides/';
  if (href.startsWith('../')) {
    const rest = href.slice(3);
    if (rest === 'index.html') return '/';
    return '/' + rest.replace(/\.html(?=([?#]|$))/i, '');
  }
  if (href.startsWith('/')) {
    if (href === '/index.html') return '/';
    return href.replace(/\.html(?=([?#]|$))/i, '');
  }
  return '/guides/' + href.replace(/\.html(?=([?#]|$))/i, '');
}

function breadcrumbLd(pageTitle, slug) {
  const pathUrl = guideUrlPath(slug);
  return {
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Guides', item: `${SITE}/guides/` },
      { '@type': 'ListItem', position: 3, name: pageTitle, item: `${SITE}${pathUrl}` },
    ],
  };
}

function faqLd(faqs) {
  return {
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
}

function techArticleLd(page) {
  return {
    '@type': 'TechArticle',
    headline: page.title,
    description: page.description,
    datePublished: LASTMOD,
    dateModified: LASTMOD,
    author: { '@type': 'Organization', name: 'Sonkit Sealing' },
    publisher: { '@type': 'Organization', name: 'Sonkit Sealing', url: 'https://www.sonkitsealing.com/' },
    mainEntityOfPage: `${SITE}${guideUrlPath(page.slug)}`,
    about: page.about || 'Metal seal part-number decoding and Sonkit Suggested Equivalents',
  };
}

function relatedLinks(links) {
  if (!links || !links.length) return '';
  return `<nav class="related-guides" aria-label="Related Guides">
      <h2>Related Guides</h2>
      <ul>${links.map((l) => `<li><a href="${esc(cleanHref(l.href))}">${esc(l.label)}</a></li>`).join('')}</ul>
    </nav>`;
}

function examplesHtml(examples, brandFile) {
  return examples
    .map((ex) => {
      const decodeRows = (ex.decode || [])
        .map(([k, v]) => `<li><strong>${esc(k)}:</strong> ${esc(v)}</li>`)
        .join('');
      const sonkit = ex.sonkit
        ? `<p class="sonkit-eq"><span class="sonkit-xref-label">Sonkit Cross-Reference · Suggested Equivalent</span><br><code>${esc(ex.sonkit)}</code></p>`
        : `<p class="sonkit-eq"><span class="sonkit-xref-label">Sonkit Cross-Reference · Suggested Equivalent</span><br>${esc(ex.sonkitNote || 'Request Sonkit engineering cross-check — no positional Sonkit PN map in decoder for this family.')}</p>`;
      const deep =
        ex.pn && brandFile
          ? `<p><a class="btn-decode" href="/${esc(stripHtml(brandFile))}?pn=${encodeURIComponent(ex.pn)}">Decode in Live Tool →</a></p>`
          : ex.pn
            ? `<p><a class="btn-decode" href="/">Open Manufacturer Portal →</a></p>`
            : '';
      return `<article class="example-card">
        <h3><code>${esc(ex.pn || ex.label)}</code></h3>
        <ul class="decode-list">${decodeRows}</ul>
        ${sonkit}
        ${deep}
      </article>`;
    })
    .join('\n');
}

function faqHtml(faqs) {
  return faqs
    .map(
      (f) => `<div class="faq-item">
      <p class="faq-q">${esc(f.q)}</p>
      <p class="faq-a">${esc(f.a)}</p>
    </div>`
    )
    .join('\n');
}

function renderPage(page) {
  const canonical = `${SITE}${guideUrlPath(page.slug)}`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [breadcrumbLd(page.h1, page.slug), techArticleLd(page), faqLd(page.faqs)],
  };
  const brandBtn = page.decoder
    ? `<a class="btn-primary" href="/${esc(stripHtml(page.decoder))}">Launch ${esc(page.brand)} Decoder</a>`
    : `<a class="btn-primary" href="/">Open Manufacturer Portal</a>`;
  const quoteBtn = `<a class="btn-sonkit-quote" href="mailto:johnny@sonkit.cn?subject=${encodeURIComponent('Sonkit Quote / Engineering Cross-Check — ' + page.h1)}">Request Sonkit Quote / Engineering Cross-Check</a>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(page.title)}</title>
    <meta name="description" content="${esc(page.description)}">
    <link rel="canonical" href="${canonical}">
    <meta property="og:type" content="article">
    <meta property="og:title" content="${esc(page.title)}">
    <meta property="og:description" content="${esc(page.description)}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:site_name" content="Metal Seal Part Number Decoder">
    <meta property="og:image" content="${SITE}/icon-512.png">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(page.title)}">
    <meta name="twitter:description" content="${esc(page.description)}">
    <meta name="twitter:image" content="${SITE}/icon-512.png">
    <script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
    </script>
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
    <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png">
    <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
    <link rel="stylesheet" href="/css/sonkit-common.css">
    <style>
      body.guide-page { background: var(--bg-canvas); color: var(--ink-primary); font-family: var(--font-sans); margin: 0; }
      .guide-header { background: var(--nav-bg); color: #fff; }
      .guide-header .inner { max-width: 960px; margin: 0 auto; padding: 0.85rem 1.25rem; display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
      .guide-header a { color: #E2E8F0; text-decoration: none; font-size: 0.9rem; }
      .guide-header a:hover { color: #fff; }
      .guide-header .logo { display: flex; align-items: center; gap: 0.5rem; color: #fff; font-weight: 700; text-decoration: none; }
      .guide-header .logo img { width: 28px; height: 28px; }
      .guide-header .logo span { color: #99D6CE; font-weight: 500; }
      .guide-hero { background: #0F172A; color: #fff; padding: 2rem 1.25rem 2.75rem; border-bottom: 1px solid #1E293B; }
      .guide-hero .inner { max-width: 960px; margin: 0 auto; }
      .breadcrumb { font-size: 0.8rem; color: #94A3B8; margin-bottom: 0.75rem; }
      .breadcrumb a { color: #99D6CE; text-decoration: none; }
      .guide-hero h1 { font-size: clamp(1.45rem, 2.6vw, 1.95rem); letter-spacing: -0.02em; margin: 0 0 0.5rem; line-height: 1.2; color: #fff; }
      .guide-hero .lede { color: #E2E8F0; max-width: 46rem; margin: 0 0 1rem; line-height: 1.55; }
      .guide-hero .sonkit-independent-badge { margin: 0.85rem 0 0; font-size: 0.85rem; color: #F1F5F9; background: rgba(15, 23, 42, 0.35); border: 1px solid #99D6CE; }
      .guide-hero .sonkit-independent-badge a { color: #5EEAD4; }
      .guide-main { max-width: 960px; margin: 1.5rem auto 3rem; padding: 0 1.25rem; }
      .sheet { background: var(--bg-surface); border: 1px solid var(--border-default); border-radius: var(--radius-md); padding: 1.35rem 1.4rem; margin-bottom: 1.25rem; box-shadow: var(--shadow-sheet); }
      .sheet h2 { margin: 0 0 0.75rem; font-size: 1.15rem; letter-spacing: -0.015em; }
      .sheet p, .sheet li { color: var(--ink-secondary); line-height: 1.55; }
      .syntax-box { font-family: var(--font-mono); background: var(--bg-subtle); border: 1px solid var(--border-default); border-radius: var(--radius-sm); padding: 0.85rem 1rem; overflow-x: auto; font-size: 0.92rem; }
      .table-wrap { overflow-x: auto; }
      table.code-table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
      table.code-table th, table.code-table td { border: 1px solid var(--border-default); padding: 0.5rem 0.65rem; text-align: left; vertical-align: top; }
      table.code-table th { background: var(--bg-subtle); color: var(--ink-primary); font-weight: 600; }
      table.code-table code { font-family: var(--font-mono); color: var(--brand-text, #0D7A6F); }
      .cta-row { display: flex; flex-wrap: wrap; gap: 0.75rem; margin-top: 1.15rem; }
      .btn-primary, .btn-decode { display: inline-flex; align-items: center; justify-content: center; background: #145deb; color: #fff !important; text-decoration: none; padding: 0.68rem 1.15rem; border-radius: 10px; font-weight: 600; font-size: 0.92rem; border: 1.5px solid #145deb; transition: background 0.18s ease, border-color 0.18s ease; }
      .btn-primary:hover, .btn-decode:hover { background: #0953d2; border-color: #0953d2; }
      .btn-sonkit-quote { display: inline-flex; align-items: center; justify-content: center; background: #ffffff !important; color: #104db9 !important; border: 1.5px solid #104db9 !important; text-decoration: none; padding: 0.68rem 1.15rem; border-radius: 10px; font-weight: 600; font-size: 0.92rem; box-shadow: none; transition: background 0.18s ease, color 0.18s ease, border-color 0.18s ease; }
      .btn-sonkit-quote:hover { background: #eff5ff !important; color: #0b3c96 !important; border-color: #0b3c96 !important; }
      .example-card { border: 1px solid #dee6f0; border-radius: 14px; background: #fafcff; padding: 1.15rem 1.25rem; margin-top: 1rem; }
      .example-card:first-of-type { margin-top: 0.85rem; }
      .example-card h3 { margin: 0 0 0.55rem; font-size: 1rem; }
      .example-card > p:last-child { margin-bottom: 0; }
      .decode-list { margin: 0 0 0.85rem; padding-left: 1.2rem; }
      .sonkit-eq { background: #eff5ff; border: 1px solid #b8d1ff; border-radius: 10px; padding: 0.75rem 0.95rem; margin: 0 0 0.85rem; }
      .sonkit-xref-label { font-size: 0.78rem; font-weight: 600; color: #104db9; text-transform: uppercase; letter-spacing: 0.04em; }
      .related-guides ul { display: grid; gap: 0.35rem; padding-left: 1.1rem; margin: 0; }
      .related-guides a { color: var(--sonkit-primary); }
      .faq-item { border-top: 1px solid var(--border-default); padding: 0.85rem 0; }
      .faq-item:first-child { border-top: 0; }
      .faq-q { font-weight: 600; margin: 0 0 0.35rem; color: var(--ink-primary); }
      .faq-a { margin: 0; color: var(--ink-secondary); }
      .hub-grid { display: grid; gap: 1rem; }
      @media (min-width: 720px) { .hub-grid { grid-template-columns: 1fr 1fr; } }
      .hub-card h3 { margin: 0 0 0.5rem; font-size: 1.05rem; }
      .hub-card ul { margin: 0; padding-left: 1.1rem; }
      .hub-card a { color: var(--sonkit-primary); text-decoration: none; }
      .hub-card a:hover { text-decoration: underline; }
      .site-legal-footer { margin-top: 2rem; }
      @media (max-width: 640px) {
        .guide-hero { padding: 1.5rem 1.1rem 2.5rem; }
        .cta-row { flex-direction: column; }
        .btn-primary, .btn-sonkit-quote, .btn-decode { text-align: center; }
      }
    </style>
</head>
<body class="guide-page" data-translation-file="${esc(page.brandKey || 'htms')}">
<header class="guide-header">
  <div class="inner">
    <a class="logo" href="/"><img src="/images/mark.svg" width="34" height="34" alt="">MetalSeal<span>PN Decoder</span></a>
    <nav aria-label="Primary">
      <a href="/">Home</a>
      <a href="/guides/">Guides</a>
      ${page.decoder ? `<a href="/${esc(stripHtml(page.decoder))}">${esc(page.brand)} Decoder</a>` : ''}
    </nav>
  </div>
</header>
<section class="guide-hero">
  <div class="inner">
    <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/guides/">Guides</a> / ${esc(page.h1)}</nav>
    <h1>${esc(page.h1)}</h1>
    <p class="lede">${esc(page.lede)}</p>
    <p class="sonkit-independent-badge">${BADGE}</p>
    <div class="cta-row">${brandBtn}${quoteBtn}</div>
  </div>
</section>
<main class="guide-main">
  ${page.sections
    .map((s) => {
      if (s.type === 'html') return `<section class="sheet">${s.html}</section>`;
      return `<section class="sheet"><h2>${esc(s.title)}</h2>${s.body}</section>`;
    })
    .join('\n')}
  ${
    page.examples && page.examples.length
      ? `<section class="sheet"><h2>Worked Examples (Catalog-Verified)</h2>
    <p>Each example uses part numbers from this site’s decoder sample set or syntax tables. Sonkit outputs are <strong>Suggested Equivalents</strong> for engineering reference only.</p>
    ${examplesHtml(page.examples, page.decoder)}</section>`
      : ''
  }
  <section class="sheet"><h2>FAQ</h2>${faqHtml(page.faqs)}</section>
  ${relatedLinks(page.related)}
</main>
<footer class="site-legal-footer">
  <div class="footer-inner">
    <div class="footer-links">
      <a href="/">Home</a>
      <a href="/guides/">Guides</a>
      <a href="https://www.sonkitsealing.com/" target="_blank" rel="noopener">Sonkit Sealing</a>
      <a href="https://www.linkedin.com/in/johnny-at-sonkit/" target="_blank" rel="noopener">LinkedIn</a>
      <a href="mailto:johnny@sonkit.cn">Contact</a>
    </div>
    <div class="legal-disclaimer">
      <h3>${DISCLAIMER_TITLE}</h3>
      ${DISCLAIMER_HTML}
    </div>
    <p class="footer-copy">© <span class="footer-year"></span> MetalSeal PN Decoder · Independent tool by Sonkit Sealing</p>
  </div>
</footer>
<script>
  document.querySelectorAll('.footer-year').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
</script>
</body>
</html>
`;
}

/* -------------------------------------------------------------------------- */
/* Guide definitions                                                          */
/* -------------------------------------------------------------------------- */

function buildGuides(cat) {
  const {
    parker,
    htms,
    coverage,
    garlock,
    trelleborg,
    eaton,
    technetics,
    parkerSonkit,
    htmsSonkit,
  } = cat;

  const pickTypes = (obj, keys) =>
    Object.fromEntries(keys.filter((k) => obj[k]).map((k) => [k, obj[k]]));

  const helicoflex = coverage.TECHNETICS_HELICOFLEX_SERIES || {};

  const pages = [];

  // --- Parker C-Ring ---
  pages.push({
    slug: 'parker-c-ring-part-number.html',
    brand: 'Parker',
    brandKey: 'parker',
    decoder: 'parker.html',
    title: 'Parker C-Ring Part Number Decoder | CI CE CA SI SE Codes',
    description:
      'Catalog-verified Parker Metal C-Ring and Spring C-Ring part-number syntax (CI/CE/CA, SI/SE), code tables, worked examples, and Sonkit Suggested Equivalents.',
    h1: 'Parker C-Ring & Spring C-Ring Part Numbers',
    lede: 'Decode Parker Engineered Seals C-Ring (CI/CE), Axial C-Ring (CA), and Spring Energized C-Ring (SI/SE) codes from the verified Design Guide tables on this site.',
    about: 'Parker metal C-Ring part number decoding',
    faqs: [
      {
        q: 'What Parker type codes cover metal C-Rings?',
        a: 'CI (internal), CE (external), and CA (axial). Spring Energized C-Rings use SI (internal) and SE (external).',
      },
      {
        q: 'How is a Parker C-Ring part number structured?',
        a: '[E|M][Type]-[Diameter 5–7 digits]-[Section]-[Material]-[Temper]-[Finish], e.g. ECI-003160-12-14-6-CPC.',
      },
      {
        q: 'What is the Sonkit Suggested Equivalent for Parker CI?',
        a: 'Parker CI maps to Sonkit CI (pass-through type). Wire Rings remapping does not apply to C-Rings.',
      },
      {
        q: 'Where can I decode a live Parker PN?',
        a: 'Use the Parker decoder at /parker with ?pn=<part_number> deep links.',
      },
    ],
    related: [
      { href: 'parker-o-ring-part-number.html', label: 'Parker O-Ring Part Numbers' },
      { href: 'parker-metal-seal-material-plating-codes.html', label: 'Parker Material & Plating Codes' },
      { href: 'parker-metal-seal-cross-reference.html', label: 'Parker → Sonkit Cross-Reference' },
    ],
    sections: [
      {
        title: 'Part-Number Syntax',
        body: `<p class="syntax-box">[E|M][CI|CE|CA|SI|SE]-[Diameter]-[Section]-[Material]-[Temper]-[Finish]</p>
          <p>Unit series <code>E</code> = English (inch diameter /1000); <code>M</code> = Metric (diameter /100 mm). Catalog citation: Parker Design Guide / Design Manual (decoder tables).</p>`,
      },
      {
        title: 'Seal Type Codes',
        body: tableHtml(
          ['Code', 'Description'],
          kvRows(pickTypes(parker.sealTypes, ['CI', 'CE', 'CA', 'SI', 'SE']))
        ),
      },
      {
        title: 'Common Materials & Tempers (excerpt)',
        body:
          tableHtml(['Code', 'Material'], kvRows(pickTypes(parker.materials, ['01', '02', '03', '07', '14', '23']))) +
          tableHtml(['Code', 'Temper'], kvRows(parker.tempers)),
      },
    ],
    examples: [
      {
        pn: 'ECI-003160-12-14-6-CPC',
        decode: [
          ['Type', 'CI — Metal C-Ring, Internal Pressure'],
          ['Diameter', '3.160 in (E series)'],
          ['Section', '12'],
          ['Material', '14 — Alloy 718'],
          ['Temper', '6 — Solution & Precipitation Heat Treat'],
          ['Finish', 'CPC — Copper, thickness C'],
        ],
        sonkit: parkerSonkit('ECI-003160-12-14-6-CPC'),
      },
      {
        pn: 'ESI-003000-11-14-1-X',
        decode: [
          ['Type', 'SI — Spring Energized C-Ring, Internal'],
          ['Diameter', '3.000 in'],
          ['Section', '11'],
          ['Material', '14 — Alloy 718'],
          ['Temper', '1 — Work Hardened'],
          ['Finish', 'X — Unplated'],
        ],
        sonkit: parkerSonkit('ESI-003000-11-14-1-X'),
      },
      {
        pn: 'ECA-003160-11-14-6-CPC',
        decode: [
          ['Type', 'CA — Metal C-Ring, Axial Seal'],
          ['Diameter', '3.160 in'],
          ['Section', '11'],
          ['Material', '14 — Alloy 718'],
          ['Temper', '6'],
          ['Finish', 'CPC'],
        ],
        sonkit: parkerSonkit('ECA-003160-11-14-6-CPC'),
      },
    ],
  });

  // --- Parker O-Ring ---
  pages.push({
    slug: 'parker-o-ring-part-number.html',
    brand: 'Parker',
    brandKey: 'parker',
    decoder: 'parker.html',
    title: 'Parker Metal O-Ring Part Number Decoder | ON OM OL OE OP OR',
    description:
      'Parker metal O-Ring part-number guide for ON/OM/OI/OE/OP/OR codes with Sonkit Suggested Equivalent remaps (OI→OVI, ON→OI, OP→OGI) from verified decoder tables.',
    h1: 'Parker Metal O-Ring Part Numbers',
    lede: 'Decode Parker Engineered Seals metal O-Ring codes — vented, plain, and pressure-filled — with catalog-verified Sonkit Suggested Equivalent type remaps.',
    faqs: [
      {
        q: 'What is the difference between Parker OI and ON?',
        a: 'OI is ID-vented (uses pV performance); ON is plain/non-vented (uses pNV). Both are internal-pressure O-Ring types.',
      },
      {
        q: 'How do Parker O-Ring types map to Sonkit?',
        a: 'OI→OVI, OE→OVE, ON→OI, OM→OE, OP→OGI, OR→OGE (from generateSonkitPN in parker.html).',
      },
      {
        q: 'Does Parker use OL as an O-Ring type on this site?',
        a: 'The verified decoder sealTypes table lists OI, ON, OP, OE, OM, and OR — not OL. Use those catalog codes only.',
      },
    ],
    related: [
      { href: 'parker-c-ring-part-number.html', label: 'Parker C-Ring Part Numbers' },
      { href: 'parker-metal-seal-cross-reference.html', label: 'Parker → Sonkit Cross-Reference' },
      { href: 'metal-o-ring-vs-c-ring-vs-e-ring.html', label: 'O-Ring vs C-Ring vs E-Ring' },
    ],
    sections: [
      {
        title: 'Part-Number Syntax',
        body: `<p class="syntax-box">[E|M][OI|ON|OP|OE|OM|OR]-[Diameter]-[Section]-[Material]-[Temper]-[Finish]</p>
          <p>Example: <code>EOI-002500-05-01-1-CPC</code>. Vented types use performance column pV; plain types use pNV (decoder rule).</p>`,
      },
      {
        title: 'O-Ring Type Codes',
        body: tableHtml(
          ['Code', 'Description'],
          kvRows(pickTypes(parker.sealTypes, ['OI', 'ON', 'OP', 'OE', 'OM', 'OR']))
        ),
      },
      {
        title: 'Sonkit Suggested Equivalent Type Remap',
        body: tableHtml(
          ['Parker', 'Sonkit Suggested Equivalent'],
          [
            ['<code>OI</code>', '<code>OVI</code>'],
            ['<code>OE</code>', '<code>OVE</code>'],
            ['<code>ON</code>', '<code>OI</code>'],
            ['<code>OM</code>', '<code>OE</code>'],
            ['<code>OP</code>', '<code>OGI</code>'],
            ['<code>OR</code>', '<code>OGE</code>'],
          ]
        ),
      },
    ],
    examples: [
      {
        pn: 'EOI-002500-05-01-1-CPC',
        decode: [
          ['Type', 'OI — Metal O-Ring, ID Vented (Internal)'],
          ['Diameter', '2.500 in'],
          ['Section', '05'],
          ['Material', '01 — 304 Stainless Steel'],
          ['Temper', '1 — Work Hardened'],
          ['Finish', 'CPC'],
        ],
        sonkit: parkerSonkit('EOI-002500-05-01-1-CPC'),
      },
      {
        pn: 'EON-002500-05-01-1-CPC',
        decode: [
          ['Type', 'ON — Metal O-Ring, Plain (Internal)'],
          ['Diameter', '2.500 in'],
          ['Section', '05'],
          ['Material', '01 — 304 Stainless Steel'],
          ['Temper', '1'],
          ['Finish', 'CPC'],
        ],
        sonkit: parkerSonkit('EON-002500-05-01-1-CPC'),
      },
      {
        pn: 'EOP-002500-05-01-1-CPC',
        decode: [
          ['Type', 'OP — Metal O-Ring, Pressure Filled (Internal)'],
          ['Diameter', '2.500 in'],
          ['Section', '05'],
          ['Material', '01'],
          ['Temper', '1'],
          ['Finish', 'CPC'],
        ],
        sonkit: parkerSonkit('EOP-002500-05-01-1-CPC'),
      },
      {
        pn: 'EOE-002500-05-01-1-CPC',
        decode: [
          ['Type', 'OE — Metal O-Ring, OD Vented (External)'],
          ['Diameter', '2.500 in'],
          ['Section', '05'],
          ['Material', '01'],
          ['Temper', '1'],
          ['Finish', 'CPC'],
        ],
        sonkit: parkerSonkit('EOE-002500-05-01-1-CPC'),
      },
    ],
  });

  // --- Parker E / U / Wire ---
  pages.push({
    slug: 'parker-e-ring-u-ring-wire-ring.html',
    brand: 'Parker',
    brandKey: 'parker',
    decoder: 'parker.html',
    title: 'Parker E-Ring, U-Ring & Wire Ring Decoder | EI EE UI UE WI WE',
    description:
      'Parker E-Ring (EI/EE), U-Ring (UI/UE), and Wire Ring (WI/WE→Sonkit OWI/OWE) part-number reference with catalog-verified tables and worked examples.',
    h1: 'Parker E-Ring, U-Ring & Wire Ring Codes',
    lede: 'Reference guide for Parker EI/EE E-Rings, UI/UE U-Rings, and WI/WE Wire Rings — including the verified Sonkit Wire Ring remap to OWI/OWE.',
    faqs: [
      {
        q: 'How do Parker Wire Rings map to Sonkit?',
        a: 'WI → OWI and WE → OWE in generateSonkitPN (parker.html). Eaton E-Seals use Sonkit WI/WE instead.',
      },
      {
        q: 'Which section table backs E-Ring dimensions?',
        a: 'Decoder table data_ERing (free height, thickness, performance) for EI/EE section codes.',
      },
      {
        q: 'Are Wire Ring free-height values in the Sonkit size builder?',
        a: 'generateSonkitPN does not bind a Wire Ring section dataSource; size free-height may show as unavailable — confirm dimensions in the live decoder / catalog.',
      },
    ],
    related: [
      { href: 'parker-c-ring-part-number.html', label: 'Parker C-Ring Guide' },
      { href: 'eaton-e-seal-66-69-decoder.html', label: 'Eaton E-Seal (WI/WE Sonkit)' },
      { href: 'parker-metal-seal-cross-reference.html', label: 'Parker Cross-Reference' },
    ],
    sections: [
      {
        title: 'Type Codes',
        body: tableHtml(
          ['Code', 'Description'],
          kvRows(pickTypes(parker.sealTypes, ['EI', 'EE', 'UI', 'UE', 'WI', 'WE']))
        ),
      },
      {
        title: 'Wire Ring → Sonkit Suggested Equivalent',
        body: tableHtml(
          ['Parker', 'Sonkit Suggested Equivalent'],
          [
            ['<code>WI</code>', '<code>OWI</code>'],
            ['<code>WE</code>', '<code>OWE</code>'],
          ]
        ),
      },
    ],
    examples: [
      {
        pn: 'EEI-003160-10-14-6-CPC',
        decode: [
          ['Type', 'EI — Metal E-Ring, Internal Pressure'],
          ['Section', '10 (data_ERing)'],
          ['Material', '14 — Alloy 718'],
          ['Temper', '6'],
          ['Finish', 'CPC'],
        ],
        sonkit: parkerSonkit('EEI-003160-10-14-6-CPC'),
      },
      {
        pn: 'EEE-003160-10-14-6-CPC',
        decode: [
          ['Type', 'EE — Metal E-Ring, External Pressure'],
          ['Section', '10'],
          ['Material', '14 — Alloy 718'],
          ['Temper', '6'],
          ['Finish', 'CPC'],
        ],
        sonkit: parkerSonkit('EEE-003160-10-14-6-CPC'),
      },
      {
        pn: 'EUI-003160-13-14-6-CPC',
        decode: [
          ['Type', 'UI — Metal U-Ring, Internal Pressure'],
          ['Section', '13 (data_URing)'],
          ['Material', '14 — Alloy 718'],
          ['Temper', '6'],
          ['Finish', 'CPC'],
        ],
        sonkit: parkerSonkit('EUI-003160-13-14-6-CPC'),
      },
      {
        pn: 'EWI-003160-12-14-6-CPC',
        decode: [
          ['Type', 'WI — Metal Wire Ring, Internal Pressure'],
          ['Material', '14 — Alloy 718'],
          ['Temper', '6'],
          ['Finish', 'CPC'],
          ['Note', 'Sonkit type remap WI→OWI (verified). Confirm size in live tool.'],
        ],
        sonkit: parkerSonkit('EWI-003160-12-14-6-CPC'),
      },
    ],
  });

  // --- Parker materials ---
  const platingThRows = Object.entries(parker.platingThickness).map(([k, v]) => {
    if (v && typeof v === 'object' && 'min' in v) {
      return [`<code>${esc(k)}</code>`, esc(`${v.min} – ${v.max} in`)];
    }
    return [`<code>${esc(k)}</code>`, esc(String(v))];
  });
  pages.push({
    slug: 'parker-metal-seal-material-plating-codes.html',
    brand: 'Parker',
    brandKey: 'parker',
    decoder: 'parker.html',
    title: 'Parker Metal Seal Material, Temper & Plating Codes',
    description:
      'Complete Parker Engineered Seals material, temper, plating element, and thickness code tables extracted from the verified metalseal-pn-decoder Parker decoder.',
    h1: 'Parker Material, Temper & Plating Codes',
    lede: 'Lookup tables for Parker material (2-digit), temper (1-digit), plating element, and plating thickness codes used across C/O/E/U/Wire ring part numbers.',
    faqs: [
      {
        q: 'What does Parker material code 14 mean?',
        a: 'Alloy 718 (from the verified materials table in parker.html).',
      },
      {
        q: 'What temper code is Solution & Precipitation Heat Treat?',
        a: 'Temper code 6. Sonkit Suggested Equivalent HT code is SAAH.',
      },
      {
        q: 'How is finish CPC decoded?',
        a: 'Three-character finishes use the first two characters as plating material (CP → Copper) and the last as thickness code (C).',
      },
    ],
    related: [
      { href: 'parker-c-ring-part-number.html', label: 'Parker C-Ring Guide' },
      { href: 'parker-o-ring-part-number.html', label: 'Parker O-Ring Guide' },
      { href: 'parker-metal-seal-cross-reference.html', label: 'Parker Cross-Reference' },
    ],
    sections: [
      { title: 'Materials', body: tableHtml(['Code', 'Material'], kvRows(parker.materials)) },
      { title: 'Tempers', body: tableHtml(['Code', 'Description'], kvRows(parker.tempers)) },
      { title: 'Plating Elements', body: tableHtml(['Code', 'Plating'], kvRows(parker.platings)) },
      { title: 'Plating Thickness', body: tableHtml(['Code', 'Thickness (in)'], platingThRows) },
      {
        title: 'Sonkit HT Remap (from generateSonkitPN)',
        body: tableHtml(
          ['Parker Temper', 'Sonkit HT'],
          [
            ['<code>1</code>', '<code>WH</code>'],
            ['<code>2</code>', '<code>AH</code>'],
            ['<code>4</code>', '<code>AN</code>'],
            ['<code>6</code>', '<code>SAAH</code>'],
            ['<code>8</code>', '<code>NACE</code>'],
          ]
        ),
      },
    ],
    examples: [
      {
        pn: 'ECI-003160-12-14-6-CPC',
        decode: [
          ['Material', '14 → Alloy 718 → Sonkit Alloy718'],
          ['Temper', '6 → SAAH'],
          ['Finish', 'CPC → Cu + thickness C'],
        ],
        sonkit: parkerSonkit('ECI-003160-12-14-6-CPC'),
      },
      {
        pn: 'ESI-003000-11-14-1-X',
        decode: [
          ['Material', '14 → Alloy 718'],
          ['Temper', '1 → WH'],
          ['Finish', 'X → Unplated → Sonkit 00'],
        ],
        sonkit: parkerSonkit('ESI-003000-11-14-1-X'),
      },
      {
        pn: 'EOI-002500-05-01-1-CPC',
        decode: [
          ['Material', '01 → 304 Stainless Steel → Sonkit SS304'],
          ['Temper', '1 → WH'],
          ['Finish', 'CPC → Cu'],
        ],
        sonkit: parkerSonkit('EOI-002500-05-01-1-CPC'),
      },
    ],
  });

  // --- HTMS O-Ring family ---
  pages.push({
    slug: 'htms-metal-o-ring-oi-ovi-ogi.html',
    brand: 'HTMS',
    brandKey: 'htms',
    decoder: 'htms.html',
    title: 'HTMS Metal O-Ring Decoder | OI OE OVI OVE OGI OGE OSI OSE',
    description:
      'HTMS metal O-Ring part-number guide covering OI/OE, OVI/OVE, OGI/OGE, and OSI/OSE with catalog tables and Sonkit Suggested Equivalents (type pass-through).',
    h1: 'HTMS Metal O-Ring Part Numbers',
    lede: 'Decode HTMS plain, vented, gas-filled, and spring-energised metal O-Rings using the verified HTMS catalog tables on this site.',
    faqs: [
      {
        q: 'What is the HTMS part-number format?',
        a: 'Type-Diameter-Section-Base/Spring-HeatTreat-Plating, e.g. OVI-009965-3.18M-3/0-1-S50.',
      },
      {
        q: 'Do HTMS O-Ring types remap for Sonkit?',
        a: 'HTMS generateSonkitPN keeps the HTMS type code as-is (no remap).',
      },
      {
        q: 'What does plating S50 mean?',
        a: 'Silver (S) at thickness code 50 = 30–50 µm per platingThicknessMap.',
      },
    ],
    related: [
      { href: 'htms-metal-c-ring-ci-ce-cse-jce.html', label: 'HTMS C-Ring Guide' },
      { href: 'htms-specialty-radial-oysterseal-commaseal.html', label: 'HTMS Specialty Seals' },
      { href: 'htms-metal-seal-cross-reference.html', label: 'HTMS Cross-Reference' },
    ],
    sections: [
      {
        title: 'Syntax',
        body: `<p class="syntax-box">[Type]-[Diameter 6 digits]-[Section][M|H?]-[Base]/[Spring]-[HT]-[Plating]</p>`,
      },
      {
        title: 'O-Ring Type Codes',
        body: tableHtml(
          ['Code', 'Description'],
          kvRows(pickTypes(htms.sealDescriptions, ['OI', 'OE', 'OVI', 'OVE', 'OGI', 'OGE', 'OSI', 'OSE']))
        ),
      },
    ],
    examples: [
      {
        pn: 'OVI-009965-3.18M-3/0-1-S50',
        decode: [
          ['Type', 'OVI — Vented O-Ring Internal'],
          ['Diameter', '99.65 mm'],
          ['Section', '3.18 M'],
          ['Material', '3/0 — SS 321 / none'],
          ['HT', '1 — Work Hardened'],
          ['Plating', 'S50 — Silver 30–50 µm'],
        ],
        sonkit: htmsSonkit('OVI-009965-3.18M-3/0-1-S50'),
      },
      {
        pn: 'CI-009931-3.96M-2/0-1-SN50',
        decode: [
          ['Note', 'C-Ring example for plating contrast — see C-Ring guide for CI details'],
          ['Plating', 'SN50 — Tin 30–50 µm'],
        ],
        sonkit: htmsSonkit('CI-009931-3.96M-2/0-1-SN50'),
      },
      {
        pn: 'OI-009965-3.18M-3/0-1-S50',
        decode: [
          ['Type', 'OI — Metal O-Ring, Internal Pressure'],
          ['Diameter', '99.65 mm'],
          ['Material', '3/0 — SS 321'],
          ['HT', '1'],
          ['Plating', 'S50'],
        ],
        sonkit: htmsSonkit('OI-009965-3.18M-3/0-1-S50'),
      },
    ],
  });

  // --- HTMS C-Ring ---
  pages.push({
    slug: 'htms-metal-c-ring-ci-ce-cse-jce.html',
    brand: 'HTMS',
    brandKey: 'htms',
    decoder: 'htms.html',
    title: 'HTMS Metal C-Ring Decoder | CI CE CA CSI CSE CSA JCE',
    description:
      'HTMS C-Ring, spring C-Ring, and Jacketed C-Ring (JCE) part-number tables with dual-layer thickness map and Sonkit Suggested Equivalents.',
    h1: 'HTMS C-Ring, Spring C-Ring & JCE Codes',
    lede: 'Catalog-verified HTMS CI/CE/CA, CSI/CSE/CSA, and JCE Jacketed C-Ring ordering codes — including the Page 22 dual-layer thickness map used by the decoder.',
    faqs: [
      {
        q: 'What is HTMS JCE?',
        a: 'Jacketed C-Ring (Al), Spring Energised. Wall uses jceThicknessMap (jacket / Al mm) from the HTMS catalog Page 22 table in the decoder.',
      },
      {
        q: 'How does Sonkit treat HTMS CI?',
        a: 'Type is pass-through: Sonkit Suggested Equivalent type remains CI.',
      },
      {
        q: 'What materials appear in JCE-005000-4.00M-2/E-1-S50?',
        a: 'Base 2 = Alloy 718; spring E = Nimonic 90 (materials table).',
      },
    ],
    related: [
      { href: 'htms-metal-o-ring-oi-ovi-ogi.html', label: 'HTMS O-Ring Guide' },
      { href: 'technetics-helicoflex-hn-hnv-cross-reference.html', label: 'Technetics HELICOFLEX®' },
      { href: 'htms-metal-seal-cross-reference.html', label: 'HTMS Cross-Reference' },
    ],
    sections: [
      {
        title: 'C-Ring Type Codes',
        body: tableHtml(
          ['Code', 'Description'],
          kvRows(pickTypes(htms.sealDescriptions, ['CI', 'CE', 'CA', 'CSI', 'CSE', 'CSA', 'JCE']))
        ),
      },
      {
        title: 'JCE Dual-Layer Thickness Map (decoder jceThicknessMap)',
        body: tableHtml(
          ['AS (mm)', 'Jacket (mm)', 'Al (mm)'],
          Object.entries(htms.jceThicknessMap).map(([as, v]) => [
            `<code>${esc(as)}</code>`,
            esc(v.jacket ?? v[0] ?? v.jacketMm ?? Object.values(v)[0]),
            esc(v.al ?? v[1] ?? v.alMm ?? Object.values(v)[1]),
          ])
        ),
      },
    ],
    examples: [
      {
        pn: 'CI-009931-3.96M-2/0-1-SN50',
        decode: [
          ['Type', 'CI — Metal C-Ring, Internal Pressure'],
          ['Diameter', '99.31 mm'],
          ['Section', '3.96 M → wall 0.41 mm'],
          ['Material', '2/0 — Alloy 718 / none'],
          ['HT', '1 — Work Hardened'],
          ['Plating', 'SN50 — Tin 30–50 µm'],
        ],
        sonkit: htmsSonkit('CI-009931-3.96M-2/0-1-SN50'),
      },
      {
        pn: 'JCE-005000-4.00M-2/E-1-S50',
        decode: [
          ['Type', 'JCE — Jacketed C-Ring'],
          ['Diameter', '50.00 mm'],
          ['AS', '4.00 → jacket/Al from jceThicknessMap'],
          ['Material', '2/E — Alloy 718 / Nimonic 90'],
          ['HT', '1'],
          ['Plating', 'S50'],
        ],
        sonkit: htmsSonkit('JCE-005000-4.00M-2/E-1-S50'),
      },
      {
        pn: 'CSE-009931-3.96M-2/1-1-S50',
        decode: [
          ['Type', 'CSE — Spring Energised C-Ring, External'],
          ['Material', '2/1 — Alloy 718 / Alloy X-750'],
          ['HT', '1'],
          ['Plating', 'S50'],
        ],
        sonkit: htmsSonkit('CSE-009931-3.96M-2/1-1-S50'),
      },
    ],
  });

  // Fix JCE thickness table - need to inspect structure
  // We'll normalize in a helper below after checking

  // --- HTMS specialty ---
  pages.push({
    slug: 'htms-specialty-radial-oysterseal-commaseal.html',
    brand: 'HTMS',
    brandKey: 'htms',
    decoder: 'htms.html',
    title: 'HTMS Oysterseal® & Commaseal® Decoder | YI YE COI COE',
    description:
      'HTMS specialty radial seals: Oysterseal® (YI/YE) and Commaseal® (COI/COE) part-number syntax, tables, and Sonkit Suggested Equivalents from the verified HTMS decoder.',
    h1: 'HTMS Oysterseal® & Commaseal® Codes',
    lede: 'Specialty radial metal seals from the HTMS catalog — Oysterseal® internal/external and Commaseal® shaft/bore sealing — decoded with the same positional syntax as other HTMS types.',
    faqs: [
      {
        q: 'What do YI and YE mean?',
        a: 'Oysterseal® Internal Pressure (YI) and External Pressure (YE) per sealDescriptions in htms.html.',
      },
      {
        q: 'What do COI and COE mean?',
        a: 'Commaseal® Shaft Sealing (COI) and Bore Sealing (COE). Sonkit size builder uses empty dia prefix for CO* types.',
      },
      {
        q: 'Are these covered on the Sonkit coverage dashboard?',
        a: 'Yes — coverage-matrix.js lists YI/YE/COI/COE under specialty-radial with Sonkit full-line coverage.',
      },
    ],
    related: [
      { href: 'htms-metal-o-ring-oi-ovi-ogi.html', label: 'HTMS O-Ring Guide' },
      { href: 'htms-metal-c-ring-ci-ce-cse-jce.html', label: 'HTMS C-Ring Guide' },
      { href: 'htms-metal-seal-cross-reference.html', label: 'HTMS Cross-Reference' },
    ],
    sections: [
      {
        title: 'Specialty Type Codes',
        body: tableHtml(
          ['Code', 'Description'],
          kvRows(pickTypes(htms.sealDescriptions, ['YI', 'YE', 'COI', 'COE']))
        ),
      },
      {
        title: 'Materials (shared HTMS table)',
        body: tableHtml(['Code', 'Material'], kvRows(htms.materials)),
      },
    ],
    examples: [
      {
        pn: 'YI-005000-3.18M-2/0-1-S50',
        decode: [
          ['Type', 'YI — Oysterseal®, Internal Pressure'],
          ['Diameter', '50.00 mm'],
          ['Material', '2/0 — Alloy 718'],
          ['HT', '1'],
          ['Plating', 'S50'],
        ],
        sonkit: htmsSonkit('YI-005000-3.18M-2/0-1-S50'),
      },
      {
        pn: 'YE-005000-3.18M-2/0-1-S50',
        decode: [
          ['Type', 'YE — Oysterseal®, External Pressure'],
          ['Diameter', '50.00 mm'],
          ['Material', '2/0'],
          ['HT', '1'],
          ['Plating', 'S50'],
        ],
        sonkit: htmsSonkit('YE-005000-3.18M-2/0-1-S50'),
      },
      {
        pn: 'COI-005000-3.18M-2/0-1-S50',
        decode: [
          ['Type', 'COI — Commaseal®, Shaft Sealing'],
          ['Diameter', '50.00 mm'],
          ['Material', '2/0'],
          ['HT', '1'],
          ['Plating', 'S50'],
        ],
        sonkit: htmsSonkit('COI-005000-3.18M-2/0-1-S50'),
      },
      {
        pn: 'COE-005000-3.18M-2/0-1-S50',
        decode: [
          ['Type', 'COE — Commaseal®, Bore Sealing'],
          ['Diameter', '50.00 mm'],
          ['Material', '2/0'],
          ['HT', '1'],
          ['Plating', 'S50'],
        ],
        sonkit: htmsSonkit('COE-005000-3.18M-2/0-1-S50'),
      },
    ],
  });

  return finalizeGuides(pages, cat);
}

function jceThicknessRows(map) {
  return Object.entries(map).map(([as, v]) => {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      const vals = Object.values(v);
      const jacket = v.jacket ?? v.Jacket ?? v.j ?? vals[0];
      const al = v.al ?? v.Al ?? v.aluminum ?? vals[1];
      return [`<code>${esc(as)}</code>`, esc(jacket), esc(al)];
    }
    if (Array.isArray(v)) return [`<code>${esc(as)}</code>`, esc(v[0]), esc(v[1])];
    return [`<code>${esc(as)}</code>`, esc(v), ''];
  });
}

function finalizeGuides(parkerHtmsPages, cat) {
  // Rebuild HTMS C-Ring JCE table properly by mutating the page section
  const jcePage = parkerHtmsPages.find((p) => p.slug === 'htms-metal-c-ring-ci-ce-cse-jce.html');
  if (jcePage) {
    const sec = jcePage.sections.find((s) => s.title.startsWith('JCE Dual-Layer'));
    if (sec) {
      sec.body = tableHtml(
        ['AS (mm)', 'Jacket (mm)', 'Al (mm)'],
        jceThicknessRows(cat.htms.jceThicknessMap)
      );
    }
  }

  const { trelleborg, garlock, eaton, technetics, coverage, htms, parker } = cat;
  const pages = [...parkerHtmsPages];

  // Trelleborg O
  const TR = trelleborg;
  pages.push({
    slug: 'trelleborg-wills-rings-o-mot-mov-mow.html',
    brand: 'Trelleborg',
    brandKey: 'trelleborg',
    decoder: 'trelleborg.html',
    title: 'Trelleborg Wills Rings® O Decoder | MOT MOV MOW',
    description:
      'Trelleborg Wills Rings O part numbers MOT/MOV/MOW (metric & inch) with wall, material, plating tables and Sonkit Suggested Equivalents OGI/OVI/OVE.',
    h1: 'Wills Rings® O — MOT, MOV, MOW',
    lede: 'Decode Trelleborg Wills Rings O gas-filled (MOT), vented ID (MOV), and vented OD (MOW) codes from Tables 19 & 24 (catalog Edition April 2025).',
    faqs: [
      {
        q: 'How do Wills Rings O types map to Sonkit?',
        a: 'MOT→OGI, MOV→OVI, MOW→OVE (SONKIT_TYPE_MAP in trelleborg-decoder.js).',
      },
      {
        q: 'What does diameter option G mean?',
        a: 'Metric groove diameter × 10. G↔R conversion is not computed by the decoder.',
      },
      {
        q: 'Is treatment encoded on Wills Rings O?',
        a: 'No. O-rings default Sonkit HT to AH when treatment is absent.',
      },
    ],
    related: [
      { href: 'trelleborg-wills-rings-c-mcx-mcy.html', label: 'Wills Rings C' },
      { href: 'trelleborg-wills-rings-material-coating-codes.html', label: 'Materials & Coatings' },
      { href: 'trelleborg-wills-rings-cross-reference.html', label: 'Trelleborg Cross-Reference' },
    ],
    sections: [
      {
        title: 'Type Codes',
        body: tableHtml(
          ['Code', 'Sonkit Suggested Equivalent', 'Description'],
          [
            ['<code>MOT</code>', '<code>OGI</code>', 'Gas filled (nitrogen)'],
            ['<code>MOV</code>', '<code>OVI</code>', 'Pressure vented ID'],
            ['<code>MOW</code>', '<code>OVE</code>', 'Pressure vented OD'],
          ]
        ),
      },
      {
        title: 'Syntax',
        body: `<p class="syntax-box">MOT|MOV|MOW + wall + G|R|S|L + dddd + quality + 1 + material + [plating]</p>
          <p>Catalog: Trelleborg Sealing Solutions — Wills Rings®, Edition April 2025, Version 9900247GBGA0425.</p>`,
      },
    ],
    examples: ['MOTCG1000-1HS', 'MOTBR0698-1ER', 'MOTOG1500K1HS', 'MOTBS1000-1HS'].map((pn) => {
      const r = TR.generateSonkitPN(pn);
      const d = r.decode;
      return {
        pn,
        decode: [
          ['Type', `${d.typeCode} — ${d.typeName}`],
          ['Wall', `${d.wallCode} (${d.wallClass})`],
          ['Diameter', d.diameterDisplayMm || d.diameterDisplayIn || d.diameterEncoded],
          ['Material', `${d.materialCode} — ${d.material}`],
          ['Plating', d.platingCode ? `${d.platingCode} — ${d.plating}` : 'Non-plated'],
        ],
        sonkit: r.pn,
      };
    }),
  });

  // Trelleborg C
  pages.push({
    slug: 'trelleborg-wills-rings-c-mcx-mcy.html',
    brand: 'Trelleborg',
    brandKey: 'trelleborg',
    decoder: 'trelleborg.html',
    title: 'Trelleborg Wills Rings® C Decoder | MCX MCY Heat Treatment',
    description:
      'Wills Rings C (MCX/MCY) decoder guide with treatment codes 1–5 (4/5→SAAH), material H→SS316L mapping notes, and Sonkit Suggested Equivalents CI/CE.',
    h1: 'Wills Rings® C — MCX & MCY',
    lede: 'Internal (MCX) and external (MCY) Wills Rings C part numbers, including required heat-treatment digits and Sonkit Suggested Equivalent HT remap.',
    faqs: [
      {
        q: 'How do MCX/MCY map to Sonkit?',
        a: 'MCX→CI and MCY→CE.',
      },
      {
        q: 'What do treatment codes 4 and 5 mean for Sonkit HT?',
        a: 'Both map to SAAH (SONKIT_HT_MAP). Code 4 is solution annealed and age hardened (X750 only); code 5 is NACE MR0175 (718 only).',
      },
      {
        q: 'Does material H appear on Wills Rings C?',
        a: 'Material H (AISI 316L) is listed for Wills Rings O (MATERIALS_O). C materials in the decoder are N (X750) and L (718).',
      },
    ],
    related: [
      { href: 'trelleborg-wills-rings-o-mot-mov-mow.html', label: 'Wills Rings O' },
      { href: 'trelleborg-wills-rings-material-coating-codes.html', label: 'Materials & Coatings' },
      { href: 'trelleborg-wills-rings-cross-reference.html', label: 'Cross-Reference' },
    ],
    sections: [
      {
        title: 'Type & Treatment Remaps',
        body:
          tableHtml(
            ['Wills', 'Sonkit Suggested Equivalent'],
            [
              ['<code>MCX</code>', '<code>CI</code>'],
              ['<code>MCY</code>', '<code>CE</code>'],
              ['Treatment <code>1</code>', '<code>WH</code>'],
              ['Treatment <code>2</code>', '<code>AH</code>'],
              ['Treatment <code>4</code>', '<code>SAAH</code>'],
              ['Treatment <code>5</code>', '<code>SAAH</code>'],
            ]
          ) +
          `<p>Material <code>H</code> → Sonkit <code>SS316L</code> is defined in SONKIT_MATERIAL_MAP (used when the material code appears on a decoded Wills Rings PN).</p>`,
      },
    ],
    examples: ['MCXCG1500-1NU2', 'MCYOR1050-1LR2', 'MCXCS5000-1NU2'].map((pn) => {
      const r = TR.generateSonkitPN(pn);
      const d = r.decode;
      return {
        pn,
        decode: [
          ['Type', `${d.typeCode} — ${d.typeName}`],
          ['Wall', `${d.wallCode}`],
          ['Diameter', d.diameterDisplayMm || d.diameterDisplayIn || d.diameterEncoded],
          ['Material', `${d.materialCode} — ${d.material}`],
          ['Treatment', `${d.treatmentCode} — ${d.treatment}`],
          ['Plating', d.platingCode ? `${d.platingCode} — ${d.plating}` : 'Non-plated'],
        ],
        sonkit: r.pn,
      };
    }),
  });

  // Trelleborg materials page — pull exported tables if available
  const wallO = TR.WALL_O || TR.TABLES?.WALL_O;
  const materialsO = TR.MATERIALS_O || {};
  const materialsC = TR.MATERIALS_C || {};
  const platings = TR.PLATINGS || {};
  const treatments = TR.TREATMENTS || {};

  // Access via require module exports
  const trExports = TR;
  pages.push({
    slug: 'trelleborg-wills-rings-material-coating-codes.html',
    brand: 'Trelleborg',
    brandKey: 'trelleborg',
    decoder: 'trelleborg.html',
    title: 'Trelleborg Wills Rings® Material, Coating & Wall Codes',
    description:
      'Complete Wills Rings® material, plating, wall-size, and treatment code tables from the verified Trelleborg decoder (Tables 19–20 & 24–25).',
    h1: 'Wills Rings® Materials, Coatings & Wall Sizes',
    lede: 'Catalog tables for Wills Rings O/C wall classes, materials, silver/nickel platings, and C-ring treatments — extracted from js/trelleborg-decoder.js.',
    faqs: [
      {
        q: 'Which plating codes are silver?',
        a: 'R (1 layer), U (2 layers), and S (3 layers) per Table 4 in the decoder.',
      },
      {
        q: 'What does wall code C mean on Wills Rings O?',
        a: 'Standard class, free height 3.18 mm / .125", wall 0.51 mm / .020" (WALL_O).',
      },
      {
        q: 'How is non-plated encoded?',
        a: 'Plating is omitted from the PN; Sonkit coating becomes 00.',
      },
    ],
    related: [
      { href: 'trelleborg-wills-rings-o-mot-mov-mow.html', label: 'Wills Rings O' },
      { href: 'trelleborg-wills-rings-c-mcx-mcy.html', label: 'Wills Rings C' },
      { href: 'trelleborg-wills-rings-cross-reference.html', label: 'Cross-Reference' },
    ],
    sections: buildTrelleborgMaterialSections(trExports),
    examples: ['MOTCG1000-1HS', 'MCXCG1500-1NU2', 'MOTBR0698-1ER'].map((pn) => {
      const r = TR.generateSonkitPN(pn);
      return {
        pn,
        decode: [
          ['Material', `${r.decode.materialCode} → Sonkit ${r.parts.material}`],
          ['HT', `Sonkit ${r.parts.ht}`],
          ['Coating', `Sonkit ${r.parts.coating}`],
        ],
        sonkit: r.pn,
      };
    }),
  });

  // Eaton pages
  pages.push(...buildEatonPages(eaton));
  pages.push(...buildGarlockPages(garlock));
  pages.push(...buildTechneticsPages(technetics, coverage));
  pages.push(buildSelectionGuide(coverage, parker, htms));
  pages.push(...buildXrefPages(cat));

  return pages;
}

function buildTrelleborgMaterialSections(TR) {
  const sections = [];
  // Read source tables by re-requiring and using known export names from decoder
  const src = fs.readFileSync(path.join(root, 'js/trelleborg-decoder.js'), 'utf8');
  function extractConstObj(name) {
    const start = src.indexOf(`const ${name} = {`);
    if (start < 0) return null;
    let i = src.indexOf('{', start);
    let depth = 0;
    let end = -1;
    for (; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    // eslint-disable-next-line no-new-func
    return Function(`"use strict"; return (${src.slice(src.indexOf('{', start), end + 1)});`)();
  }
  const WALL_O = extractConstObj('WALL_O');
  const WALL_C = extractConstObj('WALL_C');
  const MATERIALS_O = extractConstObj('MATERIALS_O');
  const MATERIALS_C = extractConstObj('MATERIALS_C');
  const PLATINGS = extractConstObj('PLATINGS');
  const TREATMENTS = extractConstObj('TREATMENTS');

  if (WALL_O) {
    sections.push({
      title: 'Wall Sizes — Wills Rings O (Tables 19/24)',
      body: tableHtml(
        ['Code', 'Class', 'Free H (mm)', 'Wall (mm)'],
        Object.entries(WALL_O).map(([k, v]) => [
          `<code>${esc(k)}</code>`,
          esc(v.wallClass || v.className || v.class || ''),
          esc(v.freeHMm ?? v.freeHeightMm ?? ''),
          esc(v.wallMm ?? ''),
        ])
      ),
    });
  }
  if (WALL_C) {
    sections.push({
      title: 'Wall Sizes — Wills Rings C (Tables 20/25)',
      body: tableHtml(
        ['Code', 'Class', 'Free H (mm)', 'Wall (mm)'],
        Object.entries(WALL_C).map(([k, v]) => [
          `<code>${esc(k)}</code>`,
          esc(v.wallClass || v.className || v.class || ''),
          esc(v.freeHMm ?? v.freeHeightMm ?? ''),
          esc(v.wallMm ?? ''),
        ])
      ),
    });
  }
  if (MATERIALS_O) {
    sections.push({
      title: 'Materials — O',
      body: tableHtml(
        ['Code', 'Name'],
        Object.entries(MATERIALS_O).map(([k, v]) => [
          `<code>${esc(k)}</code>`,
          esc(v.name || v),
        ])
      ),
    });
  }
  if (MATERIALS_C) {
    sections.push({
      title: 'Materials — C',
      body: tableHtml(
        ['Code', 'Name'],
        Object.entries(MATERIALS_C).map(([k, v]) => [
          `<code>${esc(k)}</code>`,
          esc(v.name || v),
        ])
      ),
    });
  }
  if (PLATINGS) {
    sections.push({
      title: 'Platings (Table 4)',
      body: tableHtml(
        ['Code', 'Name', 'Thickness (mm)'],
        Object.entries(PLATINGS).map(([k, v]) => [
          `<code>${esc(k)}</code>`,
          esc(v.name || ''),
          esc(v.thicknessMm || (v.minMm != null ? `${v.minMm}–${v.maxMm}` : '')),
        ])
      ),
    });
  }
  if (TREATMENTS) {
    sections.push({
      title: 'Treatments (C only)',
      body: tableHtml(
        ['Code', 'Description'],
        Object.entries(TREATMENTS).map(([k, v]) => [`<code>${esc(k)}</code>`, esc(v.name || v)])
      ),
    });
  }
  sections.push({
    title: 'Sonkit Material Remap',
    body: tableHtml(
      ['Wills', 'Sonkit Suggested Equivalent'],
      [
        ['<code>H</code>', '<code>SS316L</code>'],
        ['<code>E</code>', '<code>SS321</code>'],
        ['<code>M</code>', '<code>Alloy600</code>'],
        ['<code>N</code>', '<code>Alloy750</code>'],
        ['<code>L</code>', '<code>Alloy718</code>'],
      ]
    ),
  });
  return sections;
}

function buildEatonPages(eaton) {
  const src = fs.readFileSync(path.join(root, 'js/eaton-decoder.js'), 'utf8');
  function extractConstObj(name) {
    const re = new RegExp(`(?:const|var) ${name} = \\{`);
    const m = src.match(re);
    if (!m) return null;
    const start = src.indexOf(m[0]);
    let i = src.indexOf('{', start);
    let depth = 0;
    let end = -1;
    for (; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    // eslint-disable-next-line no-new-func
    return Function(`"use strict"; return (${src.slice(src.indexOf('{', start), end + 1)});`)();
  }
  const C_PLATINGS = extractConstObj('C_PLATINGS');
  const C_THICKNESS_HEAT = extractConstObj('C_THICKNESS_HEAT');

  const pages = [];
  pages.push({
    slug: 'eaton-c-seal-61-62-63-decoder.html',
    brand: 'Eaton',
    brandKey: 'eaton',
    decoder: 'eaton.html',
    title: 'Eaton C-Seal Decoder | Series 61 62 63 → Sonkit CI CA CE',
    description:
      'Eaton TF100-35D C-Seal series 61/62/63 decoder: Sonkit Suggested Equivalents CI/CA/CE, heat treatment A/B→WH and R/S→SAAH, with worked examples.',
    h1: 'Eaton C-Seal Series 61 / 62 / 63',
    lede: 'Face internal (61), radial (62), and face external (63) C-Seals from Eaton Form No. TF100-35D — with verified Sonkit Suggested Equivalent type and HT remaps.',
    faqs: [
      {
        q: 'How do Eaton C-Seal series map to Sonkit?',
        a: '61→CI, 62→CA, 63→CE.',
      },
      {
        q: 'How do heat-treatment letters map?',
        a: 'A/B (None) → WH; R/S (Full) → SAAH.',
      },
      {
        q: 'What catalog is this based on?',
        a: 'Eaton Aerospace Group — Resilient Metallic Seals, Form No. TF100-35D (October 2013).',
      },
    ],
    related: [
      { href: 'eaton-e-seal-66-69-decoder.html', label: 'Eaton E-Seal 66–69' },
      { href: 'eaton-boss-seal-80-and-plating-codes.html', label: 'Boss Seal 80 & Platings' },
      { href: 'eaton-metal-seal-cross-reference.html', label: 'Eaton Cross-Reference' },
    ],
    sections: [
      {
        title: 'Series → Sonkit Suggested Equivalent',
        body: tableHtml(
          ['Eaton', 'Description', 'Sonkit'],
          [
            ['<code>61</code>', 'Face, internal', '<code>CI</code>'],
            ['<code>62</code>', 'Radial', '<code>CA</code>'],
            ['<code>63</code>', 'Face, external', '<code>CE</code>'],
          ]
        ),
      },
      {
        title: 'Heat Treatment → Sonkit HT',
        body: tableHtml(
          ['Eaton', 'Meaning', 'Sonkit HT'],
          [
            ['<code>A</code>', 'Standard thickness, None', '<code>WH</code>'],
            ['<code>B</code>', 'Thinner, None', '<code>WH</code>'],
            ['<code>R</code>', 'Standard, Full', '<code>SAAH</code>'],
            ['<code>S</code>', 'Thinner, Full', '<code>SAAH</code>'],
          ]
        ),
      },
      {
        title: 'Syntax',
        body: `<p class="syntax-box">SS H T M P - DDDD - C &nbsp;&nbsp; e.g. 614A91-0036-C</p>`,
      },
    ],
    examples: ['614A91-0036-C', '624A91-0036-C', '634A91-0036-C', '614A90-0036-C', '614R91-0036-C'].map(
      (pn) => {
        const r = eaton.generateSonkitPN(pn);
        const d = r.decode;
        return {
          pn,
          decode: [
            ['Series', `${d.series} — ${d.typeName}`],
            ['Free height', d.freeHeightLabel || d.freeHeightCode],
            ['Thickness/HT', `${d.thicknessHeatCode} — ${d.thicknessClass}, ${d.heatTreat}`],
            ['Material', `${d.materialCode} — ${d.material}`],
            ['Plating', `${d.platingCode} — ${d.plating}`],
          ],
          sonkit: r.ok ? r.pn : r.message || 'See live decoder',
        };
      }
    ),
  });

  pages.push({
    slug: 'eaton-e-seal-66-69-decoder.html',
    brand: 'Eaton',
    brandKey: 'eaton',
    decoder: 'eaton.html',
    title: 'Eaton E-Seal Decoder | Series 66–69 → Sonkit WI WE',
    description:
      'Eaton E-Seal series 66/67/68/69 decoder guide with Sonkit W-Seal Suggested Equivalents WI/WE, default HT SAAH, and catalog-verified examples.',
    h1: 'Eaton E-Seal Series 66 / 67 / 68 / 69',
    lede: 'Standard and high-flex E-Seals from TF100-35D. Sonkit maps these to W-Seal codes WI/WE (distinct from Parker Wire Ring OWI/OWE).',
    faqs: [
      {
        q: 'How do E-Seal series map to Sonkit?',
        a: '66/68 → WI (internal W-Seal); 67/69 → WE (external W-Seal).',
      },
      {
        q: 'What Sonkit HT is used for E-Seals?',
        a: 'SAAH (E-Seal PNs have no HT digit; Johnny-confirmed default in eaton-decoder.js).',
      },
      {
        q: 'Is E-Seal plating coded beyond unplated?',
        a: 'Decoder E-Seal plating accepts unplated (0/O/Ø) only → Sonkit coating 00.',
      },
    ],
    related: [
      { href: 'eaton-c-seal-61-62-63-decoder.html', label: 'Eaton C-Seal 61–63' },
      { href: 'parker-e-ring-u-ring-wire-ring.html', label: 'Parker Wire Ring OWI/OWE' },
      { href: 'eaton-metal-seal-cross-reference.html', label: 'Eaton Cross-Reference' },
    ],
    sections: [
      {
        title: 'Series Map',
        body: tableHtml(
          ['Eaton', 'Description', 'Sonkit'],
          [
            ['<code>66</code>', 'Std internal', '<code>WI</code>'],
            ['<code>67</code>', 'Std external', '<code>WE</code>'],
            ['<code>68</code>', 'High-flex internal', '<code>WI</code>'],
            ['<code>69</code>', 'High-flex external', '<code>WE</code>'],
          ]
        ),
      },
      {
        title: 'Syntax',
        body: `<p class="syntax-box">SS H - M P - DDDD - C &nbsp;&nbsp; e.g. 664-90-0036-C</p>`,
      },
    ],
    examples: ['664-90-0036-C', '674-90-0036-C', '684-W0-0036-C', '694-90-0036-C'].map((pn) => {
      const r = eaton.generateSonkitPN(pn);
      const d = r.decode;
      return {
        pn,
        decode: [
          ['Series', `${d.series} — ${d.typeName}`],
          ['Free height', d.freeHeightLabel],
          ['Material', `${d.materialCode} — ${d.material}`],
          ['Plating', `${d.plating} (Sonkit ${r.parts?.coating || '00'})`],
        ],
        sonkit: r.pn,
      };
    }),
  });

  const platingRows = C_PLATINGS
    ? Object.entries(C_PLATINGS).map(([k, v]) => [
        `<code>${esc(k)}</code>`,
        esc(v.name || ''),
        esc(v.micron || v.µm || ''),
        esc(eaton.SONKIT_PLATING_MAP?.[k] || ''),
      ])
    : [];

  pages.push({
    slug: 'eaton-boss-seal-80-and-plating-codes.html',
    brand: 'Eaton',
    brandKey: 'eaton',
    decoder: 'eaton.html',
    title: 'Eaton Boss C-Seal 80 & Plating Codes | Sonkit BI + µm Table',
    description:
      'Eaton Series 80 Boss C-Seal → Sonkit BI, HT WH, plus the complete TF100-35D plating-to-Sonkit µm Suggested Equivalent table.',
    h1: 'Eaton Boss C-Seal 80 & Plating Codes',
    lede: 'Partial Boss C-Seal decode (unlabeled segment after 80) with Sonkit BI Suggested Equivalent, plus AMS/MIL plating thickness codes mapped to Sonkit µm strings.',
    faqs: [
      {
        q: 'What is the Sonkit type for Series 80?',
        a: 'BI (Boss C-Seal), with Sonkit HT WH.',
      },
      {
        q: 'Why does material code 5 show CONFIRM?',
        a: 'Material 5 is not defined in the TF100-35D material table; the decoder flags it for confirmation.',
      },
      {
        q: 'What plating is silver thin?',
        a: 'Code 1 → AMS 2411, 12.7–38.1 µm → Sonkit Ag13/38.',
      },
    ],
    related: [
      { href: 'eaton-c-seal-61-62-63-decoder.html', label: 'C-Seal 61–63' },
      { href: 'eaton-e-seal-66-69-decoder.html', label: 'E-Seal 66–69' },
      { href: 'eaton-metal-seal-cross-reference.html', label: 'Cross-Reference' },
    ],
    sections: [
      {
        title: 'Boss Series 80',
        body: `<p>Sonkit Suggested Equivalent type <code>BI</code>, HT <code>WH</code>. Dash must exist in the Series 80 table (e.g. <code>0008</code>). Catalog example dash <code>0036</code> is not in the Series 80 table.</p>
          <p class="syntax-box">80 + [unlabeled 2 chars] + M + P - DDDD - C &nbsp;&nbsp; e.g. 801A91-0008-C</p>`,
      },
      {
        title: 'C-Seal Plating → Sonkit µm Map',
        body: platingRows.length
          ? tableHtml(['Code', 'Name', 'µm (catalog)', 'Sonkit'], platingRows)
          : `<p>See <code>SONKIT_PLATING_MAP</code> in js/eaton-decoder.js.</p>`,
      },
    ],
    examples: ['801A91-0008-C', '614A91-0036-C', '614A9X-0036-C', '614A92-0036-C'].map((pn) => {
      const r = eaton.generateSonkitPN(pn);
      const d = r.decode;
      return {
        pn,
        decode: [
          ['Family', d.family || d.series],
          ['Material', `${d.materialCode} — ${d.material}`],
          ['Plating', `${d.platingCode} — ${d.plating}`],
        ],
        sonkit: r.pn,
      };
    }),
  });

  return pages;
}

function buildGarlockPages(garlock) {
  const src = fs.readFileSync(path.join(root, 'js/garlock-decoder.js'), 'utf8');
  function extractConstObj(name) {
    const start = src.indexOf(`const ${name} = {`);
    if (start < 0) return null;
    let i = src.indexOf('{', start);
    let depth = 0;
    let end = -1;
    for (; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    // eslint-disable-next-line no-new-func
    return Function(`"use strict"; return (${src.slice(src.indexOf('{', start), end + 1)});`)();
  }
  const MATERIALS = extractConstObj('MATERIALS');
  const TYPES = extractConstObj('TYPES');
  const COATINGS = extractConstObj('COATINGS');
  const WALL_MM = extractConstObj('WALL_MM');
  const STANDARD_TUBING = extractConstObj('STANDARD_TUBING');

  return [
    {
      slug: 'garlock-mor4-metal-o-ring-decoder.html',
      brand: 'Garlock',
      brandKey: 'garlock',
      decoder: 'garlock.html',
      title: 'Garlock MOR 4 Metal O-Ring Decoder | SE SO SX PF NP',
      description:
        'Garlock Helicoflex MOR 4 Metal O-Ring part-number decoder: SE/SO/SX/PF/NP type codes with Sonkit Suggested Equivalents OVI/OVE/OGI/OI.',
      h1: 'Garlock MOR 4 Metal O-Ring Decoder',
      lede: 'Positional MOR 4 ordering codes for Garlock Helicoflex Metal O-Rings — materials, tubing OD, wall, type, and coating — with Sonkit Suggested Equivalents.',
      faqs: [
        {
          q: 'How do Garlock types map to Sonkit?',
          a: 'SE→OVI, SO→OVE, PF→OGI, NP→OI. SX is unmapped (pass-through flagged).',
        },
        {
          q: 'What is the MOR 4 syntax?',
          a: 'U + Material + TubingOD + Wall + - + OD(5) + Type(2) + Coating(1), e.g. U2312-03625SEA.',
        },
        {
          q: 'Are Metal C-Rings (MCR 2A) supported?',
          a: 'No — MCR 2A has no positional code table in scope on this site.',
        },
      ],
      related: [
        { href: 'garlock-metal-o-ring-material-plating.html', label: 'Materials & Platings' },
        { href: 'garlock-metal-o-ring-cross-reference.html', label: 'Garlock Cross-Reference' },
        { href: 'htms-metal-o-ring-oi-ovi-ogi.html', label: 'HTMS O-Ring Codes' },
      ],
      sections: [
        {
          title: 'Syntax',
          body: `<p class="syntax-box">U[Material][TubingOD][Wall]-[OD 5 digits][Type][Coating]</p>
            <p>Catalog Reference MOR 4. Prefix U = Metal O-Ring.</p>`,
        },
        {
          title: 'Type → Sonkit Suggested Equivalent',
          body: tableHtml(
            ['Garlock', 'Description', 'Sonkit'],
            [
              ['<code>SE</code>', 'Self-energized on ID', '<code>OVI</code>'],
              ['<code>SO</code>', 'Self-energized on OD', '<code>OVE</code>'],
              ['<code>PF</code>', 'Pressure Filled', '<code>OGI</code>'],
              ['<code>NP</code>', 'Not self-energized / not PF', '<code>OI</code>'],
              ['<code>SX</code>', 'Self-energized as specified', 'Unmapped (flagged)'],
            ]
          ),
        },
        {
          title: 'Type Codes (decoder)',
          body: TYPES
            ? tableHtml(
                ['Code', 'Name'],
                Object.entries(TYPES).map(([k, v]) => [`<code>${esc(k)}</code>`, esc(v.name || v)])
              )
            : '',
        },
      ],
      examples: ['U2312-03625SEA', 'U6312-03625PFD', 'U8312-03625SON', 'U8420-05000SON'].map((pn) => {
        const r = garlock.generateSonkitPN(pn);
        const d = r.decode;
        return {
          pn,
          decode: [
            ['Material', `${d.materialCode} — ${d.material}`],
            ['Tubing OD', d.tubingOdFraction],
            ['Wall', `${d.wallCode} (${d.loadClass})`],
            ['OD', `${d.odInches} / ${d.odMm} mm`],
            ['Type', `${d.typeCode} — ${d.type}`],
            ['Coating', `${d.coatingCode} — ${d.coating}`],
          ],
          sonkit: r.pn,
        };
      }),
    },
    {
      slug: 'garlock-metal-o-ring-material-plating.html',
      brand: 'Garlock',
      brandKey: 'garlock',
      decoder: 'garlock.html',
      title: 'Garlock MOR 4 Materials, Wall Sizes & Platings',
      description:
        'Garlock Helicoflex MOR 4 material codes, tubing OD / wall sizes, and coating thickness tables from the verified Garlock decoder.',
      h1: 'Garlock MOR 4 Materials & Platings',
      lede: 'Complete MOR 4 lookup tables for jacket materials, standard tubing OD, wall thickness (mm), and coatings with inch/mm ranges.',
      faqs: [
        {
          q: 'What material is code 2?',
          a: 'Stainless Steel 321 → Sonkit SS321.',
        },
        {
          q: 'What coating is A?',
          a: 'Silver .001/.002" (0.03/0.05 mm) → Sonkit Ag25/51.',
        },
        {
          q: 'What wall code is medium for 3/32" tubing?',
          a: 'Wall 12 (0.30 mm) per STANDARD_TUBING / WALL_MM tables.',
        },
      ],
      related: [
        { href: 'garlock-mor4-metal-o-ring-decoder.html', label: 'MOR 4 Decoder Guide' },
        { href: 'garlock-metal-o-ring-cross-reference.html', label: 'Cross-Reference' },
      ],
      sections: [
        {
          title: 'Materials',
          body: MATERIALS
            ? tableHtml(
                ['Code', 'Name'],
                Object.entries(MATERIALS).map(([k, v]) => [
                  `<code>${esc(k)}</code>`,
                  esc(v.name || v),
                ])
              )
            : '',
        },
        {
          title: 'Coatings',
          body: COATINGS
            ? tableHtml(
                ['Code', 'Name', 'in', 'mm'],
                Object.entries(COATINGS).map(([k, v]) => [
                  `<code>${esc(k)}</code>`,
                  esc(v.name || ''),
                  esc(v.thicknessIn || v.in || '—'),
                  esc(v.thicknessMm || v.mm || '—'),
                ])
              )
            : '',
        },
        {
          title: 'Wall Thickness (mm)',
          body: WALL_MM
            ? tableHtml(
                ['Code', 'mm'],
                Object.entries(WALL_MM).map(([k, v]) => [`<code>${esc(k)}</code>`, esc(v)])
              )
            : '',
        },
        {
          title: 'Standard Tubing OD',
          body: STANDARD_TUBING
            ? tableHtml(
                ['Code', 'Fraction', 'inches'],
                Object.entries(STANDARD_TUBING).map(([k, v]) => [
                  `<code>${esc(k)}</code>`,
                  esc(v.fraction || ''),
                  esc(v.inchesDisplay || v.inches || ''),
                ])
              )
            : '',
        },
      ],
      examples: ['U2312-03625SEA', 'U6312-03625PFD', 'U8312-03625SON'].map((pn) => {
        const r = garlock.generateSonkitPN(pn);
        return {
          pn,
          decode: [
            ['Material', `${r.decode.materialCode} → ${r.parts.material}`],
            ['Coating', `${r.decode.coatingCode} → ${r.parts.coating}`],
          ],
          sonkit: r.pn,
        };
      }),
    },
  ];
}

function buildTechneticsPages(technetics, coverage) {
  const src = fs.readFileSync(path.join(root, 'js/technetics-decoder.js'), 'utf8');
  function extractConstObj(name) {
    const start = src.indexOf(`const ${name} = {`);
    if (start < 0) return null;
    let i = src.indexOf('{', start);
    let depth = 0;
    let end = -1;
    for (; i < src.length; i++) {
      if (src[i] === '{') depth++;
      else if (src[i] === '}') {
        depth--;
        if (depth === 0) {
          end = i;
          break;
        }
      }
    }
    // eslint-disable-next-line no-new-func
    return Function(`"use strict"; return (${src.slice(src.indexOf('{', start), end + 1)});`)();
  }
  const SERIES = extractConstObj('SERIES');
  const MATERIALS = extractConstObj('MATERIALS');
  const COATINGS = extractConstObj('COATINGS');
  const helicoflex = coverage.TECHNETICS_HELICOFLEX_SERIES;

  const machinedExamples = [
    '9200-187-10250-12 08-(T)',
    '8100-18-01-03 (T)',
    '8100-24-1201',
    '8100-24-0103',
    '9300-036-0307',
  ].map((pn) => {
    const r = technetics.decodeTechnetics(pn);
    if (!r.ok) {
      return { pn, decode: [['Error', r.error || 'decode failed']], sonkitNote: 'Decode failed' };
    }
    const decode = [
      ['Series', `${r.series} — ${r.seriesDescription || r.family || ''}`],
      r.dashSize ? ['Dash', String(r.dashSize)] : null,
      r.crossSection ? ['Cross-section', String(r.crossSection)] : null,
      r.sealOd ? ['Seal OD (in)', String(r.sealOd)] : null,
      r.od ? ['OD (in)', String(r.od)] : null,
      ['Material', `${r.materialCode} — ${r.material}`],
      ['Coating', `${r.coatingCode} — ${r.coating}${r.coatingThickness ? ' ' + r.coatingThickness : ''}`],
      ['Pressure test', r.pressureTest ? 'Yes (T)' : 'No'],
    ].filter(Boolean);
    return {
      pn,
      decode,
      sonkitNote:
        'Technetics machined-static decoder has no positional Sonkit PN map — Sonkit full-line machined static coverage; request engineering cross-check.',
    };
  });

  return [
    {
      slug: 'technetics-machined-static-metal-seals.html',
      brand: 'Technetics',
      brandKey: 'technetics',
      decoder: 'technetics.html',
      title: 'Technetics Machined Static Metal Seals | 1100 8100 9100 9200 9300',
      description:
        'Technetics machined static metal seal ordering codes for series 1100, 8100/8101, 9100/9101, 9200/9201, 9300/9301 with materials and coatings from the verified decoder.',
      h1: 'Technetics Machined Static Metal Seals',
      lede: 'Decode Technetics Group machined static series from the official Machined Metal Seals catalog pages 17–21. HELICOFLEX® families are covered separately as product-line cross-reference.',
      faqs: [
        {
          q: 'Which series are supported by the positional decoder?',
          a: '1100, 8100/8101, 9100/9101, 9200/9201, 9300/9301.',
        },
        {
          q: 'Are HELICOFLEX® seals decoded here?',
          a: 'No positional HELICOFLEX® PN table is published on this site; see the HELICOFLEX® cross-reference guide for series-level coverage.',
        },
        {
          q: 'What does (T) mean?',
          a: 'Optional pressure-test flag stripped before decode.',
        },
      ],
      related: [
        {
          href: 'technetics-helicoflex-hn-hnv-cross-reference.html',
          label: 'HELICOFLEX® Cross-Reference',
        },
        { href: 'technetics-metal-seal-cross-reference.html', label: 'Technetics Cross-Reference' },
      ],
      sections: [
        {
          title: 'Series Codes',
          body: SERIES
            ? tableHtml(
                ['Code', 'Description'],
                Object.entries(SERIES).map(([k, v]) => [
                  `<code>${esc(k)}</code>`,
                  esc(v.description || v.name || JSON.stringify(v)),
                ])
              )
            : '',
        },
        {
          title: 'Materials',
          body: MATERIALS
            ? tableHtml(
                ['Code', 'Name'],
                Object.entries(MATERIALS).map(([k, v]) => [
                  `<code>${esc(k)}</code>`,
                  esc(v.name || v),
                ])
              )
            : '',
        },
        {
          title: 'Coatings',
          body: COATINGS
            ? tableHtml(
                ['Code', 'Name', 'Thickness'],
                Object.entries(COATINGS).map(([k, v]) => [
                  `<code>${esc(k)}</code>`,
                  esc(v.name || '(blank)'),
                  esc(v.thickness || '—'),
                ])
              )
            : '',
        },
      ],
      examples: machinedExamples,
    },
    {
      slug: 'technetics-helicoflex-hn-hnv-cross-reference.html',
      brand: 'Technetics',
      brandKey: 'technetics',
      decoder: 'technetics.html',
      title: 'Technetics HELICOFLEX® HN HNV Cross-Reference | Sonkit Equivalents',
      description:
        'Technetics HELICOFLEX® series HN100/HN200, HNV 100/200 knife-edge Delta, HN208 jacketed, and HL/HLDE limiter — product-line cross-reference to Sonkit Suggested Equivalents from coverage-matrix.js.',
      h1: 'Technetics HELICOFLEX® Series Cross-Reference',
      lede: 'Series-level Suggested Equivalents for HELICOFLEX® families verified from official manuals (Helicoflex-EN / TECH_HELICOFLEX). These are product-line coverage tags — not positional PN decoder codes.',
      faqs: [
        {
          q: 'Can I decode an HN100 part number on this site?',
          a: 'No. HELICOFLEX® series are coverage/cross-reference only; the positional decoder covers machined static seals.',
        },
        {
          q: 'What is HNV?',
          a: 'HELICOFLEX® Delta low-load knife-edge seal (HNV 100 / HNV 200). Sonkit coverage tag: HNV.',
        },
        {
          q: 'Which series relate to jacketed / limiter seals?',
          a: 'HN200/HN208 (2-layer jacketed); HL, HLDE, HN208 (limiter options) per coverage-matrix.js.',
        },
      ],
      related: [
        { href: 'technetics-machined-static-metal-seals.html', label: 'Machined Static Seals' },
        { href: 'htms-metal-c-ring-ci-ce-cse-jce.html', label: 'HTMS JCE Jacketed C-Ring' },
        { href: 'technetics-metal-seal-cross-reference.html', label: 'Technetics Cross-Reference' },
      ],
      sections: [
        {
          title: 'HELICOFLEX® Series (coverage-matrix.js)',
          body: tableHtml(
            ['Series', 'Description'],
            Object.entries(helicoflex).map(([k, v]) => [`<code>${esc(k)}</code>`, esc(v)])
          ),
        },
        {
          title: 'Sonkit Suggested Equivalent Product Families',
          body: tableHtml(
            ['HELICOFLEX®', 'Coverage product (Sonkit)'],
            [
              ['HN100, HN200', 'Spring-energized C-Ring family (Sonkit full-line)'],
              ['HN200, HN208 (2-layer)', 'Jacketed C-Ring family (Sonkit full-line)'],
              ['HNV 100, HNV 200', 'Knife-edge HNV (Sonkit HNV)'],
              ['HL, HLDE, HN208', 'Limiter C-Ring family (Sonkit full-line)'],
            ]
          ),
        },
      ],
      examples: [
        {
          label: 'HN100 / HN200',
          decode: [
            ['Series', 'HELICOFLEX® spring-energized'],
            ['Coverage source', 'helicoflex-manual'],
            ['Sonkit family', 'Spring C-Ring (full-line)'],
          ],
          sonkitNote: 'Series-level Suggested Equivalent — request Sonkit engineering cross-check for dimensions.',
        },
        {
          label: 'HNV 100 / HNV 200',
          decode: [
            ['Series', 'Delta low-load knife-edge'],
            ['Sonkit tag', 'HNV'],
          ],
          sonkitNote: 'Sonkit HNV Suggested Equivalent family — confirm via engineering cross-check.',
        },
        {
          label: 'HN208 / HL / HLDE',
          decode: [
            ['Series', 'Double-jacket / limiter options'],
            ['Sonkit family', 'Jacketed / Limiter C-Ring'],
          ],
          sonkitNote: 'Series-level Suggested Equivalent — no positional PN on this site.',
        },
      ],
    },
  ];
}

function buildSelectionGuide(coverage, parker, htms) {
  const products = coverage.PRODUCTS || [];
  const rows = products.map((p) => {
    const tags = (brand) => {
      const c = p.coverage?.[brand];
      if (!c || !c.covered) return '—';
      return (c.tags || ['Yes']).map((t) => `<code>${esc(t)}</code>`).join(' ');
    };
    return [
      esc(p.name),
      tags('parker'),
      tags('htms'),
      tags('garlock'),
      tags('trelleborg'),
      tags('eaton'),
      tags('technetics'),
      tags('sonkit'),
    ];
  });

  return {
    slug: 'metal-o-ring-vs-c-ring-vs-e-ring.html',
    brand: 'Sonkit',
    brandKey: 'htms',
    decoder: null,
    title: 'Metal O-Ring vs C-Ring vs E-Ring | Cross-Brand Code Comparison',
    description:
      'Engineering selection guide comparing metal O-Ring, C-Ring, E-Ring/W-Seal and related resilient metal ring seal codes across Parker, HTMS, Garlock, Trelleborg, Eaton, Technetics, and Sonkit.',
    h1: 'Metal O-Ring vs C-Ring vs E-Ring Selection Guide',
    lede: 'Cross-brand code comparison from the verified coverage matrix — use it to navigate OEM type codes and Sonkit Suggested Equivalent families before launching a live decoder.',
    faqs: [
      {
        q: 'When is a vented O-Ring used vs a plain O-Ring?',
        a: 'Vented / self-energized O-Rings (e.g. Parker OI/OE, HTMS OVI/OVE, Garlock SE/SO) suit higher-pressure self-energizing applications; plain/non-vented types suit lower differential cases per catalog guidance.',
      },
      {
        q: 'How do E-Rings relate to Eaton E-Seals?',
        a: 'Parker EI/EE are E-Rings; Eaton 66–69 are E-Seals mapped to Sonkit W-Seal WI/WE. Parker Wire Rings WI/WE remap to Sonkit OWI/OWE.',
      },
      {
        q: 'Where do HELICOFLEX® series fit?',
        a: 'Technetics HELICOFLEX® HN/HNV/HL appear as product-line coverage (not positional PN decode) alongside spring/jacketed/limiter C-Ring families.',
      },
    ],
    related: [
      { href: 'parker-o-ring-part-number.html', label: 'Parker O-Ring' },
      { href: 'parker-c-ring-part-number.html', label: 'Parker C-Ring' },
      { href: 'eaton-e-seal-66-69-decoder.html', label: 'Eaton E-Seal' },
      { href: 'index.html', label: 'All Guides' },
    ],
    sections: [
      {
        title: 'Cross-Brand Coverage Matrix (verified)',
        body: tableHtml(
          ['Product', 'Parker', 'HTMS', 'Garlock', 'Trelleborg', 'Eaton', 'Technetics', 'Sonkit'],
          rows
        ),
      },
      {
        title: 'Quick OEM Type Cheatsheet',
        body: tableHtml(
          ['Family', 'Example OEM codes'],
          [
            ['O-Ring plain', '<code>Parker ON/OM</code>, <code>HTMS OI/OE</code>, <code>Garlock NP</code>'],
            ['O-Ring vented', '<code>Parker OI/OE</code>, <code>HTMS OVI/OVE</code>, <code>Garlock SE/SO</code>, <code>MOV/MOW</code>'],
            ['O-Ring filled', '<code>Parker OP/OR</code>, <code>HTMS OGI/OGE</code>, <code>Garlock PF</code>, <code>MOT</code>'],
            ['C-Ring face', '<code>CI/CE</code>, <code>MCX/MCY</code>, <code>Eaton 61/63</code>'],
            ['E / W-Seal', '<code>Parker EI/EE</code>, <code>Eaton 66–69</code>'],
          ]
        ),
      },
    ],
    examples: [
      {
        pn: 'ECI-003160-12-14-6-CPC',
        decode: [
          ['Brand', 'Parker C-Ring Internal'],
          ['Compare', 'HTMS CI, Wills MCX, Eaton 61 → Sonkit CI family'],
        ],
        sonkit: 'See Parker C-Ring guide / live decoder for full Suggested Equivalent PN',
      },
      {
        pn: 'OVI-009965-3.18M-3/0-1-S50',
        decode: [
          ['Brand', 'HTMS vented O-Ring'],
          ['Compare', 'Parker OI, Garlock SE, Wills MOV → Sonkit OVI family'],
        ],
        sonkit: 'See HTMS O-Ring guide / live decoder',
      },
      {
        pn: '664-90-0036-C',
        decode: [
          ['Brand', 'Eaton E-Seal internal'],
          ['Compare', 'Sonkit WI (W-Seal); distinct from Parker Wire Ring OWI'],
        ],
        sonkit: 'See Eaton E-Seal guide / live decoder',
      },
    ],
  };
}

function buildXrefPages(cat) {
  const defs = [
    {
      slug: 'parker-metal-seal-cross-reference.html',
      brand: 'Parker',
      brandKey: 'parker',
      decoder: 'parker.html',
      title: 'Parker Metal Seal Cross-Reference | Sonkit Suggested Equivalents',
      description:
        'Parker → Sonkit Suggested Equivalent cross-reference for C/O/E/U/Wire ring type, material, temper, and plating remaps from the verified Parker decoder.',
      h1: 'Parker → Sonkit Cross-Reference',
      lede: 'Engineering cross-reference tables for Parker Engineered Seals type and attribute remaps. Outputs are Suggested Equivalents for reference only.',
      mapTables: [
        {
          title: 'Type Remap',
          rows: [
            ['CI/CE/CA/SI/SE/EI/EE/UI/UE', 'Pass-through (same code)'],
            ['OI → OVI', 'Vented internal O-Ring'],
            ['OE → OVE', 'Vented external O-Ring'],
            ['ON → OI', 'Plain internal O-Ring'],
            ['OM → OE', 'Plain external O-Ring'],
            ['OP → OGI', 'Pressure-filled internal'],
            ['OR → OGE', 'Pressure-filled external'],
            ['WI → OWI', 'Wire Ring internal'],
            ['WE → OWE', 'Wire Ring external'],
          ],
        },
      ],
      relatedSeries: [
        { href: 'parker-c-ring-part-number.html', label: 'C-Ring Guide' },
        { href: 'parker-o-ring-part-number.html', label: 'O-Ring Guide' },
        { href: 'parker-e-ring-u-ring-wire-ring.html', label: 'E/U/Wire Guide' },
        { href: 'parker-metal-seal-material-plating-codes.html', label: 'Materials & Platings' },
      ],
      examplePns: ['ECI-003160-12-14-6-CPC', 'EOI-002500-05-01-1-CPC', 'EON-002500-05-01-1-CPC', 'ESI-003000-11-14-1-X'],
      sonkitFn: (pn) => cat.parkerSonkit(pn),
    },
    {
      slug: 'htms-metal-seal-cross-reference.html',
      brand: 'HTMS',
      brandKey: 'htms',
      decoder: 'htms.html',
      title: 'HTMS Metal Seal Cross-Reference | Sonkit Suggested Equivalents',
      description:
        'HTMS → Sonkit Suggested Equivalent cross-reference: type pass-through, material map, HT remap, and plating element map from the verified HTMS decoder.',
      h1: 'HTMS → Sonkit Cross-Reference',
      lede: 'HTMS type codes pass through to Sonkit Suggested Equivalent types. Materials, heat treatments, and platings remap per generateSonkitPN in htms.html.',
      mapTables: [
        {
          title: 'Type Policy',
          rows: [['All HTMS sealDescriptions codes', 'Pass-through (sonkitType = typeCode)']],
        },
        {
          title: 'HT Remap',
          rows: [
            ['1 → WH', 'Work Hardened'],
            ['2 → AH', 'Age Hardened'],
            ['3 → AN', 'Soft Annealing'],
            ['6 → SAAH', 'Solution Annealing'],
            ['Other HT codes', 'Default AH'],
          ],
        },
      ],
      relatedSeries: [
        { href: 'htms-metal-o-ring-oi-ovi-ogi.html', label: 'O-Ring Guide' },
        { href: 'htms-metal-c-ring-ci-ce-cse-jce.html', label: 'C-Ring Guide' },
        { href: 'htms-specialty-radial-oysterseal-commaseal.html', label: 'Specialty Seals' },
      ],
      examplePns: ['CI-009931-3.96M-2/0-1-SN50', 'OVI-009965-3.18M-3/0-1-S50', 'JCE-005000-4.00M-2/E-1-S50'],
      sonkitFn: (pn) => cat.htmsSonkit(pn),
    },
    {
      slug: 'trelleborg-wills-rings-cross-reference.html',
      brand: 'Trelleborg',
      brandKey: 'trelleborg',
      decoder: 'trelleborg.html',
      title: 'Trelleborg Wills Rings® Cross-Reference | Sonkit Equivalents',
      description:
        'Wills Rings® MOT/MOV/MOW/MCX/MCY → Sonkit OGI/OVI/OVE/CI/CE Suggested Equivalents with material H→SS316L and treatment 4/5→SAAH maps.',
      h1: 'Trelleborg Wills Rings® → Sonkit Cross-Reference',
      lede: 'Verified SONKIT_* maps from js/trelleborg-decoder.js for Wills Rings O & C type, material, treatment, and plating Suggested Equivalents.',
      mapTables: [
        {
          title: 'Type Remap',
          rows: [
            ['MOT → OGI', 'Gas filled O'],
            ['MOV → OVI', 'Vented ID'],
            ['MOW → OVE', 'Vented OD'],
            ['MCX → CI', 'C internal'],
            ['MCY → CE', 'C external'],
          ],
        },
        {
          title: 'Material & HT',
          rows: [
            ['H → SS316L', 'AISI 316L'],
            ['E → SS321', 'AISI 321'],
            ['M → Alloy600', 'Inconel 600'],
            ['N → Alloy750', 'X750'],
            ['L → Alloy718', '718'],
            ['Treatment 4/5 → SAAH', 'X750 SAAH / 718 NACE'],
          ],
        },
      ],
      relatedSeries: [
        { href: 'trelleborg-wills-rings-o-mot-mov-mow.html', label: 'Wills Rings O' },
        { href: 'trelleborg-wills-rings-c-mcx-mcy.html', label: 'Wills Rings C' },
        { href: 'trelleborg-wills-rings-material-coating-codes.html', label: 'Materials' },
      ],
      examplePns: ['MOTCG1000-1HS', 'MCXCG1500-1NU2', 'MCYOR1050-1LR2', 'MOTBS1000-1HS'],
      sonkitFn: (pn) => cat.trelleborg.generateSonkitPN(pn).pn,
    },
    {
      slug: 'eaton-metal-seal-cross-reference.html',
      brand: 'Eaton',
      brandKey: 'eaton',
      decoder: 'eaton.html',
      title: 'Eaton Metal Seal Cross-Reference | Sonkit CI CA CE WI WE BI',
      description:
        'Eaton TF100-35D → Sonkit Suggested Equivalent cross-reference for C-Seal 61/62/63, E-Seal 66–69, Boss 80, HT A/B→WH, R/S→SAAH, and plating µm map.',
      h1: 'Eaton → Sonkit Cross-Reference',
      lede: 'Johnny-confirmed Sonkit remaps from js/eaton-decoder.js for Eaton Resilient Metallic Seals (TF100-35D).',
      mapTables: [
        {
          title: 'Series Remap',
          rows: [
            ['61 → CI', 'Face internal C-Seal'],
            ['62 → CA', 'Radial C-Seal'],
            ['63 → CE', 'Face external C-Seal'],
            ['66/68 → WI', 'E-Seal → W-Seal internal'],
            ['67/69 → WE', 'E-Seal → W-Seal external'],
            ['80 → BI', 'Boss C-Seal'],
          ],
        },
        {
          title: 'HT Remap',
          rows: [
            ['A/B → WH', 'Heat treat None'],
            ['R/S → SAAH', 'Full heat treat'],
            ['E-Seal (no digit) → SAAH', 'Default'],
            ['Boss 80 → WH', 'Default'],
          ],
        },
      ],
      relatedSeries: [
        { href: 'eaton-c-seal-61-62-63-decoder.html', label: 'C-Seal 61–63' },
        { href: 'eaton-e-seal-66-69-decoder.html', label: 'E-Seal 66–69' },
        { href: 'eaton-boss-seal-80-and-plating-codes.html', label: 'Boss 80 & Platings' },
      ],
      examplePns: ['614A91-0036-C', '664-90-0036-C', '684-W0-0036-C', '801A91-0008-C'],
      sonkitFn: (pn) => cat.eaton.generateSonkitPN(pn).pn,
    },
    {
      slug: 'garlock-metal-o-ring-cross-reference.html',
      brand: 'Garlock',
      brandKey: 'garlock',
      decoder: 'garlock.html',
      title: 'Garlock Metal O-Ring Cross-Reference | Sonkit OVI OVE OGI OI',
      description:
        'Garlock MOR 4 → Sonkit Suggested Equivalent cross-reference for SE/SO/PF/NP types, materials, and coatings from the verified Garlock decoder.',
      h1: 'Garlock → Sonkit Cross-Reference',
      lede: 'MOR 4 type and material Suggested Equivalent maps from js/garlock-decoder.js. Heat treatment defaults to AH (not encoded in MOR 4).',
      mapTables: [
        {
          title: 'Type Remap',
          rows: [
            ['SE → OVI', 'Self-energized ID'],
            ['SO → OVE', 'Self-energized OD'],
            ['PF → OGI', 'Pressure filled'],
            ['NP → OI', 'Non-energized / not PF'],
            ['SX', 'Unmapped (flagged)'],
          ],
        },
      ],
      relatedSeries: [
        { href: 'garlock-mor4-metal-o-ring-decoder.html', label: 'MOR 4 Decoder' },
        { href: 'garlock-metal-o-ring-material-plating.html', label: 'Materials & Platings' },
      ],
      examplePns: ['U2312-03625SEA', 'U6312-03625PFD', 'U8312-03625SON', 'U8420-05000SON'],
      sonkitFn: (pn) => cat.garlock.generateSonkitPN(pn).pn,
    },
    {
      slug: 'technetics-metal-seal-cross-reference.html',
      brand: 'Technetics',
      brandKey: 'technetics',
      decoder: 'technetics.html',
      title: 'Technetics Metal Seal Cross-Reference | Machined Static & HELICOFLEX®',
      description:
        'Technetics machined static series and HELICOFLEX® HN/HNV/HL product-line cross-reference to Sonkit Suggested Equivalent families from the coverage matrix.',
      h1: 'Technetics → Sonkit Cross-Reference',
      lede: 'Machined static seals are decoded positionally without a Sonkit PN builder; HELICOFLEX® series use catalog-verified product-line Suggested Equivalent families.',
      mapTables: [
        {
          title: 'Product-Line Suggested Equivalents',
          rows: [
            ['Machined static 1100/8100/9100/9200/9300', 'Sonkit full-line machined static'],
            ['HN100 / HN200', 'Spring C-Ring family'],
            ['HN200 / HN208 (2-layer)', 'Jacketed C-Ring family'],
            ['HNV 100 / HNV 200', 'Sonkit HNV'],
            ['HL / HLDE / HN208', 'Limiter C-Ring family'],
          ],
        },
      ],
      relatedSeries: [
        { href: 'technetics-machined-static-metal-seals.html', label: 'Machined Static Guide' },
        {
          href: 'technetics-helicoflex-hn-hnv-cross-reference.html',
          label: 'HELICOFLEX® Guide',
        },
      ],
      examplePns: [],
      examplesManual: [
        {
          pn: '9200-187-10250-12 08-(T)',
          decode: [
            ['Series', '9200 machined static'],
            ['Sonkit', 'Full-line machined static — confirm via engineering cross-check'],
          ],
          sonkitNote: 'No positional Sonkit PN map in technetics-decoder.js',
        },
        {
          label: 'HN100',
          decode: [['Coverage', 'Spring-energized HELICOFLEX® → Sonkit spring C-Ring family']],
          sonkitNote: 'Series-level Suggested Equivalent only',
        },
        {
          label: 'HNV 200',
          decode: [['Coverage', 'Knife-edge Delta → Sonkit HNV']],
          sonkitNote: 'Series-level Suggested Equivalent only',
        },
      ],
    },
  ];

  return defs.map((d) => {
    const examples =
      d.examplesManual ||
      (d.examplePns || []).map((pn) => ({
        pn,
        decode: [['OEM PN', pn], ['Mapping', 'See tables above + live decoder for full decode']],
        sonkit: d.sonkitFn(pn),
      }));
    return {
      slug: d.slug,
      brand: d.brand,
      brandKey: d.brandKey,
      decoder: d.decoder,
      title: d.title,
      description: d.description,
      h1: d.h1,
      lede: d.lede,
      faqs: [
        {
          q: `Are Sonkit part numbers drop-in replacements for ${d.brand}?`,
          a: 'No. They are Suggested Equivalents for engineering reference only — verify groove dimensions, materials, and certifications against drawings and operating conditions.',
        },
        {
          q: 'What does nominative fair use mean here?',
          a: 'OEM names and codes identify the referenced catalog systems only. This site is independent and not affiliated with or endorsed by those OEMs.',
        },
        {
          q: 'Where do I run a live decode?',
          a: `Open the ${d.brand} decoder and use ?pn= deep links from the worked examples.`,
        },
      ],
      related: d.relatedSeries,
      sections: d.mapTables.map((t) => ({
        title: t.title,
        body: tableHtml(
          ['OEM / Rule', 'Sonkit Suggested Equivalent / Note'],
          t.rows.map(([a, b]) => [esc(a), esc(b)])
        ),
      })),
      examples,
    };
  });
}

function renderHub(pages) {
  const groups = [
    {
      title: 'Parker',
      items: pages.filter((p) => p.slug.startsWith('parker-') && !p.slug.includes('cross-reference')),
    },
    {
      title: 'HTMS',
      items: pages.filter((p) => p.slug.startsWith('htms-') && !p.slug.includes('cross-reference')),
    },
    {
      title: 'Trelleborg Wills Rings®',
      items: pages.filter((p) => p.slug.startsWith('trelleborg-') && !p.slug.includes('cross-reference')),
    },
    {
      title: 'Eaton',
      items: pages.filter((p) => p.slug.startsWith('eaton-') && !p.slug.includes('cross-reference')),
    },
    {
      title: 'Garlock',
      items: pages.filter((p) => p.slug.startsWith('garlock-') && !p.slug.includes('cross-reference')),
    },
    {
      title: 'Technetics',
      items: pages.filter(
        (p) => p.slug.startsWith('technetics-') && !p.slug.includes('cross-reference')
      ),
    },
    {
      title: 'Engineering Selection Guide',
      items: pages.filter((p) => p.slug === 'metal-o-ring-vs-c-ring-vs-e-ring.html'),
    },
    {
      title: 'Cross-Reference Guides',
      items: pages.filter((p) => p.slug.includes('cross-reference')),
    },
  ];

  const hubPage = {
    slug: 'index.html',
    brand: 'Sonkit',
    brandKey: 'htms',
    decoder: null,
    title: 'Metal Seal Engineering Guides & Cross-Reference | Sonkit PN Decoder',
    description:
      'Catalog-verified metal seal part-number guides for Parker, HTMS, Technetics, Garlock, Trelleborg Wills Rings®, and Eaton — plus Sonkit Suggested Equivalent cross-reference pages.',
    h1: 'Engineering Reference & Cross-Reference Guides',
    lede: 'Static, catalog-verified decoder tables and Sonkit Suggested Equivalent cross-references. Launch a live OEM decoder when you need an interactive decode or RFQ.',
    faqs: [
      {
        q: 'Are these guides affiliated with the OEMs?',
        a: 'No. metalseal-pn-decoder.com is an independent Sonkit Sealing tool. OEM names are used for identification under nominative fair use.',
      },
      {
        q: 'Where do the code tables come from?',
        a: 'Every table is extracted from the verified brand decoders and coverage matrix already in this repository — not invented.',
      },
      {
        q: 'How do I get a Sonkit quote?',
        a: 'Use Request Sonkit Quote / Engineering Cross-Check on any guide, or email johnny@sonkit.cn with the OEM PN and Suggested Equivalent.',
      },
    ],
    related: [
      { href: '../parker.html', label: 'Parker Decoder' },
      { href: '../htms.html', label: 'HTMS Decoder' },
      { href: '../technetics.html', label: 'Technetics Decoder' },
      { href: '../garlock.html', label: 'Garlock Decoder' },
      { href: '../trelleborg.html', label: 'Trelleborg Decoder' },
      { href: '../eaton.html', label: 'Eaton Decoder' },
    ],
    sections: groups.map((g) => ({
      title: g.title,
      body: `<ul>${g.items
        .map((p) => `<li><a href="${esc(p.slug)}">${esc(p.h1)}</a> — ${esc(p.description)}</li>`)
        .join('')}</ul>`,
    })),
    examples: [],
  };

  // Custom hub layout with cards
  const canonical = `${SITE}/guides/`;
  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      breadcrumbLd(hubPage.h1, ''),
      {
        '@type': 'TechArticle',
        headline: hubPage.title,
        description: hubPage.description,
        datePublished: LASTMOD,
        dateModified: LASTMOD,
        author: { '@type': 'Organization', name: 'Sonkit Sealing' },
        mainEntityOfPage: canonical,
      },
      faqLd(hubPage.faqs),
      {
        '@type': 'ItemList',
        name: 'Metal seal engineering guides',
        itemListElement: pages.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: p.h1,
          url: `${SITE}${guideUrlPath(p.slug)}`,
        })),
      },
    ],
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${esc(hubPage.title)}</title>
    <meta name="description" content="${esc(hubPage.description)}">
    <link rel="canonical" href="${canonical}">
    <meta property="og:type" content="website">
    <meta property="og:title" content="${esc(hubPage.title)}">
    <meta property="og:description" content="${esc(hubPage.description)}">
    <meta property="og:url" content="${canonical}">
    <meta property="og:site_name" content="Metal Seal Part Number Decoder">
    <meta property="og:image" content="${SITE}/icon-512.png">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="${esc(hubPage.title)}">
    <meta name="twitter:description" content="${esc(hubPage.description)}">
    <meta name="twitter:image" content="${SITE}/icon-512.png">
    <script type="application/ld+json">
${JSON.stringify(jsonLd, null, 2)}
    </script>
    <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png">
    <link rel="stylesheet" href="/css/sonkit-common.css">
    <style>
      body.guide-page { background: var(--bg-canvas); color: var(--ink-primary); font-family: var(--font-sans); margin: 0; }
      .guide-header { background: var(--nav-bg); color: #fff; }
      .guide-header .inner { max-width: 960px; margin: 0 auto; padding: 0.85rem 1.25rem; display: flex; justify-content: space-between; gap: 1rem; flex-wrap: wrap; align-items: center; }
      .guide-header a { color: #E2E8F0; text-decoration: none; }
      .guide-header .logo { display:flex; align-items:center; gap:0.5rem; color:#fff; font-weight:700; text-decoration:none; }
      .guide-header .logo img { width:28px; height:28px; }
      .guide-header .logo span { color:#99D6CE; font-weight:500; }
      .guide-hero { background: #0F172A; color:#fff; padding: 2rem 1.25rem 2.75rem; border-bottom: 1px solid #1E293B; }
      .guide-hero .inner { max-width: 960px; margin: 0 auto; }
      .breadcrumb { font-size: 0.8rem; color: #94A3B8; margin-bottom: 0.75rem; }
      .breadcrumb a { color: #99D6CE; text-decoration: none; }
      .guide-hero h1 { font-size: clamp(1.5rem, 2.8vw, 2.1rem); margin: 0 0 0.5rem; letter-spacing: -0.02em; color: #fff; }
      .guide-hero .lede { color:#E2E8F0; max-width: 42rem; line-height: 1.55; }
      .guide-hero .sonkit-independent-badge { color:#F1F5F9; font-size: 0.85rem; margin-top: 0.9rem; background: rgba(15, 23, 42, 0.35); border: 1px solid #99D6CE; }
      .guide-hero .sonkit-independent-badge a { color:#5EEAD4; }
      .guide-main { max-width: 960px; margin: 1.5rem auto 3rem; padding: 0 1.25rem; }
      @media (max-width: 640px) { .guide-hero { padding: 1.5rem 1.1rem 2.5rem; } }
      .hub-grid { display: grid; gap: 1rem; }
      @media (min-width: 720px) { .hub-grid { grid-template-columns: 1fr 1fr; } }
      .hub-card { background: #fff; border: 1px solid var(--border-default); border-radius: var(--radius-md); padding: 1.1rem 1.2rem; box-shadow: var(--shadow-sheet); }
      .hub-card h2 { margin: 0 0 0.65rem; font-size: 1.05rem; }
      .hub-card ul { margin: 0; padding-left: 1.1rem; }
      .hub-card li { margin: 0.35rem 0; color: var(--ink-secondary); line-height: 1.45; }
      .hub-card a { color: var(--sonkit-primary); text-decoration: none; font-weight: 600; }
      .hub-card a:hover { text-decoration: underline; }
      .sheet { background:#fff; border:1px solid var(--border-default); border-radius: var(--radius-md); padding: 1.2rem; margin-top: 1rem; }
      .faq-q { font-weight: 600; margin: 0.75rem 0 0.25rem; }
      .faq-a { margin: 0; color: var(--ink-secondary); }
      .site-legal-footer { margin-top: 2rem; }
    </style>
</head>
<body class="guide-page">
<header class="guide-header"><div class="inner">
  <a class="logo" href="/"><img src="/images/mark.svg" width="34" height="34" alt="">MetalSeal<span>PN Decoder</span></a>
  <nav aria-label="Primary"><a href="/">Home</a><a href="/guides/">Guides</a></nav>
</div></header>
<section class="guide-hero"><div class="inner">
  <nav class="breadcrumb"><a href="/">Home</a> / Guides</nav>
  <h1>${esc(hubPage.h1)}</h1>
  <p class="lede">${esc(hubPage.lede)}</p>
  <p class="sonkit-independent-badge">${BADGE}</p>
</div></section>
<main class="guide-main">
  <div class="hub-grid">
    ${groups
      .map(
        (g) => `<section class="hub-card"><h2>${esc(g.title)}</h2><ul>${g.items
          .map((p) => `<li><a href="${esc(guideUrlPath(p.slug))}">${esc(p.h1)}</a></li>`)
          .join('')}</ul></section>`
      )
      .join('\n')}
  </div>
  <section class="sheet"><h2>FAQ</h2>${faqHtml(hubPage.faqs)}</section>
  ${relatedLinks(hubPage.related)}
</main>
<footer class="site-legal-footer"><div class="footer-inner">
  <div class="footer-links">
    <a href="/">Home</a>
    <a href="/guides/">Guides</a>
    <a href="https://www.sonkitsealing.com/" target="_blank" rel="noopener">Sonkit Sealing</a>
    <a href="mailto:johnny@sonkit.cn">Contact</a>
  </div>
  <div class="legal-disclaimer"><h3>${DISCLAIMER_TITLE}</h3>${DISCLAIMER_HTML}</div>
  <p class="footer-copy">© <span class="footer-year"></span> MetalSeal PN Decoder · Independent tool by Sonkit Sealing</p>
</div></footer>
<script>document.querySelectorAll('.footer-year').forEach(function(el){el.textContent=new Date().getFullYear();});</script>
</body></html>`;
}

/* -------------------------------------------------------------------------- */
/* Main                                                                       */
/* -------------------------------------------------------------------------- */

function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const cat = loadCatalog();
  const pages = buildGuides(cat);

  if (pages.length !== 24) {
    console.warn(`Expected 24 guide pages, got ${pages.length}`);
  }

  for (const page of pages) {
    const html = renderPage(page);
    fs.writeFileSync(path.join(outDir, page.slug), html);
    console.log('wrote', page.slug);
  }

  fs.writeFileSync(path.join(outDir, 'index.html'), renderHub(pages));
  console.log('wrote index.html');
  console.log(`Done: ${pages.length} guides + hub`);
}

main();
