import { applyStaticLocale, isEnglish, onLocaleChange, setLocale, t } from './i18n.mjs?v=sampledeck-13';
import './app.mjs?v=sampledeck-13';
import './generators.mjs?v=sampledeck-13';
import './library.mjs?v=sampledeck-13';
import './support.mjs?v=sampledeck-13';
import { parseSize, FORMATS as formats } from './core.mjs?v=sampledeck-13';
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const root = document.documentElement,
  form = $('#settings'),
  task = $('#task');
const paths = {
  moon: 'M5 1h4v2H7v2H5v4h2v2h4v2H5v-1H3v-2H2V4h1V2h2V1z',
  sun: 'M6 1h2v2H6V1zm0 10h2v2H6v-2zM1 6h2v2H1V6zm10 0h2v2h-2V6zM3 3h2v2H3V3zm6 6h2v2H9V9zm0-6h2v2H9V3zM3 9h2v2H3V9zm2-4h4v4H5V5z',
};
const icon = (name) =>
  `<svg class="px" aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" shape-rendering="crispEdges" fill="currentColor"><path d="${paths[name]}"/></svg>`;

const DOT_FONT = {
  0: ['01110','10001','10011','10101','11001','10001','01110'],
  1: ['00100','01100','00100','00100','00100','00100','01110'],
  2: ['01110','10001','00001','00110','01000','10000','11111'],
  3: ['11110','00001','00001','01110','00001','00001','11110'],
  4: ['00010','00110','01010','10010','11111','00010','00010'],
  5: ['11111','10000','11110','00001','00001','10001','01110'],
  6: ['01110','10000','11110','10001','10001','10001','01110'],
  7: ['11111','00001','00010','00100','01000','01000','01000'],
  8: ['01110','10001','10001','01110','10001','10001','01110'],
  9: ['01110','10001','10001','01111','00001','00010','01100'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01110','10001','10000','10000','10000','10001','01110'],
  F: ['11111','10000','10000','11110','10000','10000','10000'],
  G: ['01110','10001','10000','10111','10001','10001','01110'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['01110','00100','00100','00100','00100','00100','01110'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  R: ['11110','10001','10001','11110','10100','10010','10001'],
  W: ['10001','10001','10001','10101','10101','11011','10001'],
  '.': ['00','00','00','00','00','11','11'],
  ' ': ['000','000','000','000','000','000','000'],
};

let currentPage = 'file';
let lastMatrixText = '';
function renderDotMatrix(text) {
  const host = $('#dot-matrix');
  if (!host || text === lastMatrixText) return;
  lastMatrixText = text;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('shape-rendering', 'crispEdges');
  let cursor = 0;
  for (const ch of String(text).toUpperCase().slice(0, 9)) {
    const glyph = DOT_FONT[ch] ?? DOT_FONT[' '];
    const cols = glyph[0].length;
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < cols; c++) {
        const rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('x', String((cursor + c) * 5));
        rect.setAttribute('y', String(r * 5));
        rect.setAttribute('width', '4');
        rect.setAttribute('height', '4');
        rect.setAttribute('fill', glyph[r][c] === '1' ? 'var(--dot-on)' : 'var(--dot-off)');
        svg.append(rect);
      }
    }
    cursor += cols + 1;
  }
  svg.setAttribute('viewBox', `0 0 ${Math.max(10, (cursor - 1) * 5)} 35`);
  host.replaceChildren(svg);
}

function renderDotMeter(ratio) {
  const host = $('#dot-meter');
  if (!host) return;
  const lit = Math.max(1, Math.min(32, Math.round(ratio * 32)));
  const nodes = Array.from({ length: 32 }, (_, i) => {
    const seg = document.createElement('i');
    if (i < lit) seg.className = i >= 26 ? 'hi' : 'on';
    return seg;
  });
  host.replaceChildren(...nodes);
}

function syncDotBanner() {
  if (!$('#dot-banner')) return;
  if (currentPage === 'file') {
    const val = String($('#size')?.value || '10').trim();
    const unit = $('#unit')?.value || 'MB';
    const cleanNum = /^\d+(?:\.\d{1,2})?$/.test(val) ? val : '0';
    renderDotMatrix(`${cleanNum} ${unit}`);
    $('#dot-file').textContent = $('#preview-name')?.textContent || '';
    $('#dot-state').textContent = $('#preview-heading')?.textContent || 'READY';
    $('#dot-bytes').textContent = $('#preview-bytes')?.textContent || '';
    let ratio = 0.55;
    try {
      const b = parseSize(val, unit);
      ratio = Math.min(1, Math.log10(Math.max(10, b)) / 9.7);
    } catch { ratio = 0.08; }
    renderDotMeter(ratio);
  } else if (currentPage === 'text') {
    const chars = Array.from($('#prose')?.value || '').length;
    renderDotMatrix(`${chars} CH`);
    $('#dot-file').textContent = 'sample.txt';
    $('#dot-state').textContent = t('더미 문구 · 로컬', 'TEXT · LOCAL');
    $('#dot-bytes').textContent = $('#length')?.textContent || '';
    renderDotMeter(Math.min(1, chars / 600));
  } else if (currentPage === 'data') {
    const r = Math.max(0, Math.min(5000, Number($('#rows')?.value) || 0));
    const fmt = $('#type')?.value || 'CSV';
    const tbl = ($('#sql-table')?.value || $('#sql-table')?.placeholder || 'users').trim();
    renderDotMatrix(`${r} RW`);
    $('#dot-file').textContent = `${tbl}.${fmt.toLowerCase()}`;
    $('#dot-state').textContent = t('가상 데이터 · 안전', 'SYNTHETIC · SAFE');
    $('#dot-bytes').textContent = $('#stat')?.textContent || '';
    renderDotMeter(Math.min(1, r / 1000));
  } else {
    renderDotMatrix('576 FL');
    $('#dot-file').textContent = t('샘플 라이브러리 · 22개 형식', 'Sample Library · 22 formats');
    $('#dot-state').textContent = t('즉시 다운로드', 'READY · LOCAL');
    $('#dot-bytes').textContent = $('#count')?.textContent || '576';
    renderDotMeter(0.78);
  }
}

const getPageNames = () => ({
  file: t('더미 파일', 'Dummy Files'),
  text: t('더미 문구', 'Dummy Text'),
  data: t('테스트 데이터', 'Test Data'),
  list: t('샘플 목록', 'Sample Library'),
});
applyStaticLocale();
function theme(tMode) {
  root.dataset.tone = tMode;
  $('#tone').title = tMode === 'dark' ? t('라이트 모드', 'Light mode') : t('다크 모드', 'Dark mode');
  $('meta[name=theme-color]').content = tMode === 'dark' ? '#0c0e11' : '#ecebe4';
  $('#tone').innerHTML = icon(tMode === 'dark' ? 'sun' : 'moon');
  $('#tone').setAttribute('aria-label', tMode === 'dark' ? t('라이트 모드', 'Light mode') : t('다크 모드', 'Dark mode'));
  $('#tone').setAttribute('aria-pressed', String(tMode === 'dark'));
}
let tone = 'dark';
try {
  const saved = localStorage.getItem('sampledeck-theme');
  if (saved === 'dark' || saved === 'light') tone = saved;
} catch {}
theme(tone);
const display = $('.preferences details');
const scale = display.querySelector('select');
const [contrast, motion] = display.querySelectorAll('input');
function applyDisplay() {
  root.style.fontSize = scale.value + '%';
  root.dataset.contrast = String(contrast.checked);
  root.dataset.reduceMotion = String(motion.checked);
}
try {
  const settings = JSON.parse(localStorage.getItem('nuri-access') || '{}');
  if ([100, 115, 130].includes(settings.fontScale)) scale.value = String(settings.fontScale);
  contrast.checked = settings.highContrast === true;
  motion.checked = settings.reduceMotion === true;
} catch {}
applyDisplay();
display.addEventListener('change', () => {
  applyDisplay();
  try {
    const prev = JSON.parse(localStorage.getItem('nuri-access') || '{}');
    localStorage.setItem('nuri-access', JSON.stringify({ ...prev, fontScale: Number(scale.value),
      highContrast: contrast.checked, reduceMotion: motion.checked }));
  } catch {}
});
document.addEventListener('click', e => { if (!display.contains(e.target)) display.open = false; });
display.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    display.open = false;
    display.querySelector('summary').focus();
  }
});
$('#tone').onclick = () => {
  theme(root.dataset.tone === 'light' ? 'dark' : 'light');
  try {
    localStorage.setItem('sampledeck-theme', root.dataset.tone);
    const nuri = JSON.parse(localStorage.getItem('nuri-access') || '{}');
    localStorage.setItem('nuri-access', JSON.stringify({ ...nuri, theme: root.dataset.tone }));
  } catch {}
};
if ($('#lang')) {
  $('#lang').onclick = () => {
    const nextLocale = isEnglish() ? 'ko' : 'en';
    const altHref = root.dataset.altLangHref;
    if (altHref) {
      try {
        localStorage.setItem('sampledeck-lang', nextLocale);
      } catch {}
      const keepHash = currentPage === 'file' || (currentPage === 'list' && location.hash === '#csv');
      location.assign(altHref + (keepHash ? location.hash : ''));
      return;
    }
    setLocale(nextLocale);
  };
}
onLocaleChange(() => {
  theme(root.dataset.tone || 'light');
  reflect();
});
for (const btn of all('[data-mode]'))
  btn.onclick = () => {
    task.value = btn.dataset.mode;
    task.dispatchEvent(new Event('input', { bubbles: true }));
  };
