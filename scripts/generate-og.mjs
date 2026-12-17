import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const rootDir = fileURLToPath(new URL('..', import.meta.url));
const distDir = path.join(rootDir, 'dist');

// 1. Extract reusable SampleDeck Dot-Matrix template if not already saved
const templatePath = path.join(rootDir, 'templates', 'sampledeck-tool.html');
const indexPath = path.join(distDir, 'index.html');
const currentIndex = fs.readFileSync(indexPath, 'utf8');
if (currentIndex.includes('class="dot-shell"')) {
  let tpl = currentIndex
    .replaceAll('href="favicon.ico?v=sampledeck-6"', 'href="/favicon.ico?v=sampledeck-7"')
    .replaceAll('href="favicon.svg?v=sampledeck-6"', 'href="/favicon.svg?v=sampledeck-7"')
    .replaceAll('href="favicon-48x48.png?v=sampledeck-6"', 'href="/favicon-48x48.png?v=sampledeck-7"')
    .replaceAll('href="icon-192.png?v=sampledeck-6"', 'href="/icon-192.png?v=sampledeck-7"')
    .replaceAll('href="apple-touch-icon.png?v=sampledeck-6"', 'href="/apple-touch-icon.png?v=sampledeck-7"')
    .replaceAll('src="favicon.svg?v=sampledeck-6"', 'src="/favicon.svg?v=sampledeck-7"')
    .replaceAll('href="fonts/SUIT-Variable.woff2"', 'href="/fonts/SUIT-Variable.woff2"')
    .replaceAll('href="style.css?v=sampledeck-6"', 'href="/style.css?v=sampledeck-7"')
    .replaceAll('src="workspace.mjs?v=sampledeck-6"', 'src="/workspace.mjs?v=sampledeck-7"')
    .replace('<div class="deck-frame">', '<div class="deck-frame">\n    <!--HUB_BAR-->')
    .replace(
      '<button id="support" aria-label="개발자 후원하기" aria-haspopup="dialog" hidden>',
      '<a class="github-star-btn" id="github-star" href="https://github.com/jinhwansong/dummyfile" target="_blank" rel="noopener noreferrer" aria-label="GitHub 스타">★ GitHub</a>\n          <button id="support" aria-label="개발자 후원하기" aria-haspopup="dialog">',
    )
    .replace(
      '<aside class="ad-space" aria-label="광고 영역"><span>광고</span><span>광고 게재 준비 중</span></aside>',
      '<aside class="ad-space" aria-label="광고 영역" hidden><span>광고</span><span>광고 게재 준비 중</span></aside>\n    <!--TOOL_GUIDE-->',
    )
    .replace(/<footer>[\s\S]*?<\/footer>/, '<!--UNIFIED_FOOTER-->');
  fs.mkdirSync(path.dirname(templatePath), { recursive: true });
  fs.writeFileSync(templatePath, tpl, 'utf8');
  console.log('Saved templates/sampledeck-tool.html:', tpl.length, 'bytes');
}

