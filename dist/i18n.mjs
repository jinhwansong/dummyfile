const LANG_KEY = 'sampledeck-lang';

function normalizeLocale(value) {
  if (typeof value !== 'string') return null;
  const lower = value.trim().toLowerCase();
  if (lower === 'ko' || lower.startsWith('ko-')) return 'ko';
  if (lower === 'en' || lower.startsWith('en-')) return 'en';
  return null;
}

export function detectLocale({ search = '', stored = null, country = '', languages = [], timeZone = '' } = {}) {
  const fromQuery = normalizeLocale(new URLSearchParams(search).get('lang'));
  if (fromQuery) return fromQuery;

  const fromStorage = normalizeLocale(stored);
  if (fromStorage) return fromStorage;

  const code = String(country || '').trim().toUpperCase();
  if (/^[A-Z]{2}$/.test(code) && code !== 'XX') {
    return code === 'KR' ? 'ko' : 'en';
  }

  if (String(timeZone || '').trim() === 'Asia/Seoul') return 'ko';
  const primary = Array.isArray(languages) ? languages[0] : languages;
  if (normalizeLocale(primary) === 'ko') return 'ko';

  return 'en';
}

function browserLocale() {
  if (typeof document === 'undefined' || typeof window === 'undefined') return 'ko';
  const fixed = normalizeLocale(document.documentElement.dataset.fixedLang || '');
  if (fixed) return fixed;
  let stored = null;
  try {
    stored = localStorage.getItem(LANG_KEY);
  } catch {}
  let timeZone = '';
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || '';
  } catch {}
  const languages = navigator.languages?.length ? navigator.languages : [navigator.language || ''];
  return detectLocale({
    search: location.search,
    stored,
    country: document.documentElement.dataset.country || '',
    languages,
    timeZone,
  });
}

let currentLocale = browserLocale();
const listeners = new Set();

export const getLocale = () => currentLocale;
export const isEnglish = () => currentLocale === 'en';
export const t = (ko, en) => (currentLocale === 'en' ? en : ko);
export const onLocaleChange = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};

export function formatNumber(value, options) {
  return Number(value).toLocaleString(isEnglish() ? 'en-US' : 'ko-KR', options);
}

const categoryMap = {
  전체: 'All',
  이미지: 'Images',
  '실사 사진': 'Real Photos',
  동영상: 'Video',
  문서: 'Documents',
  데이터: 'Data',
  오디오: 'Audio',
  자연: 'Nature',
  사물: 'Objects',
  공간: 'Places',
  인물: 'People',
  동물: 'Animals',
  '미술 작품': 'Artworks',
  '테스트 패턴': 'Test Patterns',
};

export function categoryLabel(category) {
  return isEnglish() ? (categoryMap[category] ?? category) : category;
}

const sampleLabelMap = {
  basic: 'Basic Pattern',
  sample: 'Basic Pattern',
};

export function sampleLabel(sample) {
  if (!isEnglish()) return sample.label;
  if (Object.hasOwn(sampleLabelMap, sample.id)) return sampleLabelMap[sample.id];
  return String(sample.id || sample.label)
    .replace(/^(?:real|met)-/, '')
    .split('-')
    .filter(Boolean)
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(' ');
}

