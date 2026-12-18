import {normalizeExam,normalizeQuestion} from './exam-model.js';
const letters='ABCD';
const clean=s=>String(s??'').trim().replace(/\s+/gu,' ');
export function parseExamText(input,meta={}){
  const lines=String(input??'').replace(/\r/g,'').split('\n').map(clean).filter(Boolean),questions=[],answers=new Map(),tfAnswers=new Map();
  let current=null,keyMode=false;
  const stem=/^(?:câu|question|bài|\\question)\s*(\d+)\s*[.):\-]?\s*(.*)$/iu;
  const choice=/^[A-D][.):\-]\s*(.+)$/u,statement=/^(?:[a-d]|[1-4])[.):\-]\s*(.+)$/u;
  const marked=/^(?:[a-d]|[1-4])[.):\-]\s*(.+?)\s*(?:[-–:]\s*|\[)?([Đđ]úng|[Ss]ai)\]?\s*$/u;
  const choiceKey=/(?:^|\s|[,;|])(?:câu|question)?\s*(\d+)\s*[.):\-]?\s*([A-D])\b/giu;
  const shortKey=/(?:^|\s|[,;|])(?:câu|question)?\s*(\d+)\s*[.):\-]?\s*([-+]?\d+(?:[.,]\d+)?(?:\s*[a-zA-Z°Ω]+)?)/giu;
  const tfKey=/(?:câu|question)?\s*(\d+)\s*[:.)-]\s*([ĐđSsTtFf](?:\s*[,;/ ]\s*[ĐđSsTtFf])*)/iu;
  for(const line of lines){
    if(/^(?:đáp\s*án|answer(?:\s*key)?|key)\s*[:\-]?/iu.test(line))keyMode=true;
    if(keyMode){for(const m of line.matchAll(choiceKey))answers.set(+m[1],m[2].toUpperCase());for(const m of line.matchAll(shortKey))if(!answers.has(+m[1]))answers.set(+m[1],m[2]);const tf=line.match(tfKey);if(tf)tfAnswers.set(+tf[1],tf[2]);continue}
    const s=line.match(stem);if(s){current={number:+s[1],prompt:s[2],choices:[],statements:[]};questions.push(current);continue}if(!current)continue;
    const ms=line.match(marked);if(ms){current.statements.push({text:clean(ms[1]),truth:/^[Đđ]úng$/u.test(ms[2])});continue}
    const st=line.match(statement);if(st&&!current.choices.length){const mark=st[1].match(/(?:^|\s)([Đđ]úng|[Ss]ai|true|false)\s*$/iu);current.statements.push({text:mark?clean(st[1].slice(0,mark.index)):clean(st[1]),truth:Boolean(mark&&/đúng|true/i.test(mark[1]))});continue}
    const c=line.match(choice);if(c&&current.choices.length<4)current.choices.push({text:clean(c[1])});else if(!current.choices.length)current.prompt=clean(current.prompt+' '+line);
  }
  const period=meta.examPeriod||'practice';
  const parsed=questions.map((q,index)=>{const choices=q.choices.map(c=>({text:c.text})),number=q.number||index+1,letter=answers.get(number),type=q.statements.length>=2?'true_false':choices.length===4?'choice':'short';const n=normalizeQuestion({...q,type,choices,statements:q.statements,answer:null,answerText:type==='short'?(answers.get(number)||''):'',acceptedAnswers:type==='short'?[answers.get(number)||'']:[],sourceFile:meta.sourceFile,sourceTitle:meta.sourceTitle,examPeriod:period});if(n.type==='choice'&&letter)n.answer=n.choices[letters.indexOf(letter)]?.id||null;if(n.type==='true_false'){const key=tfAnswers.get(number)||letter;if(typeof key==='string')n.statements=n.statements.map((s,j)=>({...s,truth:/đúng|true|t|đ/i.test(key.replace(/[ ,;/]/g,'')[j]||'')}));}return n}).filter(q=>q.prompt&&(q.type==='choice'?q.choices.length===4:q.type==='true_false'?q.statements.length>=2:true));
  return normalizeExam({...meta,examPeriod:period,questions:parsed});
}
export function examText(exam){const d=normalizeExam(exam),lines=[d.name,`Thời lượng: ${d.duration} phút`];d.questions.forEach((q,i)=>{lines.push(`Câu ${i+1}. ${q.prompt}`);if(q.type==='choice')q.choices.forEach((c,j)=>lines.push(`${letters[j]}. ${c.text}`));else if(q.type==='true_false')q.statements.forEach((s,j)=>lines.push(`${letters[j]}. ${s.text}`));});return lines.join('\n')}
