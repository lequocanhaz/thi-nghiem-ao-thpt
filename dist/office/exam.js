import {t,node,button,field,labeled,warn} from './common.js';
import {plain,sanitize} from './document.js';
import {inlineMath,mathSpans} from './text-import.js';
import {equation} from './math.js';
import {illustration} from './app-icons.js';
import * as bank from './storage.js';

const MAX=60, letters='ABCD';
export const questionKinds={choice:'Trắc nghiệm 4 đáp án',true_false:'Đúng / Sai',short:'Trả lời ngắn'};
const id=()=>crypto.randomUUID();
const clean=s=>s.normalize('NFC').trim().replace(/\s+/gu,' ');
const question=i=>t('Câu ','Question ')+(i+1);
export function normalizeQuestion(source={}){
  const type=Object.hasOwn(questionKinds,source.type)?source.type:'choice';
  const base={id:String(source.id||id()),type,subject:clean(source.subject||''),topic:clean(source.topic||''),grade:clean(source.grade||''),level:Number.isInteger(source.level)?Math.max(0,Math.min(3,source.level)):0,prompt:String(source.prompt||'').slice(0,800),explanation:String(source.explanation||'').slice(0,800),points:Number.isFinite(source.points)?Math.max(0,Math.min(100,source.points)):1};
  if(type==='short')return {...base,choices:[],answer:null,answerText:String(source.answerText||''),acceptedAnswers:(Array.isArray(source.acceptedAnswers)?source.acceptedAnswers:String(source.acceptedAnswers||'').split(';')).map(String).map(clean).filter(Boolean).slice(0,20),tolerance:Number.isFinite(source.tolerance)?Math.max(0,source.tolerance):0,unit:String(source.unit||'').slice(0,30)};
  if(type==='true_false'){
    const statements=Array.isArray(source.statements)?source.statements.slice(0,8):Array.isArray(source.choices)?source.choices.slice(0,8):[];
    return {...base,choices:statements.map(s=>({id:String(s.id||id()),text:String(s.text||'').slice(0,240)})),answer:null,statements:statements.map(s=>({id:String(s.id||id()),text:String(s.text||'').slice(0,240),truth:Boolean(s.truth??s.answer),answer:Boolean(s.truth??s.answer)}))};
  }
  const choices=Array.isArray(source.choices)?source.choices.slice(0,4):[];
  return {...base,choices:choices.map(c=>({id:String(c.id||id()),text:String(c.text||'').slice(0,240)})),answer:typeof source.answer==='string'?source.answer:null};
}
export function scoreResponse(question,response){
  const q=normalizeQuestion(question);
  if(q.type==='short'){
    const actual=clean(response).toLocaleLowerCase(),accepted=[q.answerText,...q.acceptedAnswers].map(clean).filter(Boolean).map(x=>x.toLocaleLowerCase());
    if(!actual||!accepted.length)return {correct:false,points:0,feedback:q.explanation};
    const numeric=Number(actual),target=Number(accepted[0]);
    const correct=Number.isFinite(numeric)&&Number.isFinite(target)?Math.abs(numeric-target)<=q.tolerance:accepted.includes(actual);
    return {correct,points:correct?q.points:0,feedback:q.explanation};
  }
  if(q.type==='true_false'){
    const values=Array.isArray(response)?response.map(Boolean):[];const expected=(q.statements||[]).map(s=>Boolean(s.truth));
    const correct=values.length===expected.length&&values.every((v,i)=>v===expected[i]);
    return {correct,points:correct?q.points:0,feedback:q.explanation};
  }
  const correct=typeof response==='string'&&response===q.answer;return {correct,points:correct?q.points:0,feedback:q.explanation};
}
export function restoreExam(source){
  const check=ok=>{if(!ok)throw Error(t('Bản sao lưu đề không hợp lệ.','Invalid exam backup.'))};
  const string=(s,n)=>{check(typeof s==='string'&&s.length<=n&&!/[\0-\x08\x0B\x0C\x0E-\x1F\ud800-\udfff]/u.test(s));return s};
  const integer=(n,lo,hi)=>{check(Number.isInteger(n)&&n>=lo&&n<=hi);return n};
  check(Array.isArray(source.questions)&&source.questions.length<=MAX);
  const questions=source.questions.map(q=>{
    const normalized=normalizeQuestion(q);
    if(normalized.type!=='choice')return normalized;
    check(q&&Array.isArray(q.choices)&&q.choices.length===4);
    const ids=new Map();
    const choices=q.choices.map(c=>{
      check(c&&typeof c.id==='string'&&c.id.length&&c.id.length<=80&&!ids.has(c.id));
      ids.set(c.id,id());return {id:ids.get(c.id),text:string(c.text,240)};
    });
    check(q.answer===null||ids.has(q.answer));
    return {id:id(),type:'choice',subject:string(q.subject,60),topic:string(q.topic,100),grade:string(q.grade||'',20),level:integer(q.level,0,3),points:Number.isFinite(q.points)?q.points:1,
      prompt:string(q.prompt,800),choices,answer:ids.get(q.answer)??null,explanation:string(q.explanation,800)};
  });
  return {questions,name:string(source.name,90),title:string(source.title||source.name,120),grade:string(source.grade||'',20),examPeriod:['practice','regular','midterm','final','mock'].includes(source.examPeriod)?source.examPeriod:'practice',educationLevel:'THPT',duration:integer(source.duration,1,300),points:integer(source.points,1,100),
    shuffleQuestions:source.shuffleQuestions===true,shuffleChoices:source.shuffleChoices===true,scoring:source.scoring||'auto',feedback:source.feedback||'teacher'};
}
function fresh(last){
  return {id:id(),type:'choice',subject:last?.subject||'',topic:last?.topic||'',grade:last?.grade||'',level:last?.level||0,
    prompt:'',choices:Array.from(letters,()=>({id:id(),text:''})),answer:null,explanation:'',points:1};
}
function order(items,shuffle){
  const out=items.slice();
  if(shuffle)for(let i=out.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}
function issue(q,list,index){
  const stem=clean(q.prompt);
  if(!stem)return t('Nhập nội dung câu hỏi.','Enter the question.');
  const dup=list.findIndex(other=>other!==q&&clean(other.prompt)===stem);
  if(dup>=0)return t('Trùng nội dung với câu ','Duplicate of question ')+(dup+1)+'.';
  if(q.type==='short')return clean(q.answerText||'')? '':t('Nhập đáp án ngắn.','Enter the short answer.');
  if(q.type==='true_false'){
    if(!Array.isArray(q.statements)||q.statements.length<2)return t('Cần ít nhất 2 mệnh đề đúng/sai.','Add at least 2 true/false statements.');
    if(q.statements.some(s=>!clean(s.text)))return t('Nhập đủ các mệnh đề.','Enter every statement.');
    return '';
  }
  const options=q.choices.map(c=>clean(c.text));
  if(options.some(s=>!s))return t('Cần đủ 4 phương án.','Enter all four choices.');
  // Preserve case. Units and symbols such as m and M can have different meanings.
  if(new Set(options).size!==4)return t('Có phương án trùng nhau.','Duplicate choices.');
  if(!q.choices.some(c=>c.id===q.answer))return t('Chọn đáp án đúng.','Mark the correct choice.');
  return '';
}
function versions(data,code,issues){
  const title=clean(data.name)||t('Đề kiểm tra','Test');
  const heading=title+'  ·  '+t('Mã đề ','Version ')+code;
  const test=[heading,data.duration+t(' phút',' min')+'   ·   '+data.questions.length+t(' câu',' questions')+'   ·   '+data.points+t(' điểm',' points'),
    t('Họ tên .......................................................    Lớp ..................','Name .......................................................    Class ..................'),
    t('Chọn một đáp án đúng cho mỗi câu.','Select one correct answer per question.')];
  const key=[t('ĐÁP ÁN  ·  ','ANSWER KEY  ·  ')+heading,
    t('Mỗi câu đúng được ','Each correct answer earns ')+data.points+'/'+data.questions.length+t(' tổng điểm quy đổi.',' points.')];
  order(data.questions,data.shuffleQuestions).forEach((q,i)=>{
    if(q.type==='short'){
      test.push('',question(i)+'. '+clean(q.prompt),t('Trả lời: ........................................................','Answer: ........................................................'));
      key.push('',question(i)+'. '+t('Đáp án: ','Answer: ')+clean(q.answerText||q.acceptedAnswers?.[0]||''));
      if(q.explanation?.trim())key.push(clean(q.explanation));return;
    }
    if(q.type==='true_false'){
      test.push('',question(i)+'. '+clean(q.prompt));
      (q.statements||[]).forEach((s,j)=>test.push(letters[j]+'. '+clean(s.text)+'   ☐ Đúng  ☐ Sai'));
      key.push('',question(i)+'. '+(q.statements||[]).map((s,j)=>letters[j]+': '+(s.truth?'Đúng':'Sai')).join(' · '));
      if(q.explanation?.trim())key.push(clean(q.explanation));return;
    }
    const opts=order(q.choices,data.shuffleChoices);
    test.push('',question(i)+'. '+clean(q.prompt));
    opts.forEach((c,j)=>test.push(letters[j]+'. '+clean(c.text)));
    const answer=opts.findIndex(c=>c.id===q.answer);
    key.push('',question(i)+'. '+letters[answer]+' — '+clean(opts[answer].text));
    if(q.explanation.trim())key.push(clean(q.explanation));
  });
  const asDoc=(lines,skip)=>{
    const doc=plain(lines.join('\n'));
    const budget={count:0,skipped:0};
    lines.forEach((s,i)=>{
      if(i>=skip&&s)doc.blocks[i].kids=inlineMath(s,budget);
    });
    issues.skipped+=budget.skipped;
    doc.blocks[0].style={textAlign:'center',fontWeight:'bold',fontSize:'14pt'};
    doc.page.numbers=true;
    return sanitize(doc);
  };
  return [[title+' · '+code,asDoc(test,4)],[t('Đáp án · ','Key · ')+title+' · '+code,asDoc(key,2)]];
}

async function mathEditor(){
  const mod=await import('./docs.js');
  await mod.ready();return mod;
}
// Store only plain text and delimiters in the backup. Build trusted previews
// on demand and keep each equation tied to its own input and character range.
function equationField(input,label){
  const wrap=node('div','qe-entry'),row=node('div','qe-writing'),preview=node('div','qe-preview');
  const hint=t('Công thức · ','Equation · ')+label;
  const insert=button('∑',()=>edit(),'qe-insert',hint);
  insert.title=hint+' (Alt+=)';insert.setAttribute('aria-keyshortcuts','Alt+=');
  row.append(input,insert);wrap.append(row,preview);
  async function edit(part){
    const value=input.value;
    let start=input.selectionStart,end=input.selectionEnd;
    part??=Array.from(mathSpans(value)).find(p=>p.start===start&&p.end===end||p.start<start&&p.end>end);
    if(part){start=part.start;end=part.end}
    const {formula}=await mathEditor();
    if(!input.isConnected||input.value!==value)return;
    const replacement=tex=>'\\('+tex.trim().replace(/[\r\n]+/g,' ')+'\\)';
    formula(part?.tex??value.slice(start,end),tex=>{
      if(!input.isConnected||input.value!==value)return;
      input.setRangeText(replacement(tex),start,end,'end');
      input.dispatchEvent(new Event('input',{bubbles:true}));input.focus();
    },null,tex=>{
      if(value.length-(end-start)+replacement(tex).length>input.maxLength)
        throw Error(t('Ô này tối đa '+input.maxLength+' ký tự. Hãy rút gọn công thức.',
          'This field allows '+input.maxLength+' characters. Shorten the equation.'));
      if(!Array.from(mathSpans(replacement(tex))).some(p=>p.start===0&&p.end===replacement(tex).length))
        throw Error(t('Hãy bỏ dấu bao công thức.','Remove the outer math delimiters.'));
    });
  }
  input.addEventListener('keydown',e=>{
    if(e.altKey&&!e.ctrlKey&&!e.isComposing&&(e.key==='='||e.code==='Equal')){
      e.preventDefault();edit().catch(warn);
    }
  });
  async function draw(){
    const value=input.value,spans=Array.from(mathSpans(value));
    preview.replaceChildren();
    if(!spans.length)return;
    await mathEditor();
    if(!input.isConnected||input.value!==value)return;
    const parts=[];
    let pos=0;
    for(const part of spans){
      parts.push(value.slice(pos,part.start));
      const b=button('',()=>edit(part),'qe-formula',t('Sửa công thức ','Edit equation ')+part.tex);
      try{b.innerHTML=equation(part.tex).html}
      catch{b.textContent=value.slice(part.start,part.end);b.classList.add('qe-invalid');b.title=t('Kiểm tra LaTeX','Check LaTeX')}
      parts.push(b);pos=part.end;
    }
    preview.replaceChildren(...parts,value.slice(pos));
  }
  input.addEventListener('input',()=>draw().catch(warn));
  draw().catch(warn);
  return wrap;
}

function matrix(data,levels){
  const list=data.questions, groups=new Map();
  for(const q of list){
    const label=[clean(q.subject),clean(q.topic)].filter(Boolean).join(' · ')||t('Chưa phân loại','Uncategorized');
    if(!groups.has(label))groups.set(label,levels.map(()=>0));
    groups.get(label)[q.level]++;
  }
  const box=node('div','qe-grid'),table=node('table');
  table.append(node('caption','',t('Ma trận đề','Test blueprint')));
  const row=(section,items)=>{
    const tr=section.insertRow();
    items.forEach((item,i)=>{
      const c=node(i&&section.tagName!=='THEAD'?'td':'th','',item);
      if(c.tagName==='TH')c.scope=section.tagName==='THEAD'?'col':'row';
      tr.append(c);
    });
  };
  row(table.createTHead(),[t('Môn · Chủ đề','Subject · Topic'),...levels,t('Số câu','Count'),t('Điểm','Points'),'%']);
  const body=table.createTBody(),totals=levels.map(()=>0);
  const fmt=new Intl.NumberFormat(document.documentElement.lang||'vi',{maximumFractionDigits:2});
  for(const [label,counts] of groups){
    const n=counts.reduce((a,b)=>a+b,0);
    counts.forEach((n,j)=>totals[j]+=n);
    row(body,[label,...counts,n,fmt.format(data.points*n/list.length),fmt.format(100*n/list.length)]);
  }
  row(table.createTFoot(),[t('Tổng','Total'),...totals,list.length,data.points,list.length?100:0]);
  box.append(table);
  return box;
}

export function mountExam(host,content,onChange,createDoc){
  const levels=[t('Nhận biết','Recall'),t('Thông hiểu','Understand'),t('Vận dụng','Apply'),t('Vận dụng cao','Advanced')];
  const list=content.questions;
  content.name??=t('Đề kiểm tra','Test');
  content.duration??=45;content.points??=10;
  content.shuffleQuestions??=true;content.shuffleChoices??=true;
  let active=0,alive=true,busy=false;
  const app=node('div','qe-exam'),settings=node('div','qe-controls'),nav=node('nav','qe-nav');
  const panel=node('div','qe-panel'),editor=node('section','qe-card'),summary=node('div','qe-summary');
  const result=node('div','qe-result'),footer=node('div','qe-footer');
  const add=button(t('+ Thêm câu','+ Add question'),()=>{
    if(list.length>=MAX)return;
    list.push(fresh(list[active]));active=list.length-1;
    draw();changed();editor.querySelector('textarea').focus();
  },'qe-add');
  const addFromBank=button(t('Từ ngân hàng','From bank'),async()=>{
    const source=await bank.listQuestions();
    if(!source.length)return warn(Error(t('Kho câu hỏi đang trống.','The question bank is empty.')));
    const available=source.filter(item=>!list.some(q=>q.prompt===item.prompt));
    const chosen=available.slice(0,MAX-list.length);
    chosen.forEach(item=>list.push({id:id(),subject:item.subject||'',topic:item.topic||'',level:item.level||0,prompt:item.prompt,choices:item.choices.map(c=>({id:id(),text:c.text})),answer:null,explanation:item.explanation||''}));
    chosen.forEach((item,offset)=>{const target=list[list.length-chosen.length+offset];target.answer=target.choices[item.answer]?.id||null});
    active=Math.max(0,list.length-chosen.length);draw();changed();
  },'qe-bank');
  const generate=button(t('Tạo đề và đáp án','Create test and key'),exportPair,'qe-primary');
  const status=node('p','qe-status');status.setAttribute('role','status');
  const alert=node('p','qe-alert');alert.setAttribute('role','alert');
  const count=node('strong'),head=node('div','qe-between');
  const notes=node('p','qe-note',t('Mỗi lần tạo sẽ lưu hai bản sao riêng trong Quanh Docs. Chỉ gửi bản đề cho học sinh.',
    'Each version saves two separate copies in Quanh Docs. Share only the test with students.'));
  function changed(){
    alert.textContent='';result.replaceChildren();
    update();onChange();
  }
  function input(obj,key,label,limit,textarea=false){
    const el=textarea?node('textarea'):field(label);
    el.value=obj[key];el.maxLength=limit;
    el.setAttribute('aria-label',label);
    el.addEventListener('input',()=>{obj[key]=el.value;changed()});
    return el;
  }
  function number(key,label,max){
    const el=field(label,content[key],'number');
    el.min=1;el.max=max;el.step=1;el.required=true;
    el.addEventListener('input',()=>{if(el.validity.valid){content[key]=el.valueAsNumber;changed()}});
    return labeled(label,el);
  }
  function toggle(key,label){
    const el=node('input');el.type='checkbox';el.checked=content[key];
    el.addEventListener('change',()=>{content[key]=el.checked;changed()});
    const wrap=node('label','qe-toggle');wrap.append(el,label);return wrap;
  }
  function update(){
    count.textContent=t('Câu hỏi','Questions')+'  '+list.length+' / '+MAX;add.disabled=list.length>=MAX;
    generate.disabled=busy||!list.length;
    const q=list[active];
    status.textContent=q?issue(q,list,active)||t('Đã đủ dữ liệu cho câu này.','Question complete.'):'';
    Array.from(nav.children).forEach((b,i)=>{
      const missing=issue(list[i],list,i);
      b.classList.toggle('qe-incomplete',!!missing);
      b.title=question(i)+' · '+(missing||clean(list[i].prompt));
      b.setAttribute('aria-label',b.title);
    });
    summary.replaceChildren(...(list.length?[matrix(content,levels)]:[]));
  }
  function draw(){
    nav.replaceChildren(...list.map((q,i)=>{
      const b=button(String(i+1),()=>{active=i;draw();nav.children[i].focus()});
      if(active===i)b.setAttribute('aria-current','true');return b;
    }));
    editor.replaceChildren();
    const q=list[active];
    if(q){
      const top=node('div','qe-between');
      const remove=button(t('Xóa câu','Delete question'),()=>{
        if(!confirm(t('Xóa câu hỏi này?','Delete this question?')))return;
        list.splice(active,1);active=Math.max(0,Math.min(active,list.length-1));draw();changed();add.focus();
      },'qe-remove');
      top.append(node('h3','',question(active)),remove);
      const meta=node('div','qe-controls'),select=node('select');
      levels.forEach((name,i)=>select.add(new Option(name,String(i))));
      select.value=String(q.level);
      select.addEventListener('change',()=>{q.level=Number(select.value);changed()});
      const subject=t('Môn học','Subject'),topic=t('Chủ đề','Topic'),prompt=t('Nội dung câu hỏi','Question text');
      const typeSelect=node('select');Object.entries(questionKinds).forEach(([value,label])=>typeSelect.add(new Option(t(label,label),value)));typeSelect.value=q.type||'choice';
      typeSelect.addEventListener('change',()=>{q.type=typeSelect.value;if(q.type==='true_false')q.statements=q.statements||Array.from({length:4},()=>({id:id(),text:'',truth:false}));if(q.type==='short'){q.answerText=q.answerText||'';q.acceptedAnswers=q.acceptedAnswers||[]}draw();changed()});
      meta.append(labeled(subject,input(q,'subject',subject,60)),labeled(topic,input(q,'topic',topic,100)),labeled(t('Lớp','Grade'),input(q,'grade',t('Lớp','Grade'),20)),labeled(t('Dạng câu','Question type'),typeSelect),labeled(t('Mức độ','Level'),select));
      const choices=node('fieldset','qe-choices');
      choices.append(node('legend','',t('Đánh dấu đáp án đúng','Mark the correct answer')));
      (q.type==='true_false'?((q.statements??=[]).map(s=>({id:s.id,text:s.text,statement:s}))):q.type==='short'?[]:q.choices).forEach((c,j)=>{
        const wrap=node('div','qe-choice'),label=node('label');
        if(c.statement){const truth=node('input');truth.type='checkbox';truth.checked=!!c.statement.truth;truth.setAttribute('aria-label',t('Đúng mệnh đề '+(j+1),'True statement '+(j+1)));truth.addEventListener('change',()=>{c.statement.truth=truth.checked;changed()});label.append(truth,node('span','',t('Đúng','True')))}
        else {const radio=node('input');radio.type='radio';radio.name='answer-'+q.id;radio.checked=c.id===q.answer;radio.setAttribute('aria-label',t('Đáp án đúng ','Correct answer ')+letters[j]);radio.addEventListener('change',()=>{if(radio.checked){q.answer=c.id;changed()}});label.append(radio,letters[j]);}
        const name=t('Phương án ','Choice ')+letters[j];
        const textInput=input(c,'text',name,240);textInput.addEventListener('input',()=>{if(c.statement)c.statement.text=textInput.value});wrap.append(label,equationField(textInput,name));choices.append(wrap);
      });
      if(q.type==='short'){const answer=input(q,'answerText',t('Đáp án chuẩn','Expected answer'),240);const accepted=input(q,'acceptedAnswers',t('Đáp án chấp nhận, ngăn cách bằng dấu ;','Accepted answers separated by ;'),400);choices.append(labeled(t('Đáp án chuẩn','Expected answer'),answer),labeled(t('Đáp án chấp nhận','Accepted answers'),accepted),labeled(t('Đơn vị','Unit'),input(q,'unit',t('Đơn vị','Unit'),30)));}
      const explanation=t('Lời giải dành cho giáo viên','Teacher explanation');
      const multiline=(key,label)=>{
        const group=node('div','field'),title=node('label','',label);
        const area=input(q,key,label,800,true);
        title.htmlFor=area.id='qe-'+key;
        group.append(title,equationField(area,label));return group;
      };
      editor.append(top,meta,multiline('prompt',prompt),
        node('p','qe-note',t('Dùng ∑ hoặc Alt+= để chèn công thức. Bấm vào hình xem trước để sửa.',
          'Use ∑ or Alt+= to insert an equation. Select a preview to edit it.')),
        choices,multiline('explanation',explanation),status);
    }else editor.append(illustration('exam'),node('h3','',t('Soạn câu hỏi đầu tiên','Write your first question')),
      node('p','qe-note',t('Nhấn “Thêm câu” để nhập nội dung và chọn một đáp án trong bốn phương án.','Select “Add question” to enter four choices and mark one answer.')));
    update();
  }
  async function exportPair(){
    if(busy||!list.length)return;
    for(const el of settings.querySelectorAll('input'))if(!el.reportValidity())return;
    const invalid=list.findIndex((q,i)=>issue(q,list,i));
    if(invalid!==-1){
      active=invalid;draw();nav.children[active].focus();
      alert.textContent=question(active)+' · '+status.textContent;return;
    }
    const code=id().slice(0,6).toUpperCase();
    busy=true;panel.inert=true;generate.disabled=true;alert.textContent='';
    result.replaceChildren();
    try{
      if(list.some(q=>[q.prompt,q.explanation,...q.choices.map(c=>c.text)].some(s=>!mathSpans(s).next().done))){
        try{await mathEditor()}catch(error){alert.textContent=error.message;return}
      }
      if(!alive)return;
      const issues={skipped:0};
      let docs;
      try{docs=versions(content,code,issues)}
      catch{
        alert.textContent=t('Kiểm tra nội dung và giới hạn 200 công thức cho mỗi bản. Hãy chia đề thành các phần.',
          'Check the content and limit of 200 equations per document. Split the test into parts.');
        return;
      }
      if(issues.skipped&&!confirm(t('Có công thức chưa đọc được. Giữ mã LaTeX và tạo đề?',
        'Some equations could not be rendered. Keep the LaTeX and create the test?')))return;
      result.append(node('strong','',t('Mã đề ','Version ')+code));
      for(const [name,doc] of docs){
        const href=await createDoc(name,doc);
        if(typeof href!=='string'||!/^#docs\/[\w-]+$/.test(href))throw Error();
        const link=node('a','',name);link.href=href;result.append(link);
      }
    }catch{
      alert.textContent=result.querySelector('a')?
        t('Đã lưu đề nhưng chưa lưu được đáp án. Hãy tạo lại cả hai bản trước khi sử dụng.','Test saved without its key. Regenerate both before use.'):
        t('Không thể tạo tài liệu. Hãy kiểm tra dung lượng lưu trữ.','Unable to create documents. Check local storage.');
    }finally{
      busy=false;if(alive){panel.inert=false;generate.disabled=false}
    }
  }
  const title=t('Tên đề','Test title');
  const grade=node('select');[['',t('Mọi lớp','All grades')],['10','Lớp 10'],['11','Lớp 11'],['12','Lớp 12']].forEach(([v,l])=>grade.add(new Option(l,v)));grade.value=content.grade||'';grade.addEventListener('change',()=>{content.grade=grade.value;changed()});
  const period=node('select');[['practice',t('Luyện tập','Practice')],['regular',t('Thường xuyên','Regular')],['midterm',t('Giữa kỳ','Midterm')],['final',t('Cuối kỳ','Final')],['mock',t('Thi thử','Mock exam')]].forEach(([v,l])=>period.add(new Option(l,v)));period.value=content.examPeriod||'practice';period.addEventListener('change',()=>{content.examPeriod=period.value;changed()});
  settings.append(labeled(title,input(content,'name',title,90)),labeled(t('Lớp','Grade'),grade),labeled(t('Kỳ thi','Exam period'),period),number('duration',t('Số phút','Minutes'),300),number('points',t('Thang điểm','Score'),100));
  const toggles=node('div','qe-toggles');
  toggles.append(toggle('shuffleQuestions',t('Đảo câu hỏi','Shuffle questions')),toggle('shuffleChoices',t('Đảo phương án','Shuffle choices')));
  head.append(count,add,addFromBank);nav.setAttribute('aria-label',t('Danh sách câu hỏi','Question list'));
  result.setAttribute('aria-live','polite');
  panel.append(settings,head,nav,editor,summary,toggles);footer.append(generate,notes);
  app.append(panel,alert,footer,result);host.replaceChildren(app);draw();
  return {destroy(){alive=false;app.remove()}};
}
