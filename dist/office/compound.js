// Read named root streams of an MS-CFB file. Never flatten directory trees,
// follow links outside this buffer, or scan unallocated sectors for strings.
const FREE=0xffffffff,END=0xfffffffe,FAT=0xfffffffd,DIF=0xfffffffc;
export function requirePart(condition,message='Tệp Office cũ bị hỏng hoặc dùng cấu trúc chưa hỗ trợ.'){
  if(!condition)throw Error(message);
}
export const encrypted='Tệp Office có mật khẩu hoặc mã hóa. Hãy lưu một bản không mã hóa để mở.';
export const macro='Không nhập tệp có macro, VBA hoặc ActiveX.';
export function reader(bytes){
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
  const u8=p=>view.getUint8(p),u16=p=>view.getUint16(p,true),u32=p=>view.getUint32(p,true);
  const part=(start,n)=>{
    requirePart(Number.isInteger(start)&&start>=0&&n>=0&&start+n<=bytes.length);
    return bytes.subarray(start,start+n);
  };
  return {u8,u16,u32,part,f64:p=>view.getFloat64(p,true),length:bytes.length};
}
export function compound(bytes){
  const check=requirePart;
  check(bytes instanceof Uint8Array&&bytes.length>=512&&bytes.length<=16*1024**2);
  const {u16,u32,part}=reader(bytes);
  check(u32(0)===0xe011cfd0&&u32(4)===0xe11ab1a1&&u16(28)===0xfffe);
  const major=u16(26),size=2**u16(30),sectors=bytes.length/size-1;
  check((major===3&&size===512||major===4&&size===4096)&&u16(32)===6&&u32(56)===4096);
  check(Number.isInteger(sectors)&&sectors>=2&&u32(44)>0&&u32(44)<=sectors&&u32(72)<=sectors);
  const offset=id=>{check(id>=0&&id<sectors);return (id+1)*size};
  const used=new Set(),fats=[],difats=[];
  function take(id){
    check(!used.has(id));used.add(id);return offset(id);
  }
  function collect(p,n){
    for(let i=0;i<n;i++){
      const id=u32(p+i*4);
      if(id===FREE)continue;
      check(fats.length<u32(44));take(id);fats.push(id);
    }
  }
  collect(76,109);
  let next=u32(68);
  for(let i=0;i<u32(72);i++){
    difats.push(next);
    const p=take(next);
    collect(p,size/4-1);
    next=u32(p+size-4);
  }
  check((next===END||!difats.length&&next===FREE)&&fats.length===u32(44)&&fats.length*size/4>=sectors);
  const link=id=>u32(offset(fats[Math.floor(id*4/size)])+id*4%size);
  check(fats.every(id=>link(id)===FAT)&&difats.every(id=>link(id)===DIF));
  function chain(id,bytesNeeded,limit=bytes.length){
    const list=[];
    check(bytesNeeded===null||Number.isSafeInteger(bytesNeeded)&&bytesNeeded>=0&&bytesNeeded<=limit);
    while(id!==END){
      check(list.length*size<(bytesNeeded??limit));
      list.push(take(id));id=link(id);
    }
    const n=bytesNeeded??list.length*size;
    check(list.length===Math.ceil(n/size));
    const out=new Uint8Array(n);
    list.forEach((p,i)=>out.set(part(p,Math.min(size,n-i*size)),i*size));
    return out;
  }
  const dir=reader(chain(u32(48),major===4?size*u32(40):null,1024*1024));
  const decode=new TextDecoder('utf-16le',{fatal:true});
  const entry=id=>{
    const p=id*128;
    check(p+128<=dir.length);
    // Some producers put a path in entry 0. It is never used as a name.
    const n=dir.u16(p+64);
    if(id)check(n>=4&&n<=64&&n%2===0&&dir.u16(p+n-2)===0);
    const name=id?decode.decode(dir.part(p,n-2)).toLowerCase():'';
    if(id)check(!/[\0\\/:!]/.test(name));
    const type=dir.u8(p+66);
    check([1,2,5].includes(type));
    if(major===4)check(!dir.u32(p+124));
    return {name,type,left:dir.u32(p+68),right:dir.u32(p+72),child:dir.u32(p+76),
      head:dir.u32(p+116),size:dir.u32(p+120)};
  };
  const root=entry(0),members=new Map(),seen=new Set([0]),stack=[[root.child,0]];
  check(root.type===5&&root.left===FREE&&root.right===FREE);
  while(stack.length){
    const [id,depth]=stack.pop();
    if(id===FREE)continue;
    check(!seen.has(id)&&depth<32);seen.add(id);
    const item=entry(id),name=item.name;
    check(item.type!==5);
    check(!['encryptioninfo','encryptedpackage','encryptedsummary','\x06dataspaces'].includes(name),encrypted);
    check(!['vba','_vba_project','_vba_project_cur','macros','activex','projectwm','vba_project'].includes(name),macro);
    if(!depth){
      check(!members.has(name));
      members.set(name,item);
    }
    stack.push([item.left,depth],[item.right,depth]);
    if(item.type===1)stack.push([item.child,depth+1]);
  }
  const smallUsed=new Set();
  let miniTable,miniData;
  function mini({head,size:n}){
    if(!miniTable){
      check(u32(64)>0&&root.size&&root.size%64===0);
      miniTable=reader(chain(u32(60),u32(64)*size));
      miniData=reader(chain(root.head,root.size));
    }
    const out=new Uint8Array(n);
    let id=head;
    for(let k=0;k<n;k+=64){
      check(!smallUsed.has(id)&&id*64+64<=miniData.length&&id*4+4<=miniTable.length);
      smallUsed.add(id);
      out.set(miniData.part(id*64,Math.min(n-k,64)),k);
      id=miniTable.u32(id*4);
    }
    check(id===END);
    return out;
  }
  return {
    has:name=>members.get(name.toLowerCase())?.type===2,
    read(name){
      const item=members.get(name.toLowerCase());
      check(item?.type===2&&item.size>0);
      return item.size<4096?mini(item):chain(item.head,item.size);
    }
  };
}
