/**
 * Record a lightweight Trelleborg Wills Rings® decoder preview (800×438).
 * Outputs: trelleborg-preview.webm, trelleborg-preview.mp4, trelleborg-preview-poster.webp
 *
 * Usage: node scripts/record-trelleborg-preview.mjs
 * Requires a local static server at http://127.0.0.1:8000 (e.g. npm run dev).
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDir = path.join(root, '.tmp-preview-record');
const rawPathOut = path.join(outDir, 'trelleborg-raw.webm');
const webmPath = path.join(root, 'trelleborg-preview.webm');
const mp4Path = path.join(root, 'trelleborg-preview.mp4');
const posterPath = path.join(root, 'trelleborg-preview-poster.webp');

const PARTS = ['MOTCG1000-1HS', 'MCXCG1500-1NU2', 'MOTBS1000-1HS'];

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

async function typeInto(page, selector, text) {
  const input = page.locator(selector);
  await input.click({ clickCount: 3 });
  await sleep(200);
  await page.keyboard.press('Backspace');
  await sleep(150);
  for (const ch of text) {
    await page.keyboard.type(ch, { delay: 30 + Math.floor(Math.random() * 20) });
  }
}

async function main() {
  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(outDir, { recursive: true });

  const viewport = { width: 1280, height: 720 };

  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-dev-shm-usage'],
  });

  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    recordVideo: {
      dir: outDir,
      size: viewport,
    },
  });

  const page = await context.newPage();
  await page.goto('http://127.0.0.1:8000/trelleborg.html', { waitUntil: 'networkidle' });
  await sleep(1000);

  await page.locator('.lang-btn[data-lang="en"]').click();
  await sleep(500);

  // Demo 1: type MOTCG1000-1HS + decode + Sonkit convert
  await page.locator('#trelleborgInput').click();
  await sleep(300);
  await typeInto(page, '#trelleborgInput', PARTS[0]);
  await sleep(400);
  await page.locator('.decode-btn').click();
  await page.waitForSelector('#result', { state: 'visible' });
  await sleep(700);
  await page.locator('#result').evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  await sleep(1400);
  await page.evaluate(() => window.scrollBy({ top: 200, behavior: 'smooth' }));
  await sleep(1000);
  await page.locator('#btnConvertSonkit').click();
  await sleep(1600);

  // Demo 2: MCX C-ring sample
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await sleep(800);
  await page.locator('.example-link').nth(3).click(); // MCXCG1500-1NU2
  await page.waitForSelector('#result', { state: 'visible' });
  await sleep(600);
  await page.locator('#result').evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  await sleep(1400);
  await page.locator('#btnConvertSonkit').click();
  await sleep(1400);

  // Language switch
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await sleep(600);
  await page.locator('.lang-btn[data-lang="zh"]').click();
  await sleep(800);
  await page.locator('.lang-btn[data-lang="en"]').click();
  await sleep(600);

  // Demo 3: inch MOTBS1000-1HS
  await page.locator('.example-link').nth(5).click(); // MOTBS1000-1HS
  await page.waitForSelector('#result', { state: 'visible' });
  await sleep(600);
  await page.locator('#result').evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  await sleep(1600);
  await page.locator('#btnConvertSonkit').click();
  await sleep(1600);

  const video = page.video();
  await page.close();
  const rawPath = await video.path();
  await context.close();
  await browser.close();

  await fs.rename(rawPath, rawPathOut);

  // Lightweight VP9 webm 800x438
  await run('ffmpeg', [
    '-y', '-i', rawPathOut,
    '-an',
    '-vf', 'fps=12.5,scale=800:438:flags=lanczos',
    '-c:v', 'libvpx-vp9', '-b:v', '0', '-crf', '38',
    webmPath,
  ]);

  // H.264 mp4
  await run('ffmpeg', [
    '-y', '-i', rawPathOut,
    '-an',
    '-vf', 'fps=12.5,scale=800:438:flags=lanczos',
    '-c:v', 'libx264', '-crf', '28', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    mp4Path,
  ]);

  // Poster webp
  await run('ffmpeg', [
    '-y', '-ss', '4', '-i', rawPathOut,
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
  console.log('Wrote', sizes.join(', '));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
