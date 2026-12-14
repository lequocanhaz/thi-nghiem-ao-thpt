import assert from 'node:assert/strict';
import {
  standingModel as model, standingSample, standingFrame, slowFactor, upgradeStandingSession
} from '../dist/l3/standing-model.js';
import {standingPractice as legacy} from '../dist/l3/wave-field-practice.js';
import {
  createPracticeSession, createRun, exportPracticeCSV, parsePracticeSession, serializePracticeSession
} from '../dist/l3/practice-session.js';

const close = (actual, expected, tolerance=1e-9) =>
  assert.ok(Math.abs(actual - expected) <= tolerance, actual + ' != ' + expected);
function send(state, action) {
  const result = model.apply(Object.freeze(state), action);
  assert.ok(result.state, JSON.stringify({state, action, result}));
  assert.equal(model.validate(result.state), true);
  return result.state;
}
function reject(state, action) {
  const result = model.apply(state, action);
  assert.ok(!result.state && result.message?.length === 2);
}
const setting = (s,key,value) => send(s, {type:'setting', key, value});
const red = {type:'wire',from:'source-red',to:'driver-red'};
const black = {type:'wire',from:'driver-black',to:'source-black'};
const reverse = lead => ({type:'wire',from:lead.to,to:lead.from});
const connect = s => send(send(s, red), black);
const capture = s => send(send(connect(s), {type:'power'}), {type:'read'});
const first = model.initial();
assert.deepEqual(first, {driver:true,part:true,probe:true,running:false,read:false,
  medium:'string',red:false,black:false,length:100,mode:2,probeX:250});
const wire = capture(first);
assert.deepEqual(model.measure(wire), {
  position:.25,amplitude:1.2,frequency:50,wavelength:1,nodes:3,antinodes:2,length:1,mode:2,speed:50
});
const other = send(wire, {type:'medium',value:'spring'});
assert.deepEqual(other, {...first,medium:'spring',mode:4,probeX:125});
const spring = capture(other);
assert.deepEqual(model.measure(spring), {
  position:.125,amplitude:1.2,frequency:12,wavelength:.5,nodes:5,antinodes:4,length:1,mode:4,speed:6
});
assert.deepEqual(send(spring, {type:'medium',value:'string'}), first);

for (const state of [first,other]) {
  for (const bad of [
    {}, {from:'source-red'}, {to:'driver-black'}, {from:null,to:'driver-red'},
    {from:'source-blue',to:'driver-blue'}, {from:'source-red',to:'source-red'},
    {from:'driver-black',to:'driver-red'}, {from:'source-red',to:'source-black'},
    {from:'driver-red',to:'source-black'}, {from:'source-red',to:'driver-black'}
  ]) reject(state,{type:'wire',...bad});
  assert.equal(model.measure(state), null);
  for (const lead of [red,black]) {
    const colour = lead.from.split('-')[1];
    const partial = send(state,lead);
    assert.deepEqual(partial, {...state,[colour]:true});
    assert.deepEqual(send(partial,reverse(lead)), state);
    for (const open of [state,partial]) {
      const off = standingFrame(open,.125);
      assert.equal(off.cos,0);
      assert.equal(off.amplitude,0);
      for (const wave of [off.u,off.incident,off.reflected]) {
        for (const position of [0,.125,.25,.5,.625,1]) assert.equal(wave(position),0);
      }
      assert.equal(standingSample(open).amplitude,1.2);
      reject(open,{type:'power'});
      reject(open,{type:'read'});
      assert.equal(model.validate({...open,running:true}),false);
      assert.equal(model.measure({...open,running:true,read:true}),null);
    }
    const removed = send(capture(state), reverse(lead));
    assert.deepEqual(removed,{...connect(state),[colour]:false});
    assert.equal(model.measure(removed),null);
    assert.deepEqual(send(removed,lead),connect(state));
    reject(removed,{type:'power'});
    reject(removed,{type:'read'});
    assert.equal(model.validate({...removed,[colour]:1}),false);
    const missing = {...removed};
    delete missing[colour];
    assert.equal(model.validate(missing),false);
  }
  assert.deepEqual(send(send(state,reverse(black)),reverse(red)),connect(state));
  reject(connect(state), {type:'read'});
  for (const part of ['driver','part','probe']) {
    const fit = {type:'fit',part};
    const removed = send(capture(state), fit);
    assert.equal(removed.running, false);
    assert.equal(model.measure(removed), null);
    reject(removed,{type:'power'});
    reject(removed,{type:'read'});
    assert.deepEqual(send(removed,fit), connect(state));
    assert.equal(model.validate({...removed,running:true}), false);
  }
  for (const [key, values] of Object.entries({
    length:[49,201,null,NaN],mode:[0,7,1.5,'1'],probeX:[-1,1001,Infinity,null,'250',333.33333,1000*(1/3)]
  })) {
    for (const value of values) {
      reject(state,{type:'setting',key,value});
      assert.equal(model.validate({...state,[key]:value}),false);
    }
  }
  for (const value of [undefined,'legacy','wire','',null,0,['spring']]) {
    reject(state,{type:'medium',value});
    assert.equal(model.validate({...state,medium:value}),false);
  }
  for (const action of [null,{},[],{type:'fit',part:'faulty'},
    {type:'setting',key:['mode'],value:3},{type:'setting',key:'speed',value:12}]) reject(state,action);
  assert.equal(model.validate({...state,read:true}),false);
  assert.equal(model.validate({...state,extra:true}),false);
  assert.equal(model.measure(send(capture(state),{type:'power'})), null);
}

