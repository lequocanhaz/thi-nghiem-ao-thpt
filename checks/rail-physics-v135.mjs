import assert from 'node:assert/strict';
import {D,R,L,experiment,reading,timerReading} from '../dist/l3/rail-model.js';

const near=(actual,want,eps=1e-9)=>
  assert.ok(Math.abs(actual-want)<=eps,`${actual} differs from ${want} by more than ${eps}`);
assert.deepEqual([D,R,L],[.032,.016,.165]);
const built={stand:1,rail:1,a:1,b:1,timer:1,wa:1,wb:2,ball:1};
const requested=process.argv.slice(2);
const include=id=>!requested.length||requested.includes(id);
assert.ok(include('uniform')||include('acceleration'),'Expected uniform or acceleration');
const base={angle:include('uniform')?0:10,height:5,a:25,b:75,diameter:32,phase:'done',built};
assert.equal(reading(null),null);
for(const key of Object.keys(base)){
  const bad={...base};
  delete bad[key];
  assert.equal(reading(bad),null,key);
}
for(const key of Object.keys(built)){
  const parts={...built};
  delete parts[key];
  assert.equal(reading({...base,built:parts}),null,key);
  assert.equal(reading({...base,built:{...built,[key]:0}}),null,key);
}
for(const bad of [
  {phase:'run'},{phase:'pause'},{phase:'idle'},{built:{...built,wa:2,wb:1}},
  {built:{...built,wb:1}},{angle:-1},{angle:16},{angle:.5},{angle:NaN},
  {height:1.5},{height:6.5},{height:'5'},{height:2.1},{a:9},{a:10.5},
  {b:91},{a:78,b:21},{a:22,b:22},{a:25,b:30},{diameter:null},{diameter:'32'},
  {diameter:31.9},{diameter:32.1},{diameter:Infinity}
])assert.equal(reading({...base,...bad}),null);

// Independent reference: replace the starter by many short straight segments,
// integrating transit time via endpoint speeds on each chord. No analytic
// arc length, inverse table, or production time integral is used.
const speed=drop=>Math.sqrt(2*9.81*drop/(1+2/5));
function starter(h,sin,cos){
  let x=-.165,y=h,v=0,time=0,length=0;
  const panels=8192;
  for(let i=1;i<=panels;i++){
    const c=Math.cos(i*Math.PI/(2*panels)),nx=-.165*c,ny=h*c*c;
    const nv=speed((nx+.165)*sin+(h-ny)*cos);
    const ds=Math.hypot(nx-x,ny-y);
    time+=2*ds/(nv+v);
    length+=ds;
    x=nx;y=ny;v=nv;
  }
  return {time,length};
}

