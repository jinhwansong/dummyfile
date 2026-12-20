import { parseSize, makeFilename, generate, fileLayout, DOWNLOAD_LIMIT, FORMATS, OFFICE } from './core.mjs?v=sampledeck-14';
import { buildZip, archiveSize } from './bundle.mjs?v=sampledeck-14';
import { SAMPLES } from './samples.mjs?v=sampledeck-14';
import { IMAGE_SIZES, renderImageSample } from './image-samples.mjs?v=sampledeck-14';
import { categoryLabel, formatNumber, imageSizeLabel, isEnglish, onLocaleChange, sampleLabel, t, translateError } from './i18n.mjs?v=sampledeck-14';

const $ = id => document.getElementById(id);
const form = $('settings');
const canStream = typeof window.showSaveFilePicker === 'function' && window.isSecureContext;
let active = null;
let downloadUrl = null;
let previewUrl = null;
let previewKey = null;
let pageHidden = false;
const samples = {};
const sampleLoads = {};
const sampleErrors = new Set();
const largeSources = {};
const largeSourceLoads = {};
const resizedKeys = new Set();
const defaultPhoto = 'real-sea-turtle';
const sampleRank = sample => sample.id === defaultPhoto ? 0 : sample.category === '실사 사진' ? 1 : 2;
const sampleThemes = [...SAMPLES, { id: 'basic', label: '기본', category: '테스트 패턴' }]
  .sort((a, b) => sampleRank(a) - sampleRank(b));
const sampleById = Object.fromEntries(sampleThemes.map(sample => [sample.id, sample]));
const themeLabel = id => sampleById[id] ? sampleLabel(sampleById[id]) : id;
const mediaFormats = ['png', 'jpg', 'mp4'];
const mediaUrl = (theme, format) => `/assets/${theme === 'basic' ? 'sample' : theme}.${format}`;
const currentTheme = () => form.elements.theme.value;
const currentResolution = (format, theme) => ['png', 'jpg'].includes(format) && theme !== 'basic' ? $('image-size').value : '640x400';
const sampleKey = (theme, format, resolution) => `${theme}.${format}.${resolution}`;

function filterSamples() {
  const query = $('sample-search').value.trim().toLowerCase();
  const category = $('sample-category').value;
  let count = 0;
  for (const option of $('sample-gallery').children) {
    const visible = (!category || option.dataset.category === category) && option.dataset.search.includes(query);
    option.hidden = !visible;
    if (visible) count++;
  }
  $('sample-count').textContent = query || category
    ? (isEnglish() ? `${count} found` : `${count}개 찾음`)
    : (isEnglish() ? `${sampleThemes.length} samples` : `${sampleThemes.length}개 샘플`);
  $('sample-empty').hidden = count !== 0;
}

function syncSampleLabels() {
  const categories = new Map();
  for (const sample of sampleThemes) categories.set(sample.category, (categories.get(sample.category) || 0) + 1);
  const select = $('sample-category');
  const current = select.value;
  select.replaceChildren();
  const allOpt = document.createElement('option');
  allOpt.value = '';
  allOpt.textContent = `${t('전체', 'All')} (${sampleThemes.length})`;
  select.append(allOpt);
  for (const [category, count] of categories) {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = `${categoryLabel(category)} (${count})`;
    select.append(option);
  }
  select.value = current;
  for (const el of $('sample-gallery').children) {
    const sample = sampleById[el.dataset.id];
    if (!sample) continue;
    const text = sampleLabel(sample);
    el.querySelector('span').textContent = text;
    el.dataset.search = `${sample.id} ${sample.label} ${text} ${sample.category} ${categoryLabel(sample.category)}`.toLowerCase();
  }
  filterSamples();
}

function renderSamples() {
  const gallery = $('sample-gallery');
  for (const sample of sampleThemes) {
    const option = document.createElement('label');
    option.className = 'theme-option';
    option.dataset.id = sample.id;
    option.dataset.category = sample.category;
    const radio = document.createElement('input');
    radio.type = 'radio'; radio.name = 'theme'; radio.value = sample.id;
    radio.checked = sample.id === defaultPhoto;
    const image = document.createElement('img');
    image.src = sample.id === 'basic' ? mediaUrl('basic', 'jpg') : mediaUrl(sample.id, 'thumb.jpg');
    image.alt = ''; image.width = 160; image.height = 100; image.loading = 'lazy'; image.decoding = 'async';
    const label = document.createElement('span');
    option.append(radio, image, label);
    gallery.append(option);
  }
  $('sample-search').addEventListener('input', filterSamples);
  $('sample-category').addEventListener('change', filterSamples);
  syncSampleLabels();
}

