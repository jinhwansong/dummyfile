import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { IMAGE_SIZES, coverRect, renderImageSample } from '../dist/image-samples.mjs';
import { parseSize, makeFilename, generate, fileLayout, DOWNLOAD_LIMIT, FORMATS, OFFICE } from '../dist/core.mjs';
import { categoryLabel, formatNumber, imageSizeLabel, isEnglish, onLocaleChange, sampleLabel, t, translateError } from '../dist/i18n.mjs';

test('only the four approved output sizes are offered', () => {
  assert.deepEqual(IMAGE_SIZES.map(({ value, width, height }) => [value, width, height]), [
    ['640x400', 640, 400], ['1280x800', 1280, 800], ['800x800', 800, 800], ['800x1280', 800, 1280]
  ]);
});

test('cover crop centers landscape sources for square, portrait and landscape output', () => {
  assert.deepEqual(coverRect(1280, 800, 800, 800), { sx: 240, sy: 0, sw: 800, sh: 800 });
  assert.deepEqual(coverRect(1280, 800, 800, 1280), { sx: 390, sy: 0, sw: 500, sh: 800 });
  assert.deepEqual(coverRect(1280, 800, 640, 400), { sx: 0, sy: 0, sw: 1280, sh: 800 });
  assert.deepEqual(coverRect(800, 1280, 800, 800), { sx: 0, sy: 240, sw: 800, sh: 800 });
});

test('crop rejects invalid dimensions', () => {
  for (const bad of [0, -1, 1.5, NaN, Infinity, '800', Number.MAX_SAFE_INTEGER + 1]) {
    for (let index = 0; index < 4; index++) {
      const dimensions = [1280, 800, 800, 800];
      dimensions[index] = bad;
      assert.throws(() => coverRect(...dimensions));
    }
  }
});

test('renderer rejects invalid input, formats and arbitrary output sizes before decoding', async () => {
  const jpeg = new Uint8Array([255, 216, 255, 217]);
  for (const size of ['8192x8192', '1x1', '', undefined, {}, '800X800']) {
    await assert.rejects(renderImageSample(jpeg, 'png', size));
  }
  for (const format of ['mp4', 'pdf', 'jpeg', '', undefined]) {
    await assert.rejects(renderImageSample(jpeg, format, '800x800'));
  }
  for (const input of [undefined, [], new Uint8Array(), new Uint8Array([1, 2, 3, 4])]) {
    await assert.rejects(renderImageSample(input, 'jpg', '800x800'));
  }
});

test('renderer encodes the centered crop and closes its bitmap on success and failure', async t => {
  const previousBitmap = globalThis.createImageBitmap;
  const previousDocument = globalThis.document;
  t.after(() => {
    if (previousBitmap === undefined) delete globalThis.createImageBitmap;
    else globalThis.createImageBitmap = previousBitmap;
    if (previousDocument === undefined) delete globalThis.document;
    else globalThis.document = previousDocument;
  });
  let closed = 0;
  let drawArgs;
  let output = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' });
  const bitmap = { width: 1280, height: 800, close() { closed++; } };
  const canvas = {
    getContext: () => ({ drawImage(...args) { drawArgs = args; } }),
    toBlob(callback, type) { assert.equal(type, 'image/png'); callback(output); }
  };
  globalThis.createImageBitmap = async blob => {
    assert.equal(blob.type, 'image/jpeg');
    return bitmap;
  };
  globalThis.document = { createElement(tag) { assert.equal(tag, 'canvas'); return canvas; } };
  const jpeg = new Uint8Array([255, 216, 255, 217]);
  assert.deepEqual(await renderImageSample(jpeg, 'png', '800x1280'), new Uint8Array([1, 2, 3]));
  assert.deepEqual(drawArgs, [bitmap, 390, 0, 500, 800, 0, 0, 800, 1280]);
  assert.equal(canvas.width, 800);
  assert.equal(canvas.height, 1280);
  assert.equal(closed, 1);
  output = null;
  await assert.rejects(renderImageSample(jpeg, 'png', '800x800'));
  assert.equal(closed, 2);
  canvas.getContext = () => null;
  await assert.rejects(renderImageSample(jpeg, 'png', '1280x800'));
  assert.equal(closed, 3);
});

