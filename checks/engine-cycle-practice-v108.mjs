import assert from 'node:assert/strict';
import {expansionExperiments} from '../dist/expansion-catalog.js';
import {otto_cyclePractice,diesel_cyclePractice,stirling_regeneratorPractice,observeEngine,traceEngine,engineConfig}
  from '../dist/l3/engine-cycle-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession}
  from '../dist/l3/practice-session.js';

const near=(value,expected,tolerance)=>assert.ok(Math.abs(value-expected)<=tolerance,{value,expected,tolerance});
const product=(...axes)=>axes.reduce((sets,axis)=>sets.flatMap(set=>axis.map(value=>[...set,value])),[[]]);
const setups=new Map([
  [otto_cyclePractice,product([2,5,8,12],[900,1200,1500,2000]).map(([compression,peakK])=>({compression,peakK}))],
  [diesel_cyclePractice,product([5,8,12,20],[1.1,1.5,2,3]).map(([compression,cutoff])=>({compression,cutoff}))],
  [stirling_regeneratorPractice,product([0,50,80,100],[250,300,350],[400,600,900],[1.2,2,4])
    .map(([regeneration,coldK,hotK,ratio])=>({regeneration,coldK,hotK,ratio}))]
]);
let count=0;
for(const [practice,cases] of setups){
  const {id}=practice;
  const source=expansionExperiments.find(item=>item.id===id);
  assert.ok(source);
  for(const setup of cases){
    let state=practice.initial();
    const act=action=>{
      const result=practice.apply(state,action);
      assert.ok(practice.validate(result.state),{id,action,result});
      state=result.state;
    };
    const reject=action=>assert.equal(practice.apply(state,action).state,undefined,action);
    reject({type:'sample'});
    reject({type:'stroke',direction:'compress'});
    for(const [key,value] of Object.entries(setup))act({type:'setting',key,value});
    assert.equal(practice.validate({...state,step:4,sampled:true}),false);
    act({type:'fit',part:'piston'});
    act({type:'fit',part:'probes'});
    for(const [index,{link,direction,kind}] of engineConfig(id).strokes.entries()){
      assert.equal(state.step,index);
      reject({type:'sample'});
      if(state.link!==link){
        reject({type:'stroke',direction});
        act({type:'link',link});
      }
      if(state.loaded&&kind!=='isobaric'){
        reject({type:'stroke',direction});
        act({type:'load'});
      }else if(!state.loaded&&kind==='isobaric'){
        reject({type:'stroke',direction});
        act({type:'load'});
      }
      const lock=direction==='transfer';
      if(state.locked!==lock){
        reject({type:'stroke',direction});
        act({type:'lock'});
      }
      reject({type:'stroke',direction:direction==='expand'?'compress':'expand'});
      act({type:'stroke',direction});
      assert.equal(practice.measure(state),null);
    }
    reject({type:'fit',part:'probes'});
    reject({type:'setting',key:Object.keys(setup)[0],value:Object.values(setup)[0]});
    act({type:'sample'});
    const reading=practice.measure(state);
    assert.ok(practice.validateReading(state,reading));
    assert.equal(practice.validateReading(state,{...reading,workJ:reading.workJ+1}),false);
    assert.equal(practice.validateReading(state,{...reading,extra:1}),false);
    const sourceSettings=id==='otto_cycle'?{compression:setup.compression,peak:setup.peakK}
      :id==='diesel_cycle'?setup:{regeneration:setup.regeneration/100,hot:setup.hotK,cold:setup.coldK,ratio:setup.ratio};
    const expected=source.compute(sourceSettings);
    near(reading.workJ,expected.work,.00501);
    near(reading.efficiencyPercent,expected.efficiency,.00501);
    near(reading.heatInJ-reading.heatOutJ,reading.workJ,.015001);
    if(id==='otto_cycle')near(reading.afterCompressionK,expected.afterCompression,.050001);
    if(id==='diesel_cycle')near(reading.peakK,expected.peak,.050001);
    if(id==='stirling_regenerator')near(reading.extraHeatJ,expected.extraHeat,.00501);
    const observed=observeEngine(id,state);
    const {corners}=observed;
    assert.deepEqual(corners.at(-1),corners[0]);
    if(id==='diesel_cycle'){
      near(corners[1].pressureKPa,corners[2].pressureKPa,1e-9);
      near(corners[2].volumeL/corners[1].volumeL,setup.cutoff,1e-10);
    }else if(id==='stirling_regenerator'){
      near(corners[0].temperatureK,corners[1].temperatureK,1e-10);
      assert.equal(observed.energies[1].recoveredJ,-observed.energies[3].recoveredJ);
    }else{
      assert.equal(corners[1].volumeL,corners[2].volumeL);
    }
    const numericalIntegral=traceEngine(id,state,2800).reduce((work,trace)=>work+trace.slice(1).reduce((area,next,index)=>{
      const from=trace[index],deltaV=next.volumeL-from.volumeL;
      return area+(next.pressureKPa+from.pressureKPa)*deltaV/2;
    },0),0);
    near(numericalIntegral,observed.workJ,.0062);
    const session=createPracticeSession(practice);
    session.runs[0].state=state;
    assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice).runs[0].state,state);
    act({type:'reset'});
    assert.equal(state.step,0);
    assert.equal(state.locked,false);
    assert.equal(state.loaded,false);
    assert.equal(state.link,'none');
    assert.equal(state.probes,true);
    assert.equal(practice.measure(state),null);
    count++;
  }
}
console.log(`PASS Otto, Diesel and Stirling: ${count} parameter sets against catalog equations and numerical p–V work, guards and saved state.`);
