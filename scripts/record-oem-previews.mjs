/**
 * Re-record lightweight OEM decoder preview videos for the redesigned site.
 * Outputs per brand: <brand>-preview.webm, <brand>-preview.mp4, <brand>-preview-poster.webp
 * Target size: 800×438 (matches index.html video containers).
 *
 * Pacing (calm, engineer-readable ~20–22s loop):
 *   Beat 1 (~2.2s): select / show part number in the decoder input
 *   Beat 2 (~5.5s): hold Seal Type/Size, gentle nudge to Material, hold
 *   Beat 3 (~3.0s smooth scroll + ~4.0s hold): Sonkit cross-ref / Quote CTA
 *   Beat 4 (~2.0s select + ~3.8s hold): second catalog example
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

/** Capture framerate — static holds compress well at 12.5 fps. */
const FPS = 12.5;
const FRAME_MS = Math.round(1000 / FPS); // 80ms

const BRANDS = {
  parker: {
    page: 'parker.html',
    input: '#partNumberInput',
    decodeSelector: '.input-group button',
    // 2 catalog-verified examples (C-ring + O-ring) — paced for readability
    demos: [
      { exampleIndex: 0, pn: 'ECI-003160-12-14-6-CPC' },
      { exampleIndex: 1, pn: 'EOI-002500-05-01-1-CPC' },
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

function easeInOut(t) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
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
  async function snap(n = 1) {
    for (let i = 0; i < n; i++) {
      const file = path.join(framesDir, `f${String(frame).padStart(4, '0')}.png`);
      await page.screenshot({ path: file, type: 'png' });
      frame += 1;
      await sleep(FRAME_MS);
    }
  }

  /** Hold a static view for `seconds` (rounded to whole frames). */
  async function hold(seconds) {
    await snap(Math.max(1, Math.round(seconds * FPS)));
  }

  /**
   * Gradual scroll from current Y to targetY over `seconds`, capturing one
   * frame per step so the eye never loses place.
   */
  async function smoothScrollTo(targetY, seconds) {
    const frames = Math.max(8, Math.round(seconds * FPS));
    const startY = await page.evaluate(() => window.scrollY);
    for (let i = 1; i <= frames; i++) {
      const y = startY + (targetY - startY) * easeInOut(i / frames);
      await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y);
      await snap(1);
    }
  }

  async function scrollToResultTop() {
    await page.$eval('#result', (el) => el.scrollIntoView({ behavior: 'instant', block: 'start' }));
  }

  /** Scroll Y that keeps Seal Type visible while revealing Material & Temper. */
  async function materialScrollTarget() {
    return page.evaluate(() => {
      const headers = [...document.querySelectorAll('#result .section-header')];
      const mat = headers.find((h) => /Material/i.test(h.textContent || ''));
      if (!mat) return window.scrollY + 120;
      // Place Material header ~mid-upper viewport; Type may partially leave frame.
      const matDocTop = mat.getBoundingClientRect().top + window.scrollY;
      return Math.max(0, matDocTop - Math.round(window.innerHeight * 0.38));
    });
  }

  /** Compute a calm scroll target that reveals Sonkit / Quote CTA inside #result. */
  async function sonkitScrollTarget() {
    return page.evaluate(() => {
      const result = document.getElementById('result');
      const anchor =
        document.getElementById('sonkitNote') ||
        document.getElementById('btnConvertSonkit') ||
        document.querySelector('.btn-sonkit-quote') ||
        document.querySelector('.btn-send-inquiry');
      if (!result) return window.scrollY + 180;
      const rTop = result.getBoundingClientRect().top + window.scrollY;
      if (!anchor) return Math.max(0, rTop - 48);
      const aTop = anchor.getBoundingClientRect().top + window.scrollY;
      // Keep CTA near the lower-middle of the viewport so nearby specs stay readable.
      const target = aTop - Math.round(window.innerHeight * 0.42);
      return Math.max(0, Math.min(target, rTop + result.offsetHeight - window.innerHeight + 48));
    });
  }

  async function selectDemo(demo, exampleLinks, exampleCount) {
    const pn = demo.pn;
    if (typeof demo.exampleIndex === 'number' && exampleCount > demo.exampleIndex) {
      // Brief pre-click hold so the chip is visible, then click.
      await hold(0.6);
      await exampleLinks.nth(demo.exampleIndex).click();
      await sleep(350);
      // Let the filled input register for the viewer.
      await hold(1.6);
    } else {
      await page.click(cfg.input);
      await page.fill(cfg.input, '');
      // Visible typing (~2.2s budget for typical PN length)
      const delay = Math.max(40, Math.min(90, Math.floor(2000 / Math.max(pn.length, 1))));
      for (const ch of pn) {
        await page.keyboard.type(ch, { delay });
      }
      await hold(0.5);
      await page.click(cfg.decodeSelector);
    }
  }

  // ── Opening: clean decoder (~1.0s) ──────────────────────────────────────
  await hold(1.0);

  const exampleLinks = page.locator('.example-link');
  const exampleCount = await exampleLinks.count();

  for (let demoIdx = 0; demoIdx < cfg.demos.length; demoIdx++) {
    const demo = cfg.demos[demoIdx];
    const isFirst = demoIdx === 0;

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    await sleep(250);

    // Beat 1 — select PN (~2.2s)
    await selectDemo(demo, exampleLinks, exampleCount);

    await page.waitForSelector('#result', { state: 'visible', timeout: 8000 });
    await sleep(400);
    await scrollToResultTop();

    if (isFirst) {
      // Beat 2 — Type/Size hold, then gentle nudge to Material
      await hold(2.5);
      const matY = await materialScrollTarget();
      await smoothScrollTo(matY, 1.2);
      await hold(2.0);

      // Beat 3 — smooth scroll to Sonkit / Quote, then hold
      if (cfg.sonkit) {
        const sonkit = page.locator('#btnConvertSonkit');
        if (await sonkit.count()) {
          await sonkit.click().catch(() => {});
          await sleep(450);
        }
      }
      const targetY = await sonkitScrollTarget();
      await smoothScrollTo(targetY, 3.0);
      await hold(4.0);
    } else {
      // Beat 4 — second example: calm hold on decoded Type/Size
      await hold(3.8);
    }
  }

  // Brief settle at top so the loop restarts cleanly (~0.6s)
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await hold(0.6);

  await context.close();

  const webmPath = path.join(root, `${brand}-preview.webm`);
  const mp4Path = path.join(root, `${brand}-preview.mp4`);
  const posterPath = path.join(root, `${brand}-preview-poster.webp`);
  const rawMp4 = path.join(brandDir, 'raw.mp4');

  // Build from frames (12.5 fps) → 800×438
  await run('ffmpeg', [
    '-y',
    '-framerate',
    String(FPS),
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

  // Poster from first decoded-result beat (~3.5s: after opening + select lands)
  await run('ffmpeg', [
    '-y',
    '-ss',
    '3.5',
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
  console.log(`[${brand}] Wrote ${sizes.join(', ')} frames=${frame} (~${(frame / FPS).toFixed(1)}s)`);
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
