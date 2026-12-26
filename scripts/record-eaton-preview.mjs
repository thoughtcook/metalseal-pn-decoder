/**
 * Record a lightweight Eaton decoder preview (800×438).
 * Outputs: eaton-preview.webm, eaton-preview.mp4, eaton-preview-poster.webp
 *
 * Usage: node scripts/record-eaton-preview.mjs
 * Requires a local static server at http://127.0.0.1:8000 (e.g. npm run dev).
 */
import puppeteer from 'puppeteer-core';
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDir = path.join(root, '.tmp-preview-record-eaton');
const framesDir = path.join(outDir, 'frames');
const webmPath = path.join(root, 'eaton-preview.webm');
const mp4Path = path.join(root, 'eaton-preview.mp4');
const posterPath = path.join(root, 'eaton-preview-poster.webp');

const PARTS = ['614A91-0036-C', '664-90-0036-C', '624A51-0036-C'];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: 'inherit' });
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} exited ${code}`));
    });
  });
}

async function main() {
  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(framesDir, { recursive: true });

  const viewport = { width: 1280, height: 720 };
  const browser = await puppeteer.launch({
    executablePath: '/usr/local/bin/google-chrome',
    headless: true,
    args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage'],
    defaultViewport: viewport,
  });

  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.goto('http://127.0.0.1:8000/eaton.html', { waitUntil: 'networkidle0', timeout: 60000 });
  await sleep(800);

  let frame = 0;
  async function snap(n = 4) {
    for (let i = 0; i < n; i++) {
      const file = path.join(framesDir, `f${String(frame).padStart(4, '0')}.png`);
      await page.screenshot({ path: file, type: 'png' });
      frame += 1;
      await sleep(80);
    }
  }

  await page.click('.lang-btn[data-lang="en"]').catch(() => {});
  await snap(6);

  for (let i = 0; i < PARTS.length; i++) {
    await page.evaluate(() => window.scrollTo({ top: 0 }));
    await sleep(300);
    await page.$eval('#eatonInput', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, PARTS[i]);
    await snap(3);
    await page.click('.decode-btn');
    await page.waitForSelector('#result', { visible: true, timeout: 5000 });
    await sleep(400);
    await page.$eval('#result', (el) => el.scrollIntoView({ behavior: 'instant', block: 'start' }));
    await snap(10);
    await page.click('#btnConvertSonkit').catch(() => {});
    await sleep(500);
    await snap(8);
  }

  await page.evaluate(() => window.scrollTo({ top: 0 }));
  await page.click('.lang-btn[data-lang="zh"]').catch(() => {});
  await snap(5);
  await page.click('.lang-btn[data-lang="en"]').catch(() => {});
  await snap(4);

  await browser.close();

  // Build video from frames (~12.5 fps)
  const rawMp4 = path.join(outDir, 'raw.mp4');
  await run('ffmpeg', [
    '-y', '-framerate', '12.5',
    '-i', path.join(framesDir, 'f%04d.png'),
    '-vf', 'scale=800:438:flags=lanczos',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '23',
    rawMp4,
  ]);

  await run('ffmpeg', [
    '-y', '-i', rawMp4,
    '-an',
    '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '38',
    webmPath,
  ]);

  await run('ffmpeg', [
    '-y', '-i', rawMp4,
    '-an',
    '-c:v', 'libx264', '-crf', '28', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    mp4Path,
  ]);

  await run('ffmpeg', [
    '-y', '-ss', '2', '-i', rawMp4,
    '-frames:v', '1',
    '-vf', 'scale=800:438:flags=lanczos',
    '-c:v', 'libwebp', '-quality', '75',
    posterPath,
  ]);

  const sizes = await Promise.all(
    [webmPath, mp4Path, posterPath].map(async (p) => {
      const st = await fs.stat(p);
      return `${path.basename(p)}=${st.size}`;
    })
  );
  console.log('Wrote', sizes.join(', '), 'frames=', frame);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
