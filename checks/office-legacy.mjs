// Synthetic MS-CFB fixtures. No desktop automation or personal documents.
import assert from 'node:assert/strict';
import {readLegacy} from '../dist/office/legacy-office.js';
import {compound} from '../dist/office/compound.js';

const fill=(n,value=0)=>Buffer.alloc(n,value),cat=(...a)=>Buffer.concat(a);
const b=value=>Buffer.from([value]),u16=n=>{const out=fill(2);out.writeUInt16LE(n);return out};
const u32=n=>{const out=fill(4);out.writeUInt32LE(n>>>0);return out};
const utf=s=>Buffer.from(s,'utf16le'),ascii=s=>Buffer.from(s,'latin1');
const END=0xfffffffe,FREE=0xffffffff;
function cfb(entries,mini=false){
  const hdr=fill(512),fat=fill(512,255),dir=fill(512);
  Buffer.from('d0cf11e0a1b11ae1','hex').copy(hdr);
  cat(u16(62),u16(3),u16(0xfffe),u16(9),u16(6)).copy(hdr,24);
  cat(u32(1),u32(1),u32(0),u32(4096),u32(mini?2:END),u32(mini?1:0),u32(END),u32(0),u32(0)).copy(hdr,44);
  hdr.fill(255,80);fat.writeUInt32LE(0xfffffffd);fat.writeUInt32LE(END,4);
  const directory=(index,name,type,start,size,child,right)=>{
    const p=index*128,value=utf(name+'\0');value.copy(dir,p);
    cat(u16(value.length),b(type),b(1),u32(FREE),u32(right),u32(child)).copy(dir,p+64);
    cat(u32(start),u32(size)).copy(dir,p+116);
  };
  const count=entries.length;
  assert(count<=3);
  directory(0,'Root Entry',5,mini?3:END,mini?512:0,1,FREE);
  const streams=[],used=mini?4:2;
  let cursor=used;
  if(mini){
    fat.writeUInt32LE(END,8);fat.writeUInt32LE(END,12);
    const links=fill(512,255),data=fill(512);streams.push(links,data);
    cursor=0;
  }
  entries.forEach(([name,bytes],i)=>{
    const raw=mini?bytes:cat(bytes,fill(Math.max(0,4096-bytes.length)));
    const unit=mini?64:512,n=Math.ceil(raw.length/unit);
    directory(i+1,name,2,cursor,raw.length,FREE,i+1===count?FREE:i+2);
    if(mini){assert(cursor+n<=8);raw.copy(streams[1],cursor*unit)}
    else streams.push(raw,fill(unit*n-raw.length));
    for(let k=0;k<n;k++,cursor++)(mini?streams[0]:fat).writeUInt32LE(k===n-1?END:cursor+1,cursor*4);
  });
  return cat(hdr,fat,dir,...streams);
}
function doc(flags=512){
  const main='Vật lí α\rĐo \x13PRIVATE\x14giá trị\x15\r',body='Thử nghiệm\r',extra='PRIVATE FOOTNOTE';
  const data=cat(utf(main),ascii('Test '),utf(body+extra));
  const doc=fill(1024);
  doc.writeUInt16LE(0xa5ec);doc.writeUInt16LE(0xc1,2);doc.writeUInt16LE(flags,10);
  doc.writeUInt16LE(14,32);doc.writeUInt16LE(22,62);doc.writeUInt16LE(93,152);
  doc.writeUInt32LE(1024,24);doc.writeUInt32LE(1024+data.length,28);
  doc.writeUInt32LE(main.length+5+body.length,76);
  const pcd=off=>cat(u16(0),u32(off),u16(0));
  const start=1024+2*main.length;
  const pieces=cat(u32(0),u32(main.length),u32(main.length+5),u32(main.length+5+body.length+extra.length),
    pcd(1024),pcd(0x40000000+2*start),pcd(start+5));
  const clx=cat(b(1),u16(2),u16(0),b(2),u32(pieces.length),pieces);
  doc.writeUInt32LE(0,418);doc.writeUInt32LE(clx.length,422);
  return cfb([['WordDocument',cat(doc,data,ascii('PRIVATE HISTORY'))],['1Table',clx]]);
}
function book({macro=false,encrypted=false}={}){
  const record=(id,...buffers)=>{const data=cat(...buffers);return cat(u16(id),u16(data.length),data)};
  const bof=type=>record(0x809,u16(0x600),u16(type),fill(12));
  const eof=record(10);
  const code=s=>cat(u16(s.length),b(1),utf(s));
  const top=cat(bof(5),macro?record(0xd3):fill(0),encrypted?record(0x2f):fill(0),
    record(0xfc,u32(3),u32(3),u16(7),b(0),ascii('Gia ')),
    record(0x3c,b(1),utf('tốc'),code('µm'),code('PRIVATE')));
  const label=(row,col,i)=>record(0xfd,u16(row),u16(col),u16(0),u32(i));
  const values=cat(bof(16),label(0,0,0),label(0,1,1),
    record(0xbd,u16(1),u16(0),u16(0),u32(4*375+3),u16(0),u32(-4*12+2),u16(1)),
    record(6,u16(2),u16(0),u16(0),fill(6),u16(65535),fill(8)),record(0x207,code('Kết quả')),
    record(0x205,u16(3),u16(0),u16(0),b(1),b(0)),eof);
  const refs=pos=>cat(...['Vận tốc','Ẩn'].map((s,i)=>record(0x85,u32(pos+(i?values.length:0)),b(i),b(0),b(s.length),b(1),utf(s))));
  return cfb([['Workbook',cat(top,refs(top.length+refs(0).length+eof.length),eof,values,bof(16),label(0,0,2),eof)]]);
}
function slides(){
  const rec=(type,code,...a)=>{const data=cat(...a);return cat(u16(code),u16(type),u32(data.length),data)};
  const shape=(n,label)=>rec(0xf004,15,rec(0xf00d,0,rec(3999,0,u32(n)),rec(4000,0,utf(label))));
  const slide=i=>rec(1006,15,rec(1036,15,rec(0xf002,15,rec(0xf003,15,shape(0,'Cơ học '+i),shape(1,'Đơn vị m/s')))));
  const persist=i=>rec(1011,0,u32(i),fill(16));
  const main=rec(1000,15,rec(4080,15,persist(3),persist(2)),rec(4080,47,persist(4)));
  const s1=slide(1),s2=slide(2),notes=rec(1008,15,shape(2,'PRIVATE'));
  const stream=cat(main,s1,s2,notes),directory=rec(6002,0,u32((4<<20)|1),u32(0),
    u32(main.length),u32(main.length+s1.length),u32(stream.length-notes.length));
  const edit=rec(4085,0,fill(12),u32(stream.length),u32(1),fill(8));
  const user=rec(4086,0,u32(20),u32(0xe391c05f),u32(stream.length+directory.length),fill(12));
  return cfb([['PowerPoint Document',cat(stream,directory,edit)],['Current User',user]]);
}
const word=doc(),sheet=book(),deck=slides();
assert.equal(readLegacy(word).text,'Vật lí α\nĐo giá trị\nTest Thử nghiệm');
const {sheets}=readLegacy(sheet).data;
assert.equal(sheets.length,1);
assert.equal(sheets[0].name,'Vận tốc');
assert.deepEqual(sheets[0].rows,[['Gia tốc','µm'],['3.75','-12'],['Kết quả',''],['TRUE','']]);
assert.deepEqual(readLegacy(deck).data.slides,[2,1].map(n=>({title:'Cơ học '+n,body:'Đơn vị m/s'})));
for(const good of [word,sheet,deck])assert(!JSON.stringify(readLegacy(good)).includes('PRIVATE'));
const small=compound(cfb([['1Table',ascii('a'.repeat(68))],['Hello',ascii('OK')]],true));
assert.equal(small.read('1Table').length,68);
assert.deepEqual([...small.read('Hello')],[79,75]);
const encrypted=doc(0x300),cycle=Buffer.from(word),badDirectory=Buffer.from(word);
cycle.writeUInt32LE(2,512+8);badDirectory.writeUInt32LE(1,1024+128+72);
for(const data of [encrypted,doc(0x8200),book({encrypted:true}),cfb([['EncryptedPackage',b(0)]])])
  assert.throws(()=>readLegacy(data),/mật khẩu/);
for(const data of [book({macro:true}),cfb([['VBA',b(0)]])])assert.throws(()=>readLegacy(data),/macro/);
for(const data of [cycle,badDirectory,word.subarray(1),sheet.subarray(0,1024),deck.subarray(0,1200)])assert.throws(()=>readLegacy(data));
if(process.argv.includes('--cases')){
  const all={word,sheet,deck,encrypted,cycle,macro:book({macro:true})};
  console.log(JSON.stringify(Object.fromEntries(Object.entries(all).map(([k,v])=>[k,v.toString('base64')]))));
}else console.log('PASS legacy Word main story, BIFF8 continuation and cached values, PPT order, mini-streams and rejection cases');