const catalogLabelMap = {
  '기본 패턴': 'Basic Pattern',
  'Excel 통합 문서': 'Excel Workbook',
  'Word 문서': 'Word Document',
  'PowerPoint 프레젠테이션': 'PowerPoint Presentation',
  '한 페이지 문서': 'One-page Document',
  '반복 텍스트': 'Repeating Text',
  '사용자 20명': '20 Users',
  '이벤트 스트림': 'Event Stream',
  '사용자 목록 · BOM': 'User List · BOM',
  '탭 구분 데이터': 'Tab-separated Data',
  '쉼표·줄바꿈·따옴표': 'Commas, Newlines & Quotes',
  '상품 카탈로그': 'Product Catalog',
  '서비스 설정 예시': 'Service Config Sample',
  '요청 로그': 'Request Log',
  '한글·공백·이모지': 'Korean, Spaces & Emoji',
  '빈 파일 · 0 B': 'Empty File · 0 B',
  '마크다운 문서': 'Markdown Document',
  '정적 HTML 문서': 'Static HTML Document',
  '일정 가져오기': 'Calendar Event',
  '연락처 가져오기': 'Contact Card',
  '투명 배경': 'Transparent Background',
  '투명 1픽셀': '1px Transparent',
  '프로필 원형': 'Profile Circle',
  세로형: 'Portrait',
  가로형: 'Landscape',
  파노라마: 'Panorama',
  '상단 배너': 'Top Banner',
  정사각형: 'Square',
  '홀수 해상도': 'Odd Dimensions',
  울트라와이드: 'Ultrawide',
  고해상도: 'High-DPI',
  '투명 아이콘': 'Transparent Icon',
  무음: 'Silence',
};

export function catalogLabel(row) {
  if (!isEnglish()) return row.label;
  if (row.id) return sampleLabel(row);
  if (Object.hasOwn(catalogLabelMap, row.label)) return catalogLabelMap[row.label];
  const sine = /^(\d+)\s*Hz 사인파$/.exec(row.label);
  if (sine) return `${sine[1]} Hz Sine Wave`;
  return row.label;
}

export function catalogSize(size) {
  if (!isEnglish()) return size;
  return size === '2초' ? '2 sec' : size;
}

const dataTypeMap = {
  seq: 'Sequence',
  uuid: 'UUID v4',
  kr_name: 'Korean Name',
  en_name: 'English Name',
  email: 'Email',
  phone: 'Phone Number',
  int: 'Integer Range',
  float: 'Decimal Range',
  enum: 'Enum Choices',
  date: 'Date',
  datetime: 'Date + Time (ISO)',
  bool: 'Boolean',
  pattern: 'Pattern String',
};

export function dataTypeLabel(type) {
  return isEnglish() ? (dataTypeMap[type.id] ?? type.label) : type.label;
}

const imageSizeLabelMap = {
  '640x400': '640 × 400 · Default',
  '1280x800': '1280 × 800 · Landscape',
  '800x800': '800 × 800 · Square',
  '800x1280': '800 × 1280 · Portrait',
};

export function imageSizeLabel(size) {
  return isEnglish() ? (imageSizeLabelMap[size.value] ?? size.label) : size.label;
}

