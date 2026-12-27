#!/usr/bin/env node
/**
 * One-shot patcher for Sonkit independent badge, legal footer, and CTA wording
 * across brand decoder HTML pages. Safe to re-run (idempotent markers).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const BADGE_HTML = `        <p class="sonkit-independent-badge">Independent Metal Seal Decoder &amp; Cross-Reference Tool — Powered by <a href="https://www.sonkitsealing.com/" target="_blank" rel="noopener">Sonkit Sealing</a></p>`;

const CSS_LINK = `    <link rel="stylesheet" href="css/sonkit-common.css">`;

function legalFooter(extraLinks = '') {
  return `
<footer class="site-legal-footer">
    <div class="footer-inner">
        <div class="footer-links">
            <a href="index.html">Home</a>
            <a href="https://www.sonkitsealing.com/" target="_blank" rel="noopener">Sonkit Sealing</a>
            <a href="https://www.linkedin.com/in/johnny-at-sonkit/" target="_blank" rel="noopener">LinkedIn</a>
            <a href="mailto:johnny@sonkit.cn">Contact</a>${extraLinks}
        </div>
        <div class="legal-disclaimer">
            <h3>Trademark &amp; Engineering Cross-Reference Disclaimer</h3>
            <p><strong>metalseal-pn-decoder.com</strong> is an independent engineering reference and cross-reference tool operated by <strong>Sonkit Sealing</strong>. It is <strong>not affiliated with, sponsored by, authorized by, or endorsed by</strong> Parker Hannifin, HTMS (High Tech Metal Seals), Technetics Group, Garlock, Trelleborg Sealing Solutions, or Eaton.</p>
            <p>All brand names, trademarks, and series designations are the property of their respective owners and are used solely for identification and cross-reference purposes (nominative fair use).</p>
            <p>Decoded outputs and Sonkit cross-reference part numbers are <strong>Suggested Equivalents</strong> for engineering reference only — not guaranteed drop-in replacements. Final seal selection, groove dimensions, materials, and certifications (aerospace, nuclear, high-pressure, etc.) must be verified against engineering drawings and actual operating conditions.</p>
        </div>
        <p class="footer-copy">© <span class="footer-year"></span> MetalSeal PN Decoder · Independent tool by Sonkit Sealing</p>
    </div>
</footer>
<script>
  document.querySelectorAll('.footer-year').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
</script>`;
}

const PAGES = [
  'parker.html',
  'htms.html',
  'technetics.html',
  'garlock.html',
  'trelleborg.html',
  'eaton.html',
];

function ensureCssLink(html) {
  if (html.includes('css/sonkit-common.css')) return html;
  return html.replace('</head>', `${CSS_LINK}\n</head>`);
}

function ensureBadge(html) {
  if (html.includes('sonkit-independent-badge')) return html;
  // Insert after first hero closing </div> that follows <div class="hero">
  const heroRe = /(<div class="hero">[\s\S]*?<p[^>]*>[\s\S]*?<\/p>)/i;
  if (!heroRe.test(html)) {
    throw new Error('Could not locate hero subtitle for badge insertion');
  }
  return html.replace(heroRe, `$1\n${BADGE_HTML}`);
}

function ensureFooter(html) {
  if (html.includes('site-legal-footer')) return html;
  if (!html.includes('</body>')) throw new Error('Missing </body>');
  return html.replace('</body>', `${legalFooter()}\n</body>`);
}

function updateSonkitCta(html, file) {
  // Add xref label before convert button if present
  if (
    html.includes('btnConvertSonkit') &&
    !html.includes('sonkit-xref-label')
  ) {
    html = html.replace(
      /(<div class="action-buttons"[^>]*>\s*)(<button[^>]*id="btnConvertSonkit")/i,
      `$1<p class="sonkit-xref-label">Sonkit Cross-Reference · Suggested Equivalent</p>\n                    $2`
    );
  }

  // Convert button default visible text (data-i18n still drives locale)
  html = html.replace(
    />(Convert to Sonkit PN)</g,
    '>Sonkit Cross-Reference<'
  );

  // Strengthen Send Inquiry CTA label in markup defaults
  html = html.replace(
    /(data-i18n="btnSendInquiry">)Send Inquiry(<\/span>)/g,
    '$1Request Sonkit Quote / Engineering Cross-Check$2'
  );

  // Add quote button class for emphasis
  html = html.replace(
    /class="btn-action btn-send-inquiry"/g,
    'class="btn-action btn-send-inquiry btn-sonkit-quote"'
  );

  // Technetics: no Sonkit convert — still emphasize quote CTA layout
  if (file === 'technetics.html' && !html.includes('sonkit-xref-label')) {
    html = html.replace(
      /(<div class="action-buttons">)/,
      `$1\n                    <p class="sonkit-xref-label">Sonkit Cross-Reference · Suggested Equivalent</p>`
    );
  }

  // Fallback JS strings that reset button text
  html = html.replace(
    / \|\| ['"]Convert to Sonkit PN['"]/g,
    ` || 'Sonkit Cross-Reference'`
  );
  html = html.replace(
    /: ["']Convert to Sonkit PN["']/g,
    `: 'Sonkit Cross-Reference'`
  );

  return html;
}

for (const file of PAGES) {
  const full = path.join(root, file);
  let html = fs.readFileSync(full, 'utf8');
  html = ensureCssLink(html);
  html = ensureBadge(html);
  html = updateSonkitCta(html, file);
  html = ensureFooter(html);
  fs.writeFileSync(full, html);
  console.log('patched', file);
}
