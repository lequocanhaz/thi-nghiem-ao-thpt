import {illustration} from './app-icons.js';
import {t,$,node,button,field,labeled,popup,notice,dismissNotice,warn,download,loadStyle,MiB} from './common.js';
import {libraryView,searchField,enableDrop} from './workspace.js';
import * as db from './storage.js?v=2';
import {glyph,themeToggle,settingsButton} from './settings.js';
import {mountQuestionBank} from './question-bank.js';
import {mountHandbook} from './handbook.js';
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
  const i=node('span','mark '+kind);
  i.append(illustration(kind));
  i.setAttribute('aria-hidden','true');return i;
}
let current=null,folder='',pending=null;
const examNamePattern=/(^|[ _.-])(đề|de|thi|test|exam|kiem|kiểm|giữa|cuối|midterm|final)([ _.-]|$)/iu;
function docLines(data){
  const read=kids=>(kids||[]).map(k=>typeof k==='string'?k:k?.tag==='math'?`\\(${k.tex||''}\\)`:k?.kids?read(k.kids):'').join('');
  return (data?.blocks||[]).map(block=>read(block.kids)).map(s=>s.trim()).filter(Boolean);
}
function inferredPeriod(name){
  const n=name.toLocaleLowerCase();if(/giữa|midterm/.test(n))return 'midterm';if(/cuối|final/.test(n))return 'final';if(/thi thử|mock|đề thử/.test(n))return 'mock';if(/thường xuyên|regular|15 phút/.test(n))return 'regular';return 'practice';
}
function looksLikeExamText(text,name=''){
  return examNamePattern.test(name)||/(?:^|\n)\s*(?:câu|question|bài)\s*\d+\s*[.):\-]/imu.test(String(text||''));
}
async function importExamText(text,sourceFile,title,meta={}){
  if(!looksLikeExamText(text,sourceFile?.name||''))return null;
  const {parseExamText}=await import('./exam-import.js');
  const exam=parseExamText(text,{...meta,name:title,title,sourceFile:sourceFile?.name||'',sourceTitle:title,examPeriod:inferredPeriod(sourceFile?.name||title)});
  if(!exam.questions?.length)return null;
  let added=0;
  for(const question of exam.questions){
    try{await db.createQuestion({...question,sourceFile:sourceFile?.name||'',sourceTitle:title,examPeriod:exam.examPeriod||'practice',educationLevel:'THPT'});added++}catch{}
  }
  return {exam,added};
}
async function extractExamQuestions(data,sourceFile,title){
  const lines=docLines(data),questions=[];let currentQuestion=null;
  const option=/^([A-D])[.)]\s*(.+)$/iu,stem=/^(?:câu|question)\s*(\d+)\s*[.:)]\s*(.*)$/iu;
  for(const line of lines){
    const match=line.match(stem);if(match){currentQuestion={prompt:match[2],choices:[],answer:null};questions.push(currentQuestion);continue}
    const opt=line.match(option);if(currentQuestion&&opt)currentQuestion.choices.push({id:crypto.randomUUID(),text:opt[2]});
  }
  let added=0;for(const q of questions){if(q.choices.length!==4||!q.prompt)continue;try{await db.createQuestion({...q,id:crypto.randomUUID(),type:'choice',subject:'',topic:'',grade:'',level:0,examPeriod:inferredPeriod(sourceFile),educationLevel:'THPT',sourceFile,sourceTitle:title});added++}catch{}}
  return added;
}
async function task(fn){
  if(pending)return notice(t('Đang xử lý tệp trước. Hãy chờ hoặc chọn Hủy.','Another file is being processed. Wait or cancel it first.'),true);
  const controller=pending=new AbortController();
  const busy=node('div','busy',t('Đang xử lý trên thiết bị…','Processing on device…'));
  busy.setAttribute('role','status');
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
  body.classList.add('new-file-form');
  const actions=node('div','actions');
  actions.append(button(t('Hủy','Cancel'),()=>d.close()),submit);
  body.append(input,actions);show();input.select();
}
async function create(name,kind,content,source){
  const meta=await db.create(name,kind,content,source,folder);
  location.hash=pathOf(meta);
}
function start(kind){
  if(kind==='pdf'||kind==='image'){
    picker.accept=kind==='pdf'?'.pdf':'.png,.jpg,.jpeg,.webp,.gif,.bmp';picker.click();return;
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
async function prepareFile(file,signal,recover=false,part){
  const {identify,raster,delimited}=await import('./formats.js');
  const {type:ext,text}=await identify(file,signal);
  let name=file.name.replace(/\.[^.]+$/,'').slice(0,140);
  if(part!==undefined)name=name.slice(0,120)+t(' · Phần ',' · Part ')+(part+1);
  let data,kind=ext,hint='';
  const invalid=()=>{throw Error(t('Tệp lỗi hoặc định dạng chưa hỗ trợ.','Invalid or unsupported file.'))};
  if(raster.includes(ext)){
    await (await import('./editors.js')).validateImage(file);
    if(ext==='gif')hint=t('Chỉnh ảnh tĩnh từ khung đầu của GIF.','Editing the first frame as a still image.');
    kind='image';data={blob:file,rotation:0,width:0,height:0};
  }else if(ext==='pdf'){
    data={notes:''};
  }else if(ext==='xlsx'){
    data=await (await import('./ooxml.js')).readWorkbook(file,signal);
    hint=t('Đã nhập giá trị của '+data.sheets.length+' trang tính hiện. Công thức gốc chỉ để xem.',
      'Loaded '+data.sheets.length+' visible worksheets. Source formulas are for reference.');
  }else if(ext==='pptx'){
    data=await (await import('./ooxml.js')).readOffice(file,ext,signal);
    hint=t('Chỉ nhập chữ của trang chiếu.','Imported slide text only.');
  }else if(ext==='csv'||ext==='tsv'){
    data=delimited(text,ext);kind='xlsx';
  }else if(['odt','odp','ods','flat','fodt','fods','fodp'].includes(ext)){
    await docs();
    ({kind,data}=await (await import('./open-document.js')).readODF(file,text,signal));
    hint=t('Đã nhập nội dung OpenDocument. Hình ảnh và định dạng phức tạp có thể thiếu.',
      'Imported OpenDocument content. Images and complex formatting may be missing.');
  }else if(ext==='ole'){
    const legacy=await (await import('./ooxml.js')).readLegacyOffice(file,signal);
    kind=legacy.kind;
    if(kind==='docx'){
      const {plain,sanitize}=await import('./document.js');
      data=sanitize(plain(legacy.text));
      hint=t('DOC cũ · Chỉ nhập chữ ở thân bài. Kiểm tra nội dung ẩn, thay đổi đã theo dõi và ký hiệu trước khi chia sẻ.',
        'Legacy DOC · Main text only. Check hidden text, tracked edits and symbols before sharing.');
    }else if(kind==='xlsx'){
      data=legacy.data;
      hint=t('XLS cũ · Chỉ nhập giá trị lưu sẵn của các trang tính hiện. Ngày tháng có thể ở dạng số.',
        'Legacy XLS · Cached values on visible worksheets only. Dates may appear as numbers.');
    }else{
      data=legacy.data;
      hint=t('PPT cũ · Chỉ nhập chữ trên trang chiếu. Hình ảnh và ghi chú không đi kèm.',
        'Legacy PPT · Slide text only. Pictures and speaker notes are omitted.');
    }
  }else{
    kind='docx';
    const {readDoc,plain,sanitize,reviews}=await import('./document.js');
    const preview=()=>({name:name||kinds.docx[2],preview:text});
    if(ext==='txt'){
      data=sanitize(plain(text));
      const imported=await importExamText(text,file,name);
      if(imported){kind='exam';data=imported.exam;hint=t('Đã nhận diện '+imported.added+' câu và thêm vào ngân hàng đề.','Detected '+imported.added+' questions and added them to the question bank.');}
    }
    else if(['html','htm','xhtml','epub'].includes(ext)){
      await docs();
      const {projectHTML,readChapter}=await import('./web-text.js');
      const source=ext==='epub'?await readChapter(file,part,signal):text;
      const out=projectHTML(source);
      data=out.data;
      hint=t('Đã nhập chữ, bảng và công thức cơ bản. Ảnh và bố cục có thể thiếu.',
        'Imported text, tables and basic equations. Images and layout may be missing.');
      if(out.skipped)hint+=' '+t('Cần đối chiếu '+out.skipped+' công thức.',out.skipped+' equations need review.');
    }else if(ext==='json'){
      let parsed;
      try{parsed=JSON.parse(text)}catch{invalid()}
      const measurementSchemas=['quanh.measurements/1','quanh.practice.v1','thpt.session.v1'];
      if(parsed&&typeof parsed==='object'&&measurementSchemas.includes(parsed.schema)){
        const book=(await import('./measurements.js')).measurementBook(parsed);
        kind='xlsx';
        data={rows:book.rows,sheets:book.sheets,measurement:book.measurement};
        const sourceType=book.measurement?.sourceType||'unknown';
        const units=(book.measurement?.columns||[]).map(column=>column.unit).filter(Boolean).join(', ');
        hint=t(`Đã nhập ${Math.max(0,book.rows.length-1)} số đo vào Sheets · nguồn ${sourceType} · đơn vị ${units||'chưa khai báo'}. Điều kiện và phép tính chi tiết chỉ giữ trong JSON gốc.`,
          `Imported ${Math.max(0,book.rows.length-1)} measurements into Sheets · ${sourceType} source · units ${units||'not declared'}. Detailed conditions and derivations remain in the original JSON.`);
      }else if(parsed&&typeof parsed==='object'&&('blocks' in parsed||'schema' in parsed)){
        await docs();
        data=sanitize(parsed);
        await (await import('./ooxml.js')).checkImages(data.blocks,signal);
      }else if(Array.isArray(parsed?.questions)){
        kind='exam';data=(await import('./exam.js')).restoreExam(parsed);
        name=String(data.title||data.name||name).replace(/\.[^.]+$/,'').slice(0,140)||name;
        for(const question of data.questions){
          try{await db.createQuestion({...question,sourceFile:file.name,sourceTitle:data.title||data.name||name,examPeriod:data.examPeriod||'practice',educationLevel:'THPT'})}catch{}
        }
        hint=t('Bản đề này có thể chứa đáp án và lời giải.','This backup may include answers and solutions.');
      }else return preview();
    }else if(ext==='docx'){
      await docs();
      const {doc,full,report}=await readDoc(file,signal,{recover,part});data=doc;
      const missing=reviews(doc).length;
      if(missing)hint=t(missing+' công thức cần đối chiếu. Bấm vào vị trí đánh dấu để sửa.',missing+' equations need review. Select a marker to edit.');
      else if(!full)hint=t('Đã nhập nội dung Word. Bố cục có thể thay đổi.','Imported Word content. Layout may change.');
      if(report?.skipped)hint+=' '+t('Có '+report.skipped+' hình cần xem trong bản gốc.',
        'Check '+report.skipped+' pictures in the original.');
      if(looksLikeExamText(docLines(data).join('\n'),file.name)){
        const heading=docLines(data)[0];if(heading&&heading.length<=120&&examNamePattern.test(heading))name=heading;
        const imported=await importExamText(docLines(data).join('\n'),file,name);
        if(imported){kind='exam';data=imported.exam;hint=t('Đã nhận diện '+imported.added+' câu và thêm vào ngân hàng đề.','Detected '+imported.added+' questions and added them to the question bank.')}
        else {const extracted=await extractExamQuestions(data,file.name,name);if(extracted)hint+=' '+t('Đã tách '+extracted+' câu vào ngân hàng câu hỏi.','Extracted '+extracted+' questions into the question bank.')}
      }
    }else if(ext==='rtf'){
      const {richText}=await import('./text-import.js');
      if(file.size>MiB)invalid();
      data=sanitize(plain(richText(new Uint8Array(await file.arrayBuffer()))));
      hint=t('Chỉ nhập văn bản RTF.','Imported RTF text only.');
    }else if(['md','markdown','tex','latex'].includes(ext)){
      await docs();
      const out=(await import('./text-import.js')).markup(text,ext);data=out.data;
      hint=t('Đã nhập nội dung và công thức cơ bản. Giữ dạng chữ ở những phần chưa chuyển được.',
        'Imported the text and basic equations. Unconverted parts remain as text.');
      const imported=await importExamText(text,file,name);
      if(imported){kind='exam';data=imported.exam;hint=t('Đã nhận diện '+imported.added+' câu và thêm vào ngân hàng đề.','Detected '+imported.added+' questions and added them to the question bank.');}
    }else if(['mathml','mml'].includes(ext)){
      await docs();
      const {parseXML,mathML}=await import('./text-import.js');
      try{
        const root=parseXML(text);if(root.localName!=='math')invalid();
        data=plain();data.blocks[0].kids=[mathML(root)];
      }catch{return preview()}
    }else return preview();
  }
  signal.throwIfAborted();
  return {name:name||kinds[kind][2],kind,data,hint};
}
async function importFile(file,signal,recover=false,part){
  const {name,kind,data,hint,preview}=await prepareFile(file,signal,recover,part);
  signal.throwIfAborted();
  if(preview!==undefined){
    const {previewText}=await import('./formats.js');
    const {plain,sanitize}=await import('./document.js');
    return previewText(file,preview,()=>create(name,'docx',sanitize(plain(preview)),file));
  }
  await create(name,kind,data,file);
  if(hint)notice(hint+' '+t('Bản gốc được giữ riêng.','Original retained separately.'));
}
picker.onchange=()=>{
  const files=Array.from(picker.files);picker.value='';
  openFiles(files).catch(warn);
};
async function openFiles(files){
  if(!files.length)return;
  if(files.length===1)return openLocal(files[0]);
  dismissNotice();
  if(pending)return notice(t('Đang xử lý tệp trước.','Still processing the previous file.'),true);
  const target=folder;
  const {batch}=await import('./batch.js');
  batch(files,{prepareFile,save:(file,item)=>db.create(item.name,item.kind,item.data,file,target),
    pathOf,refresh,openLocal});
}
function openLocal(file,part){
  dismissNotice();
  return task(signal=>importFile(file,signal,false,part)).catch(err=>{
    if(err?.name==='SectionChoiceError')return selectPart(file,err.sections);
    if(err?.name!=='EquationReviewError')return warn(err);
    notice(t('Cần đối chiếu công thức Word số '+err.index+'. Có thể mở phần đọc được và giữ nguyên tệp gốc.',
      'Check Word equation '+err.index+'. You can open the readable parts and keep the original.'),true,null,{label:t('Mở bản có đánh dấu','Open with markers'),run:()=>task(signal=>importFile(file,signal,true,part))});
  });
}
function selectPart(file,sections){
  const {body,d,show}=popup(t('Chọn phần muốn mở','Choose a section'));
  body.classList.add('section-choice');
  body.append(node('p','muted',t('Mỗi phần tạo một bản riêng. Tệp gốc vẫn đầy đủ. Để chọn phần khác, mở lại bản gốc trong menu Tệp.',
    'Each section opens as a new copy with the entire original. Reopen the original from File to choose another section.')));
  const list=node('div','section-list');
  sections.forEach(({title,detail},i)=>{
    const label=t('Phần ','Part ')+(i+1);
    const b=button('',()=>{d.close();return openLocal(file,i)},'section-pick');
    b.append(node('strong','',label+(detail?' · '+detail:'')),node('small','',title));
    list.append(b);
  });
  body.append(list);show();
}
enableDrop(files=>openFiles(files).catch(warn));
function fileMenu(m,folders){
  const {body,d,show}=popup(m.name);
  async function done(fn){d.close();await fn();refresh()}
  body.classList.add('file-options');
  const title=d.querySelector('#dialogTitle');
  title.prepend(illustration(m.kind));
  function act(symbol,label,fn,cls=''){
    const option=button(label,()=>done(fn),cls);
    option.prepend(glyph(symbol));body.append(option);
  }
  if(m.trash){
    act('restore',t('Khôi phục','Restore'),()=>db.save({...m,trash:false}));
    act('trash',t('Xóa vĩnh viễn','Delete permanently'),()=>{
      if(confirm(t('Xóa cả tài liệu và bản gốc? Không thể hoàn tác.','Permanently delete file and original?')))return db.save(m,null).then(()=>{
        if(m.kind==='pdf')try{localStorage.removeItem('qo-reading-'+m.id)}catch{}
      });
    },'danger');
  }else{
    const rename=button(t('Đổi tên','Rename'),()=>ask(t('Đổi tên','Rename'),m.name,async name=>{
      await db.save({...m,name});refresh();
    }));
    rename.prepend(glyph('rename'));body.append(rename);
    act('copy',t('Nhân bản','Duplicate'),async()=>{
      const o=await db.get(m.id);
      await db.create(m.name.slice(0,125)+t(' (bản sao)',' (copy)'),m.kind,o.content,o.source,m.folder);
    });
    const select=node('select');select.add(new Option(t('Thư mục gốc','Root'),''));for(const f of folders)select.add(new Option(f.name,f.id));
    const move=button(t('Di chuyển','Move'),()=>done(()=>db.save({...m,folder:select.value})));
    select.value=m.folder;move.disabled=true;
    select.onchange=()=>{move.disabled=select.value===m.folder};
    const destination=node('div','destination');
    destination.append(labeled(t('Thư mục','Folder'),select),move);body.append(destination);
    act('trash',t('Chuyển vào thùng rác','Move to trash'),async()=>{
      const saved=await db.save({...m,trash:true});
      notice(t('Đã chuyển tệp vào thùng rác.','File moved to trash.'),false,async()=>{
        // Use the revision returned by the trash transaction. A concurrent
        // restore, delete or folder change must never be overwritten by Undo.
        try{await db.save({...saved,trash:false})}
        catch(error){
          if(error.name!=='ConflictError')throw error;
          throw Error(t('Tệp đã thay đổi ở thẻ khác. Không thể hoàn tác thay đổi này.',
            'File changed in another tab. This change could not be undone.'));
        }finally{refresh()}
      });
    },'danger');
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
  ['bank',t('Kho đề thi','Question bank')],['handbook',t('Sổ tay công thức','Formula handbook')],['star',t('Yêu thích','Favorites')],['templates',t('Thư viện mẫu','Templates')],['trash',t('Thùng rác','Trash')]
];
function options(){return settingsButton({save:()=>current?.flush(),offline})}
function header(search){
  const labs=link(t('Thí nghiệm','Experiments'),'../#library','labs');
  labs.title=labs.textContent;
  labs.append(glyph('open'));
  if(!search){top.append(brand(),node('span','grow'),labs,themeToggle(),options());return}
  const toggle=button('',()=>{
    layout.classList.toggle('compact');
    apply();
    try{localStorage.setItem('qo-sidebar',layout.classList.contains('compact')?'compact':'open')}catch{}
  },'sidebar-toggle');
  const layout=main.querySelector('.layout');
  function apply(){
    const expanded=!layout.classList.contains('compact');
    toggle.title=expanded?t('Thu gọn thanh bên','Collapse sidebar'):t('Mở rộng thanh bên','Expand sidebar');
    toggle.setAttribute('aria-label',toggle.title);
    toggle.setAttribute('aria-expanded',String(expanded));
    toggle.setAttribute('aria-controls','office-nav');
  }
  try{layout.classList.toggle('compact',localStorage.getItem('qo-sidebar')==='compact')}catch{}
  toggle.append(glyph('panel'));apply();
  top.append(toggle,brand(),search,labs,themeToggle(),options());
}
let library=null;
async function home(page,id,epoch){
  const [files,folders]=await Promise.all([db.list(),db.list('folders')]);
  if(epoch!==version)return;
  const parent=folders.find(f=>f.id===id);
  folder=page==='folder'&&parent?id:'';
  const {box,search}=searchField(page);
  const sidebar=node('aside'),area=node('section','area'),layout=node('div','layout');
  sidebar.id='office-nav';
  const upload=button('',pick,'primary',t('Mở từ thiết bị','Open file'));
  upload.append(node('span','',upload.title));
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
    a.title=name;a.setAttribute('aria-label',name);
    a.append(glyph(url),node('span','',name));sidebar.append(a);
  }
  const labLink=link(t('Thí nghiệm','Experiments'),'../#library','mobile-lab');
  labLink.prepend(glyph('open'));sidebar.append(labLink);
  const add=button('',()=>ask(t('Thư mục mới','New folder'),'',async name=>{location.hash='folder/'+await db.folder(name)}),'',t('Thư mục mới','New folder'));
  add.append(glyph('plus'));
  const label=node('div','section-title');label.append(node('span','',t('Thư mục','Folders')),add);sidebar.append(label);
  for(const f of folders){
    const a=link('','#folder/'+f.id,folder===f.id?'active':'');
    if(folder===f.id)a.setAttribute('aria-current','page');
    a.title=f.name;a.setAttribute('aria-label',f.name);a.append(glyph('folder'),node('span','',f.name));sidebar.append(a);
  }
  const info=node('div','disclaimer'),cap=node('strong');
  cap.append(glyph('device'),t('Trên thiết bị này','On this device'));
  info.append(cap,node('p','',t('Tải bản sao trước khi xóa dữ liệu trình duyệt.','Download a copy before clearing browser data.')));
  sidebar.append(info);
  layout.append(sidebar,area);main.append(layout);header(box);
  layout.dataset.page=page;
  const row=node('div','headline'),title=(folder&&parent?.name)||menu.find(a=>a[0]===page)?.[1]||'Quanh Office';
  row.append(node('h1','',page==='home'?t('Bắt đầu nhanh','Quick start'):title));
  if(page==='home'){
    const newFolder=button(t('Tạo thư mục','Create folder'),()=>add.click(),'new-folder');
    newFolder.prepend(glyph('folder'));row.append(newFolder);
  }
  if(page==='bank'){
    const newExam=button(t('Tạo đề mới','Create test'),()=>start('exam'),'new-folder');
    newExam.prepend(glyph('plus'));row.append(newExam);
    area.append(node('p','section-intro',t('Kho đề thi lưu các đề Exam trên thiết bị. Tạo đề mới hoặc mở tệp JSON có trường questions để nhập ngân hàng câu hỏi theo ma trận.','This question bank stores Exam files on this device. Create a test or open a JSON file with a questions field to import a question set by blueprint.')));
  }
  if(folder)row.append(button(t('Xóa thư mục','Remove folder'),async()=>{
    if(confirm(t('Chuyển tệp về thư mục gốc và xóa thư mục này?','Move files to root and remove this folder?'))){
      await db.removeFolder(folder);location.hash='drive';
    }
  }));
  area.append(row);
  if(page==='bank')mountQuestionBank(area);
  if(page==='handbook'){
    await loadStyle('./handbook.css');
    await mountHandbook(area,{create,search});
  }
  if(page==='home'||folder){
    const tiles=node('div','tiles');
    for(const [kind,[name,,desc]] of Object.entries(kinds)){
      const b=button('',()=>start(kind),'tile '+kind);
      const face=node('div','tile-art');
      face.append(illustration(kind));
      b.append(face,node('strong','',''+name),node('small','',desc));tiles.append(b);
    }
    area.append(tiles);
  }
  library=libraryView({page,area,search,files,folders,folder,kinds,link,pathOf,fileMenu,illustration,create,pick});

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
  body.classList.add('export-options');
  function add(label,fn){
    const b=button(label,()=>{d.close();return fn()});
    b.prepend(glyph(label.endsWith('PDF')?'print':'download'));
    body.append(b);
  }
  const send=(blob,ext)=>download(blob,m.name+'.'+ext);
  const text=(s,ext)=>send(new Blob([s],{type:'text/plain;charset=utf-8'}),ext);
  if(m.kind==='docx'){
    const {forWord,textOf,sanitize,materialize,reviews}=await import('./document.js');
    const missing=reviews(data);
    const warning=t('Còn '+missing.length+' công thức cần đối chiếu. Bản xuất sẽ giữ dấu nhắc tại các vị trí này.',
      missing.length+' equations need review. Markers will appear in the export.');
    if(missing.length)body.append(node('p','bad',warning));
    const allow=()=>!missing.length||confirm(warning+' '+t('Tiếp tục?','Continue?'));
    const format=source&&await originalPackage(source);
    if(format==='epub'){
      const another=button(t('Chọn chương khác','Choose another chapter'),async()=>{
        d.close();await current.flush();
        await selectEpubChapter(source);
      });
      another.prepend(glyph('restore'));body.append(another);
    }
    if(format==='docx'){
      const restore=button(t('Mở bản gốc thành bản sao','Open original as a copy'),async()=>{
        d.close();await current.flush();
        await task(async signal=>{
          const {readDoc}=await import('./document.js');
          let doc;
          try{({doc}=await readDoc(source,signal))}
          catch(error){
            if(error.name==='SectionChoiceError')return selectPart(source,error.sections);
            if(error.name!=='EquationReviewError')throw error;
            if(!confirm(t('Có công thức cần đối chiếu. Mở bản sao có đánh dấu?','Some equations need review. Open a copy with markers?')))return;
            ({doc}=await readDoc(source,signal,{recover:true}));
          }
          signal.throwIfAborted();
          await create(m.name.slice(0,120)+t(' (từ bản gốc)',' (from original)'),m.kind,doc,source);
        });
      });
      restore.prepend(glyph('restore'));body.append(restore);
    }
    add('Word · DOCX',()=>task(async signal=>{
      if(!allow())return;
      const out=forWord(data,signal);
      if((out.unsupported||!out.withCopy)&&!confirm([
        out.unsupported?t(out.unsupported+' công thức sẽ được ghi bằng mã LaTeX.',out.unsupported+' equations will be saved as LaTeX.'):'',
        !out.withCopy?t('Quá lớn để nhúng bản chỉnh sửa. Hãy lưu thêm JSON.','Too large to include an editable snapshot. Keep a JSON copy.'):'',
        t('Tiếp tục?','Continue?')].join('\n')))return;
      send(await out.make(),'docx');
    }));
    add(t('In hoặc lưu PDF','Print or save PDF'),async()=>{if(!allow())return;await document.fonts.ready;window.print()});
    add('TXT',()=>{if(allow())text(textOf(data),'txt')});
    add('HTML',()=>{
      if(!allow())return;
      const out=node('div');out.append(...sanitize(data).blocks.map(materialize));
      for(const eq of out.querySelectorAll('.eq'))eq.replaceWith(eq.querySelector('math')||eq.dataset.tex);
      for(const mark of out.querySelectorAll('.eq-review'))mark.replaceWith(mark.textContent);
      text('<!doctype html><meta charset="utf-8"><style>body{max-width:44em;margin:3em auto}td,th{border:1px solid}table{border-collapse:collapse}img{max-width:100%;height:auto}hr{break-after:page}</style>'+out.innerHTML,'html');
    });
    add('Quanh Docs · JSON',()=>text(JSON.stringify(data),'json'));
    body.append(node('small','muted',t('Word có thể thay đổi dàn trang. Giữ thêm JSON để mở lại nội dung trong Quanh Docs.',
      'Word may reflow content. Keep a JSON copy for reopening in Quanh Docs.')));
  }else if(m.kind==='image')add('PNG',async()=>send(await api.imageBlob(),'png'));
  else if(m.kind==='pdf'){
    if(api.convert)add(t('Chuyển PDF sang Docs','Convert PDF to Docs'),api.convert);
    if(api.extractPages)add(t('Trích trang và ghép PDF','Extract and combine PDFs'),api.extractPages);
    if(api.pageImage)add(t('Trang hiện tại · PNG','Current page · PNG'),api.pageImage);
    if(api.pageText)add(t('Văn bản trang hiện tại · TXT','Current page text · TXT'),api.pageText);
    add(t('Ghi chú · TXT','Notes · TXT'),()=>text(data.notes,'txt'));
  }
  else if(m.kind==='exam')add(t('Sao lưu đề và đáp án · JSON','Backup with answers · JSON'),()=>text(JSON.stringify(data),'json'));
  else{
    add(m.kind.toUpperCase(),()=>task(async signal=>send(await (await import('./ooxml.js')).writeOffice(m.kind,data,signal),m.kind)));
    if(m.kind==='xlsx')for(const type of ['csv','tsv'])add(type.toUpperCase(),async()=>{
      const {saveDelimited}=await import('./formats.js');
      const {blob,escaped}=saveDelimited(api.selectedRows(),type);
      if(escaped&&!confirm(t('Thêm dấu nháy đơn trước '+escaped+' ô giống công thức để tránh chạy khi mở. Tiếp tục?',
        'Prefix '+escaped+' formula-like cells with an apostrophe to avoid execution. Continue?')))return;
      send(blob,type);
    });
  }
  const advice=api.exportAdvice?.();
  if(advice){
    const note=node('small','muted',advice);
    note.id='export-advice';
    body.querySelector('button').setAttribute('aria-describedby',note.id);
    body.append(note);
  }
  if(source)add(t('Tải bản gốc','Download original'),()=>{
    if(/\.(?:doc|xls|ppt|x?html?|svg|js|mjs|vbs|bat|cmd|ps1|com|exe|hta|lnk|msi|reg|sh)$/i.test(source.name)&&
      !confirm(t('Bản gốc có thể chứa mã chạy khi mở. Chỉ tải nếu bạn tin cậy tệp này.','This original may run code when opened. Download only if trusted.')))return;
    download(source,source.name);
  });
  show();
}
async function originalPackage(source){
  if(await source.slice(0,4).text()!=='PK\x03\x04')return null;
  try{return await (await import('./ooxml.js')).inspectPackage(source)}catch{return null}
}
async function selectEpubChapter(source){
  const chapters=await (await import('./ooxml.js')).readBookPart(source,'manifest');
  const {body,d,show}=popup(t('Chọn chương EPUB','Choose EPUB chapter'));
  body.classList.add('section-choice');
  const list=node('div','section-list');
  chapters.forEach((item,i)=>{
    const b=button('',()=>{d.close();return openLocal(source,i)},'section-pick');
    b.append(node('strong','',t('Chương ','Chapter ')+(i+1)),node('small','',item.title));
    list.append(b);
  });
  body.append(node('p','muted',t('Mỗi chương tạo một bản Docs riêng. Tệp EPUB vẫn được giữ nguyên.',
    'Each chapter becomes a separate Docs copy. The EPUB stays unchanged.')),list);
  show();
}
async function openFile(id,page,epoch){
  const o=await db.get(id);
  if(!o||o.meta.trash||kinds[o.meta.kind][3]!==page)throw Error(t('Không có tệp này trên máy.','File unavailable on this device.'));
  const m=o.meta,kind=m.kind;
  // Legacy versions stored a text projection. Restore only when every block
  // still matches it. Keep the original and all student edits untouched.
  if(kind==='docx'&&/\.docx$/i.test(o.source?.name||'')&&
     o.content.blocks.every(b=>b.tag==='p'&&b.kids?.every(k=>typeof k==='string'||k.tag==='br'))){
    await docs();
    const {readDoc,plain,sanitize}=await import('./document.js');
    try{
      const converted=await readDoc(o.source);
      if(epoch!==version)return;
      if(!converted.full){
        const previous=sanitize(plain(converted.previousText));
        if(JSON.stringify(previous)===JSON.stringify(o.content))o.content=converted.doc;
        else if(converted.doc.blocks.some(b=>b.tag==='table'||b.kids?.some(k=>k.tag==='math'))){
          notice(t('Đã giữ các sửa đổi của bạn. Chọn Tệp → Mở bản gốc thành bản sao để xem lại bảng và công thức.',
            'Your edits are preserved. Choose File → Open original as a copy to recover tables and equations.'));
        }
      }
    }catch{
      if(epoch!==version)return;
      notice(t('Đây là bản văn bản cũ. Hãy tải bản gốc để đối chiếu công thức.','Legacy text copy. Check equations in the original download.'),true);
    }
  }
  const content=o.content;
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
  else if(kind==='pdf'){
    await loadStyle('./pdf.css');
    api=(await import('./pdf.js')).mountPdf(host,o,change,async(doc,label,active)=>{
      await flush();
      if(!active())return;
      const meta=await db.create(m.name.slice(0,105)+' · '+label,'docx',doc,null,m.folder);
      if(active())location.hash=pathOf(meta);
    });
  }
  else if(kind==='exam'){
    await loadStyle('./exam.css');
    api=(await import('./exam.js')).mountExam(host,content,change,async(name,doc)=>pathOf(await db.create(name,'docx',doc,null,m.folder)));
  }else{
    await loadStyle('./editors.css');
    if(kind!=='image')await loadStyle(kind==='xlsx'?'./sheets.css':'./slides.css');
    api=(await import('./editors.js')).mountEditor(host,kind,content,change);
  }
  if(epoch!==version){api.destroy();return}
  const name=field(t('Tên tài liệu','File name'),m.name);name.className='filename';name.maxLength=140;
  name.oninput=()=>{
    if(!name.value.trim())return;
    m.name=name.value.trim();
    document.title=m.name+' · Quanh Office';
    api.rename?.(m.name);
    change();
  };
  name.onblur=()=>name.value=m.name;
  current={flush,dirty,path:pathOf(m),destroy:()=>api.destroy()};
  document.body.classList.add('editing');
  document.title=m.name+' · Quanh Office';
  function fileActions(){
    const {body,d,show}=popup(t('Tệp','File'));body.classList.add('file-actions');
    const action=(label,fn,cls='')=>{const b=button(label,async()=>{d.close();await fn()},cls);b.prepend(glyph(label.includes('Mở')?'upload':label.includes('Đóng')?'back':label.includes('In')?'print':'file'));body.append(b)};
    // Open the native chooser while the click still has user activation.
    // Saving is then awaited before the selected file can replace this view.
    action(t('Mở tệp mới','Open new file'),async()=>{pick();await flush()});
    action(t('Tạo tài liệu mới cùng loại','New document of this type'),async()=>{await flush();start(kind)});
    action(t('Lưu bản sao','Save a copy'),async()=>{await flush();const copy=await db.create(m.name.slice(0,129)+t(' (bản sao)',' (copy)'),kind,structuredClone(content),o.source,m.folder);location.hash=pathOf(copy)});
    action(t('Đổi tên','Rename'),async()=>ask(t('Đổi tên','Rename'),m.name,async value=>{m.name=value;name.value=value;api.rename?.(value);change();await flush()}));
    action(t('Tải xuống và in','Download & print'),async()=>{await flush();await exportMenu(o,api)});
    if(o.source)action(t('Tải bản gốc','Download original'),()=>download(o.source,o.source.name));
    action(t('In tài liệu','Print document'),()=>window.print());
    action(t('Đóng tài liệu','Close document'),async()=>{await flush();location.hash='home'},'danger');
    show();
  }
  const back=link('','#home','back'),fileButton=button(t('Tệp','File'),fileActions,'file-button'),save=button(t('Lưu','Save'),flush,'save-now'),exportFile=button(t('Tải xuống','Download'),()=>exportMenu(o,api),'primary export-file');
  back.append(glyph('back'));exportFile.prepend(glyph('download'));
  save.title=t('Lưu ngay (Ctrl+S)','Save now (Ctrl+S)');
  top.append(back,fileButton,icon(kind),name,node('span','grow'),status,recover,options(),save,exportFile);
  top.firstChild.setAttribute('aria-label',t('Về Office','Office home'));
  main.append(host);
  api.start?.();
  db.visit(id).catch(warn);
}
let version=0;
async function route(){
  const epoch=++version;
  const prev=$('#notice');
  if(prev?.classList.contains('bad')||prev?.querySelector('.notice-undo'))dismissNotice();
  if(current){
    const old=current;
    try{await old.flush()}catch(err){
      history.replaceState(null,'',old.path);warn(err);return;
    }
    if(epoch!==version)return;
    old.destroy();current=null;
  }
  library?.destroy();library=null;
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
function refresh(){
  if(!library)return route().catch(warn);
  const owner=library;
  db.list().then(files=>{if(library===owner)owner.update(files)}).catch(warn);
}
addEventListener('hashchange',()=>route().catch(warn));
addEventListener('beforeunload',e=>{if(current?.dirty()){e.preventDefault();e.returnValue=true}});
document.addEventListener('visibilitychange',()=>{if(document.hidden)current?.flush().catch(warn)});
addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='o'&&!e.altKey&&!e.isComposing&&!$('#popup').open){
    e.preventDefault();pick();return;
  }
  if(library&&!$('#popup').open&&!e.isComposing&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){
    e.preventDefault();library.focus();return;
  }
  if(library&&!$('#popup').open&&!e.isComposing&&!e.defaultPrevented&&!e.altKey&&!e.shiftKey&&
    (e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.closest?.('input,textarea,select,[contenteditable]')){
    const undo=$('#notice .notice-undo:not(:disabled)');
    if(undo){e.preventDefault();undo.click();return}
  }
  if(e.key==='Escape'&&!e.defaultPrevented&&!e.isComposing&&!$('#popup').open&&!$('#notice').hidden)dismissNotice();
  if(current&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){e.preventDefault();current.flush().catch(warn)}
});
refresh();
