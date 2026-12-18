// Per-document worker. Only selected XML and bounded local picture parts
// are decompressed. No document-supplied URL is dereferenced.
import {limits} from './ooxml.js';
import {slideThemes,knownTheme} from './slide-themes.js';
import {slideBox,slideLeft} from './slide-layout.js';
import {readZip, writeZip, crc32} from './zip.js';

const office = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkg = 'http://schemas.openxmlformats.org/package/2006';
const word = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const drawing = 'http://schemas.openxmlformats.org/drawingml/2006';
const ppt = 'http://schemas.openxmlformats.org/presentationml/2006/main';
const sheet = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const mime = 'application/vnd.openxmlformats-officedocument.';
const types = {docx: 'wordprocessingml.document', xlsx: 'spreadsheetml.sheet', pptx: 'presentationml.presentation'};
const roots = {docx: 'word/document.xml', xlsx: 'xl/workbook.xml', pptx: 'ppt/presentation.xml'};
const masks = {
  docx: /^word\/document\.xml$/,
  xlsx: /^xl\/(?:workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|styles\.xml|worksheets\/[^/]+\.xml)$/,
  pptx: /^ppt\/(?:presentation\.xml|_rels\/presentation\.xml\.rels|slides\/[^/]+\.xml)$/
};
const custom = 'customXml/item1.xml';
const prolog = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const encoder = new TextEncoder();
const error = 'Tệp hoặc dữ liệu Office không hợp lệ.';

function check(ok, message = error) {
  if (!ok) throw Error(message);
}
function escape(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}
// Unicode mode matches isolated surrogate halves but preserves valid pairs.
const invalidText = /[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff\ufffe\uffff]/u;
function clean(s, max = limits.text) {
  check(typeof s === 'string' && !invalidText.test(s));
  check(s.length <= max, 'Nội dung vượt giới hạn ký tự cho phép.');
  return s.replace(/\r\n?/g, '\n');
}
function relationships(rows) {
  const items = rows.map(([id, type, path]) =>
    '<Relationship Id="' + id + '" Type="' + office + '/' + type + '" Target="' + escape(path) + (type === 'hyperlink' ? '" TargetMode="External' : '') + '"/>');
  return prolog + '<Relationships xmlns="' + pkg + '/relationships">' + items.join('') + '</Relationships>';
}
function packageBuilder(kind) {
  const files = new Map();
  const defaults = [
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
    '<Default Extension="xml" ContentType="application/xml"/>',
    '<Default Extension="jpeg" ContentType="image/jpeg"/>',
    '<Default Extension="png" ContentType="image/png"/>'
  ];
  const overrides = [];
  function add(path, xml, type) {
    files.set(path, prolog + xml);
    if (type) overrides.push('<Override PartName="/' + path + '" ContentType="' + mime + type + '+xml"/>');
  }
  function rels(path, rows) {
    files.set(path, relationships(rows));
  }
  function finish() {
    rels('_rels/.rels', [['rId1', 'officeDocument', roots[kind]]]);
    add('[Content_Types].xml', '<Types xmlns="' + pkg + '/content-types">' + defaults.join('') + overrides.join('') + '</Types>');
    return writeZip(files, mime + types[kind]);
  }
  return {files, add, rels, finish};
}

function wordRun(line) {
  const runs = line.split('\t').map(s => '<w:t xml:space="preserve">' + escape(s) + '</w:t>');
  return '<w:r>' + runs.join('<w:tab/>') + '</w:r>';
}
function paragraphs(text) {
  const lines = clean(text).split('\n');
  check(lines.length <= 15000, 'Tối đa 15.000 đoạn văn bản.');
  return lines.map(line => '<w:p>' + wordRun(line) + '</w:p>').join('');
}
function styles() {
  const headings = [['Title', 40], ['Heading1', 32], ['Heading2', 28], ['Heading3', 25]].map(([id, size], i) =>
    '<w:style w:type="paragraph" w:styleId="' + id + '"><w:name w:val="' + (i ? 'heading ' + i : 'Title') + '"/>' +
    '<w:basedOn w:val="Normal"/><w:next w:val="Normal"/><w:qFormat/><w:pPr><w:keepNext/><w:spacing w:before="180" w:after="120"/>' +
    (i ? '<w:outlineLvl w:val="' + (i - 1) + '"/>' : '') + '</w:pPr><w:rPr><w:b/><w:sz w:val="' + size + '"/></w:rPr></w:style>');
  return '<w:styles xmlns:w="' + word + '"><w:style w:type="paragraph" w:default="1" w:styleId="Normal">' +
    '<w:name w:val="Normal"/><w:qFormat/><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/>' +
    '<w:sz w:val="26"/></w:rPr></w:style>' + headings.join('') + '</w:styles>';
}
function numbering() {
  const lists = ['bullet', 'decimal'].map((style, i) =>
    '<w:abstractNum w:abstractNumId="' + i + '"><w:multiLevelType w:val="singleLevel"/><w:lvl w:ilvl="0">' +
    '<w:start w:val="1"/><w:numFmt w:val="' + style + '"/><w:lvlText w:val="' + (i ? '%1.' : '•') +
    '"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum>');
  return '<w:numbering xmlns:w="' + word + '">' + lists.join('') +
    lists.map((_, i) => '<w:num w:numId="' + (i + 1) + '"><w:abstractNumId w:val="' + i + '"/></w:num>').join('') +
    '</w:numbering>';
}

