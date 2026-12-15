import assert from 'node:assert/strict';
import {trace,projectionBounds,fieldAt} from '../dist/l3/electric-projector-field.js';
import {practice,sample} from '../dist/l3/electric-volume.js';
import {charge,sourceKeys} from '../dist/l3/electric-map.js';

const sources=s=>sourceKeys(s).map(k=>({x:100*s[k].xM,y:100*s[k].zM,z:-100*s[k].yM,q:charge(s,k)}));
function expected(q,p){
  const v=[0,0,0];
  for(const {x,y,z,q:n} of q){
    const d=[p[0]-x,p[1]-y,p[2]-z],len=Math.hypot(...d);
    for(let j=0;j<3;j++)v[j]+=89875.517923*n*d[j]/len**3;
  }
  return v;
}
let segments=0;
function verify(q){
  const bounds=projectionBounds(q),paths=trace(q,bounds);
  assert.ok(paths.length>4);
  let top=0;
  for(const path of paths){
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],mid=b.map((x,j)=>(x+a[j])/2);
      assert.ok(b[1]<=bounds.ymax+1e-8&&b[1]>=bounds.ymin-1e-8&&Math.abs(b[0])<=bounds.xmax+1e-8&&Math.abs(b[2])<=bounds.zmax+1e-8);
      const unit=b.map((x,j)=>x-a[j]),e=expected(q,mid);
      const cos=unit.reduce((sum,x,j)=>sum+x*e[j],0)/(Math.hypot(...unit)*Math.hypot(...e));
      assert.ok(cos>.98,'each segment must point along the 3D field');
      segments++;
      top=Math.max(top,a[1],b[1]);
    }
  }
  assert.ok(top>=43.99,'field should continue above the 30 cm placement limit');
}
for(const value of ['single','negative','like','dipole']){
  const state=practice.apply(practice.initial(),{type:'preset',value}).state;
  for(const k of sourceKeys(state))state[k].zM=.30;
  const q=sources(state),p=state.probe,f=sample(state);
  const e=fieldAt(q,p.xM*100,p.zM*100,-100*p.yM);
  assert.ok(Math.hypot(e[0]-f.ex,e[1]-f.ez,e[2]+f.ey)<1e-5);
  verify(q);
}
for(const x of [-34,34])for(const z of [-18,18])verify([{x,y:30,z,q:-5}]);
assert.deepEqual(trace([],projectionBounds([])),[]);
console.log('PASS electric projection v140: max height and all corners,',segments,'3D field segments.');
