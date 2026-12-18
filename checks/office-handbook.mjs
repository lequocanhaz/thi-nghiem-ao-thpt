import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import katex from 'katex';
const {window}=parseHTML('<!doctype html><html><body></body></html>');
globalThis.window=window;globalThis.document=window.document;globalThis.addEventListener=()=>{};globalThis.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
const {handbook}=await import('../dist/office/handbook.js');
assert(handbook.length>=48);
for(const grade of ['10','11','12']){
  const items=handbook.filter(x=>x.grade===grade);assert(items.length>=16,grade);
  for(const item of items){
    assert(item.chapter&&item.title&&item.formula&&item.conditions&&item.units&&item.type&&item.problem&&item.solution);
    assert(item.enTitle&&item.enConditions&&item.enProblem&&item.enSolution);
    assert.doesNotThrow(()=>katex.renderToString(item.formula,{displayMode:true,throwOnError:true}));
    assert(item.formula.includes('\\')||/[A-Za-z]/.test(item.formula));
  }
}
assert(handbook.some(x=>x.scope==='extended')&&handbook.some(x=>x.scope==='core'));
assert(handbook.every(x=>x.enChapter&&x.enTitle&&x.enConditions&&x.enProblem&&x.enSolution));
assert(handbook.some(x=>x.title==='Định luật Ohm'&&x.formula==='I=\\frac{U}{R}'));
assert(handbook.some(x=>x.title==='Phóng xạ'&&x.formula.includes('T_{1/2}')));
const ids=new Set();for(const item of handbook){assert(!ids.has(item.grade+'|'+item.title));ids.add(item.grade+'|'+item.title)}
console.log(`PASS handbook ${handbook.length} entries, at least 16 per grade, formulas, units, conditions, examples and unique topics`);