$('#sample-gallery').addEventListener('click', (e) => {
  if (e.target.matches('input:checked') && e.detail > 0) $('#picker').close();
});
$('#sample-gallery').addEventListener('keydown', (e) => {
  if (!e.target.matches('input') || !['Enter', ' '].includes(e.key)) return;
  e.preventDefault();
  e.target.click();
  $('#picker').close();
});
function cycleSample(step) {
  const samples = all('#sample-gallery input[name="theme"]:enabled');
  if (!samples.length) return;
  const index = samples.findIndex((radio) => radio.checked);
  samples[(index + step + samples.length) % samples.length].click();
}
$('#sample-prev').onclick = () => cycleSample(-1);
$('#sample-next').onclick = () => cycleSample(1);
const manifest = $('#bundle-info');
const photo = $('#sample-image');
const enlarged = $('#enlarged');
$('#zoom').onclick = () => {
  const image = enlarged.querySelector('img');
  image.src = photo.src;
  image.alt = photo.alt;
  $('#photo-title').textContent = $('#selected-sample').textContent + ' · ' + $('#image-size').value;
  enlarged.showModal();
};
enlarged.onclose = () => enlarged.querySelector('img').removeAttribute('src');
function reflect() {
  $('#zoom').hidden = photo.hidden;
  for (const b of all('[data-mode]')) b.setAttribute('aria-pressed', b.dataset.mode === task.value);
  const useMatrix =
    task.value === 'boundary' &&
    !manifest.hidden &&
    !$('#download').disabled &&
    manifest.textContent.includes(' / ');
  $('#matrix').hidden = !useMatrix;
  if (useMatrix) {
    const labels = ['−1 B', t('기준', 'Exact'), '+1 B'];
    const nodes = manifest.textContent.split(' / ').slice(0, 3).map((v, i) => {
      const box = document.createElement('div');
      const label = document.createElement('span');
      const strong = document.createElement('strong');
      label.textContent = labels[i] ?? '';
      strong.textContent = v;
      box.append(label, strong);
      return box;
    });
    $('#matrix').replaceChildren(...nodes);
  }
  $('#image-size-help').hidden =
    $('#image-size').value === '640x400' && form.elements.theme.value !== 'basic';
  $('#support-note').hidden = $('#unit').value !== 'GB' && !/(?:대용량|large file|stream)/i.test($('#save-hint').textContent);
  refresh();
  syncDotBanner();
}
$('#json').open = innerWidth > 760;

