import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {createPracticeClock, inMotion} from '../dist/l3/practice-clock.js';
import {createReplay} from '../dist/l3/practice-replay.js';
import {limits} from '../dist/l3/practice-plot.js';
import {practice as fall, fallDurationS} from '../dist/l3/freefall-practice.js';
import {practice as ohm} from '../dist/l3/ohm-practice.js';

function timeline(){
  let time=0, id=0;
  const calls=new Map();
  function register(callback,delay=16){
    calls.set(++id,{callback,due:time+delay});
    return id;
  }
  const cancel=token=>calls.delete(token);
  const clock=createPracticeClock({performance:{now:()=>time},requestAnimationFrame:register,
    cancelAnimationFrame:cancel, setTimeout:register,clearTimeout:cancel});
  return {clock,pending:()=>calls.size,step(delay){
    const end=time+delay;
    while(calls.size){
      const [token,job]=[...calls].sort((a,b)=>a[1].due-b[1].due)[0];
      if(job.due>end)break;
      calls.delete(token);
      time=job.due;
      job.callback(time);
    }
    time=end;
  }};
}

{
  const {clock,step,pending}=timeline();
  const start=clock.performance.now();
  const frames=[];
  let alarms=0;
  const frame=t=>{frames.push(t);clock.requestAnimationFrame(frame);};
  clock.requestAnimationFrame(frame);
  clock.setTimeout(()=>alarms++,175);
  const interval=clock.setInterval(()=>alarms++,100);
  step(200);
  assert.equal(alarms,0);
  assert.equal(clock.performance.now()-start,100);
  clock.pause(true);
  step(2000);
  assert.equal(pending(),0);
  assert.equal(clock.performance.now()-start,100);
  clock.setSpeed(.125);
  clock.setSpeed(10);
  assert.equal(clock.speed,.125);
  clock.pause(false);
  step(100);
  assert.equal(alarms,1);
  clock.clearInterval(interval);
  clock.hide(true);
  const frozen=frames.at(-1);
  step(6000);
  assert.equal(frozen,frames.at(-1));
  clock.hide(false);
  step(550);
  assert.equal(alarms,2);
  assert.equal(clock.performance.now()-start,181.25);
  assert.ok(frames.every((t,i)=>!i||t>frames[i-1]));
  clock.destroy();
  assert.equal(pending(),0);
}

function setup(practice){
  const {clock,step}=timeline();
  let saved=practice.initial(),cycles=0;
  const journal=[];
  const replay=createReplay({clock,practice,current:()=>saved,apparatus:()=>({}),
    onCycle:()=>cycles++,
    draw(state){
      assert.ok(practice.validate(state));
      if(practice===fall&&state.phase==='falling'){
        clock.setTimeout(()=>send({type:'impact',elapsedS:fallDurationS(1)}),452);
      }
    }});
  function send(action){
    const result=replay.intercept(action);
    if(result!==null)return result;
    const next=practice.apply(saved,action).state;
    assert.ok(practice.validate(next));
    replay.accepted(saved,next,action);
    journal.push(action);
    saved=next;
    return true;
  }
  return {clock,step,replay,send,cycles:()=>cycles,saved:()=>JSON.stringify({saved,journal})};
}

