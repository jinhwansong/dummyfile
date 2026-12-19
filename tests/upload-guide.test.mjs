import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../dist/' + path, import.meta.url), 'utf8');

for (const lang of ['', 'en/']) {
  test(`/${lang}guide/ has both presets, an issue template and a matching return link`, () => {
    const html = read(lang + 'guide/index.html');
    assert.match(html, /id="upload-limits"/);
    assert.match(html, /<title>10 MB/);
    assert.match(html, /<pre>[^]*9,999,999[^]*10,000,001[^]*<\/pre>/);
    for (const unit of ['MB', 'MiB']) {
      const href = `/${lang}tools/dummy-file/#v=1&task=boundary&size=10&unit=${unit}&format=pdf`;
      assert.ok(html.replaceAll('&amp;', '&').includes(`href="${href}"`));
    }
    const tool = read(lang + 'tools/dummy-file/index.html');
    assert.ok(tool.includes(`href="/${lang}guide/#upload-limits"`));
    for (const page of [html, tool]) assert.equal(page.split('/guide-study.mjs').length, 2);
  });
}

test('study requires a deliberate start and stores only an allowed source and progress', () => {
  const state = new Map();
  const sessionStorage = {
    getItem: k => state.get(k) ?? null,
    setItem: (k, value) => state.set(k, value),
    removeItem: k => state.delete(k),
  };
  function open(guide, search = '') {
    const nodes = {};
    const handlers = {};
    const controls = { task: 'boundary', size: '10', unit: 'MB' };
    const container = { prepend() {}, dataset: { ready: 'true' } };
    const document = {
      readyState: 'complete', documentElement: { lang: 'ko' },
      getElementById: id => id === 'upload-limits' ? (guide ? container : null)
        : id === 'generator' ? container : { value: controls[id] },
      querySelector: s => s === '.upload-help' ? null : { value: 'pdf' },
      createElement: tag => nodes[tag] = { setAttribute() {}, append() {} },
      addEventListener: (name, handler) => handlers[name] = handler,
    };
    runInNewContext(read('guide-study.mjs'), {
      document, sessionStorage, location: { search }, URLSearchParams, window: { addEventListener() {} },
    });
    return { nodes, controls, ready: handlers['sampledeck:boundary-ready'] };
  }
  assert.equal(open(true).nodes.button, undefined);
  const entry = open(true, '?study=1&utm_source=private-data');
  assert.equal(state.size, 0);
  entry.nodes.button.onclick();
  const progress = () => JSON.parse([...state.values()][0]);
  assert.deepEqual(progress(), { channel: 'other', step: 1 });
  const tool = open(false);
  assert.equal(progress().step, 2);
  tool.controls.size = '20';
  tool.ready();
  assert.equal(progress().step, 2);
  tool.controls.size = '10';
  tool.ready();
  tool.ready();
  assert.deepEqual(progress(), { channel: 'other', step: 3 });
  tool.nodes.button.onclick();
  assert.equal(state.size, 0);
});