// Bound raster size *before* decoding any snapshot image on the main thread.
// Our own DOCX writer accepts only static PNG and JPEG from a canvas.
function imageBudget() {
  let pixels = 0, size = 0;
  return (bytes, extension) => {
    check(bytes instanceof Uint8Array && bytes.length <= 4 * 1024 ** 2, 'Ảnh vượt giới hạn 4 MiB.');
    check((size += bytes.length) <= 10 * 1024 ** 2, 'Tổng dung lượng ảnh vượt 10 MiB.');
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const bad = 'Chỉ chấp nhận dữ liệu ảnh PNG tĩnh và JPEG.';
    let width, height;
    if (extension === 'png') {
      check(bytes.length >= 45 && [137,80,78,71,13,10,26,10].every((n, i) => bytes[i] === n), bad);
      check(view.getUint32(8) === 13 && view.getUint32(12) === 0x49484452, bad); // IHDR
      width = view.getUint32(16);
      height = view.getUint32(20);
      let p = 8, count = 0, data = false, end = false;
      while (p + 12 <= bytes.length) {
        const len = view.getUint32(p), type = view.getUint32(p + 4);
        check(++count <= 4096 && p + len + 12 <= bytes.length && type !== 0x6163544c, bad); // acTL
        check(crc32(bytes.subarray(p + 4, p + 8 + len)) === view.getUint32(p + 8 + len), bad);
        p += len + 12;
        if (type === 0x49444154) data = true; // IDAT
        if (type === 0x49454e44) { end = len === 0; break; } // IEND
      }
      check(data && end && p === bytes.length, bad);
    } else {
      check(extension === 'jpeg' && bytes[0] === 255 && bytes[1] === 216 && bytes.at(-2) === 255 && bytes.at(-1) === 217, bad);
      for (let p = 2, count = 0; p + 4 <= bytes.length && ++count < 4096;) {
        check(bytes[p++] === 255, bad);
        while (bytes[p] === 255) ++p;
        const marker = bytes[p++];
        check(p + 2 <= bytes.length && marker !== 0xda, bad);
        const len = view.getUint16(p);
        check(len >= 2 && p + len <= bytes.length, bad);
        if ([0xc0, 0xc1, 0xc2].includes(marker)) {
          check(len >= 8, bad);
          height = view.getUint16(p + 3);
          width = view.getUint16(p + 5);
          break;
        }
        p += len;
      }
    }
    check(width && height, bad);
    check(width <= 8192 && height <= 8192 && width * height <= 16e6 && (pixels += width * height) <= 48e6,
      'Mỗi ảnh tối đa 16 triệu điểm ảnh, mỗi cạnh 8.192 px. Tổng tối đa 48 triệu điểm ảnh.');
    return {width,height};
  };
}