const exactErrors = {
  '크기를 숫자로 입력해 주세요. 예: 10 또는 1.5': 'Enter a numeric size, e.g. 10 or 1.5.',
  '파일 크기는 1바이트 단위로 지정해 주세요.': 'File size must be a whole number of bytes.',
  '1바이트부터 5GB까지 만들 수 있어요.': 'Supported size range is 1 byte to 5 GB.',
  '지원하지 않는 파일 형식이에요.': 'Unsupported file format.',
  '올바르지 않은 파일 생성 설정이에요.': 'Invalid file generation settings.',
  '테스트 파일을 준비하고 있어요. 잠시 후 다시 시도해 주세요.': 'Preparing test template. Please try again shortly.',
  'PNG 테스트 이미지를 읽지 못했어요. 새로고침해 주세요.': 'Could not read PNG template. Please refresh.',
  'MP4 테스트 영상을 읽지 못했어요. 새로고침해 주세요.': 'Could not read MP4 template. Please refresh.',
  'JPG 테스트 이미지를 읽지 못했어요. 새로고침해 주세요.': 'Could not read JPG template. Please refresh.',
  '정수 범위를 작은 값..큰 값으로 입력하세요.': 'Enter an integer range as min..max.',
  '최소..최대 또는 최소..최대,자릿수(0~6)로 입력하세요.': 'Enter min..max or min..max,decimals (0–6).',
  '시작일과 종료일을 YYYY-MM-DD..YYYY-MM-DD 형식으로 입력하세요.': 'Enter dates as YYYY-MM-DD..YYYY-MM-DD.',
  '참 비율은 0~100 사이의 숫자로 입력하세요.': 'Enter true percentage between 0 and 100.',
  '선택지를 하나 이상 입력하고 쉼표로 구분하세요.': 'Enter at least one choice separated by commas.',
  'example.com 형식으로 도메인을 입력하세요.': 'Enter a valid domain like example.com.',
  '전화번호 앞자리는 숫자와 하이픈으로 2~6자 입력하세요.': 'Enter 2–6 digits/hyphens for phone prefix.',
  '일련번호는 정수 또는 숫자로 끝나는 값으로 입력하세요.': 'Enter an integer or a prefix ending in digits.',
  '이미지 크기를 확인해 주세요.': 'Check the image dimensions.',
  '지원하는 이미지 형식과 크기를 선택해 주세요.': 'Select a supported image format and resolution.',
  '원본 사진을 읽지 못했어요. 다시 시도해 주세요.': 'Could not read the source photo. Please try again.',
  '이 브라우저에서 이미지 크기를 바꾸지 못했어요. 기본 크기를 선택해 주세요.': 'Cannot resize image in this browser. Choose the default resolution.',
  '이미지를 만들지 못했어요. 기본 크기를 선택해 주세요.': 'Could not encode image. Choose the default resolution.',
  '이 브라우저에서 해당 형식을 저장할 수 없어요. 다른 형식을 선택하세요.': 'This browser cannot export that format. Choose another format.',
  '샘플을 불러오지 못했어요. 네트워크 상태를 확인하고 다시 시도해 주세요.': 'Failed to load sample. Check your connection and try again.',
  '샘플을 불러오지 못했어요. 다시 시도해 주세요.': 'Failed to load sample. Please try again.',
};

export function translateError(message) {
  if (!isEnglish() || !message) return message;
  const text = String(message);
  if (Object.hasOwn(exactErrors, text)) return exactErrors[text];
  const minMatch = /^([A-Z0-9]+)는 최소 ([\d,]+)바이트가 필요해요\. 더 큰 용량을 선택해 주세요\.$/.exec(text);
  if (minMatch) return `${minMatch[1]} requires at least ${minMatch[2]} bytes. Choose a larger size.`;
  return text;
}

function setTextKeepFirstChild(el, text) {
  if (!el) return;
  const first = el.firstElementChild;
  if (!first) {
    el.textContent = text;
    return;
  }
  el.replaceChildren(first, document.createTextNode(text));
}

function setLabelLeadText(labelEl, text) {
  if (!labelEl) return;
  const first = labelEl.firstChild;
  if (first && first.nodeType === Node.TEXT_NODE) first.nodeValue = text;
  else labelEl.prepend(document.createTextNode(text));
}

