import assert from 'node:assert/strict';
import {
  camera_defocusPractice as camera,eye_correctionPractice as eye,
  spherical_aberrationPractice as spherical,chromatic_lensPractice as chromatic,focusRays,
} from '../dist/l3/focus-optics-practice.js';

const round=(x,dp=4)=>Number(x.toFixed(dp))||0;
function prepare(practice,extra=true){
  let s=practice.initial();
  const blocked=()=>assert.equal(practice.apply(s,{type:'read'}).state,undefined);
  const use=(type,value)=>{
    const result=practice.apply(s,{type,value});
    assert.ok(result.state,JSON.stringify({lab:practice.id,type,value,s,feedback:result.message}));
    s=result.state;
    assert.ok(practice.validate(s));
  };
  blocked();
  for(const component of ['source','optic','detector','power',...(extra?['extra']:[])])use(component);
  function read(){
    use('read');
    const result=practice.measure(s);
    assert.ok(practice.validateReading(s,result));
    assert.ok(!practice.validateReading(s,{...result,extra:0}));
    return result;
  }
  return {use,read,blocked,state:()=>s};
}
const counters={camera:0,eye:0,spherical:0,chromatic:0};

{
  const b=prepare(camera,false);
  b.blocked();
  b.use('extra');
  for(const object of [50,80,150,300,500]){
    for(const focus of [50,100,200,300,500]){
      for(const fNumber of [14,25,40,80,160]){
        b.use('object',object);b.use('focus',focus);b.use('fNumber',fNumber);
        const actualImageDistance=1/(.02-.1/object);
        const sensor=1/(.02-.1/focus);
        const aperture=500/fNumber;
        const diameter=aperture*Math.abs(sensor/actualImageDistance-1);
        assert.deepEqual(b.read(),{objectM:object/100,focusM:focus/100,fNumber:fNumber/10,
          apertureMm:round(aperture),sensorMm:round(sensor),blurMm:round(diameter)});
        counters.camera++;
      }
    }
  }
}
for(const farPoint of [20,30,50,100,150,300,500]){
  const b=prepare(eye,false);
  b.use('farPoint',farPoint);
  for(const object of [20,25,50,100,200,500].filter(distance=>distance<=farPoint)){
    b.use('object',object);
    const accommodation=Math.round((100/object-100/farPoint)*100);
    b.use('accommodation',accommodation);
    const row=b.read();
    assert.equal(row.glassesD,0);
    assert.equal(row.accommodationD,accommodation/100);
    assert.ok(row.blurMm<.0005);
    counters.eye++;
  }
  b.use('infinity');b.use('accommodation',0);b.blocked();
  b.use('extra');b.use('glasses',Math.round(-10000/farPoint));
  const row=b.read();
  assert.equal(row.objectInverseM,0);
  assert.ok(Math.abs(row.glassesD+100/farPoint)<=.00500001);
  assert.ok(row.blurMm<.0005);
  counters.eye++;
}
{
  const b=prepare(spherical,false);
  b.blocked();
  b.use('extra');
  for(const ratio of [5,10,20,40,60,80]){
    for(const radius of [10,25,50,100]){
      for(const index of [120,130,150,180,200]){
        b.use('heightRatio',ratio);b.use('radius',radius);b.use('index',index);
        const q=ratio/100,r=radius/10,n=index/100;
        const surface=r*(1-Math.sqrt(1-q**2));
        const tanAngleDifference=(q/Math.sqrt(1-q**2)-q/Math.sqrt(n*n-q*q))/
          (1+q*q/(Math.sqrt(1-q**2)*Math.sqrt(n*n-q*q)));
        const focus=round(surface+q*r/tanAngleDifference,2);
        b.use('screen',Math.round(focus*100));
        const row=b.read();
        assert.equal(row.focusCm,focus);
        assert.equal(row.shiftCm,round(focus-n*r/(n-1)));
        const [low,high]=focusRays(spherical.id,b.state());
        assert.ok(Math.abs(high.out[1][1]-low.out[1][1])<.0101);
        counters.spherical++;
      }
    }
  }
}
{
  const b=prepare(chromatic,false);
  b.blocked();
  b.use('extra');
  for(let wavelength=400;wavelength<=700;wavelength+=10){
    for(const radius of [10,15,20,25,30,40]){
      b.use('wavelength',wavelength);b.use('curvature',radius);
      const n=1.5+4000/wavelength**2;
      const theoretical=radius/(2*n-2);
      const observed=round(theoretical,2);
      b.use('screen',Math.round(observed*100));
      const row=b.read();
      assert.equal(row.focusCm,observed);
      assert.equal(row.index,round(n,5));
      assert.equal(row.shiftMm,round(10*(observed-radius/(1+8000/550**2)),1));
      counters.chromatic++;
    }
  }
}
console.log('PASS optical focus independent model cases',counters);
