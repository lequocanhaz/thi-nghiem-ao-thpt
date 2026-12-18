import {button,node,t,download,notice,popup,field,labeled,MiB} from './common.js';
import {glyph} from './settings.js';

export function tool(id,icon,label,action,text=''){
  const b=button(text,action,'pdf-'+id,label);
  b.prepend(glyph(icon));
  return b;
}
export function passwordPrompt(update,wrong){
  const {d,body,show}=popup(t('Mở PDF có mật khẩu','Open protected PDF'));
  const input=field(t('Mật khẩu PDF','PDF password'),'','password');
  input.autocomplete='off';
  const submit=button(t('Mở PDF','Open PDF'),()=>{
    if(!input.value)return input.focus();
    const value=input.value;
    input.value='';d.onclose=null;d.close();
    update(value);
  },'primary');
  if(wrong)body.append(node('p','bad',t('Mật khẩu chưa đúng. Hãy thử lại.','Incorrect password. Try again.')));
  body.append(node('p','muted',t('Chỉ dùng để mở lần này trên máy.','Used on this device for this session only.')),input,submit);
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)submit.click()};
  d.onclose=()=>{input.value='';update(new Error('Cancelled'))};
  show();input.focus();
}

// Keep only one small batch of thumbnails in memory, even for a long textbook.
export function pageNavigator({pdf,go,marks,active,exit}){
  const box=node('section','pdf-nav'),head=node('div','pdf-head'),list=node('div','pdf-thumbs'),
    saved=node('div','pdf-bookmarks'),range=node('div','pdf-range'),label=node('strong','',t('Trang','Pages'));
  const prev=tool('less','back',t('Nhóm trang trước','Previous pages'),()=>populate(first-24)),
    next=tool('more','right',t('Nhóm trang tiếp','Next pages'),()=>populate(first+24)),
    numbers=node('span');
  box.hidden=true;box.id='pdf-side';
  head.append(label,button('×',exit,'',t('Đóng danh sách trang','Close page list')));
  range.append(prev,numbers,next);
  box.append(head,saved,range,list);
  let first=0,serial=0,painting,queue=Promise.resolve();
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const b=entry.target;
      if(!entry.isIntersecting||box.hidden||!b.isConnected)continue;
      observer.unobserve(b);
      const n=+b.dataset.num,token=serial;
      queue=queue.then(async()=>{
        if(token!==serial||box.hidden||!b.isConnected)return;
        const page=await pdf().getPage(n);
        if(token!==serial||box.hidden||!b.isConnected)return;
        const v=page.getViewport({scale:1});
        const viewport=page.getViewport({scale:Math.min(208/v.width,270/v.height)});
        if(!(viewport.width>0&&viewport.height>0&&viewport.width<300&&viewport.height<300))return;
        const canvas=node('canvas');
        canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
        painting=page.render({canvas,viewport});
        await painting.promise;
        painting=null;
        if(token===serial&&b.isConnected)b.firstChild.replaceChildren(canvas);
        if(n!==active())page.cleanup();
      }).catch(()=>{ /* Page numbers remain usable if a preview fails. */ });
    }
  },{root:list,rootMargin:'240px'});
  function clear(){
    serial++;observer.disconnect();painting?.cancel();painting=null;
    list.replaceChildren();first=0;
  }
  function populate(n){
    clear();
    first=Math.max(1,n);
    const last=Math.min(first+23,pdf().numPages);
    numbers.textContent=first+'–'+last;
    range.hidden=pdf().numPages<=24;
    prev.disabled=first===1;next.disabled=last===pdf().numPages;
    for(let i=first;i<=last;i++){
      const b=button('',()=>go(i),'',t('Trang ','Page ')+i);
      b.dataset.num=i;
      b.append(node('span','pdf-mini'),node('span','',i));
      if(i===active())b.setAttribute('aria-current','page');
      list.append(b);observer.observe(b);
    }
    list.scrollTop=0;
  }
  function sync(){
    if(box.hidden||!pdf())return;
    saved.replaceChildren();
    saved.hidden=!marks().length;
    if(!saved.hidden){
      saved.append(glyph('bookmark'));
      for(const n of marks())saved.append(button(String(n),()=>go(n),'',t('Dấu trang ','Bookmark ')+n));
    }
    const n=active();
    if(!first||n<first||n>=first+24)populate(1+24*Math.floor((n-1)/24));
    for(const b of list.children){
      if(+b.dataset.num!==n){b.removeAttribute('aria-current');continue}
      b.setAttribute('aria-current','page');
      b.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  }
  return {box,sync,clear};
}