let cases = 0;
for (const [initial, speed] of [[first,50],[other,6]]) {
  for (const cm of [50,77,100,153,200]) for (let n=1;n<=6;n++) {
    const base = setting(setting(capture(initial),'mode',n),'length',cm);
    const L = cm/100, period = 2*L/(speed*n);
    for (const offset of [0,1,125,250,333,500,750,888,999,1000]) {
      const fraction = offset/1000;
      const moved = setting(base,'probeX',offset);
      assert.equal(model.measure(moved),null);
      const read = send(moved,{type:'read'});
      const values = model.measure(read);
      close(values.speed,speed);
      close(values.frequency,1/period,5.1e-8);
      close(values.wavelength,period*speed,5.1e-8);
      close(values.position,fraction*L);
      close(values.amplitude,1.2*Math.abs(Math.sin(n*Math.PI*fraction)),5.1e-8);
      assert.equal(values.nodes,n+1);
      assert.equal(values.antinodes,n);
      assert.equal(model.validateReading(read,values),true);
      assert.deepEqual(model.measure(send(read,{type:'read'})),values);
      for (const cycle of [0,.125,.25,.5,1]) {
        const sample = standingSample(read,cycle*period);
        const frame = standingFrame(read,cycle);
        // Independent sum of oppositely travelling waves, 0.6 cm each.
        const phase = Math.PI*n*fraction, time = 2*Math.PI*cycle;
        close(frame.fraction,fraction);
        close(frame.incident(fraction),.6*Math.sin(phase+time));
        close(frame.reflected(fraction),.6*Math.sin(phase-time));
        close(frame.u(fraction),frame.incident(fraction)+frame.reflected(fraction));
        close(frame.u(fraction),sample.u(fraction));
        close(frame.amplitude,values.amplitude,5.1e-8);
        close(frame.cos,sample.cos);
        close(frame.incident(0),-frame.reflected(0));
        close(frame.incident(1),-frame.reflected(1));
        close(sample.u(fraction),.6*(Math.sin(phase+time)+Math.sin(phase-time)));
        close(sample.amplitude,values.amplitude,5.1e-8);
        close(sample.cos,Math.cos(time));
        for (let i=0;i<=n;i++) close(sample.u(i/n),0);
        for (let i=0;i<n;i++) close(sample.u((i+.5)/n),(-1)**i*1.2*Math.cos(time));
        if (initial.medium === 'spring') assert.ok(sample.peak*n*Math.PI/cm < .5);
      }
      cases++;
    }
  }
}

