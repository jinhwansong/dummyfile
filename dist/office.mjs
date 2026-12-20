// Browser-side OOXML fixtures. Package entries use ZIP store, so the selected byte count is exact.
import { archiveSize } from './zip.mjs?v=sampledeck-14';
const ns = 'http://schemas.openxmlformats.org/';
const rel = ns + 'officeDocument/2006/relationships';
const type = 'application/vnd.openxmlformats-officedocument.';
const word = ns + 'wordprocessingml/2006/main';
const sheet = ns + 'spreadsheetml/2006/main';
const drawing = ns + 'drawingml/2006/main';
const slides = ns + 'presentationml/2006/main';
const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const encoder = new TextEncoder();

function relationships(links) {
  return `<Relationships xmlns="${ns}package/2006/relationships">${links.map(([kind, target], i) => `<Relationship Id="rId${i + 1}" Type="${rel}/${kind}" Target="${target}"/>`).join('')}</Relationships>`;
}

function wordParts() {
  const paragraph = (text, size, color, bold = false) =>
    `<w:p><w:pPr><w:spacing w:after="240"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:eastAsia="Malgun Gothic"/>${bold ? '<w:b/>' : ''}<w:color w:val="${color}"/><w:sz w:val="${size}"/></w:rPr><w:t>${text}</w:t></w:r></w:p>`;
  return [
    [
      'word/document.xml',
      'wordprocessingml.document.main',
      `<w:document xmlns:w="${word}"><w:body>
 ${paragraph('SampleDeck', 24, '284FD6', true)}
 ${paragraph('문서 업로드 테스트', 44, '162035', true)}
 ${paragraph('이 문서는 한글과 영문, 숫자가 파일을 저장하고 다시 열 때에도 그대로 표시되는지 확인하는 예시입니다.', 24, '344460')}
 ${paragraph('확인 항목', 30, '162035', true)}
 ${paragraph('파일명과 본문에서 띄어쓰기와 특수문자를 확인하세요.', 24, '344460')}
 ${paragraph('Sample 01   /   서울 · 부산 · 제주   /   1,024 KB', 22, '284FD6')}
 <w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`,
    ],
  ];
}
function excelParts() {
  const rows = [
    ['샘플 ID', '분류', '파일 수', '크기 (KB)'],
    ['S-001', '이미지', 12, 640],
    ['S-002', '문서', 5, 256],
    ['S-003', '오디오', 3, 512],
  ];
  const data = rows
    .map(
      (row, i) =>
        `<row r="${i + 1}" ht="24" customHeight="1">${row
          .map((v, j) => {
            const ref = String.fromCharCode(65 + j) + (i + 1);
            return typeof v === 'number'
              ? `<c r="${ref}"><v>${v}</v></c>`
              : `<c r="${ref}" s="${i ? 0 : 1}" t="inlineStr"><is><t>${v}</t></is></c>`;
          })
          .join('')}</row>`,
    )
    .join('');
  return [
    [
      'xl/workbook.xml',
      'spreadsheetml.sheet.main',
      `<workbook xmlns="${sheet}" xmlns:r="${rel}"><sheets><sheet name="샘플 목록" sheetId="1" r:id="rId1"/></sheets><calcPr calcId="191029" calcMode="auto" fullCalcOnLoad="1"/></workbook>`,
    ],
    [
      'xl/_rels/workbook.xml.rels',
      null,
      relationships([
        ['worksheet', 'worksheets/sheet1.xml'],
        ['styles', 'styles.xml'],
      ]),
    ],
    [
      'xl/worksheets/sheet1.xml',
      'spreadsheetml.worksheet',
      `<worksheet xmlns="${sheet}"><dimension ref="A1:D5"/><cols><col min="1" max="4" width="19" customWidth="1"/></cols><sheetData>${data}<row r="5" ht="24" customHeight="1"><c r="B5" t="inlineStr"><is><t>합계</t></is></c><c r="C5"><f>SUM(C2:C4)</f><v>20</v></c><c r="D5"><f>SUM(D2:D4)</f><v>1408</v></c></row></sheetData></worksheet>`,
    ],
    [
      'xl/styles.xml',
      'spreadsheetml.styles',
      `<styleSheet xmlns="${sheet}"><fonts count="2"><font><sz val="11"/><name val="Malgun Gothic"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Malgun Gothic"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF284FD6"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="center"/></xf><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    ],
  ];
}
function pptParts() {
  const namespaces = `xmlns:p="${slides}" xmlns:a="${drawing}" xmlns:r="${rel}"`;
  const tree = (body) =>
    `<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr/>${body}</p:spTree>`;
  function line(id, y, size, color, text) {
    return `<p:sp><p:nvSpPr><p:cNvPr id="${id}" name="Text ${id}"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="900000" y="${y}"/><a:ext cx="10300000" cy="950000"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr/><a:lstStyle/><a:p><a:r><a:rPr lang="ko-KR" sz="${size}"><a:solidFill><a:srgbClr val="${color}"/></a:solidFill><a:latin typeface="Calibri"/><a:ea typeface="Malgun Gothic"/></a:rPr><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp>`;
  }
  const colors = {
    dk1: '101217',
    lt1: 'FFFFFF',
    dk2: '162035',
    lt2: 'EDF1F9',
    accent1: '284FD6',
    accent2: '9EE2CA',
    accent3: 'FFC78B',
    accent4: 'A3BFFF',
    accent5: '516079',
    accent6: '00634C',
    hlink: '284FD6',
    folHlink: '273858',
  };
  const scheme = Object.entries(colors)
    .map(([k, v]) => `<a:${k}><a:srgbClr val="${v}"/></a:${k}>`)
    .join('');
  const font = '<a:latin typeface="Calibri"/><a:ea typeface="Malgun Gothic"/><a:cs typeface="Arial"/>';
  const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  const theme = `<a:theme xmlns:a="${drawing}" name="SampleDeck"><a:themeElements><a:clrScheme name="Deck">${scheme}</a:clrScheme><a:fontScheme name="Deck"><a:majorFont>${font}</a:majorFont><a:minorFont>${font}</a:minorFont></a:fontScheme><a:fmtScheme name="Deck"><a:fillStyleLst>${fill.repeat(3)}</a:fillStyleLst><a:lnStyleLst>${('<a:ln w="12700">' + fill + '</a:ln>').repeat(3)}</a:lnStyleLst><a:effectStyleLst>${'<a:effectStyle><a:effectLst/></a:effectStyle>'.repeat(3)}</a:effectStyleLst><a:bgFillStyleLst>${fill.repeat(3)}</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>`;
  const slide = tree(
    line(2, 1300000, 2000, 'A3BFFF', 'SampleDeck') +
      line(3, 2550000, 4200, 'FFFFFF', '프레젠테이션 업로드 테스트') +
      line(4, 3950000, 1900, 'D4DDF1', '슬라이드 비율은 16:9이며, 한글과 영문 텍스트를 편집할 수 있습니다.'),
  );
  return [
    [
      'ppt/presentation.xml',
      'presentationml.presentation.main',
      `<p:presentation ${namespaces}><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst><p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>`,
    ],
    [
      'ppt/_rels/presentation.xml.rels',
      null,
      relationships([
        ['slideMaster', 'slideMasters/slideMaster1.xml'],
        ['slide', 'slides/slide1.xml'],
      ]),
    ],
    ['ppt/theme/theme1.xml', 'theme', theme],
    [
      'ppt/slideMasters/slideMaster1.xml',
      'presentationml.slideMaster',
      `<p:sldMaster ${namespaces}><p:cSld>${tree('')}</p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst></p:sldMaster>`,
    ],
    [
      'ppt/slideMasters/_rels/slideMaster1.xml.rels',
      null,
      relationships([
        ['slideLayout', '../slideLayouts/slideLayout1.xml'],
        ['theme', '../theme/theme1.xml'],
      ]),
    ],
    [
      'ppt/slideLayouts/slideLayout1.xml',
      'presentationml.slideLayout',
      `<p:sldLayout ${namespaces} type="blank" preserve="1"><p:cSld name="Blank">${tree('')}</p:cSld></p:sldLayout>`,
    ],
    [
      'ppt/slideLayouts/_rels/slideLayout1.xml.rels',
      null,
      relationships([['slideMaster', '../slideMasters/slideMaster1.xml']]),
    ],
    [
      'ppt/slides/slide1.xml',
      'presentationml.slide',
      `<p:sld ${namespaces}><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="162035"/></a:solidFill></p:bgPr></p:bg>${slide}</p:cSld></p:sld>`,
    ],
    [
      'ppt/slides/_rels/slide1.xml.rels',
      null,
      relationships([['slideLayout', '../slideLayouts/slideLayout1.xml']]),
    ],
  ];
}
const templates = { xlsx: excelParts, docx: wordParts, pptx: pptParts };
const cached = new Map();
export function officeLayout(format, bytes) {
  if (bytes > 0xffffffff) throw Error('Office 파일은 4 GiB 미만으로 지정해 주세요.');
  if (!cached.has(format)) {
    const parts = templates[format]();
    const overrides = parts
      .filter(([, kind]) => kind)
      .map(([path, kind]) => `<Override PartName="/${path}" ContentType="${type}${kind}+xml"/>`)
      .join('');
    parts.push(['_rels/.rels', null, relationships([['officeDocument', parts[0][0]]])]);
    parts.push([
      '[Content_Types].xml',
      null,
      `<Types xmlns="${ns}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="bin" ContentType="application/octet-stream"/>${overrides}</Types>`,
    ]);
    cached.set(
      format,
      parts.map(([filename, , content]) => {
        const data = encoder.encode(xml + content);
        return { filename, bytes: data.length, data };
      }),
    );
  }
  const padding = { filename: 'sampledeck/padding.bin', bytes: 0 };
  const entries = [...cached.get(format), padding];
  const minimum = archiveSize(entries);
  padding.bytes = bytes - minimum;
  return { minimum, entries };
}