export function png(canvas){
  return new Promise((ok,no)=>canvas.toBlob(blob=>blob?ok(blob):no(Error(t('Không tạo được ảnh.','Image export failed.'))),'image/png'));
}

// Use a bounded, unambiguous list. The generated PDF follows source order.
export function selectedPages(source,total){
  const pages=new Set();
  for(const token of source.split(',')){
    const spec=/^\s*(\d{1,5})(?:\s*[-–]\s*(\d{1,5}))?\s*$/.exec(token);
    if(!spec||+spec[1]<1||+spec[1]>total||(spec[2]&&(+spec[2]<+spec[1]||+spec[2]>total)))
      throw Error(t('Kiểm tra số trang. Ví dụ 1, 3-5.','Check page numbers. Example 1, 3-5.'));
    for(let i=+spec[1];i<=+(spec[2]||spec[1]);i++){
      pages.add(i-1);
      if(pages.size>500)throw Error(t('Chọn tối đa 500 trang.','Select up to 500 pages.'));
    }
  }
  return [...pages].sort((a,b)=>a-b);
}

// The range helper above intentionally returns document order for callers that
// need a stable selection. PDF assembly also supports page reordering, so keep
// a second helper that preserves the order entered by the user while retaining
// the same validation and 500-page bound.
export function orderedPages(source,total){
  const pages=[];
  const seen=new Set();
  for(const token of source.split(',')){
    const spec=/^\s*(\d{1,5})(?:\s*[-–]\s*(\d{1,5}))?\s*$/.exec(token);
    if(!spec||+spec[1]<1||+spec[1]>total||(spec[2]&&(+spec[2]<+spec[1]||+spec[2]>total)))
      throw Error(t('Kiểm tra số trang. Ví dụ 1, 3-5.','Check page numbers. Example 1, 3-5.'));
    for(let i=+spec[1];i<=+(spec[2]||spec[1]);i++){
      if(seen.has(i))throw Error(t('Không lặp số trang khi sắp xếp.','Do not repeat pages when reordering.'));
      seen.add(i);pages.push(i-1);
      if(pages.length>500)throw Error(t('Chọn tối đa 500 trang.','Select up to 500 pages.'));
    }
  }
  return pages;
}