async function loadLargeSource(theme) {
  if (largeSources[theme]) return largeSources[theme];
  if (!largeSourceLoads[theme]) {
    const fetchInit = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? { signal: AbortSignal.timeout(15000) } : undefined;
    largeSourceLoads[theme] = fetch(mediaUrl(theme, 'large.jpg'), fetchInit).then(async response => {
      if (!response.ok) throw new Error('Source unavailable');
      const bytes = new Uint8Array(await response.arrayBuffer());
      fileLayout(5_000_000_000, 'jpg', bytes);
      largeSources[theme] = bytes;
      return bytes;
    }).finally(() => { delete largeSourceLoads[theme]; });
  }
  return largeSourceLoads[theme];
}

function loadSample(theme, format, resolution = '640x400', retry = false) {
  const key = sampleKey(theme, format, resolution);
  if (retry) sampleErrors.delete(key);
  if (samples[key] || sampleLoads[key] || sampleErrors.has(key)) return;
  sampleLoads[key] = (async () => {
    const resized = ['png', 'jpg'].includes(format) && resolution !== '640x400';
    let bytes;
    if (resized) {
      bytes = await renderImageSample(await loadLargeSource(theme), format, resolution);
    } else {
      const fetchInit = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? { signal: AbortSignal.timeout(15000) } : undefined;
      const response = await fetch(mediaUrl(theme, format), fetchInit);
      if (!response.ok) throw new Error('Sample unavailable');
      bytes = new Uint8Array(await response.arrayBuffer());
    }
    fileLayout(5_000_000_000, format, bytes);
    samples[key] = bytes;
    if (resized) {
      resizedKeys.add(key);
      if (resizedKeys.size > 6) {
        const oldest = resizedKeys.values().next().value;
        resizedKeys.delete(oldest);
        delete samples[oldest];
      }
    }
  })().catch(() => { sampleErrors.add(key); }).finally(() => {
    delete sampleLoads[key];
    update();
  });
}

function clearImagePreview() {
  $('sample-image').removeAttribute('src');
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = null;
  previewKey = null;
}

function options() {
  const format = previewFormat();
  const theme = currentTheme();
  if (!Object.hasOwn(sampleById, theme)) throw new Error(t('샘플을 다시 선택해 주세요.', 'Please select a sample again.'));
  const resolution = currentResolution(format, theme);
  const key = sampleKey(theme, format, resolution);
  const bytes = parseSize($('size').value, $('unit').value);
  if (mediaFormats.includes(format) && sampleErrors.has(key)) throw new Error(t('샘플을 준비하지 못했어요. 기본 이미지 크기나 다른 샘플을 고르거나 새로고침해 주세요.', 'Could not prepare the sample. Try the default resolution, another sample, or refresh.'));
  const templateBytes = samples[key];
  fileLayout(bytes, format, templateBytes);
  const label = `${Number($('size').value)}${$('unit').value.toLowerCase()}`;
  const dimensions = resolution === '640x400' ? '' : `-${resolution}`;
  const autoName = mediaFormats.includes(format) ? `dummy-${theme}${dimensions}-${label}` : `dummy-${label}`;
  return { bytes, format, mode: form.elements.mode.value, templateBytes, filename: makeFilename($('filename').value || autoName, format), autoName };
}

function showResult(message, kind = '') {
  $('result').hidden = false;
  $('result').className = `result ${kind}`;
  $('result').textContent = message;
}

