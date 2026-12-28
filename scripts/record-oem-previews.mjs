/**
 * Re-record lightweight OEM decoder preview videos for the redesigned site.
 * Outputs per brand: <brand>-preview.webm, <brand>-preview.mp4, <brand>-preview-poster.webp
 * Target size: 800×438 (matches index.html video containers).
 *
 * Usage:
 *   node scripts/record-oem-previews.mjs              # all brands
 *   node scripts/record-oem-previews.mjs parker htms  # subset
 *
 * Requires a local static server at http://127.0.0.1:8000 (e.g. npm run dev).
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outRoot = path.join(root, '.tmp-preview-record');

const BRANDS = {
  parker: {
    page: 'parker.html',
    input: '#partNumberInput',
    decodeSelector: '.input-group button',
    // Verified page examples (click by index into .example-link)
    demos: [
      { exampleIndex: 0, pn: 'ECI-003160-12-14-6-CPC' },
      { exampleIndex: 1, pn: 'EOI-002500-05-01-1-CPC' },
      { exampleIndex: 3, pn: 'ESI-003000-11-14-1-X' },
    ],
    sonkit: true,
  },
  htms: {
    page: 'htms.html',
    input: '#htmsInput',
    decodeSelector: '.input-group button',
    demos: [
      { exampleIndex: 0, pn: 'CI-009931-3.96M-2/0-1-SN50' },
      { exampleIndex: 1, pn: 'OVI-009965-3.18M-3/0-1-S50' },
      { exampleIndex: 2, pn: 'JCE-005000-4.00M-2/E-1-S50' },
    ],
    sonkit: true,
  },
  technetics: {
    page: 'technetics.html',
    input: '#techneticsInput',
    decodeSelector: '.decode-btn',
    demos: [
      { exampleIndex: 0, pn: '9200-187-10250-12 08-(T)' },
      { exampleIndex: 1, pn: '8100-18-01-03 (T)' },
      { exampleIndex: 4, pn: '9300-036-0307' },
    ],
    sonkit: false,
  },
  garlock: {
    page: 'garlock.html',
    input: '#garlockInput',
    decodeSelector: '.decode-btn',
    demos: [
      { exampleIndex: 0, pn: 'U2312-03625SEA' },
      { exampleIndex: 1, pn: 'U6312-03625PFD' },
      { exampleIndex: 2, pn: 'U8312-03625SON' },
    ],
    sonkit: true,
  },
  trelleborg: {
    page: 'trelleborg.html',
    input: '#trelleborgInput',
    decodeSelector: '.decode-btn',
    demos: [
      { exampleIndex: 0, pn: 'MOTCG1000-1HS' },
      { exampleIndex: 3, pn: 'MCXCG1500-1NU2' },
      { exampleIndex: 5, pn: 'MOTBS1000-1HS' },
    ],
    sonkit: true,
  },
  eaton: {
    page: 'eaton.html',
    input: '#eatonInput',
    decodeSelector: '.decode-btn',
    demos: [
      { exampleIndex: 0, pn: '614A91-0036-C' },
      { exampleIndex: 2, pn: '664-90-0036-C' },
      { exampleIndex: 1, pn: '624A51-0036-C' },
    ],
    sonkit: true,
  },
  jetseal: {
    page: 'jetseal.html',
    input: '#jetsealInput',
    decodeSelector: '.decode-btn',
    demos: [
      { exampleIndex: 0, pn: 'JCI 02707-030101-SSA' },
      { exampleIndex: 1, pn: 'JEI 04249-010101-SSA' },
      { exampleIndex: 2, pn: 'JVI 02316-030700-SSA' },
    ],
    sonkit: true,
  },
};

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

async function recordBrand(browser, brand) {
  const cfg = BRANDS[brand];
  if (!cfg) throw new Error(`Unknown brand: ${brand}`);

  const brandDir = path.join(outRoot, brand);
  const framesDir = path.join(brandDir, 'frames');
  await fs.rm(brandDir, { recursive: true, force: true });
  await fs.mkdir(framesDir, { recursive: true });

  const viewport = { width: 1280, height: 720 };
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  await page.goto(`http://127.0.0.1:8000/${cfg.page}`, {
    waitUntil: 'networkidle',
    timeout: 60000,
  });
  await sleep(900);

  // Prefer English for demos; ignore if switcher missing.
  await page.locator('.lang-btn[data-lang="en"]').click({ timeout: 2000 }).catch(() => {});
  await sleep(400);

  let frame = 0;
  async function snap(n = 4) {
    for (let i = 0; i < n; i++) {
      const file = path.join(framesDir, `f${String(frame).padStart(4, '0')}.png`);
      await page.screenshot({ path: file, type: 'png' });
      frame += 1;
      await sleep(80);
    }
  }

  // Opening beat: hero + empty/ready decoder
  await snap(8);

  const exampleLinks = page.locator('.example-link');
  const exampleCount = await exampleLinks.count();

  for (const demo of cfg.demos) {
    const pn = demo.pn;
    await page.evaluate(() => window.scrollTo({ top: 0 }));
    await sleep(300);
    await snap(3);

    // Prefer clicking catalog example chips when available; otherwise type + decode.
    if (typeof demo.exampleIndex === 'number' && exampleCount > demo.exampleIndex) {
      await exampleLinks.nth(demo.exampleIndex).click();
    } else {
      await page.click(cfg.input);
      await page.fill(cfg.input, '');
      for (const ch of pn) {
        await page.keyboard.type(ch, { delay: 18 });
      }
      await snap(4);
      await page.click(cfg.decodeSelector);
    }

    await page.waitForSelector('#result', { state: 'visible', timeout: 8000 });
    await sleep(500);
    // Keep the decoded card in frame — avoid scrolling into geo-reference below.
    await page.$eval('#result', (el) => el.scrollIntoView({ behavior: 'instant', block: 'start' }));
    await snap(16);

    if (cfg.sonkit) {
      const sonkit = page.locator('#btnConvertSonkit');
      if (await sonkit.count()) {
        await sonkit.click().catch(() => {});
        await sleep(500);
        // Nudge just enough to reveal Sonkit output inside #result, not past it.
        await page.evaluate(() => {
          const result = document.getElementById('result');
          const sonkitBox =
            document.getElementById('sonkitNote') ||
            document.getElementById('btnConvertSonkit');
          if (result && sonkitBox) {
            const rTop = result.getBoundingClientRect().top + window.scrollY;
            const sTop = sonkitBox.getBoundingClientRect().top + window.scrollY;
            const target = Math.min(sTop - 160, rTop + result.offsetHeight - window.innerHeight + 40);
            window.scrollTo({ top: Math.max(rTop - 72, target), behavior: 'instant' });
          }
        });
        await sleep(300);
        await snap(12);
      }
    } else {
      await page.evaluate(() => window.scrollBy({ top: 140, behavior: 'instant' }));
      await snap(8);
    }
  }

  // Language switch pulse to show i18n without bloating duration
  await page.evaluate(() => window.scrollTo({ top: 0 }));
  await page.locator('.lang-btn[data-lang="zh"]').click({ timeout: 2000 }).catch(() => {});
  await snap(6);
  await page.locator('.lang-btn[data-lang="en"]').click({ timeout: 2000 }).catch(() => {});
  await snap(4);

  await context.close();

  const webmPath = path.join(root, `${brand}-preview.webm`);
  const mp4Path = path.join(root, `${brand}-preview.mp4`);
  const posterPath = path.join(root, `${brand}-preview-poster.webp`);
  const rawMp4 = path.join(brandDir, 'raw.mp4');

  // Build from frames (~12.5 fps) → 800×438
  await run('ffmpeg', [
    '-y',
    '-framerate',
    '12.5',
    '-i',
    path.join(framesDir, 'f%04d.png'),
    '-vf',
    'scale=800:438:flags=lanczos',
    '-c:v',
    'libx264',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '23',
    rawMp4,
  ]);

  await run('ffmpeg', [
    '-y',
    '-i',
    rawMp4,
    '-an',
    '-c:v',
    'libvpx-vp9',
    '-b:v',
    '0',
    '-crf',
    '38',
    '-row-mt',
    '1',
    webmPath,
  ]);

  await run('ffmpeg', [
    '-y',
    '-i',
    rawMp4,
    '-an',
    '-c:v',
    'libx264',
    '-crf',
    '28',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    mp4Path,
  ]);

  // Poster from an early decoded-result beat (~2.2s: after first example lands)
  await run('ffmpeg', [
    '-y',
    '-ss',
    '2.2',
    '-i',
    rawMp4,
    '-frames:v',
    '1',
    '-vf',
    'scale=800:438:flags=lanczos',
    '-c:v',
    'libwebp',
    '-quality',
    '75',
    posterPath,
  ]);

  const sizes = await Promise.all(
    [webmPath, mp4Path, posterPath].map(async (p) => {
      const st = await fs.stat(p);
      return `${path.basename(p)}=${(st.size / 1024).toFixed(1)}KB`;
    })
  );
  console.log(`[${brand}] Wrote ${sizes.join(', ')} frames=${frame}`);
}

async function main() {
  const wanted = process.argv.slice(2).filter((a) => !a.startsWith('-'));
  const brands = wanted.length ? wanted : Object.keys(BRANDS);

  for (const b of brands) {
    if (!BRANDS[b]) {
      console.error(`Unknown brand: ${b}`);
      process.exit(1);
    }
  }

  await fs.mkdir(outRoot, { recursive: true });

  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-dev-shm-usage', '--no-sandbox'],
  });

  try {
    for (const brand of brands) {
      console.log(`\n=== Recording ${brand} ===`);
      await recordBrand(browser, brand);
    }
  } finally {
    await browser.close();
  }

  console.log('\nAll OEM preview recordings complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
