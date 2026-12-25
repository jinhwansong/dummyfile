import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { onRequest } from '../functions/_middleware.js';

const distUrl = (rel) => new URL('../dist/' + rel, import.meta.url);
const readDist = (rel) => readFileSync(distUrl(rel), 'utf8');

test('each generator tab carries the localized title of its destination', () => {
  const routes = { file: 'dummy-file', text: 'dummy-text', data: 'test-data', list: 'sample-files' };
  for (const prefix of ['', 'en/']) {
    const page = slug => readDist(prefix + 'tools/' + slug + '/index.html');
    for (const slug of Object.values(routes)) {
      const html = page(slug);
      for (const [tab, target] of Object.entries(routes)) {
        const title = page(target).match(/<title>(.*?)<\/title>/)[1];
        assert.ok(html.includes(`data-page="${tab}" data-title="${title}"`));
      }
      assert.doesNotMatch(html, /id="robot-bubble"/);
    }
  }
});

test('all localized pages and 404 have a shared header and every tool has the full menu', () => {
  assert.ok(existsSync(distUrl('shell.css')));
  assert.ok(existsSync(distUrl('shell.mjs')));
  const routes = [...readDist('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)]
    .map(m => new URL(m[1]).pathname.slice(1) + 'index.html');
  for (const route of [...routes, '404.html']) {
    const html = readDist(route);
    const headers = html.match(/<header class="tool-header">[\s\S]*?<\/header>/g) || [];
    assert.equal(headers.length, 1, route);
    for (const name of ['wordmark', 'language', 'preferences', 'theme-toggle']) {
      assert.ok(headers[0].includes(`class="${name}"`), route + ' ' + name);
    }
    assert.ok(html.includes('href="/shell.css?'), route);
    const version = html.match(/href="\/shell\.css\?v=(\w+)"/)[1];
    assert.ok(html.includes(`src="/shell.mjs?v=${version}"`), route);
    assert.ok(readDist('sw.js').includes(`/shell.mjs?v=${version}`), route);
    assert.equal((html.match(/<h1\b/g) || []).length, 1, route);
    if (!route.includes('tools/')) continue;
    const menu = html.match(/<nav class="tool-menu(?:-13)?"[\s\S]*?<\/nav>/)?.[0];
    assert.equal(menu?.match(/<(?:button|a) /g)?.length, 13, route);
    assert.equal(menu?.match(/aria-current="page"/g)?.length, 1, route);
  }
});

test('unified SampleDeck hub publishes all KO/EN routes in sitemap.xml with real files on disk', () => {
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
