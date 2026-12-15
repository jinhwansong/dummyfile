import { applyStaticLocale, isEnglish, onLocaleChange, setLocale, t } from './i18n.mjs?v=sampledeck-5';
import './app.mjs?v=sampledeck-5';
import './generators.mjs?v=sampledeck-5';
import './library.mjs?v=sampledeck-5';
import './support.mjs?v=sampledeck-5';
import { parseSize, FORMATS as formats } from './core.mjs?v=sampledeck-5';
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const root = document.documentElement,
  form = $('#settings'),
  task = $('#task');
const paths = {
  moon: 'M20.5 14A9 9 0 0 1 10 3a9 9 0 1 0 10.5 11Z',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
};
const icon = (name) =>
  `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]}"/></svg>`;

const getPageNames = () => ({
  file: t('더미 파일', 'Dummy Files'),
  text: t('더미 문구', 'Dummy Text'),
  data: t('테스트 데이터', 'Test Data'),
  list: t('샘플 목록', 'Sample Library'),
});
applyStaticLocale();
function theme(tMode) {
  root.dataset.tone = tMode;
  $('meta[name=theme-color]').content = tMode === 'dark' ? '#09090b' : '#fafafa';
  $('#tone').innerHTML = icon(tMode === 'dark' ? 'sun' : 'moon');
  $('#tone').setAttribute('aria-label', tMode === 'dark' ? t('라이트 모드', 'Light mode') : t('다크 모드', 'Dark mode'));
  $('#tone').setAttribute('aria-pressed', String(tMode === 'dark'));
}
let tone = 'light';
try {
  const saved = localStorage.getItem('sampledeck-theme');
  if (saved === 'dark' || saved === 'light') tone = saved;
} catch {}
theme(tone);
$('#tone').onclick = () => {
  theme(root.dataset.tone === 'light' ? 'dark' : 'light');
  try {
    localStorage.setItem('sampledeck-theme', root.dataset.tone);
  } catch {}
};
if ($('#lang')) {
  $('#lang').onclick = () => {
    setLocale(isEnglish() ? 'ko' : 'en');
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
observer.observe($('#download'), { attributes: true, attributeFilter: ['disabled'] });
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

function page(key, write = true) {
  for (const el of all('[data-page]'))
    el.setAttribute('aria-current', el.dataset.page === key ? 'page' : 'false');
  form.hidden = key !== 'file';
  $('#featured').hidden = form.hidden;
  for (const id of ['text', 'data', 'list']) $('#' + id).hidden = key !== id;
  if (form.hidden) $('#sample-video').pause();
  if (write) {
    const url = new URL(location.href);
    if (key === 'file') url.searchParams.delete('tab');
    else url.searchParams.set('tab', key);
    if (url.href !== location.href) history.pushState({ tab: key }, '', url);
  }
  scrollTo(0, 0);
}
window.addEventListener('popstate', () => {
  const tab = new URLSearchParams(location.search).get('tab');
  page(Object.hasOwn(getPageNames(), tab) ? tab : 'file', false);
});
for (const btn of all('[data-page]')) btn.onclick = () => page(btn.dataset.page);
$('#browse').onclick = () => page('list');
const firstTab = new URLSearchParams(location.search).get('tab');
page(Object.hasOwn(getPageNames(), firstTab) ? firstTab : 'file', false);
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
