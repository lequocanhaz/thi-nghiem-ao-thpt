import {t,$,node,button,field,labeled,popup,notice,warn,download,loadStyle,MiB} from './common.js';
import * as db from './storage.js';
import {glyph,themeToggle,settingsButton} from './settings.js';
const root=document.documentElement,top=$('#top'),main=$('#app'),picker=$('#picker');
try{root.lang=localStorage.getItem('qo-lang')==='en'?'en':'vi'}catch{root.lang='vi'}
const kinds={
  docx:['Docs','D',t('Văn bản','Document'),'docs'],
  xlsx:['Sheets','S',t('Bảng tính','Spreadsheet'),'sheets'],
  pptx:['Slides','P',t('Trình chiếu','Presentation'),'slides'],
  exam:['Exam','?',t('Đề trắc nghiệm','Quiz'),'exam'],
  pdf:['PDF','PDF',t('Đọc và ghi chú','Read & take notes'),'pdf'],
  image:[t('Hình ảnh','Image'),'▧',t('Xoay và đổi cỡ','Rotate & resize'),'image']
};
const pathOf=meta=>'#'+kinds[meta.kind][3]+'/'+meta.id;
const link=(label,url,cls='')=>{const a=node('a',cls,label);a.href=url;return a};
function brand(){
  const a=link('','#home','brand'),logo=node('img');logo.src='../brand/quanh-mark.svg';logo.alt='';
  const mark=node('span','brand-wordmark','QUANH');
  mark.append(node('b','','LAB'));
  a.append(logo,mark,node('span','product','Office'));return a;
}
function icon(kind){
  const i=node('span','mark '+kind,kinds[kind][1]);
  i.setAttribute('aria-hidden','true');return i;
}
// Miniature documents use fixed, decorative SVG paths only.
const sheets={
  docx:'M17 22h23v5H17z M17 36h37M17 43h37M17 50h26M17 61h37M17 68h32',
  xlsx:'M14 25h45v42H14z M14 35h45M14 46h45M14 56h45M27 25v42M43 25v42',
  pptx:'M13 25h47v34H13zM36 59v9m-11 0h22M30 34l14 8-14 8z',
  exam:'M15 25l3 3 6-8M30 25h25M15 43l3 3 6-8M30 43h25M15 61l3 3 6-8M30 61h25',
  pdf:'M17 63C23 80 47 15 33 21S50 68 56 54 14 53 17 63Z',
  image:'M13 25h47v40H13z M13 58l13-14 11 11 8-9 15 15M47 36a4 4 0 1 1-8 0 4 4 0 0 1 8 0'
};
function illustration(kind){
  const art=node('span','miniature');art.setAttribute('aria-hidden','true');
  art.innerHTML='<svg viewBox="0 0 72 88"><path fill="white" d="M7 0h44l21 21v60a7 7 0 0 1-7 7H7a7 7 0 0 1-7-7V7a7 7 0 0 1 7-7"/>'+
    '<path fill="currentColor" opacity=".32" d="M51 0v14a7 7 0 0 0 7 7h14Z"/>'+
    '<path d="'+sheets[kind]+'" fill="none" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/></svg>';
  return art;
}
const local=t('Chỉ lưu trong trình duyệt này. Hãy tải bản sao trước khi xóa dữ liệu duyệt web.',
 'Stored only in this browser. Download a copy before clearing browsing data.');