// 2. Render crisp 1200x630 Dot-Matrix OG card PNG via local Chrome/Edge
const ogHtmlPath = path.join(rootDir, 'templates', 'og-card.html');
const ogPngPath = path.join(distDir, 'og-sampledeck.png');
const ogHtml = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; background: #0c0e11; color: #e8eef2; font-family: "Segoe UI", system-ui, sans-serif; }
  .frame {
    width: 1120px; height: 550px; margin: 40px;
    border: 2px solid #2a333c; background: #101419;
    display: flex; flex-direction: column; justify-content: space-between;
    padding: 44px 52px;
    background-image: radial-gradient(#1f2933 1.2px, transparent 1.2px);
    background-size: 16px 16px;
  }
  .top { display: flex; align-items: center; justify-content: space-between; }
  .brand { display: flex; align-items: center; gap: 18px; }
  .brand-name { font-family: Consolas, monospace; font-size: 34px; font-weight: 800; letter-spacing: 0.04em; color: #f8fafc; }
  .badge { border: 1px solid #22c55e; color: #4ade80; background: #0a1b12; font-family: Consolas, monospace; font-size: 18px; font-weight: 700; padding: 8px 16px; letter-spacing: 0.08em; }
  .hero h1 { font-size: 56px; line-height: 1.15; font-weight: 800; color: #ffffff; margin-bottom: 18px; letter-spacing: -0.02em; }
  .hero h1 span { color: #4ade80; }
  .hero p { font-size: 24px; line-height: 1.5; color: #94a3b8; max-width: 920px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; }
  .pill { border: 1px solid #2a333c; background: #0c0e11; padding: 14px 16px; font-family: Consolas, monospace; }
  .pill strong { display: block; color: #4ade80; font-size: 17px; margin-bottom: 4px; }
  .pill span { color: #cbd5e1; font-size: 14px; }
  .foot { display: flex; justify-content: space-between; font-family: Consolas, monospace; font-size: 18px; color: #64748b; border-top: 1px solid #232c34; padding-top: 18px; }
  .foot b { color: #e2e8f0; }
</style>
</head>
<body>
  <div class="frame">
    <div class="top">
      <div class="brand">
        <svg width="48" height="48" viewBox="0 0 16 16" shape-rendering="crispEdges">
          <rect width="16" height="16" fill="#0d1117" stroke="#22c55e" stroke-width="0.6"/>
          <rect x="2" y="2" width="3" height="3" fill="#4ade80"/>
          <rect x="6" y="2" width="3" height="3" fill="#4ade80"/>
          <rect x="10" y="2" width="4" height="3" fill="#22c55e"/>
          <rect x="2" y="6" width="3" height="3" fill="#4ade80"/>
          <rect x="6" y="6" width="3" height="3" fill="#86efac"/>
          <rect x="2" y="10" width="3" height="4" fill="#22c55e"/>
          <rect x="6" y="10" width="3" height="4" fill="#4ade80"/>
          <rect x="10" y="10" width="4" height="4" fill="#4ade80"/>
        </svg>
        <div class="brand-name">SAMPLEDECK.ME</div>
      </div>
      <div class="badge">100% LOCAL · 0% SERVER UPLOAD</div>
    </div>
    <div class="hero">
      <h1>13 Free Local <span>File, Privacy &amp; QA</span> Tools</h1>
      <p>Exact-byte dummy files (1B–5GB), ±1B boundary ZIPs, PDF merge/split, photo EXIF &amp; document metadata removal, Korean ZIP fix, and synthetic CSV/JSON data.</p>
    </div>
    <div class="grid">
      <div class="pill"><strong>DUMMY FILES</strong><span>1 B–5 GB · ±1 B ZIP</span></div>
      <div class="pill"><strong>PRIVACY CLEAN</strong><span>EXIF · HEIC · Docs</span></div>
      <div class="pill"><strong>PDF &amp; ARCHIVE</strong><span>Merge · Split · ZIP</span></div>
      <div class="pill"><strong>TEST DATA</strong><span>CSV · JSON · 576 Samples</span></div>
    </div>
    <div class="foot">
      <span><b>sampledeck.me</b> · Korean &amp; English</span>
      <span>OPEN SOURCE · BROWSER-LOCAL ENGINE</span>
    </div>
  </div>
</body>
</html>`;
fs.writeFileSync(ogHtmlPath, ogHtml, 'utf8');

const browsers = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
];
const browser = browsers.find((p) => fs.existsSync(p));
if (!browser) throw new Error('Chrome/Edge not found for OG card rendering');
await execFileAsync(browser, [
  '--headless=new',
  '--disable-gpu',
  '--hide-scrollbars',
  '--window-size=1200,630',
  `--screenshot=${ogPngPath}`,
  'file:///' + ogHtmlPath.replace(/\\/g, '/'),
]);
console.log('Generated dist/og-sampledeck.png:', fs.statSync(ogPngPath).size, 'bytes');