export function applyStaticLocale(doc = document) {
  if (!doc) return;
  const $ = (s) => doc.querySelector(s);
  doc.documentElement.lang = currentLocale;

  if (!doc.documentElement.dataset.fixedLang) {
    doc.title = t(
      'SampleDeck 샘플덱 — 더미 파일·문구·테스트 데이터 생성기',
      'SampleDeck — Dummy File, Text & Test Data Generator',
    );
    const desc = $('meta[name="description"]');
    if (desc) {
      desc.content = t(
        '업로드 테스트용 파일을 원하는 바이트 수로 만들고, 샘플 이미지·문서·영상·데이터를 내려받으세요. 한국어 더미 문구와 CSV, JSON 테스트 데이터도 브라우저에서 생성합니다.',
        'Generate exact-byte dummy files for upload testing, download real sample media and Office docs, and create custom CSV/JSON/SQL test datasets locally in your browser.',
      );
    }
  }

  const skip = $('.skip-link');
  if (skip) skip.textContent = t('본문으로 이동', 'Skip to content');
  $('a.brand')?.setAttribute('aria-label', t('SampleDeck 홈', 'SampleDeck Home'));
  $('.site-header nav')?.setAttribute('aria-label', t('도구', 'Tools'));

  const setTabLabel = (el, text) => {
    if (!el) return;
    if (el.firstElementChild) setTextKeepFirstChild(el, text);
    else el.textContent = text;
  };
  setTabLabel($('[data-page="file"]'), t('더미 파일', 'Dummy File'));
  setTabLabel($('[data-page="text"]'), t('더미 문구', 'Dummy Text'));
  setTabLabel($('[data-page="data"]'), t('테스트 데이터', 'Test Data'));
  setTabLabel($('[data-page="list"]'), t('576 샘플', '576 Samples'));

  const findBtn = $('#find');
  if (findBtn) {
    findBtn.setAttribute('aria-label', t('도구 검색 및 빠른 설정', 'Search tools & quick actions'));
    const span = findBtn.querySelector('span');
    if (span) span.textContent = t('검색', 'Search');
  }
  const langBtn = $('#lang');
  if (langBtn) {
    langBtn.setAttribute('aria-label', t('English', '한국어'));
    langBtn.setAttribute('title', t('Switch to English', '한국어로 전환'));
    const span = langBtn.querySelector('span');
    if (span) span.textContent = t('EN', '한국어');
  }
  const supportBtn = $('#support');
  if (supportBtn) {
    supportBtn.setAttribute('aria-label', t('개발자 후원하기', 'Support Developer'));
    const span = supportBtn.querySelector('span');
    if (span) span.textContent = t('개발자 후원하기', 'Support');
  }

  // File generator
  $('#settings')?.setAttribute('aria-label', t('더미파일 생성기', 'Dummy file generator'));
  const workH1 = $('.work-head h2');
  if (workH1) workH1.textContent = t('테스트 파일 생성기', 'Dummy File Generator');
  setTextKeepFirstChild($('.work-head .local'), t('브라우저에서만 생성', '100% browser-local'));

  const taskSelect = $('#task');
  if (taskSelect) {
    taskSelect.setAttribute('aria-label', t('생성 방식', 'Generation mode'));
    if (taskSelect.options[0]) taskSelect.options[0].textContent = t('파일 하나', 'Single file');
    if (taskSelect.options[1]) taskSelect.options[1].textContent = t('용량 제한 전후 3개', 'Boundary (±1 B)');
    if (taskSelect.options[2]) taskSelect.options[2].textContent = t('테스트 파일 여러 개 만들기', 'Create multiple test files');
  }
  $('#modes')?.setAttribute('aria-label', t('생성 방식', 'Generation mode'));
  const modeLabels = {
    single: t('파일 하나', 'Single file'),
    boundary: t('용량 제한 전후 3개', 'Boundary (±1 B)'),
    batch: t('테스트 파일 여러 개 만들기', 'Create multiple test files'),
  };
  for (const [mode, label] of Object.entries(modeLabels)) {
    const btn = $(`[data-mode="${mode}"]`);
    if (btn) btn.textContent = label;
  }

  const specH2 = $('#generator > h2.sr-only');
  if (specH2) specH2.textContent = t('파일 사양', 'File specification');
  const fmtLegend = $('#format-field legend');
  if (fmtLegend) fmtLegend.textContent = t('파일 형식', 'File format');
  const batchLegend = $('#batch-fields legend');
  if (batchLegend) batchLegend.textContent = t('형식별 개수', 'Files per format');
  const namingLabel = $('label[for="naming"]');
  if (namingLabel) namingLabel.textContent = t('묶음 파일 이름', 'Batch naming');
  const namingSel = $('#naming');
  if (namingSel) {
    if (namingSel.options[0]) namingSel.options[0].textContent = t('형식마다 같은 기본 이름', 'Same base name per format');
    if (namingSel.options[1]) namingSel.options[1].textContent = t('한글과 공백 포함', 'With Korean & spaces');
  }

  const sizeLabel = $('label[for="size"]');
  if (sizeLabel) sizeLabel.textContent = t('파일 크기 숫자', 'File size number');
  const unitLabel = $('label[for="unit"]');
  if (unitLabel) unitLabel.textContent = t('크기 단위', 'Size unit');
  $('.presets')?.setAttribute('aria-label', t('자주 쓰는 파일 크기', 'Common file sizes'));

  const imgLoading = $('#image-loading');
  if (imgLoading) imgLoading.textContent = t('이미지를 준비하고 있어요.', 'Preparing image…');
  $('#zoom')?.setAttribute('aria-label', t('선택한 이미지 크게 보기', 'Enlarge selected image'));
  const changePhoto = $('.change-photo');
  if (changePhoto) changePhoto.innerHTML = `${t('샘플 변경', 'Change')} <span aria-hidden="true">→</span>`;
  $('#sample-prev')?.setAttribute('aria-label', t('이전 샘플', 'Previous sample'));
  $('#sample-next')?.setAttribute('aria-label', t('다음 샘플', 'Next sample'));
  const imgSizeLabel = $('label[for="image-size"]');
  if (imgSizeLabel) imgSizeLabel.textContent = t('해상도', 'Resolution');
  $('#image-size')?.setAttribute('aria-label', t('이미지 해상도', 'Image resolution'));

  setTextKeepFirstChild($('.advanced-settings .disclosure-title'), t('파일 이름과 데이터 설정', 'Filename & fill options'));
  const modeLegend = $('.advanced-settings fieldset legend');
  if (modeLegend) modeLegend.textContent = t('용량을 채울 데이터', 'Padding data');
  const repeatSpan = $('input[name="mode"][value="repeat"] + span');
  if (repeatSpan) repeatSpan.textContent = t('반복 데이터', 'Repeating bytes');
  const randomSpan = $('input[name="mode"][value="random"] + span');
  if (randomSpan) randomSpan.textContent = t('무작위 데이터', 'Random bytes');
  const fnLabel = $('label[for="filename"]');
  if (fnLabel) fnLabel.innerHTML = `${t('파일 이름', 'Filename')} <span>${t('선택', 'optional')}</span>`;
  const fnHelp = $('#filename-help');
  if (fnHelp) fnHelp.textContent = t('비워두면 샘플과 용량에 맞춰 이름을 붙여요.', 'Leave blank to auto-name from sample and size.');

  $('aside.preview')?.setAttribute('aria-label', t('생성할 파일 미리보기', 'File output preview'));
  const previewH2 = $('.preview-top h2');
  if (previewH2) previewH2.textContent = t('출력 사양', 'Output Spec');
  const copySpec = $('#copySpec');
  if (copySpec) copySpec.textContent = t('JSON 복사', 'Copy JSON');
  $('#code')?.setAttribute('aria-label', t('출력 사양 JSON', 'Output spec JSON'));

  const pickerH2 = $('#picker-heading');
  if (pickerH2) pickerH2.textContent = t('샘플 선택', 'Choose Sample');
  const closePicker = $('#close-picker');
  if (closePicker) closePicker.textContent = t('닫기', 'Close');
  const sampleSearch = $('#sample-search');
  if (sampleSearch) sampleSearch.placeholder = t('이름이나 분류로 검색', 'Search by name or category');
  const sampleSearchLabel = $('label[for="sample-search"]');
  if (sampleSearchLabel) sampleSearchLabel.textContent = t('샘플 검색', 'Search samples');
  const sampleCatLabel = $('label[for="sample-category"]');
  if (sampleCatLabel) sampleCatLabel.textContent = t('샘플 분류', 'Sample category');
  $('#sample-gallery')?.setAttribute('aria-label', t('샘플 목록', 'Sample list'));
  const sampleEmpty = $('#sample-empty');
  if (sampleEmpty) sampleEmpty.textContent = t('찾는 샘플이 없어요. 다른 이름이나 분류로 검색해 주세요.', 'No matching samples. Try another keyword or category.');

  const shareBtn = $('#share');
  if (shareBtn) {
    const shareText = t('설정 링크 복사', 'Copy link');
    shareBtn.title = shareText;
    shareBtn.setAttribute('aria-label', shareText);
    const span = shareBtn.querySelector('span');
    if (span) span.textContent = shareText;
  }
  const cancelBtn = $('#cancel');
  if (cancelBtn) cancelBtn.textContent = t('생성 취소', 'Cancel');
  const retryLink = $('#retry');
  if (retryLink) retryLink.textContent = t('다운로드 다시 시작', 'Download again');
  $('#share-url')?.setAttribute('aria-label', t('복사할 설정 링크', 'Shareable settings URL'));

  // Dummy Text
  const textH1 = $('#text h2');
  if (textH1) textH1.textContent = t('더미 문구 만들기', 'Dummy Text Generator');
  setLabelLeadText($('#language')?.parentElement, t('언어', 'Language'));
  setLabelLeadText($('#measure')?.parentElement, t('단위', 'Unit'));
  setLabelLeadText($('#amount')?.parentElement, t('수량', 'Count'));
  setLabelLeadText($('#prose')?.parentElement, t('생성한 문구', 'Generated text'));
  const measureSel = $('#measure');
  if (measureSel) {
    if (measureSel.options[0]) measureSel.options[0].textContent = t('문장', 'Sentences');
    if (measureSel.options[1]) measureSel.options[1].textContent = t('문단', 'Paragraphs');
    if (measureSel.options[2]) measureSel.options[2].textContent = t('글자', 'Characters');
  }
  const shuffleBtn = $('#shuffle');
  if (shuffleBtn) shuffleBtn.textContent = t('다른 문구 보기', 'Shuffle text');
  setTextKeepFirstChild($('#copy'), t('문구 복사', 'Copy text'));
  setTextKeepFirstChild($('#txtSave'), t('TXT 저장', 'Save TXT'));

  // Test Data
  const dataH1 = $('#data-title');
  if (dataH1) dataH1.textContent = t('테스트 데이터 만들기', 'Test Data Generator');
  const dataLead = $('.sheet-head p');
  if (dataLead) dataLead.textContent = t('표에서 열 이름을 선택해 데이터 타입과 옵션을 바꾸세요.', 'Click any column header to configure its type and options.');
  $('.sheet-presets')?.setAttribute('aria-label', t('데이터 구성', 'Dataset presets'));
  const presetLabels = {
    users: t('회원', 'Users'),
    orders: t('주문/결제', 'Orders'),
    products: t('상품', 'Products'),
    logs: t('API 로그', 'API Logs'),
    blank: t('직접 구성', 'Custom'),
  };
  for (const [key, label] of Object.entries(presetLabels)) {
    const btn = $(`[data-preset="${key}"]`);
    if (btn) btn.textContent = label;
  }
  const addCol = $('#add-column');
  if (addCol) addCol.textContent = t('+ 열 추가', '+ Add column');
  const newSeed = $('#new-seed');
  if (newSeed) newSeed.textContent = t('시드 재생성', 'New seed');
  $('#table')?.setAttribute('aria-label', t('데이터 미리보기', 'Data preview'));
  $('.live-sheet')?.setAttribute('aria-label', t('첫 12행 미리보기', 'First 12 rows preview'));
  $('aside.sheet-inspector')?.setAttribute('aria-label', t('데이터 설정', 'Dataset settings'));
  const inspHeads = doc.querySelectorAll('.sheet-inspector .insp-head h2');
  if (inspHeads[0]) inspHeads[0].textContent = t('열 속성', 'Column Properties');
  if (inspHeads[1]) inspHeads[1].textContent = t('데이터셋 설정', 'Dataset Settings');
  const colNameLabel = $('label[for="column-name"]');
  if (colNameLabel) colNameLabel.textContent = t('열 이름', 'Column name');
  const colTypeLabel = $('label[for="column-type"]');
  if (colTypeLabel) colTypeLabel.textContent = t('데이터 타입', 'Data type');
  const colNullLabel = $('label[for="column-null"]');
  if (colNullLabel) colNullLabel.textContent = t('빈값(null) 비율 %', 'Null rate (%)');
  $('#column-up')?.setAttribute('aria-label', t('왼쪽으로 이동', 'Move left'));
  $('#column-down')?.setAttribute('aria-label', t('오른쪽으로 이동', 'Move right'));
  const colDel = $('#column-delete');
  if (colDel) colDel.textContent = t('열 삭제', 'Delete');
  const rowsLabel = $('label[for="rows"]');
  if (rowsLabel) rowsLabel.textContent = t('행 수', 'Rows');
  const typeLabel = $('label[for="type"]');
  if (typeLabel) typeLabel.textContent = t('출력 형식', 'Format');
  const sqlTableLabel = $('label[for="sql-table"]');
  if (sqlTableLabel) sqlTableLabel.textContent = t('SQL 테이블 이름', 'SQL table name');
  const bomSpan = $('#csv-bom-field span');
  if (bomSpan) bomSpan.textContent = t('Excel용 UTF-8 BOM 포함', 'Include UTF-8 BOM (Excel)');
  const seedLabel = $('label[for="seed"]');
  if (seedLabel) seedLabel.textContent = t('시드', 'Seed');
  const dataCopy = $('#data-copy');
  if (dataCopy) dataCopy.textContent = t('전체 복사', 'Copy all');

  // Featured & Library
  const popular = $('#popular');
  if (popular) popular.textContent = t('바로 다운로드', 'Quick Downloads');
  const listH1 = $('#list h2');
  if (listH1) listH1.textContent = t('샘플 라이브러리', 'Sample Library');
  const libSearch = $('#library-search');
  if (libSearch) {
    libSearch.setAttribute('aria-label', t('샘플 검색', 'Search samples'));
    libSearch.placeholder = t('이름, 확장자, 분류 검색', 'Search by name, extension, or category');
  }
  $('#categories')?.setAttribute('aria-label', t('샘플 종류', 'Sample categories'));
  $('#file-type')?.setAttribute('aria-label', t('확장자', 'Extension'));
  const prevBtn = $('#prev');
  if (prevBtn) prevBtn.textContent = t('이전', 'Prev');
  const nextBtn = $('#next');
  if (nextBtn) nextBtn.textContent = t('다음', 'Next');

  // Footer & Dialogs
  const footerNote = $('footer span:last-child');
  if (footerNote) {
    footerNote.textContent = t(
      '입력값과 생성 파일은 브라우저에서 처리합니다.',
      'All inputs and generated files stay locally in your browser.',
    );
  }
  const enlargedClose = $('#enlarged button');
  if (enlargedClose) enlargedClose.textContent = t('닫기', 'Close');
  const sTitle = $('#s-title');
  if (sTitle) sTitle.textContent = t('개발자 후원하기', 'Support Developer');
  const donateClose = $('#donate form button');
  if (donateClose) donateClose.textContent = t('닫기', 'Close');
  $('#palette')?.setAttribute('aria-label', t('도구와 설정 검색', 'Search tools and quick actions'));
  const queryInput = $('#query');
  if (queryInput) {
    queryInput.setAttribute('aria-label', t('도구 검색 또는 빠른 설정', 'Search tools or quick actions'));
    queryInput.placeholder = t(
      '50MB PDF, 경계값 10MB, 데이터 100행 JSON',
      '50MB PDF, boundary 10MB, 100 rows JSON',
    );
  }
  const closePalette = $('#close');
  if (closePalette) closePalette.textContent = t('닫기', 'Close');
}

export function setLocale(next, { persist = true } = {}) {
  const normalized = normalizeLocale(next);
  if (!normalized) return currentLocale;
  currentLocale = normalized;
  if (persist) {
    try {
      localStorage.setItem(LANG_KEY, normalized);
    } catch {}
  }
  if (typeof document !== 'undefined') applyStaticLocale(document);
  for (const fn of listeners) fn(currentLocale);
  return currentLocale;
}
