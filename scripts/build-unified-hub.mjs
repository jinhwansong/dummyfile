import { cp, mkdir, readdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const execFileAsync = promisify(execFile);
const rootDir = fileURLToPath(new URL('..', import.meta.url));
const distDir = path.join(rootDir, 'dist');
const templatePath = path.join(rootDir, 'templates', 'sampledeck-tool.html');
const nuriRepo = process.env.NURITOOLS_DIR || 'E:\\code\\codex-projects-2026-12-12\\tts-preset-preview';
const nuriWebDist = path.join(nuriRepo, 'apps', 'web', 'dist');
const SITE_URL = 'https://sampledeck.me';

const TOOL_PAGES = [
  {
    tab: 'file',
    slug: '/tools/dummy-file/',
    ko: {
      title: '바이트 정밀 더미 파일 생성기 (1B~5GB · ±1B 경계값 ZIP) | SampleDeck',
      desc: '1 B부터 5 GB까지 정확히 일치하고 실제로 열리는 JPG, PNG, PDF, MP4, TXT, XLSX, DOCX, PPTX 더미 파일과 ±1 B 경계값 3종 ZIP을 100% 브라우저 로컬에서 즉시 생성하세요.',
      heading: '바이트 정밀 더미 파일 생성기 사용 방법과 기술 원리',
      intro: '업로드 용량 제한(예: 10 MB, 50 MB, 100 MB)을 테스트할 때 빈 0바이트 패딩 파일은 실제 이미지·PDF 파서 검증에서 통과하지 못합니다. SampleDeck은 각 포맷의 표준 헤더와 구조를 유지한 채 정확한 정수 바이트로 채워 넣으므로 실제 뷰어에서 정상적으로 열립니다.',
      faqs: [
        ['10 MB와 10 MiB는 왜 바이트 수가 다른가요?', '십진 기준 10 MB는 정확히 10,000,000 B이고, 이진 기준 10 MiB는 10,485,760 B로 485,760 B 차이가 납니다. SampleDeck은 두 단위를 모두 지원해 서버 업로드 검증 버그를 정확히 재현할 수 있습니다.'],
        ['±1 B 경계값 3종 ZIP은 무엇인가요?', '설정한 제한 용량 N에 대해 N-1 B(통과), N B(경계), N+1 B(차단) 세 파일을 ZIP 한 개로 묶어 생성합니다. < 와 <= 조건 실수를 한 번에 잡아내는 QA 전용 기능입니다.'],
        ['파일이 서버로 전송되나요?', '아니요. 100% 브라우저 메모리(Stream / File System Access API)에서 직접 생성되며 서버 업로드는 0바이트입니다.'],
      ],
    },
    en: {
      title: 'Exact-Byte Dummy File Generator (1B–5GB · ±1B Boundary ZIP) | SampleDeck',
      desc: 'Generate valid JPG, PNG, PDF, MP4, TXT, XLSX, DOCX, and PPTX test files from 1 B to 5 GB plus ±1 B boundary 3-file ZIPs 100% locally in your browser.',
      heading: 'How Exact-Byte Dummy File Generation Works',
      intro: 'When testing upload size limits (10 MB, 50 MB, 100 MB), random zero-filled blobs fail MIME and parser validation. SampleDeck writes structurally valid headers and internal chunks so every generated JPG, PNG, PDF, MP4, and Office file opens cleanly while matching your exact byte count.',
      faqs: [
        ['Why do 10 MB and 10 MiB differ?', 'Decimal 10 MB is 10,000,000 bytes whereas binary 10 MiB is 10,485,760 bytes — a 485,760-byte gap that frequently causes upload limit mismatches between frontend and backend checks.'],
        ['What is the ±1 B boundary 3-file ZIP?', 'Given a limit N, SampleDeck bundles N-1 B (pass), N B (exact boundary), and N+1 B (reject) valid files into one ZIP so QA teams can verify off-by-one upload checks immediately.'],
        ['Are any files uploaded to a server?', 'Never. Every file is synthesized locally inside your browser with zero network upload.'],
      ],
    },
  },
  {
    tab: 'text',
    slug: '/tools/dummy-text/',
    ko: {
      title: '한국어·영어 더미 문구 생성기 (글자수·문단 제어) | SampleDeck',
      desc: 'UI 시안, 반응형 줄바꿈, 입력 필드 최대 길이 제한 테스트를 위한 자연스러운 한국어·영어 더미 문구를 브라우저에서 즉시 생성하고 복사하세요.',
      heading: '한국어·영어 더미 문구 생성기 활용 가이드',
      intro: '영문 로렘 입숨(Lorem Ipsum)은 한글 음절 폭과 줄바꿈 특성을 반영하지 못합니다. SampleDeck 더미 문구 생성기는 자연스러운 한국어와 영어 문장을 문단 수, 문장 수, 정확한 글자 수 단위로 생성해 디자인 시안과 QA 입력 검증에 바로 붙여넣을 수 있습니다.',
      faqs: [
        ['한글 입력 제한(예: 100자, 500자) 테스트에 쓸 수 있나요?', '네. 글자수 기준 생성과 실시간 글자수 카운터를 제공해 DB VARCHAR 길이 제한이나 말줄임표(ellipsis) 동작을 정확히 확인할 수 있습니다.'],
        ['생성한 텍스트는 저작권 문제가 없나요?', '테스트·시안·개발 용도로 자유롭게 복사·사용할 수 있는 합성 문구입니다.'],
        ['오프라인에서도 동작하나요?', '모든 문구 생성 로직이 브라우저 내부에서 실행되므로 네트워크 전송 없이 즉시 동작합니다.'],
      ],
    },
    en: {
      title: 'Korean & English Dummy Text Generator | SampleDeck',
      desc: 'Generate natural Korean and English placeholder text by paragraphs, sentences, or exact character count locally in your browser for UI layouts and input QA.',
      heading: 'Placeholder Copy for Bilingual UI & Input Limit QA',
      intro: 'Latin Lorem Ipsum hides CJK character width, line-wrapping, and UTF-8 byte-length bugs. SampleDeck generates clean Korean and English placeholder copy with exact paragraph, sentence, or character counts right in your browser.',
      faqs: [
        ['Can I test exact character limits?', 'Yes. Control paragraph, sentence, or exact character counts to verify form validation, database column bounds, and text truncation.'],
        ['Does any text get sent to an external API?', 'No. Generation runs 100% locally in client-side JavaScript with zero tracking.'],
        ['Can I switch between Korean and English instantly?', 'Yes. Choose Korean or English directly in the language selector and copy with one click.'],
      ],
    },
  },
  {
    tab: 'data',
    slug: '/tools/test-data/',
    ko: {
      title: '합성 테스트 데이터 생성기 (CSV·JSON·NDJSON·TSV·SQL) | SampleDeck',
      desc: '개인정보 유출 걱정 없는 가상 한국 이름·미할당 전화번호 포함 13종 컬럼 테스트 데이터를 최대 5,000행까지 시드 재현 가능하게 CSV, JSON, SQL로 생성하세요.',
      heading: '안전한 합성 테스트 데이터 생성 가이드',
      intro: '운영 DB 덤프나 실제 전화번호를 테스트 환경에 넣으면 개인정보 보호 위반 위험이 큽니다. SampleDeck은 홍길동·호랑이 등 가상 이름과 미할당 국번(010-1111-xxxx)만 사용해 안전하며, 시드(Seed) 번호를 고정하면 팀원 누구나 완전히 동일한 데이터셋을 재현할 수 있습니다.',
      faqs: [
        ['전화번호와 이름이 실제 인물과 겹치지 않나요?', '이름은 가상·동물 캐릭터 풀만 사용하고, 휴대폰 번호는 한국 미할당 국번과 반복 뒷자리 조합만 생성해 실존 개인정보와 충돌하지 않습니다.'],
        ['어떤 포맷으로 내보낼 수 있나요?', 'CSV, JSON, NDJSON, TSV, SQL INSERT 문 5가지 포맷을 지원하며 최대 5,000행까지 브라우저에서 즉시 생성·다운로드합니다.'],
        ['같은 데이터를 팀원과 똑같이 재현할 수 있나요?', '네. Seed 값을 공유하면 동일한 컬럼 구성과 동일한 행 데이터가 결정론적으로 재생성됩니다.'],
      ],
    },
    en: {
      title: 'Synthetic Test Data Generator (CSV, JSON, NDJSON, TSV, SQL) | SampleDeck',
      desc: 'Build seedable synthetic tables up to 5,000 rows across 13 column types with safe fictional names and unassigned phone numbers — export CSV, JSON, NDJSON, TSV, or SQL locally.',
      heading: 'Safe, Seedable Synthetic Datasets in Your Browser',
      intro: 'Copying production data into staging risks privacy leaks. SampleDeck synthesizes up to 5,000 rows across 13 customizable column types using safe fictional names and unassigned phone ranges, with deterministic seed replay and zero server upload.',
      faqs: [
        ['Are generated names and phone numbers safe for screenshots and demos?', 'Yes. All names come from clearly fictional pools and phone numbers use unassigned exchange ranges so no real person can be contacted.'],
        ['Which export formats are supported?', 'Export directly to CSV, JSON, NDJSON, TSV, or SQL INSERT statements with customizable table names.'],
        ['How does seed reproducibility work?', 'Enter any seed string to produce the exact same rows across browsers and teammates without sharing large CSV attachments.'],
      ],
    },
  },
  {
    tab: 'list',
    slug: '/tools/sample-files/',
    ko: {
      title: '576개 무료 샘플 파일 라이브러리 (22종 포맷 즉시 다운로드) | SampleDeck',
      desc: '실사 사진, 메트로폴리탄 명화, 오피스 문서(XLSX/DOCX/PPTX), PDF, 오디오(MP3/WAV), SVG/PNG/WebP 패턴 등 22종 포맷 576개 테스트 샘플을 가입 없이 바로 내려받으세요.',
      heading: '22종 포맷 576개 샘플 파일 라이브러리 안내',
      intro: '미디어 업로더, 썸네일 생성기, 문서 미리보기, 오디오 플레이어를 테스트할 때마다 샘플 파일을 찾아 헤맬 필요가 없습니다. SampleDeck 라이브러리는 사진·명화·오피스·오디오·벡터·QA 픽스처까지 576개 검증된 파일을 포맷별·분류별로 즉시 검색해 내려받을 수 있습니다.',
      faqs: [
        ['회원가입이나 다운로드 횟수 제한이 있나요?', '없습니다. 모든 576개 샘플 파일을 로그인 없이 바로 다운로드할 수 있습니다.'],
        ['어떤 포맷이 포함되어 있나요?', 'JPG, PNG, WebP, SVG, PDF, DOCX, XLSX, PPTX, MP3, WAV, CSV, JSON, XML, HTML 등 총 22가지 실무 포맷을 제공합니다.'],
        ['원하는 정확한 바이트 크기의 파일이 필요하면 어떻게 하나요?', '상단 [더미 파일] 탭으로 이동하면 1 B부터 5 GB까지 원하는 정확한 바이트 크기로 실시간 생성할 수 있습니다.'],
      ],
    },
    en: {
      title: '576 Free Sample Files Library (22 Formats Instant Download) | SampleDeck',
      desc: 'Download 576 ready-made test files across 22 formats — real photos, Met artworks, Office documents, PDFs, audio, SVG/PNG/WebP patterns, and QA fixtures with no signup.',
      heading: 'Browse 576 Ready-to-Use Test Files Across 22 Formats',
      intro: 'Stop hunting across ad-heavy file sites every time you test an uploader, thumbnail pipeline, or document previewer. Filter 576 verified sample files by category or extension and download immediately.',
      faqs: [
        ['Do I need an account to download sample files?', 'No. All 576 sample files are directly downloadable with zero login or rate limits.'],
        ['What file formats are included?', '22 practical formats including JPG, PNG, WebP, SVG, PDF, DOCX, XLSX, PPTX, MP3, WAV, CSV, JSON, XML, and HTML fixtures.'],
        ['Need an exact custom byte size instead?', 'Switch to the Dummy File tab to synthesize exact-byte valid files from 1 B up to 5 GB locally.'],
      ],
    },
  },
];

const escapeHtml = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function renderHubBar(lang) {
  const isEn = lang === 'en';
  const p = isEn ? '/en' : '';
  return `<div class="hub-bar" aria-label="${isEn ? 'SampleDeck 13-tool hub navigation' : 'SampleDeck 13종 도구 허브 바로가기'}">
      <div class="hub-bar-links">
        <a class="hub-bar-home" href="${p}/">${isEn ? '← All 13 Local Tools' : '← 전체 13종 로컬 도구'}</a>
        <a href="${p}/tools/safe-pdf/">${isEn ? 'PDF Merge/Split' : 'PDF 합치기·나누기'}</a>
        <a href="${p}/tools/meta-cleaner/">${isEn ? 'Remove EXIF' : '사진 EXIF 제거'}</a>
        <a href="${p}/tools/document-cleaner/">${isEn ? 'Clean Docs' : '문서 작성자 제거'}</a>
        <a href="${p}/tools/clean-archive/">${isEn ? 'Korean ZIP Fix' : '한글 ZIP 복원'}</a>
      </div>
      <div class="hub-bar-links">
        <a href="${p}/privacy/">${isEn ? 'Privacy' : '개인정보처리방침'}</a>
        <a href="${p}/about/#support">${isEn ? '♥ Support' : '♥ 후원하기'}</a>
      </div>
    </div>`;
}

function renderGuideSection(copy) {
  const faqHtml = copy.faqs
    .map(([q, a]) => `<div><dt>${escapeHtml(q)}</dt><dd>${escapeHtml(a)}</dd></div>`)
    .join('');
  return `<section class="tool-guide" id="tool-guide" aria-labelledby="tool-guide-heading">
      <h2 id="tool-guide-heading">${escapeHtml(copy.heading)}</h2>
      <p>${escapeHtml(copy.intro)}</p>
      <dl>${faqHtml}</dl>
    </section>`;
}

function renderFooter(lang) {
  const isEn = lang === 'en';
  const p = isEn ? '/en' : '';
  return `<footer><span>© SampleDeck · ${isEn ? '100% Browser-Local' : '100% 브라우저 로컬'}</span><div class="footer-links"><a href="${p}/privacy/">${isEn ? 'Privacy' : '개인정보처리방침'}</a><a href="${p}/about/#support">${isEn ? 'About & Support' : '소개 · 후원'}</a><a href="/licenses.txt">${isEn ? 'Licenses' : '라이선스'}</a><a href="https://github.com/jinhwansong/dummyfile" target="_blank" rel="noopener noreferrer">★ GitHub</a></div></footer>`;
}

function buildSampleDeckPage(template, tool, lang) {
  const isEn = lang === 'en';
  const copy = tool[lang];
  const urlPath = isEn ? `/en${tool.slug}` : tool.slug;
  const altPath = isEn ? tool.slug : `/en${tool.slug}`;
  const canonicalUrl = `${SITE_URL}${urlPath}`;
  const koUrl = `${SITE_URL}${tool.slug}`;
  const enUrl = `${SITE_URL}/en${tool.slug}`;

  const webAppSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: copy.title.replace(/\s*\|\s*SampleDeck$/, ''),
    url: canonicalUrl,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'All',
    inLanguage: isEn ? 'en-US' : 'ko-KR',
    description: copy.desc,
    offers: { '@type': 'Offer', price: '0', priceCurrency: isEn ? 'USD' : 'KRW' },
  };
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: copy.faqs.map(([q, a]) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };

  let html = template;
  html = html.replace(
    /<html lang="[^"]*" data-tone="dark">/,
    `<html lang="${lang}" data-tone="dark" data-fixed-lang="${lang}" data-default-tab="${tool.tab}" data-alt-lang-href="${altPath}">`,
  );
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(copy.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
    `<meta name="description" content="${escapeHtml(copy.desc)}" />`,
  );
  html = html.replace(
    /<link rel="canonical" href="[^"]*" \/>/,
    `<link rel="canonical" href="${canonicalUrl}" />\n    <link rel="alternate" hreflang="ko" href="${koUrl}" />\n    <link rel="alternate" hreflang="en" href="${enUrl}" />\n    <link rel="alternate" hreflang="x-default" href="${enUrl}" />`,
  );
  html = html.replace(/<meta property="og:locale" content="[^"]*" \/>/, `<meta property="og:locale" content="${isEn ? 'en_US' : 'ko_KR'}" />`);
  html = html.replace(/<meta property="og:title" content="[^"]*" \/>/, `<meta property="og:title" content="${escapeHtml(copy.title)}" />`);
  html = html.replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/, `<meta property="og:description" content="${escapeHtml(copy.desc)}" />`);
  html = html.replace(/<meta property="og:url" content="[^"]*" \/>/, `<meta property="og:url" content="${canonicalUrl}" />`);
  html = html.replace(/<meta property="og:image" content="[^"]*" \/>/, `<meta property="og:image" content="${SITE_URL}/og-sampledeck.png" />`);
  html = html.replace(/<meta name="twitter:title" content="[^"]*" \/>/, `<meta name="twitter:title" content="${escapeHtml(copy.title)}" />`);
  html = html.replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${escapeHtml(copy.desc)}" />`);
  html = html.replace(/<meta name="twitter:image" content="[^"]*" \/>/, `<meta name="twitter:image" content="${SITE_URL}/og-sampledeck.png" />`);
  html = html.replace(
    /<script type="application\/ld\+json">[\s\S]*?<\/script>/,
    `<script type="application/ld+json">${JSON.stringify(webAppSchema).replaceAll('<', '\\u003c')}</script>\n    <script type="application/ld+json">${JSON.stringify(faqSchema).replaceAll('<', '\\u003c')}</script>`,
  );
  html = html.replace('<!--HUB_BAR-->', renderHubBar(lang));
  const uploadLink = `<a class="upload-help" href="${isEn ? '/en' : ''}/guide/#upload-limits">${isEn ? '10 MB vs 10 MiB · Test guide' : '10 MB와 10 MiB · 업로드 테스트 가이드'}</a>`;
  html = html.replace('<!--UPLOAD_HELP-->', uploadLink);
  if (tool.tab === 'file') html = addStudyScript(html);
  html = html.replace('<!--TOOL_GUIDE-->', renderGuideSection(copy));
  html = html.replace('<!--UNIFIED_FOOTER-->', renderFooter(lang));
  html = html.replace('href="./" aria-label="SampleDeck 홈"', `href="${isEn ? '/en/' : '/'}" aria-label="${isEn ? 'SampleDeck Home' : 'SampleDeck 홈'}"`);
  return html;
}

