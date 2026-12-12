import assert from 'node:assert/strict';
import {siphonPractice,stokes_settlingPractice,metacentricPractice} from '../dist/l3/fluid-vessels-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession} from '../dist/l3/practice-session.js';

const near=(actual,expected,tolerance)=>assert.ok(Math.abs(actual-expected)<=tolerance,{actual,expected,tolerance});
const G=9.81, density=1000;
let measured=0,outside=0;

function rig(practice){
  let state=practice.initial();
  const update=action=>{
    const result=practice.apply(state,action);
    assert.ok(practice.validate(result.state),{action,result});
    state=result.state;
  };
  const reject=action=>{
    const result=practice.apply(state,action);
    assert.equal(result.state,undefined,action);
    assert.ok(result.message?.length===2,action);
  };
  reject({type:'fit',tool:'meter'});
  reject({type:'start'});
  for(const tool of ['base','device','meter'])update({type:'fit',tool});
  if(practice.id==='siphon'){
    reject({type:'start'});
    update({type:'prime'});
  }
  const setup=values=>{
    for(const [key,value] of Object.entries(values))update({type:'field',key,value});
    assert.equal(practice.measure(state),null);
  };
  const sample=()=>{
    reject({type:'read'});
    update({type:'start'});
    reject({type:'fit',tool:'base'});
    reject({type:'read'});
    assert.equal(practice.measure(state),null);
    update({type:'finish'});
    update({type:'read'});
    const row=practice.measure(state);
    assert.ok(practice.validateReading(state,row));
    assert.ok(!practice.validateReading(state,{...row,unknown:1}));
    const session=createPracticeSession(practice);
    session.runs[0].state=state;
    const restored=parsePracticeSession(serializePracticeSession(session),practice).runs[0].state;
    assert.deepEqual(practice.measure(restored),row);
    measured++;
    return row;
  };
  return {update,reject,setup,sample,state:()=>state};
}

const flow=rig(siphonPractice);
for(const top of [1,3,10,24,35,50])for(const drop of [1,5,10,22,30]){
  flow.setup({top,drop});
  const row=flow.sample();
  near(row.velocity**2/(2*G),row.dropM,.00005);
  near(row.pressureKPa+G*row.topM+G*row.dropM,101.325,.000051);
  near(row.pressureKPa-row.marginKPa,2.34,.000051);
}
flow.update({type:'fit',tool:'device'});
assert.equal(flow.state().primed,false);
flow.update({type:'fit',tool:'device'});
flow.reject({type:'start'});

const fall=rig(stokes_settlingPractice);
for(const radius of [2,5,7,10,12,15]){
  for(const viscosity of [10,20,30,50,74,100]){
    for(const beadDensity of [1500,2500,4700,8000]){
      const spacing=20+(radius%9)*5;
      fall.setup({radius,viscosity,density:beadDensity,spacing});
      const r=radius*1e-5, eta=viscosity*.001, volume=4*Math.PI*r**3/3;
      const weightDifference=(beadDensity-density)*volume*G;
      const resistance=6*Math.PI*eta*r;
      const v=weightDifference/resistance;
      const re=density*v*(2*r)/eta;
      if(re>.1){
        fall.reject({type:'start'});
        assert.equal(stokes_settlingPractice.validate({...fall.state(),phase:'complete'}),false);
        outside++;
        continue;
      }
      const row=fall.sample();
      near(row.speed,v*1000,.0000051);
      near(row.timeS,(spacing/1000)/v,.000051);
      near(row.buoyancy,density*volume*G*1e6,.000000051);
      near(row.reynolds,re,.000000051);
    }
  }
}
assert.ok(outside>0);
fall.setup({radius:5,viscosity:50,density:2500,spacing:40});
fall.update({type:'start'});
fall.update({type:'reset'});
assert.equal(fall.state().phase,'ready');
fall.reject({type:'finish'});

const float=rig(metacentricPractice);
const verdicts=new Set();
for(const width of [10,25,50,60,100]){
  for(const draft of [10,20,30,52,80]){
    for(const bg of [0,5,10,17,30]){
      for(const angle of [-12,-6,0,6,12]){
        float.setup({width,draft,bg,angle});
        const row=float.sample();
        const beam=width/100, immersion=draft/100, displacement=beam*immersion;
        const waterplaneI=beam**3/12;
        const gm=waterplaneI/displacement-bg/100;
        near(row.gmM,gm,.00000051);
        near(row.torqueNM,displacement*density*G*gm*Math.sin(-angle*Math.PI/180),.0000051);
        assert.equal(row.stable,Math.abs(gm)<1e-12?0:Math.sign(gm));
        verdicts.add(row.stable);
      }
    }
  }
}
assert.deepEqual([...verdicts].sort(),[-1,0,1]);
console.log(`PASS fluid vessels: ${measured} independent measured configurations, ${outside} out-of-domain settling points refused, plus guards and session restore.`);