const recordedAt = '2026-12-14T00:00:00.000Z';
const old = {...legacy.initial(),driver:true,part:true,probe:true,running:true,read:true,
  length:137,mode:3,probeX:297};
const oldRow = {recordedAt,state:old,values:legacy.measure(old)};
assert.deepEqual(model.measure(old),{...oldRow.values,speed:1.2});
assert.equal(standingSample(old).speed,1.2);
reject(old,red);
reject(old,black);
assert.deepEqual(send(old,{type:'medium',value:'string'}),first);
assert.deepEqual(send(send(send(old,{type:'power'}),{type:'power'}),{type:'read'}),old);
assert.equal(Object.hasOwn(setting(old,'length',110),'medium'),false);
const session = createPracticeSession(legacy);
session.runs[0].state=old;
session.runs[0].notes.analysis='Dữ liệu cũ';
session.runs[0].readings.push(oldRow);
const migrated = upgradeStandingSession(structuredClone(session));
assert.deepEqual(migrated.runs[0].readings[0],{...oldRow,values:{...oldRow.values,speed:1.2}});
const parse = s => parsePracticeSession(serializePracticeSession(s),model);
assert.deepEqual(parse(session), migrated);
assert.deepEqual(parse(migrated), migrated);
assert.equal(Object.hasOwn(oldRow.values,'speed'),false);
const row = state => ({state,recordedAt,values:model.measure(state)});

