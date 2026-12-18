// Data-only projections of Word 97+, BIFF8 and PowerPoint 97+. See MS-DOC
// (FibRgLw97, Clx), MS-XLS (BoundSheet8, SST) and MS-PPT (UserEditAtom).
// Run in the same time-limited worker as the ZIP readers. No VBA, embedded
// objects, DDE instructions, formula evaluation or re-use of original bytes.
import {compound,reader,requirePart as check,encrypted,macro} from './compound.js';
import {limits} from './ooxml.js';

const utf16=new TextDecoder('utf-16le',{fatal:true,ignoreBOM:true});
const ansi=new TextDecoder('windows-1252');
const outside='Tệp vượt giới hạn chỉnh sửa. Hãy chia nhỏ hoặc lưu thành PDF.';
const noText='Chưa thấy chữ trong phần nội dung chính. Hãy lưu thành PDF để xem ảnh và bố cục.';
const invalid=/[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff\ufffe\uffff]/u;
function valid(text){
  check(!invalid.test(text));return text.replace(/\r\n?/g,'\n');
}
export function readLegacy(bytes){
  const c=compound(bytes);
  const kinds=['WordDocument','Workbook','PowerPoint Document'].filter(c.has);
  check(kinds.length===1,'Tệp nhị phân này chưa được hỗ trợ. Hãy thử DOCX, XLSX, PPTX hoặc PDF.');
  if(kinds[0]==='WordDocument')return {kind:'docx',text:word(c)};
  if(kinds[0]==='Workbook')return {kind:'xlsx',data:excel(c.read('Workbook'))};
  return {kind:'pptx',data:powerpoint(c)};
}

function word(container){
  const doc=reader(container.read('WordDocument')),flags=doc.u16(10);
  check(doc.u16(0)===0xa5ec&&doc.u16(2)>=0xc1&&doc.u16(2)<=0x112);
  check(!(flags&0x8100),encrypted);
  check(doc.u16(32)===14&&doc.u16(62)===22&&doc.u16(152)>=34);
  const count=doc.u32(76);
  check(count>0,noText);
  check(count<=limits.text,outside);
  const lo=doc.u32(24),hi=doc.u32(28);
  check(lo>=512&&lo<hi&&hi<=doc.length);
  const table=reader(container.read(flags&512?'1Table':'0Table'));
  const clx=reader(table.part(doc.u32(418),doc.u32(422)));
  let p=0;
  while(clx.u8(p)===1)p+=3+clx.u16(p+1);
  check(clx.u8(p)===2);
  const size=clx.u32(p+1),n=(size-4)/12;
  check(Number.isInteger(n)&&n>0&&n<=25000&&p+5+size===clx.length);
  const cp=i=>clx.u32(p+5+4*i);
  check(cp(0)===0&&cp(n)>=count);
  let text='';
  for(let i=0;i<n&&cp(i)<count;i++){
    const at=cp(i),end=Math.min(count,cp(i+1));
    check(end>at&&at===text.length);
    const fc=clx.u32(p+5+4*(n+1)+i*8+2);
    check(!(fc&0x80000000));
    const single=!!(fc&0x40000000),start=(fc&0x3fffffff)/(single?2:1),span=(end-at)*(single?1:2);
    check(start>=lo&&start+span<=hi);
    text+=(single?ansi:utf16).decode(doc.part(start,span));
  }
  check(text.length===count);
  // Only the main story, up to ccpText. Omit field instructions (including
  // nested instructions), headers, footnotes, comments and unused pieces.
  const fields=[],out=[];
  let hidden=0;
  for(const ch of text){
    if(ch==='\x13'){check(fields.length<32);fields.push(true);hidden++;continue}
    if(ch==='\x14'){check(fields.at(-1));fields[fields.length-1]=false;hidden--;continue}
    if(ch==='\x15'){check(fields.length);if(fields.pop())hidden--;continue}
    if(hidden)continue;
    if(/[\x01\x08]/.test(ch))out.push('[Đối tượng trong bản gốc]');
    else if(ch==='\x07')out.push('\t');
    else if(/[\x0b-\x0e]/.test(ch))out.push('\n');
    else if(ch==='\x1e')out.push('‑');
    else if(ch==='\x1f')out.push('\u00ad');
    else if(ch>=' '||ch==='\t')out.push(ch);
  }
  check(!fields.length);
  const result=valid(out.join('')).replace(/\t\t/g,'\n').replace(/\n$/,'');
  check(result.trim(),noText);
  check(result.length<=limits.text&&result.split('\n').length<=12000,outside);
  return result;
}