function update() {
  if (active || pageHidden) return;
  updateTask();
  const format = previewFormat();
  const theme = currentTheme();
  const isMedia = mediaFormats.includes(format);
  const isImage = ['png', 'jpg'].includes(format);
  if (theme === 'basic') $('image-size').value = '640x400';
  const resolution = currentResolution(format, theme);
  const dimensions = IMAGE_SIZES.find(size => size.value === resolution) || IMAGE_SIZES[0];
  const key = sampleKey(theme, format, resolution);
  if (isMedia) loadSample(theme, format, resolution);
  $('image-size-field').hidden = !isImage;
  $('image-size').disabled = theme === 'basic';
  $('image-size-help').textContent = theme === 'basic'
    ? t('기본 패턴은 640 × 400 픽셀만 제공해요.', 'The basic pattern is only available in 640 × 400 px.')
    : t('정사각형·세로형은 이미지 중앙을 기준으로 잘라요.', 'Square and portrait sizes crop from the center.');
  $('sample-fieldset').hidden = !isMedia;
  $('selected-sample').textContent = themeLabel(theme);
  const random = form.elements.mode.value === 'random';
  $('paper-format').textContent = format.toUpperCase();
  $('extension').textContent = '.' + format;
  $('content-help').textContent = format === 'txt'
    ? (random
      ? t('영문·숫자·기호를 섞어요. 압축을 사용하는 테스트에 적합해요.', 'Random ASCII characters. Ideal for testing compression limits.')
      : t('짧은 영문 문장을 반복해요. 압축하면 크기가 크게 줄어들 수 있어요.', 'Repeats a short English sentence. Compresses heavily.'))
    : (random
      ? t('본문·그림·영상은 유지하고, 용량을 채우는 부분을 무작위로 만들어요.', 'Keeps valid file content while padding to target size with random bytes.')
      : t('본문·그림·영상은 유지하고, 반복 데이터로 지정한 용량을 맞춰요.', 'Keeps valid file content while padding to target size with repeating bytes.'));
  const isArt = theme.startsWith('met');
  const isPhoto = theme.startsWith('real-');
  const notes = {
    pdf: t('한 페이지짜리 테스트 문서가 들어 있어요.', 'Valid one-page test PDF document.'),
    txt: t('영문 텍스트로 채워진 테스트 파일이에요.', 'Plain-text test file filled with ASCII text.'),
    xlsx: t('한글 표와 합계 수식이 들어 있는 Excel 통합 문서예요.', 'Valid Excel workbook with a sample table and SUM formula.'),
    docx: t('한글과 영문, 숫자를 담은 한 페이지짜리 Word 문서예요.', 'Valid one-page Word document with sample text.'),
    pptx: t('텍스트를 편집할 수 있는 16:9 PowerPoint 슬라이드예요.', 'Valid editable 16:9 PowerPoint presentation.'),
    mp4: theme === 'basic'
      ? t('640 × 360 픽셀의 약 2초짜리 무음 영상이에요.', 'Silent 2-second test video at 640 × 360 px.')
      : isArt || isPhoto
        ? t('640 × 400 픽셀의 3초짜리 정지 영상이에요.', '3-second still-frame MP4 at 640 × 400 px.')
        : t('640 × 400 픽셀의 약 3초짜리 사진 이동 클립이에요.', '3-second panning MP4 clip at 640 × 400 px.'),
  };
  $('format-note').textContent = notes[format] ?? (
    isEnglish()
      ? `${dimensions.width} × ${dimensions.height} px ${themeLabel(theme)} sample.`
      : `${dimensions.width} × ${dimensions.height} 픽셀의 ${themeLabel(theme)} 샘플이에요.`
  );
  $('paper-wrap').hidden = isMedia;
  $('sample-image').hidden = !isImage || !samples[key];
  $('image-loading').hidden = !isImage || !!samples[key] || sampleErrors.has(key);
  $('sample-video').hidden = format !== 'mp4';
  if (format !== 'mp4') $('sample-video').pause();
  if (isImage && samples[key]) {
    if (previewKey !== key) {
      clearImagePreview();
      previewUrl = URL.createObjectURL(new Blob([samples[key]], { type: format === 'png' ? 'image/png' : 'image/jpeg' }));
      previewKey = key;
      $('sample-image').src = previewUrl;
    }
    $('sample-image').width = dimensions.width;
    $('sample-image').height = dimensions.height;
    const kind = isPhoto
      ? t('실사 사진', 'Real photo')
      : isArt
        ? t('메트로폴리탄 미술관 공개 작품', 'The Met Open Access artwork')
        : t('AI로 제작한 사진', 'Generated sample image');
    $('sample-image').alt = theme === 'basic'
      ? t('기본 테스트 패턴', 'Basic test pattern')
      : `${kind} ${themeLabel(theme)}, ${dimensions.width} × ${dimensions.height} ${t('픽셀', 'px')}`;
  } else clearImagePreview();
  const videoUrl = mediaUrl(theme, 'mp4');
  const videoSource = $('sample-video').getAttribute('src');
  if (format === 'mp4' && videoSource !== videoUrl && (!downloadUrl || videoSource !== downloadUrl)) $('sample-video').src = videoUrl;
  $('size-error').hidden = true;
  $('size').removeAttribute('aria-invalid');
  document.querySelectorAll('[data-size]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.unit === $('unit').value && Number(button.dataset.size) === Number($('size').value)));
  });
  try {
    const bytes = parseSize($('size').value, $('unit').value);
    if (isMedia && !samples[key] && !sampleErrors.has(key)) {
      $('preview-name').textContent = isEnglish() ? `Preparing ${themeLabel(theme)}…` : `${themeLabel(theme)} 샘플 준비 중`;
      $('preview-bytes').textContent = isEnglish() ? `Target size: ${formatNumber(bytes)} bytes` : `${formatNumber(bytes)}바이트로 만들 예정이에요.`;
      $('download').disabled = true;
      $('download-label').textContent = resolution === '640x400' ? t('샘플 불러오는 중…', 'Loading sample…') : t('이미지 크기를 맞추는 중…', 'Resizing image…');
      $('preview-heading').textContent = t('샘플을 준비하고 있어요', 'Preparing sample');
      $('save-hint').textContent = resolution === '640x400'
        ? t('처음 고른 샘플만 불러와요. 준비되면 다운로드할 수 있어요.', 'Loading the selected template. Ready to download in a moment.')
        : t('선택한 이미지를 브라우저에서 변환해요. 준비되면 다운로드할 수 있어요.', 'Resizing image locally in your browser.');
      return;
    }
    if (isMedia && sampleErrors.has(key)) {
      $('preview-name').textContent = isEnglish() ? `Could not load ${themeLabel(theme)}` : `${themeLabel(theme)} 샘플을 준비하지 못했어요`;
      $('preview-bytes').textContent = resolution === '640x400'
        ? t('다른 샘플을 고르거나 새로고침해 주세요.', 'Choose another sample or refresh.')
        : t('기본 이미지 크기나 다른 샘플을 선택해 주세요.', 'Choose the default resolution or another sample.');
      $('download').disabled = true;
      $('download-label').textContent = t('다른 샘플을 선택해 주세요', 'Choose another sample');
      $('preview-heading').textContent = t('샘플을 확인해 주세요', 'Sample unavailable');
      $('save-hint').textContent = t('파일 크기 입력은 그대로 유지했어요.', 'Your file size settings are preserved.');
      return;
    }
    const selected = options();
    if (selected.bytes > DOWNLOAD_LIMIT && !canStream) throw new Error(t('이 브라우저에서는 최대 128 MB까지 다운로드할 수 있어요. 더 큰 파일은 대용량 저장을 지원하는 데스크톱 Chrome·Edge에서 열어 주세요.', 'This browser supports downloads up to 128 MB. Use desktop Chrome or Edge for larger streaming downloads.'));
    $('preview-size').textContent = formatNumber(Number($('size').value), { maximumFractionDigits: 12 });
    $('preview-size').parentElement.classList.toggle('compact', $('preview-size').textContent.length > 4);
    $('preview-unit').textContent = $('unit').value;
    $('preview-name').textContent = selected.filename;
    $('filename').placeholder = selected.autoName;
    $('preview-bytes').textContent = isEnglish() ? `${formatNumber(selected.bytes)} bytes` : `${formatNumber(selected.bytes)}바이트`;
    $('download').disabled = false;
    $('download-label').textContent = selected.bytes > DOWNLOAD_LIMIT
      ? t('저장 위치 선택하고 만들기', 'Choose location & generate')
      : t('파일 만들어 다운로드', 'Generate & Download');
    $('save-hint').textContent = selected.bytes > DOWNLOAD_LIMIT
      ? t('대용량 파일은 선택한 위치에 나눠서 저장해요.', 'Large files stream directly to your selected folder.')
      : '';
    $('preview-heading').textContent = t('생성 준비 완료', 'Ready to generate');
    if ($('task').value !== 'single') describeBundle(selected);
  } catch (error) {
    $('size-error').textContent = translateError(error.message);
    $('size-error').hidden = false;
    $('size').setAttribute('aria-invalid', 'true');
    $('preview-size').textContent = '—';
    $('preview-unit').textContent = '';
    $('preview-name').textContent = t('파일 크기를 확인해 주세요', 'Check file size');
    $('preview-bytes').textContent = t('1바이트 ~ 5GB', '1 byte – 5 GB');
    $('download').disabled = true;
    $('download-label').textContent = t('크기를 확인해 주세요', 'Check size');
    $('preview-heading').textContent = t('입력 확인 필요', 'Check input');
  }
}

