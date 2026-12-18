// Metadata scans never hydrate document bodies. Writes, including revision
// checks and trash purges, commit atomically across the stores.
const DB='quanh-office-1';
const VERSION=2;
let opened;
function open(){
  return opened??=new Promise((ok,no)=>{
    const r=indexedDB.open(DB,VERSION);
    r.onupgradeneeded=()=>{
      for(const k of ['files','bodies','sources','folders']){
        if(!r.result.objectStoreNames.contains(k))r.result.createObjectStore(k);
      }
      if(!r.result.objectStoreNames.contains('questions'))r.result.createObjectStore('questions');
    };
    r.onblocked=()=>no(new DOMException('IndexedDB blocked','InvalidStateError'));
    r.onerror=()=>{opened=null;no(r.error)};
    r.onsuccess=()=>{
      const db=r.result;
      db.onversionchange=()=>{db.close();opened=null};
      ok(db);
    };
  });
}
async function transaction(stores,write,fn){
  const db=await open();
  return new Promise((resolve,reject)=>{
    const tx=db.transaction(stores,write?'readwrite':'readonly');
    let result,failure;
    const store=n=>tx.objectStore(n);
    const rejectWrite=err=>{failure=err;tx.abort()};
    tx.oncomplete=()=>resolve(result);
    tx.onabort=()=>reject(failure||tx.error||new DOMException('Write failed','InvalidStateError'));
    try{fn(store,x=>{result=x},rejectWrite)}catch(e){rejectWrite(e)}
  });
}
export const list=(type='files')=>transaction([type],false,(s,done)=>{
  const r=s(type).getAll();r.onsuccess=()=>done(r.result);
});
export const listQuestions=()=>transaction(['questions'],false,(s,done)=>{
  const r=s('questions').getAll();r.onsuccess=()=>done(r.result||[]);
});
export const createQuestion=question=>transaction(['questions'],true,(s,done)=>{
  const id=question.id||crypto.randomUUID(),now=Date.now();
  const item={...question,id,created:question.created||now,updated:now};
  s('questions').add(item,id);done(item);
});
export const saveQuestion=question=>transaction(['questions'],true,(s,done)=>{
  const item={...question,updated:Date.now()};s('questions').put(item,item.id);done(item);
});
export const removeQuestion=id=>transaction(['questions'],true,(s,done)=>{
  s('questions').delete(id);done(true);
});
export const folder=name=>transaction(['folders'],true,(s,done)=>{
  const id=crypto.randomUUID();s('folders').add({id,name},id);done(id);
});
export const removeFolder=id=>transaction(['folders','files'],true,(s,done)=>{
  const r=s('files').getAll();
  r.onsuccess=()=>{
    for(const file of r.result)if(file.folder===id)s('files').put({...file,folder:'',rev:file.rev+1},file.id);
    s('folders').delete(id);done(true);
  };
});
export const body=id=>transaction(['bodies'],false,(s,done)=>{
  const request=s('bodies').get(id);request.onsuccess=()=>done(request.result);
});
export const get=id=>transaction(['files','bodies','sources'],false,(s,done)=>{
  const a=s('files').get(id),b=s('bodies').get(id),c=s('sources').get(id);
  c.onsuccess=()=>done(a.result?{meta:a.result,content:b.result,source:c.result}:null);
});
export const create=(name,kind,content,source=null,parent='')=>transaction(['files','bodies','sources'],true,(s,done)=>{
  const id=crypto.randomUUID(),time=Date.now();
  const meta={id,rev:1,name,kind,created:time,updated:time,opened:time,star:false,trash:false,folder:parent};
  s('files').add(meta,id);s('bodies').add(content,id);
  if(source)s('sources').add(source,id);done(meta);
});
export const save=(meta,body)=>transaction(['files','bodies','sources'],true,(s,done,fail)=>{
  const r=s('files').get(meta.id);
  r.onsuccess=()=>{
    if(r.result?.rev!==meta.rev)return fail(new DOMException('Conflict','ConflictError'));
    try{
      if(body===null){
        if(!r.result.trash)return fail(Error('Trash only'));
        for(const k of ['files','bodies','sources'])s(k).delete(meta.id);
        return done(true);
      }
      const next={...meta,rev:meta.rev+1};
      if(body!==undefined){s('bodies').put(body,meta.id);next.updated=Date.now()}
      s('files').put(next,meta.id);
      done(next);
    }catch(e){fail(e)}
  };
});
export const visit=id=>transaction(['files'],true,(s,done)=>{
  const r=s('files').get(id);
  r.onsuccess=()=>{if(r.result)s('files').put({...r.result,opened:Date.now()},id);done(true)};
});
