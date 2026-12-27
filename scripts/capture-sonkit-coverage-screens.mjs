/**
 * Capture Sonkit branding + coverage dashboard screenshots for PR evidence.
 * Uses puppeteer-core + system Chrome (same pattern as capture-scoreboard-screens.mjs).
 */
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer-core';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const PORT = 8777;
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
  '.webm': 'video/webm',
};

const counts = {
  parker: 128,
  htms: 96,
  technetics: 54,
  garlock: 37,
  trelleborg: 21,
  eaton: 18,
};

function sendJson(res, status, body) {
  const data = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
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
        return sendJson(res, 200, {
          success: true,
          counts: { ...counts },
          total,
          source: 'mock',
        });
      }
      if (!(brand in counts)) {
        return sendJson(res, 400, { success: false, error: 'bad brand' });
      }
      return sendJson(res, 200, {
        success: true,
        brand,
        count: counts[brand],
        source: 'mock',
      });
    }
    return sendJson(res, 200, { success: true, query_id: 1, count: null });
  }

  let filePath = path.join(
    root,
    decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname)
  );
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

async function shot(page, file, opts = {}) {
  const full = path.join(OUT, file);
  await page.screenshot({ path: full, fullPage: !!opts.fullPage });
  return full;
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  await new Promise((resolve) => server.listen(PORT, '127.0.0.1', resolve));

  const browser = await puppeteer.launch({
    executablePath: '/usr/local/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
  });

  const shots = [];
  try {
    // 1) Desktop hero + Sonkit badge
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('.sonkit-independent-badge');
      shots.push(await shot(page, 'sonkit-index-hero-badge-desktop-1280.png'));
      await page.close();
    }

    // 2) Desktop coverage dashboard (table + pies)
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('#coverage-dashboard table.coverage-matrix');
      await page.waitForSelector('#brandCoverageChart svg');
      await page.waitForSelector('#productSupportChart svg');
      await page.$eval('#coverage-dashboard', (el) => {
        el.scrollIntoView({ block: 'start' });
      });
      await new Promise((r) => setTimeout(r, 400));
      // Clip to dashboard for a focused artifact
      const box = await page.$eval('#coverage-dashboard', (el) => {
        const r = el.getBoundingClientRect();
        return {
          x: Math.max(0, r.x - 8),
          y: Math.max(0, r.y - 8),
          width: Math.min(window.innerWidth, r.width + 16),
          height: Math.min(window.innerHeight - 8, r.height + 16),
        };
      });
      const file = path.join(OUT, 'sonkit-coverage-dashboard-desktop-1280.png');
      await page.screenshot({ path: file, clip: box });
      shots.push(file);
      await page.close();
    }

    // 3) Mobile coverage dashboard
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/`, { waitUntil: 'networkidle0' });
      await page.waitForSelector('#coverage-dashboard table.coverage-matrix');
      await page.$eval('#coverage-dashboard', (el) => {
        el.scrollIntoView({ block: 'start' });
      });
      await new Promise((r) => setTimeout(r, 400));
      shots.push(await shot(page, 'sonkit-coverage-dashboard-mobile-390.png'));
      await page.close();
    }

    // 4) Desktop footer disclaimer + Parker brand page
    {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 2 });
      await page.goto(`http://127.0.0.1:${PORT}/parker.html`, {
        waitUntil: 'networkidle0',
      });
      await page.waitForSelector('.sonkit-independent-badge');
      await page.waitForSelector('.site-legal-footer .legal-disclaimer');
      await page.$eval('.site-legal-footer', (el) => {
        el.scrollIntoView({ block: 'end' });
      });
      await new Promise((r) => setTimeout(r, 300));
      shots.push(await shot(page, 'sonkit-parker-footer-disclaimer-desktop-1280.png'));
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