let current=null,folder='',pending=null;
async function task(fn){
  if(pending)return;
  const controller=pending=new AbortController();
  const busy=node('div','busy',t('Đang xử lý trên thiết bị…','Processing on device…'));
  busy.append(button(t('Hủy','Cancel'),()=>controller.abort()));document.body.append(busy);
  try{return await fn(controller.signal)}
  finally{pending=null;busy.remove()}
}
function ask(title,initial,action){
  const {body,d,show}=popup(title),input=field(title,initial);
  input.maxLength=140;
  const submit=button(t('Lưu','Save'),async()=>{
    if(!input.value.trim())return input.focus();
    d.close();await action(input.value.trim());
  },'primary');
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit.click()};
  body.append(input,submit);show();input.select();
}
async function create(name,kind,content,source){
  const meta=await db.create(name,kind,content,source,folder);
  location.hash=pathOf(meta);
}
function start(kind){
  if(kind==='pdf'||kind==='image'){
    picker.accept=kind==='pdf'?'.pdf':'.png,.jpg,.jpeg,.webp';picker.click();return;
  }
  ask(t('Đặt tên','Name file'),kinds[kind][2]+t(' mới',''),async name=>{
    const data=kind==='docx'?(await import('./document.js')).plain():
      kind==='xlsx'?{rows:[['']]}:kind==='pptx'?{slides:[{title:'',body:''}]}:{questions:[]};
    await create(name,kind,data);
  });
}
const formats=picker.accept;
const pick=()=>{picker.accept=formats;picker.click()};
async function docs(){
  const mod=await import('./docs.js');await mod.ready();return mod;
}
async function importFile(file,signal){
  const ext=file.name.split('.').pop().toLowerCase();
  if(!file.size||file.size>16*MiB)throw Error(t('Tệp trống hoặc vượt 16 MiB.','Empty file or over 16 MiB.'));
  let data,kind=ext,hint='';
  const invalid=()=>{throw Error(t('Tệp lỗi hoặc định dạng chưa hỗ trợ.','Invalid or unsupported file.'))};
  if(['png','jpg','jpeg','webp'].includes(ext)){
    await (await import('./editors.js')).validateImage(file);
    kind='image';data={blob:file,rotation:0,width:0,height:0};
  }else if(['xlsx','pptx'].includes(ext)){
    data=await (await import('./ooxml.js')).readOffice(file,ext,signal);
    hint=ext==='xlsx'?t('Chỉ nhập giá trị của trang tính đầu.','First sheet values only.'):t('Chỉ nhập chữ của trang chiếu.','Imported slide text only.');
  }else if(['docx','txt','html','htm','json'].includes(ext)){
    kind='docx';
    const {readDoc,plain,sanitize,projectHTML}=await import('./document.js');
    if(['txt','html','htm'].includes(ext)){
      if(file.size>MiB)invalid();
      const text=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      if(text.includes('\0'))invalid();
      data=ext==='txt'?sanitize(plain(text)):projectHTML(text);
      if(ext!=='txt')hint=t('Chỉ nhập chữ trong HTML.','HTML text only.');
    }else{
      await docs();
      if(ext==='json'){
        try{data=sanitize(JSON.parse(await file.text()))}catch{invalid()}
        await (await import('./ooxml.js')).checkImages(data.blocks,signal);
      }else{
        const {doc,full}=await readDoc(file,signal);data=sanitize(doc);
        if(!full)hint=t('Chỉ nhập văn bản. Ảnh, định dạng và công thức ngoài Quanh Docs có thể thiếu.',
          'Text only. External pictures, formatting and equations may be missing.');
      }
    }
  }else if(ext==='pdf'){
    if(!/^%PDF-\d\.\d/.test(await file.slice(0,10).text())||!(await file.slice(-2048).text()).includes('%%EOF'))invalid();
    data={notes:''};
  }else invalid();
  signal.throwIfAborted();
  await create(file.name.replace(/\.[^.]+$/,'').slice(0,140)||kinds[kind][2],kind,data,file);
  if(hint)notice(hint+' '+t('Bản gốc được giữ riêng.','Original retained separately.'));
}
picker.onchange=()=>{
  const file=picker.files[0];picker.value='';
  if(file)task(signal=>importFile(file,signal)).catch(warn);
};
function fileMenu(m,folders){
  const {body,d,show}=popup(m.name);
  async function done(fn){d.close();await fn();refresh()}
  const act=(label,fn,cls='')=>body.append(button(label,()=>done(fn),cls));
  if(m.trash){
    act(t('Khôi phục','Restore'),()=>db.save({...m,trash:false}));
    act(t('Xóa vĩnh viễn','Delete permanently'),()=>{
      if(confirm(t('Xóa cả tài liệu và bản gốc? Không thể hoàn tác.','Permanently delete file and original?')))return db.save(m,null);
    },'danger');
  }else{
    body.append(button(t('Đổi tên','Rename'),()=>ask(t('Đổi tên','Rename'),m.name,async name=>{
      await db.save({...m,name});refresh();
    })));
    act(t('Nhân bản','Duplicate'),async()=>{
      const o=await db.get(m.id);
      await db.create(m.name.slice(0,125)+t(' (bản sao)',' (copy)'),m.kind,o.content,o.source,m.folder);
    });
    const select=node('select');select.add(new Option(t('Thư mục gốc','Root'),''));for(const f of folders)select.add(new Option(f.name,f.id));
    select.value=m.folder;body.append(labeled(t('Thư mục','Folder'),select));
    act(t('Di chuyển','Move'),()=>db.save({...m,folder:select.value}));
    act(t('Chuyển vào thùng rác','Move to trash'),()=>db.save({...m,trash:true}),'danger');
  }
  show();
}
async function offline(){
  if(!navigator.serviceWorker)throw Error(t('Cần HTTPS hoặc localhost.','HTTPS or localhost required.'));
  const reg=await navigator.serviceWorker.register('./sw.js',{scope:'./'});
  const worker=reg.installing||reg.waiting;
  if(worker)await new Promise((resolve,reject)=>{
    const check=()=>{
      if(worker.state==='activated')resolve();
      if(worker.state==='redundant')reject(Error(t('Không lưu đủ tệp. Hãy kiểm tra mạng.','Cache failed. Check connectivity.')));
    };worker.addEventListener('statechange',check);check();
  });
  if(!reg.active)throw Error(t('Chưa kích hoạt.','Not activated.'));
  notice(t('Đã lưu ứng dụng. Có thể mở lại Office khi mất mạng.','Office is cached for offline use.'));
}
const menu=[
  ['home',t('Trang chủ','Home')],['drive',t('Tài liệu của tôi','My files')],
  ['star',t('Yêu thích','Favorites')],['templates',t('Thư viện mẫu','Templates')],['trash',t('Thùng rác','Trash')]
];
function options(){return settingsButton({save:()=>current?.flush(),offline})}
function header(){
  const labs=link(t('Thí nghiệm','Experiments'),'../#library','labs');
  labs.title=labs.textContent;
  labs.append(glyph('open'));
  top.append(brand(),node('span','grow'),labs,themeToggle(),options());
}
function compact(s){
  return s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d');
}
async function home(page,id,epoch){
  const [files,folders]=await Promise.all([db.list(),db.list('folders')]);
  if(epoch!==version)return;
  const parent=folders.find(f=>f.id===id);
  folder=page==='folder'&&parent?id:'';
  header();
  const sidebar=node('aside'),area=node('section','area'),layout=node('div','layout');
  const upload=button(t('Mở từ thiết bị','Open file'),pick,'primary');
  const browse=button(t('Danh mục','Browse'),()=>{
    browse.setAttribute('aria-expanded',String(browse.getAttribute('aria-expanded')!=='true'));
  },'browse');
  browse.setAttribute('aria-expanded','false');
  browse.prepend(glyph('menu'));
  upload.prepend(glyph('upload'));sidebar.append(upload,browse);
  sidebar.onkeydown=e=>{
    if(e.key==='Escape'&&browse.getAttribute('aria-expanded')==='true'){
      browse.setAttribute('aria-expanded','false');browse.focus();
    }
  };
  for(const [url,name] of menu){
    const a=link('','#'+url,page===url?'active':'');if(page===url)a.setAttribute('aria-current','page');
    a.append(glyph(url),name);sidebar.append(a);
  }
  const labLink=link(t('Thí nghiệm','Experiments'),'../#library','mobile-lab');
  labLink.prepend(glyph('open'));sidebar.append(labLink);
  const add=button('+',()=>ask(t('Thư mục mới','New folder'),'',async name=>{location.hash='folder/'+await db.folder(name)}),'',t('Thư mục mới','New folder'));
  const label=node('div','section-title',t('THƯ MỤC','FOLDERS'));label.append(add);sidebar.append(label);
  for(const f of folders){
    const a=link('','#folder/'+f.id,folder===f.id?'active':'');
    a.append(glyph('folder'),node('span','',f.name));sidebar.append(a);
  }
  sidebar.append(node('p','disclaimer',local));
  layout.append(sidebar,area);main.append(layout);
  const row=node('div','headline'),title=parent?.name||menu.find(a=>a[0]===page)?.[1]||'Quanh Office';
  row.append(node('h1','',page==='home'?t('Không gian làm việc','Workspace'):title));
  if(folder)row.append(button(t('Xóa thư mục','Remove folder'),async()=>{
    if(confirm(t('Chuyển tệp về thư mục gốc và xóa thư mục này?','Move files to root and remove this folder?'))){
      await db.removeFolder(folder);location.hash='drive';
    }
  }));
  area.append(row);
  if(page==='templates'){
    const section=node('div','templates');area.append(node('p','muted',t('Mẫu tham khảo có thể chỉnh sửa.','Editable examples for guidance.')),section);
    for(const item of (await import('./templates.js')).templates()){
      const b=button('',()=>create(item.name,item.kind,item.create()),'template');
      b.append(icon(item.kind),node('strong','',item.name));section.append(b);
    }
    return;
  }
  if(page==='home'||folder){
    const tiles=node('div','tiles');
    for(const [kind,[name,,desc]] of Object.entries(kinds)){
      const b=button('',()=>start(kind),'tile '+kind);
      const face=node('div','tile-art');face.append(illustration(kind));
      b.append(face,node('strong','',''+name),node('small','',desc));tiles.append(b);
    }
    area.append(tiles);
  }
  const search=field(t('Tìm tên hoặc loại tệp','Search by name or type'),'','search');
  const box=node('label','search');box.append(glyph('search'),search);
  const bar=node('div','headline');
  bar.append(node('h2','',page==='home'?t('Gần đây','Recent'):t('Danh sách tệp','Files')));
  (folder?bar:row).append(box);
  const table=node('div','files');area.append(bar,table);
  const sorted=files.filter(m=>page==='trash'?m.trash:!m.trash&&(page!=='star'||m.star)&&(!folder||m.folder===folder))
    .sort((a,b)=>page==='home'?b.opened-a.opened:b.updated-a.updated);
  function results(){
    const q=compact(search.value.trim());
    const entries=sorted.filter(m=>compact([m.name,m.kind,kinds[m.kind][0]].join(' ')).includes(q));
    table.replaceChildren();
    for(const m of entries){
      const row=node('div','entry');
      const a=m.trash?node('span','file'):link('',pathOf(m),'file');
      a.append(icon(m.kind),node('strong','',m.name));
      const dt=node('time','muted',new Date(m.updated).toLocaleString(root.lang,{dateStyle:'short',timeStyle:'short'}));
      row.append(a,node('span','type',kinds[m.kind][0]),dt);
      if(!m.trash)row.append(button(m.star?'★':'☆',async()=>{await db.save({...m,star:!m.star});refresh()},m.star?'star':'',t('Yêu thích','Favorite')));
      row.append(button('•••',()=>fileMenu(m,folders),'more',t('Tùy chọn tệp','File options')));table.append(row);
    }
    if(!entries.length){
      const empty=node('div','empty',q?t('Không tìm thấy tệp.','No matches.'):t('Chưa có tài liệu ở đây.','No files here yet.'));
      if(page==='home'&&!q)empty.append(link(t('Bắt đầu từ mẫu giáo dục →','Browse education templates →'),'#templates'));
      table.append(empty);
    }
  }
  search.oninput=results;results();
}

