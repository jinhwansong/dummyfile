// Generate a separate static deployment directory. Never mutate the offline-first dist/ tree.
import { cp, mkdir, mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const source = fileURLToPath(new URL('../dist/', import.meta.url));

function replaceOnce(html, pattern, replacement) {
  const result = html.replace(pattern, replacement);
  if (result === html) throw Error('광고 템플릿을 찾지 못했습니다. dist/index.html을 확인하세요.');
  return result;
}

export function prepare(html, publisher, slot) {
  if (!/^ca-pub-[0-9]{16}$/.test(publisher)) throw Error('ca-pub-와 숫자 16자리의 게시자 ID가 필요합니다.');
  if (slot !== undefined && !/^[0-9]{1,20}$/.test(slot)) throw Error('광고 단위 ID는 숫자로 입력하세요.');
  const adsTxt = 'google.com, ' + publisher.slice(3) + ', DIRECT, f08c47fec0942fa0\n';
  const meta = '<meta name="google-adsense-account" content="' + publisher + '" />';
  const area = /<aside class="ad-space"[^>]*>[\s\S]*?<\/aside>/;
  html = replaceOnce(html, '</head>', meta + '\n  </head>');
  if (slot === undefined) return { html: replaceOnce(html, area, ''), adsTxt };

  // Keep the script policy of the default and ownership-check builds strictly self-only.
  const ads = 'https://*.googlesyndication.com https://*.doubleclick.net https://*.googleadservices.com';
  const policy = [
    "default-src 'self'",
    "script-src 'self' https://static.cloudflareinsights.com " + ads,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: " + ads + ' https://www.google.com',
    "media-src 'self' blob:",
    "connect-src 'self' https://cloudflareinsights.com " + ads + ' https://www.google.com',
    'frame-src ' + ads + ' https://*.google.com',
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');
  html = replaceOnce(html, /content="default-src [^"]+"/, 'content="' + policy + '"');
  const loader =
    '<script async crossorigin="anonymous" src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
    publisher +
    '"></script>';
  html = replaceOnce(html, '</head>', loader + '\n  </head>');
  html = replaceOnce(
    html,
    area,
    `<aside class="ad-space live" aria-label="광고">
  <span>광고</span>
  <ins class="adsbygoogle" data-ad-client="${publisher}" data-ad-slot="${slot}" data-ad-format="horizontal"></ins>
  <script src="ad-slot.js"></script>
 </aside>`,
  );
  return { html, adsTxt };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const [action, publisher, slot, ...extra] = process.argv.slice(2);
  if (
    !['verify', 'display'].includes(action) ||
    extra.length ||
    (action === 'display') !== (slot !== undefined)
  ) {
    throw Error('node scripts/adsense.mjs verify <게시자ID> 또는 display <게시자ID> <광고단위ID>');
  }
  const output = prepare(await readFile(join(source, 'index.html'), 'utf8'), publisher, slot);
  const parent = fileURLToPath(new URL('../build/', import.meta.url));
  await mkdir(parent, { recursive: true });
  const directory = await mkdtemp(join(parent, action + '-'));
  await cp(source, directory, { recursive: true });
  await writeFile(join(directory, 'index.html'), output.html);
  await writeFile(join(directory, 'ads.txt'), output.adsTxt);
  if (slot)
    await writeFile(
      join(directory, 'ad-slot.js'),
      '(window.adsbygoogle = window.adsbygoogle || []).push({});\n',
    );
  console.log('배포하지 않은 로컬 빌드', directory);
}
