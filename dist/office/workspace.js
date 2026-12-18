// Local library controls. The grid reads file bodies only for previews in view.
// Lucian UX/UI Prompt #046 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#046
import {t,node,field,button} from './common.js';
import {glyph} from './settings.js';
import * as db from './storage.js';
import {templates} from './templates.js';
import {templateCard} from './template-cards.js';
import {changeLayout,highlightTiles} from './motion.js';

const normalize=value=>String(value).toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d');
export function searchField(page){
  const label=page==='templates'?t('Tìm mẫu giáo dục','Search education templates'):
    page==='home'?t('Tìm tài liệu, thư mục và mẫu','Search files, folders and templates'):t('Tìm tên hoặc loại tệp','Search by name or type');
  const box=node('label','search'),search=field(label,'','search');
  const key=node('kbd','',/Mac|iPhone|iPad/.test(navigator.platform)?'⌘ K':'Ctrl K');
  key.setAttribute('aria-hidden','true');
  search.setAttribute('aria-keyshortcuts','Control+k Meta+k');
  const help=node('span','visually-hidden',t(
    'Dùng mũi tên lên và xuống để chọn kết quả, Enter để mở, Escape để quay lại ô tìm.',
    'Use the up and down arrows to select a result, Enter to open it and Escape to return to search.'));
  help.id='search-help';search.setAttribute('aria-describedby',help.id);
  search.autocomplete='off';box.append(glyph('search'),search,key,help);
  return {box,search};
}

export function enableDrop(open){
  let layer;
  const stop=()=>{layer?.remove();layer=null};
  function fileEvent(e){
    if(!e.dataTransfer?.types.includes('Files')||!document.querySelector('.layout'))return false;
    e.preventDefault();
    return !document.querySelector('dialog[open]');
  }
  addEventListener('dragover',e=>{
    if(!fileEvent(e))return;
    e.dataTransfer.dropEffect='copy';
    if(!layer){
      layer=node('div','drop-layer');
      const panel=node('strong');
      panel.append(glyph('upload'),t('Thả tệp để mở trong Office','Drop a file to open in Office'));
      layer.append(panel);document.body.append(layer);
    }
  });
  addEventListener('dragleave',e=>{if(!e.relatedTarget)stop()});
  for(const event of ['dragend','blur','hashchange'])addEventListener(event,stop);
  addEventListener('drop',e=>{
    stop();
    if(!fileEvent(e))return;
    open(Array.from(e.dataTransfer.files));
  });
}

function selectBox(cls,name,options,initial,icon){
  const box=node('div','select-tool'),select=node('select',cls);
  select.setAttribute('aria-label',name);select.title=name;
  for(const [value,label] of options)select.add(new Option(label,value));
  select.value=initial;
  if(icon)box.append(glyph(icon));
  box.append(select,glyph('chevron'));return {box,select};
}
function iconButton(label,action,symbol,cls=''){
  const b=button('',action,cls,label);b.append(glyph(symbol));return b;
}
function showDate(stamp){
  const date=new Date(stamp),lang=document.documentElement.lang;
  const time=date.toLocaleTimeString(lang,{hour:'2-digit',minute:'2-digit'});
  const now=new Date();
  const day=now.toDateString()===date.toDateString()?t('Hôm nay','Today'):date.toLocaleDateString(lang,{day:'2-digit',month:'short',year:date.getFullYear()===now.getFullYear()?undefined:'numeric'});
  const el=node('time','muted',day+' · '+time);
  el.dateTime=date.toISOString();el.title=date.toLocaleString(lang);
  return el;
}

