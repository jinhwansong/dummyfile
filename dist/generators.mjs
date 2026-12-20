import { save } from './save.mjs?v=sampledeck-13';
import * as engine from './data-engine.mjs?v=sampledeck-13';
import { dataTypeLabel, formatNumber, isEnglish, onLocaleChange, t, translateError } from './i18n.mjs?v=sampledeck-13';
const { DATA_TYPES, DATA_PRESETS, generateDataset, serializeDataset, formatDownloadPayload, validateColumnOption } = engine;
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const copyIcon = $('#copy svg')?.outerHTML || '';
const copyDefaultHtml = () => copyIcon + t('문구 복사', 'Copy text');
const sentences = [
  [
    '아침 햇살이 창가에 길게 드리웠습니다.',
    '낮은 언덕을 지나면 작은 항구가 나옵니다.',
    '바다 건너에서 배 한 척이 들어오고 있습니다.',
    '갈매기가 방파제에 내려앉았습니다.',
    '오늘은 바람이 잔잔해서 멀리 있는 등대까지 보입니다.',
    '노을이 지기 전에 집으로 돌아갈 생각입니다.',
  ],
  [
    'Morning light fills the room.',
    'A small harbor lies beyond the hill.',
    'A boat is coming in from the open sea.',
    'A gull lands on the breakwater.',
    'The air is clear enough to see the lighthouse.',
    'We plan to return before sunset.',
  ],
];
let offset = 0;
function prose() {
  const input = $('#amount'),
    n = input.valueAsNumber,
    unit = $('#measure').selectedIndex;
  if (!input.value || !input.checkValidity()) {
    $('#prose').value = '';
    measure();
    $('#length').textContent = t('1~500 사이의 정수를 입력하세요.', 'Enter an integer between 1 and 500.');
    return;
  }
  const pool = sentences[$('#language').selectedIndex];
  const line = (i) => pool[(offset + i) % pool.length];
  const make = (n, start = 0) => Array.from({ length: n }, (_, i) => line(start + i)).join(' ');
  $('#prose').value =
    unit === 2
      ? make(Math.ceil(n / 10)).slice(0, n)
      : unit === 1
        ? Array.from({ length: n }, (_, i) => make(3, i * 3)).join('\n\n')
        : make(n);
  measure();
}
function measure() {
  const value = $('#prose').value;
  const chars = Array.from(value).length;
  const bytes = formatNumber(new Blob([value]).size);
  $('#length').textContent = isEnglish()
    ? `${formatNumber(chars)} chars (incl. spaces) · ${bytes} B`
    : `${chars}자 (공백 포함) · ${bytes} B`;
  $('#copy').disabled = $('#txtSave').disabled = !value;
}
$('#text').oninput = (e) => (e.target.id === 'prose' ? measure() : prose());
$('#shuffle').onclick = () => {
  offset++;
  prose();
};
$('#txtSave').onclick = () => save($('#prose').value, 'sample.txt');
$('#copy').onclick = async () => {
  try {
    await navigator.clipboard.writeText($('#prose').value);
    $('#copy').textContent = t('복사했어요', 'Copied');
    setTimeout(() => ($('#copy').innerHTML = copyDefaultHtml()), 1500);
  } catch {
    $('#prose').select();
    $('#length').textContent = t('선택한 문구를 복사해 주세요.', 'Please copy the selected text.');
  }
};
if (isEnglish()) $('#language').selectedIndex = 1;
prose();

const rows = $('#rows');
const format = $('#type');
const seed = $('#seed');
const table = $('#sql-table');
const bomInput = $('#csv-bom');
const schemaKey = 'sampledeck-data-schema-v1';
const status = $('#data-status');
const nameInput = $('#column-name');
const typeInput = $('#column-type');
const optionInput = $('#column-option');
const optionHelp = $('#column-option-help');
const nullInput = $('#column-null');
const types = new Map(DATA_TYPES.map((type) => [type.id, type]));
const optionLabels = () => ({
  seq: t('시작 번호 또는 접두사와 번호', 'Start number or prefix + number'),
  email: t('이메일 도메인', 'Email domain'),
  phone: t('전화번호 앞자리', 'Phone prefix'),
  int: t('정수 범위 (최솟값..최댓값)', 'Integer range (min..max)'),
  float: t('소수 범위 (최솟값..최댓값, 자릿수)', 'Decimal range (min..max, decimals)'),
  enum: t('선택지 (쉼표로 구분)', 'Choices (comma-separated)'),
  date: t('날짜 범위 (시작일..종료일)', 'Date range (start..end)'),
  datetime: t('날짜+시간 범위 (시작일..종료일)', 'Date + time range (start..end)'),
  bool: t('true 비율 %', 'True percentage (%)'),
  pattern: t('패턴 (# 숫자, A 대문자, a 소문자)', 'Pattern (# digit, A upper, a lower)'),
});
function syncTypeOptions() {
  const prev = typeInput.value;
  typeInput.replaceChildren();
  for (const type of DATA_TYPES) typeInput.add(new Option(dataTypeLabel(type), type.id));
  if (prev) typeInput.value = prev;
}
syncTypeOptions();

