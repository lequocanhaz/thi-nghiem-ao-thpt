import {t,node,button,field,labeled,popup,notice,dismissNotice,loadStyle,asData,MiB} from './common.js';
import {ribbon} from './ribbon.js';
import {documentView} from './doc-view.js';
import {equation} from './math.js';
import {symbolPicker,equationIndex} from './math-tools.js';
import {capture,materialize,mathNode,fonts,pageMM,httpsURL} from './document.js';

let mathReady;
export function ready(){
  return mathReady??=Promise.all([
    loadStyle('../vendor/katex/katex.min.css'),
    new Promise((ok,no)=>{
      if(globalThis.katex)return ok();
      const s=node('script');s.src='../vendor/katex/katex.min.js';
      s.onload=ok;s.onerror=()=>no(Error(t('Không tải được KaTeX.','Could not load KaTeX.')));
      document.head.append(s);
    })
  ]).catch(err=>{mathReady=null;throw err});
}
function select(name,items,initial){
  const s=node('select');s.setAttribute('aria-label',name);s.title=name;
  for(const v of items)s.add(Array.isArray(v)?new Option(v[1],v[0]):new Option(v,v));
  s.value=initial;return s;
}
export function formula(current='',replace,review,validate){
  const {d,body,show}=popup(review?t('Thay công thức Word số ','Replace Word equation ')+review:t('Công thức','Equation'));
  body.classList.add('eq-editor');
  const groups=[
    [t('Cơ bản','Basic'),['\\frac{a}{b}','\\sqrt{x}','\\sqrt[n]{a}','x^2','a_i','\\vec{F}']],
    [t('Giải tích','Calculus'),['\\int_a^b f(x)\\,dx','\\frac{dy}{dx}','\\sum_{i=1}^n i','\\lim_{x\\to 0}f(x)']],
    [t('Ma trận','Matrices'),['\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}','\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}',
      '\\begin{cases}x+y=1\\\\x-y=0\\end{cases}','\\begin{bmatrix}a&b\\\\c&d\\end{bmatrix}']],
    [t('Khoa học','Science'),['\\alpha\\beta\\pi','\\sin\\theta','E=mc^2','\\mathrm{H_2O}','\\mathrm{m/s^2}','\\Delta t']]
  ];
  const categories=node('div','eq-groups'),shelf=node('div','eq-samples');
  categories.setAttribute('role','group');categories.setAttribute('aria-label',t('Nhóm mẫu','Template categories'));
  const source=node('textarea'),preview=node('div','eq-preview'),note=node('div','eq-note');
  source.value=current;source.maxLength=2048;source.rows=3;
  source.setAttribute('aria-label','LaTeX');source.placeholder=groups[0][1][0];source.spellcheck=false;
  source.autocapitalize='off';source.setAttribute('autocorrect','off');
  preview.tabIndex=0;preview.setAttribute('role','region');preview.setAttribute('aria-label',t('Xem trước','Preview'));
  note.id='eq-note';note.setAttribute('role','status');
  source.setAttribute('aria-describedby',note.id);
  let result;
  const insert=button(current?t('Áp dụng','Apply'):t('Chèn công thức','Insert equation'),()=>{
    if(!result)return;
    d.close();
    if(source.value!==current||validate)replace(source.value);
  },'primary');
  insert.setAttribute('aria-keyshortcuts','Control+Enter Meta+Enter');
  const reset=button(current?t('Khôi phục','Restore'):t('Xóa','Clear'),()=>{
    source.value=current;focusEnd();render();
  },'eq-reset');
  // Some browsers disable clipboard access for local files or web views.
  // Keep the draft intact and expose the selected code for manual copying.
  const manual=node('textarea','eq-copy'),copyBox=labeled(
    t('Trình duyệt chặn sao chép. Hãy chép phần mã đã chọn.',
      'Clipboard access is blocked. Copy the selected code below.'),manual);
  copyBox.classList.add('eq-copy-box');
  manual.readOnly=true;manual.rows=2;
  function clearCopy(){
    copyBox.remove();manual.value='';
    if(d.querySelector('#notice'))dismissNotice();
  }
  const copy=key=>button(t('Chép ','Copy ')+key,async()=>{
    if(!result)return;
    const selected=result,value=key==='LaTeX'?source.value:result.mathml;
    clearCopy();
    try{
      await navigator.clipboard.writeText(value);
      if(d.open&&body.isConnected&&selected===result)notice(t('Đã sao chép ','Copied ')+key);
    }catch{
      if(!d.open||!body.isConnected||selected!==result)return;
      manual.value=value;manual.setAttribute('aria-label',t('Chép thủ công ','Copy manually ')+key);
      body.append(copyBox);manual.focus();manual.select();
    }
  });
  const latex=copy('LaTeX'),mathml=copy('MathML');
  function focusEnd(){
    source.focus();source.setSelectionRange(source.value.length,source.value.length);
  }
  function render(){
    result=null;note.textContent='';note.classList.remove('warning');
    clearCopy();source.removeAttribute('aria-invalid');
    preview.classList.remove('empty');
    if(!source.value.trim()){
      preview.classList.add('empty');
      preview.textContent=t('Chọn mẫu hoặc nhập LaTeX','Pick a template or enter LaTeX');
    }else try{
      result=equation(source.value);
      validate?.(source.value);
      preview.innerHTML=result.html;
      note.textContent=result.omml?t('Có thể sửa trong Word · OMML','Editable in Word · OMML'):
        t('Khi xuất Word, công thức này sẽ ở dạng mã LaTeX.','Word will show the LaTeX source for this equation.');
      note.classList.toggle('warning',!result.omml);
    }catch(e){
      result=null;
      preview.replaceChildren();note.textContent=e.message;note.classList.add('warning');
      source.setAttribute('aria-invalid','true');
    }
    reset.disabled=source.value===current;
    insert.disabled=latex.disabled=mathml.disabled=!result;
  }
  function addTemplate(tex){
    const start=source.selectionStart,end=source.selectionEnd;
    // Keep a new letter from extending an adjacent LaTeX command.
    if(/\\[A-Za-z]+$/.test(source.value.slice(0,start))&&/^[A-Za-z]/.test(tex))tex=' '+tex;
    if(/\\[A-Za-z]+$/.test(tex)&&/^[A-Za-z]/.test(source.value.slice(end)))tex+=' ';
    if(source.value.length-(end-start)+tex.length>source.maxLength){
      note.classList.add('warning');note.textContent=t('Tối đa 2.048 ký tự.','Maximum 2,048 characters.');return;
    }
    source.setRangeText(tex,start,end,'end');source.focus();render();
  }
  const head=node('div','eq-source-head'),row=node('div','eq-actions');
  head.append(node('strong','','LaTeX'));
  const clearSymbols=symbolPicker(head,shelf,addTemplate,()=>choose(0));
  function choose(index){
    clearSymbols();
    Array.from(categories.children).forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)));
    const templates=groups[index][1];
    shelf.classList.toggle('wide',templates.length===4);
    shelf.replaceChildren(...templates.map(tex=>{
      const b=button('',()=>addTemplate(tex),'',tex);
      b.innerHTML=equation(tex).html;return b;
    }));
  }
  groups.forEach(([name],i)=>categories.append(button(name,()=>choose(i))));
  choose(0);
  source.oninput=render;
  source.onkeydown=e=>{
    if(!e.isComposing&&e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();insert.click()}
  };
  head.append(reset);
  row.append(latex,mathml,insert);
  body.append(categories,shelf,head,source,preview,note,row);
  render();show();focusEnd();
}

