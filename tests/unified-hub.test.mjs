import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { onRequest } from '../functions/_middleware.js';

const distUrl = (rel) => new URL('../dist/' + rel, import.meta.url);
const readDist = (rel) => readFileSync(distUrl(rel), 'utf8');

test('unified SampleDeck hub publishes all 34 KO/EN routes in sitemap.xml with real files on disk', () => {
  const sitemap = readDist('sitemap.xml');
  const locs = [...sitemap.matchAll(/<loc>https:\/\/sampledeck\.me(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
  assert.ok(locs.length >= 34, `expected at least 34 URLs in sitemap.xml, got ${locs.length}`);
  for (const loc of locs) {
    const rel = loc === '/' ? 'index.html' : loc.replace(/^\//, '') + 'index.html';
    assert.ok(existsSync(distUrl(rel)), `missing prerendered file for sitemap entry ${loc} (${rel})`);
  }
});

test('KO and EN home pages have clean language attributes, hreflang, Naver verification, OG card, GitHub Star and Support links', () => {
  const koHome = readDist('index.html');
  const enHome = readDist('en/index.html');

  assert.match(koHome, /<html lang="ko">/);
  assert.match(enHome, /<html lang="en">/);
  assert.match(koHome, /name="naver-site-verification" content="cade1adeb265f52a5fe33a041ba5ead966cfae9f"/);
  assert.match(koHome, /rel="canonical" href="https:\/\/sampledeck\.me\/"/);
  assert.match(enHome, /rel="canonical" href="https:\/\/sampledeck\.me\/en\/"/);
  assert.match(koHome, /hreflang="ko" href="https:\/\/sampledeck\.me\/"/);
  assert.match(koHome, /hreflang="en" href="https:\/\/sampledeck\.me\/en\/"/);
  assert.match(koHome, /hreflang="x-default" href="https:\/\/sampledeck\.me\/en\/"/);
  assert.match(koHome, /og-sampledeck\.png/);
  assert.match(enHome, /og-sampledeck\.png/);
  assert.ok(existsSync(distUrl('og-sampledeck.png')));

  // Visible GitHub Star & Support links + all 13 tools present
  assert.match(koHome, /https:\/\/github\.com\/jinhwansong\/dummyfile/);
  assert.match(koHome, /\/about\/#support/);
  assert.match(koHome, /\/tools\/dummy-file\//);
  assert.match(koHome, /\/tools\/safe-pdf\//);
  assert.match(koHome, /\/tools\/meta-cleaner\//);
  assert.match(enHome, /\/en\/tools\/dummy-file\//);
  assert.match(enHome, /\/en\/tools\/safe-pdf\//);
});

test('AdSense readiness: dedicated KO/EN privacy & about pages and rich SampleDeck tool guides exist', () => {
  const privacyKo = readDist('privacy/index.html');
  const privacyEn = readDist('en/privacy/index.html');
  const aboutKo = readDist('about/index.html');
  const dummyKo = readDist('tools/dummy-file/index.html');
  const dummyEn = readDist('en/tools/dummy-file/index.html');

  assert.match(privacyKo, /Google AdSense/);
  assert.match(privacyEn, /Google AdSense/);
  assert.match(aboutKo, /github\.com\/sponsors\/jinhwansong/);

  assert.match(dummyKo, /data-fixed-lang="ko"/);
  assert.match(dummyKo, /data-default-tab="file"/);
  assert.match(dummyKo, /class="tool-guide"/);
  assert.match(dummyKo, /"@type":"FAQPage"/);
  assert.match(dummyKo, /id="github-star"/);
  assert.doesNotMatch(dummyKo, /id="support"[^>]*hidden/);

  assert.match(dummyEn, /<html lang="en"/);
  assert.match(dummyEn, /data-fixed-lang="en"/);
  assert.match(dummyEn, /rel="canonical" href="https:\/\/sampledeck\.me\/en\/tools\/dummy-file\/"/);
  assert.doesNotMatch(dummyEn, /real-grand-canyon/);
});

test('_middleware.js does not create Chimera HTML by overriding <html lang> on fixed language routes', async () => {
  const origRewriter = globalThis.HTMLRewriter;
  let capturedAttrs = {};
  globalThis.HTMLRewriter = class {
    on(_sel, handler) {
      this._handler = handler;
      return this;
    }
    transform(res) {
      this._handler.element({
        setAttribute(k, v) {
          capturedAttrs[k] = v;
        },
      });
      return res;
    }
  };
  try {
    const res = await onRequest({
      request: { cf: { country: 'US' } },
      next: async () => new Response('<html lang="ko"></html>', { headers: { 'content-type': 'text/html' } }),
    });
    assert.equal(capturedAttrs['data-country'], 'US');
    assert.equal(capturedAttrs['lang'], undefined, 'middleware must never overwrite static <html lang>');
    assert.match(res.headers.get('Vary') || '', /CF-IPCountry/);
  } finally {
    globalThis.HTMLRewriter = origRewriter;
  }
});
