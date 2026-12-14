import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.min.js';
import {mountEnergy3D} from '../dist/l3/energy-skate-three.js';
import {decorateClassroom} from '../dist/l3/lab-decor.js';
import {skateAt} from '../dist/l3/energy-sample.js';

// Exercise the real mount, support geometry and cursor uniforms without a GPU.
const ctx=new Proxy({}, {get:()=>()=>ctx});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
const bounds=o=>new T.Box3().setFromObject(o);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,a+' != '+b);
for(const clientWidth of [280,1122]){
  const scene=new T.Scene(),group=new T.Group(),scenery=new T.Group();
  scene.add(group,scenery);
  const settings={massKg:40,releaseM:5};
  let sample=skateAt(settings,0),rider,deck;
  const bench=mountEnergy3D({THREE:T,group,stage:{clientWidth,append(){}},
    getState:()=>({phase:'paused'}),t:pair=>pair[0],
    apparatus:{markers:Array.from({length:5},()=>({})),flatMarkers(){},skateSample:()=>sample},
    register(obj,{id}){
      if(id==='energy:rider')rider=obj;
      if(id==='energy:deck')deck=obj;
    }
  });
  bench.paint();
  const base=bounds(bench.support);
  scenery.position.y=base.min.y;
  bench.mountRoom(scene,scenery);
  const width=bench.view.plotWidth;
  const map=new T.CanvasTexture(document.createElement('canvas'));
  const graph=new T.Mesh(new T.PlaneGeometry(width,width/3),new T.MeshBasicMaterial({map}));
  const display=bench.placeDisplay(T,scene,graph,base.min.y);
  const plot={wide:false};
  bench.bindPlot(graph,plot);
  const shader={uniforms:{},fragmentShader:'#include <map_fragment>'};
  graph.material.onBeforeCompile(shader);
  const cursor=shader.uniforms.cursor.value;
  scene.updateMatrixWorld(true);
  const screen=bounds(display),top=bounds(scene.getObjectByName('Worktop'));
  for(const box of [base,screen]){
    close(box.min.y,top.max.y);
    for(const axis of ['x','z'])assert.ok(box.min[axis]>=top.min[axis]&&box.max[axis]<=top.max[axis]);
  }
  assert.ok(screen.min.z>base.max.z);
  const ratio=(screen.max.x-screen.min.x)/(base.max.x-base.min.x);
  assert.ok(ratio<(clientWidth<660?.65:.425));
  const render=()=>bench.renderScene({domElement:{},render(){}},scene,null,false);
  render();
  const version=map.version;
  const wheels=rider.getObjectsByProperty('name','Wheels');
  assert.equal(wheels.length,2);
  deck.geometry.computeBoundingBox();
  const maxY=deck.geometry.boundingBox.max.y;
  const contact=new T.Vector3();
  for(let leg=0;leg<2;leg++)for(let i=0;i<=100;i++){
    sample=skateAt(settings,i/100,leg);
    bench.paint();
    render();
    // Each axle sits one wheel radius above its contact in board space.
    // Both contacts must be on the ellipse and within the physical lips.
    for(const wheel of wheels){
      contact.copy(wheel.position);
      contact.y-=.092;
      wheel.parent.localToWorld(contact);
      close((contact.x/10)**2+((contact.y-5)/5)**2,1);
      assert.ok(contact.y<=maxY);
    }
    close(rider.position.y,sample.heightM);
    close((cursor.x-252)/(1444-252),i/100);
    close((390-cursor.z)/(390-cursor.y),sample.speedMs**2/(2*9.81*5));
    close((390-cursor.w)/(390-cursor.y),rider.position.y/5);
    assert.equal(map.version,version);
  }
  plot.wide=true;
  render();
  assert.ok(map.version>version);
  close((390-cursor.y)/(390-142),.8);
  bench.destroy();
  assert.equal(scenery.visible,true);
}
console.log('PASS classroom 3D: desktop and portrait footprints, chart size, 404 rider positions, 808 wheel contacts, energy markers and stable grid.');

// Static display pieces must stay on the worktop, behind the instruments.
// Keep the glass separate, and batch even the individual petals.
const displays=new Set();
for(const theme of ['mechanics','optics','thermal','electric']){
  for(const sill of [false,true]){
    const root=new T.Group();
    decorateClassroom(T,root,theme,{sill,sideX:12});
    root.updateMatrixWorld(true);
    const left=root.getObjectByName('Flowers and books'),right=root.getObjectByName('Water and instruments');
    assert.ok(left&&right);
    assert.equal(left.children.length+right.children.length,3);
    for(const display of [left,right]){
      const box=bounds(display);
      close(box.min.y,sill?2.646:0);
      assert.ok(box.min.z>=(sill?-.56:-1.55)&&box.max.z<=(sill?.63:1.55));
      if(!sill)assert.ok(Math.max(Math.abs(box.min.x),Math.abs(box.max.x))<=14.975);
      for(const mesh of display.children){
        assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius));
        assert.notEqual(mesh.raycast,T.Mesh.prototype.raycast);
      }
    }
    if(sill)displays.add(right.children[0].geometry.index.count);
  }
}
assert.equal(displays.size,4);
console.log('PASS four subject displays on side worktops and window ledges, batched geometry outside instrument picking.');