function saver(o,status,recover){
  let timer,sequence=0,stored=0,writing;
  function change(){
    sequence++;clearTimeout(timer);status.textContent=t('Chưa lưu','Unsaved');
    timer=setTimeout(()=>flush().catch(warn),550);
  }
  async function commit(){
    while(stored<sequence){
      const rev=sequence;
      status.textContent=t('Đang lưu…','Saving…');
      // Snapshot before awaiting the IDB transaction. Never clear newer edits.
      const next=await db.save({...o.meta},structuredClone(o.content));
      o.meta.rev=next.rev;o.meta.updated=next.updated;stored=rev;
    }
    status.textContent=t('Đã lưu trên máy','Saved locally');recover.hidden=true;
  }
  function flush(){
    clearTimeout(timer);
    if(!writing&&stored<sequence)writing=commit().catch(err=>{
      status.textContent=t('Chưa lưu','Not saved');recover.hidden=false;throw err;
    }).finally(()=>writing=null);
    return writing||Promise.resolve();
  }
  return {change,flush,dirty:()=>stored<sequence,discard:()=>{clearTimeout(timer);stored=sequence}};
}
async function exportMenu(o,api){
  const {meta:m,content:data,source}=o;
  const {d,body,show}=popup(t('Tải xuống và in','Download & print'));
  function add(label,fn){
    body.append(button(label,()=>{d.close();return fn()}));
  }
  const send=(blob,ext)=>download(blob,m.name+'.'+ext);
  const text=(s,ext)=>send(new Blob([s],{type:'text/plain;charset=utf-8'}),ext);
  if(m.kind==='docx'){
    const {forWord,textOf,sanitize,materialize}=await import('./document.js');
    add('Word · DOCX',()=>task(async signal=>{
      const out=forWord(data,signal);
      if((out.unsupported||!out.withCopy)&&!confirm([
        out.unsupported?t(out.unsupported+' công thức sẽ được ghi bằng mã LaTeX.',out.unsupported+' equations will be saved as LaTeX.'):'',
        !out.withCopy?t('Quá lớn để nhúng bản chỉnh sửa. Hãy lưu thêm JSON.','Too large to include an editable snapshot. Keep a JSON copy.'):'',
        t('Tiếp tục?','Continue?')].join('\n')))return;
      send(await out.make(),'docx');
    }));
    add(t('In hoặc lưu PDF','Print or save PDF'),async()=>{await document.fonts.ready;window.print()});
    add('TXT',()=>text(textOf(data),'txt'));
    add('HTML',()=>{
      const out=node('div');out.append(...sanitize(data).blocks.map(materialize));
      for(const eq of out.querySelectorAll('.eq'))eq.replaceWith(eq.querySelector('math')||eq.dataset.tex);
      text('<!doctype html><meta charset="utf-8"><style>body{max-width:44em;margin:3em auto}td,th{border:1px solid}table{border-collapse:collapse}img{max-width:100%;height:auto}hr{break-after:page}</style>'+out.innerHTML,'html');
    });
    add('Quanh Docs · JSON',()=>text(JSON.stringify(data),'json'));
    body.append(node('small','muted',t('Word có thể thay đổi dàn trang. Giữ thêm JSON để mở lại nội dung trong Quanh Docs.',
      'Word may reflow content. Keep a JSON copy for reopening in Quanh Docs.')));
  }else if(m.kind==='image')add('PNG',async()=>send(await api.imageBlob(),'png'));
  else if(m.kind==='pdf')add(t('Ghi chú · TXT','Notes · TXT'),()=>text(data.notes,'txt'));
  else if(m.kind==='exam')add(t('Sao lưu đề và đáp án · JSON','Backup with answers · JSON'),()=>text(JSON.stringify(data),'json'));
  else add(m.kind.toUpperCase(),()=>task(async signal=>send(await (await import('./ooxml.js')).writeOffice(m.kind,data,signal),m.kind)));
  if(source)add(t('Tải bản gốc','Download original'),()=>{
    if(/\.html?$/i.test(source.name)&&!confirm(t('Bản HTML gốc có thể chứa mã chạy khi mở. Tải xuống?','Original HTML may run scripts if opened. Download?')))return;
    download(source,source.name);
  });
  show();
}
function mountPdf(host,o,change){
  const href=URL.createObjectURL(o.source.slice(0,o.source.size,'application/pdf'));
  const open=link(t('Mở trong trình đọc PDF ↗','Open in PDF viewer ↗'),href,'primary');
  open.target='_blank';open.rel='noopener noreferrer';
  const section=node('section','pdf-panel'),notes=node('textarea');
  notes.value=o.content.notes;notes.maxLength=200000;
  notes.oninput=()=>{o.content.notes=notes.value;change()};
  section.append(node('h2','',o.meta.name),open,node('p','muted',t('Dùng trình đọc của trình duyệt. Chỉ mở tệp đáng tin cậy. Ghi chú lưu riêng trên máy.',
    'Uses your browser viewer. Only open trusted files. Notes are stored separately.')),labeled(t('Ghi chú','Notes'),notes));
  host.append(section);return {destroy(){URL.revokeObjectURL(href)}};
}
async function openFile(id,page,epoch){
  const o=await db.get(id);
  if(!o||o.meta.trash||kinds[o.meta.kind][3]!==page)throw Error(t('Không có tệp này trên máy.','File unavailable on this device.'));
  const {meta:m,content}=o,kind=m.kind;
  const host=node('section'),status=node('small','save',t('Đã lưu trên máy','Saved locally'));
  host.id='editor';
  const recover=button(t('Lưu bản riêng','Save a copy'),async()=>{
    // Keep the editing view and its recovery options if the copy fails.
    const copy=await db.create(m.name.slice(0,129)+t(' (bản sao)',' (copy)'),kind,structuredClone(content),o.source);
    discard();location.hash=pathOf(copy);
  });
  recover.hidden=true;
  const {change,flush,dirty,discard}=saver(o,status,recover);
  let api;
  if(kind==='docx')api=(await docs()).mountDoc(host,content,change);
  else if(kind==='pdf')api=mountPdf(host,o,change);
  else if(kind==='exam'){
    await loadStyle('./exam.css');
    api=(await import('./exam.js')).mountExam(host,content,change,async(name,doc)=>pathOf(await db.create(name,'docx',doc,null,m.folder)));
  }else{
    await loadStyle('./editors.css');
    api=(await import('./editors.js')).mountEditor(host,kind,content,change);
  }
  if(epoch!==version){api.destroy();return}
  const name=field(t('Tên tài liệu','File name'),m.name);name.className='filename';name.maxLength=140;
  name.oninput=()=>{if(name.value.trim()){m.name=name.value.trim();change()}};
  name.onblur=()=>name.value=m.name;
  current={flush,dirty,path:pathOf(m),destroy:()=>api.destroy()};
  document.body.classList.add('editing');
  document.title=m.name+' · Quanh Office';
  top.append(link('←','#home','back'),icon(kind),name,node('span','grow'),status,recover,options(),
    button(t('Lưu','Save'),flush),button(t('Tải xuống','Download'),()=>exportMenu(o,api),'primary'));
  top.firstChild.setAttribute('aria-label',t('Về Office','Office home'));
  main.append(host);
  db.visit(id).catch(warn);
}
let version=0;
async function route(){
  const epoch=++version;
  const prev=$('#notice');
  if(prev?.classList.contains('bad'))prev.hidden=true;
  if(current){
    const old=current;
    try{await old.flush()}catch(err){
      history.replaceState(null,'',old.path);warn(err);return;
    }
    if(epoch!==version)return;
    old.destroy();current=null;
  }
  $('#popup').close();
  document.body.classList.remove('editing');
  document.title='Quanh Office · Quanh Lab';
  top.replaceChildren();main.replaceChildren();
  const [page='home',id]=(location.hash.slice(1)||'home').split('/');
  const type=Object.keys(kinds).find(k=>kinds[k][3]===page);
  try{
    if(type&&id)return await openFile(id,page,epoch);
    await home(page==='folder'||menu.some(a=>a[0]===page)?page:'home',id,epoch);
    if(type&&epoch===version)start(type);
  }catch(e){
    if(epoch===version){
      warn(e);if(!top.firstChild)header();
      main.append(link(t('← Về Office','← Back to Office'),'#home','back'));
    }
  }
}
function refresh(){route().catch(warn)}
addEventListener('hashchange',refresh);
addEventListener('beforeunload',e=>{if(current?.dirty()){e.preventDefault();e.returnValue=true}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)current?.flush().catch(warn)});
addEventListener('keydown',e=>{
  if(current&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();current.flush().catch(warn)}
});
refresh();
