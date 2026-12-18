import {normalizeExam} from './exam-model.js';
import {mathSpans} from './text-import.js';

const escapeText=value=>String(value??'').replace(/[\\{}#&%$_^~]/g,c=>({
  '\\':'\\textbackslash{}','^':'\\textasciicircum{}','~':'\\textasciitilde{}'
}[c]||'\\'+c));

// Keep math delimiters but never pass arbitrary file I/O, macros or external
// commands from an imported exam to a TeX compiler.
function rich(value){
  let result='',pos=0;
  for(const part of mathSpans(value)){
    result+=escapeText(value.slice(pos,part.start));
    const safe=/^(?:[^\\%#{}^]|[{}^]|\\(?:frac|dfrac|sqrt|pi|alpha|beta|gamma|omega|theta|Delta|sin|cos|tan|log|ln|times|cdot|pm|le|ge|neq|approx|text|mathrm|mathbf|vec|left|right|sum|int|lim|to|infty|lambda|mu|rho|sigma|quad|qquad)(?![a-zA-Z])|\\[,! ])*$/u;
    let depth=0;
    const balanced=[...part.tex].every(c=>{if(c==='{')depth++;if(c==='}')depth--;return depth>=0})&&!depth;
    result+=balanced&&safe.test(part.tex)&&!part.tex.includes('^^')&&!part.tex.includes('$')?
      '\\('+part.tex+'\\)':escapeText(value.slice(part.start,part.end));
    pos=part.end;
  }
  return result+escapeText(value.slice(pos));
}
function build(input,key){
  const d=normalizeExam(input);
  const out=['% !TeX program = xelatex','\\documentclass[12pt,a4paper]{article}',
    '\\usepackage{fontspec,amsmath,amssymb}','\\setmainfont{TeX Gyre Termes}',
    '\\usepackage[margin=2cm]{geometry}','\\begin{document}',
    '\\section*{'+(key?'Đáp án · ':'')+escapeText(d.name)+'}',
    '\\textbf{Mã đề:} '+escapeText(d.code)+' \\quad '+d.duration+' phút \\quad '+d.points+' điểm'];
  d.questions.forEach((q,i)=>{
    out.push('\\paragraph{Câu '+(i+1)+'.} '+(key?'':rich(q.prompt)));
    if(key){
      const answer=q.type==='choice'?'ABCD'[q.choices.findIndex(c=>c.id===q.answer)]:
        q.type==='true_false'?q.statements.map(s=>s.truth?'Đ':'S').join(' '):q.answerText||q.acceptedAnswers[0];
      out.push(rich(answer||'—'));
      if(q.explanation)out.push('\\par '+rich(q.explanation));
    }else if(q.type==='choice')q.choices.forEach((c,j)=>out.push('\\par\\textbf{'+'ABCD'[j]+'.} '+rich(c.text)));
    else if(q.type==='true_false')q.statements.forEach((s,j)=>out.push('\\par '+String.fromCharCode(97+j)+') '+rich(s.text)+' \\quad $\\square$ Đúng \\quad $\\square$ Sai'));
    else out.push('\\par\\dotfill '+escapeText(q.unit));
  });
  return [...out,'\\end{document}',''].join('\n');
}
export const examToLatex=input=>build(input,false);
export const answerKeyToLatex=input=>build(input,true);