let cols, presetKey, selected, lastSchema;
function readSchema() {
  try {
    const saved = JSON.parse(localStorage.getItem(schemaKey));
    if (!saved || !Object.hasOwn(DATA_PRESETS, saved.preset) ||
        !Number.isInteger(saved.rows) || saved.rows < 1 || saved.rows > 5000 ||
        ![...format.options].some((item) => item.value === saved.format) ||
        typeof saved.seed !== 'string' || typeof saved.table !== 'string' ||
        !Array.isArray(saved.cols) || !saved.cols.length) return;
    if (saved.cols.every((col) => col && types.has(col.type) &&
        typeof col.name === 'string' && typeof col.opt === 'string' &&
        Number.isFinite(col.nullRate) && col.nullRate >= 0 && col.nullRate <= 100)) return saved;
  } catch {}
}

function saveSchema() {
  const schema = JSON.stringify({
    cols, rows: rows.valueAsNumber, format: format.value, seed: seed.value, table: table.value,
    bom: bomInput.checked, preset: presetKey,
  });
  if (lastSchema !== undefined && schema !== lastSchema) {
    try {
      localStorage.setItem(schemaKey, schema);
    } catch {}
  }
  lastSchema = schema;
}

function dataset(limit) {
  return generateDataset({ cols, rows: rows.valueAsNumber, seed: seed.value, limit });
}
function serialize({ records, names }) {
  return serializeDataset(records, names, format.value, table.value.trim() || table.placeholder);
}

function renderSheet({ records, names }) {
  const header = $('.live-sheet thead tr');
  const body = $('.live-sheet tbody');
  const number = document.createElement('th');
  number.className = 'rownum';
  number.scope = 'col';
  number.textContent = '#';
  header.replaceChildren(number);
  names.forEach((name, i) => {
    const th = document.createElement('th');
    th.scope = 'col';
    th.classList.toggle('is-selected', i === selected);
    th.classList.toggle('has-error', Boolean(validateColumnOption?.(cols[i].type, cols[i].opt)));
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'sheet-col-btn';
    button.setAttribute('aria-pressed', i === selected);
    const badge = document.createElement('span');
    badge.className = 'sheet-type-tag';
    badge.textContent = types.get(cols[i].type).tag;
    button.append(name, badge);
    button.onclick = () => {
      selectColumn(i);
      if ($('.sheet-inspector').getBoundingClientRect().top >= innerHeight) nameInput.focus();
      else $('.live-sheet th.is-selected button').focus({ preventScroll: true });
    };
    th.append(button);
    header.append(th);
  });
  body.replaceChildren();
  records.forEach((record, i) => {
    const row = body.insertRow();
    const index = row.insertCell();
    index.className = 'rownum';
    index.textContent = i + 1;
    for (const name of names) {
      const cell = row.insertCell();
      if (record[name] === null) {
        const badge = document.createElement('span');
        badge.className = 'null-badge';
        badge.textContent = 'null';
        cell.append(badge);
      } else cell.textContent = record[name];
    }
  });
}

function preview() {
  $('#sql-table-field').hidden = format.value !== 'SQL';
  $('#csv-bom-field').hidden = format.value !== 'CSV' && format.value !== 'TSV';
  const rawWarning = validateColumnOption?.(typeInput.value, optionInput.value);
  const warning = translateError(rawWarning);
  const hint = optionInput.placeholder ? t('예시 ', 'e.g. ') + optionInput.placeholder : '';
  const help = warning || hint;
  if (optionHelp.textContent !== help) optionHelp.textContent = help;
  optionHelp.classList.toggle('is-warning', Boolean(warning));
  optionInput.setAttribute('aria-invalid', String(Boolean(warning)));
  const invalidCol = cols.find((col) => validateColumnOption?.(col.type, col.opt));
  const invalidMsg = invalidCol
    ? isEnglish()
      ? `${invalidCol.name || 'Column'} option error: ${translateError(validateColumnOption(invalidCol.type, invalidCol.opt))}`
      : `${invalidCol.name || '열'} 옵션 오류: ${validateColumnOption(invalidCol.type, invalidCol.opt)}`
    : '';
  const error = !rows.validity.valid
    ? t('행 수는 1~5,000 사이의 정수로 입력하세요.', 'Enter row count between 1 and 5,000.')
    : !nullInput.validity.valid
      ? t('빈값 비율은 0~100 사이로 입력하세요.', 'Enter null rate between 0 and 100.')
      : '';
  status.textContent = error || invalidMsg;
  $('#export span').textContent = isEnglish() ? 'Export ' + format.value : format.value + ' 저장';
  $('#export').disabled = $('#data-copy').disabled = Boolean(error || invalidMsg);
  $('#raw').hidden = Boolean(error || invalidMsg);
  if (error) {
    $('#stat').textContent = t('입력값을 확인하세요', 'Check your inputs');
    $('.live-sheet thead tr').replaceChildren();
    $('.live-sheet tbody').replaceChildren();
    $('#raw pre').textContent = '';
    return;
  }
  saveSchema();
  if (invalidMsg) {
    const { names } = dataset(0);
    renderSheet({ records: [], names });
    nameInput.placeholder = names[selected];
    $('#stat').textContent = t('옵션 오류를 수정하면 미리보기가 갱신됩니다', 'Fix the option error to update preview');
    $('#raw pre').textContent = '';
    return;
  }
  const result = dataset(12);
  renderSheet(result);
  const { total, records, names } = result;
  nameInput.placeholder = names[selected];
  $('#stat').textContent = isEnglish()
    ? `${formatNumber(total)} rows × ${names.length} cols · first ${records.length} rows`
    : `${formatNumber(total)}행 × ${names.length}열 · 첫 ${records.length}행`;
  $('#raw summary').textContent = isEnglish()
    ? `${format.value} raw preview · first ${Math.min(6, total)} rows`
    : `${format.value} 원본 미리보기 · 첫 ${Math.min(6, total)}행`;
  $('#raw pre').textContent = serialize({ records: records.slice(0, 6), names });
}