// Extract a small plain-text excerpt. Never insert file markup or open a PDF here.
function excerpt(kind,data){
  if(!data)return [];
  if(kind==='pptx')return [data.slides[0]?.title,data.slides[0]?.body];
  if(kind==='pdf')return [data.notes];
  if(kind==='exam')return data.questions.slice(0,3).map(q=>q.prompt);
  if(kind!=='docx')return [];
  const lines=[];
  for(const block of data.blocks.slice(0,12)){
    let line='';
    function walk(x){
      if(line.length>110)return;
      if(typeof x==='string')line+=x;
      else if(x?.kids)for(const child of x.kids){walk(child);if(line.length>110)break}
    }
    walk(block);
    if(line.trim())lines.push(line);
    if(lines.length===4)break;
  }
  return lines;
}
function sheetPreview(rows){
  const table=node('span','sheet-preview');
  for(let r=0;r<5;r++){
    for(let c=0;c<4;c++)table.append(node('span','',String(rows[r]?.[c]??'').slice(0,28)));
  }
  return table;
}
function previews(){
  if(!globalThis.IntersectionObserver)return null;
  const observer=new IntersectionObserver(items=>{
    for(const {target,isIntersecting} of items){
      if(!isIntersecting||!target.isConnected)continue;
      observer.unobserve(target);
      db.body(target.dataset.id).then(data=>{
        if(!target.isConnected)return;
        if(target.dataset.kind==='xlsx'&&data?.rows?.length){
          target.replaceChildren(sheetPreview(data.rows));return;
        }
        const lines=excerpt(target.dataset.kind,data).filter(s=>typeof s==='string'&&s.trim());
        if(!lines.length)return;
        const paper=node('span','file-paper');
        for(const line of lines)paper.append(node('span','',line.slice(0,110)));
        target.replaceChildren(paper);
      }).catch(()=>{}); // The type illustration remains when a preview isn't available.
    }
  },{rootMargin:'100px'});
  return observer;
}
export function libraryView({page,area,search,files,folders,folder,kinds,link,pathOf,fileMenu,illustration,create,pick}){
  const home=page==='home',gallery=page==='templates',trash=page==='trash',bank=page==='bank';
  const catalog=gallery||home?templates():[];
  const tiles=area.querySelector('.tiles'),observer=previews();
  const stopHighlight=highlightTiles(tiles);
  const orderOptions=[['opened',t('Mở gần đây','Last opened')],['updated',t('Sửa gần đây','Last edited')],['name',t('Tên A–Z','Name A–Z')]];
  const order=selectBox('file-order',t('Sắp xếp theo','Sort by'),orderOptions,home?'opened':'updated','sort');
  const types=Object.keys(kinds).filter(k=>bank?k==='exam':!gallery||catalog.some(m=>m.kind===k));
  const type=selectBox('file-kind',t('Loại tệp','File type'),[['',t('Tất cả loại','All types')],...types.map(k=>[k,kinds[k][0]])],'');
  const list=node('div','files'),group=node('section','file-section'),heading=node('h2'),controls=node('div','file-controls');
  const tools=node('div','library-tools'),views=node('div','view-switch');
  views.setAttribute('role','group');views.setAttribute('aria-label',t('Cách hiển thị','View'));
  let layout='list';
  try{if(localStorage.getItem('qo-library-view')==='grid')layout='grid'}catch{}
  for(const [mode,name] of [['list',t('Danh sách','List')],['grid',t('Lưới','Grid')]]){
    const b=iconButton(name,()=>{
      if(layout===mode)return;
      changeLayout(list,()=>{
        observer?.disconnect();
        layout=mode;
        showLayout();
        for(const row of list.querySelectorAll('.entry'))setPreview(row.querySelector('.file'),row.dataset.id,row.dataset.kind);
      });
      try{localStorage.setItem('qo-library-view',mode)}catch{}
    },mode);
    b.dataset.layout=mode;views.append(b);
  }
  const announcement=node('span','visually-hidden');
  announcement.setAttribute('role','status');
  controls.append(type.box);
  if(!gallery)controls.append(order.box,views);
  tools.append(heading,controls);
  group.append(tools,announcement,list);area.append(group);
  const matches=node('div','folder-matches'),picks=node('section','picks');
  if(home){group.before(matches);group.after(picks)}
  const nameOrder=new Intl.Collator(document.documentElement.lang,{numeric:true,sensitivity:'base'});
  const folderMap=new Map(folders.map(f=>[f.id,f.name]));
  const isFile=m=>trash?m.trash:!m.trash&&(bank?m.kind==='exam':page!=='star'||m.star)&&(!folder||m.folder===folder);
  const choose=async item=>{await create(item.name,item.kind,item.create())};
  function cards(items){
    const section=node('div','templates');
    for(const item of items)section.append(templateCard(item,choose));
    return section;
  }
  function clear(){
    type.select.value='';search.value='';render();search.focus();
  }
  function empty(filtered){
    const container=node('div','empty');
    if(filtered){
      container.append(node('span','',t('Không tìm thấy kết quả phù hợp.','No matching results.')),
        button(t('Xóa bộ lọc','Clear filters'),clear,'clear-filters'));
    }else if(trash||page==='star'){
      container.append(glyph(trash?'trash':'star'),node('span','',trash?t('Thùng rác trống.','Trash is empty.'):
        t('Chọn ngôi sao bên cạnh tệp để thêm vào Yêu thích.','Star a file to add it to Favorites.')));
    }else{
      const prompt=node('div','import-prompt');
      prompt.append(glyph('upload'),node('span','',t('Kéo tệp vào đây hoặc','Drop files here or')),
        button(t('chọn từ thiết bị','browse your device'),pick,'pick-link'));
      container.append(prompt);
    }
    return container;
  }
  function showLayout(){
    for(const b of views.children)b.setAttribute('aria-pressed',String(b.dataset.layout===layout));
    list.className=gallery?'template-results':'files'+(layout==='grid'?' grid':'');
  }
  function setPreview(a,id,kind){
    if(layout!=='grid'){a.querySelector('.file-preview')?.remove();return}
    const preview=node('span','file-preview '+kind);
    preview.dataset.id=id;preview.dataset.kind=kind;preview.setAttribute('aria-hidden','true');
    preview.append(illustration(kind));a.prepend(preview);
    if(kind!=='image'&&!trash)observer?.observe(preview);
  }
  function fileRow(m){
    const row=node('div','entry'),a=m.trash?node('span','file'):link('',pathOf(m),'file');
    row.dataset.id=m.id;row.dataset.kind=m.kind;
    a.title=m.name;
    if(layout==='grid')setPreview(a,m.id,m.kind);
    const label=node('span','file-label');
    label.append(node('strong','',m.name));
    if(m.folder&&folderMap.has(m.folder)&&!folder){
      const parent=node('small','file-parent',folderMap.get(m.folder));
      parent.prepend(glyph('folder'));label.append(parent);
    }
    a.append(illustration(m.kind),label);
    const dt=showDate(order.select.value==='opened'?m.opened:m.updated);
    row.append(a,node('span','type',kinds[m.kind][0]),dt);
    if(!m.trash){
      const fav=iconButton(t('Yêu thích','Favorite'),async()=>{
        fav.disabled=true;
        try{
          const saved=await db.save({...m,star:!m.star});
          files=files.map(x=>x.id===saved.id?saved:x);
          render();
          const target=[...list.querySelectorAll('.fav')].find(el=>el.dataset.file===m.id);
          if(saved.star)target?.classList.add('new-star');
          (target||heading).focus({preventScroll:true});
        }finally{fav.disabled=false}
      },'star','fav'+(m.star?' star':''));
      fav.setAttribute('aria-pressed',String(!!m.star));fav.dataset.file=m.id;
      row.append(fav);
    }
    row.append(iconButton(t('Tùy chọn tệp','File options'),()=>fileMenu(m,folders),'more','more'));
    return row;
  }
  function render(){
    observer?.disconnect();
    const q=normalize(search.value.trim()),kind=type.select.value,sort=order.select.value;
    const filtered=!!(q||kind);
    const match=m=>(!kind||m.kind===kind)&&normalize([m.name,m.kind,...kinds[m.kind]].join(' ')).includes(q);
    const entries=files.filter(m=>isFile(m)&&match(m)).sort((a,b)=>sort==='name'?nameOrder.compare(a.name,b.name):b[sort]-a[sort]||nameOrder.compare(a.name,b.name));
    const results=catalog.filter(match);
    if(tiles)tiles.hidden=!!q;
    if(home)area.querySelector('.headline').hidden=!!q;
    showLayout();
    list.replaceChildren();
    heading.tabIndex=-1;
    heading.textContent=gallery?t('Mẫu giáo dục','Education templates'):bank?t('Kho đề thi','Question bank'):q?t('Kết quả tìm kiếm','Search results'):
      home?t('Gần đây','Recent'):t('Tệp','Files');
    const count=gallery?results.length:entries.length;
    if(count)heading.append(node('span','file-count',String(count)));
    announcement.textContent=t('Số kết quả','Results')+' '+count;
    if(home){
      matches.replaceChildren();picks.replaceChildren();
      const hits=q&&!kind?folders.filter(f=>normalize(f.name).includes(q)):[];
      for(const f of hits){
        const target=link(f.name,'#folder/'+f.id);
        target.prepend(glyph('folder'));matches.append(target);
      }
      const selected=filtered?results:[0,10,12,13].map(index=>catalog[index]).filter(Boolean);
      if(selected.length){
        const line=node('div','library-tools');
        line.append(node('h2','',filtered?t('Mẫu phù hợp','Matching templates'):t('Mẫu nổi bật','Featured templates')));
        const all=button(t('Xem tất cả','View all'),()=>{location.hash='templates'},'all-templates');
        all.append(glyph('right'));line.append(all);
        picks.append(line,cards(selected));
      }
      picks.hidden=!selected.length;
      group.classList.toggle('first-use',!filtered&&!entries.length);
      if(!filtered&&!entries.length){
        if(picks.nextElementSibling!==group)group.before(picks);
      }else if(group.nextElementSibling!==picks)group.after(picks);
      group.hidden=!!q&&!count&&!!(selected.length||hits.length)&&!kind;
    }
    if(!count)list.append(empty(filtered));
    else if(gallery)list.append(cards(results));
    else for(const item of entries)list.append(fileRow(item));
    if(!gallery)controls.hidden=!filtered&&!entries.length;
  }
  search.oninput=type.select.onchange=order.select.onchange=render;
  // Use the existing links and buttons as results. No hidden second list, no
  // interception of arrow keys in a select, a file menu or the document.
  const results='.folder-matches a,.entry a.file,.template-card';
  function navigate(event){
    if(event.isComposing||event.keyCode===229||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
    const typing=event.target===search;
    if(!typing&&(!event.target.matches(results)||!search.value.trim()))return;
    if(event.key==='Escape'){
      event.preventDefault();
      if(typing)clear();else search.focus();
      return;
    }
    if(!search.value.trim()||!['Enter','ArrowDown','ArrowUp'].includes(event.key))return;
    const choices=Array.from(area.querySelectorAll(results));
    if(!choices.length)return;
    if(event.key==='Enter'){
      if(typing&&choices.length===1){event.preventDefault();choices[0].click()}
      return; // native activation when a result already has focus
    }
    event.preventDefault();
    const down=event.key==='ArrowDown';
    const index=typing?(down?0:choices.length-1):choices.indexOf(event.target)+(down?1:-1);
    const target=choices[index]||search;
    target.focus({preventScroll:true});
    target.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  search.onkeydown=navigate;
  area.addEventListener('keydown',navigate);
  render();
  return {focus(){search.focus();search.select()},update(next){files=next;render()},destroy(){observer?.disconnect();stopHighlight?.()}};
}
