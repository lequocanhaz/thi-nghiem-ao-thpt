import assert from 'node:assert/strict';
import {practice as p,simulate} from '../dist/l3/newton-tube-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';
import {inMotion} from '../dist/l3/practice-clock.js';
import {createReplay} from '../dist/l3/practice-replay.js';

const setting = (key,value) => ({type:'setting',key,value});
const attach = part => ({type:'attach',part});
const finish = elapsedS => ({type:'finish',elapsedS});
const release = {type:'release'};
const reset = {type:'reset'};
const dismantle = {type:'disassemble'};
function accept(s,action) {
  const next = p.apply(Object.freeze(s),action).state;
  assert.ok(p.validate(next),JSON.stringify({s,action,next}));
  return next;
}
function reject(s,action) {
  const result = p.apply(Object.freeze(s),action);
  assert.equal(result.state,undefined);
  assert.ok(result.message.length === 2 && result.message.every(Boolean));
}
const initial = p.initial();
assert.equal(p.id,'freefall');
assert.equal(p.sessionKey,'quanh-practice-freefall-tube-v1');
assert.deepEqual(initial,{heightCm:100,stage:0,vacuum:false,phase:'ready',pair:'balls'});
assert.equal(p.validate(null),false);
assert.equal(p.validate([]),false);
for (const [key,value] of [['heightCm',19],['heightCm',201],['heightCm',104],['heightCm',NaN],['heightCm','55'],
  ['stage',-1],['stage',6],['stage',1.2],['phase','landed'],['pair','other'],['vacuum',1],['extra',0]]) {
  const bad = {...initial,[key]:value};
  assert.equal(p.validate(bad),false);
  assert.equal(p.measure(bad),null);
  reject(bad,reset);
}

const parts = ['tube','heavy','light','lid','hose'];
let ready = initial;
for (const [stage,part] of parts.entries()) {
  assert.equal(ready.stage,stage);
  assert.equal(p.measure(ready),null);
  for (const action of [release,setting('vacuum',true),finish(1),...parts.filter(k=>k!==part).map(attach)])
    reject(ready,action);
  for (const patch of [{phase:'done'},{phase:'falling'},{vacuum:true}])
    assert.equal(p.validate({...ready,...patch}),false);
  ready = accept(ready,attach(part));
}
for (const [key,value] of [['heightCm',19],['heightCm',205],['heightCm',20.5],['heightCm',NaN],
  ['pair','unknown'],['stage',5],['vacuum','true'],['phase','done']]) reject(ready,setting(key,value));
reject(ready,attach('hose'));
assert.equal(p.measure(ready),null);
const falling = accept(ready,release);
assert.ok(inMotion(falling));
assert.equal(p.measure(falling),null);
const air = simulate(falling);
for (const action of [release,dismantle,setting('vacuum',true),setting('heightCm',80),setting('pair','feather'),
  ...[NaN,Infinity,null,-.1,.2,air.heavyTime,air.duration+.01].map(finish)]) reject(falling,action);
assert.deepEqual(accept(falling,reset),ready);
const landed = accept(falling,finish(air.duration));
assert.ok(!inMotion(landed));
reject(landed,finish(air.duration));
assert.deepEqual(p.measure(landed),{
  timeSquaredS2:.204304,heightM:1,timeS:.452,lightTimeS:.518,deltaS:.066,massHeavyG:111,massLightG:.3,pressureKPa:101.3
});
assert.deepEqual(accept(accept(landed,release),finish(air.duration)),landed);
assert.deepEqual(accept(landed,reset),ready);
assert.equal(p.measure(accept(landed,setting('heightCm',95))),null);
const evacuated = accept(landed,setting('vacuum',true));
assert.equal(p.measure(evacuated),null);
const vacuumDone = accept(accept(evacuated,release),finish(Math.sqrt(2/9.81)));
assert.deepEqual(p.measure(vacuumDone),{...p.measure(landed),lightTimeS:.452,deltaS:0,pressureKPa:0});
assert.deepEqual(accept(vacuumDone,setting('vacuum',false)),ready);
const open = accept(vacuumDone,setting('pair','feather'));
assert.deepEqual(open,{...initial,pair:'feather',stage:2});
reject(open,release);
const reloaded = parts.slice(2).reduce((s,part)=>accept(s,attach(part)),open);
const featherDone = accept(accept(reloaded,release),finish(simulate(reloaded).duration));
assert.equal(p.measure(featherDone).lightTimeS,1.270);
assert.deepEqual(accept(featherDone,dismantle),initial);

