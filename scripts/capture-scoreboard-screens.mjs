/**
 * Capture desktop + mobile screenshots of the split-flap scoreboard UI.
 */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const PORT = 8766;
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

const counts = { parker: 128, htms: 96, technetics: 54, garlock: 37, trelleborg: 21 };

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
    if (brand in counts) counts[brand] += 1;
    return sendJson(res, 200, {
      success: true,
      query_id: 1,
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
  // Allow flip animation to settle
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
  try {
    // Homepage desktop
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('#brandScoreboard:not([hidden])', { timeout: 10000 });
      await waitFlap(page, '#brandScoreboard [data-scoreboard-total]');
      const file = path.join(OUT, 'scoreboard-index-desktop-1280.png');
      await page.screenshot({ path: file, fullPage: false });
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
      const file = path.join(OUT, 'scoreboard-index-mobile-390.png');
      await page.screenshot({ path: file, fullPage: false });
      shots.push(file);
      await page.close();
    }

    // Parker desktop + decode flip
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/parker.html`, { waitUntil: 'networkidle0' });
      await waitFlap(page, '#decodeCounterValue');
      let file = path.join(OUT, 'scoreboard-parker-desktop-1280.png');
      await page.screenshot({ path: file, fullPage: false });
      shots.push(file);

      await page.$eval('#partNumberInput', (el) => { el.value = 'ECI-003160-12-14-6-CPC'; });
      await page.click('button');
      await page.waitForFunction(() => {
        const el = document.getElementById('decodeCounterValue');
        return el && el.getAttribute('data-flap-value') === '0129';
      }, { timeout: 8000 });
      await new Promise((r) => setTimeout(r, 500));
      file = path.join(OUT, 'scoreboard-parker-after-decode-desktop.png');
      await page.screenshot({ path: file, fullPage: false });
      shots.push(file);
      await page.close();
    }

    // Trelleborg mobile + decode
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/trelleborg.html`, { waitUntil: 'networkidle0' });
      await waitFlap(page, '#decodeCounterValue');
      let file = path.join(OUT, 'scoreboard-trelleborg-mobile-390.png');
      await page.screenshot({ path: file, fullPage: false });
      shots.push(file);

      await page.$eval('#trelleborgInput', (el) => { el.value = 'MOTCG1000-1HS'; });
      await page.click('.decode-btn');
      await page.waitForFunction(() => {
        const el = document.getElementById('decodeCounterValue');
        return el && el.getAttribute('data-flap-value') === '0022';
      }, { timeout: 8000 });
      await new Promise((r) => setTimeout(r, 500));
      file = path.join(OUT, 'scoreboard-trelleborg-after-decode-mobile.png');
      await page.screenshot({ path: file, fullPage: false });
      shots.push(file);
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  console.log('Screenshots saved:');
  for (const s of shots) console.log(' - ' + s);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
