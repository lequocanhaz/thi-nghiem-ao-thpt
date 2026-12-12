import assert from 'node:assert/strict';
import {practice} from '../dist/l3/refrigerator-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession} from '../dist/l3/practice-session.js';

let state=practice.initial();
function doAction(action){
  const result=practice.apply(state,action);
  assert.ok(practice.validate(result.state),{action,result});
  state=result.state;
}
function reject(action,cause){
  const result=practice.apply(state,action);
  assert.equal(result.state,undefined);
  assert.ok(result.message[1].includes(cause),result.message[1]);
}
const set=(key,value)=>doAction({type:'setting',key,value});
const connect=(part,port)=>doAction({type:'connect',part,port});
function near(actual,expected,tolerance){
  assert.ok(Math.abs(actual-expected)<=tolerance,{actual,expected,tolerance});
}

assert.equal(practice.measure(state),null);
assert.equal(practice.validate({...state,phase:'finished'}),false);
reject({type:'start'},'Mount the energy meter');
doAction({type:'fit'});
reject({type:'start'},'Connect both');
connect('evaporator','hot');
reject({type:'connect',part:'condenser',port:'hot'},'occupied');
connect('condenser','cold');
reject({type:'start'},'Connect the evaporator to the cold compartment');
connect('condenser',null);
connect('evaporator','cold');
connect('condenser','hot');
reject({type:'sample'},'Start the compressor');
reject({type:'setting',key:'hotK',value:340},'outside');
reject({type:'setting',key:'performance',value:71},'outside');
doAction({type:'start'});
reject({type:'sample'},'running');
reject({type:'fit'},'Reset the cooling trial');
reject({type:'connect',part:'condenser',port:null},'Reset the cooling trial');
doAction({type:'reset'});
assert.equal(practice.measure(state),null);
assert.equal(state.evaporator,'cold');
assert.equal(state.condenser,'hot');

let evaluated=0;
for(const coldK of [250,264,270,282,290]){
  for(const hotK of [300,310,324,330]){
    for(const performance of [20,35,50,65,80,100]){
      for(const targetJ of [100,400,750,1000]){
        for(const [key,value] of Object.entries({coldK,hotK,performance,targetJ}))set(key,value);
        doAction({type:'start'});
        assert.equal(practice.measure(state),null);
        doAction({type:'finish'});
        assert.equal(practice.measure(state),null);
        doAction({type:'sample'});
        const values=practice.measure(state);
        assert.ok(practice.validateReading(state,values));
        assert.equal(practice.validateReading(state,{...values,workJ:values.workJ+1}),false);
        assert.equal(practice.validateReading(state,{...values,extra:1}),false);
        assert.equal(values.coldHeatJ,targetJ);
        const idealWork=targetJ*(hotK/coldK-1);
        const realWork=idealWork/(performance/100);
        near(values.workJ,realWork,.005001);
        near(values.rejectedJ,realWork+targetJ,.005001);
        near(values.cop,targetJ/realWork,.0005001);
        near(values.carnotCOP,targetJ/idealWork,.0005001);
        near(values.timeS,targetJ*.01,1e-12);
        near(values.coldHeatJ+values.workJ,values.rejectedJ,.01001);
        assert.ok(values.cop<=values.carnotCOP);
        doAction({type:'reset'});
        evaluated++;
      }
    }
  }
}
doAction({type:'start'});
doAction({type:'finish'});
doAction({type:'sample'});
const session=createPracticeSession(practice);
session.runs[0].state=state;
assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice).runs[0].state,state);
console.log(`PASS refrigerator: ${evaluated} independent energy-balance and COP cases, crossed hoses, reset and saved state.`);
