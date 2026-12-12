import assert from 'node:assert/strict';
import {battery_seriesPractice,battery_parallelPractice,max_powerPractice} from '../dist/l3/power-board-practice.js';

const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<=.000000051,[actual,expected]);
const set=(key,value)=>({type:'field',key,value});
const connector=(lead,port)=>({type:'wire',lead,port});
let readings=0;
for(const practice of [battery_seriesPractice,battery_parallelPractice,max_powerPractice]){
  let state=practice.initial();
  const pack=practice!==max_powerPractice,series=practice===battery_seriesPractice;
  function send(action){
    const result=practice.apply(state,action);
    assert.ok(result.state,JSON.stringify(action));
    state=result.state;
    assert.ok(practice.validate(state));
  }
  const refuse=action=>assert.equal(practice.apply(state,action).state,undefined);
  const action=type=>send({type});
  const sample=()=>{
    assert.equal(practice.measure(state),null);
    action('read');
    const row=practice.measure(state);
    assert.ok(practice.validateReading(state,row));
    assert.ok(!practice.validateReading(state,{...row,current:row.current+1}));
    assert.equal(practice.validate(JSON.parse(JSON.stringify(state))),true);
    readings++;
    return row;
  };
  refuse({type:'switch'});
  if(pack){
    refuse({type:'cell',index:2});
    send({type:'cell',index:0});
    send({type:'harness',value:series?'parallel':'series'});
    refuse({type:'switch'});
    send({type:'harness',value:series?'series':'parallel'});
  }else action('source');
  refuse({type:'switch'});
  action('load');
  send(connector('red','P'));
  refuse({type:'switch'});
  send(connector('black','P'));
  refuse({type:'switch'});
  send(connector('black','N'));
  if(pack){
    for(let count=1;count<=8;count++){
      if(count>1)send({type:'cell',index:count-1});
      for(const emf of [10,15,30])for(const internal of [1,5,20])for(const load of [2,20,100]){
        send(set('emf',emf));send(set('internal',internal));send(set('resistance',load));
        action('switch');refuse(connector('red','N'));refuse(set('emf',10));
        const row=sample();
        const e=series?count*emf/10:emf/10;
        const r=series?count*internal/10:internal/(10*count);
        const i=e/(r+load);
        assert.equal(row.cells,count);
        near(row.emfTotal,e);near(row.internalTotal,r);near(row.current,i);
        near(row.terminalVoltage,i*load);near(row.power,i*i*load);
        action('switch');
      }
    }
  }else{
    for(const source of [0,1,24,48])for(const inside of [1,3,6,10,19,20]){
      send(set('voltage',source));send(set('internal',inside));action('switch');
      for(const load of [1,3,8,12,23,40,inside]){
        send(set('load',load));
        const row=sample(),e=source/2,r=inside/2,R=load/2,i=e/(r+R);
        near(row.current,i);near(row.terminalVoltage,e-i*r);
        near(row.efficiency,100*R/(R+r));near(row.power,i*i*R);
        if(load===inside){near(row.efficiency,50);near(row.power,e*e/(4*r));}
      }
      action('switch');
    }
  }
}
console.log('PASS power board: '+readings+' independent circuit trials, wiring guards, matched-load peak and saved rows');
