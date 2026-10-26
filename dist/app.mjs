import { parseSize, makeFilename, generate, fileLayout, DOWNLOAD_LIMIT } from './core.mjs';

const $ = id => document.getElementById(id);
const form = $('settings');
const number = new Intl.NumberFormat('ko-KR');
const canStream = typeof window.showSaveFilePicker === 'function' && window.isSecureContext;
let active = null;
let downloadUrl = null;
const samples = {};
let sampleLoadFailed = false;

function options() {
  const format = form.elements.format.value;
  const bytes = parseSize($('size').value, $('unit').value);
  if (['png', 'jpg', 'mp4'].includes(format) && sampleLoadFailed) throw new Error('테스트 자료를 불러오지 못했어요. 새로고침하거나 PDF·TXT를 선택해 주세요.');
  fileLayout(bytes, format, samples[format]);
  const label = `${Number($('size').value)}${$('unit').value.toLowerCase()}`;
  return { bytes, format, mode: form.elements.mode.value, templateBytes: samples[format], filename: makeFilename($('filename').value || `dummy-${label}`, format) };
}

function showResult(message, kind = '') {
  $('result').hidden = false;
  $('result').className = `result ${kind}`;
  $('result').textContent = message;
}

function update() {
  if (active) return;
  const format = form.elements.format.value;
  const random = form.elements.mode.value === 'random';
  $('paper-format').textContent = format.toUpperCase();
  $('extension').textContent = '.' + format;
  $('content-help').textContent = format === 'txt'
    ? (random ? '영문·숫자·기호를 섞어요. 압축을 사용하는 테스트에 적합해요.' : '짧은 영문 문장을 반복해요. 압축하면 크기가 크게 줄어들 수 있어요.')
    : (random ? '본문·그림·영상은 유지하고, 용량을 채우는 부분을 무작위로 만들어요.' : '본문·그림·영상은 유지하고, 반복 데이터로 지정한 용량을 맞춰요.');
  $('format-note').textContent = format === 'pdf' ? '한 페이지짜리 테스트 문서가 들어 있어요.' : format === 'txt' ? '영문 텍스트로 채워진 테스트 파일이에요.' : format === 'mp4' ? '640 × 360 픽셀의 약 2초짜리 무음 테스트 영상이에요.' : '640 × 400 픽셀의 테스트 그림이 들어 있어요.';
  $('paper-wrap').hidden = format === 'mp4';
  $('sample-video').hidden = format !== 'mp4';
  if (format !== 'mp4') $('sample-video').pause();
  $('paper-image').hidden = !['png', 'jpg'].includes(format);
  $('paper-lines').hidden = ['png', 'jpg'].includes(format);
  if (['png', 'jpg'].includes(format)) $('paper-image').src = './assets/sample.' + format;
  $('size-error').hidden = true;
  $('size').removeAttribute('aria-invalid');
  document.querySelectorAll('[data-size]').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.unit === $('unit').value && Number(button.dataset.size) === Number($('size').value)));
  });
  try {
    const selected = options();
    if (selected.bytes > DOWNLOAD_LIMIT && !canStream) throw new Error('이 브라우저에서는 최대 128 MB까지 다운로드할 수 있어요. 더 큰 파일은 대용량 저장을 지원하는 데스크톱 Chrome·Edge에서 열어 주세요.');
    $('preview-size').textContent = Number($('size').value).toLocaleString('ko-KR', { maximumFractionDigits: 12 });
    $('preview-size').parentElement.classList.toggle('compact', $('preview-size').textContent.length > 4);
    $('preview-unit').textContent = $('unit').value;
    $('preview-name').textContent = selected.filename;
    $('filename').placeholder = `dummy-${Number($('size').value)}${$('unit').value.toLowerCase()}`;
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
  if ($('sample-video').src.startsWith('blob:')) $('sample-video').src = 'assets/sample.mp4';
  $('retry').hidden = true;
  $('retry').removeAttribute('href');
  if (downloadUrl) URL.revokeObjectURL(downloadUrl);
  downloadUrl = null;
}

form.addEventListener('input', () => { clearDownload(); $('result').hidden = true; $('progress-area').hidden = true; update(); });
form.addEventListener('change', update);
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
window.addEventListener('pagehide', clearDownload);
$('support-note').textContent = canStream ? '현재 브라우저에서 대용량 저장 기능이 감지됐어요. 저장 권한과 실행 환경에 따라 사용이 제한될 수 있어요.' : '현재 브라우저에서는 일반 다운로드(최대 128 MB)를 사용할 수 있어요.';
update();
Promise.all(['png', 'jpg', 'mp4'].map(async format => {
  const response = await fetch('./assets/sample.' + format);
  if (!response.ok) throw new Error('Image unavailable');
  samples[format] = new Uint8Array(await response.arrayBuffer());
})).then(update).catch(() => { sampleLoadFailed = true; update(); });
