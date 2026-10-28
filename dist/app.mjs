import { parseSize, makeFilename, generate, fileLayout, DOWNLOAD_LIMIT } from './core.mjs';
import { SAMPLES } from './samples.mjs';
import { IMAGE_SIZES, renderImageSample } from './image-samples.mjs';

const $ = id => document.getElementById(id);
const form = $('settings');
const number = new Intl.NumberFormat('ko-KR');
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
const sampleThemes = [...SAMPLES, { id: 'basic', label: '기본', category: '테스트 패턴' }];
const themes = Object.fromEntries(sampleThemes.map(sample => [sample.id, sample.label]));
const mediaFormats = ['png', 'jpg', 'mp4'];
const mediaUrl = (theme, format) => `./assets/${theme === 'basic' ? 'sample' : theme}.${format}`;
const currentTheme = () => form.elements.theme.value;
const currentResolution = (format, theme) => ['png', 'jpg'].includes(format) && theme !== 'basic' ? $('image-size').value : '640x400';
const sampleKey = (theme, format, resolution) => `${theme}.${format}.${resolution}`;

function filterSamples() {
  const query = $('sample-search').value.trim().toLocaleLowerCase('ko-KR');
  const category = $('sample-category').value;
  let count = 0;
  for (const option of $('sample-gallery').children) {
    const visible = (!category || option.dataset.category === category) && option.dataset.search.includes(query);
    option.hidden = !visible;
    if (visible) count++;
  }
  $('sample-count').textContent = `사진 ${SAMPLES.length}종 · 영상 ${SAMPLES.length}종 + 기본 패턴 · 현재 목록 ${count}/${sampleThemes.length}개`;
  $('sample-empty').hidden = count !== 0;
}

function renderSamples() {
  const gallery = $('sample-gallery');
  $('sample-total').textContent = `사진 ${SAMPLES.length}종 · 영상 ${SAMPLES.length}종`;
  const categories = new Map();
  for (const sample of sampleThemes) categories.set(sample.category, (categories.get(sample.category) || 0) + 1);
  $('sample-category-summary').textContent = [...categories].map(([category, count]) => `${category} ${count}종`).join(' · ');
  for (const [category, count] of categories) {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = `${category} (${count})`;
    $('sample-category').append(option);
  }
  $('sample-category').options[0].textContent = `전체 (${sampleThemes.length})`;
  for (const sample of sampleThemes) {
    const option = document.createElement('label');
    option.className = 'theme-option';
    option.dataset.category = sample.category;
    option.dataset.search = `${sample.id} ${sample.label} ${sample.category}`.toLocaleLowerCase('ko-KR');
    const radio = document.createElement('input');
    radio.type = 'radio'; radio.name = 'theme'; radio.value = sample.id;
    radio.checked = sample.id === 'coast';
    const image = document.createElement('img');
    image.src = sample.id === 'basic' ? mediaUrl('basic', 'jpg') : mediaUrl(sample.id, 'thumb.jpg');
    image.alt = ''; image.width = 160; image.height = 100; image.loading = 'lazy'; image.decoding = 'async';
    const label = document.createElement('span'); label.textContent = sample.label;
    option.append(radio, image, label);
    gallery.append(option);
  }
  $('sample-search').addEventListener('input', filterSamples);
  $('sample-category').addEventListener('change', filterSamples);
  filterSamples();
}

async function loadLargeSource(theme) {
  if (largeSources[theme]) return largeSources[theme];
  if (!largeSourceLoads[theme]) {
    largeSourceLoads[theme] = fetch(mediaUrl(theme, 'large.jpg')).then(async response => {
      if (!response.ok) throw new Error('Source unavailable');
      const bytes = new Uint8Array(await response.arrayBuffer());
      fileLayout(5_000_000_000, 'jpg', bytes);
      largeSources[theme] = bytes;
      return bytes;
    }).finally(() => { delete largeSourceLoads[theme]; });
  }
  return largeSourceLoads[theme];
}

