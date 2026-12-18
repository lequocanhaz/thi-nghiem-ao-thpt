// Validate and bound package parts before projecting data. Never insert imported XML.
export const limits = Object.freeze({
  text: 200000, rows: 500, cols: 52, slides: 80, title: 250, body: 4000, cell: 4096
});
const invalid = 'Tệp Office bị hỏng hoặc có cấu trúc chưa hỗ trợ.';
const tooLong = 'Nội dung vượt giới hạn 200.000 ký tự.';
function check(ok, message = invalid) {
  if (!ok) throw Error(message);
}

function workerTask(message, signal) {
  return new Promise((resolve, reject) => {
    signal?.throwIfAborted();
    const worker = new Worker(new URL('./archive-worker.js', import.meta.url), {type: 'module'});
    const finish = (error, result) => {
      clearTimeout(timer);
      signal?.removeEventListener('abort', abort);
      worker.terminate();
      if (error) reject(error instanceof DOMException ? error : Error(error));
      else resolve(result);
    };
    const timer = setTimeout(() => finish('Tệp xử lý quá lâu. Hãy thử một tệp nhỏ hơn.'), 30000);
    const abort = () => finish(new DOMException('Đã hủy xử lý tệp.', 'AbortError'));
    signal?.addEventListener('abort', abort, {once: true});
    worker.onmessage = ({data}) => finish(data.error, data.result);
    worker.onmessageerror = worker.onerror = () => finish('Không khởi động được bộ xử lý tệp cục bộ.');
    try {
      worker.postMessage(message);
    } catch {
      finish('Không thể chuyển tài liệu sang bộ xử lý cục bộ.');
    }
  });
}

export async function checkImages(blocks, signal) {
  const images=[];
  function visit(o){
    if(o.tag==='img')images.push(o.src);
    if(o.kids)o.kids.forEach(visit);
  }
  blocks.forEach(visit);
  if(images.length)await workerTask({op:'checkImages',kind:'docx',images},signal);
}
export function inspectPackage(blob,signal){
  return workerTask({op:'inspect',blob},signal);
}
export function readOpenDocument(blob,signal){
  return workerTask({op:'odf',blob},signal);
}
export function readLegacyOffice(blob,signal){
  return workerTask({op:'legacy',blob},signal);
}
export function readBookPart(blob,content,signal){
  return workerTask({op:'epub',blob,content},signal);
}
export async function readOffice(blob, kind, signal) {
  check(blob instanceof Blob);
  return parseOffice(kind, await workerTask({op: 'read', kind, blob}, signal));
}
export async function readWorkbook(blob,signal){
  const parts=await workerTask({op:'read',kind:'xlsx',blob},signal);
  return parseOffice('xlsx',parts,null,true);
}
export async function writeOffice(kind, content, signal) {
  return workerTask({op: 'write', kind, content}, signal);
}