function setBusy(busy) {
  form.querySelectorAll('input,select,button').forEach(control => { control.disabled = busy; });
  $('download').disabled = busy;
  $('share-url').hidden=true;
  $('cancel').hidden = !busy;
  $('cancel').disabled = false;
  form.setAttribute('aria-busy', String(busy));
  if (!busy) update();
}

function clearDownload() {
  if ($('sample-video').src.startsWith('blob:')) $('sample-video').src = mediaUrl(currentTheme(), 'mp4');
  $('retry').hidden = true;
  $('retry').removeAttribute('href');
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = null;
}

form.addEventListener('input', event => {
  if (['sample-search', 'sample-category'].includes(event.target.id)) return;
  clearDownload(); $('result').hidden = true; $('progress-area').hidden = true; update();
});
form.addEventListener('change', event => {
  if (!['sample-search', 'sample-category'].includes(event.target.id)) {
    sampleErrors.clear();
    update();
  }
});
document.querySelectorAll('[data-size]').forEach(button => button.addEventListener('click', () => {
  $('size').value = button.dataset.size;
  $('unit').value = button.dataset.unit;
  clearDownload();
  $('result').hidden = true;
  $('progress-area').hidden = true;
  update();
}));
$('cancel').addEventListener('click', () => {
  active?.abort();
  $('cancel').disabled = true;
  $('progress-label').textContent = t('취소하는 중…', 'Cancelling…');
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (active) return;
  if ($('task').value !== 'single') { await downloadBundle(); return; }
  let selected;
  try {
    selected = options();
    if (selected.bytes > DOWNLOAD_LIMIT && !canStream) throw new Error(t('이 브라우저의 일반 다운로드 한도는 128 MB예요.', 'Standard download limit in this browser is 128 MB.'));
  } catch (error) {
    showResult(translateError(error.message), 'error');
    return;
  }
  active = new AbortController();
  const { signal } = active;
  const direct = selected.bytes > DOWNLOAD_LIMIT;
  const mime = OFFICE[selected.format]?.mime ?? {
    pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', mp4: 'video/mp4', txt: 'text/plain',
  }[selected.format];
  let writer = null;
  clearDownload();
  $('result').hidden = true;
  $('progress-area').hidden = false;
  $('progress').value = 0;
  $('progress-value').textContent = '0%';
  $('progress-label').textContent = direct ? t('저장 위치 선택을 기다리고 있어요', 'Waiting for save location…') : t('파일 생성 중', 'Generating file…');
  $('preview-heading').textContent = t('파일 생성 중', 'Generating file');
  setBusy(true);
  try {
    // The picker must run directly from the user's click, before any awaited work.
    if (direct) {
      const handle = await window.showSaveFilePicker({ suggestedName: selected.filename, types: [{ description: selected.format.toUpperCase() + t(' 테스트 파일', ' test file'), accept: { [mime]: ['.' + selected.format] } }] });
      signal.throwIfAborted();
      writer = await handle.createWritable();
      signal.throwIfAborted();
    }
    const parts = [];
    $('progress-label').textContent = direct ? t('파일을 만들고 저장하는 중', 'Generating & streaming to disk…') : t('파일 생성 중', 'Generating file…');
    await generate({ ...selected, signal, write: writer ? chunk => writer.write(chunk) : async chunk => { parts.push(chunk); }, onProgress: written => {
      const percentage = Math.floor(written / selected.bytes * 100);
      $('progress').value = percentage;
      $('progress-value').textContent = percentage + '%';
    } });
    signal.throwIfAborted();
    if (writer) {
      $('cancel').disabled = true;
      $('progress-label').textContent = t('저장을 마무리하는 중', 'Finalizing save…');
      await writer.close();
      writer = null;
      showResult(
        isEnglish()
          ? `Saved ${selected.filename} · ${formatNumber(selected.bytes)} bytes.`
          : `${selected.filename} · ${formatNumber(selected.bytes)}바이트를 저장했어요.`,
        'success',
      );
    } else {
      const blob = new Blob(parts, { type: selected.format === 'txt' ? 'text/plain;charset=us-ascii' : mime });
      downloadUrl = URL.createObjectURL(blob);
      if (selected.format === 'mp4') $('sample-video').src = downloadUrl;
      const link = $('retry');
      link.href = downloadUrl;
      link.download = selected.filename;
      link.hidden = false;
      link.click();
      showResult(t('다운로드를 시작했어요. 브라우저의 다운로드 목록에서 저장 상태를 확인해 주세요.', 'Download started. Check your browser downloads.'), 'success');
    }
    $('progress-label').textContent = direct ? t('저장 완료', 'Saved') : t('파일 생성 완료', 'Done');
  } catch (error) {
    if (writer) {
      try { await writer.abort(); } catch { /* A failed disk may already have closed the stream. */ }
    }
    if (signal.aborted || error.name === 'AbortError') {
      showResult(t('생성을 취소했어요. 설정을 바꿔 다시 만들 수 있어요.', 'Generation cancelled. You can adjust settings and try again.'));
    } else if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      showResult(t('파일 저장 권한을 받지 못했어요. 사이트를 새 탭에서 직접 열어 저장을 허용하거나, 128 MB 이하로 만들어 주세요.', 'File save permission was denied. Allow access or generate a file under 128 MB.'), 'error');
    } else if (error.name === 'QuotaExceededError') {
      showResult(t('저장 공간이 부족해요. 공간을 확보하거나 파일 크기를 줄여 주세요.', 'Not enough disk space. Free up space or reduce the file size.'), 'error');
    } else {
      showResult(t('파일을 만들거나 저장하지 못했어요. 저장 공간과 브라우저 설정을 확인하고, 더 작은 크기로 다시 시도해 주세요.', 'Could not generate or save the file. Check disk space and try a smaller size.'), 'error');
    }
    $('progress-label').textContent = signal.aborted || error.name === 'AbortError' ? t('생성 취소', 'Cancelled') : t('생성 중단', 'Stopped');
  } finally {
    active = null;
    setBusy(false);
  }
});