let readings=0,launches=0;
for(let angle=0;angle<=15;angle++)for(let height=2;height<=6;height+=.5){
  if(!include(angle===0?'uniform':'acceleration'))continue;
  const sin=Math.sin(Math.PI*angle/180),cos=Math.cos(Math.PI*angle/180),h=height*.01;
  const rolling=experiment(angle,h,.25,.75);
  const {time,length}=starter(h,sin,cos);
  near(rolling.join,time,1e-8);
  near(rolling.at(rolling.join).path,length);
  near(rolling.at(rolling.join).v,rolling.v0);
  near(rolling.at(rolling.stop).x,1);
  near(rolling.at(rolling.stop).path,length+1);
  assert.deepEqual(rolling.at(0),{x:-.165,y:h,t:-rolling.join,v:0,path:0});
  let last=0;
  for(let j=1;j<=32;j++){
    const t=rolling.join*j/32, ball=rolling.at(t), delta=1e-6;
    const before=rolling.at(t-delta),after=rolling.at(t+delta);
    near(ball.y,h*(ball.x/.165)**2);
    near(ball.v,speed((ball.x+.165)*sin+(h-ball.y)*cos));
    near((after.path-before.path)/(2*delta),ball.v,1e-8);
    near(Math.hypot(after.x-before.x,after.y-before.y)/(2*delta),ball.v,1e-8);
    assert.ok(ball.path>last);
    last=ball.path;
  }
  launches++;

  // Compute speeds independently at the two edges of each interruption,
  // then use the arithmetic mean for motion with constant acceleration.
  const velocity=x=>speed((x+.165)*sin+h*cos);
  const gateSpeed=x=>(velocity(x-.016)+velocity(x+.016))/2;
  for(const [a,b] of [[10,16],[10,90],[25,75],[84,90]]){
    const first=a/100,second=b/100;
    const va=gateSpeed(first),vb=gateSpeed(second);
    const mean=(velocity(first-.016)+velocity(second-.016))/2;
    const result=reading({...base,angle,height,a,b});
    const expected={angleDeg:angle,heightCm:height,gateACm:a,gateBCm:b,diameterMm:32,
      timeS:(second-first)/mean,blockAS:.032/va,blockBS:.032/vb,
      speedAMs:va,speedBMs:vb,meanMs:mean,accelerationMs2:9.81*sin/(1+2/5)};
    assert.deepEqual(Object.keys(result).sort(),Object.keys(expected).sort());
    for(const [key,value] of Object.entries(expected))near(result[key],value);
    if(angle===0)assert.equal(result.accelerationMs2,0);
    else assert.ok(result.blockAS>result.blockBS);
    const model=experiment(angle,h,first,second);
    for(const [gate,x] of [[model.A,first],[model.B,second]]){
      near(model.at(model.join+gate.start).x,x-.016);
      near(model.at(model.join+gate.end).x,x+.016);
      near(model.at(model.join+gate.mid).v,gate.velocity);
    }
    near(model.dt,expected.timeS);
    near(model.accel,expected.accelerationMs2);
    assert.deepEqual(reading({...base,angle,height,a,b}),result);
    const setup={angleDeg:angle,heightCm:height,gateACm:a,gateBCm:b};
    const average={angle,height,a,b,built,phase:'done',mode:'average'};
    const instant={...average,mode:'instant',diameter:32};
    // Live instrument readings from the interrupted beams. Check start,
    // running time, hold, change to B, reset and a skipped interruption.
    const live=t=>timerReading(instant,model,t);
    const {A,B}=model;
    const zero={gate:'A',unit:'ms',value:0,a:'ready',b:'ready'};
    assert.deepEqual(live(-model.join),zero);
    assert.deepEqual(live(A.start),{...zero,a:'blocked'});
    near(live(A.mid).value,expected.blockAS*500);
    near(live(A.end).value,expected.blockAS*1000);
    assert.equal(live(A.end).a,'clear');
    const mid=(A.end+B.start)/2;
    assert.equal(live(mid).gate,'A');
    near(live(mid).value,expected.blockAS*1000);
    assert.deepEqual(live(B.start),{...zero,gate:'B',a:'clear',b:'blocked'});
    near(live(B.mid).value,expected.blockBS*500);
    near(live(model.end).value,expected.blockBS*1000);
    assert.equal(live(model.end).gate,'B');
    assert.equal(live(B.end).b,'clear');
    assert.deepEqual(live(-model.join),zero);
    const clock=t=>timerReading(average,model,t);
    assert.deepEqual(clock(0),{...zero,gate:'A → B',unit:'s'});
    near(clock(mid).value,mid-A.start);
    near(clock(B.start).value,expected.timeS);
    near(clock(model.end).value,expected.timeS);
    assert.equal(timerReading({...instant,built:{...built,wb:1}},model,0).value,null);
    assert.equal(timerReading({...average,b:a+5},model,0).value,null);
    const separate=[
      [average,{...setup,distanceM:second-first,timeS:expected.timeS,meanMs:mean}],
      [instant,{...setup,diameterMm:32,blockAS:.032/va,blockBS:.032/vb,speedAMs:va,speedBMs:vb,accelerationMs2:expected.accelerationMs2}]
    ];
    for(const [state,want] of separate){
      const actual=reading(state);
      assert.deepEqual(Object.keys(actual).sort(),Object.keys(want).sort());
      for(const [key,value] of Object.entries(want))near(actual[key],value);
      assert.deepEqual(reading(structuredClone(state)),actual);
      assert.equal(reading({...state,built:{...built,wb:1}}),null);
      readings++;
    }
    assert.equal(reading({...average,diameter:32}),null);
    assert.equal(reading({...average,mode:'instant'}),null);
    assert.equal(reading({...instant,mode:'unknown'}),null);
  }
}
assert.equal(launches,(include('uniform')?9:0)+(include('acceleration')?135:0));
console.log(`PASS rail v136: ${launches} launches, ${readings} repeated measurements, optical timing, assembly, caliper, limits and rolling distance.`);