function addStudyScript(html) {
  return html.replace('</body>', '<script type="module" src="/guide-study.mjs"></script></body>');
}

async function copyNuriHub() {
  const skipTop = new Set(['downloads', 'favicon.svg']);
  const entries = await readdir(nuriWebDist);
  // Clean stale generated hub directories before syncing (never touch SampleDeck's assets/ or fonts/)
  for (const cleanDir of ['nuri-assets', 'en', 'guide', 'desktop', 'privacy', 'about', 'tools']) {
    await rm(path.join(distDir, cleanDir), { recursive: true, force: true });
  }
  for (const name of entries) {
    if (skipTop.has(name)) continue;
    const src = path.join(nuriWebDist, name);
    const dst = path.join(distDir, name);
    await cp(src, dst, { recursive: true, force: true });
  }
}

async function main() {
  if (!process.argv.includes('--skip-nuri-build')) {
    console.log('Building NuriTools unified SampleDeck hub...');
    const pnpmCmd = process.platform === 'win32' ? 'pnpm.cmd' : 'pnpm';
    await execFileAsync(pnpmCmd, ['--filter', '@nuritools/web', 'build'], {
      cwd: nuriRepo,
      env: {
        ...process.env,
        VITE_SITE_BRAND: 'sampledeck',
        VITE_ASSETS_DIR: 'nuri-assets',
        SITE_URL,
      },
      maxBuffer: 10 * 1024 * 1024,
    });
  }

  // Verify NuriTools dist exists
  await stat(path.join(nuriWebDist, 'index.html'));
  console.log('Syncing NuriTools hub into dummyfile-site/dist...');
  await copyNuriHub();
  for (const locale of ['', 'en']) {
    const guide = path.join(distDir, locale, 'guide/index.html');
    const html = await readFile(guide, 'utf8');
    if (!html.includes('id="upload-limits"')) throw new Error('Rebuild the SampleDeck web guide with UploadGuide before syncing.');
    await writeFile(guide, addStudyScript(html));
  }

  console.log('Generating 8 static KO/EN SampleDeck generator pages...');
  const template = await readFile(templatePath, 'utf8');
  for (const tool of TOOL_PAGES) {
    for (const lang of ['ko', 'en']) {
      const outDir = path.join(distDir, lang === 'en' ? 'en' : '', tool.slug);
      await mkdir(outDir, { recursive: true });
      const html = buildSampleDeckPage(template, tool, lang);
      await writeFile(path.join(outDir, 'index.html'), html, 'utf8');
    }
  }

  console.log('Unified SampleDeck 13-tool hub build complete!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
