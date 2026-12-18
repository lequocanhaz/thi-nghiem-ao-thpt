import assert from 'node:assert/strict';
import {drag_fallPractice,observatoryPose,observatorySample} from '../dist/l3/motion-observatory-practice.js';

const lab=drag_fallPractice;
const step=(state,action)=>{
  const result=lab.apply(state,action);
  assert.ok(result.state,action);
  assert.equal(lab.validate(result.state),true);
  return result.state;
};
let state=lab.initial();
assert.equal(lab.measure(state),null);
assert.equal(lab.apply(state,{type:'start'}).state,undefined);
for(const key of Object.keys(lab.parts))state=step(state,{type:'fit',key});
assert.equal(lab.apply(state,{type:'start'}).state,undefined);
state=step(state,{type:'zero'});
for(const [mass,drag,time] of [[.2,.1,.1],[.6,.6,1],[1,1.15,2],[2,2.15,5.9],[5,3,10]]){
  let trial=state;
  for(const [key,value] of Object.entries({mass,drag,t:time}))trial=step(trial,{type:'set',key,value});
  trial=step(trial,{type:'start'});
  assert.equal(lab.measure(trial),null);
  const expected=observatorySample('drag_fall',trial.params);
  trial=step(trial,{type:'finish',elapsed:expected.seconds});
  const row=lab.measure(trial);
  const terminal=9.81*mass/drag;
  const velocity=t=>terminal*(1-Math.exp(-drag*t/mass));
  assert.equal(row.terminal,Number(terminal.toFixed(7)));
  assert.equal(row.v,Number(velocity(time).toFixed(7)));
  assert.equal(row.net,Number((9.81*mass-drag*velocity(time)).toFixed(7)));
  assert.ok(row.v<=row.terminal&&row.net>=0);
  assert.ok(observatoryPose('drag_fall',trial.params,.35).position<row.x);
  assert.equal(lab.validateReading(trial,row),true);
}
console.log('PASS drag_fall: five independent terminal-speed, velocity and net-force samples with assembly gates');