function appFixture(render = async bytes => bytes) {
  const html = readFileSync(new URL('../dist/tools/dummy-file/index.html', import.meta.url), 'utf8');
  const source = readFileSync(new URL('../dist/app.mjs', import.meta.url), 'utf8').replace(/^import .*;$/gm, '');
  const jpeg = new Uint8Array(readFileSync(new URL('../dist/assets/coast.jpg', import.meta.url)));
  const nodes = new Map();
  const node = () => ({
    children: [], options: [{}], dataset: {}, value: '', src: '', classList: { toggle() {} },
    parentElement: { classList: { toggle() {} } },
    append(...items) {
      this.children.push(...items);
      if (this === nodes.get('image-size') && !this.value) this.value = items[0].value;
    },
    replaceChildren(...items) {
      this.children = [...items];
      if (this === nodes.get('image-size') && items[0]?.value && !this.value) this.value = items[0].value;
    },
    querySelector(sel) { return sel === 'span' ? this.children.at(-1) : null; },
    addEventListener() {}, querySelectorAll: () => [], pause() {},
    setAttribute(name, value) { this[name] = value; },
    getAttribute(name) { return this[name] ?? null; },
    removeAttribute(name) { delete this[name]; }
  });
  for (const match of html.matchAll(/\bid="([^"]+)"/g)) nodes.set(match[1], node());
  nodes.get('settings').elements = { format: { value: 'jpg' }, theme: { value: 'coast' }, mode: { value: 'repeat' } };
  nodes.get('task').value = 'single';
  nodes.get('size').value = '10';
  nodes.get('unit').value = 'MB';
  const events = new Map();
  const revoked = [];
  const fetched = [];
  let urlCount = 0;
  const context = vm.createContext({
    IMAGE_SIZES, renderImageSample: render,
    SAMPLES: [{ id: 'coast', label: '바다', category: '자연' }],
    parseSize, makeFilename, generate, fileLayout, DOWNLOAD_LIMIT, FORMATS, OFFICE,
    categoryLabel, formatNumber, imageSizeLabel, isEnglish, onLocaleChange, sampleLabel, t, translateError,
    Uint8Array, Blob, Intl, AbortController, URLSearchParams, location: { hash: '' },
    document: { getElementById: id => nodes.get(id), createElement: node, querySelectorAll: () => [] },
    window: { addEventListener(name, callback) { events.set(name, callback); } },
    URL: { createObjectURL: () => `blob:test-${++urlCount}`, revokeObjectURL: url => revoked.push(url) },
    fetch: async url => { fetched.push(url); return { ok: true, arrayBuffer: async () => jpeg.slice().buffer }; }
  });
  vm.runInContext(source, context);
  return { nodes, events, revoked, fetched, jpeg, run: code => vm.runInContext(code, context) };
}

const settle = () => new Promise(resolve => setImmediate(resolve));

