import assert from 'node:assert/strict';
import {makeModel, parts, labels, hints, read} from '../dist/l3/heat-lab-model.js';
import {createPracticeSession, parsePracticeSession, serializePracticeSession, exportPracticeCSV} from '../dist/l3/practice-session.js';

const water=makeModel('calorimetry');
const ice=makeModel('phasechange');
const model=mode=>mode==='water'?water:ice;
const expectedParts={
  water:['vessel','tare','water','heater','probe','stir','red','black','outRed','outBlack'],
  ice:['cups','tare','funnels','ice','heater','red','black','outRed','outBlack','align'],
  melt:['vessel','tare','ice','water','heater','probe','stir','red','black','outRed','outBlack']
};
const bilingual=pair=>assert.ok(Array.isArray(pair) && pair.length===2 && pair.every(v=>typeof v==='string' && v.trim()));
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-9, x+' ≠ '+y);
const action=(s,type,data={})=>model(s.mode).apply(s,{type,...data});
function accept(s,type,data) {
  const before=structuredClone(s);
  const {state,message}=action(s,type,data);
  assert.deepEqual(s,before);
  assert.ok(model(s.mode).validate(state),message?.[1]??type);
  return state;
}
function reject(s,type,data) {
  const {state,message}=action(s,type,data);
  assert.equal(state,undefined);
  bilingual(message);
}
function assemble(mode) {
  const m=model(mode);
  let s=accept(m.initial(),'mode',{mode});
  assert.deepEqual(parts(mode),expectedParts[mode]);
  for(const key of expectedParts[mode]) {
    bilingual(labels[key]);
    bilingual(hints(mode,key));
    reject(s,'start');
    const wrong=key==='heater'?'red':'heater';
    assert.deepEqual(action(s,'part',{key:wrong}),{message:hints(mode,key)});
    assert.equal(m.measure(s),null);
    assert.equal(m.canRecord(s),false);
    assert.equal(m.validate({...s,phase:'running'}),false);
    s=accept(s,'part',{key});
  }
  return s;
}
function set(s,params) {
  for(const [key,value] of Object.entries(params)) s=accept(s,'set',{key,value});
  return s;
}

const requested=process.argv.slice(2);
const modes=['water','ice','melt'].filter(mode=>!requested.length||requested.includes(model(mode).id));
assert.ok(modes.length,'Expected calorimetry or phasechange');
if(modes.length===3)assert.notEqual(water.sessionKey,ice.sessionKey);
if(modes.includes('water'))assert.equal(water.initial().mode,'water');
if(modes.includes('ice'))assert.equal(ice.initial().mode,'ice');
const bench=Object.fromEntries(modes.map(mode=>[mode,assemble(mode)]));
for(const s of Object.values(bench)) {
  const m=model(s.mode);
  for(const pair of [m.name,m.task,m.prompt,m.limitations,...m.columns.map(c=>c.label)])bilingual(pair);
  for(const [key,value] of [['mass',0],['mass',201],['power',11],['power',61],['power','48'],['power',NaN],
                            ['duration',119],['duration',960],['duration',125],['time',5],['step',0]]) {
    reject(s,'set',{key,value});
  }
  reject(s,'mode',{mode:s.mode==='water'?'ice':'water'});
  reject(s,'finish');
  for(const bad of [null,{}, {...s,recorded:true}, {...s,newKey:1}, {...s,step:0.1}, {...s,time:-1},
      {...s,phase:'paused'}, {...s,time:0.01,phase:'done'}, {...s,mode:'unknown'}]) {
    assert.equal(m.validate(bad),false);
    assert.equal(m.measure(bad),null);
  }
  const running=accept(s,'start');
  assert.deepEqual(m.restoreState(running),s);
  reject(running,'set',{key:'power',value:36});
  reject(running,'pause',{time:Infinity});
  reject(running,'pause',{time:read(s).end+1});
  reject(running,'mode',{mode:'melt'});
  const tiny=accept(running,'pause',{time:0.001});
  assert.equal(m.canRecord(tiny),false);
  assert.equal(m.measure(tiny),null);
  const paused=accept(running,'pause',{time:120});
  reject(paused,'set',{key:'mass',value:100});
  assert.equal(m.canRecord(paused),s.mode!=='melt');
  const checkpoint=m.afterRecord(paused);
  assert.equal(m.canRecord(checkpoint),false);
  assert.deepEqual(m.measure(checkpoint),m.measure(paused));
  const resume=accept(checkpoint,'start');
  assert.deepEqual(m.restoreState(resume),checkpoint);
  reject(resume,'pause',{time:119});
  assert.equal(m.canRecord(accept(resume,'pause',{time:120.01})),false);
  const done=accept(resume,'finish');
  assert.deepEqual(done,accept(running,'pause',{time:read(s).end}));
  assert.ok(m.canRecord(done));
  assert.deepEqual(accept(done,'reset'),s);
  assert.deepEqual(accept(done,'clear'),accept(m.initial(),'mode',{mode:s.mode}));
  assert.deepEqual(accept(accept(done,'start'),'finish'),done);
  const recorded=m.afterRecord(done);
  assert.equal(m.canRecord(recorded),false);
  assert.deepEqual(m.measure(recorded),m.measure(done));
  const session=createPracticeSession(m);
  const run=session.runs[0];
  run.state=recorded;
  run.notes.prediction='Dự đoán';
  for(const state of [checkpoint,recorded].filter(x=>x.recorded)) {
    run.readings.push({state,values:m.measure(state),recordedAt:'2026-12-01T00:00:00.000Z'});
  }
  const restored=parsePracticeSession(serializePracticeSession(session),m);
  assert.deepEqual(restored,session);
  const csv=exportPracticeCSV(restored,m);
  assert.equal(csv.split('\r\n').length,run.readings.length+1);
  assert.ok(csv.includes('"'+read(done).result+'"'));
  const last=run.readings.at(-1);
  last.values.energyJ+=1;
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),m),/Reading/);
  last.values.energyJ-=1;
  last.state={...recorded,power:47};
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),m),/Reading/);
}

