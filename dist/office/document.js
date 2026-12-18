// No imported markup is inserted into the editor. Decode a small typed tree
// and rebuild each node. Never copy style strings or event attributes.
import {t,node,xml,asData,MiB} from './common.js';
import {equation} from './math.js';
import {readSnapshot,wordContent,parseOffice,writeDocxParts} from './ooxml.js';
const fonts=['Times New Roman','Arial','Calibri','Georgia','Courier New'];
export {fonts};
const tags=new Set('p div br b strong em i u s strike sup sub span font h1 h2 h3 ul ol li blockquote table tbody tr td th hr'.split(' '));
const safeStyle={
  color:/^(#[a-f0-9]{3,6}|rgb\([\d, ]+\))$/i,backgroundColor:/^(#[a-f0-9]{3,6}|rgb\([\d, ]+\))$/i,
  width:/^(?:100|[1-9]?\d(?:\.\d{1,4})?)%$/,
  textAlign:/^(left|right|center|justify)$/,fontWeight:/^(bold|normal|[1-9]00)$/,
  fontStyle:/^(normal|italic)$/,textDecoration:/^(underline|line-through|none)$/,
  fontSize:/^(?:[1-9]\d?(?:\.\d+)?(?:pt|px)|(?:xx?-)?(?:small|large)|medium)$/,
  lineHeight:/^(1|1.15|1.5|2)$/,marginLeft:/^\d{1,3}px$/,textIndent:/^\d{1,2}mm$/,marginBottom:/^\d{1,2}pt$/
};
const pageSizes={A4:[210,297],A5:[148,210],Letter:[215.9,279.4]};
export const pageDefault={paper:'A4',landscape:false,margin:20,header:'',footer:'',numbers:false};
export function plain(text=''){
 if(text.length>200000)throw Error(t('Văn bản quá dài.','Text too long.'));
 return {schema:1,page:{...pageDefault},blocks:text.split(/\r?\n/).map(s=>({tag:'p',kids:[s||{tag:'br'}]}))};
}
export function pageMM(page){
 const [w,h]=pageSizes[page.paper];return page.landscape?[h,w]:[w,h];
}
function ok(b){if(!b)throw Error(t('Dữ liệu Quanh Docs không hợp lệ hoặc vượt giới hạn.','Invalid or oversized Quanh Docs data.'))}
function styleOf(s){
 const result={};
 if(!s)return result;
 for(const [k,re] of Object.entries(safeStyle))if(typeof s[k]==='string'&&re.test(s[k]))result[k]=s[k];
 const f=String(s.fontFamily||'').replace(/["']/g,'');
 if(fonts.includes(f))result.fontFamily=f;
 return result;
}
export function httpsURL(value){
  ok(typeof value==='string'&&value.length<=2048);
  const u=new URL(value);
  ok(u.protocol==='https:'&&!u.username&&!u.password&&u.href.length<=2048);
  return u.href;
}
export function sanitize(doc,images){
 ok(doc?.schema===1&&Array.isArray(doc.blocks)&&doc.page);
 const p=doc.page;
 ok(Object.hasOwn(pageSizes,p.paper)&&Number.isInteger(p.margin)&&p.margin>=8&&p.margin<=40);
 ok([p.header,p.footer].every(v=>typeof v==='string'&&v.length<=240));
 let count=0,size=0,chars=0,math=0,cell=0;
 const page={paper:p.paper,margin:p.margin,landscape:p.landscape===true,header:p.header,footer:p.footer,numbers:p.numbers===true};
 function clean(o,depth=0){
  ok(++count<=25000&&depth<40);
  if(typeof o==='string'){chars+=o.length;ok(chars<=200000);return o}
  ok(o&&typeof o==='object');
  const tag=o.tag;
  if(tag==='a'){
    ok(typeof o.label==='string'&&o.label.length<=2048);
    chars+=o.label.length;ok(chars<=200000);
    return {tag,label:o.label,href:httpsURL(o.href)};
  }
  if(tag==='math'){
    ok(++math<=200&&typeof o.tex==='string'&&o.tex.length<=2048);
    equation(o.tex);
    return {tag,tex:o.tex};
  }
  if(tag==='math-review'){
    ok(++math<=200&&Number.isInteger(o.index)&&o.index>=1&&o.index<=200000);
    return {tag,index:o.index};
  }
  if(tag==='img'){
    const src=images?images[o.idx]:o.src;
    ok(typeof src==='string'&&src.length<5.6*MiB&&/^data:image\/(png|jpeg);base64,[a-z0-9+/]+=*$/i.test(src));
    ok((size+=src.length)<13.34*MiB);
    ok([o.w,o.h].every(n=>Number.isInteger(n)&&n>0&&n<=2400));
    return {tag,src,w:o.w,h:o.h};
  }
  ok(tags.has(tag));if(tag==='td'||tag==='th')ok(++cell<=2000);
  const r={tag};
  if(o.style)r.style=styleOf(o.style);
  if(o.kids){ok(Array.isArray(o.kids));r.kids=o.kids.map(c=>clean(c,depth+1))}
  return r;
 }
 return {schema:1,page,blocks:doc.blocks.map(o=>clean(o))};
}
function reviewText(index){
 return t('[Công thức Word số '+index+' · cần đối chiếu bản gốc]','[Word equation '+index+' · check original]');
}
export function reviews(doc){
 const list=[];
 function visit(part){
  if(part.tag==='math-review')list.push(part.index);
  part.kids?.forEach(visit);
 }
 doc.blocks.forEach(visit);return list;
}
export function mathNode(tex){
 const m=node('span','eq');m.dataset.tex=tex;m.contentEditable='false';m.tabIndex=0;
 m.setAttribute('role','button');m.setAttribute('aria-label',t('Sửa công thức ','Edit equation ')+tex);
 // Markup comes exclusively from our bounded, untrusted-mode KaTeX renderer.
 m.innerHTML=equation(tex).html;
 return m;
}
export function materialize(tree){
 if(typeof tree==='string')return document.createTextNode(tree);
 if(tree.tag==='math')return mathNode(tree.tex);
 if(tree.tag==='math-review'){
   const m=node('span','eq-review',reviewText(tree.index));
   m.dataset.index=tree.index;m.tabIndex=0;m.contentEditable='false';m.setAttribute('role','button');
   m.title=t('Bấm để thay bằng công thức đúng.','Click to supply the correct equation.');
   return m;
 }
 const o=node(tree.tag);
 if(tree.tag==='a'){
   o.href=httpsURL(tree.href);o.rel='noopener noreferrer';o.target='_blank';o.textContent=tree.label;
 }else if(tree.tag==='img'){
   o.src=tree.src;o.width=tree.w;o.height=tree.h;o.alt=t('Hình minh họa','Illustration');
 }else{
   Object.assign(o.style,tree.style);
   for(const c of tree.kids||[])o.append(materialize(c));
 }
 return o;
}
export function capture(parent){
 function visit(o){
  if(o.nodeType===3)return o.nodeValue;
  if(o.nodeType!==1)return '';
  if(o.classList.contains('eq'))return {tag:'math',tex:o.dataset.tex};
  if(o.classList.contains('eq-review'))return {tag:'math-review',index:Number(o.dataset.index)};
  if(o.tagName==='IMG')return {tag:'img',src:o.getAttribute('src'),w:+o.getAttribute('width'),h:+o.getAttribute('height')};
  const tag=o.localName;
  if(tag==='a'){
   try{return {tag,label:o.textContent,href:httpsURL(o.href)}}catch{return o.textContent}
  }
  const r={tag:tags.has(tag)?tag:'span'};
  const s=styleOf(o.style);
  if(tag==='font'){
   if(fonts.includes(o.face))s.fontFamily=o.face;
   if(o.color&&safeStyle.color.test(o.color))s.color=o.color;
   if(/^[1-7]$/.test(o.size))s.fontSize=[0,8,10,12,14,18,24,36][+o.size]+'pt';
  }
  if(Object.keys(s).length)r.style=s;
  if(o.childNodes.length)r.kids=Array.from(o.childNodes,visit);
  return r;
 }
 return Array.from(parent.childNodes,visit);
}
export async function readDoc(file,signal,options={}){
 const found=await readSnapshot(file,signal);
 if(found){
   const images=await Promise.all(found.images.map(asData));
   return {doc:sanitize(JSON.parse(found.snapshot),images),full:true};
 }
 const {importWord,wordSection}=await import('./word-import.js');
 const {xml,media}=await wordContent(file,signal);
 for(const image of new Set(media.values()))image.src=await asData(image.blob);
 signal?.throwIfAborted();
 return parseOffice('docx',new Map([['word/document.xml',xml]]),(body,text)=>{
   const report={};
   const {before}=wordSection(body,options.part);
   const doc=sanitize(importWord(body,pageDefault,{...options,media,report,before}));
   return {doc,previousText:text,full:false,report};
 },false,true);
}
export function textOf(doc){
 function content(o){
  if(typeof o==='string')return o;
  if(o.tag==='math')return o.tex;
  if(o.tag==='math-review')return reviewText(o.index);
  if(o.tag==='a')return o.label+' ('+o.href+')';
  if(o.tag==='img')return t('[Ảnh]','[Image]');
  if(o.tag==='br'||o.tag==='hr')return '\n';
  return (o.kids||[]).map(content).join(o.tag==='tr'?'\t':'')+(/^(p|div|h[1-3]|li|tr)$/.test(o.tag)?'\n':'');
 }
 return doc.blocks.map(content).join('');
}
function color(s){
 if(s.startsWith('#'))return (s.length===4?s.slice(1).split('').map(v=>v+v).join(''):s.slice(1)).toUpperCase();
 return s.match(/\d+/g).map(n=>Number(n).toString(16).padStart(2,'0')).join('').toUpperCase();
}
function run(text,path){
 const tags=path.map(n=>n.tag);
 const has=(...options)=>options.some(k=>tags.includes(k));
 const s=Object.assign({},...path.map(n=>n.style));
 const font=s.fontFamily||'Times New Roman';
 const size=s.fontSize&&parseFloat(s.fontSize);
 const pt=size?size*(s.fontSize.endsWith('px')?.75:1):0;
 const props=[
  '<w:rFonts w:ascii="'+font+'" w:hAnsi="'+font+'"/>',
  has('b','strong','th')||s.fontWeight==='bold'||+s.fontWeight>=600?'<w:b/>':'',
  has('em','i')||s.fontStyle==='italic'?'<w:i/>':'',
  has('strike','s')||s.textDecoration==='line-through'?'<w:strike/>':'',
  s.color?'<w:color w:val="'+color(s.color)+'"/>':'',
  pt?'<w:sz w:val="'+Math.round(pt*2)+'"/>':'',
  has('u')||s.textDecoration==='underline'?'<w:u w:val="single"/>':'',
  s.backgroundColor?'<w:shd w:val="clear" w:fill="'+color(s.backgroundColor)+'"/>':'',
  has('sup','sub')?'<w:vertAlign w:val="'+(has('sup')?'superscript':'subscript')+'"/>':''
 ].join('');
 const v=xml(text).replaceAll('\t','</w:t><w:tab/><w:t xml:space="preserve">').replaceAll('\n','</w:t><w:br/><w:t xml:space="preserve">');
 return '<w:r><w:rPr>'+props+'</w:rPr><w:t xml:space="preserve">'+v+'</w:t></w:r>';
}
function picture(o,idx,max){
 const ratio=Math.min(1,max/o.w,770/o.h);
 const dim=' cx="'+Math.round(o.w*9525*ratio)+'" cy="'+Math.round(o.h*9525*ratio)+'"';
 const name=' id="'+idx+'" name="Image '+idx+'"';
 return '<w:r><w:drawing><wp:inline><wp:extent'+dim+'/><wp:docPr'+name+'/>'+
 '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture">'+
 '<pic:pic><pic:nvPicPr><pic:cNvPr'+name+'/><pic:cNvPicPr/></pic:nvPicPr>'+
 '<pic:blipFill><a:blip r:embed="rIdImage'+idx+'"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>'+
 '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext'+dim+'/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr>'+
 '</pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
}
export function forWord(input,signal){
 const doc=sanitize(input),images=[],hyperlinks=[];
 const [width,height]=pageMM(doc.page);
 const mm=n=>Math.round(n*1440/25.4),margin=mm(doc.page.margin);
 const usable=width-2*doc.page.margin;
 let unsupported=0;
 const rowTag=/^(p|h[1-3]|div|ul|ol|li|table|tr|blockquote|hr)$/;
 function inline(o,path){
   if(typeof o==='string')return run(o,path);
   if(o.tag==='br')return '<w:r><w:br/></w:r>';
   if(o.tag==='math-review')return run(reviewText(o.index),[...path,{style:{color:'#9D270D',backgroundColor:'#FFF2D7'}}]);
   if(o.tag==='a'){
    const id=hyperlinks.push(o.href);
    return '<w:hyperlink r:id="rIdLink'+id+'">'+run(o.label,[...path,{tag:'u',style:{color:'#1955C6'}}])+'</w:hyperlink>';
   }
   if(o.tag==='math'){
    const eq=equation(o.tex);
    if(eq.omml)return eq.omml;
    unsupported++;return run(o.tex,path);
   }
   if(o.tag==='img'){
    const bytes=Uint8Array.from(atob(o.src.split(',')[1]),ch=>ch.charCodeAt(0));
    o.idx=images.length;images.push({bytes,extension:o.src.startsWith('data:image/png')?'png':'jpeg'});
    delete o.src;
    return picture(o,images.length,usable*96/25.4);
   }
   return (o.kids||[]).map(c=>inline(c,[...path,o])).join('');
 }
 function para(value,path){
  const o=path.at(-1)||{},s=o.style||{};
  const num=path.findLast(k=>['ol','ul'].includes(k.tag));
  const props=[
   /^h[123]$/.test(o.tag)?'<w:pStyle w:val="Heading'+o.tag[1]+'"/>':'',
   num?'<w:numPr><w:ilvl w:val="0"/><w:numId w:val="'+(num.tag==='ol'?2:1)+'"/></w:numPr>':'',
   '<w:spacing w:after="'+Math.round(20*parseFloat(s.marginBottom||6))+'" w:line="'+Math.round(240*(s.lineHeight||1.15))+'" w:lineRule="auto"/>',
   s.textIndent?'<w:ind w:firstLine="'+mm(parseFloat(s.textIndent))+'"/>':'',
   s.textAlign?'<w:jc w:val="'+(s.textAlign==='justify'?'both':s.textAlign)+'"/>':''
  ].join('');
  return '<w:p><w:pPr>'+props+'</w:pPr>'+value+'</w:p>';
 }
 function blocks(items,path=[]){
  let result='',part='';
  const flush=()=>{if(part){result+=para(part,path);part=''}};
  for(const o of items){
    if(!rowTag.test(o.tag)){part+=inline(o,path);continue}
    flush();
    const children=o.kids||[];
    if(o.tag==='hr'){result+='<w:p><w:r><w:br w:type="page"/></w:r></w:p>';continue}
    if(o.tag==='table'){
      const rows=children.flatMap(c=>c.tag==='tbody'?c.kids||[]:[c]).filter(c=>c.tag==='tr');
      const n=Math.max(1,...rows.map(r=>r.kids?.length||0));
      const weights=(rows[0]?.kids||[]).map(c=>parseFloat(c.style?.width)||0);
      const ratio=weights.reduce((a,b)=>a+b,0);
      const widths=Array.from({length:n},(_,i)=>Math.round(mm(usable)*
        (weights.length===n&&weights.every(v=>v>0)?weights[i]/ratio:1/n)));
      result+='<w:tbl><w:tblPr><w:tblW w:w="5000" w:type="pct"/><w:tblBorders>'+
        ['top','left','bottom','right','insideH','insideV'].map(b=>'<w:'+b+' w:val="single" w:sz="6" w:color="6B8295"/>').join('')+
        '</w:tblBorders></w:tblPr><w:tblGrid>'+widths.map(w=>'<w:gridCol w:w="'+w+'"/>').join('')+'</w:tblGrid>';
      for(const r of rows){
        result+='<w:tr>'+((r.kids||[]).some(c=>c.tag==='th')?'<w:trPr><w:tblHeader/></w:trPr>':'');
        for(const [i,cell] of (r.kids||[]).entries()){
          const fill=cell.style?.backgroundColor;
          result+='<w:tc><w:tcPr><w:tcW w:w="'+widths[i]+'" w:type="dxa"/>'+
            (fill?'<w:shd w:val="clear" w:fill="'+color(fill)+'"/>':'')+'</w:tcPr>'+
            (blocks(cell.kids||[],[cell])||'<w:p/>')+'</w:tc>';
        }
        result+='</w:tr>';
      }
      result+='</w:tbl>';continue;
    }
    result+=blocks(children,[...path,o])||'<w:p/>';
  }
  flush();return result;
 }
 const body=blocks(doc.blocks);
 const snapshot=JSON.stringify(doc);
 const withCopy=new TextEncoder().encode(snapshot).length<=MiB;
 const options={signal,hyperlinks,top:margin,left:margin,right:margin,bottom:margin,width:mm(width),height:mm(height),
   header:doc.page.header,footer:doc.page.footer,numbers:doc.page.numbers,snapshot:withCopy?snapshot:''};
 return {unsupported,unresolved:reviews(doc).length,withCopy,make:()=>writeDocxParts(body,images,options)};
}
