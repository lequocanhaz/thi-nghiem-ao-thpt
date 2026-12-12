import assert from 'node:assert/strict';
import {practice,observeCarnot,traceCarnot} from '../dist/l3/carnot-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession} from '../dist/l3/practice-session.js';

const close = (actual,expected,tolerance=1e-9) =>
  assert.ok(Math.abs(actual-expected)<=tolerance,{actual,expected,tolerance});
const init=practice.initial();
assert.equal(practice.validate(init),true);
assert.equal(practice.validate({...init,link:'hot'}),false);
assert.equal(practice.validate({...init,step:1}),false);
assert.equal(practice.validate({...init,sampled:true}),false);
assert.equal(practice.measure(init),null);
assert.equal(practice.apply(init,{type:'stroke',direction:'expand'}).state,undefined);
assert.equal(practice.apply(init,{type:'setting',key:'hotK',value:399}).state,undefined);
assert.equal(practice.apply(init,{type:'setting',key:'coldK',value:355}).state,undefined);
assert.equal(practice.apply(init,{type:'setting',key:'heatInJ',value:119}).state,undefined);
assert.equal(practice.apply(init,{type:'sample'}).state,undefined);

let tested=0;
for(const hotK of [400,600,1000]){
  for(const coldK of [200,300,350]){
    for(const heatInJ of [100,500,1000]){
      let state={...init,hotK,coldK,heatInJ};
      const dispatch=action=>{
        const result=practice.apply(state,action);
        assert.equal(practice.validate(result.state),true);
        state=result.state;
      };
      dispatch({type:'fit',part:'piston'});
      dispatch({type:'fit',part:'gauges'});

      for(const [link,direction] of [
        ['hot','expand'],['insulated','expand'],['cold','compress'],['insulated','compress']
      ]){
        assert.equal(practice.apply(state,{type:'stroke',direction}).state,undefined);
        dispatch({type:'link',link});
        const wrong=direction==='expand'?'compress':'expand';
        assert.equal(practice.apply(state,{type:'stroke',direction:wrong}).state,undefined);
        dispatch({type:'stroke',direction});
        assert.equal(practice.measure(state),null);
      }
      dispatch({type:'sample'});
      const reading=practice.measure(state);
      assert.ok(practice.validateReading(state,reading));
      assert.equal(practice.validate({...state,link:'hot'}),false);
      assert.equal(practice.validateReading(state,{...reading,workJ:reading.workJ+1}),false);
      assert.equal(practice.apply(state,{type:'setting',key:'hotK',value:550}).state,undefined);
      assert.equal(practice.apply(state,{type:'fit',part:'gauges'}).state,undefined);

      const expectedEfficiency=1-coldK/hotK;
      close(reading.efficiencyPercent,100*expectedEfficiency,.00501);
      close(reading.workJ,heatInJ*expectedEfficiency,.00501);
      close(reading.heatOutJ,heatInJ*coldK/hotK,.00501);
      close(reading.workJ+reading.heatOutJ,heatInJ,.01001);
      const {corners}=observeCarnot(state);
      const oracleR=.2*8.314462618;
      close(corners[0].pressureKPa,oracleR*hotK);
      close(corners[4].volumeL,corners[0].volumeL);
      close(corners[4].temperatureK,corners[0].temperatureK);
      close(heatInJ,oracleR*hotK*Math.log(corners[1].volumeL/corners[0].volumeL));
      close(corners[1].pressureKPa*corners[1].volumeL**(5/3),corners[2].pressureKPa*corners[2].volumeL**(5/3),1e-8);
      close(corners[3].pressureKPa*corners[3].volumeL**(5/3),corners[4].pressureKPa*corners[4].volumeL**(5/3),1e-8);
      const integral=traceCarnot(state,600).reduce((work,trace)=>work+trace.slice(1).reduce((area,next,index)=>{
        const last=trace[index];
        return area+(last.pressureKPa+next.pressureKPa)*(next.volumeL-last.volumeL)/2;
      },0),0);
      close(integral,heatInJ*expectedEfficiency,.019);

      const session=createPracticeSession(practice);
      session.runs[0].state=state;
      assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice).runs[0].state,state);
      dispatch({type:'cycle-reset'});
      assert.equal(state.step,0);
      assert.equal(state.link,'open');
      assert.equal(state.gauges,true);
      assert.equal(practice.measure(state),null);
      tested++;
    }
  }
}
console.log(`PASS Carnot: ${tested} independent cycles, signed p–V work, contact/order guards, reset and saved state.`);
