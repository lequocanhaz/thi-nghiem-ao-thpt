import assert from 'node:assert/strict';
import {escape_speedPractice,flightPose,flightSample,keplerPractice,orbitPractice} from '../dist/l3/kepler-flight-practice.js';
import {createPracticeSession,parsePracticeSession,serializePracticeSession} from '../dist/l3/practice-session.js';

const G=6.6743e-11;
const near=(a,b,limit=5.1e-9+Math.abs(b)*1e-12)=>assert.ok(Math.abs(a-b)<=limit,[a,b,limit]);
const arc=(x,z)=>((Math.atan2(z,x)%(2*Math.PI))+2*Math.PI)%(2*Math.PI);
const tolerances={orbit:1e-9,kepler:1e-9,escape_speed:1e-8};
let checked=0;
for(const p of [orbitPractice,keplerPractice,escape_speedPractice]){
  let s=p.initial();
  function apply(action){
    const result=p.apply(s,action);
    assert.ok(result.state,JSON.stringify(action));
    s=result.state;
    assert.ok(p.validate(s),JSON.stringify(s));
  }
  const blocked=action=>assert.equal(p.apply(s,action).state,undefined);
  const set=(key,value)=>apply({type:'set',key,value});
  const repeat=()=>apply({type:'start'});
  function sample(verify){
    assert.equal(p.measure(s),null);
    repeat();
    const flight=flightSample(p.id,s);
    blocked({type:'finish',duration:flight.duration+1});
    blocked({type:'zero'});
    verify(flight);
    apply({type:'finish',duration:flight.duration});
    const row=p.measure(s);
    assert.ok(p.validateReading(s,row));
    assert.ok(!p.validateReading(s,{...row,unknown:1}));
    checked++;
    return row;
  }
  for(const key of Object.keys(s.fitted)){
    blocked({type:'start'});
    apply({type:'fit',key});
  }
  blocked({type:'start'});
  apply({type:'zero'});
  const results=[];
  if(p===orbitPractice){
    for(const radius of [6500,7000,9700,14000,23100,30000]){
      for(const planet of [1,3.4,5.972,8.21,10]){
        set('radius',radius);set('planet',planet);set('velocity',0);
        blocked({type:'start'});
        apply({type:'tune'});
        const metres=1000*radius, gravitationalParameter=G*planet*1e24;
        const velocity=Math.sqrt(gravitationalParameter/metres);
        const period=2*Math.PI*metres/velocity/60;
        const row=sample(data=>{
          near(data.duration,period);
          for(const phase of [.13,.27,.52,.88]){
            const point=flightPose(p.id,s,phase,data);
            near(Math.hypot(point.x,point.z),1);
            near(arc(point.x,-point.z),phase*Math.PI*2,tolerances[p.id]);
          }
        });
        near(row.speed,velocity/1000);near(row.trial,velocity/1000);near(row.period,period);
        near(row.acc,gravitationalParameter/metres**2);
        results.push(row);
      }
    }
  }else if(p===keplerPractice){
    for(const axis of [.3,.7,1,1.4,2,2.9,3.4,4.3,5]){
      for(const eccentricity of [0,.07,.25,.56,.75]){
        set('axis',axis);set('eccentricity',eccentricity);
        const row=sample(data=>{
          for(const fraction of [.042,.23,.44,.67,.98]){
            const {x,z}=flightPose(p.id,s,fraction,data);
            const term=Math.sqrt(1-eccentricity**2);
            near((x+eccentricity)**2+(z/term)**2,1);
            const anomaly=arc(x+eccentricity,-z/term);
            near(anomaly-eccentricity*Math.sin(anomaly),((fraction+.5)%1)*Math.PI*2,tolerances[p.id]);
          }
        });
        near(row.period,axis*Math.sqrt(axis));near(row.square,axis**3);
        near(row.cube,axis**3);near(row.ratio,1);
        results.push(row);
      }
    }
  }else{
    for(const radius of [2000,4367,6371,8241,10000]){
      for(const planet of [1,3.3,5.972,9,10]){
        const potential=G*planet*1e24/(radius*1000)/1e6;
        const critical=Math.sqrt(2*potential);
        for(const factor of [0,.54,.94,1,1.04,1.39]){
          set('radius',radius);set('planet',planet);
          if(factor===1)apply({type:'tune'});else set('velocity',Number((critical*factor).toFixed(3)));
          const v=factor===1?critical:s.params.velocity;
          const energy=factor===1?0:v**2/2-potential,turn=energy<0?-potential/energy:Infinity;
          const row=sample(data=>{
            near(flightPose(p.id,s,0,data).distance,1,tolerances[p.id]);
            near(flightPose(p.id,s,1,data).distance,turn<=4?1:4,tolerances[p.id]);
            if(turn<=4)near(flightPose(p.id,s,.5,data).distance,turn,tolerances[p.id]);
            else assert.ok(flightPose(p.id,s,.3,data).distance<flightPose(p.id,s,.7,data).distance);
          });
          near(row.escape,critical);near(row.circular,Math.sqrt(potential));near(row.ratio,Math.SQRT2);
          near(row.energy,energy);near(row.excess,Math.sqrt(2*Math.max(0,energy)));
          assert.equal(row.regime,Math.sign(energy));
          results.push(row);
        }
      }
    }
  }
  const session=createPracticeSession(p);
  session.runs[0].readings.push({state:s,values:results.at(-1),recordedAt:'2026-12-05T00:00:00.000Z'});
  assert.deepEqual(parsePracticeSession(serializePracticeSession(session),p),session);
  console.log('PASS',p.id,results.length,'physical samples, guarded setup, browser-ready archive');
}
console.log('PASS all',checked,'independent optical gate and radial energy readings');