function loadSample(theme, format, resolution = '640x400') {
  const key = sampleKey(theme, format, resolution);
  if (samples[key] || sampleLoads[key] || sampleErrors.has(key)) return;
  sampleLoads[key] = (async () => {
    const resized = ['png', 'jpg'].includes(format) && resolution !== '640x400';
    let bytes;
    if (resized) {
      bytes = await renderImageSample(await loadLargeSource(theme), format, resolution);
    } else {
      const response = await fetch(mediaUrl(theme, format));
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
  const format = form.elements.format.value;
  const theme = currentTheme();
  if (!Object.hasOwn(themes, theme)) throw new Error('샘플을 다시 선택해 주세요.');
  const resolution = currentResolution(format, theme);
  const key = sampleKey(theme, format, resolution);
  const bytes = parseSize($('size').value, $('unit').value);
  if (mediaFormats.includes(format) && sampleErrors.has(key)) throw new Error('샘플을 준비하지 못했어요. 기본 이미지 크기나 다른 샘플을 고르거나 새로고침해 주세요.');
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
  const format = form.elements.format.value;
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
  $('image-size-help').textContent = theme === 'basic' ? '기본 패턴은 640 × 400 픽셀만 제공해요.' : '정사각형·세로형은 사진 중앙을 기준으로 잘라요.';
  $('sample-fieldset').hidden = !isMedia;
  $('selected-sample').textContent = `현재 선택: ${themes[theme]}`;
  $('sample-help').textContent = theme === 'basic' ? '기본 도형과 움직임이 들어간 테스트 자료예요.' : 'AI로 미리 제작한 합성 사진이에요. 영상은 사진이 천천히 확대되는 무음 클립으로, 실제 장면이 움직이지는 않아요.';
  const random = form.elements.mode.value === 'random';
  $('paper-format').textContent = format.toUpperCase();
  $('extension').textContent = '.' + format;
  $('content-help').textContent = format === 'txt'
    ? (random ? '영문·숫자·기호를 섞어요. 압축을 사용하는 테스트에 적합해요.' : '짧은 영문 문장을 반복해요. 압축하면 크기가 크게 줄어들 수 있어요.')
    : (random ? '본문·그림·영상은 유지하고, 용량을 채우는 부분을 무작위로 만들어요.' : '본문·그림·영상은 유지하고, 반복 데이터로 지정한 용량을 맞춰요.');
  $('format-note').textContent = format === 'pdf' ? '한 페이지짜리 테스트 문서가 들어 있어요.' : format === 'txt' ? '영문 텍스트로 채워진 테스트 파일이에요.' : format === 'mp4' ? (theme === 'basic' ? '640 × 360 픽셀의 약 2초짜리 무음 영상이에요.' : '640 × 400 픽셀의 약 3초짜리 사진 이동 클립이에요.') : `${dimensions.width} × ${dimensions.height} 픽셀의 ${themes[theme]} 샘플이에요.`;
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
    $('sample-image').alt = theme === 'basic' ? '기본 테스트 패턴' : `AI로 제작한 ${themes[theme]} 사진 샘플, ${dimensions.width} × ${dimensions.height} 픽셀`;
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
      $('preview-name').textContent = `${themes[theme]} 샘플 준비 중`;
      $('preview-bytes').textContent = `${number.format(bytes)}바이트로 만들 예정이에요.`;
      $('download').disabled = true;
      $('download-label').textContent = resolution === '640x400' ? '샘플 불러오는 중…' : '이미지 크기를 맞추는 중…';
      $('preview-heading').textContent = '샘플을 준비하고 있어요';
      $('save-hint').textContent = resolution === '640x400' ? '처음 고른 샘플만 불러와요. 준비되면 다운로드할 수 있어요.' : '선택한 사진을 브라우저에서 변환해요. 준비되면 다운로드할 수 있어요.';
      return;
    }
    if (isMedia && sampleErrors.has(key)) {
      $('preview-name').textContent = `${themes[theme]} 샘플을 준비하지 못했어요`;
      $('preview-bytes').textContent = resolution === '640x400' ? '다른 샘플을 고르거나 새로고침해 주세요.' : '기본 이미지 크기나 다른 샘플을 선택해 주세요.';
      $('download').disabled = true;
      $('download-label').textContent = '다른 샘플을 선택해 주세요';
      $('preview-heading').textContent = '샘플을 확인해 주세요';
      $('save-hint').textContent = '파일 크기 입력은 그대로 유지했어요.';
      return;
    }
    const selected = options();
    if (selected.bytes > DOWNLOAD_LIMIT && !canStream) throw new Error('이 브라우저에서는 최대 128 MB까지 다운로드할 수 있어요. 더 큰 파일은 대용량 저장을 지원하는 데스크톱 Chrome·Edge에서 열어 주세요.');
    $('preview-size').textContent = Number($('size').value).toLocaleString('ko-KR', { maximumFractionDigits: 12 });
    $('preview-size').parentElement.classList.toggle('compact', $('preview-size').textContent.length > 4);
    $('preview-unit').textContent = $('unit').value;
    $('preview-name').textContent = selected.filename;
    $('filename').placeholder = selected.autoName;
    $('preview-bytes').textContent = `${number.format(selected.bytes)}바이트`;
    $('download').disabled = false;
    $('download-label').textContent = selected.bytes > DOWNLOAD_LIMIT ? '저장 위치 선택하고 만들기' : '파일 만들어 다운로드';
    $('save-hint').textContent = selected.bytes > DOWNLOAD_LIMIT ? '대용량 파일은 선택한 위치에 나눠서 저장해요.' : '무료 · 회원가입 없이 · 서버 업로드 없이';
    $('preview-heading').textContent = '생성 준비 완료';
  } catch (error) {
    $('size-error').textContent = error.message;
    $('size-error').hidden = false;
    $('size').setAttribute('aria-invalid', 'true');
    $('preview-size').textContent = '—';
    $('preview-unit').textContent = '';
    $('preview-name').textContent = '파일 크기를 확인해 주세요';
    $('preview-bytes').textContent = '1바이트 ~ 5GB';
    $('download').disabled = true;
    $('download-label').textContent = '크기를 확인해 주세요';
    $('preview-heading').textContent = '입력 확인 필요';
  }
}

function setBusy(busy) {
  form.querySelectorAll('input,select,button').forEach(control => { control.disabled = busy; });
  $('download').disabled = busy;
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
form.addEventListener('change', event => { if (!['sample-search', 'sample-category'].includes(event.target.id)) update(); });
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
  $('progress-label').textContent = '취소하는 중…';
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (active) return;
  let selected;
  try {
    selected = options();
    if (selected.bytes > DOWNLOAD_LIMIT && !canStream) throw new Error('이 브라우저의 일반 다운로드 한도는 128 MB예요.');
  } catch (error) {
    showResult(error.message, 'error');
    return;
  }
  active = new AbortController();
  const { signal } = active;
  const direct = selected.bytes > DOWNLOAD_LIMIT;
  let writer = null;
  clearDownload();
  $('result').hidden = true;
  $('progress-area').hidden = false;
  $('progress').value = 0;
  $('progress-value').textContent = '0%';
  $('progress-label').textContent = direct ? '저장 위치 선택을 기다리고 있어요' : '파일 생성 중';
  $('preview-heading').textContent = '파일 생성 중';
  setBusy(true);
  try {
    // The picker must run directly from the user's click, before any awaited work.
    if (direct) {
      const handle = await window.showSaveFilePicker({ suggestedName: selected.filename, types: [{ description: selected.format.toUpperCase() + ' 테스트 파일', accept: { [{ pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', mp4: 'video/mp4', txt: 'text/plain' }[selected.format]]: ['.' + selected.format] } }] });
      signal.throwIfAborted();
      writer = await handle.createWritable();
      signal.throwIfAborted();
    }
    const parts = [];
    $('progress-label').textContent = direct ? '파일을 만들고 저장하는 중' : '파일 생성 중';
    await generate({ ...selected, signal, write: writer ? chunk => writer.write(chunk) : async chunk => { parts.push(chunk); }, onProgress: written => {
      const percentage = Math.floor(written / selected.bytes * 100);
      $('progress').value = percentage;
      $('progress-value').textContent = percentage + '%';
    } });
    signal.throwIfAborted();
    if (writer) {
      $('cancel').disabled = true;
      $('progress-label').textContent = '저장을 마무리하는 중';
      await writer.close();
      writer = null;
      showResult(`${selected.filename} · ${number.format(selected.bytes)}바이트를 저장했어요.`, 'success');
    } else {
      const blob = new Blob(parts, { type: { pdf: 'application/pdf', png: 'image/png', jpg: 'image/jpeg', mp4: 'video/mp4', txt: 'text/plain;charset=us-ascii' }[selected.format] });
      downloadUrl = URL.createObjectURL(blob);
      if (selected.format === 'mp4') $('sample-video').src = downloadUrl;
      const link = $('retry');
      link.href = downloadUrl;
      link.download = selected.filename;
      link.hidden = false;
      link.click();
      showResult('다운로드를 시작했어요. 브라우저의 다운로드 목록에서 저장 상태를 확인해 주세요.', 'success');
    }
    $('progress-label').textContent = direct ? '저장 완료' : '파일 생성 완료';
  } catch (error) {
    if (writer) {
      try { await writer.abort(); } catch { /* A failed disk may already have closed the stream. */ }
    }
    if (signal.aborted || error.name === 'AbortError') {
      showResult('생성을 취소했어요. 설정을 바꿔 다시 만들 수 있어요.');
    } else if (error.name === 'NotAllowedError' || error.name === 'SecurityError') {
      showResult('파일 저장 권한을 받지 못했어요. 사이트를 새 탭에서 직접 열어 저장을 허용하거나, 128 MB 이하로 만들어 주세요.', 'error');
    } else if (error.name === 'QuotaExceededError') {
      showResult('저장 공간이 부족해요. 공간을 확보하거나 파일 크기를 줄여 주세요.', 'error');
    } else {
      showResult('파일을 만들거나 저장하지 못했어요. 저장 공간과 브라우저 설정을 확인하고, 더 작은 크기로 다시 시도해 주세요.', 'error');
    }
    $('progress-label').textContent = signal.aborted || error.name === 'AbortError' ? '생성 취소' : '생성 중단';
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
$('support-note').textContent = canStream ? '현재 브라우저에서 대용량 저장 기능이 감지됐어요. 저장 권한과 실행 환경에 따라 사용이 제한될 수 있어요.' : '현재 브라우저에서는 일반 다운로드(최대 128 MB)를 사용할 수 있어요.';
for (const size of IMAGE_SIZES) {
  const option = document.createElement('option');
  option.value = size.value;
  option.textContent = size.label;
  $('image-size').append(option);
}
renderSamples();
update();
