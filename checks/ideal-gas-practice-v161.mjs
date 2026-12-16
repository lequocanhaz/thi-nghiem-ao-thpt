import assert from 'node:assert/strict';
import {chartData} from '../dist/l3/ideal-gas-chart.js';
import {rc, read, parts} from '../dist/l3/ideal-gas-model.js';

let state=rc.initial();
const readings=[];
function act(type,options={}){
  const result=rc.apply(state,{type,...options});
  assert.ok(result.state,result.message?.[1]);
  state=result.state;
}
function record(){
  assert.ok(rc.canRecord(state));
  readings.push(rc.measure(state));
  state=rc.afterRecord(state);
}
function graph(axes,count,x,y){
  const data=chartData(read(state),readings);
  assert.equal(data.def.axes,axes);
  assert.equal(data.samples.length,count);
  if(x===undefined)assert.equal(data.current,null);
  else{
    assert.equal(data.current[0],x);
    assert.ok(Math.abs(data.current[1]-y)<1e-7);
    assert.ok(Math.abs(data.predict(x)-y)<1e-7);
  }
  assert.ok(data.from<=data.to);
  for(const t of [data.from,data.to]){
    const a=data.predict(t);
    assert.ok(a>=0&&a<=data.ceiling+1e-9);
    if(axes==='V–T')assert.ok(a>=2-1e-9);
  }
}
graph('p–V',0);
for(const part of parts)act('fit',{part});
record();
graph('p–V',1,6,99.773551416);
act('set',{id:'V',value:3});
record();
graph('p–V',2,3,199.547102832);
act('lock',{id:'V'});
graph('p–T',1,300,199.547102832);
act('set',{id:'T',value:350});
record();
graph('p–T',2,350,232.804953304);
act('lock',{id:'P'});
graph('V–T',1,350,3);
act('set',{id:'T',value:450});
record();
graph('V–T',2,450,27/7);
act('toggle-valve');
graph('V–T',2);
act('pump-dose');
graph('V–T',0);
act('vent-dose');
act('toggle-valve');
graph('V–T',2,450,27/7);
for(const [T,V] of [[500,2],[200,10]]){
  act('lock',{id:'V'});
  act('set',{id:'T',value:T});
  act('lock',{id:'T'});
  act('set',{id:'V',value:V});
  act('lock',{id:'P'});
  graph('V–T',0,T,V);
}
console.log('PASS gas charts: three constraints, notebook filtering, valve, single-point domains');