// The rich export caller supplies generated WordprocessingML fragments and
// a projection of those same visible contents, never the complete editor state.
export async function writeDocxParts(bodyXml, images = [], options = {}) {
  const {signal, ...settings} = options;
  return workerTask({op: 'docx', kind: 'docx', bodyXml, images, settings}, signal);
}
export async function readDocxXml(blob, signal) {
  const parts = await workerTask({op: 'read', kind: 'docx', blob}, signal);
  check(parts.has('word/document.xml'));
  return parts.get('word/document.xml');
}
export async function wordContent(blob,signal){
  const {xml,pictures,relationships}=await workerTask({op:'word-content',kind:'docx',blob},signal);
  const media=new Map();
  if(relationships&&pictures.size){
    const rels=new DOMParser().parseFromString(relationships,'application/xml');
    check(rels.documentElement?.localName==='Relationships'&&!rels.getElementsByTagName('parsererror').length);
    for(const rel of rels.documentElement.children){
      if(rel.localName!=='Relationship'||!rel.getAttribute('Type')?.endsWith('/image'))continue;
      if(![null,'Internal'].includes(rel.getAttribute('TargetMode')))continue;
      const id=rel.getAttribute('Id'),target=rel.getAttribute('Target')||'';
      const path=target.startsWith('/')?target.slice(1):'word/'+target.replace(/^\.\//,'');
      if(!id||!pictures.has(path)||!/^word\/media\/[^/]+\.(png|jpe?g)$/i.test(path))continue;
      check(!media.has(id));
      media.set(id,pictures.get(path));
    }
  }
  return {xml,media};
}
export async function readSnapshot(blob, signal) {
  const found = await workerTask({op: 'snapshot', kind: 'docx', blob}, signal);
  if (!found) return null;
  const {xml, images} = found;
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const root = doc.documentElement;
  if (root?.namespaceURI !== 'urn:quanhlab:office:1' || root.localName !== 'quanhDocument' || root.childElementCount) return null;
  const snapshot = root.textContent;
  if (snapshot.length > 1024 ** 2 || new TextEncoder().encode(snapshot).length > 1024 ** 2) return null;
  return {snapshot, images};
}

// Only bounded XML parts arrive from the worker. DOMParser is a window API.
const tag = el => el.localName.split(':').pop();
function* elements(root, names, depth = 0) {
  check(depth < 128);
  for (let child = root.firstElementChild; child; child = child.nextElementSibling) {
    if (names.includes(tag(child))) yield child;
    else yield* elements(child, names, depth + 1);
  }
}
const first = (root, name) => elements(root, [name]).next().value;
const children = (root, name) => Array.from(root.children).filter(el => tag(el) === name);

function extractText(node, names = ['t', 'br', 'cr', 'tab']) {
  const tokens = [];
  for (const el of elements(node, names)) {
    const name = tag(el);
    tokens.push(name === 't' ? el.textContent : name === 'tab' ? '\t' : '\n');
  }
  return tokens.join('');
}

function references(root, rels, kind) {
  const folder = kind === 'xlsx' ? 'xl' : 'ppt';
  const part = kind === 'xlsx' ? 'worksheet' : 'slide';
  const targets = new Map();
  for (const el of children(rels, 'Relationship')) {
    if (!el.getAttribute('Type')?.endsWith('/' + part)) continue;
    if (el.getAttribute('TargetMode') === 'External') continue;
    const id = el.getAttribute('Id'), target = el.getAttribute('Target');
    check(id && target && !targets.has(id));
    const path = target.startsWith('/') ? target.slice(1) : folder + '/' + target.replace(/^\.\//, '');
    check(path.startsWith(folder + '/' + part + 's/') && !path.includes('..'));
    targets.set(id, path);
  }
  const ids = first(root, part === 'slide' ? 'sldIdLst' : 'sheets');
  check(ids);
  return children(ids, part === 'slide' ? 'sldId' : 'sheet').map(item => {
    const attr = Array.from(item.attributes).find(a => a.name.endsWith(':id'));
    return targets.get(attr?.value);
  });
}

function spreadsheet(xml, charge, workbook) {
  const root=xml('xl/workbook.xml','workbook');
  const refs = references(root, xml('xl/_rels/workbook.xml.rels', 'Relationships'), 'xlsx');
  const titles=children(first(root,'sheets'),'sheet');
  const strings = xml('xl/sharedStrings.xml', 'sst', true);
  const shared = strings ? children(strings, 'si').map(el => extractText(el, ['t'])) : [];
  // Styles are optional, but date cells need the number format to avoid
  // exposing Excel's serial day value as an unexplained number. Keep the
  // conversion local and bounded. The 1904 workbook date system is supported.
  const styles = xml('xl/styles.xml', 'styleSheet', true);
  const dateSystem = first(root, 'workbookPr')?.getAttribute('date1904') === '1' ? 1904 : 1900;
  const numFmts = styles && first(styles, 'numFmts');
  const customFormats = numFmts ? children(numFmts, 'numFmt').map(el => [Number(el.getAttribute('numFmtId')), el.getAttribute('formatCode') || '']) : [];
  const customById = new Map(customFormats);
  const builtinDate = id => [14,15,16,17,18,19,20,21,22,27,28,29,30,31,32,33,34,45,46,47].includes(id);
  const isDateFormat = code => /(^|[^a-z])[dy](?:y|d)?|h+[^a-z]*m+|m+[^a-z]*s+/i.test(String(code).replace(/\[[^\]]+\]/g,''));
  const dateSerial = value => {
    const serial = Number(value);
    if (!Number.isFinite(serial) || Math.abs(serial) > 2958465) return null;
    const epoch = dateSystem === 1904 ? Date.UTC(1904, 0, 1) : Date.UTC(1899, 11, 31);
    const day = dateSystem === 1900 && serial >= 60 ? serial - 1 : serial;
    const date = new Date(epoch + day * 86400000);
    if (Number.isNaN(date.getTime())) return null;
    const iso = date.toISOString();
    return serial % 1 ? iso.slice(0, 19).replace('T', ' ') : iso.slice(0, 10);
  };
  const styleDate = cell => {
    const style = Number(cell.getAttribute('s'));
    if (!Number.isInteger(style) || !styles) return false;
    const xfs = first(styles, 'cellXfs');
    const xf = xfs && children(xfs, 'xf')[style];
    if (!xf) return false;
    const id = Number(xf.getAttribute('numFmtId'));
    return builtinDate(id) || isDateFormat(customById.get(id));
  };
  const errors = {0:'#NULL!',7:'#DIV/0!',15:'#VALUE!',23:'#REF!',29:'#NAME?',36:'#NUM!',42:'#N/A'};
  if(!workbook)return {rows:values(refs[0]).rows};
  const included=refs.map((ref,i)=>({ref,name:titles[i].getAttribute('name')||'Sheet'+(i+1),state:titles[i].getAttribute('state')}))
    .filter(x=>x.ref&&(!x.state||x.state==='visible'));
  check(included.length&&included.length<=32&&new Set(included.map(x=>x.ref)).size===included.length,
    'Cần từ 1 đến 32 trang tính hiện, tách biệt.');
  const sheets=included.map(({name,ref})=>({name,...values(ref)}));
  return {rows:sheets[0].rows,sheets};

  function values(ref){
  const sheet = xml(ref, 'worksheet');
  const data = first(sheet, 'sheetData');
  check(data);
  const formulas={};
  const rows = [];
  let h = 1, w = 1, rowNo = 0;
  const outside = 'Trang tính vượt giới hạn 500 hàng hoặc 52 cột.';
  for (const row of children(data, 'row')) {
    rowNo = Number(row.getAttribute('r') || rowNo + 1);
    check(Number.isInteger(rowNo) && rowNo >= 1);
    let column = 0;
    for (const cell of children(row, 'c')) {
      const addr = cell.getAttribute('r');
      if (addr) {
        const [, letters, digits] = /^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(addr) || [];
        check(letters && Number(digits) === rowNo);
        column = 0;
        for (const ch of letters) column = column * 26 + ch.charCodeAt(0) - 64;
      } else column++;
      const type = cell.getAttribute('t');
      const formula=workbook&&first(cell,'f')?.textContent;
      if(formula){
        check(rowNo<=limits.rows&&column<=limits.cols&&formula.length<=limits.cell,outside);
        charge(formula);
        formulas[(rowNo-1)+':'+(column-1)]='='+formula;
        h=Math.max(h,rowNo);w=Math.max(w,column);
      }
      const value = first(cell, 'v')?.textContent;
      let text = value ?? '';
      if (type === 'inlineStr') text = extractText(cell, ['t']);
      else if (type === 's' && text) {
        check(/^\d+$/.test(text) && Number(text) < shared.length);
        text = shared[Number(text)];
      } else if (type === 'b' && text) text = text === '1' ? 'TRUE' : 'FALSE';
      else if (type === 'e' && text) text = errors[Number(text)] || text;
      if (type !== 's' && type !== 'inlineStr' && type !== 'b' && type !== 'e' && text && styleDate(cell)) {
        text = dateSerial(text) ?? text;
      }
      // Preserve the expression as text if the workbook has no cached result.
      if(!text&&formula)text='='+formula;
      if (!text) continue;
      check(rowNo <= limits.rows && column <= limits.cols, outside);
      text = text.replace(/_x([0-9a-f]{4})_/ig, (_, code) => String.fromCharCode(parseInt(code, 16)));
      check(!/[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff\ufffe\uffff]/u.test(text));
      check(text.length <= limits.cell, 'Mỗi ô chỉ chứa tối đa 4.096 ký tự.');
      charge(text);
      const record = rows[rowNo - 1] ??= [];
      check(record[column - 1] == null);
      record[column - 1] = text;
      h = Math.max(h, rowNo);
      w = Math.max(w, column);
    }
  }
  return {rows: Array.from({length: h}, (_, r) => Array.from({length: w}, (_, c) => rows[r]?.[c] ?? '')),formulas};
  }
}

import {knownTheme} from './slide-themes.js';

function presentation(xml, charge) {
  const refs = references(xml('ppt/presentation.xml', 'presentation'), xml('ppt/_rels/presentation.xml.rels', 'Relationships'), 'pptx');
  check(refs.length > 0 && refs.length <= limits.slides && new Set(refs).size === refs.length,
    'Bản trình chiếu cần từ 1 đến 80 trang riêng biệt.');
  const themes = new Set();
  const slides = refs.map(path => {
    const slide = xml(path, 'sld');
    const name = first(slide, 'cSld')?.getAttribute('name');
    themes.add(name?.startsWith('Quanh-') ? name.slice(6) : null);
    const pieces = [];
    for (const shape of elements(slide, ['sp', 'graphicFrame'])) {
      const type = first(shape, 'ph')?.getAttribute('type');
      const lines = Array.from(elements(shape, ['p']), el => extractText(el));
      if (lines.length) pieces.push({heading: type === 'title' || type === 'ctrTitle', text: lines.join('\n')});
    }
    const idx = pieces.findIndex(p => p.heading);
    const title = pieces.splice(idx < 0 ? 0 : idx, 1)[0]?.text || '';
    const body = pieces.map(p => p.text).join('\n');
    check(title.length <= limits.title && body.length <= limits.body,
      'Mỗi trang cho phép 250 ký tự tiêu đề và 4.000 ký tự nội dung.');
    charge(title);
    charge(body);
    return {title, body};
  });
  const [theme] = themes;
  return themes.size === 1 && knownTheme(theme) ? {slides, theme} : {slides};
}

export function parseOffice(kind, parts, wordBody, workbook=false, sections=false) {
  let left = limits.text;
  const charge = str => check((left -= str.length) >= 0, tooLong);
  function xml(name, root, optional = false) {
    if (optional && !parts.has(name)) return null;
    const source = parts.get(name);
    check(source && !/<!DOCTYPE|<!ENTITY|<\?xml-stylesheet/i.test(source));
    const doc = new DOMParser().parseFromString(source, 'application/xml');
    check(doc.documentElement && tag(doc.documentElement) === root && !doc.getElementsByTagName('parsererror').length);
    return doc.documentElement;
  }
  if (kind === 'xlsx') return spreadsheet(xml, charge,workbook);
  if (kind === 'pptx') return presentation(xml, charge);
  check(kind === 'docx');
  const body = first(xml('word/document.xml', 'document'), 'body');
  check(body);
  const text = Array.from(elements(body, ['p']), p => extractText(p)).join('\n');
  if(!sections||!wordBody)charge(text);
  return wordBody?wordBody(body,text):{text};
}