export function exportPages({pdf,current,bookmarks,makeFile,textFor,alive}){
  const {body,d,show}=popup(t('Trích trang và ghép PDF','Extract and combine PDFs'));
  const spec=field(t('Phạm vi trang','Page range'),String(current));
  spec.maxLength=2000;
  const omit=field(t('Bỏ qua trang (tùy chọn)','Exclude pages (optional)'));
  omit.maxLength=2000;
  const choose=field(t('Thêm PDF phía sau','Append a PDF'),'','file');
  choose.accept='.pdf,application/pdf';
  const actions=node('div','actions');
  actions.append(button(t('Trang hiện tại','Current'),()=>{spec.value=String(current)}));
  if(bookmarks.length)actions.append(button(t('Trang đã đánh dấu','Bookmarks'),()=>{spec.value=bookmarks.join(', ')}));
  actions.append(button(t('Tất cả','All pages'),()=>{spec.value='1-'+pdf.numPages}));
  const submit=node('div','actions'),status=node('p','muted');
  status.setAttribute('role','status');
  const active=()=>d.open&&body.isConnected&&alive();
  const warning=node('p','muted',t('Giữ thứ tự trang bạn nhập và chiều trang gốc. Bản mới có thể mất chữ ký số, liên kết và biểu mẫu. Chỉ ghép tệp bạn tin cậy.',
    'Keeps the order you enter and the original rotation. Signatures, links and forms may be lost. Only append trusted files.'));
  async function run(text){
    const requested=orderedPages(spec.value,pdf.numPages);
    const excluded=omit.value.trim()?new Set(selectedPages(omit.value,pdf.numPages)):new Set();
    const pages=requested.filter(page=>!excluded.has(page));
    if(!pages.length)throw Error(t('Cần giữ lại ít nhất một trang.','Keep at least one page.'));
    const extra=choose.files[0];
    if(text&&extra)throw Error(t('Bỏ tệp ghép trước khi lấy chữ.','Remove the appended file before extracting text.'));
    if(extra&&(!extra.size||extra.size>16*MiB||!/^%PDF-\d/.test(await extra.slice(0,10).text())))
      throw Error(t('Chọn PDF hợp lệ tối đa 16 MiB.','Choose a valid PDF up to 16 MiB.'));
    const off=body.querySelectorAll('button,input');
    for(const el of off)el.disabled=true;
    try{
      status.textContent=t('Đang xử lý trên máy…','Processing locally…');
      if(text){
        const parts=[];
        let length=0,empty=0;
        for(const i of pages){
          if(!active())return;
          const s=await textFor(i+1);
          if(!s)empty++;
          length+=s.length;
          if(length>2000000)throw Error(t('Quá nhiều văn bản. Chọn ít trang hơn.','Too much text. Select fewer pages.'));
          parts.push('['+t('Trang ','Page ')+(i+1)+']\n'+(s||t('[Không có lớp chữ]','[No text layer]')));
          status.textContent=parts.length+' / '+pages.length;
        }
        if(active()){
          if(empty===pages.length)throw Error(t('Không có lớp chữ. Hãy trích ảnh hoặc trang PDF.','No text layer. Export an image or PDF instead.'));
          makeFile(new Blob([parts.join('\n\n')],{type:'text/plain;charset=utf-8'}),'txt');
        }
      }else{
        const infos=[{document:null,includePages:pages}];
        let total=pages.length;
        if(extra){
          // Verify the appended input and output counts. PDF.js may silently
          // omit a damaged or encrypted input when extracting several files.
          const data=new Uint8Array(await extra.arrayBuffer());
          const count=await verify(data.slice());
          if(count<1||count+total>500)throw Error(t('Tổng số trang tối đa là 500.','Up to 500 pages in total.'));
          total+=count;
          infos.push({document:data});
        }
        if(!active())return;
        const bytes=await pdf.extractPages(infos);
        if(!bytes?.length||bytes.length>64*MiB||await verify(bytes.slice())!==total)
          throw Error(t('Không thể kiểm tra bản ghép. Hãy thử ít trang hơn.','Could not verify output. Try fewer pages.'));
        if(active())makeFile(new Blob([bytes],{type:'application/pdf'}),'pdf');
      }
      if(active())d.close();
    }catch(e){
      if(active())status.textContent=e?.message||t('Tệp không hỗ trợ thao tác này.','Unsupported file.');
    }finally{for(const el of off)el.disabled=false}
  }
  async function verify(data){
    let job;
    try{
      const lib=await import(new URL('../vendor/pdfjs/build/pdf.min.mjs',import.meta.url).href);
      job=lib.getDocument({data,disableWorkerRendering:true,useWasm:false,enableXfa:false});
      const file=await job.promise;
      return file.numPages;
    }catch{throw Error(t('PDF lỗi hoặc cần mật khẩu. Hãy chọn tệp khác.','Damaged or password-protected PDF. Choose another file.'))}
    finally{if(job)await job.destroy().catch(()=>{})}
  }
  submit.append(button(t('Trích chữ · TXT','Extract text · TXT'),()=>run(true)),
    button(t('Tạo PDF mới','Create PDF'),()=>run(false),'primary'));
  body.append(labeled(t('Trang cần lấy trong ','Select pages out of ')+pdf.numPages+t(' trang',' pages'),spec),
    labeled(t('Bỏ qua trang khỏi kết quả (tùy chọn)','Exclude pages from result (optional)'),omit),actions,
    node('small','muted',t('Nhập 1, 3-5 để lấy trang 1, 3, 4, 5. Dùng 3, 1 để sắp xếp lại. Chữ trích ra có thể sai ký hiệu toán.',
      'Enter 1, 3-5 for pages 1, 3, 4, 5. Use 3, 1 to reorder. Extracted text may lose mathematical notation.')),
    labeled(t('Ghép thêm một PDF ở cuối (tùy chọn)','Append another PDF (optional)'),choose),
    warning,status,submit);
  show();spec.focus();spec.select();
}
// A crop is taken from the rendered page, never from its lossy plain text.
export function beginCrop(paper,canvas,filename,stop,create){
  const overlay=node('div','pdf-crop-area'),selection=node('div','pdf-selection');
  overlay.append(selection);paper.append(overlay);
  let point;
  function where(e){
    const r=paper.getBoundingClientRect();
    return [Math.min(r.width,Math.max(0,e.clientX-r.left)),Math.min(r.height,Math.max(0,e.clientY-r.top))];
  }
  function adjust(e){
    const [x,y]=where(e),left=Math.min(x,point[0]),top=Math.min(y,point[1]),
      w=Math.abs(point[0]-x),h=Math.abs(point[1]-y);
    Object.assign(selection.style,{left:left+'px',top:top+'px',width:w+'px',height:h+'px'});
    return {left,top,w,h};
  }
  overlay.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary)return;
    point=where(e);overlay.setPointerCapture(e.pointerId);adjust(e);
  };
  overlay.onpointermove=e=>{if(point&&e.isPrimary)adjust(e)};
  overlay.onpointercancel=()=>{point=null};
  overlay.onpointerup=e=>{
    if(!point||!e.isPrimary)return;
    const {left,top,w,h}=adjust(e);
    point=null;
    if(w<5||h<5)return;
    const sx=canvas.width/paper.clientWidth,sy=canvas.height/paper.clientHeight;
    const image=node('canvas','pdf-snippet');
    image.width=Math.max(1,Math.round(w*sx));image.height=Math.max(1,Math.round(h*sy));
    image.getContext('2d').drawImage(canvas,left*sx,top*sy,w*sx,h*sy,0,0,image.width,image.height);
    stop();
    const {body,d,show}=popup(t('Ảnh trích từ PDF','PDF clipping')),actions=node('div','actions');
    body.append(image,actions);
    if(create)actions.append(button(t('Mở ảnh trong Docs','Open clipping in Docs'),async event=>{
      const b=event.currentTarget;
      b.disabled=true;
      const active=()=>d.open&&body.isConnected;
      try{await create(image,active);if(active())d.close()}
      finally{b.disabled=false}
    }));
    if(navigator.clipboard?.write&&window.ClipboardItem){
      actions.append(button(t('Sao chép ảnh','Copy image'),async()=>{
        try{
          await navigator.clipboard.write([new ClipboardItem({'image/png':png(image)})]);
          d.close();notice(t('Đã sao chép ảnh.','Image copied.'));
        }catch{notice(t('Không có quyền sao chép. Bạn có thể tải PNG.','Clipboard unavailable. You can download the PNG.'),true)}
      }));
    }
    actions.append(button(t('Tải PNG','Download PNG'),async()=>{download(await png(image),filename+'.png');d.close()},'primary'));
    show();
  };
  return ()=>overlay.remove();
}