// BIFF8 "compressed Unicode" stores the low byte of each UTF-16 code unit,
// not a Windows code page. A CONTINUE can switch width between characters.
function strings(parts,count){
  let i=0,p=0,units=0;
  const left=()=>parts[i].length-p;
  function next(){
    check(++i<parts.length&&parts[i].length);p=0;
  }
  function byte(){
    if(!left())next();
    return parts[i][p++];
  }
  const short=()=>byte()+byte()*256;
  const long=()=>short()+short()*65536;
  function skip(n){
    while(n){
      if(!left())next();
      const k=Math.min(left(),n);
      p+=k;n-=k;
    }
  }
  if(count==null){
    const total=long();
    count=long();
    check(count<=total&&count<=150000,outside);
  }
  const out=[];
  for(let k=0;k<count;k++){
    const n=short(),flags=byte();
    check(!(flags&~13)&&n<=32767&&(units+=n)<=2e6,outside);
    const rich=flags&8?short():0,extra=flags&4?long():0;
    let wide=!!(flags&1),text='';
    for(let j=0;j<n;j++){
      if(!left()){
        next();const f=byte();check(f===0||f===1);wide=!!f;
      }
      check(left()>=(wide?2:1));
      text+=String.fromCharCode(wide?short():byte());
    }
    skip(rich*4+extra);
    out.push(text);
  }
  return out;
}
function rk(n){
  let value;
  if(n&2)value=n>>2;
  else{
    const v=new DataView(new ArrayBuffer(8));
    v.setUint32(4,n&~3,true);value=v.getFloat64(0,true);
  }
  return n&1?value/100:value;
}
function excel(bytes){
  const book=reader(bytes);
  let remaining=limits.text,steps=0;
  function record(offset){
    check(++steps<=260000&&offset+4<=book.length,outside);
    const id=book.u16(offset),n=book.u16(offset+2);
    check(n<=8224&&offset+4+n<=book.length);
    check(id!==0x2f,encrypted); // FilePass
    check(id!==0xd3,macro); // ObProj
    return {id,buf:book.part(offset+4,n),end:offset+4+n};
  }
  function* section(offset,kind){
    const head=record(offset),v=reader(head.buf);
    check(head.id===0x0809&&v.u16(0)===0x600&&v.u16(2)===kind,'Chỉ đọc định dạng XLS Excel 97–2003.');
    let pos=head.end,depth=0;
    while(pos<book.length){
      const rec=record(pos);
      pos=rec.end;
      if(rec.id===0x0a){
        if(!depth)return;
        depth--;continue;
      }
      if(rec.id===0x809){check(++depth<12);continue}
      if(depth)continue;
      const chunks=[rec.buf];
      if([0xfc,0x207,0x204].includes(rec.id)){
        while(pos+4<=book.length&&book.u16(pos)===0x3c){
          const c=record(pos);chunks.push(c.buf);pos=c.end;
        }
      }
      yield {...reader(rec.buf),id:rec.id,chunks};
    }
    check(false);
  }
  const names=new Set(),refs=[];
  let sst;
  for(const r of section(0,5)){
    if(r.id===0xfc){
      check(!sst);sst=strings(r.chunks);
    }
    if(r.id!==0x85)continue;
    const type=r.u8(5);
    check(type!==1&&type!==6,macro);
    if(type!==0||r.u8(4)&3)continue;
    const n=r.u8(6),wide=r.u8(7)&1;
    const name=valid(wide?utf16.decode(r.part(8,n*2)):String.fromCharCode(...r.part(8,n)));
    check(n>=1&&n<=31&&name.trim()&&!/[\\/?*:[\]]|^'|'$/.test(name)&&!names.has(name.toUpperCase()));
    names.add(name.toUpperCase());refs.push({name,offset:r.u32(0)});
  }
  check(refs.length>=1&&refs.length<=32&&new Set(refs.map(r=>r.offset)).size===refs.length,outside);
  const err=code=>({0:'#NULL!',7:'#DIV/0!',15:'#VALUE!',23:'#REF!',29:'#NAME?',36:'#NUM!',42:'#N/A'})[code]||'#ERROR!';
  const sheets=refs.map(({name,offset})=>{
    const rows=[];
    let h=1,w=1,pending;
    function put(row,col,val){
      check(row<limits.rows&&col<limits.cols,'Trang tính vượt 500 hàng hoặc 52 cột.');
      check(typeof val==='string'||Number.isFinite(val));
      const text=valid(String(val));
      check(text.length<=limits.cell&&(remaining-=text.length)>=0,outside);
      const line=rows[row]??=[];
      check(line[col]===undefined);
      line[col]=text;h=Math.max(h,row+1);w=Math.max(w,col+1);
    }
    for(const r of section(offset,0x10)){
      if(r.id===0x207){
        check(pending);put(...pending,strings(r.chunks,1)[0]);pending=null;continue;
      }
      if(![0xfd,0x203,0x204,0x27e,0xbd,0x205,6].includes(r.id))continue;
      check(!pending);
      const row=r.u16(0),col=r.u16(2);
      if(r.id===0xbd){
        const last=r.u16(r.length-2);
        check(last>=col&&r.length===6+(last-col+1)*6);
        for(let j=col;j<=last;j++)put(row,j,rk(r.u32(6+(j-col)*6)));
      }else if(r.id===0x27e)put(row,col,rk(r.u32(6)));
      else if(r.id===0x203)put(row,col,r.f64(6));
      else if(r.id===0x205)put(row,col,r.u8(7)?err(r.u8(6)):r.u8(6)?'TRUE':'FALSE');
      else if(r.id===0xfd)put(row,col,sst?.[r.u32(6)]);
      else if(r.id===0x204)put(row,col,strings([r.chunks[0].subarray(6),...r.chunks.slice(1)],1)[0]);
      else if(r.u16(12)!==0xffff)put(row,col,r.f64(6));
      else{
        const type=r.u8(6);check(type<=3);
        if(!type)pending=[row,col];
        else put(row,col,type===1?(r.u8(8)?'TRUE':'FALSE'):type===2?err(r.u8(8)):'');
      }
    }
    check(!pending);
    return {name,rows:Array.from({length:h},(_,i)=>Array.from({length:w},(_,j)=>rows[i]?.[j]??''))};
  });
  return {sheets,rows:sheets[0].rows};
}

