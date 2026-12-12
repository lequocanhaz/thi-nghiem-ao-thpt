import assert from 'node:assert/strict';
import {buildCapacitorBoard} from '../dist/l3/capacitor-board-practice.js';

const near=(a,b,d=.00000501)=>assert.ok(Math.abs(a-b)<=d,[a,b,d]);
let cases=0;
for(const id of ['capacitor_series','capacitor_parallel','charge_sharing']){
  const p=buildCapacitorBoard(id),series=id==='capacitor_series',sharing=id==='charge_sharing';
  let s=p.initial();
  function send(action){
    const result=p.apply(s,action);
    assert.ok(result.state,JSON.stringify(action));
    s=result.state;
    assert.ok(p.validate(s));
  }
  const deny=action=>assert.equal(p.apply(s,action).state,undefined);
  const field=(key,value)=>send({type:'field',key,value});
  const wire=(lead,port)=>send({type:'wire',lead,port});
  const correct=()=>Object.entries(series?{c1p:'P',c1n:'M',c2p:'M',c2n:'N'}:
    {c1p:'P',c1n:'N',c2p:'P',c2n:'N'}).forEach(([lead,port])=>wire(lead,port));
  deny({type:sharing?'charge':'power'});
  send({type:'fit',part:'first'});send({type:'fit',part:'second'});
  wire('c1p','P');wire('c1n','P');
  deny({type:sharing?'charge':'power'});
  if(sharing)send({type:'reset'});else correct();
  for(const c1 of (sharing?[10,47,100,235,500]:[1,17,20,75,100])){
    for(const c2 of (sharing?[10,66,200,355,500]:[1,20,30,68,100])){
      for(const voltage of [0,1,9,17,24]){
        send({type:'reset'});
        field('c1',c1);field('c2',c2);
        if(sharing){
          const u=voltage/2,v=(24-voltage)/2;
          field('u1',voltage);field('u2',24-voltage);send({type:'charge'});
          deny({type:'wire',lead:'c1p',port:'P'});deny({type:'equalize'});
          send({type:'isolate'});correct();send({type:'equalize'});
          assert.equal(p.measure(s),null);
          send({type:'read'});
          const row=p.measure(s),q=c1*u+c2*v;
          const before=.5*(c1*u*u+c2*v*v),after=.5*(c1+c2)*(q/(c1+c2))**2;
          near(row.finalV,q/(c1+c2));near(row.chargeUC,q);near(row.lostUJ,before-after);
          assert.ok(p.validateReading(s,row));
        }else{
          const U=voltage;
          field('voltage',voltage*2);send({type:'power'});
          deny({type:'wire',lead:'c1p',port:'N'});
          deny({type:'field',key:'c1',value:14});
          assert.equal(p.measure(s),null);
          send({type:'read'});
          const row=p.measure(s);
          if(series){
            near(row.capacityUF,1/(1/c1+1/c2));
            near(row.u1,U/(1+c1/c2));near(row.u2,U/(1+c2/c1));
          }else{
            near(row.capacityUF,c1+c2);near(row.q1,c1*U);near(row.q2,c2*U);
          }
          assert.ok(p.validateReading(s,row));
        }
        cases++;
      }
    }
  }
}
console.log(`PASS capacitor boards: ${cases} independent capacitance and energy readings, wiring and isolation guards`);
