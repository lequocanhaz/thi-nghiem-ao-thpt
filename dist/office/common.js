export const t=(vi,en)=>document.documentElement.lang==='en'?en:vi;
export const $=(query,root=document)=>root.querySelector(query);
export function node(tag,cls='',value){
  const o=document.createElement(tag);
  if(cls)o.className=cls;
  if(value!==undefined)o.textContent=value;
  return o;
}
export function button(value,fn,cls='',name=''){
  const b=node('button',cls,value);
  b.type='button';
  if(name){b.title=name;b.setAttribute('aria-label',name)}
  b.addEventListener('click',async event=>{try{await fn(event)}catch(e){warn(e)}});
  return b;
}
export function field(label,value='',type='text'){
  const i=node('input');
  i.type=type;i.value=value;i.setAttribute('aria-label',label);i.placeholder=label;
  return i;
}
export function labeled(name,input){
  const w=node('label','field',name);w.append(input);return w;
}
export function popup(title){
  const d=$('#popup');
  if(d.open)d.close();
  d.onclose=()=>{
    const msg=d.querySelector('#notice');
    if(msg){msg.hidden=true;document.body.append(msg)}
  };
  const msg=d.querySelector('#notice');
  if(msg)document.body.append(msg);
  const h=node('h2','',title);h.id='dialogTitle';
  const close=button('×',()=>d.close(),'icon-btn',t('Đóng','Close'));
  const row=node('div','dialog-head');row.append(h,close);
  const body=node('div','dialog-body');d.replaceChildren(row,body);
  return {d,body,show:()=>d.showModal()};
}
let timer;
export function notice(s,bad=false){
  const dialog=$('#popup');
  const msg=$('#notice');
  if(dialog?.open)dialog.append(msg);
  else if(msg.parentElement!==document.body)document.body.append(msg);
  msg.textContent=s;msg.className=bad?'bad':'';msg.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>msg.hidden=true,bad?9000:3800);
}
export function warn(err){
  const code=err?.name;
  if(code==='AbortError')return;
  const msg=code==='QuotaExceededError'?t('Bộ nhớ đã đầy. Tải bản sao trước khi đóng.','Storage full. Download before closing.'):
    code==='ConflictError'?t('Tài liệu đã đổi ở thẻ khác. Tải bản sao để giữ sửa đổi.','Changed in another tab. Download your copy to retain edits.'):
    (err?.message||t('Không thực hiện được thao tác.','Unable to complete the action.'));
  notice(msg.slice(0,230),true);
}
export function download(blob,name){
  if(!(blob instanceof Blob)||!blob.size)throw Error(t('Không có dữ liệu để tải.','Nothing to download.'));
  const a=node('a');a.href=URL.createObjectURL(blob);
  a.download=name.replace(/[<>:"/\\|?*\u0000-\u001f]/g,'_').slice(0,210);a.rel='noopener';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
export function loadStyle(url){
  const path=new URL(url,import.meta.url).href;
  const existing=[...document.querySelectorAll('link')].find(e=>e.href===path);
  if(existing?.sheet)return Promise.resolve();
  return new Promise((ok,no)=>{
    const link=existing||node('link');
    link.rel='stylesheet';link.href=path;link.onload=ok;
    link.onerror=()=>{link.remove();no(Error(t('Thiếu tệp giao diện.','Styles unavailable.')))};
    if(!existing)document.head.append(link);
  });
}
export const MiB=1024*1024;
export const asData=blob=>new Promise((ok,no)=>{
  const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>no(r.error);r.readAsDataURL(blob);
});
export const xml=value=>String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]);
