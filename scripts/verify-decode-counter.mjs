/**
 * Headless verification: counter renders on all 5 decoder pages and +1 on valid decode.
 * Mocks GET/POST /api/save-query.js so the check works without Supabase/Vercel.
 */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const PORT = 8765;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm'
};

const counts = { parker: 100, htms: 200, technetics: 30, garlock: 40, trelleborg: 12, eaton: 8 };

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type'
  });
  res.end(data);
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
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
    if (brand in counts) counts[brand] += 1;
    return sendJson(res, 200, {
      success: true,
      query_id: 1,
      count: brand in counts ? counts[brand] : null
    });
  }

  let filePath = path.join(root, decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname));
  if (!filePath.startsWith(root)) {
    res.writeHead(403); return res.end('Forbidden');
  }
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404); return res.end('Not found');
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

const pages = [
  { file: 'parker.html', input: '#partNumberInput', button: 'button', valid: 'ECI-003160-12-14-6-CPC', invalid: 'NOT-A-PN', brand: 'parker' },
  { file: 'htms.html', input: '#htmsInput', button: 'button', valid: 'CI-009931-3.96M-2/0-1-SN50', invalid: 'XXX', brand: 'htms' },
  { file: 'technetics.html', input: '#techneticsInput', button: '.decode-btn', valid: '9200-187-10250-12 08-(T)', invalid: 'bad', brand: 'technetics' },
  { file: 'garlock.html', input: '#garlockInput', button: '.decode-btn', valid: 'U2312-03625SEA', invalid: 'ZZZ', brand: 'garlock' },
  { file: 'trelleborg.html', input: '#trelleborgInput', button: '.decode-btn', valid: 'MOTCG1000-1HS', invalid: 'ZZZ', brand: 'trelleborg' },
  { file: 'eaton.html', input: '#eatonInput', button: '.decode-btn', valid: '614A91-0036-C', invalid: 'ZZZ', brand: 'eaton' }
];

async function waitForCounter(page) {
  await page.waitForFunction(() => {
    const root = document.getElementById('decodeCounter');
    const val = document.getElementById('decodeCounterValue');
    const flap = val && val.getAttribute('data-flap-value');
    return root && !root.hidden && val && flap && /^\d+$/.test(flap);
  }, { timeout: 8000 });
  return page.$eval('#decodeCounterValue', (el) => el.getAttribute('data-flap-value') || '');
}

async function readCounter(page) {
  return page.$eval('#decodeCounterValue', (el) => el.getAttribute('data-flap-value') || '');
}

async function main() {
  await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));
  const browser = await puppeteer.launch({
    executablePath: '/usr/local/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage']
  });

  const results = [];
  try {
    for (const spec of pages) {
      const page = await browser.newPage();
      const consoleErrors = [];
      page.on('pageerror', (err) => consoleErrors.push(String(err)));
      page.on('console', (msg) => {
        if (msg.type() === 'error') consoleErrors.push(msg.text());
      });

      await page.goto(`http://127.0.0.1:${PORT}/${spec.file}`, { waitUntil: 'networkidle0', timeout: 30000 });
      const initial = await waitForCounter(page);
      const initialNum = Number(initial.replace(/,/g, ''));

      // Invalid decode must not increment
      await page.$eval(spec.input, (el, v) => { el.value = v; }, spec.invalid);
      await page.click(spec.button);
      await new Promise((r) => setTimeout(r, 400));
      const afterInvalid = await readCounter(page);
      const afterInvalidNum = Number(afterInvalid.replace(/,/g, ''));

      // Valid decode must +1
      await page.$eval(spec.input, (el, v) => { el.value = v; }, spec.valid);
      await page.click(spec.button);
      await page.waitForFunction((prev) => {
        const val = document.getElementById('decodeCounterValue');
        if (!val) return false;
        const flap = val.getAttribute('data-flap-value') || '';
        const n = Number(flap);
        return Number.isFinite(n) && n === prev + 1;
      }, { timeout: 8000 }, initialNum);

      const afterValid = await readCounter(page);
      const afterValidNum = Number(afterValid.replace(/,/g, ''));
      const visible = await page.$eval('#decodeCounter', (el) => !el.hidden && el.getBoundingClientRect().height > 0);

      results.push({
        page: spec.file,
        brand: spec.brand,
        initial: initialNum,
        afterInvalid: afterInvalidNum,
        afterValid: afterValidNum,
        visible,
        consoleErrors
      });
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  let failed = 0;
  for (const r of results) {
    const ok =
      r.visible &&
      r.afterInvalid === r.initial &&
      r.afterValid === r.initial + 1 &&
      r.consoleErrors.length === 0;
    if (!ok) failed += 1;
    console.log(
      `${ok ? '✓' : '✗'} ${r.page}: initial=${r.initial} invalid=${r.afterInvalid} valid=${r.afterValid} visible=${r.visible}` +
        (r.consoleErrors.length ? ` errors=${JSON.stringify(r.consoleErrors)}` : '')
    );
  }
  if (failed) {
    console.error(`\nHeadless verification failed (${failed}/${results.length})`);
    process.exit(1);
  }
  console.log(`\nHeadless verification passed for all ${results.length} decoder pages.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
