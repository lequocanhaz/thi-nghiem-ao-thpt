import {t,node,button,field,labeled,popup,notice,warn,download} from './common.js';
import * as db from './storage.js?v=2';
const letters='ABCD';
const clean=v=>String(v??'').trim();
function normalize(q){
  if(!q||!clean(q.prompt)||!Array.isArray(q.choices)||q.choices.length!==4)return null;
  const choices=q.choices.map((c,i)=>({id:String(c?.id||crypto.randomUUID()),text:clean(typeof c==='string'?c:c?.text)}));
  if(choices.some(c=>!c.text)||!Number.isInteger(q.answer)||q.answer<0||q.answer>3)return null;
  return {id:String(q.id||crypto.randomUUID()),subject:clean(q.subject).slice(0,60),topic:clean(q.topic).slice(0,100),grade:clean(q.grade),level:Number.isInteger(q.level)?Math.max(0,Math.min(3,q.level)):0,prompt:clean(q.prompt).slice(0,800),choices,answer:q.answer,explanation:clean(q.explanation).slice(0,800)};
}
export function mountQuestionBank(area){
  const panel=node('section','question-bank'),head=node('div','bank-head'),title=node('div','bank-title');
  const count=node('span','bank-count','0');title.append(node('h2','',t('Ngân hàng câu hỏi','Question bank')),count);
  const search=field(t('Tìm câu hỏi','Search questions')),list=node('div','bank-list'),toolbar=node('div','bank-toolbar');
  const picker=node('input');picker.type='file';picker.accept='.json,application/json';picker.hidden=true;
  const add=button(t('Thêm câu hỏi','Add question'),()=>editQuestion(),'primary');
  const imp=button(t('Nhập JSON','Import JSON'),()=>picker.click());
  const exp=button(t('Xuất JSON','Export JSON'),async()=>download(new Blob([JSON.stringify({schema:'quanh-question-bank/v1',questions:await db.listQuestions()},null,2)],{type:'application/json'}),'quanh-question-bank.json'));
  toolbar.append(search,add,imp,exp,picker);head.append(title,toolbar);panel.append(head,list);area.append(panel);
  let items=[];
  const empty=node('div','empty');
  function render(){
    const query=clean(search.value).toLocaleLowerCase();const shown=items.filter(q=>!query||[q.prompt,q.subject,q.topic,q.grade].join(' ').toLocaleLowerCase().includes(query)).sort((a,b)=>(b.updated||0)-(a.updated||0));
    count.textContent=String(shown.length);list.replaceChildren();
    if(!shown.length){empty.textContent=query?t('Không tìm thấy câu hỏi phù hợp.','No matching questions.'):t('Chưa có câu hỏi. Bấm Thêm câu hỏi để bắt đầu.','No questions yet. Click Add question to begin.');list.append(empty);return}
    shown.forEach(q=>{const card=node('article','bank-card'),bar=node('div','bank-card-head');bar.append(node('small','muted',[q.subject,q.topic,q.grade&&t('Lớp '+q.grade,'Grade '+q.grade)].filter(Boolean).join(' · ')));const actions=node('div','bank-card-actions');actions.append(button(t('Sửa','Edit'),()=>editQuestion(q)),button(t('Xóa','Delete'),async()=>{if(confirm(t('Xóa câu hỏi này?','Delete this question?'))){await db.removeQuestion(q.id);await refresh()}}));bar.append(actions);const opts=node('ol','bank-options');q.choices.forEach((c,i)=>{const li=node('li','',c.text);if(i===q.answer)li.classList.add('correct');opts.append(li)});card.append(bar,node('h3','',q.prompt),opts);if(q.explanation)card.append(node('p','bank-explanation',q.explanation));list.append(card)})
  }
  async function refresh(){items=await db.listQuestions();render()}
  function editQuestion(existing){
    const q=existing||{subject:'',topic:'',grade:'',level:0,prompt:'',choices:letters.split('').map(()=>({text:''})),answer:0,explanation:''};
    const {body,d,show}=popup(t(existing?'Sửa câu hỏi':'Thêm câu hỏi',existing?'Edit question':'Add question'));
    const subject=field(t('Môn học','Subject'),q.subject),topic=field(t('Chủ đề','Topic'),q.topic),prompt=node('textarea');prompt.value=q.prompt;prompt.maxLength=800;prompt.setAttribute('aria-label',t('Nội dung câu hỏi','Question text'));
    const grade=node('select');[['',t('Mọi lớp','All grades')],['10','Lớp 10'],['11','Lớp 11'],['12','Lớp 12']].forEach(([v,l])=>grade.add(new Option(l,v)));grade.value=q.grade;
    const level=node('select');[t('Nhận biết','Recall'),t('Thông hiểu','Understand'),t('Vận dụng','Apply'),t('Vận dụng cao','Advanced')].forEach((v,i)=>level.add(new Option(v,String(i))));level.value=String(q.level);
    const choices=node('fieldset','bank-choices'),inputs=[];choices.append(node('legend','',t('Phương án và đáp án đúng','Choices and correct answer')));
    letters.split('').forEach((letter,i)=>{const row=node('div','bank-choice'),radio=node('input'),input=field(t('Phương án '+letter,'Choice '+letter),q.choices[i]?.text||'');radio.type='radio';radio.name='bank-answer';radio.checked=i===q.answer;radio.setAttribute('aria-label',t('Đáp án đúng '+letter,'Correct answer '+letter));inputs.push({radio,input});row.append(radio,node('b','',letter),input);choices.append(row)});
    const explanation=node('textarea');explanation.value=q.explanation||'';explanation.maxLength=800;explanation.setAttribute('aria-label',t('Lời giải','Explanation'));
    const save=button(t('Lưu câu hỏi','Save question'),async()=>{const data=normalize({id:existing?.id,subject:subject.value,topic:topic.value,grade:grade.value,level:Number(level.value),prompt:prompt.value,choices:inputs.map(x=>x.input.value),answer:inputs.findIndex(x=>x.radio.checked),explanation:explanation.value});if(!data)return notice(t('Cần nhập câu hỏi, đủ 4 phương án và chọn đáp án đúng.','Enter the question, all four choices and a correct answer.'),true);await (existing?db.saveQuestion(data):db.createQuestion(data));d.close();await refresh()},'primary');
    const actions=node('div','actions'),meta=node('div','bank-fields');actions.append(button(t('Hủy','Cancel'),()=>d.close()),save);meta.append(labeled(t('Môn học','Subject'),subject),labeled(t('Chủ đề','Topic'),topic),labeled(t('Lớp','Grade'),grade),labeled(t('Mức độ','Level'),level));body.append(meta,labeled(t('Nội dung câu hỏi','Question text'),prompt),choices,labeled(t('Lời giải','Explanation'),explanation),actions);show();prompt.focus();
  }
  picker.onchange=async()=>{const file=picker.files?.[0];picker.value='';if(!file)return;try{const raw=JSON.parse(await file.text()),src=Array.isArray(raw)?raw:raw.questions;if(!Array.isArray(src))throw Error(t('JSON không có danh sách câu hỏi.','JSON has no question list.'));let n=0;for(const item of src){const q=normalize(item);if(q){await db.createQuestion(q);n++}}notice(t('Đã nhập '+n+' câu hỏi.','Imported '+n+' questions.'));await refresh()}catch(e){warn(e)}};
  search.addEventListener('input',render);refresh().catch(warn);return panel;
}
