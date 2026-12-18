import {t,node,button,field,labeled,popup,notice,warn,download,loadStyle} from './common.js';
import * as db from './storage.js';
const letters='ABCD';
const clean=v=>String(v??'').trim();
import {normalizeQuestion as modelNormalize} from './exam-model.js';
function normalize(q){
  const n=modelNormalize(q);if(!n.prompt)return null;
  if(n.type==='choice'&&(n.choices.length!==4||n.choices.some(c=>!c.text)||!n.answer))return null;
  if(n.type==='true_false'&&(n.statements.length<2||n.statements.some(s=>!s.text)))return null;
  if(n.type==='short'&&!n.answerText&&!n.acceptedAnswers.length)return null;
  return n;
}
export function mountQuestionBank(area){
  loadStyle('./exam.css').catch(warn);
  const panel=node('section','question-bank'),head=node('div','bank-head'),title=node('div','bank-title');
  const count=node('span','bank-count','0');title.append(node('h2','',t('Ngân hàng câu hỏi','Question bank')),count);
  const search=field(t('Tìm câu hỏi','Search questions')),gradeFilter=node('select'),periodFilter=node('select'),typeFilter=node('select'),sourceFilter=node('select'),list=node('div','bank-list'),toolbar=node('div','bank-toolbar');
  [['',t('Mọi lớp','All grades')],['10','Lớp 10'],['11','Lớp 11'],['12','Lớp 12']].forEach(([v,l])=>gradeFilter.add(new Option(l,v)));
  [['',t('Mọi kỳ','All periods')],['practice',t('Luyện tập','Practice')],['regular',t('Thường xuyên','Regular')],['midterm',t('Giữa kỳ','Midterm')],['final',t('Cuối kỳ','Final')],['mock',t('Thi thử','Mock exam')],['graduation',t('Tốt nghiệp THPT','Upper-secondary graduation')]].forEach(([v,l])=>periodFilter.add(new Option(l,v)));
  [['',t('Mọi dạng','All types')],['choice',t('4 đáp án','4 choices')],['true_false',t('Đúng / Sai','True / False')],['short',t('Trả lời ngắn','Short answer')]].forEach(([v,l])=>typeFilter.add(new Option(l,v)));
  const picker=node('input');picker.type='file';picker.accept='.json,application/json';picker.hidden=true;
  const add=button(t('Thêm câu hỏi','Add question'),()=>editQuestion(),'primary');
  const imp=button(t('Nhập JSON','Import JSON'),()=>picker.click());
  const exp=button(t('Xuất JSON','Export JSON'),async()=>download(new Blob([JSON.stringify({schema:'quanh-question-bank/v1',questions:await db.listQuestions()},null,2)],{type:'application/json'}),'quanh-question-bank.json'));
  toolbar.append(search,gradeFilter,periodFilter,typeFilter,sourceFilter,add,imp,exp,picker);head.append(title,toolbar);panel.append(head,list);area.append(panel);
  let items=[];
  const empty=node('div','empty');
  function render(){
    const query=clean(search.value).toLocaleLowerCase();const shown=items.filter(q=>(!query||[q.prompt,q.subject,q.topic,q.grade,q.examPeriod,q.sourceTitle,q.sourceFile].join(' ').toLocaleLowerCase().includes(query))&&(!gradeFilter.value||q.grade===gradeFilter.value)&&(!periodFilter.value||q.examPeriod===periodFilter.value)&&(!typeFilter.value||(q.type||'choice')===typeFilter.value)&&(!sourceFilter.value||(q.sourceTitle||q.sourceFile||'')===sourceFilter.value)).sort((a,b)=>(b.updated||0)-(a.updated||0));
    count.textContent=String(shown.length);list.replaceChildren();
    if(!shown.length){empty.textContent=query?t('Không tìm thấy câu hỏi phù hợp.','No matching questions.'):t('Chưa có câu hỏi. Bấm Thêm câu hỏi để bắt đầu.','No questions yet. Click Add question to begin.');list.append(empty);return}
    shown.forEach(q=>{const card=node('article','bank-card'),bar=node('div','bank-card-head');bar.append(node('small','muted',[q.subject,q.topic,q.grade&&t('Lớp '+q.grade,'Grade '+q.grade),q.examPeriod].filter(Boolean).join(' · ')));const actions=node('div','bank-card-actions');actions.append(button(t('Sửa','Edit'),()=>editQuestion(q)),button(t('Xóa','Delete'),async()=>{if(confirm(t('Xóa câu hỏi này?','Delete this question?'))){await db.removeQuestion(q.id);await refresh()}}));bar.append(actions);card.append(bar,node('h3','',q.prompt));
      if(q.type==='short')card.append(node('p','bank-answer',t('Đáp án ngắn: ','Short answer: ')+(q.answerText||q.acceptedAnswers?.[0]||'')));
      else {const opts=node('ol','bank-options');if(q.type==='true_false')(q.statements||q.choices||[]).forEach((s,i)=>{const li=node('li','',s.text+' · '+(s.truth?'Đúng':'Sai'));if(s.truth)li.classList.add('correct');opts.append(li)});else q.choices.forEach((c,i)=>{const li=node('li','',c.text);if(c.id===q.answer||i===q.answer)li.classList.add('correct');opts.append(li)});card.append(opts)}
      if(q.sourceTitle)card.append(node('small','muted',t('Nguồn: ','Source: ')+q.sourceTitle));if(q.explanation)card.append(node('p','bank-explanation',q.explanation));list.append(card)})
  }
  async function refresh(){items=await db.listQuestions();const previous=sourceFilter.value;const sources=[...new Set(items.map(q=>q.sourceTitle||q.sourceFile).filter(Boolean))].sort((a,b)=>a.localeCompare(b));sourceFilter.replaceChildren(new Option(t('Mọi nguồn','All sources'),''),...sources.map(s=>new Option(s,s)));sourceFilter.value=sources.includes(previous)?previous:'';render()}
  function editQuestion(existing){
    const q=existing||{subject:'',topic:'',grade:'',level:0,prompt:'',type:'choice',choices:letters.split('').map(()=>({text:''})),answer:0,explanation:''};
    const {body,d,show}=popup(t(existing?'Sửa câu hỏi':'Thêm câu hỏi',existing?'Edit question':'Add question'));
    const subject=field(t('Môn học','Subject'),q.subject),topic=field(t('Chủ đề','Topic'),q.topic),prompt=node('textarea');prompt.value=q.prompt;prompt.maxLength=800;prompt.setAttribute('aria-label',t('Nội dung câu hỏi','Question text'));
    const kind=node('select');[['choice',t('4 đáp án','4 choices')],['true_false',t('Đúng / Sai','True / False')],['short',t('Trả lời ngắn','Short answer')]].forEach(([v,l])=>kind.add(new Option(l,v)));kind.value=q.type||'choice';
    const grade=node('select');[['',t('Mọi lớp','All grades')],['10','Lớp 10'],['11','Lớp 11'],['12','Lớp 12']].forEach(([v,l])=>grade.add(new Option(l,v)));grade.value=q.grade;
    const period=node('select');[['practice',t('Luyện tập','Practice')],['regular',t('Thường xuyên','Regular')],['midterm',t('Giữa kỳ','Midterm')],['final',t('Cuối kỳ','Final')],['mock',t('Thi thử','Mock exam')],['graduation',t('Tốt nghiệp THPT','Upper-secondary graduation')]].forEach(([v,l])=>period.add(new Option(l,v)));period.value=q.examPeriod||'practice';
    const level=node('select');[t('Nhận biết','Recall'),t('Thông hiểu','Understand'),t('Vận dụng','Apply'),t('Vận dụng cao','Advanced')].forEach((v,i)=>level.add(new Option(v,String(i))));level.value=String(q.level);
    const choices=node('fieldset','bank-choices'),explanation=node('textarea');
    explanation.value=q.explanation||'';explanation.maxLength=800;explanation.setAttribute('aria-label',t('Lời giải','Explanation'));
    let refs={};
    function rebuild(){
      refs={};choices.replaceChildren();
      if(kind.value==='choice'){
        choices.append(node('legend','',t('Phương án và đáp án đúng','Choices and correct answer')));
        const inputs=[];(q.choices?.length===4?q.choices:letters.split('').map(()=>({text:''}))).forEach((c,i)=>{
          const row=node('div','bank-choice'),radio=node('input'),input=field(t('Phương án '+letters[i],'Choice '+letters[i]),c.text||'');
          radio.type='radio';radio.name='bank-answer';radio.checked=typeof q.answer==='number'?i===q.answer:c.id===q.answer;radio.setAttribute('aria-label',t('Đáp án đúng '+letters[i],'Correct answer '+letters[i]));inputs.push({radio,input});row.append(radio,node('b','',letters[i]),input);choices.append(row);
        });refs.inputs=inputs;
      }else if(kind.value==='true_false'){
        choices.append(node('legend','',t('Các mệnh đề và đáp án','Statements and answers')));
        const source=q.statements?.length?q.statements:q.choices?.length?q.choices:Array.from({length:4},()=>({text:'',truth:false}));
        refs.statements=source.slice(0,8).map((s,i)=>{const row=node('div','bank-choice'),truth=node('input'),input=field(t('Mệnh đề '+(i+1),'Statement '+(i+1)),s.text||'');truth.type='checkbox';truth.checked=!!(s.truth??s.answer);truth.setAttribute('aria-label',t('Mệnh đề '+(i+1)+' đúng','Statement '+(i+1)+' is true'));row.append(truth,node('b','',letters[i]||String(i+1)),input);choices.append(row);return {truth,input}});
      }else{
        choices.append(node('legend','',t('Đáp án ngắn','Short answer')));
        const expected=field(t('Đáp án chuẩn','Expected answer'),q.answerText||''),accepted=field(t('Đáp án chấp nhận, ngăn cách bằng dấu ;','Accepted answers separated by ;'),Array.isArray(q.acceptedAnswers)?q.acceptedAnswers.join('; '):q.acceptedAnswers||''),tolerance=field(t('Dung sai số','Numeric tolerance'),q.tolerance||0,'number'),unit=field(t('Đơn vị','Unit'),q.unit||'');
        tolerance.min=0;tolerance.step='any';choices.append(labeled(t('Đáp án chuẩn','Expected answer'),expected),labeled(t('Đáp án chấp nhận','Accepted answers'),accepted),labeled(t('Dung sai số','Numeric tolerance'),tolerance),labeled(t('Đơn vị','Unit'),unit));refs.short={expected,accepted,tolerance,unit};
      }
    }
    kind.addEventListener('change',rebuild);rebuild();
    const save=button(t('Lưu câu hỏi','Save question'),async()=>{
      const common={id:existing?.id,type:kind.value,subject:subject.value,topic:topic.value,grade:grade.value,examPeriod:period.value,sourceFile:q.sourceFile,sourceTitle:q.sourceTitle,level:Number(level.value),prompt:prompt.value,explanation:explanation.value};
      if(kind.value==='choice')Object.assign(common,{choices:refs.inputs.map(x=>x.input.value),answer:refs.inputs.findIndex(x=>x.radio.checked)});
      else if(kind.value==='true_false')Object.assign(common,{statements:refs.statements.map(x=>({text:x.input.value,truth:x.truth.checked}))});
      else Object.assign(common,{answerText:refs.short.expected.value,acceptedAnswers:refs.short.accepted.value.split(';').map(clean).filter(Boolean),tolerance:Number(refs.short.tolerance.value)||0,unit:refs.short.unit.value});
      const data=normalize(common);if(!data||!data.answer&&kind.value==='choice')return notice(t('Cần nhập đủ nội dung và chọn đáp án đúng cho dạng câu đã chọn.','Enter all content and mark the correct answer for the selected type.'),true);await (existing?db.saveQuestion(data):db.createQuestion(data));d.close();await refresh();
    },'primary');
    const actions=node('div','actions'),meta=node('div','bank-fields');actions.append(button(t('Hủy','Cancel'),()=>d.close()),save);meta.append(labeled(t('Môn học','Subject'),subject),labeled(t('Chủ đề','Topic'),topic),labeled(t('Lớp','Grade'),grade),labeled(t('Kỳ thi','Exam period'),period),labeled(t('Mức độ','Level'),level),labeled(t('Dạng câu','Question type'),kind));body.append(meta,labeled(t('Nội dung câu hỏi','Question text'),prompt),choices,labeled(t('Lời giải','Explanation'),explanation),actions);show();prompt.focus();
  }
  picker.onchange=async()=>{const file=picker.files?.[0];picker.value='';if(!file)return;try{const raw=JSON.parse(await file.text()),src=Array.isArray(raw)?raw:raw.questions;if(!Array.isArray(src))throw Error(t('JSON không có danh sách câu hỏi.','JSON has no question list.'));let n=0;for(const item of src){const q=normalize(item);if(q){await db.createQuestion(q);n++}}notice(t('Đã nhập '+n+' câu hỏi.','Imported '+n+' questions.'));await refresh()}catch(e){warn(e)}};
  [search,gradeFilter,periodFilter,typeFilter,sourceFilter].forEach(control=>{control.addEventListener('input',render);});refresh().catch(warn);return panel;
}
