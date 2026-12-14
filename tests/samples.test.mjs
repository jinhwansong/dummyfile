import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SAMPLES } from '../dist/samples.mjs';
import { fileLayout, generate } from '../dist/core.mjs';

test('real photos have matching provenance and distinct sources', () => {
  const photos = SAMPLES.filter(sample => sample.category === '실사 사진');
  assert.ok(photos.length >= 24);
  const sources = JSON.parse(readFileSync(new URL('../docs/photo-sources.json', import.meta.url), 'utf8'));
  assert.deepEqual(sources.map(({ id }) => id).sort(), photos.map(({ id }) => id).sort());
  assert.equal(new Set(sources.map(source => source.sha256)).size, photos.length);
  for (const source of sources) {
    assert.match(source.source, /^https:\/\//);
    assert.ok(source.credit && source.license && source.licenseBasis);
    assert.match(source.sha256, /^[a-f0-9]{64}$/);
  }
});

test('at least 168 distinct samples preserve the existing collections', () => {
  assert.ok(SAMPLES.length >= 168);
  assert.ok(SAMPLES.filter(sample => sample.category === '미술 작품').length >= 24);
  assert.ok(SAMPLES.filter(sample => sample.category === '인물').length >= 60);
  assert.ok(SAMPLES.filter(sample => sample.category === '동물').length >= 30);
  assert.equal(new Set(SAMPLES.map(sample => sample.id)).size, SAMPLES.length);
  assert.equal(new Set(SAMPLES.map(sample => sample.label)).size, SAMPLES.length);
  for (const sample of SAMPLES) {
    assert.match(sample.id, /^[a-z][a-z0-9-]*$/);
    for (const extension of ['png', 'jpg', 'mp4', 'thumb.jpg', 'large.jpg']) {
      assert.ok(statSync(new URL(`../dist/assets/${sample.id}.${extension}`, import.meta.url)).size > 100);
    }
  }
});

test('each sample keeps distinct content and its three formats fit exactly 1 MB', async () => {
  const hashes = { png: new Set(), jpg: new Set(), mp4: new Set() };
  for (const { id } of SAMPLES) {
    for (const format of ['png', 'jpg', 'mp4']) {
      const templateBytes = new Uint8Array(readFileSync(new URL(`../dist/assets/${id}.${format}`, import.meta.url)));
      const hash = createHash('sha256').update(templateBytes).digest('hex');
      assert.ok(!hashes[format].has(hash), `${id}.${format} duplicates a previous sample`);
      hashes[format].add(hash);
      assert.ok(fileLayout(1_000_000, format, templateBytes).minimum < 1_000_000, `${id}.${format} cannot fit 1 MB`);
      let total = 0;
      await generate({ bytes: 1_000_000, format, mode: 'repeat', templateBytes, write: async chunk => { total += chunk.length; } });
      assert.equal(total, 1_000_000, `${id}.${format}`);
    }
  }
});