// A compact, local icon set. The accessible label is always the localized command.
const paths={
  back:'M14.5 6 8.5 12l6 6',next:'m9.5 6 6 6-6 6',
  undo:'M8 5 3 10l5 5M3 10h12a5.5 5.5 0 0 1 0 11h-4',
  redo:'m16 5 5 5-5 5m5-5H9a5.5 5.5 0 0 0 0 11h4',
  bold:'M6 4h7.5a4 4 0 0 1 0 8H6m0-8v16h9a4 4 0 0 0 0-8h-3',
  italic:'M10 4h9M5 20h9m.5-16-5 16',
  underline:'M6 3v8a6 6 0 0 0 12 0V3M4 21h16',
  strikeThrough:'M18 7c-1-4-10-4-11 0-.6 2 1 3 3 4M6 17c1 4 12 4 12-1 0-1-.5-2-2-3M3 12h18',
  superscript:'m3 8 9 11M3 19l9-11m3-2a2.7 2.7 0 0 1 5.4.3C20.4 8 18 9 15 12h6',
  subscript:'m3 5 9 11M3 16l9-11m3 10a2.7 2.7 0 0 1 5.4.3C20.4 17 18 18 15 21h6',
  foreColor:'M5 18 12 2l7 16M8 12h8',
  hiliteColor:'m5 11 9-9m-9 9 7 7 9-9M6 12l-3 3 5 5 3-3M4 16l-2 2h4',
  insertUnorderedList:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
  insertOrderedList:'M10 6h11M10 12h11M10 18h11M3 5l1.5-1v5m-1.5 0h3m-4 6a2 2 0 0 1 4 0c0 1-2 2-4 4h4',
  indent:'M3 4h18M3 20h18M11 9h10M11 15h10M3 9l3 3-3 3',
  outdent:'M3 4h18M3 20h18M11 9h10M11 15h10m-15-6-3 3 3 3',
  formula:'M18 7V4H5l7 8-7 8h13v-3',
  picture:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 17l5-5 4 4 4-4 5 5M15.5 7a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0Z',
  table:'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM3 9h18M3 15h18M9 9v12m6-12v12',
  link:'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 1 0-7-7l-2 2M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 1 0 7 7l2-2',
  paragraph:'M12 20V4h-2a5 5 0 1 0 0 10h2M12 4h8m-3 0v16',
  page:'M5 3h10l4 4v14H5zM15 3v5h4M9 12h6M9 16h4',
  pageBreak:'M5 8V3h14v5M5 16v5h14v-5M2 12h3m4 0h6m4 0h3',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 6 6',
  list:'M4 5h1m4 0h11M4 12h1m4 0h11M4 19h1m4 0h11',
  file:'M5 3h10l4 4v14H5zM15 3v5h5M8 12h8m-8 4h6'
};
function toolIcon(name){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',paths[name]);svg.append(path);
  return svg;
}
function toolRow(tools,title,signal){
  const row=node('div','doc-row'),strip=node('div','doc-strip');
  strip.setAttribute('role','group');strip.setAttribute('aria-label',title);
  const arrow=(icon,label,dir)=>{
    const b=button('',()=>{
      // Bring the next clipped command into view in full, even for wide font lists.
      const edge=strip.getBoundingClientRect();
      const boxes=[...strip.querySelectorAll('.doc-group > *')].map(el=>el.getBoundingClientRect());
      const cut=dir>0?boxes.find(box=>box.right>edge.right):boxes.reverse().find(box=>box.left<edge.left);
      if(cut)strip.scrollBy({left:dir>0?cut.left-edge.left-4:cut.right-edge.right+4});
      else strip.scrollLeft=dir>0?strip.scrollWidth:0;
    },'doc-arrow',label);
    b.append(toolIcon(icon));return b;
  };
  const prev=arrow('back',title+' · '+t('Trước','Previous'),-1);
  const next=arrow('next',title+' · '+t('Tiếp','Next'),1);
  row.append(prev,strip,next);tools.append(row);
  function nav(){
    prev.disabled=strip.scrollLeft<=1;
    next.disabled=strip.scrollLeft+strip.clientWidth>=strip.scrollWidth-1;
  }
  const observer=new ResizeObserver(()=>{
    // Compare with the full row so adding the scroll buttons cannot change the result.
    const width=[...strip.children].reduce((w,el)=>w+el.offsetWidth,0);
    row.classList.toggle('doc-overflow',width+4>row.clientWidth);
    nav();
  });
  observer.observe(row);
  strip.addEventListener('scroll',nav,{signal,passive:true});
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  return name=>{
    const group=node('div','doc-group');
    group.setAttribute('role','group');group.setAttribute('aria-label',name);
    strip.append(group);observer.observe(group);
    return group;
  };
}
// Match the outline to the caret, including sections rebuilt after edits.
function trackSection(host,paper,signal){
  const nav=host.querySelector('.doc-outline'),items=nav.querySelector('.doc-sections');
  nav.querySelector('h2').prepend(toolIcon('insertUnorderedList'));
  let headings=[],buttons=[],current;
  function highlight(){
    if(nav.hidden||!buttons.length)return;
    const caret=getSelection().anchorNode;
    if(!paper.contains(caret)&&current)return;
    const index=paper.contains(caret)?headings.findLastIndex(h=>h===caret||(h.compareDocumentPosition(caret)&Node.DOCUMENT_POSITION_FOLLOWING)):0;
    const next=buttons[Math.max(0,index)];
    if(current===next)return;
    current?.removeAttribute('aria-current');
    current=next;
    current?.setAttribute('aria-current','location');
  }
  function rebuild(){
    buttons=[...items.querySelectorAll('.outline-item')];
    headings=buttons.length?[...paper.querySelectorAll('h1,h2,h3')].filter(el=>el.textContent.trim()):[];
    current=null;highlight();
  }
  const observer=new MutationObserver(rebuild);
  observer.observe(items,{childList:true});rebuild();
  document.addEventListener('selectionchange',highlight,{signal});
  signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
}
export function mountDoc(host,content,onChange){
  const tools=node('div','tools'),stage=node('div','page-area'),paper=node('article'),print=node('style');
  const controller=new AbortController(),{signal}=controller;
  document.head.append(print);
  paper.id='paper';paper.spellcheck=false;paper.contentEditable='true';paper.setAttribute('role','textbox');
  paper.setAttribute('aria-multiline','true');paper.setAttribute('aria-label',t('Văn bản','Text'));
  paper.append(...content.blocks.map(materialize));
  stage.append(paper);host.append(tools);
  const view=documentView({paper,stage,host,content,signal});
  trackSection(host,paper,signal);
  let saved=null;
  function layout(){
    const [w,h]=pageMM(content.page),m=content.page.margin;
    paper.style.cssText='width:'+w+'mm;min-height:'+h+'mm;padding:'+m+'mm';
    view.page();
    print.textContent='@page{size:'+w+'mm '+h+'mm;margin:'+m+'mm}';
  }
  layout();
  function change(){content.blocks=capture(paper);view.changed();onChange()}
  function remember(){
    const s=getSelection();
    if(s.rangeCount&&paper.contains(s.getRangeAt(0).commonAncestorContainer))saved=s.getRangeAt(0).cloneRange();
  }
  document.addEventListener('selectionchange',remember,{signal});
  function focus(){
    paper.focus({preventScroll:true});
    if(saved&&paper.contains(saved.commonAncestorContainer)){
      const s=getSelection();s.removeAllRanges();s.addRange(saved);
    }
  }
  function cmd(command,arg=null){
    focus();document.execCommand(command,false,arg);remember();reflect();
  }
  function insert(o,tail=''){
    // Only generated elements; user-provided text is assigned via textContent.
    if(o.classList.contains('eq')&&paper.querySelectorAll('.eq,.eq-review').length>=200&&
      ![...paper.querySelectorAll('.eq,.eq-review')].some(el=>saved?.intersectsNode(el))){
      notice(t('Đã đủ 200 công thức. Hãy tạo phần tiếp theo trong tài liệu mới.','200 equations reached. Continue in a new document.'),true);
      return;
    }
    cmd('insertHTML',o.outerHTML+tail);
  }
  const openIndex=equationIndex(host,paper,editMath,signal);
  function editMath(o){
    remember();
    formula(o?.dataset.tex,tex=>{
      if(o&&paper.contains(o)){saved=document.createRange();saved.selectNode(o)}
      insert(mathNode(tex),o?'':'&nbsp;');
    },o?.dataset.index);
  }
  paper.oninput=change;
  paper.onpaste=e=>{e.preventDefault();remember();cmd('insertText',e.clipboardData.getData('text/plain').slice(0,200000))};
  paper.ondrop=paper.ondragstart=e=>e.preventDefault();
  paper.onclick=e=>{const m=e.target.closest('.eq,.eq-review');if(m)editMath(m)};
  paper.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.altKey&&e.key==='F10'){e.preventDefault();remember();showRibbon(0);tools.querySelector('.doc-undo').focus();return}
    if((e.metaKey||e.ctrlKey)&&!e.altKey&&e.key.toLowerCase()==='k'){e.preventDefault();hyperlink();return}
    const m=e.target.closest('.eq,.eq-review');
    if(m&&(e.key==='Enter'||e.key===' ')){e.preventDefault();if(!e.repeat)editMath(m);return}
    if(e.altKey&&e.key==='='){e.preventDefault();editMath()}
  };
  function paragraph(){
    focus();
    const el=getSelection().anchorNode;
    const p=(el?.nodeType===3?el.parentElement:el)?.closest('p,h1,h2,h3,li,td,div');
    if(!p||!paper.contains(p))throw Error(t('Đặt con trỏ trong một đoạn.','Place the caret in a paragraph.'));
    const {d,body,show}=popup(t('Định dạng đoạn','Paragraph'));
    const line=select('Line',['1','1.15','1.5','2'],p.style.lineHeight||'1.15');
    const indent=field('mm',parseInt(p.style.textIndent)||0,'number');
    const after=field('pt',parseInt(p.style.marginBottom)||0,'number');
    body.append(labeled(t('Giãn dòng','Line spacing'),line),labeled(t('Thụt đầu dòng (mm)','Indent (mm)'),indent),
      labeled(t('Khoảng cách sau (pt)','After (pt)'),after),button(t('Áp dụng','Apply'),()=>{
        for(const i of [after,indent])if(!Number.isInteger(i.valueAsNumber)||+i.value<0||+i.value>50)throw Error('0–50');
        Object.assign(p.style,{lineHeight:line.value,textIndent:indent.value+'mm',marginBottom:after.value+'pt'});
        change();d.close();
      },'primary'));show();
  }
  function settings(){
    const {d,body,show}=popup(t('Thiết lập trang','Page setup')),p=content.page;
    const size=select('Paper',['A4','A5','Letter'],p.paper);
    const dir=select('Orientation',[['v',t('Dọc','Portrait')],['h',t('Ngang','Landscape')]],p.landscape?'h':'v');
    const margin=field('mm',p.margin,'number'),head=field('Header',p.header),foot=field('Footer',p.footer);
    head.maxLength=foot.maxLength=240;
    const nums=field('Page','','checkbox');nums.checked=p.numbers;
    body.append(labeled(t('Khổ giấy','Paper size'),size),labeled(t('Hướng','Orientation'),dir),
      labeled(t('Lề bốn phía (8–40 mm)','Margins (8–40 mm)'),margin),
      labeled(t('Đầu trang Word','Word header'),head),labeled(t('Chân trang Word','Word footer'),foot),
      labeled(t('Đánh số trang Word','Word page numbers'),nums),button(t('Áp dụng','Apply'),()=>{
        if(!Number.isInteger(+margin.value)||+margin.value<8||+margin.value>40)throw Error('8–40 mm');
        Object.assign(p,{paper:size.value,landscape:dir.value==='h',margin:+margin.value,header:head.value,footer:foot.value,numbers:nums.checked});
        layout();onChange();d.close();
      },'primary'));
    show();
  }
  function hyperlink(){
    remember();
    const label=field(t('Chữ hiển thị','Label'),saved?.toString().slice(0,2048)||''),url=field('https://','','url');
    const {d,body,show}=popup(t('Chèn liên kết','Insert link'));
    label.maxLength=url.maxLength=2048;
    const message=node('span','danger');
    body.append(label,url,message,button(t('Chèn','Insert'),()=>{
      try{
        const href=httpsURL(url.value);
        const a=materialize({tag:'a',href,label:label.value||href});
        d.close();insert(a,'&nbsp;');
      }catch{message.textContent=t('Chỉ nhận liên kết HTTPS hợp lệ.','Enter a valid HTTPS link.')}
    },'primary'));show();
  }
  function table(){
    const {d,body,show}=popup(t('Chèn bảng','Insert table'));
    const r=field('Rows',3,'number'),c=field('Columns',3,'number');
    body.append(labeled(t('Hàng','Rows'),r),labeled(t('Cột','Columns'),c),button(t('Chèn','Insert'),()=>{
      for(const i of [r,c])if(!Number.isInteger(+i.value)||+i.value<1||+i.value>20)throw Error('1–20');
      const el=node('table');
      for(let y=0;y<+r.value;y++){
        const row=el.insertRow();
        for(let x=0;x<+c.value;x++)row.insertCell().append(node('br'));
      }
      d.close();insert(el,'<p><br></p>');
    },'primary'));show();
  }
  function image(){
    const {d,body,show}=popup(t('Chèn hình ảnh','Insert picture'));
    const pick=field('PNG, JPEG, WebP','','file'),caption=field(t('Chú thích hình','Caption'));
    pick.accept='image/jpeg,image/png,image/webp';caption.maxLength=500;
    const add=button(t('Chèn','Insert'),async()=>{
      const file=pick.files[0];if(!file)throw Error(t('Hãy chọn ảnh.','Choose a picture.'));
      const {validateImage}=await import('./editors.js');await validateImage(file);
      const bitmap=await createImageBitmap(file);
      const canvas=node('canvas'),scale=Math.min(1,1800/Math.max(bitmap.width,bitmap.height));
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
      const blob=await new Promise(ok=>canvas.toBlob(ok,file.type==='image/jpeg'?'image/jpeg':'image/png',.92));
      if(!blob||blob.size>4*MiB)throw Error(t('Chọn ảnh nhỏ hơn.','Pick a smaller image.'));
      const img=node('img'),p=node('p'),i=node('i','',caption.value);
      img.src=await asData(blob);img.width=Math.min(540,canvas.width);img.height=Math.max(1,Math.round(canvas.height*img.width/canvas.width));
      p.append(img);if(caption.value)p.append(node('br'),i);
      if(!add.isConnected||signal.aborted||!d.open)return;
      d.close();insert(p,'<p><br></p>');
    },'primary');
    body.append(pick,caption,add);show();
  }
  function search(){
    const {d,body,show}=popup(t('Tìm và thay thế','Find and replace'));
    const a=field(t('Tìm','Find')),b=field(t('Thay bằng','Replace with')),status=node('div','muted');
    let match=null;
    function find(){
      if(!a.value)return;
      const it=document.createTreeWalker(paper,NodeFilter.SHOW_TEXT);
      let offset=match?.endOffset||0,started=!match;
      for(let n=it.nextNode();n;n=it.nextNode()){
        if(n.parentElement.closest('.eq,.eq-review'))continue;
        if(!started&&n!==match.endContainer)continue;
        started=true;
        const k=n.data.indexOf(a.value,offset);offset=0;
        if(k<0)continue;
        match=document.createRange();match.setStart(n,k);match.setEnd(n,k+a.value.length);
        const s=getSelection();s.removeAllRanges();s.addRange(match);saved=match.cloneRange();
        n.parentElement.scrollIntoView({block:'center'});status.textContent=n.data.slice(Math.max(0,k-30),k+50);return;
      }
      match=null;status.textContent=t('Đã tìm đến cuối văn bản.','End of text.');
    }
    a.oninput=()=>match=null;
    body.append(a,b,status,button(t('Tìm tiếp','Find next'),find),button(t('Thay thế','Replace'),()=>{
      if(!match||match.toString()!==a.value)return find();
      saved=match.cloneRange();d.close();cmd(b.value?'insertText':'delete',b.value);
    },'primary'));show();a.focus();
  }
  tools.classList.add('doc-tools');
  paper.setAttribute('aria-keyshortcuts','Alt+F10 Alt+= Control+k Meta+k');
  tools.setAttribute('role','group');tools.setAttribute('aria-label',t('Công cụ văn bản','Document tools'));
  tools.onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()};
  const home=node('div','doc-home'),insertPanel=node('div','doc-panel'),pagePanel=node('div','doc-panel');
  const reading=node('div','doc-panel'),references=node('div','doc-panel'),review=node('div','doc-panel'),developer=node('div','doc-panel');
  const showRibbon=ribbon(tools,[[t('Trang đầu','Home'),home],[t('Chèn','Insert'),insertPanel],
    [t('Bố cục','Layout'),pagePanel],[t('Tham khảo','References'),references],[t('Xem lại','Review'),review],
    [t('Xem','View'),reading],[t('Nhà phát triển','Developer'),developer]],signal);
  const format=toolRow(home,t('Định dạng','Formatting'),signal);
  const insertRow=toolRow(home,t('Chèn và bố cục','Insert and layout'),signal);
  const toggles=new Map(),controls=new Map();
  const mod=/Mac|iPhone|iPad/.test(navigator.platform)?'⌘':'Ctrl';
  function action(group,icon,label,call,shortcut='',withLabel=false){
    const b=button('',call,'doc-'+icon,label);
    if(shortcut)b.title=label+'  ('+shortcut+')';
    b.append(toolIcon(icon));
    if(withLabel)b.append(node('span','',label));
    group.append(b);return b;
  }
  function control(group,title,items,command,initial){
    const s=select(title,[['',title],...items],initial);
    s.className='doc-'+command;
    s.onchange=()=>{
      if(s.value){
        if(command==='justify')cmd('justify'+s.value);
        else cmd(command,s.value);
      }
      reflect();
    };
    controls.set(command,s);group.append(s);
  }
  const history=format(t('Lịch sử','History'));
  action(history,'undo',t('Hoàn tác','Undo'),()=>cmd('undo'),mod+'+Z');
  action(history,'redo',t('Làm lại','Redo'),()=>cmd('redo'),mod+'+Shift+Z');
  const emphasis=format(t('Định dạng chữ','Text formatting'));
  function toggle(group,command,label,shortcut){
    const b=action(group,command,label,()=>cmd(command),shortcut);
    toggles.set(command,b);b.setAttribute('aria-pressed','false');
  }
  for(const [command,label,key] of [
    ['bold',t('Đậm','Bold'),'B'],['italic',t('Nghiêng','Italic'),'I'],['underline',t('Gạch chân','Underline'),'U'],
    ['strikeThrough',t('Gạch ngang','Strike')],['superscript',t('Chỉ số trên','Superscript')],['subscript',t('Chỉ số dưới','Subscript')]
  ])toggle(emphasis,command,label,key&&mod+'+'+key);
  const type=format(t('Kiểu chữ','Typography'));
  control(type,t('Kiểu','Style'),[['p',t('Văn bản','Text')],['h1',t('Tiêu đề 1','Heading 1')],['h2',t('Tiêu đề 2','Heading 2')],['h3',t('Tiêu đề 3','Heading 3')]],'formatBlock','p');
  control(type,t('Phông chữ','Font'),fonts,'fontName',fonts[0]);
  control(type,t('Cỡ','Size'),[8,10,12,14,18,24,36].map((pt,i)=>[i+1,pt+' pt']),'fontSize','3');
  const colors=format(t('Màu sắc','Colors'));
  for(const [name,command,value] of [[t('Màu chữ','Font color'),'foreColor','#205bc9'],[t('Màu nền','Highlight'),'hiliteColor','#ffe4a1']]){
    const wrap=node('label','doc-swatch'),input=field(name,value,'color');
    wrap.title=name;wrap.style.setProperty('--swatch',value);
    input.oninput=()=>wrap.style.setProperty('--swatch',input.value);
    input.onchange=()=>cmd(command,input.value);
    wrap.append(toolIcon(command),input);colors.append(wrap);
  }
  const align=format(t('Căn và danh sách','Alignment and lists'));
  control(align,t('Căn','Align'),[['Left',t('Trái','Left')],['Center',t('Giữa','Center')],['Right',t('Phải','Right')],['Full',t('Đều','Justify')]],'justify','Left');
  toggle(align,'insertUnorderedList',t('Dấu đầu dòng','Bullets'));
  toggle(align,'insertOrderedList',t('Đánh số','Numbering'));
  action(align,'outdent',t('Giảm cấp','Outdent'),()=>cmd('outdent'));
  action(align,'indent',t('Tăng cấp','Indent'),()=>cmd('indent'));
  const objects=insertRow(t('Chèn','Insert')),pages=insertRow(t('Bố cục','Layout')),find=insertRow(t('Tìm kiếm','Search'));
  for(const [group,icon,label,call,key] of [
    [objects,'formula',t('Công thức','Equation'),()=>editMath(),'Alt+='],
    [objects,'picture',t('Ảnh','Picture'),image],
    [objects,'table',t('Bảng','Table'),table],
    [objects,'link',t('Liên kết','Link'),hyperlink,mod+'+K'],
    [pages,'paragraph',t('Đoạn','Paragraph'),paragraph],
    [pages,'page',t('Trang','Page'),settings],
    [pages,'pageBreak',t('Ngắt trang','Page break'),()=>cmd('insertHorizontalRule')],
    [find,'search',t('Tìm','Find'),search]
  ])action(group,icon,label,call,key,true);
  const insertTools=toolRow(insertPanel,t('Chèn đối tượng','Insert objects'),signal);
  const media=insertTools(t('Nội dung','Content')),extra=insertTools(t('Toán học','Mathematics'));
  action(media,'table',t('Bảng','Table'),table,'',true);
  action(media,'picture',t('Ảnh','Picture'),image,'',true);
  action(media,'link',t('Liên kết','Link'),hyperlink,mod+'+K',true);
  action(media,'pageBreak',t('Ngắt trang','Page break'),()=>cmd('insertHorizontalRule'),'',true);
  action(extra,'formula',t('Công thức','Equation'),()=>editMath(),'Alt+=',true);
  for(const [label,tex] of [[t('Phân số','Fraction'),'\\frac{a}{b}'],[t('Căn bậc hai','Square root'),'\\sqrt{x}'],
    [t('Tích phân','Integral'),'\\int_{a}^{b} f(x)\\,dx'],[t('Tổng','Sum'),'\\sum_{i=1}^{n} x_i']]){
    const b=button(label,()=>insert(mathNode(tex),'&nbsp;'),'doc-math-example');
    const sample=node('span');sample.setAttribute('aria-hidden','true');
    sample.innerHTML=equation(tex).html;b.prepend(sample);extra.append(b);
  }
  const layoutTools=toolRow(pagePanel,t('Bố cục trang','Page layout'),signal);
  const setup=layoutTools(t('Trang','Page')),margins=layoutTools(t('Lề','Margins'));
  action(setup,'page',t('Thiết lập trang','Page setup'),settings,'',true);
  action(setup,'paragraph',t('Đoạn','Paragraph'),paragraph,'',true);
  action(setup,'pageBreak',t('Ngắt trang','Page break'),()=>cmd('insertHorizontalRule'),'',true);
  for(const [name,value] of [[t('Lề hẹp','Narrow'),12],[t('Lề chuẩn','Normal'),20],[t('Lề rộng','Wide'),30]]){
    const b=button(name,()=>{content.page.margin=value;layout();onChange()},'doc-preset');
    b.append(node('small','',value+' mm'));margins.append(b);
  }
  const viewTools=toolRow(reading,t('Chế độ xem','View tools'),signal);
  const navigation=viewTools(t('Hiển thị','Display')),zoom=viewTools(t('Thu phóng','Zoom'));
  action(navigation,'insertUnorderedList',t('Hiện dàn ý','Show outline'),()=>host.querySelector('.outline-toggle').click(),'',true);
  const ruler=action(navigation,'page',t('Thước','Ruler'),()=>{
    ruler.setAttribute('aria-pressed',String(view.toggleRuler()));
  },'',true);
  ruler.classList.add('doc-ruler');ruler.setAttribute('aria-pressed','true');
  action(navigation,'search',t('Tìm và thay thế','Find and replace'),search,'',true);
  action(navigation,'formula',t('Danh sách công thức','Equation list'),openIndex,'',true);
  for(const value of [80,100,125,150])zoom.append(button(value+'%',()=>view.zoom(value),'doc-preset'));
  const referenceTools=toolRow(references,t('Tài liệu tham khảo','References'),signal);
  const referenceGroup=referenceTools(t('Điều hướng','Navigation'));
  action(referenceGroup,'list',t('Hiện dàn ý','Show outline'),()=>host.querySelector('.outline-toggle').click(),'',true);
  action(referenceGroup,'formula',t('Danh sách công thức','Equation list'),openIndex,'',true);
  action(referenceGroup,'page',t('Thiết lập trang','Page setup'),settings,'',true);
  const reviewTools=toolRow(review,t('Kiểm tra tài liệu','Proofing'),signal);
  const reviewGroup=reviewTools(t('Rà soát','Review'));
  action(reviewGroup,'search',t('Tìm và thay thế','Find and replace'),search,'',true);
  action(reviewGroup,'formula',t('Kiểm tra công thức','Check equations'),openIndex,'',true);
  action(reviewGroup,'undo',t('Hoàn tác','Undo'),()=>cmd('undo'),' ',true);
  action(reviewGroup,'redo',t('Làm lại','Redo'),()=>cmd('redo'),' ',true);
  const developerTools=toolRow(developer,t('Công cụ tài liệu','Document tools'),signal);
  const developerGroup=developerTools(t('Kiểm tra','Inspect'));
  action(developerGroup,'file',t('Danh sách công thức','Equation list'),openIndex,'',true);
  action(developerGroup,'list',t('Hiện dàn ý','Show outline'),()=>host.querySelector('.outline-toggle').click(),'',true);
  function reflect(){
    const selection=getSelection();
    if(!selection.rangeCount||!paper.contains(selection.getRangeAt(0).commonAncestorContainer))return;
    for(const [key,b] of toggles){
      const state=document.queryCommandIndeterm?.(key)?'mixed':String(document.queryCommandState(key));
      if(b.getAttribute('aria-pressed')!==state)b.setAttribute('aria-pressed',state);
    }
    for(const [key,s] of controls){
      let value=key==='justify'?['Left','Center','Right','Full'].find(side=>document.queryCommandState('justify'+side)):
        String(document.queryCommandValue(key)||'').replace(/["']/g,'').split(',')[0].trim();
      if(key==='formatBlock'&&value==='div')value='p';
      if(s.value!==value)s.value=[...s.options].some(opt=>opt.value===value)?value:'';
    }
  }
  document.addEventListener('selectionchange',reflect,{signal});
  tools.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();focus()}
  };
  return {destroy(){controller.abort();print.remove();host.replaceChildren()},editMath};
}
