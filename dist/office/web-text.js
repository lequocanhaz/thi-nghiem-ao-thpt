// Convert HTML/XHTML/EPUB chapters into a bounded document tree.
// Imported markup never reaches the live document and no URL is fetched.
import {plain,sanitize} from './document.js';
import {inlineMath} from './text-import.js';
import {t} from './common.js';
import {readBookPart} from './ooxml.js';

const ignored=new Set(['script','style','link','base','meta','title','template','iframe','object','embed','svg','canvas','video','audio','source']);
const blocks=new Set(['p','div','article','section','header','footer','aside','main','blockquote','li','h1','h2','h3','h4','h5','h6','pre','hr']);
function mathText(el){const annotation=el.querySelector('annotation[encoding="application/x-tex"]');return annotation?.textContent?.trim()||el.textContent||''}
export function projectHTML(source){
  if(typeof source!=='string'||source.length>4*1024**2)throw Error(t('Trang quá lớn hoặc không hợp lệ.','Chapter is too large or invalid.'));
  const doc=new DOMParser().parseFromString(source,'text/html');
  if(!doc.body)throw Error(t('Không đọc được nội dung trang.','Could not read chapter.'));
  const result=plain();result.blocks=[];let count=0;const budget={count:0,skipped:0};
  function inline(el){
    if(++count>25000)return [];
    if(el.nodeType===3)return inlineMath(el.data,budget);
    if(el.nodeType!==1||ignored.has(el.localName)||el.hidden)return [];
    if(el.localName==='math'){
      const tex=mathText(el);const parsed=inlineMath('$'+tex+'$',budget);
      return parsed;
    }
    if(el.localName==='br')return ['\n'];
    if(el.localName==='img')return [];
    return Array.from(el.childNodes).flatMap(inline);
  }
  function add(el,tag){
    const kids=Array.from(el.childNodes).flatMap(inline);
    if(kids.some(x=>typeof x==='string'&&x.trim()))result.blocks.push({tag,kids});
  }
  function visit(el,depth=0){
    if(++count>25000||depth>40)return;
    if(el.nodeType!==1||ignored.has(el.localName)||el.hidden)return;
    const name=el.localName;
    if(name==='table'){
      const trs=[...el.querySelectorAll(':scope > tbody > tr,:scope > tr')].slice(0,500);
      const rows=trs.map(tr=>({tag:'tr',kids:[...tr.children].slice(0,52).map(td=>({tag:/^th$/i.test(td.localName)?'th':'td',kids:[{tag:'p',kids:inline(td)}]}))}));
      if(rows.length)result.blocks.push({tag:'table',kids:[{tag:'tbody',kids:rows}]});
      return;
    }
    if(blocks.has(name)){
      if(name==='hr'){result.blocks.push({tag:'hr'});return}
      add(el,/^h[1-3]$/.test(name)?name:name==='li'?'li':'p');return;
    }
    for(const child of el.children)visit(child,depth+1);
  }
  for(const child of doc.body.children)visit(child);
  if(!result.blocks.length&&doc.body.textContent?.trim())result.blocks.push({tag:'p',kids:[doc.body.textContent.trim()]});
  if(!result.blocks.length)throw Error(t('Trang không có nội dung chữ.','Chapter has no readable text.'));
  if(budget.count>200)throw Error(t('Một chương có hơn 200 công thức. Hãy mở theo phần.','A chapter has more than 200 equations. Open it in sections.'));
  return {data:sanitize(result),skipped:budget.skipped};
}
export async function readChapter(file,part=0,signal){
  const chapters=await readBookPart(file,'manifest',signal);
  if(!chapters?.length)throw Error(t('Sách EPUB không có chương đọc được.','EPUB has no readable chapters.'));
  const index=Number.isInteger(part)?part:0;
  if(index<0||index>=chapters.length)throw Error(t('Chương EPUB không tồn tại.','EPUB chapter not found.'));
  const source=await readBookPart(file,chapters[index].path,signal);
  return source;
}
