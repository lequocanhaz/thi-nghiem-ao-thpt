import assert from 'node:assert/strict';
import {
  imagingRays,magnifierPractice,microscopePractice,pinholePractice,separated_lensesPractice,telescopePractice,
} from '../dist/l3/imaging-rail-practice.js';

const round=(n,digits=3)=>Number(n.toFixed(digits))||0;
function bench(practice,two=false){
  let s=practice.initial();
  const blocked=()=>assert.equal(practice.apply(s,{type:'read'}).state,undefined);
  function apply(type,value){
    const result=practice.apply(s,{type,value});
    assert.ok(result.state,JSON.stringify({id:practice.id,type,value,state:s,feedback:result.message}));
    assert.ok(practice.validate(result.state));
    s=result.state;
  }
  blocked();
  for(const part of ['source','first',...(two?['second']:[]),'detector','power'])apply(part);
  function capture(){
    apply('read');
    const reading=practice.measure(s);
    assert.ok(practice.validateReading(s,reading));
    assert.ok(!practice.validateReading(s,{...reading,unexpected:1}));
    return reading;
  }
  return {apply,blocked,capture,state:()=>s};
}
function collimated(id,b){
  const angles=imagingRays(id,b.state()).map(({out})=>{
    const [a,c]=out.slice(-2);
    return (c[1]-a[1])/(c[0]-a[0]);
  });
  assert.ok(Math.abs(angles[0]-angles[1])<.002,JSON.stringify({id,angles}));
}

const totals={separated:0,magnifier:0,telescope:0,microscope:0,pinhole:0};
const classes=new Set();
for(const object of [15,20,25,30,40,50,80]){
  for(const separation of [5,10,15,20,25,27,30,31,35,45,60]){
    const b=bench(separated_lensesPractice,true);
    b.apply('object',object*10);b.apply('gap',separation*10);
    const intermediate=1/(1/10-1/object),u=separation-intermediate;
    const atInfinity=Math.abs(u-15)<1e-10;
    const v=atInfinity?null:15*u/(u-15);
    if(v!==null&&(v< -120||v>200||Math.abs(v)<1)){b.blocked();continue;}
    const screen=v===null?200:Math.round(v*10);
    b.apply('probe',v===null?2:v<0?1:0);b.apply('screen',screen);
    const row=b.capture();
    const side=Math.sign(v??0);
    classes.add(side);
    assert.equal(row.imageSide,side);
    assert.equal(row.intermediateCm,round(intermediate));
    assert.equal(row.imageVergenceD,v===null?0:round(1000/screen));
    if(v===null)collimated('separated_lenses',b);
    totals.separated++;
  }
}
assert.deepEqual([...classes].sort(),[-1,0,1]);

for(let focus=20;focus<=150;focus+=5){
  const b=bench(magnifierPractice);
  b.apply('focal',focus);
  b.apply('object',200);b.blocked();
  b.apply('object',focus);
  assert.equal(b.capture().angular,round(250/focus));
  collimated('magnifier',b);
  totals.magnifier++;
}

for(let f1=20;f1<=100;f1+=5){
  for(let f2=20;f2<=100;f2+=5){
    const b=bench(telescopePractice,true);
    b.apply('objective',f1);b.apply('eyepiece',f2);
    b.apply('gap',180);b.blocked();
    b.apply('gap',10*f1+f2);
    assert.equal(b.capture().angular,round(-10*f1/f2));
    collimated('telescope',b);
    totals.telescope++;
  }
}

for(const objective of [.5,.7,1,1.4,2]){
  for(const ocular of [2,3,5,8]){
    for(const interval of [10,12,16,20]){
      const b=bench(microscopePractice,true);
      b.apply('objective',objective*10);b.apply('eyepiece',ocular*10);
      b.apply('object',4500);b.blocked();
      const gap=interval+objective+ocular;
      b.apply('gap',gap*10);
      b.apply('object',Math.round((1/(1/objective-1/(interval+objective)))*10000));
      const row=b.capture();
      assert.equal(row.angular,round(25*interval/(objective*ocular)));
      assert.equal(row.linear,round(interval/objective));
      totals.microscope++;
    }
  }
}

for(const object of [50,100,200,300,500]){
  for(const screen of [10,20,30,60,100]){
    for(const height of [10,40,80,100,200]){
      const b=bench(pinholePractice);
      b.apply('object',object);b.apply('screen',screen);b.apply('height',height);
      const image=height*screen/object;
      if(image>40)b.blocked();
      const mark=Math.round(image*10);
      b.apply('ruler',400);
      b.apply('marker',mark);
      const result=b.capture();
      assert.equal(result.imageCm,-mark/10);
      assert.equal(result.magnification,round(-mark/10/height,4));
      totals.pinhole++;
    }
  }
}
console.log('PASS imaging optics independent cases',totals);
