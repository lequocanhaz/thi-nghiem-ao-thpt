import assert from 'node:assert/strict';
import {collisionCapture,collisionPractice,energyCapture,energyPractice} from '../dist/l3/mechanical-events-practice.js';
import {createPracticeSession,exportPracticeCSV,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const g=9.81;
const near=(observed,expected,tolerance=.00050001)=>assert.ok(Math.abs(observed-expected)<=tolerance, observed+' differs from '+expected);
function accepted(practice,state,action) {
  const previous=JSON.stringify(state);
  const result=practice.apply(state,action);
  assert.ok(result.state,result.message?.[1]||JSON.stringify(action));
  assert.equal(JSON.stringify(state),previous);
  assert.ok(practice.validate(result.state));
  return result.state;
}
function reject(practice,state,action,message) {
  const result=practice.apply(state,action);
  assert.equal(result.state,undefined);
  assert.match(result.message[1],message);
  assert.equal(practice.measure(state),null);
}
function prepare(practice,partNames,markers) {
  let state=practice.initial();
  assert.ok(practice.validate(state));
  reject(practice,state,{type:'start'},/fit/i);
  for(const part of partNames) state=accepted(practice,state,{type:'fit',part});
  for(const key of markers) state=accepted(practice,state,{type:'mount',key});
  return state;
}
function configure(practice,state,changes) {
  for(const [key,value] of Object.entries(changes)) state=accepted(practice,state,{type:'setting',key,value});
  return state;
}
function collect(practice,state,time) {
  const active=accepted(practice,state,{type:'start'});
  assert.equal(practice.measure(active),null);
  reject(practice,active,{type:'finish',elapsedS:time+.005},/acquiring/i);
  return accepted(practice,active,{type:'finish',elapsedS:time});
}
function verifyPersistence(practice,state,row) {
  const session=createPracticeSession(practice);
  const saved=session.runs[0];
  saved.state=state;
  saved.readings=[{recordedAt:'2025-01-02T03:04:05.000Z',state,values:row}];
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),practice),session);
  const csv=exportPracticeCSV(session,practice);
  assert.match(csv,new RegExp(practice.id));
  assert.equal(csv.split('\r\n').length,2);
  assert.throws(()=>parsePracticeSession(serializePracticeSession(session),practice===energyPractice?collisionPractice:energyPractice),/identity/);
  const key=practice.columns[0].key;
  const forged={...row,[key]:row[key]+.01};
  assert.equal(practice.validateReading(state,forged),false);
}

const energyReady=prepare(energyPractice,['mass','latch'],['gateM']);
const invalidHeight=configure(energyPractice,energyReady,{gateM:20});
reject(energyPractice,invalidHeight,{type:'start'},/at or below/);
reject(energyPractice,energyPractice.initial(),{type:'fit',part:'latch'},/release latch/);
let drops=0;
for(const massKg of [.02,.75,1,3.7,25]) {
  for(const releaseM of [.1,.3,1.25,4,10,19.95,100]) {
    const midpoint=Number((Math.floor(releaseM/.1+1e-9)*.05).toFixed(2));
    for(const gateM of new Set([0,midpoint,releaseM])) {
      const setup=configure(energyPractice,energyReady,{massKg,releaseM,gateM});
      const v=Math.sqrt(2*g*(releaseM-gateM));
      const expectedTime=v/g;
      const proof=energyCapture(setup.settings);
      near(proof.time,expectedTime,1e-12);
      const state=collect(energyPractice,setup,proof.time);
      const row=energyPractice.measure(state);
      assert.equal(row.heightM,gateM);
      near(row.timeS,expectedTime);
      near(row.speedMs,v);
      near(row.kineticJ,massKg*g*(releaseM-gateM));
      near(row.potentialJ,massKg*g*gateM);
      near(row.totalJ,massKg*g*releaseM);
      near(row.kineticJ+row.potentialJ,row.totalJ,.00101);
      verifyPersistence(energyPractice,state,row);
      drops++;
    }
  }
}
reject(energyPractice,energyReady,{type:'setting',key:'releaseM',value:Infinity},/outside/);

const cartsReady=prepare(collisionPractice,['cart1','cart2','launcher1','launcher2','buffers'],['gateA','gateB']);
const swapped=configure(collisionPractice,cartsReady,{gateA:2,gateB:1});
reject(collisionPractice,swapped,{type:'start'},/to the left/);
reject(collisionPractice,collisionPractice.initial(),{type:'fit',part:'launcher2'},/both carts/);
for(const [changes,cause] of [
  [{before1Ms:1,before2Ms:1},'separating'],
  [{before1Ms:20,before2Ms:5},'bumper'],
  [{},'outside']
]) {
  const setup=configure(collisionPractice,cartsReady,changes);
  const proof=collisionCapture(setup.settings);
  assert.equal(proof.outcome,cause);
  const stopped=collect(collisionPractice,setup,proof.time);
  assert.equal(stopped.phase,'missed');
  assert.equal(collisionPractice.measure(stopped),null);
  assert.equal(collisionPractice.validate({...stopped,phase:'sampled'}),false);
}
let captures=0;
for(const mass1Kg of [.05,.7,1,5,15]) {
  for(const mass2Kg of [.05,.8,2,15]) {
    for(const [before1Ms,before2Ms] of [[0,-4],[.2,-8],[3,-1],[5,-5],[20,-15]]) {
      for(const restitution of [0,.2,.5,1]) {
        const setup=configure(collisionPractice,cartsReady,{mass1Kg,mass2Kg,before1Ms,before2Ms,restitution,gateA:-4.5,gateB:4.5});
        const p=mass1Kg*before1Ms+mass2Kg*before2Ms;
        const center=p/(mass1Kg+mass2Kg);
        const end1=center-restitution*(before1Ms-center);
        const end2=center-restitution*(before2Ms-center);
        const initialEnergy=.5*(mass1Kg*before1Ms**2+mass2Kg*before2Ms**2);
        const expectedLost=.5*mass1Kg*mass2Kg/(mass1Kg+mass2Kg)*(before1Ms-before2Ms)**2*(1-restitution**2);
        const contact=6/(before1Ms-before2Ms);
        const state=collect(collisionPractice,setup,contact);
        const row=collisionPractice.measure(state);
        near(row.after1Ms,end1);
        near(row.after2Ms,end2);
        near(row.pBefore,p);
        near(row.pAfter,p);
        near(row.lostJ,expectedLost);
        near(row.kBeforeJ,initialEnergy);
        near(row.kAfterJ,initialEnergy-expectedLost);
        near(row.impactM,-3+contact*before1Ms);
        near(row.timeS,contact);
        verifyPersistence(collisionPractice,state,row);
        captures++;
      }
    }
  }
}
console.log('PASS Cơ năng: '+drops+' phép đối chiếu mgh, ½mv², tốc độ, thời gian và tệp số đọc.');
console.log('PASS Va chạm: '+captures+' phép đối chiếu hệ quy chiếu khối tâm, năng lượng và động lượng, chặn số đo ngoài điều kiện.');
