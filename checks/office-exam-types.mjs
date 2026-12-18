import assert from 'node:assert/strict';
import {normalizeQuestion,scoreResponse} from '../dist/office/exam.js';
const choice=normalizeQuestion({type:'choice',prompt:'p',choices:[{id:'a',text:'A'},{id:'b',text:'B'},{id:'c',text:'C'},{id:'d',text:'D'}],answer:'b',points:2});
assert.equal(scoreResponse(choice,'b').points,2);assert.equal(scoreResponse(choice,'a').correct,false);
const tf=normalizeQuestion({type:'true_false',prompt:'p',statements:[{id:'a',text:'A',answer:true},{id:'b',text:'B',answer:false}],points:1});
assert.equal(scoreResponse(tf,[true,false]).correct,true);assert.equal(scoreResponse(tf,[true,true]).correct,false);
const short=normalizeQuestion({type:'short',prompt:'p',answerText:'9.81',acceptedAnswers:['9,81'],tolerance:.01,points:3});
assert.equal(scoreResponse(short,'9.815').points,3);assert.equal(scoreResponse(short,'9').correct,false);
console.log('PASS Exam question types, auto-scoring, tolerance and feedback');
