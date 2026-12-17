// Generate a separate static deployment directory with Google AdSense enabled across all unified HTML pages.
import { cp, mkdir, mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const source = fileURLToPath(new URL('../dist/', import.meta.url));

function injectAdSenseIntoHtml(html, publisher, slot) {
  const meta = '<meta name="google-adsense-account" content="' + publisher + '" />';
  const area = /<aside class="ad-space"[^>]*>(?:[\s\S]*?<\/aside>|\s*<\/aside>)/g;
  if (!html.includes('</head>')) return html;
  html = html.replace('</head>', meta + '\n  </head>');
  if (slot === undefined) return html.replace(area, '');

  const ads = 'https://*.googlesyndication.com https://*.doubleclick.net https://*.googleadservices.com';
  html = html.replace(/content="default-src [^"]+"/, (match) => {
    const raw = match.slice('content="'.length, -1);
    const parts = raw.split(';').map((p) => p.trim()).filter(Boolean);
    const updated = parts.map((dir) => {
      if (dir.startsWith('script-src ')) return `${dir} ${ads}`;
      if (dir.startsWith('img-src ')) return `${dir} ${ads} https://www.google.com`;
      if (dir.startsWith('connect-src ')) return `${dir} ${ads} https://www.google.com`;
      return dir;
    });
    if (!updated.some((d) => d.startsWith('frame-src '))) {
      updated.push(`frame-src ${ads} https://*.google.com`);
    }
    return `content="${updated.join('; ')}"`;
  });

  const loader =
    '<script async crossorigin="anonymous" src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' +
    publisher +
    '"></script>';
  html = html.replace('</head>', loader + '\n  </head>');
  html = html.replace(
    area,
    `<aside class="ad-space live" aria-label="광고">
  <span>광고</span>
  <ins class="adsbygoogle" data-ad-client="${publisher}" data-ad-slot="${slot}" data-ad-format="horizontal"></ins>
  <script src="/ad-slot.js"></script>
 </aside>`,
  );
  return html;
}

export function prepare(html, publisher, slot) {
  if (!/^ca-pub-[0-9]{16}$/.test(publisher)) throw Error('ca-pub-와 숫자 16자리의 게시자 ID가 필요합니다.');
  if (slot !== undefined && !/^[0-9]{1,20}$/.test(slot)) throw Error('광고 단위 ID는 숫자로 입력하세요.');
  const adsTxt = 'google.com, ' + publisher.slice(3) + ', DIRECT, f08c47fec0942fa0\n';
  return { html: injectAdSenseIntoHtml(html, publisher, slot), adsTxt };
}

async function collectHtmlFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'assets' || entry.name === 'nuri-assets' || entry.name === 'fonts') continue;
      out.push(...(await collectHtmlFiles(full)));
    } else if (entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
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
  const probe = prepare(await readFile(join(source, 'index.html'), 'utf8'), publisher, slot);
  const parent = fileURLToPath(new URL('../build/', import.meta.url));
  await mkdir(parent, { recursive: true });
  const directory = await mkdtemp(join(parent, action + '-'));
  await cp(source, directory, { recursive: true });
  const htmlFiles = await collectHtmlFiles(directory);
  for (const file of htmlFiles) {
    const raw = await readFile(file, 'utf8');
    await writeFile(file, injectAdSenseIntoHtml(raw, publisher, slot), 'utf8');
  }
  await writeFile(join(directory, 'ads.txt'), probe.adsTxt);
  if (slot) {
    await writeFile(
      join(directory, 'ad-slot.js'),
      'for (const _ of document.querySelectorAll("ins.adsbygoogle")) (window.adsbygoogle = window.adsbygoogle || []).push({});\n',
    );
  }
  console.log(`배포하지 않은 로컬 AdSense 빌드 (${htmlFiles.length}개 HTML 반영):`, directory);
}
