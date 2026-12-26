/**
 * Record a Technetics decoder live demo GIF matching Parker/HTMS preview style.
 * Output: technetics-preview.gif (~800x438, ~30–45s)
 *
 * Usage: node scripts/record-technetics-preview.mjs
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDir = path.join(root, '.tmp-preview-record');
const webmPath = path.join(outDir, 'technetics-raw.webm');
const gifPath = path.join(root, 'technetics-preview.gif');
const mp4Path = path.join('/opt/cursor/artifacts', 'technetics_decoder_live_demo.mp4');

const PARTS = [
  '9200-187-10250-12 08-(T)',
  '8100-18-01-03 (T)',
  '9300-036-0307',
];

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
    await page.keyboard.type(ch, { delay: 35 + Math.floor(Math.random() * 25) });
  }
}

async function main() {
  await fs.rm(outDir, { recursive: true, force: true });
  await fs.mkdir(outDir, { recursive: true });
  await fs.mkdir('/opt/cursor/artifacts', { recursive: true });

  // Match Parker/HTMS framing: wide desktop chrome, then scale to ~800x438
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
  await page.goto('http://127.0.0.1:8000/technetics.html', { waitUntil: 'networkidle' });
  await sleep(1200);

  // Ensure English
  await page.locator('.lang-btn[data-lang="en"]').click();
  await sleep(600);

  // --- Demo 1: type first catalog PN and decode ---
  await page.locator('#techneticsInput').click();
  await sleep(400);
  await typeInto(page, '#techneticsInput', PARTS[0]);
  await sleep(500);
  await page.locator('.decode-btn').click();
  await page.waitForSelector('#result', { state: 'visible' });
  await sleep(800);
  await page.locator('#result').evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  await sleep(1800);
  await page.evaluate(() => window.scrollBy({ top: 220, behavior: 'smooth' }));
  await sleep(1600);
  await page.evaluate(() => window.scrollBy({ top: 260, behavior: 'smooth' }));
  await sleep(1600);

  // --- Demo 2: click 8100 catalog example ---
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await sleep(900);
  await page.locator('.example-link').nth(1).click(); // 8100 (page 18)
  await page.waitForSelector('#result', { state: 'visible' });
  await sleep(700);
  await page.locator('#result').evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  await sleep(2000);
  await page.evaluate(() => window.scrollBy({ top: 240, behavior: 'smooth' }));
  await sleep(1600);

  // --- Language switch (match Parker/HTMS demos) ---
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'smooth' }));
  await sleep(700);
  await page.locator('.lang-btn[data-lang="zh"]').click();
  await sleep(1200);
  await page.locator('.lang-btn[data-lang="fr"]').click();
  await sleep(1200);
  await page.locator('.lang-btn[data-lang="en"]').click();
  await sleep(900);

  // --- Demo 3: click 9300 catalog example ---
  await page.locator('.example-link').nth(4).click(); // 9300 (page 19)
  await page.waitForSelector('#result', { state: 'visible' });
  await sleep(700);
  await page.locator('#result').evaluate((el) => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  await sleep(2200);
  await page.evaluate(() => window.scrollBy({ top: 280, behavior: 'smooth' }));
  await sleep(2000);

  // Hold final frame
  await sleep(1500);

  const video = page.video();
  await page.close();
  const rawPath = await video.path();
  await context.close();
  await browser.close();

  await fs.rename(rawPath, webmPath);

  // Convert to MP4 artifact (high quality)
  await run('ffmpeg', [
    '-y', '-i', webmPath,
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    mp4Path,
  ]);

  // Convert to GIF: 800x438, ~12.5 fps (match existing previews)
  // Two-pass palette for visual quality similar to Parker/HTMS
  const palette = path.join(outDir, 'palette.png');
  await run('ffmpeg', [
    '-y', '-i', webmPath,
    '-vf', 'fps=12.5,scale=800:438:flags=lanczos,palettegen=stats_mode=diff',
    palette,
  ]);
  await run('ffmpeg', [
    '-y', '-i', webmPath, '-i', palette,
    '-lavfi', 'fps=12.5,scale=800:438:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=3',
    '-loop', '0',
    gifPath,
  ]);

  // Probe outputs
  await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size:stream=width,height', '-of', 'default=noprint_wrappers=1', gifPath]);
  await run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration,size:stream=width,height', '-of', 'default=noprint_wrappers=1', mp4Path]);

  console.log('Wrote', gifPath);
  console.log('Wrote', mp4Path);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
