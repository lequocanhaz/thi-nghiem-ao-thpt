import assert from 'node:assert/strict';
import {ammeter_shuntPractice as ammeter,voltmeter_designPractice as voltmeter} from '../dist/l3/galvanometer-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const apply=(practice,state,type,details={})=>practice.apply(state,{type,...details});
function accept(practice,state,type,details) {
  const result=apply(practice,state,type,details);
  assert.ok(result.state,result.message?.[1]);
  assert.ok(practice.validate(result.state));
  return result.state;
}
function reject(practice,state,type,message,details) {
  const result=apply(practice,state,type,details);
  assert.equal(result.state,undefined);
  assert.match(result.message[1],message);
}
const setting=(practice,state,key,value)=>accept(practice,state,'setting',{key,value});
const connect=(practice,state,connections)=>connections.reduce((s,[from,to])=>accept(practice,s,'wire',{from,to}),state);
const level=(practice,state,value)=>accept(practice,state,'level',{value});
const series=[['P','RA'],['RB','G+'],['G−','N']];
const parallel=[['P','G+'],['N','G−'],['P','RA'],['N','RB']];
const short=[['P','N']];
const close=(actual,expected,tolerance=1e-7)=>assert.ok(Math.abs(actual-expected)<=tolerance,actual+' ≠ '+expected);

for (const [practice,wires,other] of [[voltmeter,series,parallel],[ammeter,parallel,series]]) {
  const empty=practice.initial();
  assert.equal(practice.measure(empty),null);
  reject(practice,empty,'verify',/Switch on/);
  reject(practice,empty,'power',/open/);
  reject(practice,connect(practice,empty,short),'power',/shorted/);
  reject(practice,connect(practice,empty,other),'power',/Wire the resistor/);
  const reversed=wires.map(wire=>wire.map(post=>post==='G+'?'G−':post==='G−'?'G+':post));
  reject(practice,connect(practice,empty,reversed),'power',/positive post/);
  const live=accept(practice,connect(practice,empty,wires),'power');
  reject(practice,live,'wire',/Switch off/,{from:'P',to:'N'});
  reject(practice,live,'verify',/100%/);
  reject(practice,level(practice,live,100),'verify',/over range/);
  assert.equal(practice.measure({...live,verified:true}),null);
}

const posts=['P','N','G+','G−','RA','RB'];
const edges=posts.flatMap((first,i)=>posts.slice(i+1).map(second=>[first,second]));
const key=([a,b])=>[a,b].sort().join(':');
const exact=(wires,expected)=>{
  const present=new Set(wires.map(key));
  return present.size===expected.length && expected.every(wire=>present.has(key(wire)));
};
const parallelOn=(wires,left,right)=>{
  const side=post=>left.includes(post)?0:right.includes(post)?1:-1;
  return wires.every(([a,b])=>side(a)===side(b)) &&
    [0,1].every(which=>wires.filter(([a])=>side(a)===which).length>=2);
};
let seriesCount=0, parallelCount=0;
for (let mask=0;mask<2**edges.length;mask++) {
  const wires=edges.filter((_,i)=>mask & (1<<i));
  const expectSeries=exact(wires,series) || exact(wires,[['P','RB'],['RA','G+'],['G−','N']]) ||
    exact(wires,[['P','G+'],['G−','RA'],['RB','N']]) || exact(wires,[['P','G+'],['G−','RB'],['RA','N']]);
  const expectParallel=parallelOn(wires,['P','G+','RA'],['N','G−','RB']) ||
    parallelOn(wires,['P','G+','RB'],['N','G−','RA']);
  const seriesPower=Boolean(apply(voltmeter,{...voltmeter.initial(),wires},'power').state);
  const parallelPower=Boolean(apply(ammeter,{...ammeter.initial(),wires},'power').state);
  assert.equal(seriesPower,expectSeries);
  assert.equal(parallelPower,expectParallel);
  seriesCount+=Number(seriesPower);
  parallelCount+=Number(parallelPower);
}
assert.equal(seriesCount,4);
assert.equal(parallelCount,32);

let invalid=connect(voltmeter,voltmeter.initial(),series);
invalid=setting(voltmeter,setting(voltmeter,setting(voltmeter,invalid,'target',.1),'coilMa',10),'coilOhm',1000);
reject(voltmeter,invalid,'power',/below the galvanometer/);
assert.equal(voltmeter.measure(invalid),null);
const exactBoundary=setting(voltmeter,setting(voltmeter,invalid,'target',10),'resistorOhm',0);
const fitted=setting(ammeter,connect(ammeter,ammeter.initial(),parallel),'resistorOhm',0);
reject(ammeter,fitted,'power',/0 Ω/);

function verify(practice,state) {
  state=level(practice,accept(practice,state,'power'),100);
  assert.equal(practice.measure(state),null);
  state=accept(practice,state,'verify');
  const values=practice.measure(state);
  assert.ok(values);
  assert.ok(practice.validateReading(state,values));
  assert.equal(practice.validateReading(state,{...values,coilMa:values.coilMa+.01}),false);
  assert.equal(practice.measure(level(practice,state,95)),null);
  return {state,values};
}
assert.equal(verify(voltmeter,exactBoundary).values.inputOhm,1000);
const under=setting(voltmeter,connect(voltmeter,voltmeter.initial(),series),'resistorOhm',10000);
reject(voltmeter,level(voltmeter,accept(voltmeter,under,'power'),100),'verify',/short of full scale/);

for (const [practice,settingsSet] of [
  [voltmeter,{targets:[.1,.2,1,10,25,150],coilCurrents:[.05,.1,1,10],coilResistances:[5,100,500,1000]}],
  [ammeter,{targets:[.01,.02,.1,.5,1,10],coilCurrents:[.5,1,1.5,2],coilResistances:[5,100,500,1000]}]
]) {
  let samples=0;
  const session=createPracticeSession(practice);
  for (const target of settingsSet.targets) for (const coilMa of settingsSet.coilCurrents) for (const coilOhm of settingsSet.coilResistances) {
    const ig=coilMa/1000;
    const voltage=practice===voltmeter;
    if (voltage && target+1e-12<ig*coilOhm) continue;
    let state=connect(practice,practice.initial(),voltage?series:parallel);
    state=setting(practice,setting(practice,setting(practice,state,'target',target),'coilMa',coilMa),'coilOhm',coilOhm);
    const resistorOhm=voltage?Math.max(0,(target-ig*coilOhm)/ig):(ig*coilOhm)/(target-ig);
    state=setting(practice,state,'resistorOhm',resistorOhm);
    const result=verify(practice,state);
    close(result.values.coilMa,coilMa);
    if (voltage) {
      close(result.values.inputOhm,target/ig);
      close(result.values.powerMw,target*coilMa);
    } else {
      close(result.values.shuntA,target-ig);
      close(result.values.burdenV,ig*coilOhm);
      close(result.values.shuntPowerW,(target-ig)*ig*coilOhm);
    }
    if (!samples) {
      const row={recordedAt:'2026-12-02T00:00:00.000Z',values:result.values,state:result.state};
      session.runs[0].state=result.state;
      session.runs[0].readings.push(row);
      const restored=parsePracticeSession(serializePracticeSession(session),practice);
      assert.deepEqual(restored.runs[0].readings,[row]);
      assert.match(exportPracticeCSV(restored,practice),/resistorOhm \(Ω\)/);
    }
    samples++;
  }
  console.log('PASS',practice.id,samples,'independent calibrations and 32768 possible wire layouts');
}