// This checksum detects a stale Quanh copy after an edit in another app.
// It is not authentication. The caller still validates the imported JSON.
function checksum(files, images) {
  const parts = ['word/document.xml', 'word/header1.xml', 'word/footer1.xml', 'word/_rels/document.xml.rels'];
  return [...parts.map(path => encoder.encode(files.get(path) || '')), ...images].map(crc32).join('-');
}
function wordPackage(body, images = [], options = {}) {
  check(typeof body === 'string' && body.length <= 4 * 1024 ** 2 && !invalidText.test(body) && Array.isArray(images));
  check(!/<[!?]|<(?:\w+:)?(?:instrText|fldSimple|altChunk|object|oleObject|sectPr|externalData|script)\b/i.test(body),
    'Không hỗ trợ nội dung động hoặc mã nhúng trong DOCX.');
  const {files, add, rels, finish} = packageBuilder('docx');
  const links = [['rIdStyles', 'styles', 'styles.xml'], ['rIdNumbering', 'numbering', 'numbering.xml']];
  add('word/styles.xml', styles(), 'wordprocessingml.styles');
  add('word/numbering.xml', numbering(), 'wordprocessingml.numbering');
  const {width = 11906, height = 16838, top = 1134, right = 1134, bottom = 1134, left = 1134} = options;
  check([width, height, top, right, bottom, left].every(n => Number.isInteger(n) && n >= 0 && n <= 31680));
  check(width > left + right && height > top + bottom, 'Lề quá lớn so với khổ giấy.');
  let refs = '';
  for (const part of ['header', 'footer']) {
    const lines = clean(options[part] ?? '', 1000).split('\n');
    const numbers = part === 'footer' && options.numbers
      ? '<w:fldSimple w:instr="PAGE"><w:r><w:t>1</w:t></w:r></w:fldSimple>' : '';
    if (!options[part] && !numbers) continue;
    const name = part === 'header' ? 'hdr' : 'ftr';
    const id = 'rId' + part;
    const path = part + '1.xml';
    const blocks = lines.map((line, idx) =>
      '<w:p><w:pPr><w:jc w:val="center"/></w:pPr>' + wordRun(line) +
      (idx === lines.length - 1 && numbers ? (line ? wordRun('   ') : '') + numbers : '') + '</w:p>');
    add('word/' + path, '<w:' + name + ' xmlns:w="' + word + '">' + blocks.join('') + '</w:' + name + '>', 'wordprocessingml.' + part);
    refs += '<w:' + part + 'Reference w:type="default" r:id="' + id + '"/>';
    links.push([id, part, path]);
  }
  const page = '<w:sectPr>' + refs + '<w:pgSz w:w="' + width + '" w:h="' + height + '"' +
    (width > height ? ' w:orient="landscape"' : '') + '/><w:pgMar w:top="' + top + '" w:right="' + right +
    '" w:bottom="' + bottom + '" w:left="' + left + '" w:header="' + Math.min(567, Math.floor(top/2)) +
    '" w:footer="' + Math.min(567, Math.floor(bottom/2)) + '" w:gutter="0"/></w:sectPr>';
  add(roots.docx, '<w:document xmlns:w="' + word + '" xmlns:r="' + office + '" xmlns:a="' + drawing +
    '/main" xmlns:pic="' + drawing + '/picture" xmlns:wp="' + drawing + '/wordprocessingDrawing" ' +
    'xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math"><w:body>' + (body || '<w:p/>') + page +
    '</w:body></w:document>', types.docx + '.main');
  check(images.length <= 100, 'Chỉ hỗ trợ tối đa 100 ảnh trong DOCX.');
  const validImage = imageBudget();
  images.forEach(({extension, bytes}, i) => {
    validImage(bytes, extension);
    const path = 'media/image' + (i + 1) + '.' + extension;
    check(body.includes('rIdImage' + (i + 1) + '"') || body.includes('rIdImage' + (i + 1) + "'"),
      'Ảnh chưa được gắn vào nội dung tài liệu.');
    files.set('word/' + path, bytes);
    links.push(['rIdImage' + (i + 1), 'image', path]);
  });
  if (options.hyperlinks) {
    check(Array.isArray(options.hyperlinks) && options.hyperlinks.length <= 500);
    options.hyperlinks.forEach((href, i) => {
      const target = new URL(clean(href,2048));
      check(target.protocol === 'https:' && !target.username && !target.password);
      links.push(['rIdLink' + (i + 1), 'hyperlink', target.href]);
    });
  }
  if (options.snapshot) links.push(['rIdQuanh', 'customXml', '../' + custom]);
  rels('word/_rels/document.xml.rels', links);
  if (options.snapshot) {
    const text = clean(options.snapshot, 1024 ** 2);
    check(encoder.encode(text).length <= 1024 ** 2, 'Bản chỉnh sửa đính kèm vượt 1 MiB.');
    const digest = checksum(files, images.map(i => i.bytes));
    add(custom, '<quanhDocument xmlns="urn:quanhlab:office:1" digest="' + digest + '" images="' + images.length +
      '">' + escape(text) + '</quanhDocument>');
  }
  return finish();
}

