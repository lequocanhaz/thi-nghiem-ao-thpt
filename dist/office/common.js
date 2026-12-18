// Lucian UX/UI Prompt #435 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#435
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
    if(!d.open&&d.querySelector('#notice'))dismissNotice();
  };
  if(d.querySelector('#notice'))dismissNotice();
  const h=node('h2','',title);h.id='dialogTitle';
  const close=button('×',()=>d.close(),'icon-btn',t('Đóng','Close'));
  const row=node('div','dialog-head');row.append(h,close);
  const body=node('div','dialog-body');d.replaceChildren(row,body);
  return {d,body,show:()=>d.showModal()};
}
// Keep a single live region, including in native modal dialogs. Stop the
// countdown while a keyboard or pointer user is interacting with a message.
let activeNotice;
export function dismissNotice(){
  activeNotice?.();
}
export function notice(s,bad=false,undo,action){
  dismissNotice();
  const dialog=$('#popup');
  const msg=$('#notice');
  if(dialog?.open)dialog.append(msg);
  const previous=document.activeElement;
  const content=node('div','notice-body'),label=node('span','notice-label',s);
  const icon=node('span','notice-icon'),bar=node('i','notice-time');
  icon.setAttribute('aria-hidden','true');bar.setAttribute('aria-hidden','true');
  if(bad)icon.textContent='!';
  else icon.innerHTML='<svg viewBox="0 0 24 24"><path d="m6 12.5 4 4 8-9"/></svg>';
  const close=button('',dismiss,'notice-close',t('Đóng thông báo','Dismiss notification'));
  close.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  content.append(icon,label);
  if(action){
    const option=button(action.label,()=>{dismiss();return action.run()},'notice-action');
    content.append(option);
  }
  if(undo){
    const action=button(t('Hoàn tác','Undo'),async()=>{
      action.disabled=true;
      try{
        await undo();
        if(activeNotice===dismiss)notice(t('Đã khôi phục tệp.','File restored.'));
      }catch(e){dismiss();throw e}
    },'notice-undo');
    action.setAttribute('aria-keyshortcuts','Control+z Meta+z');
    action.title=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ Z':'Ctrl Z';
    content.append(action);
  }
  content.append(close,bar);
  msg.className=bad?'bad':'';
  msg.replaceChildren(content);msg.hidden=false;
  let timer,started,remaining=bad||undo?9000:4500,hover=false;
  function dismiss(){
    if(activeNotice!==dismiss)return;
    activeNotice=null;
    clearTimeout(timer);
    if(msg.contains(document.activeElement)){
      const target=previous?.isConnected&&previous!==document.body?previous:document.querySelector('.search input,#top .back');
      target?.focus({preventScroll:true});
    }
    msg.hidden=true;msg.className='';msg.replaceChildren();
    if(msg.parentNode!==document.body)document.body.append(msg);
  }
  function pause(){
    if(!timer)return;
    remaining=Math.max(0,remaining-(performance.now()-started));
    clearTimeout(timer);timer=null;bar.style.animationPlayState='paused';
  }
  function resume(){
    if(action||hover||content.contains(document.activeElement)||timer||activeNotice!==dismiss)return;
    started=performance.now();timer=setTimeout(dismiss,remaining);bar.style.animationPlayState='running';
  }
  activeNotice=dismiss;
  bar.style.animationDuration=remaining+'ms';
  content.onpointerenter=e=>{if(e.pointerType!=='touch'){hover=true;pause()}};
  content.onpointerleave=()=>{hover=false;resume()};
  content.addEventListener('focusin',pause);
  content.addEventListener('focusout',()=>queueMicrotask(resume));
  content.onkeydown=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();dismiss()}};
  if(action)bar.remove();
  else resume();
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
