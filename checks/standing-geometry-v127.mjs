import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {mountBench3D} from '../dist/l3/standing-three.js';
import {standingModel,standingFrame} from '../dist/l3/standing-model.js';

// No rasterization here. Exercise the actual Three.js scene graph, including
// the compact layout and both extreme extensions of the telescoping stand.
const ctx=new Proxy({}, {get:()=>()=>ctx});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b);
const bounds=o=>new T.Box3().setFromObject(o);
function restsOn(item,surface){
  const box=bounds(item);
  close(box.min.y,surface.max.y);
  for(const axis of ['x','z'])assert.ok(box.min[axis]>=surface.min[axis]&&box.max[axis]<=surface.max[axis]);
}
let cases=0;
for(const clientWidth of [300,950]){
  const scene=new T.Scene(),scenery=new T.Group();
  const group=new T.Group(), instruments=new Map();
  scene.add(group,scenery);
  let update,state;
  const apparatus={en:false,labels:{checked:true},graph:document.createElement('canvas'),attach(fn){update=fn;}};
  const bench=mountBench3D({group,apparatus,stage:{clientWidth},requestRender(){},
    register(o,h){instruments.set(h.id,o);},getState:()=>state});
  const base=group.getObjectByName('Standing bench surface');
  const body=group.getObjectByName('Standing generator');
  const graph=group.getObjectByName('Standing wave display');
  const probe=instruments.get('sw-probe'), ruler=instruments.get('sw-ruler');
  // The room must stay outside the group used for picking and camera fitting.
  const fit=bounds(group);
  fit.getCenter(scenery.position);
  scenery.position.y=bounds(bench.support).min.y;
  bench.mountRoom(scene,scenery);
  scene.updateMatrixWorld(true);
  assert.equal(scenery.visible,false);
  assert.equal(group.getObjectByName('Worktop'),undefined);
  assert.ok(bounds(group).equals(fit));
  const top=bounds(scene.getObjectByName('Worktop')),floor=bounds(scene.getObjectByName('Tile floor'));
  const feet=scene.getObjectsByProperty('name','Foot');
  assert.equal(feet.length,4);
  for(const foot of feet)restsOn(foot,floor);
  for(const medium of ['string','spring'])for(let length=50;length<=200;length++){
    state={...standingModel.initial(),medium,length,running:true,red:true,black:true,mode:3,probeX:1000*(1/3)};
    const sample=standingFrame(state,.2);
    update(state,sample,true,null,false,false);
    if(length===100){
      const trace=group.getObjectByName('String exposure');
      assert.equal(trace.visible,false);
      update(state,sample,true,null,false,false,1);
      assert.equal(trace.visible,medium==='string');
      update(state,sample,true,null,false,false,0);
      assert.equal(trace.visible,false);
    }
    group.updateMatrixWorld(true);
    const y=bounds(base).max.y;
    close(y,0);
    close(bounds(bench.support).min.y,-.198);
    restsOn(bench.support,top);
    const stands=group.getObjectsByProperty('name','Laboratory retort stands').filter(o=>o.visible);
    assert.equal(stands.length,1);
    for(const item of [body,graph,stands[0]])close(bounds(item).min.y,y);
    const v=probe.getWorldPosition(new T.Vector3());
    const h=ruler.getWorldPosition(new T.Vector3());
    close(v.y-h.y,4.8*length*(.5-1/3)*body.parent.scale.y);
    // Advancing animation should move neither the feet nor this exact node,
    // and must not upload a new grid texture.
    const map=instruments.get('sw-plot').material.map,version=map.version;
    update(state,standingFrame(state,.58),true,null,false,false);
    close(probe.getWorldPosition(new T.Vector3()).distanceTo(v),0);
    assert.equal(map.version,version);
    cases++;
  }
  bench.destroy();
  assert.equal(scenery.visible,true);
  assert.equal(update,null);
}
console.log('PASS standing 3D: '+cases+' support contacts, classroom footprint, floor contact, teardown, node positions and unchanged chart textures.');