{
  const {clock,step,replay,send,cycles,saved}=setup(fall);
  replay.toggle();
  step(1000);
  send({type:'load'});
  send({type:'release'});
  assert.ok(inMotion(replay.state()));
  send({type:'impact',elapsedS:fallDurationS(1)});
  const snapshot=saved();
  step(700);
  assert.ok(replay.preview);
  assert.equal(replay.state().phase,'falling');
  clock.pause(true);
  step(5000);
  assert.ok(replay.preview);
  clock.pause(false);
  step(900);
  assert.equal(replay.preview,false);
  assert.equal(fall.measure(replay.state()).timeS,.452);
  step(1100);
  assert.ok(cycles()>=3);
  assert.ok(replay.preview);
  replay.stop();
  step(5000);
  assert.equal(saved(),snapshot,'a stale impact must not enter the journal');
  assert.equal(replay.state().phase,'landed');
  replay.destroy();
  clock.destroy();
}
{
  const {clock,step,replay,send,saved}=setup(ohm);
  for(const [lead,terminal] of Object.entries({source:'ammeterP',ammeter:'resistorP',
      return:'sourceN',voltageP:'resistorP',voltageN:'resistorN'}))send({type:'connect',lead,terminal});
  send({type:'switch'});
  assert.ok(ohm.measure(replay.state()));
  const snapshot=saved();
  replay.toggle();
  step(300);
  assert.equal(ohm.measure(replay.state()),null);
  step(3600);
  assert.equal(saved(),snapshot);
  replay.stop();
  assert.ok(ohm.measure(replay.state()));
  replay.toggle();
  step(300);
  send({type:'switch'});
  assert.equal(replay.enabled,false);
  assert.equal(replay.state().closed,false);
  clock.destroy();
}
for(const values of [[],[0],[1e-8,3e-8],[-25,18],[-15,-.05],[1200,5e12]]){
  const [lo,hi]=limits(values), [min,max]=limits(values,true);
  assert.ok(min<lo&&hi<max&&lo<=0&&hi>=0&&lo<hi);
  assert.ok(values.every(value=>lo<=value&&value<=hi));
}
// Stop a projected run during both a timer and a frame-driven release, then
// re-use the same mounted device. Pending work must not leak into a new run.
const devices=[
  ['acoustic-flight','room_reverberation'],['string-laboratory','string_speed'],
  ['interferometer-lab','fringe_visibility'],['oscillator-station','damped'],
  ['molecular-cell','brownian_motion'],['nuclear-station','decay'],
  ['cart-track','uniform'],['ball-flight','horizontal'],['mechanical-events','energy'],
  ['mechanical-events','collision'],['pendulum-catcher','ballistic_pendulum']
];
for(const [file,id] of devices){
  const {document,window}=parseHTML('<html><body><div></div></body></html>');
  window.matchMedia=()=>({matches:false});
  if(!Object.getOwnPropertyDescriptor(window.HTMLSelectElement.prototype,'value').set){
    Object.defineProperty(window.HTMLSelectElement.prototype,'value',{configurable:true,writable:true,value:''});
  }
  const lib=await import('../dist/l3/'+file+'-practice.js');
  const practice=lib[id+'Practice']??lib.practice;
  assert.equal(practice.id,id);
  const {clock,step,pending}=timeline();
  let state=practice.initial(), events=0;
  function dispatch(action){
    events++;
    const applied=practice.apply(state,action);
    assert.ok(applied.state,id+' '+JSON.stringify(action));
    state=applied.state;
    app.paint(state);
    return true;
  }
  const app=practice.mount(document.querySelector('div'),{getState:()=>state,t:p=>p[0],dispatch,labTime:clock});
  for(const [key,value] of Object.entries(state)){
    if(typeof value==='boolean'&&key!=='sampled')state[key]=true;
    if(['parts','fitted','markerSet'].includes(key))for(const part of Object.keys(value))value[part]=true;
  }
  if(id==='uniform')Object.assign(state,{drive:false,surface:false,first:1,second:2,limitS:.05});
  if(id==='fringe_visibility')state.zero=false;
  if(id==='horizontal')state.tray=3;
  if(id==='damped')state.pull=50;
  if(id==='decay'){state.red='';state.black='';}
  if(state.mode==='idle')state.mode='running';
  else state.phase=id==='horizontal'?'flying':id==='fringe_visibility'?'scanning':'running';
  const start=structuredClone(state);
  assert.ok(practice.validate(start),id);
  app.paint(state);
  step(900);
  const progress=app.progress?.();
  if(progress!==undefined)assert.ok(progress>0&&progress<1,id);
  clock.pause(true);
  step(2000);
  assert.equal(app.progress?.(),progress,id);
  state=practice.initial();
  app.paint(state);
  clock.pause(false);
  assert.equal(pending(),0,id+' stale tasks on interruption');
  step(7000);
  assert.equal(events,0,id+' unexpected finish event');
  state=start;
  app.paint(state);
  step(1910);
  if(['uniform','horizontal','collision','energy'].includes(id))assert.equal(events,0,id);
  step(5500);
  assert.equal(events,1,id);
  assert.ok(practice.validate(state));
  if(id==='damped'){
    state=practice.apply(state,{type:'cursor',value:23}).state;
    app.paint(state);
    assert.equal(app.progress(),.23);
  }
  if(id==='brownian_motion')assert.equal(app.progress(),.2);
  app.destroy();
  clock.destroy();
}
console.log('PASS playback clock, hidden tabs, pauses, speed, repeated falls, manual wiring, graph bounds and',devices.length,'interrupted models.');
