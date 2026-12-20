import { catalog, createSample } from './catalog.mjs?v=sampledeck-14';
import { save } from './save.mjs?v=sampledeck-14';
import {
  catalogLabel, catalogSize, categoryLabel, formatNumber, isEnglish, onLocaleChange, t, translateError,
} from './i18n.mjs?v=sampledeck-14';

const $ = (selector) => document.querySelector(selector);
const categories = ['전체', '이미지', '실사 사진', '동영상', '문서', '데이터', '오디오'];
const perPage = 12;
const featured = [
  'dummy-1mb.xlsx',
  'dummy-real-sea-turtle-5mb.jpg',
  'dummy-1mb.docx',
  'dummy-real-arches-rainbow-5mb.png',
  'dummy-1mb.pptx',
  'dummy-real-elk-at-sunset-5mb.jpg',
  'dummy-coast-10mb.jpg',
  'dummy-1mb.pdf',
  'dummy-forest-5mb.png',
  'users.json',
  'dummy-mountains-10mb.mp4',
  'users.csv',
  'dummy-desk-5mb.jpg',
  'dummy-1mb.txt',
  'alpha-512x512.png',
  '440hz.wav',
];
const byName = new Map(catalog.map((row) => [row.filename, row]));
const picks = featured.map((name) => byName.get(name));
const ordered = [...picks, ...catalog.filter((row) => !featured.includes(row.filename))];
let category = '전체',
  page = 0;
const search = $('#library-search'),
  type = $('#file-type');
function fileRow(row, status) {
  const el = document.createElement('div');
  el.className = 'item';
  const thumb = row.thumbnail ? new Image() : $('#format-field svg').cloneNode(true);
  if (row.thumbnail) {
    thumb.alt = '';
    thumb.loading = 'lazy';
    thumb.src = row.thumbnail;
  }
  const label = document.createElement('strong');
  label.textContent = row.format === 'csv' ? row.filename : catalogLabel(row);
  const name = document.createElement('span');
  name.textContent = row.filename;
  const ext = document.createElement('b');
  ext.textContent = row.format.toUpperCase();
  const size = document.createElement('span');
  size.textContent = catalogSize(row.size);
  const btn = document.createElement('button');
  const dlLabel = isEnglish() ? `Download ${row.filename}` : `${row.filename} 다운로드`;
  btn.setAttribute('aria-label', dlLabel);
  btn.title = dlLabel;
  btn.append($('#download svg').cloneNode(true));
  btn.onclick = async () => {
    btn.disabled = true;
    status.textContent = isEnglish() ? `Generating ${row.filename}…` : `${row.filename} 생성 중`;
    try {
      const blob = await createSample(row);
      save(blob, row.filename);
      status.textContent = isEnglish()
        ? `Download started for ${row.filename}.`
        : `${row.filename} 다운로드를 시작했어요.`;
    } catch (error) {
      status.textContent = translateError(error.message);
    } finally {
      btn.disabled = false;
    }
  };
  el.append(thumb, label, name, ext, size, btn);
  return el;
}
function byCategory(row) {
  if (category === '실사 사진') return row.category === '이미지' && row.tag === category;
  return category === '전체' || row.category === category;
}
function resetType() {
  const prev = type.value;
  type.replaceChildren(new Option(t('모든 형식', 'All formats'), ''));
  for (const format of [...new Set(catalog.filter(byCategory).map((row) => row.format))].sort()) {
    type.add(new Option(format.toUpperCase(), format));
  }
  if ([...type.options].some((o) => o.value === prev)) type.value = prev;
}
function render() {
  const words = search.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const items = ordered.filter((row) => {
    const text = [
      row.label,
      catalogLabel(row),
      row.category,
      categoryLabel(row.category),
      row.tag,
      row.filename,
      row.size,
      catalogSize(row.size),
    ].join(' ').toLowerCase();
    return (
      byCategory(row) &&
      (!type.value || type.value === row.format) &&
      words.every((word) => text.includes(word))
    );
  });
  const start = page * perPage,
    total = items.length;
  $('#files').replaceChildren(
    ...items.slice(start, start + perPage).map((row) => fileRow(row, $('#dlstate'))),
  );
  $('#count').textContent = total
    ? isEnglish()
      ? `Showing ${start + 1}–${Math.min(total, start + perPage)} of ${formatNumber(total)}`
      : `${formatNumber(total)}개 중 ${start + 1}–${Math.min(total, start + perPage)}개`
    : t(
        '조건에 맞는 샘플이 없습니다. 검색어나 필터를 바꿔 보세요.',
        'No samples match your filters. Try another search or category.',
      );
  $('#position').textContent = page + 1 + ' / ' + Math.ceil(total / perPage);
  $('.pages').hidden = total <= perPage;
  $('#prev').disabled = page === 0;
  $('#next').disabled = start + perPage >= total;
}
function reset() {
  page = 0;
  $('#dlstate').textContent = '';
  render();
}
function renderCategories() {
  $('#categories').replaceChildren();
  for (const name of categories) {
    const btn = document.createElement('button');
    btn.textContent = categoryLabel(name);
    btn.setAttribute('aria-pressed', name === category);
    btn.onclick = () => {
      category = name;
      for (const item of $('#categories').children) item.setAttribute('aria-pressed', item === btn);
      resetType();
      reset();
    };
    $('#categories').append(btn);
  }
}
function renderFeatured() {
  $('#browse').textContent = isEnglish()
    ? `Browse all ${catalog.length} ›`
    : `전체 ${catalog.length}개 보기 ›`;
  $('#featured-files').replaceChildren(...picks.map((row) => fileRow(row, $('#quick-status'))));
}
for (const [id, step] of [
  ['prev', -1],
  ['next', 1],
])
  $('#' + id).onclick = () => {
    page += step;
    render();
    $('#list').scrollIntoView();
  };
type.onchange = reset;
search.oninput = reset;
renderCategories();
renderFeatured();
resetType();
if (location.pathname.endsWith('/tools/sample-files/') && location.hash === '#csv') type.value = 'csv';
render();
onLocaleChange(() => {
  renderCategories();
  renderFeatured();
  resetType();
  render();
});
