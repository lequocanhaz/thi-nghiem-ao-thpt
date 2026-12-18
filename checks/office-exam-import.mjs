import assert from 'node:assert/strict';
import {parseExamText,examText} from '../dist/office/exam-import.js';

const source=`ĐỀ GIỮA KỲ\nCâu 1. Lực tác dụng lên vật?\nA. F=ma\nB. p=mv\nC. A=Fs\nD. P=mg\nCâu 2. Phát biểu đúng sai\na) Vận tốc là đại lượng vectơ. Đúng\nb) Khối lượng là đại lượng vectơ. Sai\nc) Gia tốc có thể bằng 0. Đúng\nCâu 3. Nhập kết quả\nĐáp án: 1B\nCâu 2: Đ S Đ\nCâu 3: 3,14`;
const exam=parseExamText(source,{name:'Đề giữa kỳ Vật lí 10',grade:'10',examPeriod:'midterm'});
assert.equal(exam.questions.length,3);
assert.equal(exam.questions[0].type,'choice');
assert.equal(exam.questions[0].choices.findIndex(c=>c.id===exam.questions[0].answer),1);
assert.equal(exam.questions[1].type,'true_false');
assert.deepEqual(exam.questions[1].statements.map(s=>s.truth),[true,false,true]);
assert.equal(exam.questions[2].type,'short');
assert.equal(exam.questions[2].acceptedAnswers[0],'3,14');
assert.match(examText(exam),/Câu 1/);
console.log('PASS Exam text import for choice, true/false, short answer and key');
