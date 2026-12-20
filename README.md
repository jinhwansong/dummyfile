<p align="center">
  <a href="https://sampledeck.me/">
    <img src="dist/favicon.svg" width="76" alt="SampleDeck Pixel Logo" />
  </a>
</p>

<h1 align="center">SampleDeck</h1>

<p align="center">
  <strong>13 Free, 100% Browser-Local File, Privacy &amp; QA Tools — 0% Server Upload</strong><br />
  <sub>업로드 없이 브라우저 안에서 즉시 처리하는 13종 파일·개인정보·테스트 도구 허브</sub>
</p>

<p align="center">
  <a href="https://sampledeck.me/">
    <img alt="Live Demo" src="https://img.shields.io/badge/LIVE_DEMO-sampledeck.me-22c55e?style=for-the-badge&logo=cloudflarepages&logoColor=052e16&labelColor=0c0e11" />
  </a>
  <a href="https://github.com/jinhwansong/dummyfile/stargazers">
    <img alt="GitHub Stars" src="https://img.shields.io/github/stars/jinhwansong/dummyfile?style=for-the-badge&color=4ade80&labelColor=0c0e11" />
  </a>
  <a href="https://github.com/sponsors/jinhwansong">
    <img alt="Become a Sponsor" src="https://img.shields.io/badge/Sponsor-%E2%99%A5-f87171?style=for-the-badge&labelColor=0c0e11" />
  </a>
  <img alt="Zero Upload" src="https://img.shields.io/badge/Server_Upload-0_Bytes-22c55e?style=for-the-badge&labelColor=0c0e11" />
  <img alt="Languages" src="https://img.shields.io/badge/Bilingual-KO_%2F_EN-60a5fa?style=for-the-badge&labelColor=0c0e11" />
</p>

<p align="center">
  <a href="https://sampledeck.me/">🇰🇷 Korean Live</a> ·
  <a href="https://sampledeck.me/en/">🇺🇸 English Live</a> ·
  <a href="https://sampledeck.me/tools/dummy-file/">📦 Dummy File Generator</a> ·
  <a href="https://sampledeck.me/tools/safe-pdf/">📄 Local PDF Tool</a> ·
  <a href="https://sampledeck.me/privacy/">🛡️ Privacy Policy</a>
</p>

<p align="center">
  <img src="docs/previews/hub-home.png" alt="SampleDeck Unified 13-Tool Dot-Matrix Hub" width="100%" />
</p>

---

## Table of Contents