function columnName(zero) {
  let n = zero + 1, result = '';
  while (n > 0) {
    result = String.fromCharCode(65 + (n - 1) % 26) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function sheetPackage(content) {
  const sheets=content.sheets||[{name:'Sheet1',rows:content.rows}];
  check(Array.isArray(sheets)&&sheets.length>=1&&sheets.length<=32);
  const {add, rels, finish} = packageBuilder('xlsx');
  const names=new Set(),sheetRefs=[],links=[];
  let left=limits.text;
  sheets.forEach(({name,rows},i)=>{
  const safeName=clean(name,31);
  check(safeName.trim()&&!/[\\/?*:[\]]|^'|'$/.test(safeName)&&!names.has(safeName.toUpperCase()),'Tên trang tính phải khác nhau, có 1–31 ký tự hợp lệ.');
  names.add(safeName.toUpperCase());
  const n=i+1,file='worksheets/sheet'+n+'.xml';
  sheetRefs.push('<sheet name="'+escape(safeName)+'" sheetId="'+n+'" r:id="rId'+n+'"/>');
  links.push(['rId'+n,'worksheet',file]);
  check(Array.isArray(rows) && rows.length && rows.length <= limits.rows, 'Trang tính cần từ 1 đến 500 hàng.');
  const width = Math.max(1, ...rows.map(row => row.length));
  check(width <= limits.cols, 'Trang tính vượt giới hạn 52 cột.');
  const data = rows.map((row, r) => {
    check(Array.isArray(row));
    const cells = row.map((value, c) => {
      if (value === '') return '';
      const text = clean(value, limits.cell);
      check((left -= text.length) >= 0, 'Nội dung trang tính vượt 200.000 ký tự.');
      // Keep even formula-looking values literal. Protect Excel's escape prefix.
      const literal = escape(text.replace(/_(?=x[0-9a-f]{4}_)/ig, '_x005F_'));
      return '<c r="' + columnName(c) + (r + 1) + '" t="inlineStr" s="1"><is><t xml:space="preserve">' + literal + '</t></is></c>';
    });
    return '<row r="' + (r + 1) + '">' + cells.join('') + '</row>';
  });
  add('xl/'+file, '<worksheet xmlns="' + sheet + '"><dimension ref="A1:' + columnName(width - 1) + rows.length +
    '"/><cols><col min="1" max="' + width + '" width="18" customWidth="1"/></cols><sheetData>' + data.join('') +
    '</sheetData></worksheet>', 'spreadsheetml.worksheet');
  });
  add(roots.xlsx,'<workbook xmlns="'+sheet+'" xmlns:r="'+office+'"><sheets>'+sheetRefs.join('')+'</sheets></workbook>',types.xlsx+'.main');
  rels('xl/_rels/workbook.xml.rels',[...links,['rId'+(sheets.length+1),'styles','styles.xml']]);
  add('xl/styles.xml', '<styleSheet xmlns="' + sheet + '"><fonts count="1"><font><sz val="11"/><name val="Arial"/></font></fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    '<cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf></cellXfs>' +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>', 'spreadsheetml.styles');
  return finish();
}

function theme() {
  const palette = {dk1:'102A44', lt1:'FFFFFF', dk2:'135095', lt2:'EEF7FF', accent1:'1568DD', accent2:'00836F',
    accent3:'ED771A', accent4:'854FC1', accent5:'00A9DF', accent6:'F0B924', hlink:'004DAD', folHlink:'5B3580'};
  const colors = Object.entries(palette).map(([k,v]) => '<a:' + k + '><a:srgbClr val="' + v + '"/></a:' + k + '>').join('');
  const fonts = ['majorFont', 'minorFont'].map(k => '<a:' + k + '><a:latin typeface="Arial"/><a:ea typeface=""/><a:cs typeface=""/></a:' + k + '>').join('');
  const fill = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>';
  const lines = [9525, 19050, 28575].map(w => '<a:ln w="' + w + '">' + fill + '<a:prstDash val="solid"/></a:ln>').join('');
  const effects = '<a:effectStyle><a:effectLst/></a:effectStyle>';
  return '<a:theme xmlns:a="' + drawing + '/main" name="Quanh Lab"><a:themeElements>' +
    '<a:clrScheme name="Quanh Lab">' + colors + '</a:clrScheme><a:fontScheme name="Arial">' + fonts + '</a:fontScheme>' +
    '<a:fmtScheme name="Quanh Lab"><a:fillStyleLst>' + fill.repeat(3) + '</a:fillStyleLst><a:lnStyleLst>' + lines +
    '</a:lnStyleLst><a:effectStyleLst>' + effects.repeat(3) + '</a:effectStyleLst><a:bgFillStyleLst>' + fill.repeat(3) +
    '</a:bgFillStyleLst></a:fmtScheme></a:themeElements></a:theme>';
}
// 960 × 540 pt, with the same 6% left edge and 8% accent as the editor.
// Keep the accent on the master, clear of both editable text placeholders.
const pt = n => Math.round(n * 12700);
function slideText(value, title, palette) {
  const name = title ? 'Title' : 'Body';
  const breakLines = value.split('\n');
  check(breakLines.length <= 300, 'Một khung nội dung vượt giới hạn 300 dòng.');
  const box = slideBox(value, title, palette.rings.length);
  // Inherit spacing and font once per box, including on empty lines. Repeating
  // this for every paragraph can exceed the XML budget on a dense deck.
  const style = '<a:lstStyle><a:lvl1pPr marL="0" indent="0"><a:lnSpc><a:spcPct val="100000"/></a:lnSpc>' +
    '<a:spcBef><a:spcPts val="0"/></a:spcBef><a:spcAft><a:spcPts val="0"/></a:spcAft><a:buNone/>' +
    '<a:defRPr lang="vi-VN" sz="' + box.size * 100 + '" b="' + Number(title) + '"><a:solidFill><a:srgbClr val="' +
    palette.ink + '"/></a:solidFill><a:latin typeface="Arial"/></a:defRPr></a:lvl1pPr></a:lstStyle>';
  const lines = breakLines.map(line =>
    '<a:p><a:r><a:t>' + escape(line) + '</a:t></a:r></a:p>').join('');
  return '<p:sp><p:nvSpPr><p:cNvPr id="' + (title ? 2 : 3) + '" name="' + name + '"/><p:cNvSpPr txBox="1"/>' +
    '<p:nvPr><p:ph type="' + name.toLowerCase() + '"/></p:nvPr></p:nvSpPr><p:spPr><a:xfrm>' +
    '<a:off x="' + pt(slideLeft) + '" y="' + pt(box.top) + '"/><a:ext cx="' + pt(box.width) + '" cy="' + pt(box.height) + '"/>' +
    '</a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>' +
    '<p:txBody><a:bodyPr wrap="square" anchor="t" lIns="0" rIns="0" tIns="0" bIns="0"><a:normAutofit/></a:bodyPr>' +
    style + lines + '</p:txBody></p:sp>';
}

// Native master artwork keeps the title and body editable and does not
// add decorative shapes to every imported slide.
function masterArtwork(palette) {
  if (!palette.rings.length) return '';
  function shape(id, x, y, w, h, fill, geometry) {
    return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="Accent ' + id + '"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>' +
      '<p:spPr><a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + w + '" cy="' + h + '"/></a:xfrm>' +
      geometry + '<a:solidFill><a:srgbClr val="' + fill + '"/></a:solidFill><a:ln><a:noFill/></a:ln></p:spPr></p:sp>';
  }
  const stripe = shape(2, pt(slideLeft), pt(43.2), pt(57.6), pt(5.4), palette.accent,
    '<a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom>');
  const sector = '<a:custGeom><a:avLst/><a:gdLst/><a:ahLst/><a:cxnLst/><a:rect l="l" t="t" r="r" b="b"/>' +
    '<a:pathLst><a:path w="1000" h="1000"><a:moveTo><a:pt x="1000" y="1000"/></a:moveTo>' +
    '<a:lnTo><a:pt x="0" y="1000"/></a:lnTo><a:cubicBezTo><a:pt x="0" y="448"/><a:pt x="448" y="0"/>' +
    '<a:pt x="1000" y="0"/></a:cubicBezTo><a:close/></a:path></a:pathLst></a:custGeom>';
  return stripe + palette.rings.map((color, i) => {
    const r = Math.round(2194560 * [1, .72, .48][i]);
    return shape(3 + i, 12192000 - r, 6858000 - r, r, r, color, sector);
  }).join('');
}
function slidePackage(slides, key) {
  const palette = slideThemes[knownTheme(key) ? key : 'sunrise'];
  const name = knownTheme(key) ? ' name="Quanh-' + key + '"' : '';
  check(Array.isArray(slides) && slides.length && slides.length <= limits.slides, 'Bản trình chiếu cần từ 1 đến 80 trang.');
  const {add, rels, finish} = packageBuilder('pptx');
  const ns = ' xmlns:p="' + ppt + '" xmlns:r="' + office + '" xmlns:a="' + drawing + '/main"';
  const tree = '<p:spTree><p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>' +
    '<p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
  const source = '<p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>';
  const manifest = [['rId1', 'slideMaster', 'slideMasters/slideMaster1.xml']];
  let left = limits.text;
  const ids = slides.map(({title,body}, i) => {
    title = clean(title, limits.title);
    body = clean(body, limits.body);
    check((left -= title.length + body.length) >= 0, 'Nội dung trình chiếu vượt 200.000 ký tự.');
    const id = 'rId' + (i + 2);
    const file = 'slide' + (i + 1) + '.xml';
    add('ppt/slides/' + file, '<p:sld' + ns + '><p:cSld' + name + '>' + tree +
      slideText(title, true, palette) + slideText(body, false, palette) +
      '</p:spTree></p:cSld>' + source + '</p:sld>', 'presentationml.slide');
    rels('ppt/slides/_rels/' + file + '.rels', [['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml']]);
    manifest.push([id, 'slide', 'slides/' + file]);
    return '<p:sldId id="' + (256 + i) + '" r:id="' + id + '"/>';
  });
  add(roots.pptx, '<p:presentation' + ns + '><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>' +
    '<p:sldIdLst>' + ids.join('') + '</p:sldIdLst><p:sldSz cx="12192000" cy="6858000"/><p:notesSz cx="6858000" cy="9144000"/>' +
    '</p:presentation>', types.pptx + '.main');
  rels('ppt/_rels/presentation.xml.rels', manifest);
  add('ppt/slideMasters/slideMaster1.xml', '<p:sldMaster' + ns + '><p:cSld><p:bg><p:bgPr><a:solidFill><a:srgbClr val="' + palette.paper + '"/>' +
    '</a:solidFill></p:bgPr></p:bg>' + tree + masterArtwork(palette) + '</p:spTree></p:cSld><p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" ' +
    'accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" ' +
    'hlink="hlink" folHlink="folHlink"/><p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>' +
    '</p:sldMaster>', 'presentationml.slideMaster');
  rels('ppt/slideMasters/_rels/slideMaster1.xml.rels',
    [['rId1', 'slideLayout', '../slideLayouts/slideLayout1.xml'], ['rId2', 'theme', '../theme/theme1.xml']]);
  add('ppt/slideLayouts/slideLayout1.xml', '<p:sldLayout' + ns + ' type="blank" preserve="1"><p:cSld name="Blank">' +
    tree + '</p:spTree></p:cSld>' + source + '</p:sldLayout>', 'presentationml.slideLayout');
  rels('ppt/slideLayouts/_rels/slideLayout1.xml.rels', [['rId1', 'slideMaster', '../slideMasters/slideMaster1.xml']]);
  add('ppt/theme/theme1.xml', theme(), 'theme');
  return finish();
}

function takeSnapshot(parts) {
  const xml = parts.get(custom);
  if (!xml) return null;
  const match = /<quanhDocument xmlns="urn:quanhlab:office:1" digest="([\d-]+)" images="(\d{1,3})">/.exec(xml);
  if (!match || Number(match[2]) > 100) return null;
  const images = [], raw = [], validImage = imageBudget();
  for (let i = 1; i <= Number(match[2]); ++i) {
    const base = 'word/media/image' + i + '.';
    const extension = parts.has(base + 'png') ? 'png' : 'jpeg';
    const bytes = parts.get(base + extension);
    if (!bytes) return null;
    validImage(bytes, extension);
    raw.push(bytes);
    images.push(new Blob([bytes], {type: 'image/' + extension}));
  }
  if (checksum(parts, raw) !== match[1]) return null;
  return {xml, images};
}

export async function processOffice({op, kind, blob, content, bodyXml, images, settings}) {
  if(op==='legacy'){
    check(blob instanceof Blob&&blob.size<=16*1024**2);
    const {readLegacy}=await import('./legacy-office.js');
    return readLegacy(new Uint8Array(await blob.arrayBuffer()));
  }
  if(op==='epub'){
    const safePath=value=>{
      check(typeof value==='string'&&value.length>0&&value.length<=512&&!value.startsWith('/')&&!value.includes('..')&&!/%2f|%5c/i.test(value));
      return value;
    };
    let members;
    const first=await readZip(blob,(name,names)=>{
      members??=names;
      return name==='mimetype'||name==='META-INF/container.xml'||name==='META-INF/encryption.xml'||name==='META-INF/rights.xml';
    });
    check(first.get('mimetype')?.trim()==='application/epub+zip');
    check(!members.has('META-INF/encryption.xml')&&!members.has('META-INF/rights.xml'),'Chưa hỗ trợ sách có thành phần mã hóa hoặc DRM.');
    const container=first.get('META-INF/container.xml');
    check(container&&!/<!DOCTYPE|<!ENTITY/i.test(container));
    const attr=(tag,name)=>new RegExp("\\b"+name+"\\s*=\\s*[\\\"']([^\\\"']+)[\\\"']","i").exec(tag)?.[1];
    const decodePath=value=>{try{return decodeURIComponent(value)}catch{throw Error('Đường dẫn EPUB không hợp lệ.')}};
    const rootTag=/<rootfile\b[^>]*>/i.exec(container)?.[0];
    const rootfile=decodePath(attr(rootTag||'','full-path'));
    const opfPath=safePath(rootfile);
    const opfParts=await readZip(blob,name=>name===opfPath);
    const opf=opfParts.get(opfPath);
    check(opf&&!/<!DOCTYPE|<!ENTITY/i.test(opf));
    const base=opfPath.slice(0,opfPath.lastIndexOf('/')+1);
    const items=new Map();
    for(const m of opf.matchAll(/<item\b[^>]*>/gi)){
      const tag=m[0],id=attr(tag,'id'),media=attr(tag,'media-type'),rawHref=attr(tag,'href');
      if(!id||!rawHref||!/application\/(?:xhtml\+xml|xml)/i.test(media||''))continue;
      const href=decodePath(rawHref).replace(/^\.\//,'');
      const path=safePath(base+href);
      items.set(id,path);
    }
    const spine=/<spine\b[^>]*>([\s\S]*?)<\/spine>/i.exec(opf)?.[1]||'';
    const chapters=[];
    for(const m of spine.matchAll(/<itemref\b[^>]*\bidref\s*=\s*[\"']([^\"']+)[\"'][^>]*>/gi)){
      const path=items.get(m[1]);if(path)chapters.push({path,title:m[1]});
    }
    check(chapters.length>0&&chapters.length<=500);
    if(content==='manifest')return chapters;
    const path=safePath(content);
    check(chapters.some(item=>item.path===path));
    const parts=await readZip(blob,name=>name===path);
    check(parts.has(path));return parts.get(path);
  }
  if(op==='inspect'||op==='odf'){
    let members;
    const parts=await readZip(blob,(path,names)=>{
      members??=names;
      return path==='mimetype'||path==='[Content_Types].xml'||(op==='inspect'&&path==='META-INF/container.xml')||
        op==='odf'&&(path==='content.xml'||path==='META-INF/manifest.xml'||/^Object \d+\/content\.xml$/.test(path));
    });
    if(op==='inspect'&&parts.get('mimetype')?.trim()==='application/epub+zip'&&members.has('META-INF/container.xml')){
      check(!members.has('META-INF/encryption.xml')&&!members.has('META-INF/rights.xml'),'Chưa hỗ trợ sách có thành phần mã hóa hoặc DRM.');
      return 'epub';
    }
    const types=parts.get('[Content_Types].xml');
    if(types){
      check(!/macroEnabled|vbaProject|activeX/i.test(types),'Tệp chứa macro hoặc ActiveX.');
      const found=Object.keys(roots).filter(k=>members.has(roots[k]));
      check(found.length===1&&op==='inspect');
      return found[0];
    }
    const format=parts.get('mimetype')?.trim().match(/^application\/vnd\.oasis\.opendocument\.(text|spreadsheet|presentation)(?:-template)?$/)?.[1];
    if(format&&members.has('content.xml')){
      check(![...members].some(f=>/^(?:Scripts|Basic)\//i.test(f)),'Tệp chứa macro.');
      if(op==='inspect')return {text:'odt',spreadsheet:'ods',presentation:'odp'}[format];
      check(!/encryption-data/i.test(parts.get('META-INF/manifest.xml')||''),'Tệp OpenDocument có mật khẩu.');
      return parts;
    }
    throw Error('Gói nén không chứa tài liệu Office được hỗ trợ.');
  }
  check(Object.hasOwn(types, kind));
  if(op==='word-content'){
    let size=0,images=0;
    const parts=await readZip(blob,(name,names,bytes)=>{
      if(['[Content_Types].xml','word/document.xml','word/_rels/document.xml.rels'].includes(name))return true;
      if(!/^word\/media\/[^/]+\.(?:png|jpe?g)$/i.test(name))return false;
      if(images>=100||bytes>4*1024**2||size+bytes>10*1024**2)return false;
      images++;size+=bytes;return 'image';
    });
    const manifest=parts.get('[Content_Types].xml');
    check(manifest&&!/macroEnabled|vbaProject|activeX/i.test(manifest)&&parts.has('word/document.xml'));
    const verify=imageBudget(),pictures=new Map();
    for(const [path,bytes] of parts){
      if(!(bytes instanceof Uint8Array))continue;
      const format=/\.png$/i.test(path)?'png':'jpeg';
      try{
        const dimensions=verify(bytes,format);
        pictures.set(path,{...dimensions,blob:new Blob([bytes],{type:'image/'+format})});
      }catch{ /* Keep a visible position marker for a skipped picture. */ }
    }
    return {pictures,xml:parts.get('word/document.xml'),relationships:parts.get('word/_rels/document.xml.rels')};
  }
  if (op === 'checkImages') {
    const verify=imageBudget();
    for (const src of images) {
      const [prefix,payload]=src.split(',');
      check(['data:image/png;base64','data:image/jpeg;base64'].includes(prefix));
      const binary=atob(payload),bytes=new Uint8Array(binary.length);
      for(let i=0;i<bytes.length;i++)bytes[i]=binary.charCodeAt(i);
      verify(bytes,prefix.includes('png')?'png':'jpeg');
    }
    return true;
  }
  if (op === 'read' || op === 'snapshot') {
    // Other editors also use customXml/item1.xml. Check our header before
    // requesting any pictures. Oversized third-party media is handled by
    // word-content, which preserves a placeholder for each skipped drawing.
    const parts = await readZip(blob, (path, names, size) => {
      if (path === '[Content_Types].xml') return true;
      if (op === 'read') return masks[kind].test(path);
      return path === custom && size <= 4*1024**2;
    });
    const manifest = parts.get('[Content_Types].xml');
    check(manifest && !/macroEnabled|vbaProject|activeX/i.test(manifest), 'Tệp không đúng chuẩn Office hoặc có chứa macro.');
    if (op === 'snapshot') {
      const header=/<quanhDocument xmlns="urn:quanhlab:office:1" digest="[\d-]+" images="(\d{1,3})">/.exec(parts.get(custom)||'');
      if(!header||Number(header[1])>100)return null;
      const count=Number(header[1]);
      let total=0;
      const included=await readZip(blob,(path,names,size)=>{
        if(['word/document.xml','word/header1.xml','word/footer1.xml','word/_rels/document.xml.rels'].includes(path))return true;
        const image=/^word\/media\/image([1-9]\d{0,2})\.(png|jpeg)$/.exec(path);
        if(image&&Number(image[1])<=count&&size<=4*1024**2&&(total+=size)<=10*1024**2)return 'image';
        return false;
      });
      included.set(custom,parts.get(custom));
      return takeSnapshot(included);
    }
    check(parts.has(roots[kind]), 'Định dạng không đúng với phần mở rộng của tệp.');
    return parts;
  }
  if (op === 'docx') return wordPackage(bodyXml, images, settings);
  check(op === 'write' && content);
  if (kind === 'docx') return wordPackage(paragraphs(content.text));
  if (kind === 'xlsx') return sheetPackage(content);
  return slidePackage(content.slides, content.theme);
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = async ({data}) => {
    try {
      self.postMessage({result: await processOffice(data)});
    } catch (e) {
      self.postMessage({error: e?.constructor === Error ? e.message : error});
    }
  };
}
