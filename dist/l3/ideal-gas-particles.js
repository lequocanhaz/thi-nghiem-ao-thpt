import * as T from '../vendor/three.module.min.js';
import {bottom,height,radius} from './ideal-gas-hardware.js?v=160';

export function makeParticles(moving,{piston,paint,flat,mesh}){
const pi=Math.PI,maxCount=192;
let state,count=0,impacts=false,trails=true;
let seed=9789;
function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
function gaussian(){return Math.sqrt(-2*Math.log(Math.max(1e-10,random())))*Math.sin(2*pi*random())}
const rad=.102,limit=radius-rad,N=new T.Vector3(0,1,0),particles=[];
const sapphire=paint(0x004fff,.26,.128,{emissive:0x001d7c,emissiveIntensity:.43});
const balls=new T.InstancedMesh(new T.SphereGeometry(rad,28,18),sapphire,maxCount);
balls.instanceMatrix.setUsage(T.DynamicDrawUsage);balls.frustumCulled=false;moving.add(balls);
const streakMat=new T.MeshBasicMaterial({color:0x038bfa,toneMapped:false,transparent:true,opacity:.67,depthWrite:false});
const tracks=new T.InstancedMesh(new T.CylinderGeometry(.035,.003,1,9),streakMat,maxCount);
tracks.renderOrder=1;tracks.frustumCulled=false;moving.add(tracks);
const impactsMat=flat(0xffa01e,{transparent:true,opacity:.7,depthWrite:false});
const flashes=Array.from({length:19},()=>{const o=mesh(moving,new T.RingGeometry(.8,1,32),impactsMat,0,0,0,false);o.visible=false;o.material=o.material.clone();o.material.side=T.DoubleSide;o.renderOrder=3;return {o,t:0}});
impactsMat.dispose();
let fi=0;
function flash(p,n){
 if(!impacts)return;
 const a=flashes[fi++%flashes.length];
 a.t=.22;a.o.position.copy(p).addScaledVector(n,rad*.93);a.o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),n);a.o.visible=true
}
const downY=new T.Vector3(0,-1,0),D=new T.Vector3(),S=new T.Vector3(),vel=new T.Vector3(),A=new T.Object3D();
function init(){
 if(!particles.length)seed=9789;
 particles.length=Math.min(count,particles.length);
 for(let i=particles.length;i<count;i++){
  let p;
  do{const r=Math.sqrt(random())*limit,phi=2*pi*random();p=new T.Vector3(r*Math.cos(phi),bottom+rad+random()*(state.V*height-2*rad),r*Math.sin(phi))}while(particles.some(o=>o.p.distanceToSquared(p)<rad*rad*4.25));
  particles.push({p,v:new T.Vector3(gaussian(),gaussian(),gaussian()).multiplyScalar(state.rms/Math.sqrt(3))});
  balls.setColorAt(i,new T.Color(i%3===0?0x98efff:0xf7fbff))
 }
 balls.instanceColor.needsUpdate=true;
 const mean=particles.reduce((a,b)=>a.add(b.v),new T.Vector3()).divideScalar(count);
 for(const a of particles)a.v.sub(mean);
 for(const a of flashes)a.o.visible=false;
}
function thermalise(){
 const total=particles.reduce((sum,a)=>sum+a.v.lengthSq(),0),factor=Math.sqrt(state.rms**2*count/total);
 for(const b of particles)b.v.multiplyScalar(factor)
}
function constrain(a){
 const {p,v}=a,L=Math.hypot(p.x,p.z);
 if(L>limit){S.set(p.x/L,0,p.z/L);p.addScaledVector(S,limit-L);
  if(v.dot(S)>0){v.reflect(S);flash(p,S)}
 }
 const top=piston.position.y-rad;
 if(p.y>top){p.y=top;if(v.y>0){v.y*=-1;flash(p,N)}}
 if(p.y<bottom+rad){p.y=bottom+rad;if(v.y<0){v.y*=-1;flash(p,downY)}}
}
function move(dt){
 for(const a of particles){a.p.addScaledVector(a.v,dt*.00482);constrain(a)}
 for(let i=0;i<count;i++)for(let j=i+1;j<count;j++){
  const a=particles[i],b=particles[j],d2=D.subVectors(a.p,b.p).lengthSq();
  if(d2>=4*rad*rad||d2<1e-15)continue;
  const d=Math.sqrt(d2);D.divideScalar(d);
  const u=vel.subVectors(a.v,b.v).dot(D);
  if(u<0){a.v.addScaledVector(D,-u);b.v.addScaledVector(D,u)}
  a.p.addScaledVector(D,rad-d*.5);b.p.addScaledVector(D,d*.5-rad);constrain(a);constrain(b)
 }
}
function showParticles(dt){
 for(let i=0;i<count;i++){
  const {v,p}=particles[i];A.position.copy(p);A.scale.setScalar(1);A.quaternion.identity();A.updateMatrix();balls.setMatrixAt(i,A.matrix);
  if(!trails)continue;
  const speed=v.length(),u=D.copy(v).divideScalar(speed||1);
  const dy=u.y>0?(p.y-bottom)/u.y:u.y<0?(piston.position.y-p.y)/-u.y:10;
  const a=u.x*u.x+u.z*u.z,b=p.x*u.x+p.z*u.z,c=p.x*p.x+p.z*p.z-radius*radius;
  const dh=a>0?(b+Math.sqrt(Math.max(0,b*b-a*c)))/a:10;
  const len=Math.min(speed*.00091,dy,dh,.8);
  A.position.addScaledVector(u,-len*.5);A.quaternion.setFromUnitVectors(N,u);A.scale.set(1,len,1);A.updateMatrix();tracks.setMatrixAt(i,A.matrix);
 }
 tracks.visible=trails;balls.instanceMatrix.needsUpdate=true;if(trails)tracks.instanceMatrix.needsUpdate=true;
 for(const a of flashes)if(a.o.visible){
  a.t-=dt;if(a.t<=0||!impacts)a.o.visible=false;
  a.o.material.opacity=Math.max(0,a.t/.22);a.o.scale.setScalar(.113+(.22-a.t)*.6)
 }
}

return {
 set(data){
  const old=state;
  state=data;
  if(data.kit!==5){particles.length=count=0;return}
  const next=Math.min(maxCount,Math.round(data.n*400));
  if(old?.V!==state.V&&count){
   const ratio=(state.V*height-2*rad)/(old.V*height-2*rad);
   for(const {p} of particles)p.y=bottom+rad+(p.y-bottom-rad)*ratio;
   for(const a of flashes)a.o.visible=false;
  }
  if(count!==next){
   balls.count=tracks.count=count=next;init();
  }
  thermalise()
 },
 draw(dt,lines,hits){
  trails=lines;impacts=hits;
  if(dt>0){
   const steps=Math.ceil(dt/.009);
   for(let i=0;i<steps;i++)move(dt/steps)
  }
  showParticles(dt)
 },
 speeds(){return particles.map(x=>x.v.length())}
};
}
