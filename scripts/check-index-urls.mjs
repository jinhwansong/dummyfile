// Run offline on a Search Console example URL CSV (URL in the first column).
// Never request or print untrusted URLs, tracking parameters or fragments.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { onRequest } from '../functions/_middleware.js';

const sitemap = readFileSync(new URL('../dist/sitemap.xml', import.meta.url), 'utf8');
const pages = new Set([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]));

export async function classify(raw) {
  const url = URL.parse(raw);
  if (!url || url.origin !== 'https://sampledeck.me' || url.username || url.password) return 'review-host';
  const response = await onRequest({ request: new Request(url), next: () => new Response() });
  if (response.status === 301) {
    const target = new URL(response.headers.get('location'));
    return pages.has(target.origin + target.pathname) ? 'known-redirect' : 'review-target';
  }
  if (pages.has(url.href)) return 'sitemap-check-in-console';
  return pages.has(url.origin + url.pathname) ? 'canonical-variant' : 'review-path';
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) throw new Error('Pass a UTF-8 CSV or a text file with one URL per line.');
  const rows = readFileSync(file, 'utf8').replace(/^\uFEFF/, '').split(/\r?\n/);
  const groups = {};
  for (const [i, line] of rows.entries()) {
    const value = line.match(/^\s*(?:"([^"]+)"|([^,\t]+))/);
    if (!value) continue;
    const url = (value[1] ?? value[2]).trim();
    if (!url || (i === 0 && /^(URL|Page|페이지|주소)$/i.test(url))) continue;
    const group = await classify(url);
    (groups[group] ??= []).push(i + 1);
  }
  for (const [name, numbers] of Object.entries(groups)) {
    console.log(name, numbers.length, 'rows', numbers.join(','));
  }
}
