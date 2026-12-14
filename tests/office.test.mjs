import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileLayout, generate, OFFICE } from '../dist/core.mjs';

const fixtures = {
  xlsx: {
    main: 'xl/workbook.xml',
    content: 'xl/worksheets/sheet1.xml',
    text: /SUM\(C2:C4\)/,
  },
  docx: {
    main: 'word/document.xml',
    content: 'word/document.xml',
    text: /<w:t>SampleDeck<\/w:t>/,
  },
  pptx: {
    main: 'ppt/presentation.xml',
    content: 'ppt/slides/slide1.xml',
    text: /<a:t>SampleDeck<\/a:t>/,
  },
};

function readStoredZip(data) {
  const end = data.length - 22;
  assert.equal(data.readUInt32LE(end), 0x06054b50);
  const entryCount = data.readUInt16LE(end + 10);
  const directory = data.readUInt32LE(end + 16);
  assert.equal(directory + data.readUInt32LE(end + 12), end);
  const entries = new Map();
  let central = directory;
  let local = 0;
  for (let index = 0; index < entryCount; index++) {
    assert.equal(data.readUInt32LE(central), 0x02014b50);
    assert.equal(data.readUInt16LE(central + 10), 0);
    const length = data.readUInt32LE(central + 24);
    assert.equal(data.readUInt32LE(central + 20), length);
    const nameLength = data.readUInt16LE(central + 28);
    const name = data.toString('utf8', central + 46, central + 46 + nameLength);
    assert.equal(data.readUInt32LE(central + 42), local);
    assert.equal(data.readUInt32LE(local), 0x04034b50);
    assert.equal(data.readUInt16LE(local + 26), nameLength);
    const start = local + 30 + nameLength;
    assert.equal(data.toString('utf8', local + 30, start), name);
    const descriptor = start + length;
    assert.equal(data.readUInt32LE(descriptor), 0x08074b50);
    assert.equal(data.readUInt32LE(descriptor + 4), data.readUInt32LE(central + 16));
    assert.equal(data.readUInt32LE(descriptor + 8), length);
    assert.equal(data.readUInt32LE(descriptor + 12), length);
    assert.ok(!entries.has(name), `Duplicate ZIP entry ${name}`);
    entries.set(name, data.subarray(start, descriptor));
    local = descriptor + 16;
    central += 46 + nameLength;
  }
  assert.equal(local, directory);
  assert.equal(central, end);
  return entries;
}

for (const [format, fixture] of Object.entries(fixtures)) {
  test(`${format} generates an OOXML package at the requested byte count`, async () => {
    const { minimum } = fileLayout(100_000, format);
    assert.throws(() => fileLayout(minimum - 1, format), new RegExp(format, 'i'));
    assert.throws(() => fileLayout(2 ** 32, format), /4 GiB/);
    for (const bytes of [minimum, 100_000]) {
      const chunks = [];
      let written = 0;
      await generate({
        bytes,
        format,
        mode: 'repeat',
        write: chunk => chunks.push(Buffer.from(chunk)),
        onProgress: size => { written = size; },
      });
      const data = Buffer.concat(chunks);
      assert.equal(data.length, bytes);
      assert.equal(written, bytes);
      const entries = readStoredZip(data);
      assert.ok(entries.get('_rels/.rels').toString().includes(
        `/relationships/officeDocument" Target="${fixture.main}"`,
      ));
      assert.ok(entries.get('[Content_Types].xml').toString().includes(
        `PartName="/${fixture.main}" ContentType="${OFFICE[format].mime}.main+xml"`,
      ));
      assert.match(entries.get(fixture.content).toString(), fixture.text);
      const padding = entries.get('sampledeck/padding.bin');
      assert.equal(padding.length, bytes - minimum);
      assert.ok(padding.every(value => value === 0));
    }
  });
}
