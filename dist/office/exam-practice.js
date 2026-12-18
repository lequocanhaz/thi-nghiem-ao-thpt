import {normalizeExam,scoreResponse} from './exam-model.js';
export function createPractice(exam,onTick=()=>{}){
  const data=normalizeExam(exam);let left=data.duration*60,done=false,timer;
  const state={duration:left,questions:data.questions.map(q=>({question:q,response:null,result:null}))};
  const tick=()=>{state.duration=left;onTick(state);if(left<=0)finish()};
  function start(){if(timer)return;timer=setInterval(()=>{if(done)return;left=Math.max(0,left-1);tick()},1000);tick()}
  function finish(){if(done)return;done=true;if(timer)clearInterval(timer);state.results=state.questions.map(x=>x.result=scoreResponse(x.question,x.response));state.score=state.results.reduce((a,x)=>a+x.points,0);state.max=data.questions.reduce((a,x)=>a+x.points,0);onTick(state);return state}
  function answer(index,response){if(done||!state.questions[index])return;state.questions[index].response=response}
  return {state,start,answer,finish,stop:()=>{clearInterval(timer);timer=null}};
}
