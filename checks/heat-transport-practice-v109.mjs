import assert from 'node:assert/strict';
import {
  layered_wallPractice,transient_heat_barPractice,convection_radiationPractice,radiative_balancePractice,heatTransportConfig
} from '../dist/l3/heat-transport-practice.js';
import {createPracticeSession,serializePracticeSession,parsePracticeSession}
  from '../dist/l3/practice-session.js';

const near=(value,target,tolerance)=>assert.ok(Math.abs(value-target)<=tolerance,{value,target,tolerance});
const sigma=5.670374419e-8;
const product=(...axes)=>axes.reduce((sets,axis)=>sets.flatMap(set=>axis.map(value=>[...set,value])),[[]]);
const cases={
  layered_wall:product([.01,.05,.2],[.02,.15,.4],[.05,.2,1],[.1,.8,2])
    .map(([thickness1,thickness2,conductivity1,conductivity2])=>({thickness1,thickness2,conductivity1,conductivity2})),
  transient_heat_bar:product([.5,2,5],[.1,.4,1],[10,50,90],[0,10,100])
    .map(([diffusivity,length,position,clock])=>({diffusivity,length,position,clock})),
  convection_radiation:product([.1,.8,1],[350,420,500],[.2,1,2],[0,10,100])
    .map(([emissivity,initial,mass,clock])=>({emissivity,initial,mass,clock})),
  radiative_balance:product([.1,.7,1],[.1,.8,1],[100,800,1500])
    .map(([absorptivity,emissivity,intensity])=>({absorptivity,emissivity,intensity}))
};
let checked=0;
for(const practice of [layered_wallPractice,transient_heat_barPractice,convection_radiationPractice,radiative_balancePractice]){
  const {id}=practice;
  const wall=id==='layered_wall',bar=id==='transient_heat_bar',balance=id==='radiative_balance';
  for(const trial of cases[id]){
    let state=practice.initial();
    const apply=action=>{
      const result=practice.apply(state,action);
      assert.ok(practice.validate(result.state),{action,result});
      state=result.state;
    };
    const reject=action=>assert.equal(practice.apply(state,action).state,undefined,action);
    assert.equal(practice.measure(state),null);
    reject({type:'start'});
    reject({type:'sample'});
    reject({type:'position',value:50});
    for(const [key,value] of Object.entries(trial)){
      if(key!=='clock'&&key!=='position')apply({type:'setting',key,value});
    }
    for(const tool of heatTransportConfig(id).instruments)apply({type:'fit',tool});
    if(balance){
      reject({type:'start'});
      apply({type:'aim',value:true});
    }
    apply({type:'start'});
    reject({type:'fit',tool:'probe'});
    if(wall){
      reject({type:'sample'});
      apply({type:'position',value:'interface'});
    }else if(bar){
      apply({type:'position',value:trial.position});
    }
    if(heatTransportConfig(id).steady){
      for(let i=0;i<3;i++){
        reject({type:'sample'});
        apply({type:'wait'});
      }
    }else apply({type:'clock',value:trial.clock});
    assert.equal(practice.measure(state),null);
    apply({type:'sample'});
    const reading=practice.measure(state);
    assert.ok(practice.validateReading(state,reading));
    assert.equal(practice.validateReading(state,{...reading,temperature:reading.temperature+1}),false);
    if(wall){
      const left=trial.thickness1/trial.conductivity1,right=trial.thickness2/trial.conductivity2;
      const interfaceC=(30*right+10*left)/(left+right);
      const flow=(interfaceC-10)/right;
      near(reading.temperature,interfaceC,.005001);
      near(reading.heatFlux,flow,.000501);
      near(reading.resistance,left+right,.000005001);
    }else if(bar){
      const alpha=trial.diffusivity/100_000;
      const tau=(trial.length/Math.PI)**2/alpha;
      const position=trial.position/100;
      const amplitude=80/Math.exp(trial.clock/20);
      const temperatureAt=x=>20+amplitude*Math.sin(Math.PI*x);
      const EPS=1e-6;
      const firstDifference=(temperatureAt(position+EPS)-temperatureAt(position-EPS))/(2*EPS*trial.length);
      near(reading.heatFlux,-alpha*3.5e6*firstDifference,.00052);
      near(reading.temperature,temperatureAt(position),.005001);
      near(reading.tau,tau,.000501);
      near(reading.timeS,tau*trial.clock/20,.000501);
    }else if(balance){
      const incoming=trial.absorptivity*trial.intensity;
      near(reading.absorbed,incoming,.000501);
      near(reading.emitted,incoming,.000501);
      const balanceAt=temp=>trial.emissivity*sigma*(temp**4-300**4);
      assert.ok(balanceAt(reading.temperature-.00501)<=incoming&&incoming<=balanceAt(reading.temperature+.00501));
    }else{
      const flux=temperature=>[.8*(temperature-300),trial.emissivity*.1*sigma*(temperature**4-300**4)];
      const derivative=temperature=>-flux(temperature).reduce((sum,value)=>sum+value,0)/(trial.mass*400);
      const time=trial.clock*4,dt=.02;
      let temp=trial.initial;
      for(let i=0;i<Math.round(time/dt);i++)temp+=dt*derivative(temp+dt/2*derivative(temp));
      const [conv,rad]=flux(temp);
      assert.equal(reading.timeS,time);
      near(reading.temperature,temp,.00502);
      near(reading.convection,conv,.00052);
      near(reading.radiation,rad,.00052);
    }
    const session=createPracticeSession(practice);
    session.runs[0].state=state;
    assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice).runs[0].state,state);
    apply({type:'reset'});
    assert.equal(state.clock,0);
    assert.equal(state.running,false);
    assert.equal(practice.measure(state),null);
    checked++;
  }
}
console.log(`PASS thermal transport: ${checked} independent conduction, cooling, equilibrium, guard and archive cases.`);
