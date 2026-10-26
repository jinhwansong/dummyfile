import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSize, makeFilename, makeChunk, fileLayout, generate, MAX_BYTES, DOWNLOAD_LIMIT, CHUNK_SIZE } from '../dist/core.mjs';
const samples = Object.fromEntries(['png', 'jpg', 'mp4'].map(format => [format, new Uint8Array(readFileSync(new URL(`../dist/assets/sample.${format}`, import.meta.url)))]));

test('decimal units produce exact integer byte counts', () => {
  assert.equal(parseSize('1', 'B'), 1);
  assert.equal(parseSize('1.25', 'KB'), 1250);
  assert.equal(parseSize('10', 'MB'), 10_000_000);
  assert.equal(parseSize('0.001', 'MB'), 1000);
  assert.equal(parseSize('0.000001', 'MB'), 1);
  assert.equal(parseSize('5', 'GB'), MAX_BYTES);
  for (const [value, unit] of [['', 'MB'], ['0', 'MB'], ['-1', 'MB'], ['1e3', 'MB'], ['Infinity', 'MB'], ['1.1', 'B'], ['1', 'TB'], ['5.01', 'GB'], ['0.0000001', 'MB']]) {
    assert.throws(() => parseSize(value, unit));
  }
});

test('download names cannot contain paths or Windows reserved names', () => {
  assert.equal(makeFilename('테스트 자료', 'txt'), '테스트 자료.txt');
  assert.equal(makeFilename('demo.pdf', 'txt'), 'demo.txt');
  assert.equal(makeFilename('CON', 'pdf'), '_CON.pdf');
  assert.equal(makeFilename('..\\../bad:name\u0000', 'jpg').includes('/'), false);
  assert.equal(makeFilename('   ... ', 'png'), 'dummy.png');
  assert.throws(() => makeFilename('demo', 'exe'));
});

test('repeat data is exact, deterministic, and continues across chunks', () => {
  assert.deepEqual(makeChunk(20, 'bin', 'repeat', 0), new Uint8Array(20));
  const full = makeChunk(100, 'txt', 'repeat', 0);
  const parts = Buffer.concat([makeChunk(41, 'txt', 'repeat', 0), makeChunk(59, 'txt', 'repeat', 41)]);
  assert.deepEqual(Buffer.from(full), parts);
  assert.match(new TextDecoder().decode(full), /Dummy file for upload testing/);
});

test('random chunks above crypto call limit work and text stays printable ASCII', () => {
  const data = makeChunk(140_000, 'bin', 'random', 0);
  assert.equal(data.length, 140_000);
  assert.ok(new Set(data).size > 200);
  const txt = makeChunk(80_000, 'txt', 'random', 0);
  assert.ok(txt.every(n => n >= 32 && n <= 126));
});

test('generator writes exact requested size including final partial chunk', async () => {
  const parts = [], progress = [];
  await generate({ bytes: CHUNK_SIZE + 17, format: 'txt', mode: 'repeat', write: async b => parts.push(b), onProgress: n => progress.push(n) });
  assert.deepEqual(parts.map(p => p.length), [CHUNK_SIZE, 17]);
  assert.equal(progress.at(-1), CHUNK_SIZE + 17);
  assert.equal(DOWNLOAD_LIMIT, 128_000_000);
});

test('cancellation stops further writes and write failures propagate', async () => {
  const controller = new AbortController(); let writes = 0;
  await assert.rejects(generate({ bytes: CHUNK_SIZE * 2, format: 'txt', mode: 'repeat', signal: controller.signal, write: async () => { writes++; controller.abort(); } }), { name: 'AbortError' });
  assert.equal(writes, 1);
  await assert.rejects(generate({ bytes: 10, format: 'txt', mode: 'repeat', write: async () => { throw new Error('disk full'); } }), /disk full/);
});

test('generator validates its boundary before writing', async () => {
  for (const options of [{ bytes: -1 }, { bytes: 1.5 }, { bytes: MAX_BYTES + 1 }, { format: 'exe' }, { mode: 'unknown' }]) {
    await assert.rejects(generate({ bytes: 10, format: 'txt', mode: 'repeat', write: async () => assert.fail('invalid input wrote bytes'), ...options }));
  }
});

