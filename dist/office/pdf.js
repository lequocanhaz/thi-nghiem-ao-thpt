// Only render the local bytes. Do not bind document actions, links, forms or scripts.
import {node,button,field,t,notice,download} from './common.js';
import {glyph} from './settings.js';
import {createFind,pageString} from './pdf-search.js';
import {tool,png,beginCrop,pageNavigator,passwordPrompt,exportPages} from './pdf-tools.js';

const asset=name=>new URL('../vendor/pdfjs/'+name,import.meta.url).href;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const scaleSteps=[25,33,50,67,75,90,100,110,125,150,175,200,250,300,400];
const pxPerPoint=96/72;

export function mountPdf(host,o,change,create){
  let lib,loading,doc,job,textLayer,loaded,bitmap,closeCrop,dead=false,generation=0,
    num=1,rotation=0,mode='width',percent=100,layoutTimer,focusResult=false,protectedFile=false;
  const remembered='qo-reading-'+o.meta.id;
  const marks=()=>o.content.bookmarks||[];
  const current=()=>num;
  const panel=node('section','pdf-panel'),tools=node('div','pdf-tools'),desk=node('div','pdf-desk'),
    viewport=node('div','pdf-viewport'),paper=node('div','pdf-paper'),error=node('div','pdf-error'),
    status=node('div','pdf-status',t('Đang mở PDF…','Opening PDF…')),details=node('section','pdf-notes'),
    notes=node('textarea'),heading=node('div','pdf-head'),title=t('Ghi chú','Notes');
  viewport.tabIndex=0;viewport.setAttribute('role','region');viewport.setAttribute('aria-label',t('Trang PDF','PDF page'));
  tools.setAttribute('role','group');tools.setAttribute('aria-label',t('Điều khiển PDF','PDF controls'));
  status.setAttribute('role','status');error.setAttribute('role','alert');
  const mobile=matchMedia('(max-width: 900px)');
  const nav=pageNavigator({pdf:()=>doc,active:current,marks,go:n=>{
    if(mobile.matches)toggleNav(false);
    go(n);
  },exit:()=>{toggleNav(false);pages.focus()}});
  const search=createFind({pageCount:()=>doc?.numPages||0,readPage:n=>getText(n),currentPage:current,
    openPage:go,close:()=>{toggleFind(false);find.focus()}});
  const pages=tool('pages','pages',t('Danh sách trang','Page list'),()=>toggleNav(nav.box.hidden)),
    prev=tool('prev','back',t('Trang trước','Previous page'),()=>go(num-1)),
    next=tool('next','right',t('Trang sau','Next page'),()=>go(num+1)),
    number=field(t('Số trang','Page number'),'1'),total=node('span','pdf-total','/ –'),
    smaller=tool('minus','minus',t('Thu nhỏ','Zoom out'),()=>scale(-1)),
    larger=tool('plus','plus',t('Phóng to','Zoom in'),()=>scale(1)),
    zoom=node('select','pdf-zoom'),rotate=tool('rotate','rotate',t('Xoay phải 90°','Rotate right 90°'),()=>{
      rotation=(rotation+90)%360;render();
    }),
    find=tool('search','search',t('Tìm trong PDF (Ctrl+F)','Find in PDF (Ctrl+F)'),()=>toggleFind(search.form.hidden)),
    bookmark=tool('bookmark','bookmark',t('Đánh dấu trang','Bookmark page'),saveMark),
    crop=tool('crop','crop',t('Trích vùng công thức hoặc ảnh','Clip equation or image'),toggleCrop),
    showNotes=tool('toggle-notes','note',title,()=>toggleNotes(details.hidden),title),
    expand=tool('expand','expand',t('Đọc tập trung','Focus mode'),toggleFocus);
  const count=node('div','pdf-count'),scaling=node('div','pdf-scaling'),actions=node('div','pdf-actions');
  number.inputMode='numeric';number.maxLength=5;number.className='pdf-number';
  function jump(){
    const n=Number(number.value.trim());
    if(Number.isInteger(n)&&n>0&&n<=doc?.numPages)go(n);
    else number.value=String(num);
  }
  number.onfocus=()=>number.select();
  number.onchange=jump;
  number.onkeydown=e=>{
    if(e.key==='Enter'){jump();viewport.focus()}
    if(e.key==='Escape'){number.value=String(num);viewport.focus()}
  };
  zoom.setAttribute('aria-label',t('Tỉ lệ hiển thị','Zoom'));
  zoom.add(new Option(t('Vừa rộng','Fit width'),'width'));
  zoom.add(new Option(t('Vừa trang','Fit page'),'page'));
  for(const step of scaleSteps)zoom.add(new Option(step+'%',step));
  zoom.onchange=()=>{mode=zoom.value;render(true)};
  count.append(prev,number,total,next);
  scaling.append(smaller,zoom,larger);
  actions.append(rotate,bookmark,crop,find,showNotes,expand);
  tools.append(pages,count,scaling,actions);
  for(const b of [pages,count,scaling,rotate,find,bookmark,crop])
    for(const el of b.matches('button')?[b]:b.children)if('disabled' in el)el.disabled=true;
  const link=node('a','pdf-external',t('Mở bằng trình duyệt','Open in browser'));
  link.href=URL.createObjectURL(o.source.slice(0,o.source.size,'application/pdf'));
  link.target='_blank';link.rel='noopener noreferrer';link.append(glyph('open'));
  const closeNotes=button('×',()=>{toggleNotes(false);showNotes.focus()},'',t('Đóng ghi chú','Close notes'));
  details.id='pdf-notes';notes.value=o.content.notes;notes.maxLength=200000;
  notes.setAttribute('aria-label',title);
  notes.placeholder=t('Viết ghi chú khi đọc…','Take notes as you read…');
  notes.oninput=()=>{o.content.notes=notes.value;change()};
  const cite=tool('cite','plus',t('Chèn số trang vào ghi chú','Insert page number in notes'),()=>{
    const value=(notes.selectionStart&&notes.value[notes.selectionStart-1]!=='\n'?'\n':'')+'['+t('Trang ','Page ')+num+'] ';
    if(notes.value.length+value.length>notes.maxLength)return notice(t('Ghi chú đã đầy.','Notes are full.'),true);
    notes.setRangeText(value,notes.selectionStart,notes.selectionStart,'end');
    notes.oninput();notes.focus();
  },t('Thêm số trang','Add page number'));
  cite.disabled=true;
  heading.append(glyph('note'),node('strong','',title),closeNotes);
  details.append(heading,cite,notes,node('small','muted',t('Ghi chú được lưu riêng trên máy.','Notes are saved separately on this device.')),link);
  paper.hidden=error.hidden=true;
  viewport.append(paper,error);desk.append(nav.box,viewport,details);
  panel.append(tools,search.form,desk,status);host.append(panel);
  showNotes.setAttribute('aria-controls',details.id);pages.setAttribute('aria-controls',nav.box.id);
  toggleNotes(!mobile.matches&&innerWidth>=1060);
  pages.setAttribute('aria-expanded','false');
  find.setAttribute('aria-expanded','false');crop.setAttribute('aria-pressed','false');expand.setAttribute('aria-pressed','false');

  function toggleFocus(){
    const on=panel.classList.toggle('focused');
    expand.setAttribute('aria-pressed',String(on));
    expand.replaceChildren(glyph(on?'shrink':'expand'));
    expand.title=on?t('Thoát chế độ tập trung (Esc)','Exit focus mode (Esc)'):t('Đọc tập trung','Focus mode');
    expand.setAttribute('aria-label',expand.title);
  }
  function toggleNav(show){
    if(show&&mobile.matches)toggleNotes(false);
    nav.box.hidden=!show;
    pages.setAttribute('aria-expanded',String(show));
    if(show)nav.sync();else nav.clear();
  }
  function toggleNotes(show){
    if(show&&mobile.matches)toggleNav(false);
    details.hidden=!show;
    showNotes.setAttribute('aria-expanded',String(show));
  }
  function toggleFind(show){
    if(show&&mobile.matches){toggleNotes(false);toggleNav(false)}
    if(show)search.show();else search.hide();
    find.setAttribute('aria-expanded',String(show));
  }
  function toggleCrop(){
    if(closeCrop){
      closeCrop();closeCrop=null;
      crop.setAttribute('aria-pressed','false');updateStatus();
    }else if(bitmap){
      if(mobile.matches){toggleNotes(false);toggleNav(false)}
      clearTimeout(layoutTimer);layoutTimer=null;
      crop.setAttribute('aria-pressed','true');
      status.textContent=t('Kéo để chọn vùng ảnh. Nhấn Esc hoặc bấm lại để hủy.','Drag to select. Esc or click again to cancel.');
      const page=num;
      closeCrop=beginCrop(paper,bitmap,filename()+'-crop',toggleCrop,protectedFile?null:async(image,active)=>{
        const {clippedDocument}=await import('./pdf-docs.js');
        await create(await clippedDocument(image),t('Trích trang ','Clip from page ')+page,()=>!dead&&active());
      });
    }
  }
  function saveMark(){
    const set=new Set(marks());
    if(set.has(num))set.delete(num);
    else if(set.size>=200)return notice(t('Đã đủ 200 dấu trang.','Limit of 200 bookmarks reached.'),true);
    else set.add(num);
    o.content.bookmarks=[...set].sort((a,b)=>a-b);
    change();sync();
    notice(set.has(num)?t('Đã đánh dấu trang ','Bookmarked page ')+num:t('Đã bỏ dấu trang ','Removed bookmark on page ')+num);
  }
  function sync(){
    number.value=String(num);total.textContent='/ '+doc.numPages;
    prev.disabled=num<=1;next.disabled=num>=doc.numPages;
    smaller.disabled=percent<=25;larger.disabled=percent>=400;
    const active=marks().includes(num);
    bookmark.setAttribute('aria-pressed',String(active));
    bookmark.title=active?t('Bỏ đánh dấu trang','Remove bookmark'):t('Đánh dấu trang','Bookmark page');
    bookmark.setAttribute('aria-label',bookmark.title);
    nav.sync();
    try{localStorage.setItem(remembered,String(num))}catch{}
  }
  function updateStatus(){
    status.textContent=t('Trang ','Page ')+num+' / '+doc.numPages+'  ·  '+percent+'%'+
      (!loaded?.items.some(i=>i.str?.trim())?t('  ·  Không có lớp chữ. Dùng Trích vùng để lấy ảnh.','  ·  No text layer. Clip an image instead.'):'');
  }
  function scale(by){
    const steps=by>0?scaleSteps:scaleSteps.slice().reverse();
    mode=String(steps.find(n=>(n-percent)*by>0)??steps.at(-1));
    zoom.value=mode;render(true);
  }
  function go(n,match=false){
    if(!doc||!Number.isInteger(n)||n<1||n>doc.numPages)return;
    if(n===num&&bitmap){
      if(match&&textLayer)search.paint(textLayer,paper.querySelector('.pdf-hits'),true);
      else if(!match)viewport.scrollTo(0,0);
      return;
    }
    if(n!==num)doc.getPage(num).then(page=>page.cleanup()).catch(()=>{});
    num=n;focusResult=match;render();
  }
  async function getText(n){
    if(n===num&&loaded)return loaded;
    const page=await doc.getPage(n);
    const text=await page.getTextContent();
    if(n!==num)page.cleanup();
    if(text.items.length>35000||text.items.reduce((a,b)=>a+(b.str?.length||0),0)>500000)return null;
    return text;
  }
  function fail(message,retry=false){
    paper.hidden=true;error.hidden=false;status.textContent='';
    viewport.setAttribute('aria-busy','false');
    error.replaceChildren(glyph('drive'),node('strong','',message),
      node('p','muted',t('Tệp gốc và ghi chú vẫn được giữ trên thiết bị.','The original file and notes are still on this device.')));
    if(retry)error.append(button(t('Thử mở lại','Try again'),()=>start()));
    error.append(link.cloneNode(true),button(t('Tải bản gốc','Download original'),()=>download(o.source,o.source.name)));
  }
  function cancel(){
    if(closeCrop)toggleCrop();
    job?.cancel();job=null;textLayer?.cancel();textLayer=null;
    loaded=bitmap=null;search.clear();
  }
  async function render(keep=false){
    if(!doc||dead)return;
    const id=++generation;
    const scroll=keep?[viewport.scrollLeft/Math.max(1,viewport.scrollWidth),viewport.scrollTop/Math.max(1,viewport.scrollHeight)]:[0,0];
    cancel();sync();crop.disabled=true;error.hidden=true;
    viewport.setAttribute('aria-busy','true');
    status.textContent=t('Đang đọc trang ','Reading page ')+num+'…';
    try{
      const page=await doc.getPage(num);
      if(id!==generation)return;
      const angle=(page.rotate+rotation)%360;
      const size=page.getViewport({scale:1,rotation:angle});
      if(!(size.width>0&&size.height>0&&Math.max(size.width/size.height,size.height/size.width)<150))throw Error();
      const gap=Number.parseFloat(getComputedStyle(viewport).paddingTop)*2+2;
      const width=Math.max(120,viewport.clientWidth-gap)/size.width,height=Math.max(100,viewport.clientHeight-gap)/size.height;
      const given=mode==='width'?width:mode==='page'?Math.min(width,height):Number(mode)/100*pxPerPoint;
      const scale=Math.min(given,15000/Math.max(size.width,size.height));
      if(!Number.isFinite(scale)||scale<=0)throw Error();
      const v=page.getViewport({scale,rotation:angle});
      percent=Math.round(scale/pxPerPoint*100);
      const ratio=Math.min(Math.max(1.65,window.devicePixelRatio||1),Math.sqrt(10000000/(v.width*v.height)),8192/Math.max(v.width,v.height));
      const canvas=node('canvas','pdf-canvas'),layer=node('div','textLayer'),hits=node('div','pdf-hits');
      hits.setAttribute('aria-hidden','true');
      canvas.width=Math.max(1,Math.ceil(v.width*ratio));canvas.height=Math.max(1,Math.ceil(v.height*ratio));
      canvas.setAttribute('aria-label',t('Trang PDF ','PDF page ')+num);
      job=page.render({canvas,viewport:v,transform:[ratio,0,0,ratio,0,0]});
      await job.promise;
      if(id!==generation)return;
      job=null;
      paper.style.width=v.width+'px';paper.style.height=v.height+'px';
      paper.style.setProperty('--total-scale-factor',String(scale*page.userUnit));
      paper.replaceChildren(canvas,hits,layer);paper.hidden=false;bitmap=canvas;
      viewport.scrollTo(scroll[0]*viewport.scrollWidth,scroll[1]*viewport.scrollHeight);
      crop.disabled=false;sync();
      try{
        const text=await getText(num);
        if(id!==generation)return;
        if(text){
          loaded=text;
          textLayer=new lib.TextLayer({textContentSource:text,container:layer,viewport:v});
          await textLayer.render();
          if(id!==generation)return;
          search.paint(textLayer,hits,focusResult);focusResult=false;
        }
      }catch{if(id!==generation)return;layer.replaceChildren()}
      viewport.setAttribute('aria-busy','false');
      if(!closeCrop)updateStatus();
    }catch{
      if(id===generation)fail(t('Không thể vẽ trang này. Thử chuyển sang trang khác.','Cannot render this page. Try another page.'));
    }
  }
  function onKey(e){
    if(e.isComposing||e.defaultPrevented||document.querySelector('#popup').open)return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='f'&&doc){e.preventDefault();toggleFind(true);return}
    if(e.key==='Escape'){
      if(closeCrop)toggleCrop();
      else if(!search.form.hidden)toggleFind(false);
      else if(!details.hidden&&mobile.matches)toggleNotes(false);
      else if(!nav.box.hidden&&mobile.matches)toggleNav(false);
      else if(panel.classList.contains('focused'))toggleFocus();
      return;
    }
    if(!doc||e.ctrlKey||e.metaKey||e.altKey||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
    if(['PageDown','ArrowRight','PageUp','ArrowLeft','Home','End'].includes(e.key)){
      if(e.key.startsWith('Arrow')&&viewport.scrollWidth>viewport.clientWidth)return;
      e.preventDefault();
      go(e.key==='Home'?1:e.key==='End'?doc.numPages:num+(['PageUp','ArrowLeft'].includes(e.key)?-1:1));
    }
  }
  let width=0,height=0;
  const observer=new ResizeObserver(()=>{
    // Keep a crop gesture attached to the rendered page. Adding the selection
    // overlay can change the viewport's reported size by a pixel and must not
    // cancel the crop by starting a fresh render in the middle of a drag.
    if(closeCrop)return;
    const w=viewport.clientWidth,h=viewport.clientHeight;
    if(w===width&&h===height)return;
    const resize=w!==width&&mode==='width'||mode==='page';
    width=w;height=h;
    if(doc&&resize){
      clearTimeout(layoutTimer);
      layoutTimer=setTimeout(()=>render(true),120);
    }
  });
  async function start(){
    if(dead)return;
    error.hidden=true;status.textContent=t('Đang mở PDF…','Opening PDF…');
    try{
      lib=await import(asset('build/pdf.min.mjs'));
      lib.GlobalWorkerOptions.workerSrc=asset('build/pdf.worker.min.mjs');
      const data=new Uint8Array(await o.source.arrayBuffer());
      if(dead)return;
      loading=lib.getDocument({data,enableXfa:false,useWasm:false,useWorkerFetch:true,disableWorkerRendering:true,
        cMapUrl:asset('cmaps/'),standardFontDataUrl:asset('standard_fonts/'),wasmUrl:asset('wasm/'),
        maxImageSize:48000000,canvasMaxAreaInBytes:40000000});
      loading.onPassword=(update,code)=>{
        protectedFile=true;
        if(dead||document.querySelector('#popup').open)return update(new Error('Cancelled'));
        passwordPrompt(update,code===lib.PasswordResponses.INCORRECT_PASSWORD);
      };
      const reader=await loading.promise;
      if(dead)return;
      if(reader.numPages<1||reader.numPages>10000)throw Error();
      doc=reader;
      try{num=clamp(parseInt(localStorage.getItem(remembered),10)||1,1,doc.numPages)}catch{}
      for(const el of [pages,number,zoom,rotate,find,bookmark,cite])el.disabled=false;
      if(innerWidth>=1220&&doc.numPages>1)toggleNav(true);
      await render();
    }catch{
      if(dead)return;
      loading?.destroy().catch(()=>{});loading=null;
      fail(t('Chưa mở được PDF. Kiểm tra mật khẩu, tệp hoặc kết nối khi tải trình đọc lần đầu.',
        'Could not open PDF. Check the password, file or connection on first use.'),true);
    }
  }
  const filename=()=>o.meta.name+'-'+num;
  function layout(){if(mobile.matches){toggleNav(false);toggleNotes(false)}}
  return {
    start(){observer.observe(viewport);mobile.addEventListener('change',layout);window.addEventListener('keydown',onKey);start()},
    get pageImage(){return bitmap?async()=>download(await png(bitmap),filename()+'.png'):null},
    get pageText(){return loaded&&pageString(loaded)?()=>download(new Blob([pageString(loaded)],{type:'text/plain;charset=utf-8'}),filename()+'.txt'):null},
    get convert(){
      return doc&&!protectedFile&&create?async()=>{
        const {convertPDF}=await import('./pdf-docs.js');
        if(!dead)convertPDF({pdf:doc,current:num,bookmarks:marks(),alive:()=>!dead,create,
          textFor:async n=>{const text=await getText(n);return text?pageString(text):''}});
      }:null;
    },
    get extractPages(){
      return doc&&!protectedFile?()=>exportPages({pdf:doc,current:num,bookmarks:marks(),alive:()=>!dead,
        textFor:async n=>{const text=await getText(n);return text?pageString(text):''},
        makeFile:(blob,ext)=>download(blob,o.meta.name+'-pages.'+ext)}):null;
    },
    destroy(){
      dead=true;generation++;clearTimeout(layoutTimer);cancel();search.destroy();nav.clear();
      observer.disconnect();mobile.removeEventListener('change',layout);window.removeEventListener('keydown',onKey);
      loading?.destroy().catch(()=>{});URL.revokeObjectURL(link.href);
    }
  };
}
