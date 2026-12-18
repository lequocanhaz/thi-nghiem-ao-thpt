// Read OpenDocument content without applying document-provided resources,
// styles, macros, scripts, formula instructions or external relationships.
import {t} from './common.js';
import {plain,sanitize} from './document.js';
import {parseXML,mathML} from './text-import.js';
import {limits,readOpenDocument} from './ooxml.js';

const children=(root,...names)=>Array.from(root.children).filter(el=>names.includes(el.localName));
const attr=(node,key)=>Array.from(node.attributes).find(a=>a.localName===key)?.value;
function bad(){throw Error(t('OpenDocument chưa hỗ trợ cấu trúc hoặc kích thước này.','Unsupported OpenDocument structure or size.'))}
export async function readODF(file,flat,signal){
  const parts=flat?new Map([['content.xml',flat]]):await readOpenDocument(file,signal);
  const root=parseXML(parts.get('content.xml'));
  const body=children(root,'body')[0],content=body&&children(body,'text','spreadsheet','presentation')[0];
  if(!content||root.namespaceURI!=='urn:oasis:names:tc:opendocument:xmlns:office:1.0')bad();
  if(root.getElementsByTagNameNS('*','script').length)bad();
  const skipped=new Set(['annotation','tracked-changes','deletion','scripts','script','event-listeners','binary-data','image','object-ole','applet','notes']);
  let left=25000,total=limits.text,cells=0,math=0,repeated=0;
  function check(depth){
    if(--left<0||depth>38)bad();
  }
  function charge(s){
    if((total-=s.length)<0)bad();
    return s;
  }
  function repeat(el,which){
    const n=Number(attr(el,'number-'+which+'-repeated')??1);
    if(!Number.isInteger(n)||n<1||n>1048576)bad();
    return n;
  }
  function inline(el,depth=0,doc=false){
    check(depth);
    if(el.nodeType===3)return [charge(el.data)];
    if(el.nodeType!==1||skipped.has(el.localName))return [];
    const tag=el.localName;
    if(tag==='line-break')return [doc?{tag:'br'}:'\n'];
    if(tag==='tab')return ['\t'];
    if(tag==='s'){
      const n=Number(attr(el,'c')??1);
      if(!Number.isInteger(n)||n>4096||n<1)bad();
      return [charge(' '.repeat(n))];
    }
    if(tag==='math'||tag==='object'){
      if(++math>200)bad();
      try{
        let element=el;
        if(tag==='object'){
          const href=attr(el,'href')?.replace(/^\.\//,'');
          if(href){
            if(!/^Object \d+$/.test(href)||!parts.has(href+'/content.xml'))bad();
            element=parseXML(parts.get(href+'/content.xml'));
          }else element=el.getElementsByTagNameNS('*','math')[0];
        }
        if(element?.localName!=='math')bad();
        const result=mathML(element);
        return [doc?result:result.tex];
      }catch{return [t('[Đối tượng cần kiểm tra trong bản gốc]','[Check object in original]')]}
    }
    return Array.from(el.childNodes).flatMap(e=>inline(e,depth+1,doc));
  }
  const plainText=el=>children(el,'p','h').map(p=>inline(p).join('')).join('\n');
  function rowNodes(table){
    const result=[];
    function collect(el,depth){
      check(depth);
      for(const child of el.children){
        if(child.localName==='table-row')result.push(child);
        else if(['table-header-rows','table-row-group','table-rows'].includes(child.localName))collect(child,depth+1);
      }
    }
    collect(table,0);return result;
  }
  function tableData(table,doc){
    let index=0,max=1;
    const rows=[];
    for(const row of rowNodes(table)){
      check(1);
      const count=repeat(row,'rows');
      let c=0;
      const values=[];
      for(const cell of children(row,'table-cell','covered-table-cell')){
        check(2);
        const k=repeat(cell,'columns');
        let value;
        if(doc){
          const kids=children(cell,'p','h').map(p=>({tag:'p',kids:inline(p,0,true)}));
          value={tag:'td',kids:kids.length?kids:[{tag:'p',kids:[{tag:'br'}]}]};
        }else{
          value=plainText(cell)||attr(cell,'string-value')||attr(cell,'value')||attr(cell,'date-value')||attr(cell,'boolean-value')||attr(cell,'time-value')||'';
          if(!value){c+=k;continue}
          if(value.length>limits.cell)bad();
        }
        if(c+k>(doc?2000:limits.cols)||index+count>(doc?2000:limits.rows))bad();
        if(doc&&(cells+=k*count)>2000)bad();
        if(!doc&&(repeated+=value.length*count*k)>limits.text)bad();
        for(let j=0;j<k;j++)values[c+j]=value;
        c+=k;
      }
      if(values.length){
        max=Math.max(max,values.length);
        for(let j=0;j<count;j++)rows[index+j]=values.slice();
      }
      index+=count;
    }
    if(doc){
      return {tag:'table',kids:[{tag:'tbody',kids:rows.filter(Boolean).map(kids=>({tag:'tr',kids}))}]};
    }
    return Array.from({length:Math.max(1,rows.length)},(_,r)=>Array.from({length:max},(_,c)=>rows[r]?.[c]??''));
  }
  if(content.localName==='spreadsheet'){
    const tables=children(content,'table');
    if(!tables.length||tables.length>32)bad();
    const sheets=tables.map((el,i)=>({name:attr(el,'name')||'Sheet'+(i+1),rows:tableData(el,false)}));
    return {kind:'xlsx',data:{rows:sheets[0].rows,sheets}};
  }
  if(content.localName==='presentation'){
    const pages=children(content,'page');
    if(!pages.length||pages.length>limits.slides)bad();
    const slides=pages.map(page=>{
      const lines=[];
      function walk(el,depth){
        check(depth);
        if(skipped.has(el.localName))return;
        if(el.localName==='p'||el.localName==='h'){
          const text=inline(el).join('');
          if(text.trim())lines.push(text);
          return;
        }
        for(const e of el.children)walk(e,depth+1);
      }
      walk(page,0);
      const title=lines.shift()||'',body=lines.join('\n');
      if(title.length>limits.title||body.length>limits.body)bad();
      return {title,body};
    });
    return {kind:'pptx',data:{slides}};
  }
  const doc=plain();
  doc.blocks=[];
  function visit(el,depth){
    check(depth);
    if(skipped.has(el.localName))return;
    const tag=el.localName;
    if(tag==='table'){
      doc.blocks.push(tableData(el,true));return;
    }
    if(tag==='p'||tag==='h'){
      const level=Math.min(3,Math.max(1,parseInt(attr(el,'outline-level'),10)||1));
      const kids=inline(el,depth,true);
      doc.blocks.push({tag:tag==='p'?'p':'h'+level,kids:kids.length?kids:[{tag:'br'}]});
      return;
    }
    for(const child of el.children)visit(child,depth+1);
  }
  visit(content,0);
  if(!doc.blocks.length)bad();
  return {kind:'docx',data:sanitize(doc)};
}
