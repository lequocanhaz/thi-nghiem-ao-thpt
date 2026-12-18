/** Shared Quanh Exam data helpers. The functions are pure and keep all exam
 * content on the device, which makes them safe for import, backup and tests. */
export const EXAM_SCHEMA='quanh-exam/v2';
export const EXAM_PERIODS=['regular','midterm','final','mock','graduation','practice'];
export const QUESTION_TYPES=['choice','true_false','short'];
const letters='ABCD';
const text=v=>String(v??'').normalize('NFC').trim().replace(/\s+/gu,' ');
const uid=()=>globalThis.crypto?.randomUUID?.()||'q-'+Math.random().toString(36).slice(2);
export function normalizeQuestion(input={}){
  const q=input&&typeof input==='object'?input:{};const type=QUESTION_TYPES.includes(q.type)?q.type:'choice';
  const base={id:String(q.id||uid()),type,subject:text(q.subject),topic:text(q.topic),grade:text(q.grade),level:Number.isInteger(q.level)?Math.max(0,Math.min(3,q.level)):0,prompt:String(q.prompt||'').slice(0,800),explanation:String(q.explanation||'').slice(0,800),points:Number.isFinite(q.points)?Math.max(0.01,Math.min(100,q.points)):1,educationLevel:'THPT',sourceFile:text(q.sourceFile),sourceTitle:text(q.sourceTitle),examPeriod:EXAM_PERIODS.includes(q.examPeriod)?q.examPeriod:'practice'};
  if(type==='short')return {...base,choices:[],answer:null,answerText:String(q.answerText??''),acceptedAnswers:(Array.isArray(q.acceptedAnswers)?q.acceptedAnswers:String(q.acceptedAnswers||'').split(';')).map(text).filter(Boolean).slice(0,20),tolerance:Number.isFinite(q.tolerance)?Math.max(0,q.tolerance):0,unit:text(q.unit).slice(0,30)};
  if(type==='true_false'){
    const statements=(Array.isArray(q.statements)?q.statements:Array.isArray(q.choices)?q.choices:[]).slice(0,8).map(s=>({id:String(s?.id||uid()),text:String(s?.text||'').slice(0,240),truth:typeof (s?.truth??s?.answer)==='boolean'?(s.truth??s.answer):null}));
    return {...base,choices:statements.map(s=>({id:s.id,text:s.text})),statements,answer:null};
  }
  const choices=(Array.isArray(q.choices)?q.choices:[]).slice(0,4).map(c=>({id:String(c?.id||uid()),text:String(typeof c==='string'?c:c?.text||'').slice(0,240)}));
  const answer=typeof q.answer==='number'?choices[q.answer]?.id:choices.find(c=>c.id===String(q.answer||''))?.id;
  return {...base,choices,answer:answer||null};
}
export function validateQuestion(q){
  const n=normalizeQuestion(q);if(!text(n.prompt))return 'prompt';
  if(n.type==='choice'&&(n.choices.length!==4||n.choices.some(c=>!text(c.text))||new Set(n.choices.map(c=>text(c.text))).size!==4||!n.answer))return 'choices';
  if(n.type==='true_false'&&(n.statements.length<2||n.statements.some(s=>!text(s.text)||typeof s.truth!=='boolean')))return 'statements';
  if(n.type==='short'&&!text(n.answerText)&&!n.acceptedAnswers.length)return 'answer';
  return '';
}
export function normalizeExam(input={}){
  const d=input&&typeof input==='object'?input:{};const questions=Array.isArray(d.questions)?d.questions.map(normalizeQuestion).slice(0,60):[];
  return {schema:EXAM_SCHEMA,name:text(d.name||d.title).slice(0,140)||'Đề kiểm tra',title:text(d.title||d.name).slice(0,140),grade:text(d.grade),educationLevel:'THPT',examPeriod:EXAM_PERIODS.includes(d.examPeriod)?d.examPeriod:'practice',duration:Number.isInteger(d.duration)?Math.max(1,Math.min(300,d.duration)):45,points:Number.isInteger(d.points)?Math.max(1,Math.min(100,d.points)):10,shuffleQuestions:d.shuffleQuestions!==false,shuffleChoices:d.shuffleChoices!==false,code:text(d.code),feedback:text(d.feedback),questions};
}
export function cloneQuestion(question){
  const q=normalizeQuestion(question);
  q.id=uid();
  for(const c of q.choices){
    const old=c.id;c.id=uid();
    if(old===q.answer)q.answer=c.id;
    const statement=q.statements?.find(s=>s.id===old);
    if(statement)statement.id=c.id;
  }
  return q;
}
function numeric(value){
  return /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)(?:e[+-]?\d+)?$/i.test(value)?Number(value.replace(',','.')):NaN;
}
export function scoreResponse(question,response){
  const q=normalizeQuestion(question);let correct=false;
  if(q.type==='choice')correct=typeof response==='string'&&response===q.answer;
  else if(q.type==='true_false'){
    correct=Array.isArray(response)&&response.length===q.statements.length&&response.length>=2&&
      q.statements.every((s,i)=>typeof response[i]==='boolean'&&response[i]===s.truth);
  }else{
    const actual=text(response),num=numeric(actual);
    correct=!!actual&&[q.answerText,...q.acceptedAnswers].some(value=>{
      const key=text(value),target=numeric(key);
      if(!key)return false;
      if(Number.isFinite(num)&&Number.isFinite(target))
        return Math.abs(num-target)<=q.tolerance+Number.EPSILON*Math.max(Math.abs(target),Math.abs(num));
      return actual===key;
    });
  }
  return {correct,points:correct?q.points:0,feedback:q.explanation};
}
export function shuffle(values,random=Math.random){
  const out=values.slice();
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));[out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}
export function variant(exam,code=uid().slice(0,6).toUpperCase()){
  const data=normalizeExam(exam);
  // The same code and source always reproduce the same paper and key.
  let state=2166136261;
  for(const char of String(code))state=Math.imul(state^char.charCodeAt(0),16777619);
  const random=()=>((state=Math.imul(1664525,state)+1013904223)>>>0)/4294967296;
  const questions=QUESTION_TYPES.flatMap(type=>{
    const group=data.questions.filter(q=>q.type===type);
    return data.shuffleQuestions?shuffle(group,random):group;
  });
  if(data.shuffleChoices)for(const q of questions){
    if(q.type==='choice')q.choices=shuffle(q.choices,random);
    if(q.type==='true_false')q.statements=shuffle(q.statements,random);
  }
  return {...data,code:String(code),questions};
}
export {letters,text};
