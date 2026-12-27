/**
 * Visual + behavioral verification for light scoreboards, Eaton button, and decode dedup.
 */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const PORT = 8771;
const OUT = '/opt/cursor/artifacts';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm'
};

const counts = {
  parker: 128,
  htms: 96,
  technetics: 54,
  garlock: 37,
  trelleborg: 21,
  eaton: 12
};

const posts = [];

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*'
  });
  res.end(data);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  if (req.method === 'OPTIONS') {
    res.writeHead(204, { 'Access-Control-Allow-Origin': '*' });
    return res.end();
  }
  if (url.pathname === '/api/save-query.js' || url.pathname === '/api/save-query') {
    if (req.method === 'GET') {
      const brand = String(url.searchParams.get('brand') || '').toLowerCase();
      if (brand === 'all') {
        let total = 0;
        for (const k of Object.keys(counts)) total += counts[k];
        return sendJson(res, 200, { success: true, counts: { ...counts }, total, source: 'mock' });
      }
      if (!(brand in counts)) return sendJson(res, 400, { success: false, error: 'bad brand' });
      return sendJson(res, 200, { success: true, brand, count: counts[brand], source: 'mock' });
    }
    let body = '';
    for await (const chunk of req) body += chunk;
    let parsed = {};
    try { parsed = JSON.parse(body || '{}'); } catch (_) {}
    const brand = String(parsed.decoder_type || '').toLowerCase();
    posts.push({ brand, part_number: parsed.part_number, at: Date.now() });
    if (brand in counts) counts[brand] += 1;
    return sendJson(res, 200, {
      success: true,
      query_id: posts.length,
      count: brand in counts ? counts[brand] : null
    });
  }
  let filePath = path.join(root, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!filePath.startsWith(root)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    return res.end('Not found');
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

async function waitFlap(page, selector) {
  await page.waitForFunction((sel) => {
    const el = document.querySelector(sel);
    return el && el.getAttribute('data-flap-value');
  }, { timeout: 10000 }, selector);
  await new Promise((r) => setTimeout(r, 700));
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));
  const browser = await puppeteer.launch({
    executablePath: '/usr/local/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
  });

  const shots = [];
  const checks = [];

  try {
    // Homepage desktop — light scoreboard + brand cards
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('#brandScoreboard:not([hidden])', { timeout: 10000 });
      await waitFlap(page, '#brandScoreboard [data-scoreboard-total]');

      const theme = await page.evaluate(() => {
        const board = document.querySelector('#brandScoreboard');
        const cell = document.querySelector('.brand-score-cell');
        const digit = document.querySelector('#brandScoreboard .sf-digit');
        const flapTop = document.querySelector('#brandScoreboard .sf-top');
        const subtitle = document.querySelector('.brand-scoreboard-subtitle');
        const bs = getComputedStyle(board);
        const cs = getComputedStyle(cell);
        const ds = getComputedStyle(digit);
        const ss = subtitle ? getComputedStyle(subtitle) : null;
        return {
          boardImage: bs.backgroundImage,
          boardBorder: bs.borderTopColor,
          cellImage: cs.backgroundImage,
          digitColor: ds.color,
          flapTopImage: flapTop ? getComputedStyle(flapTop).backgroundImage : '',
          subtitleText: subtitle ? subtitle.textContent.trim() : '',
          subtitleColor: ss ? ss.color : '',
          subtitleTransform: ss ? ss.textTransform : '',
          subtitleSize: ss ? parseFloat(ss.fontSize) : 0
        };
      });
      checks.push(['metallic scoreboard board gradient', /rgb\(228,\s*232,\s*239\).*rgb\(201,\s*210,\s*223\)/.test(theme.boardImage)]);
      checks.push(['gunmetal digit color off-white', /rgb\(248,\s*250,\s*252\)/.test(theme.digitColor)]);
      checks.push(['brand cell metallic silver-gray', /rgb\(238,\s*241,\s*246\).*rgb\(223,\s*229,\s*238\)/.test(theme.cellImage)]);
      checks.push(['gunmetal flap top gradient', /rgb\(78,\s*89,\s*104\).*rgb\(61,\s*71,\s*86\)/.test(theme.flapTopImage)]);
      checks.push(['scoreboard subtitle copy present', theme.subtitleText === "Part numbers we've decoded so far"]);
      checks.push(['scoreboard subtitle dark slate', /rgb\(51,\s*65,\s*85\)/.test(theme.subtitleColor)]);
      checks.push(['scoreboard subtitle not all-caps', theme.subtitleTransform === 'none']);
      checks.push(['scoreboard subtitle ~12.5px', theme.subtitleSize >= 12 && theme.subtitleSize <= 13.5]);

      const file = path.join(OUT, 'light-index-desktop-1280.png');
      await page.screenshot({ path: file, fullPage: false });
      shots.push(file);
      await page.close();
    }

    // Eaton card close-up
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 900, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('.brand-card.eaton .btn-select', { timeout: 10000 });
      const eatonBtn = await page.evaluate(() => {
        const btn = document.querySelector('.brand-card.eaton .btn-select');
        const s = getComputedStyle(btn);
        return {
          bg: s.backgroundColor,
          color: s.color,
          radius: s.borderRadius,
          padding: s.padding,
          fontWeight: s.fontWeight,
          text: btn.textContent.trim()
        };
      });
      checks.push(['Eaton btn has brand blue bg', /rgb\(0,\s*102,\s*179\)/.test(eatonBtn.bg)]);
      checks.push(['Eaton btn white text', /rgb\(255,\s*255,\s*255\)/.test(eatonBtn.color)]);
      checks.push(['Eaton btn pill radius', parseFloat(eatonBtn.radius) >= 40]);
      checks.push(['Eaton btn label', eatonBtn.text === 'Launch Decoder']);

      const card = await page.$('.brand-card.eaton');
      const file = path.join(OUT, 'light-index-eaton-card.png');
      await card.screenshot({ path: file });
      shots.push(file);
      await page.close();
    }

    // Homepage mobile
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('#brandScoreboard:not([hidden])', { timeout: 10000 });
      await waitFlap(page, '#brandScoreboard [data-scoreboard-total]');
      const file = path.join(OUT, 'light-index-mobile-390.png');
      await page.screenshot({ path: file, fullPage: false });
      shots.push(file);
      await page.close();
    }

    // Parker: light counter + Example then Decode Now dedup
    {
      posts.length = 0;
      const before = counts.parker;
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/parker.html`, { waitUntil: 'networkidle0' });
      await waitFlap(page, '#decodeCounterValue');

      const counterTheme = await page.evaluate(() => {
        const board = document.querySelector('.decode-counter-board');
        const digit = document.querySelector('#decodeCounterValue .sf-digit');
        return {
          boardImage: getComputedStyle(board).backgroundImage,
          digitColor: getComputedStyle(digit).color,
          seamTop: getComputedStyle(document.querySelector('.sf-bottom .sf-char')).top
        };
      });
      checks.push(['parker counter board metallic gray', /rgb\(228,\s*232,\s*239\).*rgb\(201,\s*210,\s*223\)/.test(counterTheme.boardImage)]);
      checks.push(['parker digit off-white on gunmetal', /rgb\(248,\s*250,\s*252\)/.test(counterTheme.digitColor)]);
      checks.push(['parker flap half-offset preserved', counterTheme.seamTop === '-18px' || String(counterTheme.seamTop).includes('-')]);

      const file = path.join(OUT, 'light-parker-counter-desktop.png');
      await page.screenshot({ path: file, fullPage: false });
      shots.push(file);

      // Click first example (fills + auto-decodes)
      await page.click('.example-link');
      await page.waitForFunction(() => {
        const result = document.getElementById('result');
        return result && result.style.display !== 'none';
      }, { timeout: 8000 });
      await new Promise((r) => setTimeout(r, 400));

      // Click Decode Now on the same PN
      await page.click('button');
      await new Promise((r) => setTimeout(r, 800));

      checks.push(['Example→Decode Now posts exactly once', posts.length === 1]);
      checks.push(['Parker count +1 only once', counts.parker === before + 1]);
      checks.push(['Posted PN matches example', String(posts[0]?.part_number || '').toUpperCase().includes('ECI')]);

      // Different PN should still record
      await page.$eval('#partNumberInput', (el) => { el.value = 'EOI-002500-05-01-1-CPC'; });
      await page.click('button');
      await new Promise((r) => setTimeout(r, 600));
      checks.push(['Different PN posts a second time', posts.length === 2]);
      checks.push(['Parker count +2 after different PN', counts.parker === before + 2]);

      // A → B → A: returning to A must NOT post again (permanent per-user dedup)
      await page.$eval('#partNumberInput', (el) => { el.value = 'ECI-003160-12-14-6-CPC'; });
      await page.click('button');
      await new Promise((r) => setTimeout(r, 600));
      checks.push(['A→B→A skips second A POST', posts.length === 2]);
      checks.push(['Parker count unchanged after return to A', counts.parker === before + 2]);

      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  console.log('Screenshots saved:');
  for (const s of shots) console.log(' - ' + s);
  console.log('\nChecks:');
  let failed = 0;
  for (const [name, ok] of checks) {
    console.log((ok ? '  ✓ ' : '  ✗ ') + name);
    if (!ok) failed += 1;
  }
  if (failed > 0) {
    console.error('\n' + failed + ' check(s) failed');
    process.exit(1);
  }
  console.log('\nAll visual/behavioral checks passed.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