// Independent reference: integrate the force balance by midpoint steps.
// Never use the analytical distance or terminal speed to predict impact.
function integrate(mass,height,at) {
  const sheet = mass === .0001;
  const area = sheet ? .002 : Math.PI*.03**2/4;
  const displaced = sheet ? 0 : 1.2*Math.PI*.03**3/6;
  const drag = .6*area*(sheet ? 1.2 : .47);
  const accel = v => ((mass-displaced)*9.81 - drag*v*v) / mass;
  const dt = 1/10000;
  let speed = 0, y = height;
  for (let i = 0; i < 30000; i++) {
    if (i % 1000 === 0) assert.ok(Math.abs(y-at(i*dt)) < 1e-7);
    const mid = speed+accel(speed)*dt/2;
    if (y <= dt*mid) return i*dt+y/mid;
    y -= dt*mid;
    speed += accel(mid)*dt;
  }
  assert.fail('No contact within 3 s');
}

let trials = 0;
for (const cm of Array.from({length:37},(_,i)=>20+i*5)) {
  const h = cm/100;
  for (const bench of [ready,reloaded]) {
    for (const vacuum of [false,true]) {
      const start = accept(accept(bench,setting('heightCm',cm)),setting('vacuum',vacuum));
      const plan = simulate(start);
      assert.deepEqual(plan.at(-1),{heavyM:h,lightM:h});
      assert.deepEqual(plan.at(plan.duration),{heavyM:0,lightM:0});
      assert.deepEqual(plan.at(plan.duration+5),{heavyM:0,lightM:0});
      if (vacuum) {
        const speed = Math.sqrt(2*9.81*h);
        assert.ok(Math.abs(plan.duration-2*h/speed)<1e-12);
        assert.equal(plan.lightTime,plan.heavyTime);
        for (let n = 0; n <= 10; n++) {
          const {heavyM,lightM} = plan.at(plan.duration*n/10);
          assert.equal(heavyM,lightM);
          assert.ok(Math.abs(heavyM-h*(1-n*n/100))<1e-12);
        }
      } else {
        const heavy = integrate(.111,h,t=>plan.at(t).heavyM);
        const light = integrate(bench.pair === 'balls' ? .0003 : .0001,h,t=>plan.at(t).lightM);
        assert.ok(Math.abs(plan.heavyTime-heavy)<1e-7);
        assert.ok(Math.abs(plan.lightTime-light)<1e-7);
        assert.ok(plan.lightTime>plan.heavyTime);
        assert.equal(plan.at(plan.heavyTime).heavyM,0);
        assert.ok(plan.at(plan.heavyTime).lightM>0);
      }
      const done = accept(accept(start,release),finish(plan.duration));
      const row = p.measure(done);
      assert.equal(row.deltaS,Number((row.lightTimeS-row.timeS).toFixed(3)));
      assert.equal(row.timeSquaredS2,Number((row.timeS**2).toFixed(6)));
      assert.equal(row.massLightG,bench.pair === 'balls' ? .3 : .1);
      assert.equal(row.pressureKPa,vacuum ? 0 : 101.3);
      assert.deepEqual(accept(accept(done,release),finish(plan.duration)),done);
      trials++;
    }
  }
}

const session = createPracticeSession(p), run = session.runs[0];
run.state = landed;
run.readings = [landed,vacuumDone,featherDone].map(state=>({state,values:p.measure(state),recordedAt:'2026-01-02T03:04:05.000Z'}));
const saved = serializePracticeSession(session);
assert.deepEqual(parsePracticeSession(saved,p),session);
const csv = exportPracticeCSV(session,p);
assert.equal(csv.split('\r\n').length,4);
for (const {key,unit} of p.columns) {
  assert.ok(csv.includes(`"${key} (${unit})"`));
  const forged = JSON.parse(saved);
  forged.runs[0].readings[0].values[key] += 1;
  assert.throws(()=>parsePracticeSession(JSON.stringify(forged),p),/Reading/);
}
const queue = new Map();
let id = 0;
const clock = {
  setTimeout(fn){queue.set(++id,fn);return id}, clearTimeout(n){queue.delete(n)},
  setPreview(){}, delivering:true, speed:.25
};
const replay = createReplay({clock,practice:p,current:()=>run.state,apparatus:()=>null,draw:s=>assert.ok(p.validate(s)),onCycle(){}});
replay.accepted(ready,falling,release);
replay.accepted(falling,landed,finish(air.duration));
replay.toggle();
queue.get(id)();
assert.deepEqual(replay.state(),falling);
assert.equal(replay.intercept(finish(air.duration)),true);
replay.stop();
assert.deepEqual(replay.state(),landed);
assert.equal(serializePracticeSession(session),saved);
console.log(`PASS Newton tube: ${trials} paired drops, assembly, independent vacuum & air models, reset, repeat, replay, CSV and JSON.`);
