#!/usr/bin/env node
/**
 * Submit all canonical URLs from sitemap.xml to IndexNow
 * (Bing / Yandex / compatible engines including Perplexity / ChatGPT Search partners).
 *
 * Do NOT run before production deploy. After merge to main + deploy:
 *   node scripts/ping-indexnow.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');

const HOST = 'www.metalseal-pn-decoder.com';
const KEY = '02d32b3e7a690cb987c86a936e75fce8';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';

function readSitemapUrls() {
  const xml = fs.readFileSync(path.join(root, 'sitemap.xml'), 'utf8');
  const urls = [];
  const re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let m;
  while ((m = re.exec(xml))) urls.push(m[1].trim());
  return [...new Set(urls)];
}

async function main() {
  const keyFile = path.join(root, `${KEY}.txt`);
  if (!fs.existsSync(keyFile)) {
    console.error(`Missing IndexNow key file: ${KEY}.txt`);
    process.exit(1);
  }
  const keyOnDisk = fs.readFileSync(keyFile, 'utf8').trim();
  if (keyOnDisk !== KEY) {
    console.error('Key file contents do not match KEY in ping-indexnow.mjs');
    process.exit(1);
  }

  const urlList = readSitemapUrls();
  if (!urlList.length) {
    console.error('No URLs found in sitemap.xml');
    process.exit(1);
  }

  const body = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList,
  };

  console.log(`Submitting ${urlList.length} URLs to IndexNow…`);
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  });

  const text = await res.text();
  console.log('Status:', res.status);
  if (text) console.log('Body:', text);
  if (!res.ok && res.status !== 202) {
    process.exit(1);
  }
  console.log('IndexNow ping complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