let snapped = 0;
for (const [powered, factor] of [[wire,1/100],[spring,1/12],[old,1/3]]) {
  const archive = createPracticeSession(model);
  const stopped = send(powered,{type:'power'});
  assert.equal(standingFrame(stopped,.75).amplitude,0);
  assert.equal(standingFrame(stopped).u(.125),0);
  for (let n=1;n<=6;n++) {
    const state = setting(powered,'mode',n);
    assert.equal(slowFactor(state),factor);
    // At fixed length, doubling n doubles the number of cycles per screen second.
    const f = standingSample(state).frequency;
    const screenSeconds = 1 / (4 * f * factor);
    close(standingFrame(state,screenSeconds * f * slowFactor(state)).cos,0);
    if (n <= 3) {
      const next = setting(state,'mode',2*n);
      const cycles = screenSeconds * standingSample(next).frequency * slowFactor(next);
      close(standingFrame(next,cycles).cos,-1);
    }
    for (let i=0;i<=2*n;i++) {
      const fraction = i/(2*n), probeX = 1000*fraction;
      const atStop = setting(state,'probeX',probeX);
      const reading = send(atStop,{type:'read'});
      const frame = standingFrame(reading,.125);
      assert.equal(frame.fraction,fraction);
      assert.equal(standingSample(reading).fraction,fraction);
      assert.equal(reading.probeX,probeX);
      assert.equal(frame.amplitude,i%2 ? 1.2 : 0);
      assert.equal(model.measure(reading).amplitude,frame.amplitude);
      close(model.measure(reading).position,state.length/100*fraction,5.1e-8);
      archive.runs[0].readings.push(row(reading));
      if (!Number.isInteger(probeX)) {
        reject(state,{type:'setting',key:'probeX',value:probeX+1e-9});
        assert.equal(model.validate({...atStop,probeX:probeX-1e-9}),false);
        assert.equal(setting(reading,'length',92).probeX,probeX);
        assert.equal(send(reading,{type:'power'}).probeX,probeX);
        assert.equal(setting(reading,'probeX',333).probeX,333);
        assert.equal(setting(reading,'mode',2).probeX,Math.round(probeX));
        assert.equal(setting(reading,'mode',6).probeX,probeX);
      }
      snapped++;
    }
  }
  const thirds = setting(powered,'mode',3);
  const needle = setting(thirds,'probeX',1000*(1/3));
  assert.equal(setting(needle,'mode',6).probeX,needle.probeX);
  assert.equal(setting(setting(needle,'mode',6),'mode',3).probeX,needle.probeX);
  assert.equal(standingSample(needle).amplitude,0);
  assert.ok(standingSample(setting(needle,'probeX',333)).amplitude > 0);
  archive.runs[0].state = needle;
  assert.deepEqual(parse(archive),archive);
}
migrated.runs[0].readings.push(row(spring));
migrated.runs.push({...createRun(model),state:wire,readings:[row(wire)]});
assert.deepEqual(parse(migrated),migrated);
const csv = exportPracticeCSV(migrated,model).split('\r\n');
assert.deepEqual(csv.map(line=>line.split(',').at(-1)),['"speed (m/s)"','"1.2"','"6"','"50"']);
for (const change of [
  r => {r.values.amplitude+=.01;}, r => {r.values.frequency+=.01;},
  r => {r.state.read=false;}, r => {r.state.length++;},
  r => {r.values.speed=50;}, r => {r.state.medium='string';},
  r => {r.state.medium=null;}, r => {r.values.extra=1;}
]) {
  const broken=structuredClone(session);
  change(broken.runs[0].readings[0]);
  assert.throws(()=>parse(broken));
}
for (const change of [
  r => {delete r.values.speed;}, r => {r.values.speed=1.2;},
  r => {r.state.medium='string';}, r => {delete r.state.medium;},
  r => {r.state.red=false;}, r => {r.state.black=false;}, r => {delete r.state.red;},
  r => {r.values.position+=.01;}, r => {r.values.wavelength+=.01;}
]) {
  const broken=structuredClone(migrated);
  change(broken.runs[0].readings[1]);
  assert.throws(()=>parse(broken));
}
const swept = createPracticeSession(model);
for (const [powered,v] of [[wire,50],[spring,6]]) {
  for (const frequency of [0,1001,1.5,'60',NaN,Infinity,null]) {
    reject(powered,{type:'setting',key:'frequency',value:frequency});
    assert.equal(model.validate({...powered,frequency}),false);
  }
  for (const hz of [1,12,50,999,1000]) {
    const tuned = setting(powered,'frequency',hz);
    assert.equal(tuned.frequency,hz);
    assert.equal(model.measure(tuned),null);
    assert.equal(Object.hasOwn(setting(tuned,'mode',powered.mode),'frequency'),false);
    if (hz===1000) assert.ok(slowFactor(tuned)>0 && hz*slowFactor(tuned)<=2);
    for (const cm of [50,100,200]) {
      const state = send(setting(tuned,'length',cm),{type:'read'});
      const a = standingSample(state), values = model.measure(state);
      const lambda = v/hz, q = cm*hz/(50*v), peak = Math.min(1.2,24*lambda/Math.PI);
      close(a.halfWaves,q);
      close(a.mode,q);
      close(a.peak,peak);
      close(a.u(0),0);
      close(a.u(1),peak*Math.sin(Math.PI*q));
      assert.ok(a.plotSpan>0 && a.plotStart>=0 && a.plotStart+a.plotSpan<=1+1e-9);
      assert.ok(a.fraction>=a.plotStart-1e-9 && a.fraction<=a.plotStart+a.plotSpan+1e-9);
      close(values.frequency,hz);
      close(values.mode,q,5.1e-8);
      close(values.wavelength,lambda,5.1e-8);
      close(values.amplitude,peak*Math.abs(Math.sin(Math.PI*q*state.probeX/1000)),5.1e-8);
      assert.equal(values.nodes,1+Math.floor(q));
      assert.equal(values.antinodes,Math.floor(q+.5));
      swept.runs[0].state=state;
      swept.runs[0].readings.push(row(state));
    }
  }
}
assert.deepEqual(parse(swept),swept);
console.log('PASS standing: '+cases+' string/spring configurations, '+snapped+' exact stops, '+swept.runs[0].readings.length+' drives from 1 to 1000 Hz, travelling waves, clock scaling, strain bounds, two-wire circuits, guard and legacy session checks.');