function powerpoint(container){
  const user=reader(container.read('Current User'));
  check(user.u16(2)===4086&&user.u32(12)===0xe391c05f,encrypted);
  const file=reader(container.read('PowerPoint Document'));
  let budget=200000,remaining=limits.text;
  function record(p,limit=file.length){
    check(--budget>=0&&Number.isInteger(p)&&p>=0&&p+8<=limit);
    const f=file.u16(p),start=p+8,end=start+file.u32(p+4);
    check(end<=limit);
    return {id:file.u16(p+2),instance:f>>>4,start,end,buf:reader(file.part(start,end-start))};
  }
  function* children({start,end}){
    for(let p=start;p<end;){
      const child=record(p,end);p=child.end;
      yield child;
    }
  }
  // Apply incremental persist directories newest first. Fetch only the active
  // document and its slide IDs; skip old versions, masters and notes.
  const active=new Map();
  let pos=user.u32(16),documentId;
  for(let i=0;pos;i++){
    check(i<256);
    const edit=record(pos);
    check(edit.id===4085&&edit.buf.length===28,encrypted);
    documentId??=edit.buf.u32(16);
    const directory=record(edit.buf.u32(12));
    check(directory.id===6001||directory.id===6002);
    for(let p=directory.start;p<directory.end;){
      const index=file.u32(p);p+=4;
      const start=index&0xfffff,n=index>>>20;
      check(n&&start&&p+n*4<=directory.end&&(budget-=n)>=0);
      for(let j=0;j<n;j++,p+=4)if(!active.has(start+j))active.set(start+j,file.u32(p));
    }
    const previous=edit.buf.u32(8);
    check(previous<pos);pos=previous;
    if(directory.id===6001)break;
  }
  const root=record(active.get(documentId));
  check(root.id===1000);
  const lists=[...children(root)].filter(r=>r.id===4080&&r.instance===0);
  check(lists.length===1);
  function append(items,rec){
    const n=rec.end-rec.start;
    check(n<=2*limits.body,outside);
    const data=rec.buf.part(0,n);
    // TextBytesAtom is compressed Unicode, not Windows-1252.
    const text=valid((rec.id===4000?utf16.decode(data):String.fromCharCode(...data)).replaceAll('\x0b','\n'));
    check((remaining-=text.length)>=0,outside);
    if(text.trim())items.push({heading:items.type===0||items.type===6,text});
  }
  function drawing(box,items,depth=0){
    check(depth<=32);
    for(const r of children(box)){
      // PPDrawing, OfficeArtDgContainer, group, shape and ClientTextbox.
      if([1036,0xf002,0xf003,0xf004].includes(r.id))drawing(r,items,depth+1);
      if(r.id!==0xf00d)continue;
      items.type=undefined;
      for(const part of children(r)){
        if(part.id===3999)items.type=part.buf.u32(0);
        if(part.id===4000||part.id===4008)append(items,part);
      }
    }
  }
  const refs=new Map();
  let current;
  for(const r of children(lists[0])){
    if(r.id===1011){
      const id=r.buf.u32(0);
      check(id&&!refs.has(id)&&refs.size<limits.slides,outside);
      refs.set(id,current=[]);
    }else if(current&&r.id===3999)current.type=r.buf.u32(0);
    else if(current&&(r.id===4000||r.id===4008))append(current,r);
  }
  const slides=[];
  for(const [id,items] of refs){
    const slide=record(active.get(id));
    check(slide.id===1006);
    drawing(slide,items);
    const index=items.findIndex(x=>x.heading);
    const title=index>=0?items.splice(index,1)[0].text:'',body=items.map(x=>x.text).join('\n');
    check(title.length<=limits.title&&body.length<=limits.body&&
      title.split('\n').length<=300&&body.split('\n').length<=300&&(remaining-=Math.max(0,items.length-1))>=0,outside);
    slides.push({title,body});
  }
  check(slides.some(s=>s.title||s.body),noText);
  return {slides};
}
