import assert from 'node:assert/strict';
import {Object3D} from '../dist/vendor/three.module.min.js';
import {createFlights,tapSlop} from '../dist/l3/assembly-flight.js';

const saved=globalThis.matchMedia;
try {
  const media={matches:false};
  globalThis.matchMedia=()=>media;
  const flights=createFlights(),part=new Object3D(),other=new Object3D();
  const start=part.position.clone().set(3,0,-2);
  const finish=part.position.clone().set(-1,1,2);
  const angle=part.rotation.clone().set(0,0,Math.PI/2);
  const trace=[];
  flights.move(part,{from:start,to:finish,toRotation:angle,duration:400,onUpdate:u=>trace.push(u)});
  flights.tick(5000);
  assert.ok(part.position.equals(start));
  flights.tick(9000);
  assert.ok(trace.at(-1)>0&&trace.at(-1)<.1);
  for(let t=9016;t<=9400;t+=16){
    flights.tick(t);
    assert.ok(part.position.y>=0);
  }
  assert.ok(part.position.equals(finish));
  assert.equal(part.rotation.z,angle.z);
  assert.ok(trace.every((v,i)=>!i||v>=trace[i-1]));
  assert.equal(trace.filter(v=>v===1).length,1);
  assert.equal(flights.tick(9500),false);

  flights.move(part,{to:start});
  flights.move(other,{to:finish});
  flights.tick(0);flights.tick(50);
  const held=part.position.clone();
  flights.cancel(part);
  flights.finish();
  assert.ok(part.position.equals(held)&&other.position.equals(finish));
  assert.equal(flights.active,false);
  flights.move(part,{to:start});
  flights.move(part,{to:finish});
  flights.finish();
  assert.ok(part.position.equals(finish));

  flights.move(part,{to:start});
  media.matches=true;
  flights.tick(1);
  assert.ok(part.position.equals(start));
  flights.move(other,{to:start});
  assert.ok(other.position.equals(start)&&!flights.active);
  assert.ok(tapSlop({pointerType:'touch'})>tapSlop({pointerType:'mouse'}));
  console.log('PASS assembly motion, delayed frames, simultaneous parts, cancellation, rapid retarget, reduced motion');
} finally {
  if(saved===undefined)delete globalThis.matchMedia;
  else globalThis.matchMedia=saved;
}