test('PDF xref and uncompressed stream lengths are correct up to 5 GB', async () => {
  const minimum = fileLayout(2000, 'pdf').minimum;
  assert.equal(fileLayout(minimum, 'pdf').remaining, 0);
  for (const bytes of [2000, 1_000_000, MAX_BYTES]) {
    const layout = fileLayout(bytes, 'pdf');
    assert.equal(layout.prefix.length + layout.remaining + layout.suffix.length, bytes);
    const prefix = new TextDecoder().decode(layout.prefix);
    assert.equal(Number(prefix.match(/6 0 obj\n<< \/Length\s+(\d+)/)[1]), layout.remaining);
    const suffix = new TextDecoder().decode(layout.suffix);
    const xref = Number(suffix.match(/startxref\n\s*(\d+)/)[1]);
    assert.equal(xref, layout.prefix.length + layout.remaining + suffix.indexOf('xref'));
    for (const [index, line] of suffix.match(/0000000000 65535 f \n([\s\S]*?)trailer/)[1].trim().split('\n').entries()) {
      const offset = Number(line.slice(0, 10));
      assert.equal(new TextDecoder().decode(layout.prefix.subarray(offset, offset + 7)), `${index + 1} 0 obj`);
    }
  }
  await assert.rejects(generate({ bytes: 1, format: 'pdf', mode: 'repeat', write: async () => assert.fail('small PDF wrote bytes') }), /최소/);
});

test('PNG padding keeps exact sizes, valid chunk CRCs, and final IEND', async () => {
  for (const extra of [12, 13, CHUNK_SIZE + 1, CHUNK_SIZE + 11, CHUNK_SIZE + 12]) {
    const parts = [];
    const bytes = samples.png.length + extra;
    await generate({ bytes, format: 'png', mode: 'random', templateBytes: samples.png, write: async b => parts.push(b) });
    const file = Buffer.concat(parts);
    assert.equal(file.length, bytes);
    let offset = 8;
    while (offset < file.length) {
      const size = file.readUInt32BE(offset);
      const content = file.subarray(offset + 4, offset + 8 + size);
      let crc = 0xffffffff;
      for (const byte of content) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
      }
      assert.equal(file.readUInt32BE(offset + 8 + size), (crc ^ 0xffffffff) >>> 0);
      offset += size + 12;
    }
    assert.equal(offset, bytes);
    assert.equal(file.subarray(-8, -4).toString(), 'IEND');
  }
  assert.throws(() => fileLayout(samples.png.length + 11, 'png', samples.png), /최소/);
});

test('JPG comment segments preserve JFIF, image payload, and awkward boundary sizes', async () => {
  const image = samples.jpg;
  const prefixSize = 4 + (image[4] << 8 | image[5]);
  for (const extra of [4, 5, 65537, 65538, 65539, 65540, CHUNK_SIZE + 1, CHUNK_SIZE + 2, CHUNK_SIZE + 3]) {
    const parts = [];
    await generate({ bytes: image.length + extra, format: 'jpg', mode: 'random', templateBytes: image, write: async b => parts.push(b) });
    const file = Buffer.concat(parts);
    assert.equal(file.length, image.length + extra);
    assert.deepEqual(file.subarray(0, prefixSize), Buffer.from(image.subarray(0, prefixSize)));
    let offset = prefixSize;
    while (offset < prefixSize + extra) {
      assert.equal(file.readUInt16BE(offset), 0xfffe);
      const size = file.readUInt16BE(offset + 2);
      assert.ok(size >= 2);
      offset += size + 2;
    }
    assert.equal(offset, prefixSize + extra);
    assert.deepEqual(file.subarray(offset), Buffer.from(image.subarray(prefixSize)));
  }
});

test('MP4 uses valid free boxes with exact sizes and preserves all video data', async () => {
  for (const extra of [8, 9, CHUNK_SIZE + 1, CHUNK_SIZE + 7, CHUNK_SIZE + 8]) {
    const parts = [];
    await generate({ bytes: samples.mp4.length + extra, format: 'mp4', mode: 'random', templateBytes: samples.mp4, write: async b => parts.push(b) });
    const file = Buffer.concat(parts);
    assert.equal(file.length, samples.mp4.length + extra);
    assert.deepEqual(file.subarray(0, samples.mp4.length), Buffer.from(samples.mp4));
    let position = samples.mp4.length;
    while (position < file.length) {
      const length = file.readUInt32BE(position);
      assert.ok(length >= 8);
      assert.equal(file.subarray(position + 4, position + 8).toString(), 'free');
      position += length;
    }
    assert.equal(position, file.length);
  }
  assert.throws(() => fileLayout(samples.mp4.length + 7, 'mp4', samples.mp4), /최소/);
});