// Independent balances use the actual instrument resolutions. The estimator
// must change with rounded readings instead of returning material constants.
const finish=s=>accept(accept(s,'start'),'finish');
if(bench.water){
  const w=water.measure(finish(bench.water));
  assert.deepEqual(w,{powerW:48,massG:200,timeS:600,energyJ:28800,
    initialC:25,tempC:59.45,deltaK:34.45,specificHeat:4180});
}
if(bench.ice){
  const pair=ice.measure(finish(bench.ice));
  assert.deepEqual(pair,{powerW:48,massG:200,timeS:600,energyJ:28800,
    aG:98.2,bG:12,netMassG:86.2,latentHeat:334107,method:2});
  const bath=ice.measure(finish(bench.melt));
  assert.deepEqual(bath,{powerW:48,massG:50,timeS:347.9,energyJ:16699.2,
    aG:50,bG:0,netMassG:50,latentHeat:333984,method:1});
  assert.deepEqual(Object.keys(pair),Object.keys(bath));
}
for(const {power,mass,duration} of [{power:12,mass:300,duration:120},{power:60,mass:200,duration:900},
                                    {power:39,mass:160,duration:660}]) {
  const params={power,mass,duration}, Q=power*duration;
  if(bench.water){
    const v=water.measure(finish(set(bench.water,params)));
    const dT=Number((Q/(mass*0.001*4180)).toFixed(2));
    near(v.tempC,25+dT);
    assert.equal(v.specificHeat,Math.round(Q*1000/(mass*dT)));
  }
  if(!bench.ice)continue;
  const f=ice.measure(finish(set(bench.ice,params)));
  const background=duration/50, heated=background+Q/334;
  near(f.bG,Number(background.toFixed(1)));
  near(f.aG,Number(heated.toFixed(1)));
  assert.equal(f.latentHeat,Math.round(Q/((f.aG-f.bG)*0.001)));
  assert.ok(Q/(f.aG*0.001)<f.latentHeat);
}
if(bench.melt)for(const {power,mass} of [{power:12,mass:100},{power:60,mass:20}]) {
  const s=set(bench.melt,{power,mass});
  const end=mass*334/power;
  near(read(s).end,end);
  const half=accept(accept(s,'start'),'pause',{time:end/2});
  near(read(half).left,mass/2);
  assert.equal(read(half).temp,0);
  assert.equal(ice.measure(half),null);
  const done=finish(half);
  assert.equal(read(done).left,0);
  near(done.time,end);
  const roundedT=Number(end.toFixed(1));
  const v=ice.measure(done);
  assert.equal(v.timeS,roundedT);
  assert.equal(v.latentHeat,Math.round(roundedT*power*1000/mass));
}
if(bench.melt)reject(bench.melt,'set',{key:'duration',value:120});
for(const mode of ['water','ice']) {
  if(!bench[mode])continue;
  const unsafe=set(bench[mode],{power:60,mass:mode==='water'?100:160,duration:900});
  reject(unsafe,'start');
  assert.equal(model(mode).validate({...unsafe,phase:'running'}),false);
  assert.ok(model(mode).measure(finish(set(unsafe,{duration:120}))));
  assert.ok(model(mode).canRecord(accept(accept(bench[mode],'start'),'pause',{time:1})));
}
if(bench.water){
  const partial=water.measure(accept(accept(bench.water,'start'),'pause',{time:2.55}));
  assert.equal(partial.timeS,Number((2.55).toFixed(1)));
  near(partial.energyJ,48*partial.timeS);
}

// Exhaust the exposed settings. Independent checks against the known heat
// capacity and latent heat apply only at the end of a full, valid trial.
let measured=0, boiling=0, depleted=0;
for(const [mode,min,max] of [['water',100,300],['ice',160,300],['melt',20,100]]) {
  if(!bench[mode])continue;
  const m=model(mode);
  const durations=mode==='melt'?[600]:Array.from({length:14},(_,i)=>120+60*i);
  for(let mass=min;mass<=max;mass+=10)for(let power=12;power<=60;power++)for(const duration of durations) {
    const start=action({...bench[mode],mass,power,duration},'start');
    const reachesBoiling=mode==='water' && power*duration>=75*4.18*mass;
    const runsDry=mode==='ice' && power*duration/334+duration/50>=mass;
    if(reachesBoiling || runsDry) {
      assert.equal(start.state,undefined);
      bilingual(start.message);
      if(reachesBoiling)boiling++;
      else depleted++;
      continue;
    }
    const done=action(start.state,'finish').state;
    assert.ok(m.canRecord(done));
    const values=m.measure(done);
    const estimate=mode==='water'?values.specificHeat/4180:values.latentHeat/334000;
    assert.ok(Math.abs(estimate-1)<.01);
    assert.equal(values.timeS,Number(done.time.toFixed(1)));
    measured++;
  }
}
const expectedBoil=bench.water?332:0,expectedDry=bench.ice?16:0;
const total=(bench.water?21*49*14:0)+(bench.ice?15*49*14+9*49:0);
assert.deepEqual({measured,boiling,depleted},{measured:total-expectedBoil-expectedDry,boiling:expectedBoil,depleted:expectedDry});
console.log('PASS v149 heat lab',modes.join(', '), {measured,boiling,depleted});
