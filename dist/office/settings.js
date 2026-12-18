import {t,node,button,popup,notice} from './common.js';
import {revealTheme,setMotion} from './motion.js';

const root=document.documentElement;
const appearance='quanh-appearance-v1',reading='thpt-ui-v3';
const icons={
  plus:'M12 5v14M5 12h14',back:'M20 12H4m7-7-7 7 7 7',download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  rename:'M4 20l5-1L21 7l-4-4L5 15Zm10-14 4 4',
  copy:'M9 9h11v12H9zM5 16H3V3h11v2',
  restore:'M3 4v6h6M3 10a9 9 0 1 1 1 7M12 7v6l4 2',
  print:'M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11.5h1',
  panel:'M3 5h18v14H3zM10 5v14',
  pages:'M4 3h12v15H4zM8 21h12V6M7 7h6M7 11h6M7 15h3',
  fit:'M3 5v14M21 5v14M6 12h12M9 9l-3 3 3 3m6-6 3 3-3 3',
  rotate:'M21 4v6h-6M21 10a9 9 0 1 0-1 7M9 9h6v7H9z',
  note:'M4 3h16v12l-6 6H4zM14 21v-6h6M8 8h8m-8 4h4',
  crop:'M7 3H3v4M17 3h4v4M3 17v4h4M21 17v4h-4M7 7h10v10H7z',
  bookmark:'M6 3h12v18l-6-4-6 4z',
  expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
  shrink:'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6',
  minus:'M5 12h14',
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  list:'M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11',
  more:'M5 12v.1M12 12v.1M19 12v.1',right:'M4 12h16m-6-6 6 6-6 6',
  sort:'M5 6h14M5 12h10M5 18h6',clock:'M12 7v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z',
  chevron:'m7 10 5 5 5-5',
  sun:'M12 8a4 4 0 1 0 0 8 4 4 0 1 0 0-8M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5',
  moon:'M20.5 13A8.5 8.5 0 0 1 11 3.5a8.5 8.5 0 1 0 9.5 9.5Z',
  options:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h5m4 0h9M7 4v4h4V4zm6 6v4h4v-4zm-5 6v4h4v-4z',
  menu:'M4 6h16M4 12h16M4 18h16',
  home:'M3 10 12 3l9 7v10H15v-7H9v7H3Z',
  bank:'M4 5h16v14H4zM8 9h8M8 13h5M8 17h8',handbook:'M4 4h7v16H4zM13 4h7v16h-7M7 8h1m9 0h1M7 12h1m9 0h1',
  drive:'M6 3h8l5 5v13H6zM14 3v6h5M9 13h7m-7 4h5',file:'M5 3h10l4 4v14H5zM15 3v5h5M8 12h8m-8 4h6',
  star:'m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9Z',
  templates:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z',
  trash:'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
  folder:'M3 6h7l2 2h9v12H3zM3 11h18',
  upload:'M12 15V3m-5 5 5-5 5 5M4 14v6h16v-6',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0Zm-2 5 6 6',
  check:'m5 12 4 4L19 6',device:'M4 5h16v12H4zM2 20h20',
  open:'M6 18 18 6M7 6h11v11'
};
export function glyph(name){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('class','glyph');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',icons[name]);svg.append(path);return svg;
}
function readUi(){
  const value=JSON.parse(localStorage.getItem(reading)||'{}');
  if(!value||typeof value!=='object'||Array.isArray(value))throw Error();
  return value;
}
function display(theme,scale){
  root.dataset.appearance=root.dataset.theme=theme;
  root.style.setProperty('--text-scale',scale);
  const toggle=document.querySelector('#top .theme');
  if(toggle){
    toggle.replaceChildren(glyph(theme==='dark'?'sun':'moon'));
    toggle.title=theme==='dark'?t('Chế độ ban ngày','Day mode'):t('Chế độ ban đêm','Night mode');
    toggle.setAttribute('aria-pressed',String(theme==='dark'));
  }
  const state={theme,scale:String(scale),language:root.lang};
  for(const el of document.querySelectorAll('#popup [data-pref]')){
    el.setAttribute('aria-pressed',String(state[el.dataset.pref]===el.value));
  }
}
function sync(){
  let mode='light',scale=1,motion=true;
  try{
    if(localStorage.getItem(appearance)==='dark')mode='dark';
    const ui=readUi();
    if(+ui.textSize===1.15)scale=1.15;
    motion=ui.motion!==false;
  }catch{ /* Lab defaults when preferences are unavailable. */ }
  setMotion(motion);
  display(mode,scale);
}
sync();
addEventListener('storage',e=>{
  if(e.key===reading||e.key===appearance||e.key===null)sync();
});
addEventListener('pageshow',e=>{if(e.persisted)sync()});
function set(pref,value){
  const scale=pref==='scale'?Number(value):Number(root.style.getPropertyValue('--text-scale'));
  const mode=pref==='theme'?value:root.dataset.theme;
  display(mode,scale);
  try{
    if(pref==='theme')localStorage.setItem(appearance,mode);
    // Read at the instant of the change to preserve favorites, progress and other Lab data.
    else localStorage.setItem(reading,JSON.stringify({...readUi(),textSize:scale}));
  }catch{
    notice(t('Chỉ áp dụng trong lần mở này. Không thể lưu lựa chọn.','Applied for this visit only. Could not save preferences.'),true);
  }
}
export function themeToggle(){
  const b=button('',()=>revealTheme(b,()=>set('theme',root.dataset.theme==='dark'?'light':'dark')),'theme',t('Sáng / tối','Light / dark'));
  b.append(glyph(root.dataset.theme==='dark'?'sun':'moon'));
  b.setAttribute('aria-pressed',String(root.dataset.theme==='dark'));
  b.title=root.dataset.theme==='dark'?t('Chế độ ban ngày','Day mode'):t('Chế độ ban đêm','Night mode');
  return b;
}
function group(title,pref,items,apply){
  const section=node('fieldset','setting-group '+pref),row=node('div','choices');
  section.append(node('legend','',title),row);
  for(const [value,name] of items){
    const b=button('',()=>apply(value),'choice');
    b.dataset.pref=pref;b.value=value;
    if(pref==='theme'){
      const preview=node('div','sample '+value);
      preview.setAttribute('aria-hidden','true');
      preview.append(node('i'),node('i'),node('i'));
      b.append(preview);
    }
    const label=node('span','choice-label');
    if(pref==='theme')label.append(glyph(value==='dark'?'moon':'sun'));
    label.append(name);b.append(label,glyph('check'));row.append(b);
  }
  return section;
}
export function settingsButton({save,offline}){
  const title=t('Cài đặt','Settings');
  const b=button('',()=>{
    const {body,show}=popup(title);
    body.classList.add('settings-view');
    const language=async lang=>{
      if(lang===root.lang)return;
      await save();
      try{localStorage.setItem('qo-lang',lang)}catch{throw Error(t('Không thể lưu ngôn ngữ.','Could not save language.'))}
      location.reload();
    };
    body.append(
      group(t('Giao diện','Appearance'),'theme',[['light',t('Sáng','Light')],['dark',t('Tối','Dark')]],v=>set('theme',v)),
      group(t('Cỡ chữ','Text size'),'scale',[['1',t('Lớn','Large')],['1.15',t('Rất lớn','Extra large')]],v=>set('scale',v)),
      node('p','settings-note',t('Dùng chung màu và cỡ chữ với Quanh Lab. Nội dung tài liệu giữ nguyên.','Theme and text size match Quanh Lab. Document formatting stays unchanged.')),
      group(t('Ngôn ngữ Office','Office language'),'language',[['vi','Tiếng Việt'],['en','English']],language)
    );
    const privacy=node('section','local-info'),caption=node('h3');
    caption.append(glyph('device'),t('Lưu trên thiết bị','On this device'));
    const message=node('p','settings-note',t('Tài liệu chỉ lưu trong hồ sơ trình duyệt này. Hãy tải bản sao trước khi xóa dữ liệu. AI và đồng bộ đang tắt.',
      'Files stay in this browser profile. Download a copy before clearing data. AI and sync are off.'));
    const action=button(t('Lưu ứng dụng để dùng ngoại tuyến','Cache app for offline use'),async()=>{
      action.disabled=true;
      try{await offline();await update()}finally{action.disabled=false}
    },'offline-action');
    const status=node('span','offline-state');
    status.setAttribute('role','status');
    async function update(){
      try{
        const reg=await navigator.serviceWorker?.getRegistration('./');
        if(reg?.active?.scriptURL===new URL('./sw.js',location.href).href &&
          await caches.match(new URL('./',location.href).href)){
          status.textContent=t('Dùng được ngoại tuyến','Available offline');
          action.hidden=true;
        }
      }catch{ /* Keep the install option when status cannot be read. */ }
    }
    const link=node('a','',t('Giấy phép','Licenses'));link.href='THIRD_PARTY_NOTICES.txt';
    const foot=node('div','settings-footer');foot.append(action,link);
    privacy.append(caption,status,message,foot);
    body.append(privacy);show();
    display(root.dataset.theme,root.style.getPropertyValue('--text-scale'));
    update();
  },'settings-button',title);
  b.append(glyph('options'),node('span','',title));return b;
}
