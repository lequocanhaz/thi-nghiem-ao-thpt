import assert from 'node:assert/strict';
import {practice,observeAdiabatic} from '../dist/l3/adiabatic-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession} from '../dist/l3/practice-session.js';

function near(actual,expected,limit) {
  assert.ok(Math.abs(actual-expected)<=limit,{actual,expected,limit});
}

let state=practice.initial();
const reject=(action,phrase)=>{
  const result=practice.apply(state,action);
  assert.equal(result.state,undefined);
  assert.ok(result.message[1].includes(phrase),result.message[1]);
  assert.equal(practice.measure(state),null);
};
const dispatch=action=>{
  const result=practice.apply(state,action);
  assert.ok(practice.validate(result.state),JSON.stringify(result));
  state=result.state;
};
assert.ok(practice.validate(state));
assert.equal(practice.validate({...state,handled:true}),false);
assert.equal(practice.validate({...state,ratioTenths:11}),false);
assert.equal(practice.validate({...state,sampled:true}),false);
reject({type:'sample'},'Fit the piston');
reject({type:'placement'},'Move the part');
dispatch({type:'piston'});
reject({type:'ratio',value:20},'Charge the gas');
dispatch({type:'charge'});
reject({type:'ratio',value:20},'Close the valve');
dispatch({type:'seal'});
reject({type:'ratio',value:20},'Fit the insulating jacket');
dispatch({type:'jacket'});
reject({type:'sample'},'Move the piston');
dispatch({type:'ratio',value:20});
reject({type:'sample'},'Place the temperature');
reject({type:'jacket'},'Reset the trial');
reject({type:'temperature',value:400},'Reset the trial');
dispatch({type:'reset'});
dispatch({type:'probe'});

let checked=0;
for(const initialK of [200,300,600]){
  dispatch({type:'temperature',value:initialK});
  dispatch({type:'charge'});
  dispatch({type:'seal'});
  for(let ratioTenths=10;ratioTenths<=40;ratioTenths++){
    dispatch({type:'ratio',value:ratioTenths});
    assert.equal(practice.measure(state),null);
    dispatch({type:'sample'});
    const result=practice.measure(state);
    const observation=observeAdiabatic(state);
    const cv=.1*8.314462618*(5/2);
    const v0=3, finalV=v0*10/ratioTenths, initialPressure=.1*8.314462618*initialK/v0;
    const endPressure=initialPressure*Math.exp(7/5*Math.log(v0/finalV));
    const referenceT=endPressure*finalV/(.1*8.314462618);
    const segments=800,dv=(v0-finalV)/segments;
    let numericalWork=0;
    for(let index=0;index<segments;index++){
      const v=finalV+(index+.5)*dv;
      numericalWork+=initialPressure*Math.exp(7/5*Math.log(v0/v))*dv;
    }
    near(result.finalK,referenceT,.05001);
    near(result.finalVolumeL,finalV,.000501);
    near(result.pressureKPa,endPressure,.005001);
    near(result.pressureRatio,endPressure/initialPressure,.00005001);
    near(result.workOnJ,cv*(referenceT-initialK),.005001);
    near(result.workOnJ,numericalWork,.009);
    near(observation.finalK*observation.finalVolumeL**(2/5),initialK*v0**(2/5),1e-9);
    assert.equal(result.heatJ,0);
    assert.equal(result.initialK,initialK);
    assert.equal(practice.validateReading(state,result),true);
    assert.equal(practice.validateReading(state,null),false);
    assert.equal(practice.validateReading(state,{...result,heatJ:1}),false);
    assert.equal(practice.validateReading(state,{...result,wrongColumn:1}),false);
    if(ratioTenths===40){
      const session=createPracticeSession(practice);
      session.runs[0].state=state;
      assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice).runs[0].state,state);
    }
    checked++;
  }
  dispatch({type:'reset'});
  assert.equal(state.ratioTenths,10);
  assert.equal(state.charged,false);
  assert.equal(state.jacket,true);
  assert.equal(state.probe,true);
  assert.equal(practice.measure(state),null);
}
console.log(`PASS adiabatic: ${checked} temperature-volume cases, independent pressure-volume work integral, assembly gates and session restore.`);
