const crcTable = Uint32Array.from({ length: 256 }, (_, index) => {
  let c = index;
  for (let bit = 0; bit < 8; bit++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  return c;
});
const encoder = new TextEncoder();
export function archiveSize(entries) {
  return 22 + entries.reduce((total, e) => total + e.bytes + 92 + 2 * encoder.encode(e.filename).length, 0);
}
// ZIP "store" entries with a descriptor allow generation directly to a writable file.
export async function writeZip(entries, { write, signal, onProgress = () => {} }, writeEntry) {
  const size = archiveSize(entries);
  if (size > 0xffffffff) throw Error('ZIP 한 개는 4 GiB 미만으로 설정해 주세요.');
  const central = [];
  let offset = 0;
  async function emit(data) {
    signal?.throwIfAborted();
    await write(data);
    offset += data.length;
    onProgress(offset, size);
  }
  function header(length, signature) {
    const bytes = new Uint8Array(length),
      view = new DataView(bytes.buffer);
    view.setUint32(0, signature, true);
    return { bytes, u16: (i, v) => view.setUint16(i, v, true), u32: (i, v) => view.setUint32(i, v, true) };
  }
  for (const item of entries) {
    const name = encoder.encode(item.filename),
      start = offset;
    const local = header(30, 0x04034b50);
    local.u16(4, 20);
    local.u16(6, 0x808);
    local.u16(12, 33);
    local.u16(26, name.length);
    await emit(local.bytes);
    await emit(name);
    let crc = 0xffffffff;
    await writeEntry(item, async (chunk) => {
      for (let i = 0; i < chunk.length; i++) crc = crcTable[(crc ^ chunk[i]) & 255] ^ (crc >>> 8);
      await emit(chunk);
    });
    crc = (crc ^ 0xffffffff) >>> 0;
    const desc = header(16, 0x08074b50);
    desc.u32(4, crc);
    desc.u32(8, item.bytes);
    desc.u32(12, item.bytes);
    await emit(desc.bytes);
    const record = header(46, 0x02014b50);
    record.u16(4, 20);
    record.u16(6, 20);
    record.u16(8, 0x808);
    record.u16(14, 33);
    record.u32(16, crc);
    record.u32(20, item.bytes);
    record.u32(24, item.bytes);
    record.u16(28, name.length);
    record.u32(42, start);
    central.push(record.bytes, name);
  }
  const directory = offset;
  for (const part of central) await emit(part);
  const end = header(22, 0x06054b50);
  end.u16(8, entries.length);
  end.u16(10, entries.length);
  end.u32(12, offset - directory);
  end.u32(16, directory);
  await emit(end.bytes);
}
