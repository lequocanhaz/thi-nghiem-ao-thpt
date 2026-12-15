import assert from 'node:assert/strict';
import {simulate, targetSpeed, suggestedSpeed} from '../dist/l3/hoops-motion.js';

const shot=(angleDeg,distanceM,speedMs)=>simulate({angleDeg,distanceM,speedMs});
const close=(value,reference,tolerance=1e-9)=>assert.ok(Math.abs(value-reference)<tolerance,
  `got ${value}, expected ${reference} ± ${tolerance}`);
const radius=.12*1.15;
const rimGap=p=>Math.hypot(Math.abs(p.x)-.27439,p.y-3.0365)-.1495;
const boardGap=p=>Math.hypot(p.x-.381,Math.max(2.8956-p.y,0,p.y-3.9624))-radius;

// Independently compute the time to reach the basket and the full free
// parabola from x. The simulator instead solves vertical crossing events.
for(const [angle,d] of [[60,3],[55,4.2],[50,7.24],[74,2],[54,11]]){
  const a=angle*Math.PI/180;
  const dt=Math.sqrt((2+d*Math.tan(a)-3.048)/4.905);
  const vx=d/dt;
  const vy=(1.048+4.905*dt**2)/dt;
  const v=targetSpeed(angle,d);
  close(v,Math.hypot(vx,vy));
  const s=shot(angle,d,v);
  assert.equal(s.scored,true);
  assert.deepEqual(s.contacts,[]);
  close(s.scoreTime,dt);
  close(s.peakM,2+vy*vy/19.62);
  const p=s.at(dt);
  close(p.x,0);
  close(p.y,3.048);
  assert.ok(p.vy<0);
  assert.ok(s.duration>dt);
  close(s.at(s.duration).x,0);
}

// Never promise a hit if the angle is too flat, beyond the dial's limits
// or the finite ball would clip the front edge even on a centre line.
for(const [a,d] of [[15,1.5],[80,11],[45,3.8],[NaN,4],[50,0]]){
  assert.equal(targetSpeed(a,d),null);
  assert.equal(suggestedSpeed(a,d),null);
}
assert.equal(shot(45,3.8,Math.sqrt(9.81*3.8**2/(3.8-1.048))).hitRim,true);
for(const [a,d,v] of [[14,4,6],[81,4,6],[60,1.4,6],[60,11.1,6],[60,3,2.9],[60,3,13.1],[60,3,NaN]])
  assert.throws(()=>shot(a,d,v),RangeError);

// At 39° and 10.24 m the nearest tick (10.84) misses. Test suggestions
// at centimetre spacing to catch quantisation errors near grazing angles.
assert.equal(shot(39,10.24,10.84).scored,false);
assert.equal(suggestedSpeed(39,10.24),10.85);
let hints=0;
for(let angle=15;angle<=80;angle++)for(let i=150;i<=1100;i++){
  const d=i/100,v=suggestedSpeed(angle,d);
  if(v===null)continue;
  close(v,Number(v.toFixed(2)));
  const s=shot(angle,d,v);
  assert.ok(s.scored && !s.contacts.length);
  hints++;
}
assert.ok(hints>29000);

for(const [a,d,v] of [[55,4.19,7.29],[50,7.24,9.06]]){
  const direct=shot(a,d,v);
  assert.ok(direct.scored && !direct.hitBoard && !direct.hitRim);
  assert.equal(shot(a,d,5).scored,false);
  close(direct.at(direct.duration).y,radius);
  // These rounded shots enter slightly off-centre. The net guides the ball
  // toward the centre until the remaining horizontal motion ceases at exit.
  const vyNet=.72*direct.at(direct.scoreTime).vy;
  const tNet=direct.scoreTime+(vyNet+Math.sqrt(vyNet**2+19.62*.52578))/9.81;
  close(direct.at(tNet).y,3.048-.52578);
  assert.ok(Math.abs(direct.at(tNet-1e-6).vx)>1e-5);
  assert.equal(direct.at(tNet+1e-6).vx,0);
}
const bank=shot(55,4.2,7.70), rim=shot(55,4.2,7.1);
assert.ok(bank.scored && bank.hitBoard && !bank.hitRim);
assert.ok(!rim.scored && rim.hitRim && !rim.hitBoard);
const tBoard=4.443/(7.70*Math.cos(55*Math.PI/180));
close(bank.firstImpactTime,tBoard);
const incoming=bank.at(tBoard-1e-6), outgoing=bank.at(tBoard+1e-6);
close(outgoing.vx,-.77*incoming.vx);
close(outgoing.vy,incoming.vy-1.962e-5);
const end=shot(15,11,3);
close(end.duration,(3*Math.sin(Math.PI/12)+Math.sqrt(9*Math.sin(Math.PI/12)**2+19.62*(2-radius)))/9.81);
assert.equal(end.exit,'floor');
for(const [s,x] of [[shot(15,1.5,13),1.6],[shot(48,1.5,13),-12.73]]){
  assert.equal(s.exit,'out');
  close(s.at(s.duration).x,x);
}
const rattle=shot(36,5.1,9.1);
assert.ok(rattle.contacts.length>10 && rattle.exit==='floor');
assert.equal(shot(31,1.5,11.9).scored,false); // ascending from below

