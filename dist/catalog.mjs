import { SAMPLES } from './samples.mjs?v=sampledeck-14';
import { generate, OFFICE } from './core.mjs?v=sampledeck-14';

const generated = (format, label, mb, id = '', category = '문서', tag = '') => ({
  format,
  label,
  category,
  tag,
  mb,
  id,
  filename: 'dummy' + (id ? '-' + id : '') + '-' + mb + 'mb.' + format,
  thumbnail: id ? '/assets/' + (id === 'sample' ? 'sample.jpg' : id + '.thumb.jpg') : null,
  size: mb + ' MB',
});

const media = [...SAMPLES, { id: 'sample', label: '기본 패턴', category: '테스트 패턴' }].flatMap(
  ({ id, label, category }) =>
    ['jpg', 'png', 'mp4'].map((format) =>
      generated(
        format,
        label,
        format === 'mp4' || (id === 'coast' && format === 'jpg') ? 10 : 5,
        id,
        format === 'mp4' ? '동영상' : '이미지',
        category,
      ),
    ),
);

const documents = [
  ...[1, 5, 10].flatMap((mb) =>
    Object.entries(OFFICE).map(([format, { name }]) =>
      generated(
        format,
        name + ' ' + { xlsx: '통합 문서', docx: '문서', pptx: '프레젠테이션' }[format],
        mb,
        '',
        '문서',
        'office 오피스 ' + { xlsx: '엑셀 xls', docx: '워드 doc', pptx: '파워포인트 ppt' }[format],
      ),
    ),
  ),
  ...[1, 5, 10, 50].map((mb) => generated('pdf', '한 페이지 문서', mb)),
  ...[1, 5, 10].map((mb) => generated('txt', '반복 텍스트', mb)),
];
const encode = (text) => new TextEncoder().encode(text);
function fixture(filename, label, category, content) {
  const bytes = encode(content);
  return {
    filename,
    format: filename.split('.').pop(),
    label,
    category,
    content: bytes,
    size: bytes.length.toLocaleString('ko-KR') + ' B',
  };
}
const records = Array.from({ length: 20 }, (_, i) => ({
  id: i + 1,
  name: '사용자 ' + (i + 1),
  active: i % 3 !== 0,
}));
const rows = [Object.keys(records[0]), ...records.map((r) => Object.values(r))];
const files = [
  fixture('users.json', '사용자 20명', '데이터', JSON.stringify(records, null, 2)),
  fixture(
    'events.ndjson',
    '이벤트 스트림',
    '데이터',
    records.map(({ id }) => JSON.stringify({ type: 'page_view', id })).join('\n') + '\n',
  ),
  fixture(
    'users.csv',
    '사용자 목록 · BOM',
    '데이터',
    '\uFEFF' + rows.map((row) => row.join(',')).join('\r\n'),
  ),
  fixture('users.tsv', '탭 구분 데이터', '데이터', rows.map((row) => row.join('\t')).join('\n')),
  fixture(
    'quotes.csv',
    '쉼표·줄바꿈·따옴표',
    '데이터',
    'id,note\r\n1,"Seoul, Korea"\r\n2,"first line\r\nsecond line"\r\n3,"He said ""hello"""\r\n',
  ),
  fixture(
    'catalog.xml',
    '상품 카탈로그',
    '데이터',
    '<?xml version="1.0" encoding="UTF-8"?>\n<items><item id="1">커피</item><item id="2">녹차</item></items>',
  ),
  fixture(
    'settings.yaml',
    '서비스 설정 예시',
    '데이터',
    'name: sampledeck\npreview: true\nlimits:\n  rows: 100\n  bytes: 1000000\n',
  ),
  fixture(
    'requests.log',
    '요청 로그',
    '데이터',
    '2026-01-01T12:00:00Z INFO GET /items 200\n2026-01-01T12:01:30Z WARN POST /items 413\n',
  ),
  fixture('한글 파일명.txt', '한글·공백·이모지', '문서', '파일명과 인코딩 확인\n가나다 · café · 東京 · 🌊\n'),
  fixture('empty.txt', '빈 파일 · 0 B', '문서', ''),
  fixture(
    'readme.md',
    '마크다운 문서',
    '문서',
    '# 샘플 프로젝트\n\n## 체크리스트\n\n- [x] 파일 열기\n- [ ] 줄바꿈 확인\n',
  ),
  fixture(
    'hello.html',
    '정적 HTML 문서',
    '문서',
    '<!doctype html><html lang="ko"><meta charset="utf-8"><title>SampleDeck</title><h1>안녕하세요</h1><p>한글 문서 표시 테스트입니다.</p></html>',
  ),
  fixture(
    'meeting.ics',
    '일정 가져오기',
    '문서',
    'BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//SampleDeck//KO\r\nBEGIN:VEVENT\r\nUID:sample@example.com\r\nDTSTAMP:20260101T000000Z\r\nDTSTART:20270102T090000Z\r\nDTEND:20270102T093000Z\r\nSUMMARY:테스트 일정\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n',
  ),
  fixture(
    'contact.vcf',
    '연락처 가져오기',
    '문서',
    'BEGIN:VCARD\r\nVERSION:3.0\r\nFN:Sample User\r\nN:User;Sample;;;\r\nEMAIL:sample@example.com\r\nEND:VCARD\r\n',
  ),
];