test('late resize completion and failure cannot overwrite the current preview or download state', async () => {
  const pending = new Map();
  const app = appFixture((bytes, format, resolution) => new Promise((resolve, reject) => pending.set(resolution, { resolve, reject })));
  await settle();
  const firstUrl = app.nodes.get('sample-image').src;
  app.nodes.get('image-size').value = '800x800';
  app.run('update()');
  await settle();
  assert.ok(app.revoked.includes(firstUrl));
  app.nodes.get('image-size').value = '800x1280';
  app.run('update()');
  await settle();
  pending.get('800x1280').resolve(app.jpeg);
  await settle();
  const portraitUrl = app.nodes.get('sample-image').src;
  pending.get('800x800').resolve(app.jpeg);
  await settle();
  assert.equal(app.nodes.get('sample-image').src, portraitUrl);
  assert.equal(app.nodes.get('sample-image').width, 800);
  assert.equal(app.nodes.get('sample-image').height, 1280);
  assert.equal(app.nodes.get('download').disabled, false);
  assert.match(app.nodes.get('preview-name').textContent, /800x1280/);
  app.nodes.get('image-size').value = '1280x800';
  app.run('update()');
  await settle();
  app.nodes.get('image-size').value = '640x400';
  app.run('update()');
  const defaultUrl = app.nodes.get('sample-image').src;
  pending.get('1280x800').reject(new Error('late failure'));
  await settle();
  assert.equal(app.nodes.get('sample-image').src, defaultUrl);
  assert.equal(app.nodes.get('download').disabled, false);
  assert.equal(app.nodes.get('size-error').hidden, true);
  assert.equal(app.fetched.filter(url => url.endsWith('.large.jpg')).length, 1);
  app.events.get('pagehide')();
  assert.ok(app.revoked.includes(defaultUrl));
  assert.equal(app.nodes.get('sample-image').src, undefined);
  app.events.get('pageshow')();
  assert.ok(app.nodes.get('sample-image').src.startsWith('blob:'));
});

test('resize cache keeps six outputs, refetches no successful sources, and can rebuild evicted outputs', async () => {
  let renders = 0;
  const app = appFixture(async bytes => { renders++; return bytes; });
  await settle();
  for (let i = 0; i < 7; i++) {
    app.run(`loadSample('sample${i}', 'jpg', '800x800')`);
    await settle();
  }
  assert.equal(app.run('resizedKeys.size'), 6);
  assert.equal(app.run("samples['sample0.jpg.800x800']"), undefined);
  const fetches = app.fetched.length;
  app.run("loadSample('sample0', 'jpg', '800x800')");
  await settle();
  assert.equal(app.run('resizedKeys.size'), 6);
  assert.ok(app.run("samples['sample0.jpg.800x800']"));
  assert.equal(app.fetched.length, fetches);
  assert.equal(renders, 8);
});

test('non-image formats hide image sizes and basic patterns reset to the static default', async () => {
  const app = appFixture();
  await settle();
  for (const format of ['mp4', 'pdf', 'txt']) {
    app.nodes.get('settings').elements.format.value = format;
    app.run('update()');
    assert.equal(app.nodes.get('image-size-field').hidden, true);
  }
  app.nodes.get('settings').elements.format.value = 'jpg';
  app.nodes.get('settings').elements.theme.value = 'basic';
  app.nodes.get('image-size').value = '800x1280';
  app.run('update()');
  await settle();
  assert.equal(app.nodes.get('image-size-field').hidden, false);
  assert.equal(app.nodes.get('image-size').value, '640x400');
  assert.equal(app.nodes.get('image-size').disabled, true);
  assert.equal(app.fetched.some(url => url.endsWith('.large.jpg')), false);
  assert.equal(app.nodes.get('download').disabled, false);
});

test('resized PNG bytes drive the exact minimum-size error and the download template', async () => {
  const png = new Uint8Array(1_000_100);
  png.set([137, 80, 78, 71]);
  png.set([73, 69, 78, 68], png.length - 8);
  const app = appFixture(async () => png);
  await settle();
  app.nodes.get('settings').elements.format.value = 'png';
  app.nodes.get('image-size').value = '1280x800';
  app.nodes.get('size').value = '1';
  app.run('update()');
  await settle();
  assert.equal(app.nodes.get('download').disabled, true);
  assert.equal(app.nodes.get('size-error').hidden, false);
  assert.match(app.nodes.get('size-error').textContent, /1,000,112/);
  app.nodes.get('size').value = '2';
  app.run('update()');
  assert.equal(app.nodes.get('download').disabled, false);
  assert.equal(app.run('options().templateBytes'), png);
  assert.equal(app.nodes.get('sample-image').width, 1280);
  assert.equal(app.nodes.get('sample-image').height, 800);
});

