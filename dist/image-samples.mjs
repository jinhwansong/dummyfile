export const IMAGE_SIZES = [
  { value: '640x400', width: 640, height: 400, label: '640 × 400 · 기본' },
  { value: '1280x800', width: 1280, height: 800, label: '1280 × 800 · 가로' },
  { value: '800x800', width: 800, height: 800, label: '800 × 800 · 정사각형' },
  { value: '800x1280', width: 800, height: 1280, label: '800 × 1280 · 세로' }
];

export function coverRect(sourceWidth, sourceHeight, targetWidth, targetHeight) {
  if (![sourceWidth, sourceHeight, targetWidth, targetHeight].every(value => Number.isSafeInteger(value) && value > 0)) {
    throw new Error('이미지 크기를 확인해 주세요.');
  }
  const scale = Math.max(targetWidth / sourceWidth, targetHeight / sourceHeight);
  const sw = targetWidth / scale;
  const sh = targetHeight / scale;
  return { sx: (sourceWidth - sw) / 2, sy: (sourceHeight - sh) / 2, sw, sh };
}

export async function renderImageSample(sourceBytes, format, resolution) {
  const size = IMAGE_SIZES.find(item => item.value === resolution);
  if (!size || !['png', 'jpg'].includes(format)) throw new Error('지원하는 이미지 형식과 크기를 선택해 주세요.');
  if (!(sourceBytes instanceof Uint8Array) || sourceBytes.length < 4 || sourceBytes[0] !== 255 || sourceBytes[1] !== 216 || sourceBytes.at(-2) !== 255 || sourceBytes.at(-1) !== 217) {
    throw new Error('원본 사진을 읽지 못했어요. 다시 시도해 주세요.');
  }
  const bitmap = await createImageBitmap(new Blob([sourceBytes], { type: 'image/jpeg' }));
  try {
    const canvas = document.createElement('canvas');
    canvas.width = size.width;
    canvas.height = size.height;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('이 브라우저에서 이미지 크기를 바꾸지 못했어요. 기본 크기를 선택해 주세요.');
    const { sx, sy, sw, sh } = coverRect(bitmap.width, bitmap.height, size.width, size.height);
    context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, size.width, size.height);
    const type = format === 'png' ? 'image/png' : 'image/jpeg';
    const blob = await new Promise((resolve, reject) => canvas.toBlob(value => {
      if (value?.type === type) resolve(value);
      else reject(new Error('이미지를 만들지 못했어요. 기본 크기를 선택해 주세요.'));
    }, type, 0.9));
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    bitmap.close();
  }
}
