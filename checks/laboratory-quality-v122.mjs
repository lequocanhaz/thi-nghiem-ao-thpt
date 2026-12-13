import assert from 'node:assert/strict';
import {drawingSize, modes} from '../dist/l3/laboratory-quality.js';

for(const [mode,width] of Object.entries(modes)) {
  if(mode==='auto') continue;
  assert.deepEqual(drawingSize(1280,720,mode,1,false,8192),[width,width*9/16]);
  assert.deepEqual(drawingSize(360,640,mode,3,true,8192),[width*9/16,width]);
  for(const [w,h] of [[320,280],[4096,400],[1300,700],[3840,2160]]) {
    const [x,y]=drawingSize(w,h,mode,3,true,2048);
    assert.ok(x<=2048 && y<=2048 && x<=width && y<=width);
    assert.ok((x-.5)*(y-.5)<=width**2*9/16);
    assert.ok(Math.abs(x*h-y*w)<=(w+h)/2);
  }
}
assert.deepEqual(drawingSize(1280,720,'4k',1,false,2048),[2048,1152]);
assert.deepEqual(drawingSize(400,300,'auto',3,false,4096),[1200,900]);
assert.deepEqual(drawingSize(400,300,'auto',3,true,4096),[1200,900]);
assert.deepEqual(drawingSize(400,300,'auto',1,true,4096),[800,600]);
assert.deepEqual(drawingSize(1000,560,'auto',1,true,4096),[2000,1120]);
for(const active of [true,false]) {
  const [x,y]=drawingSize(3840,2160,'auto',2,active,8192);
  assert.ok((x-.5)*(y-.5)<=(active?2_400_000:6_000_000));
}
console.log('WebGL drawing size, portrait/landscape, device limits and dynamic resolution passed.');
