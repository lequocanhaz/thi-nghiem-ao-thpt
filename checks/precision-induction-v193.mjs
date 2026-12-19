import assert from 'node:assert/strict';
import {testing,fit,set,close} from './precision-support.mjs';
import {inductionPractice as m,duration,limitMs,peak,signalAt} from '../dist/l3/precision-induction.js';
import {inductionPractice as old} from '../dist/l3/magnetic-station-practice.js';
import {createPracticeSession,parsePracticeSession} from '../dist/l3/practice-session.js';

const {initial,change,reject,notebook,catalog}=testing(m);
const wire=(lead,post)=>({type:'wire',lead,post});
const red=post=>wire('red',post),black=post=>wire('black',post);
reject(initial,'read','start',fit('coil'),fit('magnet'),black('A'),set('heightCm',7),set('heightCm',31),set('turns',600));
const deck=change(initial,fit('tube'),fit('coil'),fit('magnet'));
reject(deck,'start',fit('tube'),fit('coil'),'finish','read');
reject(change(deck,red('B'),black('B')),'start');
const drop=change(deck,red('A'),black('B'),'start');
reject(drop,'read','start','flip',set('heightCm',18),fit('coil'),black(null));
assert.equal(m.measure(drop),null);
assert.equal(change(drop,'stop').phase,'idle');
const complete=change(drop,'finish');
assert.equal(complete.sampleMs,211);
assert.equal(peak(complete,false),193);
assert.equal(m.measure(complete),null);
reject(complete,set('cursor',-1),set('cursor',248));
const entry=change(complete,set('cursor',193),'read'),exit=change(complete,'read');
assert.ok(m.measure(entry).emfV<0);
assert.equal(m.measure(exit).emfV,1.14);
assert.equal(m.measure(change(exit,'flip')),null);
assert.equal(m.measure(change(exit,'start','finish','read')).emfV,1.14);
let n=0;
for(let h=8;h<=30;h++)for(const turns of [300,500,700])for(const pole of [1,-1])for(const reverse of [false,true]){
  const wired=change(deck,red(reverse?'B':'A'),black(reverse?'A':'B'),set('heightCm',h),set('turns',turns));
  const state=change(pole===1?wired:change(wired,'flip'),'start','finish');
  const distance=t=>4.905*t*t-h/100;
  const flux=t=>pole*45e-6*Math.pow(.035/Math.hypot(.035,distance(t)),3);
  // Independent centred difference of flux, rather than the analytic derivative in the rig.
  const voltage=t=>(reverse?1:-1)*turns*(flux(t+1e-7)-flux(t-1e-7))/(2e-7);
  close(distance(duration(state)),.1);
  assert.equal(limitMs(state),Math.floor(1000*Math.sqrt((h/100+.1)/4.905)));
  close(signalAt(state,Math.sqrt(h/490.5)).emf,0);
  for(const after of [false,true]){
    const ms=peak(state,after);
    const before=change(state,set('cursor',ms)),row=m.measure(change(before,'read'));
    assert.ok((row.positionCm>0)===after);
    close(signalAt(state,ms/1000).emf,voltage(ms/1000),2e-8);
    close(row.emfV,voltage(ms/1000),.00050001);
    close(row.fluxMicroWb,flux(ms/1000)*1e6,.0050001);
    close(row.speed,9.81*ms/1000,.00050001);
    assert.ok(Math.abs(voltage(ms/1000))<3);
    for(const side of [-1,1])assert.ok(Math.abs(voltage(ms/1000))>=Math.abs(voltage((ms+side)/1000)));
    n++;
  }
}
notebook(entry,exit);
catalog('thả nam châm','nam cham roi','Faraday','magnet drop','Lenz');
assert.equal(m.sessionKey,'quanh-practice-induction-drop-v1');
const legacy=JSON.stringify(createPracticeSession(old));
assert.throws(()=>parsePracticeSession(legacy,m),TypeError);
assert.doesNotThrow(()=>parsePracticeSession(legacy,old));
console.log('PASS induction · '+n+' independently differentiated pulse peaks, polarity, stop, repeat, separate notebooks, search');

// Queued replay must not override a live pointer edit.
{
  const {createReplay}=await import('../dist/l3/practice-replay.js');
  let busy=true,callback,preview;
  const clock={clearTimeout(){},setTimeout(f){callback=f;return 1;},speed:.5,setPreview(){}};
  const replay=createReplay({practice:m,clock,current:()=>exit,apparatus:()=>({isBusy:()=>busy}),
    draw:s=>{preview=s;},onCycle(){}});
  replay.accepted({...drop,phase:'idle'},drop,{type:'start'});
  replay.accepted(drop,complete,{type:'finish'});
  replay.toggle();callback();
  assert.equal(replay.preview,false);
  assert.equal(preview,undefined);
  busy=false;callback();
  assert.equal(replay.preview,true);assert.equal(preview.phase,'running');
  replay.stop();assert.deepEqual(preview,exit);
  replay.destroy();
}
