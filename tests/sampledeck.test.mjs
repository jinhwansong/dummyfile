import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { catalog, createSample } from '../dist/catalog.mjs';
import { SAMPLES } from '../dist/samples.mjs';
import { prepare } from '../scripts/adsense.mjs';

const html = readFileSync(new URL('../dist/tools/dummy-file/index.html', import.meta.url), 'utf8');
const publisher = 'ca-pub-1234567890123456';

test('the stylesheet, icons and all imported browser modules share the entry version', () => {
  const version = html.match(/src="\/?workspace\.mjs\?v=([^"]+)"/)?.[1];
  assert.ok(version);
  for (const file of ['style.css', 'favicon.svg', 'favicon.ico', 'favicon-48x48.png', 'icon-192.png', 'apple-touch-icon.png']) {
    assert.ok(html.includes(file + '?v=' + version), 'missing versioned link for ' + file);
    assert.ok(existsSync(new URL('../dist/' + file, import.meta.url)), 'missing asset ' + file);
  }
  const visited = new Set();
  function check(file) {
    if (visited.has(file)) return;
    visited.add(file);
    const source = readFileSync(new URL('../dist/' + file, import.meta.url), 'utf8');
    for (const [, name, query] of source.matchAll(/(?:import|from)\s+['"]\.\/([^'"?]+\.mjs)([^'"]*)['"]/g)) {
      assert.equal(query, '?v=' + version, file + ' imports ' + name);
      check(name);
    }
  }
  check('workspace.mjs');
  assert.ok(visited.has('office.mjs'));
});

test('Office formats are available in all three preset sizes and both input modes', () => {
  for (const format of ['xlsx', 'docx', 'pptx']) {
    assert.deepEqual(catalog.filter((x) => x.format === format).map((x) => x.mb), [1, 5, 10]);
    assert.ok(html.includes('name="format" value="' + format + '"'));
    assert.ok(html.includes('id="count-' + format + '"'));
  }
});

test('each library download has a unique name, an available template and a matching extension', () => {
  assert.equal(new Set(catalog.map((x) => x.filename)).size, catalog.length);
  assert.ok(new Set(catalog.map((x) => x.format)).size >= 22);
  for (const item of catalog) {
    assert.ok(item.filename.endsWith('.' + item.format));
    if (item.id) {
      assert.ok(existsSync(new URL('../dist/assets/' + item.id + '.' + item.format, import.meta.url)));
      assert.ok(existsSync(new URL('../dist/' + item.thumbnail.replace(/^\//, ''), import.meta.url)));
    }
  }
  for (const { id } of SAMPLES)
    assert.deepEqual(
      catalog.filter((x) => x.id === id).map((x) => x.format),
      ['jpg', 'png', 'mp4'],
    );
});

test('data fixtures preserve encoding and special cases', async () => {
  const get = (name) => createSample(catalog.find((x) => x.filename === name));
  assert.equal((await get('empty.txt')).size, 0);
  assert.equal(JSON.parse(await (await get('users.json')).text()).length, 20);
  assert.deepEqual(
    [...new Uint8Array(await (await get('users.csv')).slice(0, 3).arrayBuffer())],
    [239, 187, 191],
  );
  assert.match(await (await get('quotes.csv')).text(), /"first line\r\nsecond line"/);
  const lines = (await (await get('events.ndjson')).text()).trim().split('\n');
  assert.deepEqual(
    lines.map((line) => JSON.parse(line).id),
    Array.from({ length: 20 }, (_, i) => i + 1),
  );
  assert.equal((await get('dummy-1mb.pdf')).size, 1000000);
});

test('audio samples are two second PCM and generated test patterns have matching dimensions', async () => {
  for (const item of catalog.filter((x) => x.format === 'wav')) {
    const buf = await (await createSample(item)).arrayBuffer();
    const view = new DataView(buf);
    assert.equal(view.getUint32(24, true), 44100);
    assert.equal(view.getUint32(40, true), 44100 * 2 * 2);
    assert.equal(buf.byteLength, 44 + 44100 * 2 * 2);
    assert.equal(new Uint8Array(buf, 44).some(Boolean), item.hz !== 0);
  }
  const vectors = catalog.filter((x) => x.format === 'svg');
  assert.equal(vectors.length, 12);
  for (const item of vectors) {
    assert.ok(
      (await (await createSample(item)).text()).includes('viewBox="0 0 ' + item.w + ' ' + item.h + '"'),
    );
  }
});

test('default build has no external scripts and verification adds only ownership metadata and ads.txt', () => {
  assert.doesNotMatch(html, /adsbygoogle|ca-pub-|<script[^>]*https:|사용 안내/);
  assert.match(html, /script-src 'self' https:\/\/static\.cloudflareinsights\.com;/);
  const result = prepare(html, publisher);
  assert.match(result.html, /name="google-adsense-account"/);
  assert.doesNotMatch(result.html, /adsbygoogle|광고 게재 준비 중/);
  assert.match(result.html, /script-src 'self' https:\/\/static\.cloudflareinsights\.com;/);
  assert.equal(result.adsTxt, 'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n');
});
test('only display build emits one manual ad below the tools and rejects invalid identifiers', () => {
  const result = prepare(html, publisher, '0012345678');
  assert.equal(result.html.match(/adsbygoogle\.js/g).length, 1);
  assert.equal(result.html.match(/data-ad-slot="0012345678"/g).length, 1);
  assert.ok(result.html.indexOf('data-ad-slot') > result.html.indexOf('</main>'));
  assert.match(result.html, /src="\/?ad-slot\.js"/);
  assert.throws(() => prepare(html, publisher, '1" onclick="'));
  assert.throws(() => prepare(html, 'pub-1234', '12'));
  assert.throws(() => prepare(html, publisher, ''));
});
