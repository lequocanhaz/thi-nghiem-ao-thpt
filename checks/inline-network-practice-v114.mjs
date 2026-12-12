import assert from 'node:assert/strict';
import {inlineNetworks,kirchhoff_loopPractice,two_meshesPractice,thevenin_nortonPractice,resistor_ladderPractice}
  from '../dist/l3/inline-network-practice.js';

const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-6,`${actual} != ${expected}`);
function assembled(lab,values,port='A',model,mode){
  const demo=inlineNetworks[lab.id];
  let state=lab.initial();
  const operate=(type,attributes)=>{state=lab.apply(state,{type,...attributes}).state;assert.ok(state);};
  for(const [key,value] of Object.entries(values))if(key!=='stages')operate('field',{key,value});
  for(const key of demo.parts.slice(0,values.stages===undefined?undefined:values.stages+1)){
    operate('part',{key});
  }
  if(model)operate('model',{value:model});
  if(mode)operate('mode',{value:mode});
  operate('lead',{key:'red',value:port});
  operate('lead',{key:'black',value:'COM'});
  operate('switch');
  assert.equal(lab.measure(state),null);
  operate('read');
  const row=lab.measure(state);
  assert.ok(lab.validateReading(state,row));
  assert.ok(!lab.validateReading(state,{...row,extraneous:10}));
  operate('switch');
  assert.equal(lab.measure(state),null);
  return row;
}
function checkBadSetup(lab){
  let state=lab.initial();
  function transition(type,details){
    const result=lab.apply(state,{type,...details});
    if(result.state)state=result.state;
    return result;
  }
  assert.equal(lab.measure(state),null);
  assert.ok(transition('switch').message[1].includes('Seat'));
  if(lab===resistor_ladderPractice)assert.ok(transition('part',{key:'S4'}).message[1].includes('next stage'));
  for(const key of inlineNetworks[lab.id].parts)transition('part',{key});
  assert.ok(transition('switch').message[1].includes('unplugged'));
  transition('lead',{key:'red',value:'A'});
  transition('lead',{key:'black',value:'A'});
  assert.ok(transition('switch').message[1].includes('same sense'));
  transition('lead',{key:'black',value:'COM'});
  assert.ok(transition('switch').state.power);
  assert.ok(transition('part',{key:inlineNetworks[lab.id].parts[0]}).message[1].includes('power off'));
  assert.ok(transition('lead',{key:'red',value:'out'}).message[1].includes('power off'));
}
for(const lab of [kirchhoff_loopPractice,two_meshesPractice,thevenin_nortonPractice,resistor_ladderPractice]){
  checkBadSetup(lab);
}

function lastVoltageFromNodal(n,series,shunt){
  // One node per physical ladder tap, with twelve volts applied at the input.
  const gs=1/series,gp=1/shunt;
  const matrix=Array.from({length:n},(_,j)=>Array.from({length:n+1},(_,k)=>
    k===n?(j===0?12*gs:0):j===k?gp+gs*(j===n-1?1:2):Math.abs(j-k)===1?-gs:0));
  for(let j=0;j<n;j++){
    const divisor=matrix[j][j];
    matrix[j]=matrix[j].map(v=>v/divisor);
    for(let k=0;k<n;k++){
      if(k===j)continue;
      const factor=matrix[k][j];
      matrix[k]=matrix[k].map((v,i)=>v-factor*matrix[j][i]);
    }
  }
  return [matrix[0][n],matrix[n-1][n]];
}

for(let i=0;i<60;i++){
  const e1=(i%25)*.5,e2=((i*9+24)%25)*.5,loopR=2+(i*13)%99;
  const loop=assembled(kirchhoff_loopPractice,{source1:e1,source2:e2,resistance:loopR});
  const signed=(e1-e2)/loopR;
  close(loop.reading,signed);
  close(loop.voltage,signed*loopR);
  close(loop.power,signed*signed*loopR);
  const r1=10+(i*7%19)*5,r2=10+(i*11%19)*5,shared=10+(i*13%19)*5;
  const potential=(12/r1-e2/r2)/(1/r1+1/r2+1/shared);
  for(const [port,current] of [['A',(12-potential)/r1],['B',potential/shared],['C',(potential+e2)/r2]]){
    close(assembled(two_meshesPractice,{source2:e2,r1,r2,shared},port).reading,current);
  }
  const series=10+(i*7%19)*5,shunt=10+(i*11%19)*5,stages=i%6+1;
  const [first,last]=lastVoltageFromNodal(stages,series,shunt);
  const ladder=assembled(resistor_ladderPractice,{series,shunt,stages});
  close(ladder.voltage,last);
  close(ladder.equivalent,12*series/(12-first));
  close(ladder.inputCurrent,1000*(12-first)/series);
  const left=20+(i*7%19)*10,right=20+(i*11%19)*10,source2=e2-6,load=10+(i*17%50)*10;
  const conductance=1/left+1/right,sourceCurrent=12/left+source2/right;
  for(const model of ['original','thevenin','norton']){
    for(const [mode,voltage,milliamps] of [['load',sourceCurrent/(conductance+1/load),1000*sourceCurrent/(1+load*conductance)],
      ['open',sourceCurrent/conductance,0],['short',0,1000*sourceCurrent]]){
      const row=assembled(thevenin_nortonPractice,{r1:left,r2:right,source2,load},'A',model,mode);
      close(row.voltage,voltage);
      close(row.milliamps,milliamps);
    }
  }
}
console.log('PASS inline networks: 840 independent loop, KCL, Norton–Thévenin and ladder trials, invalid wiring and saved rows');
