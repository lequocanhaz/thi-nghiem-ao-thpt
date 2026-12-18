// Identify structured formats by their bytes. An extension is a hint for
// plain text only. Never run scripts, document actions or embedded objects.
import {t,MiB,node,button,popup} from './common.js';
import {inspectPackage,limits} from './ooxml.js';

export const raster=['png','jpeg','webp','gif','bmp'];
const zipExt=['docx','pptx','xlsx','dotx','ppsx','potx','xltx','odt','ods','odp','ott','ots','otp','epub'];
const textExt=['txt','html','htm','xhtml','md','markdown','tex','latex','rtf','csv','tsv','json','xml','mml','mathml','fods','fodt','fodp'];
const matches=(bytes,key,from=0)=>[...key].every((s,i)=>bytes[i+from]===s.charCodeAt(0));
function invalid(){
  throw Error(t('Tệp hỏng hoặc không đúng định dạng. Hãy kiểm tra lại bản gốc.','Invalid or damaged file. Check your original.'));
}
function asText(bytes){
  const encoding=matches(bytes,'\xFF\xFE')?'utf-16le':matches(bytes,'\xFE\xFF')?'utf-16be':'utf-8';
  const text=new TextDecoder(encoding,{fatal:true}).decode(bytes);
  if(/[\0-\x08\x0B\x0E-\x1F\x7F]/u.test(text))invalid();
  return text.replace(/\r\n?/g,'\n');
}
export async function identify(file,signal){
  if(!file.size)throw Error(t('Tệp trống. Hãy mở bản khác.','This file is empty. Choose another copy.'));
  const ext=(file.name.match(/\.([a-z\d]{1,16})$/i)?.[1]||'').toLowerCase();
  const head=new Uint8Array(await file.slice(0,1024).arrayBuffer());
  signal?.throwIfAborted();
  if(matches(head,'%PDF-')||/^\s*%PDF-\d\.\d/.test(new TextDecoder().decode(head))){
    if(file.size>64*MiB)throw Error(t('PDF tối đa 64 MiB. Hãy chia thành nhiều phần.','PDF limit is 64 MiB. Split the file first.'));
    if(!/^\s*%PDF-\d\.\d/.test(new TextDecoder().decode(head))||!(await file.slice(-4096).text()).includes('%%EOF'))invalid();
    return {type:'pdf'};
  }
  if(file.size>16*MiB)throw Error(t('Tệp này vượt 16 MiB. Hãy chia nhỏ hoặc lưu PDF tối đa 64 MiB.',
    'File exceeds 16 MiB. Split it or use a PDF up to 64 MiB.'));
  if(matches(head,'PK\x03\x04'))return {type:await inspectPackage(file,signal)};
  if(matches(head,'\x89PNG\r\n\x1A\n'))return {type:'png'};
  if(matches(head,'\xff\xd8\xff'))return {type:'jpeg'};
  if(matches(head,'RIFF')&&matches(head,'WEBP',8))return {type:'webp'};
  if(matches(head,'GIF89a')||matches(head,'GIF87a'))return {type:'gif'};
  if(matches(head,'BM')&&file.size>=26&&new DataView(head.buffer).getUint32(2,true)===file.size)return {type:'bmp'};
  if(matches(head,'\xD0\xCF\x11\xE0\xA1\xB1\x1A\xE1'))return {type:'ole'};
  if(['docm','pptm','xlsm','dotm','xlam','xltm','ppsm'].includes(ext))invalid();
  if(matches(head,'{\\rtf'))return {type:'rtf'};
  if(file.size>MiB&&ext!=='json')throw Error(t('Tệp văn bản tối đa 1 MiB.','Maximum text file size is 1 MiB.'));
  let text;
  try{text=asText(new Uint8Array(await file.arrayBuffer()))}
  catch{
    throw Error(t('Chưa đọc được tệp nhị phân này. Với văn bản, hãy lưu UTF-8 hoặc UTF-16 có BOM.',
      'Unsupported binary data. For text, use UTF-8 or UTF-16 with BOM.'));
  }
  const start=text.trimStart().slice(0,2048).replace(/^<\?xml[^>]*>\s*/i,'');
  if(/^<(?:!doctype\s+html|html[\s>]|head[\s>]|body[\s>])/i.test(start))return {type:'html',text};
  if(/^<(?:\w+:)?math[\s>]/i.test(start))return {type:'mml',text};
  if(/^<(?:\w+:)?document[\s>]/.test(start)&&start.includes('urn:oasis:names:tc:opendocument:xmlns:office:1.0'))return {type:'flat',text};
  if(zipExt.includes(ext)||[...raster,'jpg','pdf','rtf'].includes(ext))invalid();
  if(ext==='doc'&&/^<(?:table|p)\b/i.test(start))return {type:'html',text};
  if(['doc','ppt','xls','wps','pages','numbers','key'].includes(ext))invalid();
  if(ext==='json'||/^\{\s*"(?:schema|questions)"\s*:/.test(start))return {type:'json',text};
  if(text.length>limits.text&&!['html','htm','xhtml','xml','mml','fods','fodt','fodp','csv','tsv'].includes(ext))invalid();
  if(!textExt.includes(ext))return {type:'text-preview',text};
  return {type:ext,text};
}

export function previewText(file,text,save){
  const {body,d,show}=popup(t('Xem dưới dạng văn bản','View as plain text'));
  body.append(node('strong','',file.name.slice(0,180)),
    node('p','muted',t('Định dạng này chưa có trình sửa riêng. Chỉ hiển thị chữ, không thực thi nội dung.','There is no dedicated editor for this format. Displaying text only without executing it.')));
  const sample=node('textarea');sample.value=text;sample.readOnly=true;sample.rows=10;
  sample.setAttribute('aria-label',t('Văn bản thuần','Plain text'));
  const actions=node('div','actions');
  actions.append(button(t('Đóng','Close'),()=>d.close()),button(t('Tạo bản văn bản trong Docs','Create a text copy in Docs'),async()=>{
    d.close();await save();
  },'primary'));
  body.append(sample,actions);show();
}

export function delimited(source,ext){
  const bad=()=>{throw Error(t('Bảng dữ liệu không hợp lệ hoặc vượt 500 hàng × 52 cột.','Invalid data or more than 500 rows × 52 columns.'))};
  let separator=ext==='tsv'?'\t':',';
  const setting=/^sep=([,;\t])\n/i.exec(source);
  if(setting){separator=setting[1];source=source.slice(setting[0].length)}
  else if(ext!=='tsv'){
    const votes=new Map([[',',0],[';',0],['\t',0]]);
    let open=false;
    for(const ch of source){
      if(ch==='"')open=!open;
      if(open)continue;
      if(ch==='\n')break;
      if(votes.has(ch))votes.set(ch,votes.get(ch)+1);
    }
    separator=[...votes].sort((a,b)=>b[1]-a[1])[0][0];
  }
  const rows=[];
  let quoted=false,closed=false,value='',row=[],width=0,total=0;
  function cell(){
    if(row.length>=limits.cols||value.length>limits.cell||(total+=value.length)>limits.text)bad();
    row.push(value);value='';closed=false;
  }
  function line(){
    cell();
    if(rows.length>=limits.rows)bad();
    width=Math.max(width,row.length);rows.push(row);row=[];
  }
  for(let i=0;i<source.length;i++){
    const c=source[i];
    if(quoted){
      if(c!=='"')value+=c;
      else if(source[i+1]==='"'){value+='"';i++}
      else{closed=true;quoted=false}
    }else if(c===separator)cell();
    else if(c==='\n')line();
    else if(closed)bad();
    else if(!value&&c==='"')quoted=true;
    else value+=c;
  }
  if(quoted)bad();
  if(!source.endsWith('\n')||!rows.length)line();
  for(const cells of rows)while(cells.length<width)cells.push('');
  return {rows};
}

export function saveDelimited(rows,type){
  const sep=type==='tsv'?'\t':',';
  let escaped=0;
  const cell=value=>{
    let text=value.replace(/\r\n?/g,'\n');
    // A quoted CSV field can still be interpreted as a spreadsheet formula.
    if((/^\s*[=+@-]/.test(text)&&!/^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(text))||/^[\t\n]/.test(text)){
      text="'"+text;escaped++;
    }
    return '"'+text.replaceAll('"','""')+'"';
  };
  const data=rows.map(row=>row.map(cell).join(sep)).join('\r\n');
  return {escaped,blob:new Blob(['\uFEFF',data],{type:(type==='tsv'?'text/tab-separated-values':'text/csv')+';charset=utf-8'})};
}