let tested=0;
function verify(a,d,v){
  const s=shot(a,d,v);
  const vx=v*Math.cos(a*Math.PI/180), vy=v*Math.sin(a*Math.PI/180);
  const limit=s.firstImpactTime??s.scoreTime??s.duration;
  for(const part of [0,.1,.45,.999]){
    const t=part*limit, p=s.at(t);
    close(p.x,vx*t-d);
    close(p.y,2+vy*t-4.905*t*t);
    close(p.vx,vx);
    close(p.vy,vy-9.81*t);
  }
  assert.ok(s.duration>0 && Number.isFinite(s.duration));
  let last=0;
  for(const {kind,time} of s.contacts){
    assert.ok(time>last && time<=s.duration);
    const p=s.at(time);
    close(kind==='board'?boardGap(p):rimGap(p),0,1e-7);
    last=time;
  }
  if(s.scored){
    const p=s.at(s.scoreTime);
    close(p.y,3.048);
    assert.ok(p.vy<0 && Math.abs(p.x)<=.12489+1e-8);
    assert.ok(s.scoreTime>last && s.scoreTime<s.duration);
  }else assert.equal(s.scoreTime,null);
  const p=s.at(s.duration);
  if(s.exit==='floor')close(p.y,radius);
  assert.deepEqual(s.at(-1),s.at(0));
  assert.deepEqual(s.at(s.duration+1),p);
  for(let i=0;i<=80;i++){
    const p=s.at(s.duration*i/80);
    assert.ok([p.x,p.y,p.vx,p.vy].every(Number.isFinite));
    assert.ok(p.y>=radius-1e-8 && p.y<=s.peakM+1e-8);
    assert.ok(p.x>=-12.73-1e-8 && p.x<=1.6+1e-8);
    assert.ok(rimGap(p)>-1e-7 && boardGap(p)>-1e-7);
  }
  tested++;
}
for(const d of [1.5,2.5,3.5,4.2,7.24,9,11])
  for(const a of [15,30,45,50,55,60,70,80])
    for(let i=30;i<=130;i++)verify(a,d,i/10);
// Additional lower and upper board corners, rim bounce and prolonged rattle.
for(const args of [[26,1.5,12.1],[52,1.5,12.1],[55,4.2,7.41],[36,5.1,9.1]])verify(...args);
console.log('PASS basketball: '+tested+' trajectories, '+hints+' verified hints, board, rim, net and bounds.');

// A jump supplies the release height. The plush paws rotate only.
const T=await import('../dist/vendor/three.module.min.js');
const {createPlayer}=await import('../dist/l3/hoops-player.js');
const actor=createPlayer(T,new T.Scene());
const paws=actor.player.children.filter(c=>c.name==='Plush paw');
assert.equal(paws.length,2);
for(const paw of paws){
  paw.geometry.computeBoundingSphere();
  assert.ok(paw.geometry.boundingSphere.radius<=.175);
}
for(let i=0;i<=300;i++){
  const p=actor.pose(Math.min(1,i/100),Math.max(0,(i-100)/100),i>=200,1);
  assert.ok([p.x,p.y,p.z].every(Number.isFinite));
  for(const paw of paws)assert.deepEqual(paw.scale.toArray(),[1,1,1]);
  if(i===100)assert.ok(p.distanceTo(new T.Vector3(0,2,0))<1e-8);
}
console.log('PASS fixed-size plush paws and 2 m release position.');