let timer,
  raw = '';
function refresh() {
  const task = $('#task').value,
    fmt = form.elements.format.value;
  const invalid = $('#download').disabled;
  $('#copySpec').disabled = invalid;
  $('.mediaRow').hidden = $('#sample-fieldset').hidden;
  const code = $('#code');
  code.replaceChildren();
  raw = '';
  if (invalid) {
    code.textContent = $('#preview-heading').textContent;
    return;
  }
  const bytes = parseSize($('#size').value, $('#unit').value);
  const doc = { task, filename: $('#preview-name').textContent };
  const types = task === 'batch' ? formats.filter((f) => +$('#count-' + f).value) : [fmt];
  if (task === 'batch') {
    doc.counts = Object.fromEntries(types.map((f) => [f, Number($('#count-' + f).value)]));
    doc.bytesPerFile = bytes;
    doc.naming = $('#naming').value;
  } else {
    doc.format = fmt;
    if (task === 'boundary') doc.bytes = [bytes - 1, bytes, bytes + 1];
    else doc.bytes = bytes;
  }
  if (types.some((f) => ['jpg', 'png', 'mp4'].includes(f))) {
    doc.sample = form.elements.theme.value;
    if (types.some((f) => ['jpg', 'png'].includes(f)))
      doc.resolution = doc.sample === 'basic' ? '640x400' : $('#image-size').value;
  }
  doc.fill = form.elements.mode.value;
  raw = JSON.stringify(doc, null, 2);
  const re = /"(?:[^"\\]|\\.)*"(?=\s*:)|"(?:[^"\\]|\\.)*"|\d+/g;
  for (const line of raw.split('\n')) {
    const row = document.createElement('span');
    row.className = 'code-line';
    let i = 0;
    for (const token of line.matchAll(re)) {
      row.append(line.slice(i, token.index));
      const span = document.createElement('span');
      i = token.index + token[0].length;
      span.className = line[i] === ':' ? 'key' : token[0][0] === '"' ? 'string' : 'number';
      span.textContent = token[0];
      row.append(span);
    }
    row.append(line.slice(i));
    if (code.childNodes.length) code.append('\n');
    code.append(row);
  }
}

const observer = new MutationObserver(reflect);
observer.observe($('#preview-name'), { childList: true });
observer.observe($('#preview-bytes'), { childList: true });
observer.observe($('#download'), { attributes: true, attributeFilter: ['disabled'] });
const auxObserver = new MutationObserver(syncDotBanner);
for (const el of [$('#length'), $('#stat'), $('#count')]) {
  if (el) auxObserver.observe(el, { childList: true, characterData: true, subtree: true });
}
reflect();
$('#copySpec').onclick = async () => {
  try {
    await navigator.clipboard.writeText(raw);
    $('#copySpec').textContent = t('복사했어요', 'Copied');
  } catch {
    getSelection().selectAllChildren($('#code'));
    $('#copySpec').textContent = t('선택 내용 복사', 'Copy selection');
  }
  clearTimeout(timer);
  timer = setTimeout(() => ($('#copySpec').textContent = t('JSON 복사', 'Copy JSON')), 1500);
};
document.addEventListener('keydown', (event) => {
  if (
    event.isComposing ||
    event.repeat ||
    $('dialog[open]') ||
    event.key !== 'Enter' ||
    !(event.metaKey || event.ctrlKey)
  )
    return;
  if (!form.hidden) {
    event.preventDefault();
    $('#download').click();
  } else if (!$('#text').hidden) {
    event.preventDefault();
    $('#copy').click();
  } else if (!$('#data').hidden) {
    event.preventDefault();
    $('#export').click();
  }
});

const TAB_ROUTES = {
  file: '/tools/dummy-file/',
  text: '/tools/dummy-text/',
  data: '/tools/test-data/',
  list: '/tools/sample-files/',
};
const ROUTE_TO_TAB = {
  '/tools/dummy-file/': 'file',
  '/tools/dummy-text/': 'text',
  '/tools/test-data/': 'data',
  '/tools/sample-files/': 'list',
};
function tabFromLocation() {
  const fromQuery = new URLSearchParams(location.search).get('tab');
  if (fromQuery && Object.hasOwn(getPageNames(), fromQuery)) return fromQuery;
  const cleanPath = location.pathname.replace(/^\/en(?=\/)/, '').replace(/\/?index\.html$/, '/').replace(/\/?$/, '/');
  if (ROUTE_TO_TAB[cleanPath]) return ROUTE_TO_TAB[cleanPath];
  const fromAttr = root.dataset.defaultTab;
  if (fromAttr && Object.hasOwn(getPageNames(), fromAttr)) return fromAttr;
  return 'file';
}
const guides = new Map([[root.dataset.defaultTab, $('#tool-guide')]]);
function syncToolMetadata(guide, canonical) {
  const description = guide.dataset.description;
  for (const el of all('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]'))
    el.content = description;
  for (const el of all('meta[property="og:title"],meta[name="twitter:title"]')) el.content = document.title;
  $('meta[property="og:url"]').content = canonical;
  const [app, faq] = all('script[type="application/ld+json"]');
  const schema = JSON.parse(app.textContent);
  schema.url = canonical;
  schema.name = document.title.replace(/\s*\|\s*SampleDeck$/, '');
  schema.description = description;
  app.textContent = JSON.stringify(schema);
  const questions = JSON.parse(faq.textContent);
  questions.mainEntity = [...guide.querySelectorAll('dt')].map(dt => ({
    '@type': 'Question', name: dt.textContent,
    acceptedAnswer: { '@type': 'Answer', text: dt.nextElementSibling.textContent },
  }));
  faq.textContent = JSON.stringify(questions);
}
for (const template of all('template[data-guide]')) {
  guides.set(template.dataset.guide, template.content.firstElementChild);
}
function page(key, write = true) {
  currentPage = key;
  for (const el of all('[data-page]'))
    el.setAttribute('aria-current', el.dataset.page === key ? 'page' : 'false');
  form.hidden = key !== 'file';
  $('#featured').hidden = form.hidden;
  for (const id of ['text', 'data', 'list']) $('#' + id).hidden = key !== id;
  if (form.hidden) $('#sample-video').pause();
  syncDotBanner();
  const url = new URL(location.href);
  const route = TAB_ROUTES[key];
  if (root.dataset.defaultTab && route) {
    const prefix = isEnglish() ? '/en' : '';
    url.pathname = prefix + route;
    url.searchParams.delete('tab');
    root.dataset.altLangHref = (prefix ? '' : '/en') + route;
    const active = $('.tool-menu-13 [aria-current="page"]');
    document.title = active.dataset.title;
    $('.work-heading h1').textContent = active.dataset.heading;
    $('.work-heading p').textContent = active.dataset.summary;
    const guide = guides.get(key);
    if (guide && guide !== $('#tool-guide')) $('#tool-guide').replaceWith(guide);
    $('link[rel="canonical"]').href = 'https://sampledeck.me' + url.pathname;
    if (guide) syncToolMetadata(guide, $('link[rel="canonical"]').href);
    for (const link of all('link[hreflang]')) {
      link.href = 'https://sampledeck.me' + (link.hreflang === 'ko' ? '' : '/en') + route;
    }
    const menu = active.parentElement;
    if (menu.scrollWidth > menu.clientWidth) {
      menu.scrollLeft += active.getBoundingClientRect().left - menu.getBoundingClientRect().left - (menu.clientWidth - active.clientWidth) / 2;
    }
  } else if (key === 'file') {
    url.searchParams.delete('tab');
  } else {
    url.searchParams.set('tab', key);
  }
  if (key !== 'file' && url.hash.startsWith('#v=1&')) url.hash = '';
  if (key !== 'list' && url.hash === '#csv') url.hash = '';
  if (url.href !== location.href) {
    if (write) history.pushState({ tab: key }, '', url);
    else history.replaceState(history.state, '', url);
  }
  if (url.hash === '#tool-guide') $('#tool-guide').scrollIntoView();
  else scrollTo(0, 0);
}
window.addEventListener('popstate', () => {
  page(tabFromLocation(), false);
});
for (const btn of all('[data-page]')) btn.onclick = () => page(btn.dataset.page);
$('#browse').onclick = () => page('list');
page(tabFromLocation(), false);
new MutationObserver(() => {
  for (const el of all('[data-page],#find,#browse')) el.disabled = form.getAttribute('aria-busy') === 'true';
}).observe(form, { attributes: true, attributeFilter: ['aria-busy'] });
if (navigator.platform.includes('Mac')) {
  $('#find kbd').textContent = '⌘ K';
  $('#download kbd').textContent = '⌘ ↵';
}
const getCommands = () => [
  ...Object.entries(getPageNames()).map(([key, v]) => [v + (key === 'data' ? ' · CSV, JSON' : ''), () => page(key)]),
  ...all('[data-mode]').map((b) => [
    b.textContent,
    () => {
      page('file');
      b.click();
    },
  ]),
  ...all('.option input').map((r) => [
    isEnglish()
      ? ({ xlsx: 'Excel · ', docx: 'Word · ', pptx: 'PowerPoint · ' }[r.value] ?? '') + 'Create ' + r.value.toUpperCase()
      : ({ xlsx: '엑셀 Excel · ', docx: '워드 Word · ', pptx: '파워포인트 PowerPoint · ' }[r.value] ?? '') +
          r.value.toUpperCase() + ' 만들기',
    () => {
      page('file');
      $('[data-mode=single]').click();
      r.click();
    },
  ]),
  ...(!$('#support').hidden ? [[t('개발자 후원하기', 'Support Developer'), () => $('#support').click()]] : []),
  [t('화면 모드 전환', 'Toggle dark/light mode'), () => $('#tone').click()],
  [t('English로 전환', 'Switch to Korean (한국어)'), () => $('#lang')?.click()],
];
const dlg = $('#palette'),
  query = $('#query');

function quickCommand(input) {
  const text = input.trim().toLowerCase();
  const rows = text.match(/(\d+)\s*(?:행|rows?\b)/);
  if (rows || text.includes('데이터') || /\bdata\b/.test(text)) {
    const rest = text.replace(rows?.[0] ?? '', '').replace(/데이터|\bdata\b/g, '').trim();
    const format = rest.toUpperCase() || $('#type').value;
    if ((!rows && !rest) || !Array.from($('#type').options).some((o) => o.value === format)) return;
    const count = rows ? Number(rows[1]) : $('#rows').valueAsNumber;
    if (!Number.isInteger(count) || count < 1 || count > 5000) return;
    return [
      isEnglish() ? `Quick apply: ${count} rows · ${format}` : `즉시 적용: ${count}행 · ${format}`,
      () => {
        page('data');
        $('#rows').value = count;
        $('#type').value = format;
        $('#rows').dispatchEvent(new Event('input', { bubbles: true }));
      },
    ];
  }

  const size = text.match(/(\d+(?:\.\d+)?)\s*(mib|[kmg]?b)\b/);
  const dimensions = text.match(/(\d+)\s*[x×]\s*(\d+)/);
  const boundary = /경계값|용량 제한|boundary/;
  const isBoundary = boundary.test(text);
  if (!size && !dimensions && !isBoundary) return;
  const rest = text.replace(size?.[0] ?? '', '').replace(dimensions?.[0] ?? '', '')
    .replace(boundary, '').trim();
  const format = (rest === 'jpeg' ? 'jpg' : rest) || form.elements.format.value;
  if (!formats.includes(format)) return;
  const resolution = dimensions && dimensions[1] + 'x' + dimensions[2];
  if (resolution && (!['jpg', 'png'].includes(format) ||
    !Array.from($('#image-size').options).some((o) => o.value === resolution))) return;
  const unit = size && (size[2] === 'mib' ? 'MiB' : size[2].toUpperCase());
  if (size) {
    try {
      const bytes = parseSize(size[1], unit);
      if (isBoundary && (bytes < 2 || bytes * 3 > 2e9)) return;
    } catch {
      return;
    }
  }
  const label = [isBoundary && t('경계값', 'Boundary'), size && size[1] + ' ' + unit, format.toUpperCase(), resolution];
  return [t('즉시 적용: ', 'Quick apply: ') + label.filter(Boolean).join(' · '), () => {
    page('file');
    form.elements.format.value = format;
    if (size) {
      $('#size').value = size[1];
      $('#unit').value = unit;
    }
    if (resolution) {
      if (resolution !== '640x400' && form.elements.theme.value === 'basic')
        form.elements.theme.value = $('#sample-gallery input[name="theme"]').value;
      $('#image-size').value = resolution;
    }
    $(isBoundary ? '[data-mode=boundary]' : '[data-mode=single]').click();
  }];
}

function hits() {
  $('#hits').replaceChildren();
  const matches = getCommands().filter(([s]) =>
    s.toLowerCase().includes(query.value.trim().toLowerCase()),
  );
  const quick = quickCommand(query.value);
  if (quick) matches.unshift(quick);
  for (const [name, act] of matches) {
    const b = document.createElement('button');
    b.setAttribute('role', 'option');
    if (act === quick?.[1]) b.className = 'cmd-quick';
    b.textContent = name;
    b.onclick = () => {
      dlg.close();
      act();
      if (document.activeElement.closest('[hidden]') || document.activeElement === document.body) {
        const panel = currentPage === 'file' ? form : $('#' + currentPage);
        panel.querySelector('input:not([type="hidden"], :disabled), select, button')?.focus();
      }
    };
    $('#hits').append(b);
  }
  const count = $('#hits').children.length;
  const hitStatus = $('#hits-status');
  if (hitStatus) {
    hitStatus.textContent = count
      ? (isEnglish() ? `${count} results` : `결과 ${count}개`)
      : t('검색 결과가 없어요.', 'No results found.');
  }
  if (!count)
    $('#hits').textContent = t(
      '검색 결과가 없어요. 형식이나 도구 이름으로 찾아보세요.',
      'No results found. Try a file format or tool name.',
    );
}
$('#find').onclick = () => {
  if ($('dialog[open]') || form.getAttribute('aria-busy') === 'true') return;
  query.value = '';
  hits();
  dlg.showModal();
  query.focus();
};
$('#close').onclick = () => dlg.close();
query.oninput = hits;
document.addEventListener('keydown', (e) => {
  if (e.isComposing) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault();
    $('#find').click();
  }
  if (!dlg.open) return;
  const items = all('#hits button');
  if (!items.length) return;
  if (e.key === 'Enter' && document.activeElement === query) {
    e.preventDefault();
    items[0].click();
  }
  if (['ArrowDown', 'ArrowUp'].includes(e.key)) {
    e.preventDefault();
    let i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') items[(i + 1) % items.length].focus();
    else if (i === 0) query.focus();
    else items[i < 0 ? items.length - 1 : i - 1].focus();
  }
});