- [Why SampleDeck?](#-why-sampledeck)
- [Reproduce a 10 MB upload limit](#reproduce-a-10-mb-upload-limit)
- [13 Included Local Tools](#-13-included-local-tools)
  - [Dev & QA Generators (4 Tools)](#dev--qa-generators-4-tools)
  - [Privacy & Security (4 Tools)](#privacy--security-4-tools)
  - [Docs, PDF & Archive Cleanup (3 Tools)](#docs-pdf--archive-cleanup-3-tools)
  - [Accessibility & Reading (2 Tools)](#accessibility--reading-2-tools)
- [Screenshots](#-screenshots)
- [How Exact-Byte Generation Works](#-how-exact-byte-generation-works)
- [Quick Start & Self-Hosting](#-quick-start--self-hosting)
- [Testing & Verification](#-testing--verification)
- [Support & Sponsors](#-support--sponsors)
- [Star History](#-star-history)

---

## ⚡ Why SampleDeck?

Most online file and sample utilities force server uploads, inject broken zero-byte blobs that fail real parsers, or lock basic tools behind logins and paywalls. **SampleDeck** unites developer QA generators and everyday privacy/file tools in a single, zero-backend, Developer Dot-Matrix web workspace.

| Feature | SampleDeck (`sampledeck.me`) | Typical Online File / Sample Sites |
| :--- | :--- | :--- |
| **Server File Uploads** | **0 bytes** — 100% browser memory & WebAssembly | Files uploaded to third-party servers |
| **Dummy File Accuracy** | **Exact byte (1 B – 5 GB)** + valid headers + **±1 B boundary 3-file ZIP** | Fixed presets only (1 MB / 5 MB / 10 MB) |
| **Korean & Global File Fixes** | **HWPX** metadata removal, **macOS NFD / CP949 Korean ZIP repair**, safe synthetic KR/EN data | English-only, broken CJK filenames |
| **Account / Login** | **None** — open URL and run immediately | Frequent signup walls & daily limits |
| **UI System** | Unified **0px Dot-Matrix** (Dark CRT Phosphor Green + 1-Bit Paper Light toggle) | Inconsistent templates & heavy bloat |
| **Hosting Cost** | Pure static output on Cloudflare Pages / any static CDN | Heavy backend storage & compute |

---

## Reproduce a 10 MB upload limit

Suppose your app accepts one PDF up to **10,000,000 bytes**. [Open the interactive upload guide](https://sampledeck.me/en/guide/?utm_source=github&utm_medium=readme&utm_campaign=upload_limits#upload-limits), or choose a preset below. Generate the ZIP, extract it and upload each PDF separately to your test environment.

| PDF size | At most 10 MB | Less than 10 MB |
| ---: | --- | --- |
| 9,999,999 bytes | Accept | Accept |
| 10,000,000 bytes | Accept | Reject |
| 10,000,001 bytes | Reject | Reject |

[10 MB PDF preset](https://sampledeck.me/en/tools/dummy-file/?utm_source=github&utm_medium=readme&utm_campaign=upload_limits#v=1&task=boundary&size=10&unit=MB&format=pdf) · [10 MiB PDF preset](https://sampledeck.me/en/tools/dummy-file/?utm_source=github&utm_medium=readme&utm_campaign=upload_limits#v=1&task=boundary&size=10&unit=MiB&format=pdf)

If all three files pass, check whether the app uses 10 MiB (10,485,760 bytes). If all fail, check whether the server limits the entire multipart request. Record the build, browser, exact byte count, expected result and observed response for each attempt. Use a test environment you control.

## 🧰 13 Included Local Tools

Every tool is statically prerendered in both **Korean (`/tools/...`)** and **English (`/en/tools/...`)** with zero server-side processing.

### Dev & QA Generators (4 Tools)

| Tool | What It Does | Live Links |
| :--- | :--- | :--- |
| **Exact-Byte Dummy File Generator** | Valid **JPG, PNG, PDF, MP4, TXT, XLSX, DOCX, PPTX** from `1 B` to `5 GB` (decimal MB & binary MiB), **±1 B boundary 3-file ZIP**, batch upload ZIP, shareable hash presets | [KO](https://sampledeck.me/tools/dummy-file/) · [EN](https://sampledeck.me/en/tools/dummy-file/) |
| **Korean & English Dummy Text** | Natural Korean & English placeholder paragraphs, sentences, and exact character-count copy | [KO](https://sampledeck.me/tools/dummy-text/) · [EN](https://sampledeck.me/en/tools/dummy-text/) |
| **Synthetic Test Data Generator** | 13 column types, up to **5,000 rows**, deterministic seeds, safe fictional Korean names & unassigned phone blocks (`CSV`, `JSON`, `NDJSON`, `TSV`, `SQL`) | [KO](https://sampledeck.me/tools/test-data/) · [EN](https://sampledeck.me/en/tools/test-data/) |
| **576 Sample Files Library** | Instant download across **22 formats** (real photos, Met CC0 artworks, Office, audio, SVG/PNG/WebP patterns, QA fixtures) | [KO](https://sampledeck.me/tools/sample-files/) · [EN](https://sampledeck.me/en/tools/sample-files/) |

### Privacy & Security (4 Tools)

| Tool | What It Does | Live Links |
| :--- | :--- | :--- |
| **Photo EXIF Cleaner & HEIC Converter** | Inspect & strip GPS/camera metadata from JPG/PNG/WebP (preserving orientation) and convert iPhone HEIC to clean JPG locally | [KO](https://sampledeck.me/tools/meta-cleaner/) · [EN](https://sampledeck.me/en/tools/meta-cleaner/) |
| **Document Metadata Cleaner** | Strip author, company, and app properties from **PDF, DOCX, XLSX, PPTX, HWPX** locally | [KO](https://sampledeck.me/tools/document-cleaner/) · [EN](https://sampledeck.me/en/tools/document-cleaner/) |
| **FaceShield Privacy Blur** | Local drag-to-mosaic / Gaussian blur / solid redaction for group photos with one-click per-region toggle | [KO](https://sampledeck.me/tools/faceshield-local/) · [EN](https://sampledeck.me/en/tools/faceshield-local/) |
| **SafeQR & Phishing Link Inspector** | Inspect suspicious URLs & QR images offline (Punycode, homograph spoofing, APK/EXE links) and generate permanent static SVG/PNG QR codes | [KO](https://sampledeck.me/tools/safe-qr-linkcheck/) · [EN](https://sampledeck.me/en/tools/safe-qr-linkcheck/) |

### Docs, PDF & Archive Cleanup (3 Tools)

| Tool | What It Does | Live Links |
| :--- | :--- | :--- |
| **SafePDF Merge, Split & Rotate** | Merge up to 20 PDFs, preview thumbnails, reorder/delete/rotate 90°, and split selected pages into a ZIP locally | [KO](https://sampledeck.me/tools/safe-pdf/) · [EN](https://sampledeck.me/en/tools/safe-pdf/) |
| **CleanArchive ZIP Tool** | Repair broken Korean ZIP filenames (**macOS NFD → NFC**, **Windows CP949/EUC-KR**), flag disguised executables & ZIP Slip, and pack clean UTF-8 ZIPs | [KO](https://sampledeck.me/tools/clean-archive/) · [EN](https://sampledeck.me/en/tools/clean-archive/) |
| **CleanSpace Duplicate Finder** | Find exact duplicates (`SHA-256`) and burst-similar photos (`64-bit dHash`) locally and export safe cleanup checklists | [KO](https://sampledeck.me/tools/cleanspace-finder/) · [EN](https://sampledeck.me/en/tools/cleanspace-finder/) |

### Accessibility & Reading (2 Tools)

| Tool | What It Does | Live Links |
| :--- | :--- | :--- |
| **WCAG Color Contrast Checker** | Real-time WCAG AA/AAA luminance ratio for `HEX`, `rgb()`, and `hsl()` with hue-preserving AA color suggestions | [KO](https://sampledeck.me/tools/color-access-guard/) · [EN](https://sampledeck.me/en/tools/color-access-guard/) |
| **EasyRead & Local Voice Reader** | Clutter-free large-print reader with focus ruler and local OS speech synthesis for articles, `.txt`, `.md`, and `.html` | [KO](https://sampledeck.me/tools/easyread-companion/) · [EN](https://sampledeck.me/en/tools/easyread-companion/) |

---

## 🖼️ Screenshots

<table>
  <tr>
    <td width="50%">
      <strong>Exact-Byte Dummy File Generator (5×7 Dot-Matrix Readout)</strong><br />
      <img src="docs/previews/dummy-file.png" alt="SampleDeck Dummy File Generator" />
    </td>
    <td width="50%">
      <strong>Local PDF Merge, Split &amp; Rotate (Unified Dot-Matrix UI)</strong><br />
      <img src="docs/previews/safe-pdf.png" alt="SampleDeck Local PDF Tool" />
    </td>
  </tr>
</table>

---

## 🔬 How Exact-Byte Generation Works

Unlike naive `dd` / zero-padding generators, SampleDeck writes spec-compliant container structures directly in client-side ESM (`dist/core.mjs`, `dist/office.mjs`, `dist/zip.mjs`):

- **PDF**: Valid single-page document with exact xref offsets and length-declared data stream (up to `5 GB`).
- **PNG**: Valid signature + image chunks + CRC-verified ancillary padding chunk + final `IEND`.
- **JPG**: Preserves `JFIF` and decoded image payload while padding via valid `COM` segments (including awkward boundary sizes).
- **MP4**: Preserves playable video tracks while inserting valid exact-size `free` boxes.
- **XLSX / DOCX / PPTX**: Valid OOXML ZIP packages padded with exact internal payload entries (up to `< 4 GiB`).
- **Large File Streaming**: Files up to `128 MB` download directly via Blob; larger outputs up to `5 GB` stream ~1 MiB chunks via the File System Access API on HTTPS.

> Media provenance: 24 real photos ([`docs/photo-sources.json`](docs/photo-sources.json)), 24 public-domain artworks from The Met Open Access CC0 ([`docs/art-sources.json`](docs/art-sources.json)), and 120 generated sample assets.

---

## 🚀 Quick Start & Self-Hosting

### 1. Run Locally (Zero Dependencies)

```bash
git clone https://github.com/jinhwansong/dummyfile.git
cd dummyfile
python scripts/serve.py
# Open http://127.0.0.1:8010/
```

### 2. Static Hosting (Cloudflare Pages / Netlify / Nginx)

Deploy the `dist/` directory directly as a static site — no backend database, no build step required on the host. Cloudflare Pages automatically loads `functions/_middleware.js` for `CF-IPCountry` metadata.

### 3. Rebuild Unified Hub (from NuriTools + SampleDeck sources)

```bash
# Rebuilds the unified 13-tool bilingual static hub into dist/
node scripts/build-unified-hub.mjs
```

### 4. Optional AdSense Deployment Build

Default builds include zero third-party ad scripts. See [`docs/monetization.md`](docs/monetization.md) or run:

```bash
node scripts/adsense.mjs verify ca-pub-XXXXXXXXXXXXXXXX
node scripts/adsense.mjs display ca-pub-XXXXXXXXXXXXXXXX 0000000000
```

---

## ✅ Testing & Verification

Requires **Node.js 22+**:

```bash
node --test tests/*.test.mjs
```

Covers **77 automated tests** across:
- Exact-byte binary generation (`PDF` xref, `PNG` CRC, `JPG` COM, `MP4` free box, `XLSX/DOCX/PPTX` OOXML)
- Synthetic data determinism, CSV/TSV/JSON/NDJSON/SQL escaping, safe fictional Korean names & unassigned phone ranges
- Image center-crop resizing, 576 catalog uniqueness & exact 1 MB outputs
- Unified 34-URL bilingual sitemap, `canonical`, `hreflang`, `/privacy/`, `/about/`, OG card, and `_middleware.js` language integrity

---

## 💖 Support & Sponsors

SampleDeck is built and maintained independently so all 13 local tools stay free with zero server upload limits. If it saved you time during QA, document cleanup, or daily work:

<p align="center">
  <a href="https://github.com/sponsors/jinhwansong">
    <img alt="Sponsor on GitHub" src="https://img.shields.io/badge/GitHub_Sponsors-%E2%99%A5-f87171?style=for-the-badge&logo=githubsponsors&logoColor=white&labelColor=0c0e11" />
  </a>
  &nbsp;
  <a href="https://github.com/jinhwansong/dummyfile">
    <img alt="Star on GitHub" src="https://img.shields.io/badge/Star_on_GitHub-%E2%98%85-22c55e?style=for-the-badge&logo=github&logoColor=white&labelColor=0c0e11" />
  </a>
</p>

Related companion repository for the Windows desktop app (`NuriClean`) & core packages: [`jinhwansong/NuriTools`](https://github.com/jinhwansong/NuriTools).

---

## 📈 Star History

<a href="https://www.star-history.com/#jinhwansong/dummyfile&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=jinhwansong/dummyfile&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=jinhwansong/dummyfile&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=jinhwansong/dummyfile&type=Date" />
  </picture>
</a>
