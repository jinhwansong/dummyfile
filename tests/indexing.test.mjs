import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { applyStaticLocale, setLocale } from '../dist/i18n.mjs';
import { onRequest } from '../functions/_middleware.js';
import { classify } from '../scripts/check-index-urls.mjs';

const origin = 'https://sampledeck.me';
test('offline URL review separates canonical variants, legacy redirects and unknown pages', async () => {
  for (const [url, expected] of [
    [origin + '/en/guide/', 'sitemap-check-in-console'],
    [origin + '/en/guide/?utm_source=qa', 'canonical-variant'],
    [origin + '/en/tools/clean-archive/&ct=ga&cd=test', 'known-redirect'],
    [origin + '/?tab=text', 'known-redirect'],
    [origin + '/not-found/', 'review-path'],
    ['https://sampledeck.me.example/', 'review-host'],
  ]) assert.equal(await classify(url), expected);
});

test('bilingual example links open the right file formats, sizes and CSV filter', () => {
  for (const prefix of ['', 'en/']) {
    const html = read(prefix + 'tools/sample-files/index.html').split('<template data-guide=')[0];
    const links = [...html.matchAll(/href="([^"]+dummy-file\/#v=1[^"]+)"/g)]
      .map(m => new URL(m[1].replaceAll('&amp;', '&'), origin));
    assert.equal(links.length, 3);
    assert.deepEqual(links.map(url => {
      assert.equal(url.pathname, '/' + prefix + 'tools/dummy-file/');
      const params = new URLSearchParams(url.hash.slice(1));
      return ['task', 'size', 'unit', 'format'].map(k => params.get(k));
    }), [['single','10','MB','pdf'], ['single','100','MB','txt'], ['single','1','GB','txt']]);
    const data = read(prefix + 'tools/test-data/index.html').split('<template data-guide=')[0];
    assert.ok(data.includes(`href="/${prefix}tools/sample-files/#csv"`));
  }
});
const read = path => readFileSync(new URL('../dist/' + path, import.meta.url), 'utf8');
const request = (path, method = 'GET') => onRequest({
  request: new Request(origin + path, { method }),
  next: () => new Response('unchanged'),
});

test('legacy generator tabs redirect once to the localized tool and keep other parameters', async () => {
  for (const prefix of ['', '/en']) {
    for (const [tab, slug] of Object.entries({ file: 'dummy-file', data: 'test-data', text: 'dummy-text', list: 'sample-files' })) {
      const target = prefix + '/tools/' + slug + '/?utm_source=qa';
      for (const path of ['/', '/index.html', '/tools/dummy-file/']) {
        const res = await request(prefix + path + '?tab=' + tab + '&utm_source=qa');
        assert.equal(res.status, 301);
        assert.equal(res.headers.get('location'), origin + target);
      }
      assert.equal((await request(target)).status, 200);
    }
  }
  assert.equal((await request('/en?tab=file', 'HEAD')).status, 301);
  assert.equal((await request('/?tab=data', 'POST')).status, 200);
  for (const path of ['/?tab=constructor', '/?tab=unknown', '/tools/safe-pdf/?tab=data', '/guide/?tab=text']) {
    assert.equal((await request(path)).status, 200);
  }
});

test('malformed share suffixes redirect once on every localized tool without changing real queries', async () => {
  const paths = [...read('sitemap.xml').matchAll(/<loc>https:\/\/sampledeck.me(\/[^<]*\/tools\/[^<]+\/|\/tools\/[^<]+\/)<\/loc>/g)];
  assert.equal(paths.length, 26);
  for (const [, path] of paths) {
    for (const suffix of ['&ss=fb&rt=CleanArchive+ZIP', '&ct=ga&cd=example']) {
      const res = await request(path + suffix + '?utm_source=qa');
      assert.equal(res.status, 301);
      assert.equal(res.headers.get('location'), origin + path + '?utm_source=qa');
    }
    assert.equal((await request(path)).status, 200);
  }
  for (const path of ['/tools/unknown/&ct=ga', '/tools/clean-archive/&ct=game', '/tools/clean-archive/?ss=fb', '/tools/clean-archive/&ss=fb/subpath', '/guide/&ct=ga']) {
    assert.equal((await request(path)).status, 200);
  }
  const bad = '/en/tools/clean-archive/&ct=ga&cd=x';
  assert.equal((await request(bad, 'HEAD')).status, 301);
  assert.equal((await request(bad, 'POST')).status, 200);
});

test('every sitemap page has one self-canonical and reciprocal Korean and English alternates', () => {
  const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
  const titles = new Set();
  assert.ok(urls.length >= 36);
  for (const url of urls) {
    const path = new URL(url).pathname;
    const html = read(path.slice(1) + 'index.html');
    const ko = path.replace(/^\/en\//, '/');
    assert.deepEqual([...html.matchAll(/rel="canonical" href="([^"]+)"/g)].map(m => m[1]), [url]);
    for (const [lang, href] of [['ko', origin + ko], ['en', origin + '/en' + ko]]) {
      assert.ok(urls.includes(href) && html.includes(`hreflang="${lang}" href="${href}"`), url);
    }
    assert.doesNotMatch(html, /name="(?:robots|googlebot)"[^>]*noindex/i);
    titles.add(html.match(/<title>(.+?)<\/title>/)[1]);
  }
  assert.equal(titles.size, urls.length);
});

test('localization preserves prerendered generator titles and descriptions', () => {
  for (const lang of ['en', 'ko']) {
    setLocale(lang, { persist: false });
    const description = { content: 'Tool-specific description' };
    const doc = {
      documentElement: { dataset: { fixedLang: lang } },
      title: 'Tool-specific title',
      querySelector: selector => selector === 'meta[name="description"]' ? description : null,
      querySelectorAll: () => [],
    };
    applyStaticLocale(doc);
    assert.equal(doc.title, 'Tool-specific title');
    assert.equal(description.content, 'Tool-specific description');
  }
});
