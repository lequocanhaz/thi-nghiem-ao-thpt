import assert from 'node:assert/strict';
import {practice as rc} from '../dist/l3/capacitor-practice.js';
import {indicator} from '../dist/l3/capacitor-model.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-11,`${a} != ${b}`);
const act=(state,type,params={})=>{
  const result=rc.apply(state,{type,...params});
  assert.ok(rc.validate(result.state),JSON.stringify(result));
  return result.state;
};
const flip=(state,mode)=>act(state,'switch',{mode});
const wire=(state,lead,terminal)=>act(state,'connect',{lead,terminal});
const at=(state,quarters,turns=0)=>act(state,'time',{quarters,turns});
let ready=rc.initial();
for(const part of ['selector','resistor','capacitor','meter'])ready=act(ready,'fit',{part});
for(const [key,socket] of [['orange','common'],['blue','positive'],['probe','positive']])
  ready=wire(ready,key,socket);
const held=flip(at(flip(ready,'charge'),4),'off');
const u=6*(1-Math.exp(-1));
near(held.startV,u);
assert.equal(indicator(.999e-6).level,0);
assert.ok(indicator(.000001).level>0);
assert.ok(indicator(.0101).level>indicator(.0099).level);
assert.ok(!rc.validate({...held,links:{...held.links,red:undefined}}));
const {black,...partial}=held.links;
assert.ok(!rc.validate({...held,links:partial}));
for(const [lead,terminal] of [['probe','anode'],['black','positive'],['orange','cathode'],['red','common']])
  assert.ok(!rc.apply(held,{type:'connect',lead,terminal}).state);
for(const red of [null,'anode','cathode','ground']){
  for(const black of [null,'anode','cathode']){
    const state=wire(wire(held,'red',red),'black',black);
    const result=rc.apply(state,{type:'switch',mode:'discharge'});
    const series=red==='anode'&&black==='cathode';
    const charging=flip(state,'charge');
    assert.equal(rc.preview(charging).ledA,0);
    if(!series&&red!=='ground'){
      assert.ok(!result.state&&result.message);
      for(const turns of [1,2,10])assert.ok(!rc.apply(charging,{type:'time',turns,quarters:0}).state);
      continue;
    }
    const start=result.state;
    near(rc.preview(start).uc,u);
    assert.ok(!rc.apply(start,{type:'connect',lead:'red',terminal:null}).state);
    const sample=at(start,4);
    const v=series?1.9+(u-1.9)/Math.E:u/Math.E;
    near(rc.preview(sample).uc,v);
    near(rc.preview(sample).ledA,series?(u-1.9)/2000/Math.E:0);
    assert.equal(rc.measure(sample).mode,series?-2:-1);
    const session=createPracticeSession(rc);
    session.runs[0].state=sample;
    session.runs[0].readings=[{recordedAt:'2026-12-16T12:00:00.000Z',state:sample,values:rc.measure(sample)}];
    assert.deepEqual(parsePracticeSession(serializePracticeSession(session),rc),session);
  }
}
const lamp=wire(wire(held,'red','anode'),'black','cathode');
const reverse=flip(act(lamp,'setting',{key:'supplyV',value:1}),'charge');
assert.ok(rc.preview(reverse).current<0);
assert.equal(rc.preview(reverse).ledA,0);
let samples=0;
for(const startV of [0,1,1.9,1.91,3.8,6,12]){
  for(const resistanceOhm of [1000,2000,10000])for(const capacitanceUf of [100,1000,2000]){
    const state=flip({...lamp,startV,resistanceOhm,capacitanceUf},'discharge');
    const tau=resistanceOhm*capacitanceUf*1e-6;
    let last=Infinity;
    for(let q=0;q<=40;q++){
      const time=q*tau/4;
      const expectedI=Math.max(0,startV-1.9)/resistanceOhm*Math.exp(-time/tau);
      const m=rc.preview(at(state,q));
      near(m.time,time);
      near(m.ledA,expectedI);
      near(m.current,-expectedI);
      near(m.uc,startV<=1.9?startV:1.9+expectedI*resistanceOhm);
      const {level}=indicator(m.ledA);
      assert.ok(level<=last&&level>=0);
      last=level;
      samples++;
    }
  }
}
for(const supplyV of [1,2,6,12])for(const turns of [1,2,5,120,501]){
  let charging=true,uc=0;
  const state=flip({...lamp,startV:0,supplyV},'charge');
  for(let i=0;i<turns;i++){
    const target=charging?supplyV:Math.min(uc,1.9);
    uc=target+(uc-target)*Math.exp(-5);
    charging=!charging;
  }
  const next=at(state,0,turns);
  near(next.startV,uc);
  assert.equal(next.switchMode,charging?'charge':'discharge');
}
console.log('PASS capacitor v159: hand-wired LED, reversal, R jumper, notebook, cycles and '+samples+' diode samples');
