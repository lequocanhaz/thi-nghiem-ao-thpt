import {t,node,button,field,labeled,popup,loadStyle,asData,MiB} from './common.js';
import {equation} from './math.js';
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
const expressions=['\\frac{a}{b}','\\sqrt{x}','\\sqrt[n]{a}','x^2','a_i','\\vec{F}','\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}',
  '\\begin{vmatrix}a&b\\\\c&d\\end{vmatrix}','\\int_a^b f(x)\\,dx','\\frac{dy}{dx}','\\sum_{i=1}^n i',
  '\\lim_{x\\to 0}f(x)','\\begin{cases}x+y=1\\\\x-y=0\\end{cases}','\\alpha\\beta\\pi','\\sin\\theta',
  'E=mc^2','\\mathrm{H_2O}','\\mathrm{m/s^2}'];
function formula(current,replace){
  const {d,body,show}=popup(t('Công thức','Equation'));
  const shelf=node('div','symbols'),source=node('textarea'),preview=node('div','formula'),note=node('div','muted');
  source.value=current||'';source.maxLength=2048;source.rows=3;
  source.setAttribute('aria-label','LaTeX');source.placeholder=expressions[0];source.spellcheck=false;
  let result;
  const insert=button(current?t('Áp dụng','Apply'):t('Chèn công thức','Insert equation'),()=>{
    if(result){d.close();replace(source.value)}
  },'primary');
  function render(){
    result=null;note.textContent='';
    try{
      if(!source.value.trim())preview.textContent=t('Chọn mẫu hoặc nhập LaTeX','Pick a pattern or type LaTeX');
      else{
        result=equation(source.value);
        preview.innerHTML=result.html;
        note.textContent=result.omml?t('Có thể sửa trong Word · OMML','Editable in Word · OMML'):
          t('Khi xuất Word, công thức này sẽ ở dạng mã LaTeX.','Word will show the LaTeX source for this equation.');
      }
    }catch(e){preview.textContent=e.message}
    insert.disabled=!result;
  }
  for(const tex of expressions){
    const b=button('',()=>{
      source.setRangeText(tex,source.selectionStart,source.selectionEnd,'end');
      source.focus();render();
    },'',tex);
    b.innerHTML=equation(tex).html;shelf.append(b);
  }
  source.oninput=render;
  const copy=key=>button(t('Chép ','Copy ')+key,async()=>{
    if(!result)throw Error(t('Kiểm tra công thức.','Check the equation.'));
    await navigator.clipboard.writeText(key==='LaTeX'?source.value:result.mathml);
    note.textContent=t('Đã sao chép.','Copied.');
  });
  const row=node('div','actions');row.append(copy('LaTeX'),copy('MathML'),insert);
  body.append(shelf,source,preview,note,row);
  render();show();source.focus();source.select();
}
export function mountDoc(host,content,onChange){
  const tools=node('div','tools'),stage=node('div','page-area'),paper=node('article'),print=node('style');
  const controller=new AbortController(),{signal}=controller;
  document.head.append(print);
  paper.id='paper';paper.spellcheck=false;paper.contentEditable='true';paper.setAttribute('role','textbox');
  paper.setAttribute('aria-multiline','true');paper.setAttribute('aria-label',t('Văn bản','Text'));
  paper.append(...content.blocks.map(materialize));
  stage.append(paper);host.append(tools,stage);
  let saved=null;
  function layout(){
    const [w,h]=pageMM(content.page),m=content.page.margin;
    paper.style.cssText='width:'+w+'mm;min-height:'+h+'mm;padding:'+m+'mm';
    print.textContent='@page{size:'+w+'mm '+h+'mm;margin:'+m+'mm}';
  }
  layout();
  function change(){content.blocks=capture(paper);onChange()}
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
    focus();document.execCommand(command,false,arg);remember();
  }
  function insert(o,tail=''){
    // Only generated elements; user-provided text is assigned via textContent.
    cmd('insertHTML',o.outerHTML+tail);
  }
  function editMath(o){
    remember();
    formula(o?.dataset.tex,tex=>{
      if(o&&paper.contains(o)){saved=document.createRange();saved.selectNode(o)}
      insert(mathNode(tex),'&nbsp;');
    });
  }
  paper.oninput=change;
  paper.onpaste=e=>{e.preventDefault();remember();cmd('insertText',e.clipboardData.getData('text/plain').slice(0,200000))};
  paper.ondrop=paper.ondragstart=e=>e.preventDefault();
  paper.onclick=e=>{const m=e.target.closest('.eq');if(m)editMath(m)};
  paper.onkeydown=e=>{
    const m=e.target.closest('.eq');
    if(m&&e.key==='Enter'){e.preventDefault();editMath(m)}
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
        if(n.parentElement.closest('.eq'))continue;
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
  tools.onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()};
  const control=(title,items,command)=>{
    const s=select(title,[['',title],...items],'');
    s.onchange=()=>{if(s.value)cmd(command,s.value);s.value=''};tools.append(s);
  };
  const action=(label,call,title=label)=>tools.append(button(label,call,'',title));
  action('↶',()=>cmd('undo'),t('Hoàn tác','Undo'));action('↷',()=>cmd('redo'),t('Làm lại','Redo'));
  control(t('Kiểu','Style'),[['p',t('Văn bản','Text')],['h1',t('Tiêu đề 1','Heading 1')],['h2',t('Tiêu đề 2','Heading 2')],['h3',t('Tiêu đề 3','Heading 3')]],'formatBlock');
  control(t('Phông chữ','Font'),fonts,'fontName');
  control(t('Cỡ','Size'),[8,10,12,14,18,24,36].map((pt,i)=>[i+1,pt+' pt']),'fontSize');
  for(const [label,command,name] of [
    ['B','bold',t('Đậm','Bold')],['𝘐','italic',t('Nghiêng','Italic')],['U̲','underline',t('Gạch chân','Underline')],
    ['S̶','strikeThrough',t('Gạch ngang','Strike')],['x²','superscript',t('Chỉ số trên','Superscript')],
    ['x₂','subscript',t('Chỉ số dưới','Subscript')]
  ])action(label,()=>cmd(command),name);
  for(const [name,command,value] of [[t('Màu chữ','Font color'),'foreColor','#205bc9'],[t('Màu nền','Highlight'),'hiliteColor','#ffe4a1']]){
    const input=field(name,value,'color');input.title=name;input.onchange=()=>cmd(command,input.value);tools.append(input);
  }
  action('∑  '+t('Công thức','Equation'),()=>editMath(),t('Công thức','Equation'));
  action(t('Ảnh','Picture'),image);action(t('Bảng','Table'),table);
  control(t('Căn','Align'),[['Left',t('Trái','Left')],['Center',t('Giữa','Center')],['Right',t('Phải','Right')],['Full',t('Đều','Justify')]],'justify');
  const align=tools.lastChild;
  align.onchange=()=>{if(align.value)cmd('justify'+align.value);align.value=''};
  for(const [label,command,title] of [
    ['• ≡','insertUnorderedList',t('Dấu đầu dòng','Bullets')],['1 ≡','insertOrderedList',t('Đánh số','Numbering')],
    ['→','indent',t('Tăng cấp','Indent')],['←','outdent',t('Giảm cấp','Outdent')]
  ])action(label,()=>cmd(command),title);
  action(t('Đoạn','Paragraph'),paragraph);action(t('Trang','Page'),settings);
  action(t('Ngắt trang','Page break'),()=>cmd('insertHorizontalRule'));
  action(t('Liên kết','Link'),hyperlink);action(t('Tìm','Find'),search);
  return {destroy(){controller.abort();print.remove();host.replaceChildren()},editMath};
}