function selectColumn(index) {
  selected = index;
  const col = cols[index];
  const type = types.get(col.type);
  $('#column-position').textContent = (index + 1) + ' / ' + cols.length;
  nameInput.value = col.name;
  typeInput.value = col.type;
  $('#column-options').hidden = !type.hasOpt;
  $('#column-options label').textContent = optionLabels()[col.type] ?? t('옵션', 'Options');
  optionInput.placeholder = type.id === 'seq' ? t('1 또는 USR-1001', '1 or USR-1001') : type.placeholder;
  optionInput.value = col.opt;
  nullInput.value = col.nullRate;
  $('#column-up').disabled = index === 0;
  $('#column-down').disabled = index === cols.length - 1;
  $('#column-delete').disabled = cols.length === 1;
  preview();
  $('.live-sheet th.is-selected')?.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
}

function addColumn() {
  let n = cols.length + 1;
  while (cols.some((col) => col.name === 'col_' + n)) n++;
  cols.push({ name: 'col_' + n, type: 'seq', opt: types.get('seq').def, nullRate: 0 });
  selectColumn(cols.length - 1);
  nameInput.select();
}
function applyPreset(key, saved) {
  presetKey = key;
  const preset = DATA_PRESETS[key];
  table.placeholder = preset.table;
  table.value = saved?.table ?? preset.table;
  cols = saved?.cols ?? preset.cols.map((col) => (
    isEnglish() && key === 'users' && col.type === 'kr_name' ? { ...col, type: 'en_name' } : { ...col }
  ));
  if (saved) {
    rows.value = saved.rows;
    format.value = saved.format;
    seed.value = saved.seed;
    if (typeof saved.bom === 'boolean') bomInput.checked = saved.bom;
  }
  for (const button of all('[data-preset]'))
    button.setAttribute('aria-pressed', button.dataset.preset === key);
  if (cols.length) selectColumn(0);
  else addColumn();
}
for (const button of all('[data-preset]'))
  button.onclick = () => applyPreset(button.dataset.preset);
$('#add-column').onclick = addColumn;
$('#new-seed').onclick = () => {
  seed.value = crypto.getRandomValues(new Uint32Array(1))[0];
  preview();
};
function moveColumn(delta) {
  const next = selected + delta;
  [cols[selected], cols[next]] = [cols[next], cols[selected]];
  selectColumn(next);
}
$('#column-up').onclick = () => moveColumn(-1);
$('#column-down').onclick = () => moveColumn(1);
$('#column-delete').onclick = () => {
  cols.splice(selected, 1);
  selectColumn(Math.min(selected, cols.length - 1));
};
$('#data').oninput = ({ target }) => {
  const col = cols[selected];
  if (target === typeInput) {
    col.type = typeInput.value;
    col.opt = types.get(col.type).def;
    selectColumn(selected);
    return;
  }
  if (target === nameInput) col.name = nameInput.value;
  if (target === optionInput) col.opt = optionInput.value;
  if (target === nullInput && nullInput.validity.valid) col.nullRate = nullInput.valueAsNumber;
  preview();
};

$('#export').onclick = () => {
  const { content, ext } = formatDownloadPayload(serialize(dataset()), format.value, { bom: bomInput.checked });
  const base = (table.value.trim() || table.placeholder || 'sample').replace(/[^a-zA-Z0-9_-]/g, '_') || 'sample';
  save(content, base + '.' + ext);
};
$('#data-copy').onclick = async () => {
  const text = serialize(dataset());
  try {
    await navigator.clipboard.writeText(text);
    status.textContent = t('전체 데이터를 복사했어요.', 'Copied full dataset to clipboard.');
  } catch {
    const fallback = document.createElement('textarea');
    fallback.readOnly = true;
    fallback.value = text;
    fallback.setAttribute('aria-label', t('전체 데이터', 'Full dataset'));
    status.textContent = t('선택한 데이터를 직접 복사해 주세요.', 'Please copy the selected dataset.');
    status.append(fallback);
    fallback.select();
  }
};
const saved = readSchema();
applyPreset(saved?.preset ?? 'users', saved);
onLocaleChange(() => {
  syncTypeOptions();
  measure();
  selectColumn(selected);
});