const patterns = [
  ['alpha', '투명 배경', 512, 512],
  ['pixel', '투명 1픽셀', 1, 1],
  ['avatar', '프로필 원형', 256, 256],
  ['portrait', '세로형', 1080, 1920],
  ['landscape', '가로형', 1920, 1080],
  ['panorama', '파노라마', 2400, 600],
  ['banner', '상단 배너', 1200, 300],
  ['square', '정사각형', 1024, 1024],
  ['odd', '홀수 해상도', 641, 401],
  ['wide', '울트라와이드', 1680, 720],
  ['retina', '고해상도', 2560, 1440],
  ['icon', '투명 아이콘', 64, 64],
];
function patternSource(id, w, h) {
  const art = {
    pixel: '',
    alpha:
      '<circle cx="213" cy="256" r="164" fill="#4080ff" fill-opacity=".75"/><circle cx="324" cy="256" r="130" fill="#ffae54" fill-opacity=".68"/>',
    avatar:
      '<circle cx="128" cy="128" r="128" fill="#254c89"/><circle cx="128" cy="92" r="46" fill="#96d1ff"/><path d="M46 201 Q128 99 210 201 A110 110 0 0 1 46 201" fill="#96d1ff"/>',
    icon: '<path d="M2 37 32 52 62 37v10L32 62 2 47z" fill="#346cf0"/><path d="M2 22 32 7 62 22 32 37z" fill="#79aeff"/>',
  };
  // A centered target, corner marks and a size label expose unintended cropping.
  const size = Math.min(w, h);
  const body =
    art[id] ??
    `<rect width="100%" height="100%" fill="#14233f"/><g stroke="#6baaff" stroke-width="${size / 100}" fill="none"><rect x="5%" y="5%" width="90%" height="90%"/><circle cx="50%" cy="50%" r="${size * 0.37}"/><path d="M0 0L${w} ${h}M0 ${h}L${w} 0" opacity=".4"/></g><rect x="15%" y="42%" width="70%" height="16%" fill="#14233f"/><text x="50%" y="53%" text-anchor="middle" font-family="monospace" font-size="${size / 12}" fill="white">${w} × ${h}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
}
const images = patterns.flatMap(([id, label, w, h]) => {
  const svg = patternSource(id, w, h);
  return ['png', 'svg', 'webp'].map((format) => ({
    label,
    category: '이미지',
    tag: '테스트 패턴',
    format,
    svg,
    w,
    h,
    size: w + '×' + h,
    filename: id + '-' + w + 'x' + h + '.' + format,
    thumbnail: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
  }));
});
const sounds = [0, 440, 880].map((hz) => ({
  category: '오디오',
  format: 'wav',
  hz,
  label: hz ? hz + ' Hz 사인파' : '무음',
  size: '2초',
  filename: hz ? hz + 'hz.wav' : 'silent.wav',
}));

export const catalog = [...media, ...documents, ...images, ...files, ...sounds];

function wav(hz) {
  const rate = 44100,
    count = rate * 2;
  const bytes = new Uint8Array(44 + count * 2),
    view = new DataView(bytes.buffer);
  bytes.set(encode('RIFF'), 0);
  bytes.set(encode('WAVEfmt '), 8);
  bytes.set(encode('data'), 36);
  for (const [offset, n] of [
    [4, bytes.length - 8],
    [16, 16],
    [24, rate],
    [28, rate * 2],
    [40, count * 2],
  ])
    view.setUint32(offset, n, true);
  for (const [offset, n] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    view.setUint16(offset, n, true);
  for (let i = 0; i < count; i++)
    view.setInt16(44 + i * 2, 4000 * Math.sin((2 * Math.PI * hz * i) / rate), true);
  return bytes;
}
async function raster(row) {
  const source = new Image();
  source.src = row.thumbnail;
  await source.decode();
  const canvas = document.createElement('canvas');
  canvas.width = row.w;
  canvas.height = row.h;
  canvas.getContext('2d').drawImage(source, 0, 0);
  const mime = 'image/' + row.format;
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, mime, 0.95));
  if (blob?.type !== mime)
    throw Error('이 브라우저에서 해당 형식을 저장할 수 없어요. 다른 형식을 선택하세요.');
  return blob;
}
export async function createSample(row) {
  if (row.svg) return row.format === 'svg' ? new Blob([row.svg], { type: 'image/svg+xml' }) : raster(row);
  if (row.content) return new Blob([row.content]);
  if (row.format === 'wav') return new Blob([wav(row.hz)], { type: 'audio/wav' });
  const parts = [];
  let templateBytes;
  if (row.id) {
    let response;
    try {
      const fetchInit = typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function' ? { signal: AbortSignal.timeout(15000) } : undefined;
      response = await fetch('/assets/' + row.id + '.' + row.format, fetchInit);
    } catch {
      throw Error('샘플을 불러오지 못했어요. 네트워크 상태를 확인하고 다시 시도해 주세요.');
    }
    if (!response.ok) throw Error('샘플을 불러오지 못했어요. 다시 시도해 주세요.');
    templateBytes = new Uint8Array(await response.arrayBuffer());
  }
  await generate({
    format: row.format,
    bytes: row.mb * 1000000,
    mode: 'repeat',
    templateBytes,
    write: (x) => parts.push(x),
  });
  return new Blob(parts, { type: OFFICE[row.format]?.mime || '' });
}