window.addEventListener('beforeunload', event => {
  if (active) { event.preventDefault(); event.returnValue = ''; }
});
window.addEventListener('pagehide', () => {
  pageHidden = true;
  clearDownload();
  clearImagePreview();
});
window.addEventListener('pageshow', () => { pageHidden = false; update(); });
function syncStaticNotes() {
  $('support-note').textContent = canStream
    ? t('현재 브라우저에서 대용량 저장 기능이 감지됐어요. 저장 권한과 실행 환경에 따라 사용이 제한될 수 있어요.', 'Streaming large-file save is supported in this browser.')
    : t('현재 브라우저에서는 일반 다운로드(최대 128 MB)를 사용할 수 있어요.', 'Standard downloads up to 128 MB are available in this browser.');
  const select = $('image-size');
  const prev = select.value;
  select.replaceChildren();
  for (const size of IMAGE_SIZES) {
    const option = document.createElement('option');
    option.value = size.value;
    option.textContent = imageSizeLabel(size);
    select.append(option);
  }
  if (prev) select.value = prev;
}
syncStaticNotes();
const formats = FORMATS;
function countOf(format){return Number($('count-'+format).value);}
function previewFormat(){return $('task').value==='batch'?(formats.find(f=>countOf(f)>0)||'txt'):form.elements.format.value;}
function updateTask(){
  const task=$('task').value;
  $('batch-fields').hidden=task!=='batch';$('format-field').hidden=task==='batch';
  $('size-title').textContent=task==='batch'?t('파일 하나당 용량','Size per file'):task==='boundary'?t('테스트할 제한 용량','Limit size to test'):t('파일 크기','File size');
  $('bundle-info').hidden=task==='single';$('bundle-info').textContent='';
  const unit = $('unit').value;
  const bytes = parseSize('1', unit).toLocaleString('en-US');
  $('size-help').textContent = `1 ${unit} = ${bytes}${t('바이트', unit === 'B' ? ' byte' : ' bytes')}`;
}
function entriesFor(selected){
  const base=makeFilename($('filename').value||'dummy',selected.format).split('.').slice(0,-1).join('.').slice(0,64);
  if($('task').value==='boundary'){
    return [-1,0,1].map((delta,i)=>{
      const bytes=selected.bytes+delta;
      parseSize(String(bytes),'B');fileLayout(bytes,selected.format,selected.templateBytes);
      return {...selected,bytes,filename:makeFilename(base+'-'+['below','limit','above'][i]+'-'+bytes,selected.format)};
    });
  }
  const entries=[];
  for(const format of formats){
    const count=countOf(format);
    if(!Number.isInteger(count)||count<0||count>99)throw Error(t('형식별 개수를 0~99 사이의 정수로 입력해 주세요.','Enter a file count between 0 and 99 per format.'));
    if(count && !mediaFormats.includes(format)) fileLayout(selected.bytes, format);
    for(let i=1;i<=count;i++){
      const stem=$('naming').value==='korean'?base+' 첨부 파일 ':base+'-';
      entries.push({...selected,format,filename:makeFilename(stem+String(i).padStart(2,'0'),format)});
    }
  }
  if(!entries.length)throw Error(t('만들 파일을 한 개 이상 선택해 주세요.','Select at least one file to generate.'));
  return entries;
}
function describeBundle(selected){
  const entries=entriesFor(selected),size=archiveSize(entries);
  if(size>0xffffffff)throw Error(t('ZIP 한 개는 4 GiB 미만으로 설정해 주세요.','A single ZIP archive must be under 4 GiB.'));
  if(size>DOWNLOAD_LIMIT&&!canStream)throw Error(t('이 브라우저의 묶음 다운로드 한도는 128 MB예요.','Batch ZIP download limit in this browser is 128 MB.'));
  $('preview-name').textContent=$('task').value==='batch'?'upload-test.zip':'size-boundary.zip';
  $('preview-bytes').textContent=isEnglish()
    ? `${entries.length} files · ZIP ${formatNumber(size)} bytes`
    : `${entries.length}개 파일 · ZIP ${formatNumber(size)}바이트`;
  $('bundle-info').textContent=$('task').value==='boundary'
    ? entries.map(e=>formatNumber(e.bytes)+' B').join(' / ')
    : formats.filter(f=>countOf(f)).map(f=>isEnglish()?`${f.toUpperCase()} × ${countOf(f)}`:`${f.toUpperCase()} ${countOf(f)}개`).join(' · ');
  $('download-label').textContent=isEnglish()
    ? `Download ${entries.length} files as ZIP`
    : `${entries.length}개 파일 ZIP으로 저장`;
  return entries;
}
async function downloadBundle(){
  let writer,controller;
  try{
    const entries=describeBundle(options()),size=archiveSize(entries),name=$('preview-name').textContent;
    controller=new AbortController();active=controller;
    const signal=controller.signal,parts=[];
    clearDownload();setBusy(true);$('result').hidden=true;$('progress-area').hidden=false;
    $('progress').value=0;$('progress-value').textContent='0%';$('progress-label').textContent=t('묶음 준비 중','Preparing archive…');
    if(size>DOWNLOAD_LIMIT){
      const handle=await window.showSaveFilePicker({suggestedName:name});
      signal.throwIfAborted();writer=await handle.createWritable();
    }
    const theme=currentTheme();
    for(const entry of entries){
      signal.throwIfAborted();
      if(mediaFormats.includes(entry.format)){
        const res=currentResolution(entry.format,theme),key=sampleKey(theme,entry.format,res);
        loadSample(theme,entry.format,res);await sampleLoads[key];
        entry.templateBytes=samples[key];
        if(!entry.templateBytes)throw Error(isEnglish()?`Could not load ${themeLabel(theme)} ${entry.format.toUpperCase()} sample.`:`${themeLabel(theme)} ${entry.format.toUpperCase()} 샘플을 준비하지 못했어요.`);
      }
      fileLayout(entry.bytes,entry.format,entry.templateBytes);
    }
    $('progress-label').textContent=t('ZIP 생성 중','Building ZIP…');
    await buildZip(entries,{signal,write:chunk=>writer?writer.write(chunk):parts.push(chunk),onProgress:(done,total)=>{
      const pct=Math.floor(done/total*100);$('progress').value=pct;$('progress-value').textContent=pct+'%';
    }});
    signal.throwIfAborted();
    if(writer){$('cancel').disabled=true;await writer.close();writer=null;}
    else{
      downloadUrl=URL.createObjectURL(new Blob(parts,{type:'application/zip'}));
      const link=$('retry');link.href=downloadUrl;link.download=name;link.hidden=false;link.click();
    }
    $('progress-label').textContent=t('ZIP 생성 완료','ZIP complete');showResult(isEnglish()?`${name} · ${entries.length} files ready`:`${name} · ${entries.length}개 파일 생성 완료`,'success');
    if ($('task').value === 'boundary') document.dispatchEvent(new Event('sampledeck:boundary-ready'));
  }catch(error){
    if(writer)try{await writer.abort();}catch{}
    $('progress-label').textContent=t('생성 중단','Stopped');showResult(error.name==='AbortError'?t('생성을 취소했어요.','Generation cancelled.'):translateError(error.message),'error');
  }finally{active=null;setBusy(false);}
}
function linkControls(){return ['task','size','unit','image-size','filename','naming',...formats.map(f=>'count-'+f)];}
function restoreLink(){
  const params=new URLSearchParams(location.hash.slice(1));if(params.get('v')!=='1')return;
  const tab = new URLSearchParams(location.search).get('tab') ||
    (location.pathname.endsWith('/tools/dummy-file/') ? 'file' : document.documentElement.dataset.defaultTab);
  if (tab && tab !== 'file') return;
  for(const id of linkControls()){
    if(!params.has(id))continue;
    const el=$(id),value=params.get(id);
    if(el.tagName==='SELECT'&&![...el.options].some(o=>o.value===value))continue;
    if(value.length<=100)el.value=value;
  }
  for(const name of ['format','mode','theme']){
    const el=[...form.elements[name]].find(el=>el.value===params.get(name));if(el)el.checked=true;
  }
}
$('share').addEventListener('click',async()=>{
  const url=new URL(location.href),params=new URLSearchParams({v:'1'});
  for(const id of linkControls())params.set(id,$(id).value);
  for(const name of ['format','mode','theme'])params.set(name,form.elements[name].value);
  url.hash=params.toString();
  try{await navigator.clipboard.writeText(url.href);showResult(t('설정 링크를 복사했어요.','Settings link copied.'),'success');}
  catch{$('share-url').hidden=false;$('share-url').value=url.href;$('share-url').select();showResult(t('선택한 링크를 복사해 주세요.','Please copy the selected link.'));}
});
$('choose').onclick=()=>{$('picker').showModal();$('sample-search').focus();};
$('close-picker').onclick=()=>$('picker').close();
$('sample-search').addEventListener('keydown',e=>{if(e.key==='Enter')e.preventDefault();});

renderSamples();
restoreLink();
update();
// Following a second preset in the same tab only changes the fragment.
window.addEventListener('hashchange', () => {
  if (!location.pathname.endsWith('/tools/dummy-file/') || form.getAttribute('aria-busy') === 'true') return;
  if (new URLSearchParams(location.hash.slice(1)).get('v') !== '1') return;
  restoreLink();
  form.dispatchEvent(new Event('input', { bubbles: true }));
});
onLocaleChange(() => {
  syncStaticNotes();
  syncSampleLabels();
  update();
});

