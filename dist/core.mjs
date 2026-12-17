import { officeLayout } from './office.mjs?v=sampledeck-10';
import { writeZip } from './zip.mjs?v=sampledeck-10';

export const MAX_BYTES = 5_000_000_000;
export const DOWNLOAD_LIMIT = 128_000_000;
export const CHUNK_SIZE = 1024 * 1024;
const units = { B: 1n, KB: 1000n, MiB: 1048576n, MB: 1000000n, GB: 1000000000n };
const sentence = new TextEncoder().encode('Dummy file for upload testing.\n');
export const OFFICE = {
  xlsx: {name:'Excel', mime:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'},
  docx: {name:'Word', mime:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'},
  pptx: {name:'PowerPoint', mime:'application/vnd.openxmlformats-officedocument.presentationml.presentation'},
};
export const FORMATS = ['jpg', 'png', 'pdf', 'mp4', 'txt', ...Object.keys(OFFICE)];
const encode = text => new TextEncoder().encode(text);

export function parseSize(value, unit) {
  const raw = String(value).trim();
  if (!/^\d+(?:\.\d+)?$/.test(raw) || raw.length > 32 || !Object.hasOwn(units, unit)) {
    throw new Error('크기를 숫자로 입력해 주세요. 예: 10 또는 1.5');
  }
  const [whole, fraction = ''] = raw.split('.');
  const divisor = 10n ** BigInt(fraction.length);
  const numerator = BigInt(whole + fraction) * units[unit];
  if (numerator % divisor !== 0n) throw new Error('파일 크기는 1바이트 단위로 지정해 주세요.');
  const bytes = numerator / divisor;
  if (bytes < 1n || bytes > BigInt(MAX_BYTES)) throw new Error('1바이트부터 5GB까지 만들 수 있어요.');
  return Number(bytes);
}

export function makeFilename(value, format) {
  if (!FORMATS.includes(format)) throw new Error('지원하지 않는 파일 형식이에요.');
  let base = String(value).replace(/\.(pdf|png|jpe?g|mp4|txt|xlsx|docx|pptx)$/i, '').replace(/[<>:"/\\|?*\x00-\x1f\x7f]/g, '-').replace(/^\.+/, '').trim().replace(/[. ]+$/, '').slice(0, 80).replace(/[. ]+$/, '');
  if (!base) base = 'dummy';
  if (/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(base)) base = '_' + base;
  return `${base}.${format}`;
}

export function makeChunk(length, format, mode, offset = 0) {
  if (!Number.isInteger(length) || length < 1 || length > CHUNK_SIZE || !['bin', 'txt'].includes(format) || !['repeat', 'random'].includes(mode) || !Number.isSafeInteger(offset) || offset < 0) {
    throw new Error('올바르지 않은 파일 생성 설정이에요.');
  }
  const chunk = new Uint8Array(length);
  if (mode === 'random') {
    for (let start = 0; start < length; start += 65536) crypto.getRandomValues(chunk.subarray(start, Math.min(start + 65536, length)));
    if (format === 'txt') for (let i = 0; i < length; i++) chunk[i] = 32 + chunk[i] % 95;
  } else if (format === 'txt') {
    for (let i = 0; i < length; i++) chunk[i] = sentence[(offset + i) % sentence.length];
  }
  return chunk;
}

function pdfLayout(bytes) {
  const contents = 'q\n0.93 0.95 0.99 rg\n0 0 595 842 re f\n0.13 0.34 0.84 rg\n44 654 507 6 re f\nBT /F1 38 Tf 44 710 Td (DUMMY FILE) Tj ET\n0.09 0.17 0.27 rg\nBT /F1 16 Tf 44 610 Td (File upload test document) Tj ET\nBT /F1 12 Tf 44 578 Td (' + bytes.toLocaleString('en-US').padStart(17, ' ') + ' bytes) Tj ET\nBT /F1 11 Tf 44 520 Td (Generated locally in your browser.) Tj ET\nBT /F1 11 Tf 44 498 Td (One page. No personal data. No AI generation.) Tj ET\nQ\n';
  let text = '%PDF-1.7\n%âãÏÓ\n';
  const offsets = [0];
  for (const body of ['<< /Type /Catalog /Pages 2 0 R /DummyData 6 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', `<< /Length ${encode(contents).length} >>\nstream\n${contents}endstream`]) {
    offsets.push(encode(text).length);
    text += `${offsets.length - 1} 0 obj\n${body}\nendobj\n`;
  }
  offsets.push(encode(text).length);
  const lead = text + '6 0 obj\n<< /Length ';
  const prefixLength = encode(lead + '          ' + ' >>\nstream\n').length;
  const endObject = '\nendstream\nendobj\n';
  const xref = 'xref\n0 7\n0000000000 65535 f \n' + offsets.slice(1).map(n => `${String(n).padStart(10, '0')} 00000 n \n`).join('');
  const footer = xref + 'trailer\n<< /Size 7 /Root 1 0 R >>\nstartxref\n';
  const suffixLength = encode(endObject + footer + '          ' + '\n%%EOF\n').length;
  const remaining = bytes - prefixLength - suffixLength;
  const prefix = encode(lead + String(Math.max(0, remaining)).padStart(10, ' ') + ' >>\nstream\n');
  const xrefOffset = prefixLength + Math.max(0, remaining) + encode(endObject).length;
  const suffix = encode(endObject + footer + String(xrefOffset).padStart(10, ' ') + '\n%%EOF\n');
  return { prefix, suffix, remaining, minimum: prefixLength + suffixLength };
}

export function fileLayout(bytes, format, templateBytes) {
  if (!FORMATS.includes(format)) throw new Error('지원하지 않는 파일 형식이에요.');
  let layout;
  if (format === 'pdf') layout = pdfLayout(bytes);
  else if (Object.hasOwn(OFFICE, format)) layout = officeLayout(format, bytes);
  else if (format === 'txt') layout = { prefix: new Uint8Array(), suffix: new Uint8Array(), remaining: bytes, minimum: 1 };
  else {
    if (!(templateBytes instanceof Uint8Array)) throw new Error('테스트 파일을 준비하고 있어요. 잠시 후 다시 시도해 주세요.');
    if (format === 'png') {
      if (templateBytes[0] !== 137 || String.fromCharCode(...templateBytes.subarray(1, 4)) !== 'PNG' || String.fromCharCode(...templateBytes.subarray(-8, -4)) !== 'IEND') throw new Error('PNG 테스트 이미지를 읽지 못했어요. 새로고침해 주세요.');
      layout = { prefix: templateBytes.subarray(0, -12), suffix: templateBytes.subarray(-12), remaining: bytes - templateBytes.length, minimum: templateBytes.length + 12 };
    } else if (format === 'mp4') {
      if (String.fromCharCode(...templateBytes.subarray(4, 8)) !== 'ftyp') throw new Error('MP4 테스트 영상을 읽지 못했어요. 새로고침해 주세요.');
      layout = { prefix: templateBytes, suffix: new Uint8Array(), remaining: bytes - templateBytes.length, minimum: templateBytes.length + 8 };
    } else {
      if (templateBytes[0] !== 255 || templateBytes[1] !== 216 || templateBytes.at(-2) !== 255 || templateBytes.at(-1) !== 217) throw new Error('JPG 테스트 이미지를 읽지 못했어요. 새로고침해 주세요.');
      const insert = templateBytes[2] === 255 && templateBytes[3] === 224 ? 4 + (templateBytes[4] << 8 | templateBytes[5]) : 2;
      layout = { prefix: templateBytes.subarray(0, insert), suffix: templateBytes.subarray(insert), remaining: bytes - templateBytes.length, minimum: templateBytes.length + 4 };
    }
  }
  if (bytes < layout.minimum) throw new Error(`${format.toUpperCase()}는 최소 ${layout.minimum.toLocaleString('ko-KR')}바이트가 필요해요. 더 큰 용량을 선택해 주세요.`);
  return layout;
}

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  let crc = n;
  for (let i = 0; i < 8; i++) crc = crc & 1 ? 0xedb88320 ^ crc >>> 1 : crc >>> 1;
  return crc >>> 0;
});

function blockLength(remaining, maximum, overhead) {
  let length = Math.min(remaining, maximum);
  if (remaining > length && remaining - length < overhead) length -= overhead - (remaining - length);
  return length;
}

function imagePadding(length, format, mode) {
  const data = new Uint8Array(length);
  const view = new DataView(data.buffer);
  if (format === 'mp4') {
    view.setUint32(0, length);
    data.set([102, 114, 101, 101], 4);
    if (length > 8) data.set(makeChunk(length - 8, 'bin', mode), 8);
  } else if (format === 'png') {
    view.setUint32(0, length - 12);
    data.set([110, 112, 65, 68], 4); // Private ancillary chunk; keep all padding before IEND.
    if (length > 12) data.set(makeChunk(length - 12, 'bin', mode), 8);
    let crc = 0xffffffff;
    for (let i = 4; i < length - 4; i++) crc = crcTable[(crc ^ data[i]) & 255] ^ crc >>> 8;
    view.setUint32(length - 4, (crc ^ 0xffffffff) >>> 0);
  } else {
    for (let start = 0; start < length;) {
      const segment = blockLength(length - start, 65537, 4);
      data.set([255, 254], start);
      view.setUint16(start + 2, segment - 2);
      if (segment > 4) data.set(makeChunk(segment - 4, 'bin', mode), start + 4);
      start += segment;
    }
  }
  return data;
}

export async function generate({ bytes, format, mode, templateBytes, write, signal, onProgress = () => {} }) {
  if (!Number.isSafeInteger(bytes) || bytes < 1 || bytes > MAX_BYTES || !FORMATS.includes(format) || !['repeat', 'random'].includes(mode) || typeof write !== 'function') {
    throw new Error('올바르지 않은 파일 생성 설정이에요.');
  }
  const { prefix, suffix, remaining, entries } = fileLayout(bytes, format, templateBytes);
  if (entries) {
    return writeZip(entries, {write, signal, onProgress}, async (part, emit) => {
      if (part.data) return emit(part.data);
      for (let left = part.bytes; left > 0; left -= CHUNK_SIZE) {
        signal?.throwIfAborted();
        await emit(makeChunk(Math.min(left, CHUNK_SIZE), 'bin', mode));
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    });
  }
  let written = 0;
  const emit = async chunk => {
    signal?.throwIfAborted();
    if (!chunk.length) return;
    await write(chunk);
    written += chunk.length;
    signal?.throwIfAborted();
    onProgress(written);
    await new Promise(resolve => setTimeout(resolve, 0));
  };
  await emit(prefix);
  for (let left = remaining; left > 0;) {
    const overhead = { png: 12, jpg: 4, mp4: 8 }[format];
    const length = overhead ? blockLength(left, CHUNK_SIZE, overhead) : Math.min(CHUNK_SIZE, left);
    const chunk = overhead ? imagePadding(length, format, mode) : makeChunk(length, format === 'txt' ? 'txt' : 'bin', mode, remaining - left);
    await emit(chunk);
    left -= length;
  }
  await emit(suffix);
}
