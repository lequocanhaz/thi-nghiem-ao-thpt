import {t,node,button,field,labeled} from './common.js';
import {plain} from './document.js';
import {illustration} from './app-icons.js';

const MAX=60, letters='ABCD';
const id=()=>crypto.randomUUID();
const clean=s=>s.normalize('NFC').trim().replace(/\s+/gu,' ');
const question=i=>t('Câu ','Question ')+(i+1);
function fresh(last){
  return {id:id(),subject:last?.subject||'',topic:last?.topic||'',level:last?.level||0,
    prompt:'',choices:Array.from(letters,()=>({id:id(),text:''})),answer:null,explanation:''};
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
  const options=q.choices.map(c=>clean(c.text));
  if(options.some(s=>!s))return t('Cần đủ 4 phương án.','Enter all four choices.');
  // Preserve case. Units and symbols such as m and M can have different meanings.
  if(new Set(options).size!==4)return t('Có phương án trùng nhau.','Duplicate choices.');
  if(!q.choices.some(c=>c.id===q.answer))return t('Chọn đáp án đúng.','Mark the correct choice.');
  return '';
}
function versions(data,code){
  const title=clean(data.name)||t('Đề kiểm tra','Test');
  const heading=title+'  ·  '+t('Mã đề ','Version ')+code;
  const test=[heading,data.duration+t(' phút',' min')+'   ·   '+data.questions.length+t(' câu',' questions')+'   ·   '+data.points+t(' điểm',' points'),
    t('Họ tên .......................................................    Lớp ..................','Name .......................................................    Class ..................'),
    t('Chọn một đáp án đúng cho mỗi câu.','Select one correct answer per question.')];
  const key=[t('ĐÁP ÁN  ·  ','ANSWER KEY  ·  ')+heading,
    t('Mỗi câu đúng được ','Each correct answer earns ')+data.points+'/'+data.questions.length+t(' tổng điểm quy đổi.',' points.')];
  order(data.questions,data.shuffleQuestions).forEach((q,i)=>{
    const opts=order(q.choices,data.shuffleChoices);
    test.push('',question(i)+'. '+clean(q.prompt));
    opts.forEach((c,j)=>test.push(letters[j]+'. '+clean(c.text)));
    const answer=opts.findIndex(c=>c.id===q.answer);
    key.push('',question(i)+'. '+letters[answer]+' — '+clean(opts[answer].text));
    if(q.explanation.trim())key.push(clean(q.explanation));
  });
  const asDoc=lines=>{
    const doc=plain(lines.join('\n'));
    doc.blocks[0].style={textAlign:'center',fontWeight:'bold',fontSize:'14pt'};
    doc.page.numbers=true;
    return doc;
  };
  return [[title+' · '+code,asDoc(test)],[t('Đáp án · ','Key · ')+title+' · '+code,asDoc(key)]];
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
      meta.append(labeled(subject,input(q,'subject',subject,60)),labeled(topic,input(q,'topic',topic,100)),labeled(t('Mức độ','Level'),select));
      const choices=node('fieldset','qe-choices');
      choices.append(node('legend','',t('Đánh dấu đáp án đúng','Mark the correct answer')));
      q.choices.forEach((c,j)=>{
        const wrap=node('div','qe-choice'),label=node('label');
        const radio=node('input');radio.type='radio';radio.name='answer-'+q.id;radio.checked=c.id===q.answer;
        radio.setAttribute('aria-label',t('Đáp án đúng ','Correct answer ')+letters[j]);
        radio.addEventListener('change',()=>{if(radio.checked){q.answer=c.id;changed()}});
        label.append(radio,letters[j]);
        wrap.append(label,input(c,'text',t('Phương án ','Choice ')+letters[j],240));choices.append(wrap);
      });
      const explanation=t('Lời giải dành cho giáo viên','Teacher explanation');
      editor.append(top,meta,labeled(prompt,input(q,'prompt',prompt,800,true)),choices,
        labeled(explanation,input(q,'explanation',explanation,800,true)),status);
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
    const docs=versions(content,code);
    busy=true;panel.inert=true;generate.disabled=true;alert.textContent='';
    result.replaceChildren(node('strong','',t('Mã đề ','Version ')+code));
    try{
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
  settings.append(labeled(title,input(content,'name',title,90)),number('duration',t('Số phút','Minutes'),300),number('points',t('Thang điểm','Score'),100));
  const toggles=node('div','qe-toggles');
  toggles.append(toggle('shuffleQuestions',t('Đảo câu hỏi','Shuffle questions')),toggle('shuffleChoices',t('Đảo phương án','Shuffle choices')));
  head.append(count,add);nav.setAttribute('aria-label',t('Danh sách câu hỏi','Question list'));
  result.setAttribute('aria-live','polite');
  panel.append(settings,head,nav,editor,summary,toggles);footer.append(generate,notes);
  app.append(panel,alert,footer,result);host.replaceChildren(app);draw();
  return {destroy(){alive=false;app.remove()}};
}
