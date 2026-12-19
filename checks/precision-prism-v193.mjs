import assert from 'node:assert/strict';
import {testing,close,fit,set} from './precision-support.mjs';
import {prismPractice as m,rad} from '../dist/l3/precision-prism.js';
import {prismPractice as old,prismTrace} from '../dist/l3/image-optics-practice.js';
import {tracePrism,reflectedLength,angleLimit} from '../dist/l3/precision-prism-three.js';

const {initial,change,reject,notebook,catalog}=testing(m);
const inc=i=>set('incidenceTenth',i);
reject(initial,'power','read','symmetry','aim',inc(100));
const assembled=change(initial,fit('source'),fit('optic'),fit('detector'));
reject(assembled,'read','aim','symmetry');
const on=change(assembled,'power');
reject(on,fit('source'),fit('optic'),fit('detector'),'read',set('apexDeg',71),inc(896),set('indexPct',171),set('dispersionMils',81));
reject(change(on,'symmetry',set('detectorTenth',0)),'read');
reject(change(on,inc(0)),'aim','read');
const complete=s=>change(s,set('color','red'),'symmetry','aim','read',set('color','violet'),'symmetry','aim','read');
const one=complete(on);
assert.deepEqual(m.measure(one),{apexDeg:50,averageIndex:1.5,dispersion:.04,redDeg:27.4,violetDeg:29.9,spreadDeg:2.5,redIncidenceDeg:38.7,violetIncidenceDeg:40});
assert.equal(m.measure(change(one,inc(301))),null);
assert.equal(m.measure(change(one,'power')),null);
const two=complete(change(one,set('dispersionMils',0)));
assert.equal(m.measure(two).spreadDeg,0);
let trials=0,reflections=0;
for(const angle of [20,30,50,60,70])for(const idx of [130,145,150,160,170])for(const dm of [0,5,40,80]){
  const s=change(on,set('apexDeg',angle),set('indexPct',idx),set('dispersionMils',dm));
  const measured=complete(s),v=m.measure(measured);
  const A=angle*rad,limit=angleLimit(s);
  for(const [color,portion] of [['red',0],['violet',1]]){
    const n=idx/100+(portion===1?1:-1)*dm/2000;
    const i=Math.asin(n*Math.sin(A/2))/rad;
    close(v[color+'IncidenceDeg'],i,.050001);
    close(v[color+'Deg'],2*i-angle,.0505);
    assert.ok(limit>=v[color+'Deg']);
    for(const a of [0,10,30,50,70,89.5]){
      const input=change(s,inc(a*10),set('color',color));
      const r=Math.asin(Math.sin(a*rad)/n);
      const d=Math.min(1.266,2.423*Math.cos(A-r)/Math.cos(r));
      const ray=tracePrism(input,portion,d),q=prismTrace(input);
      close(ray.r1+ray.r2,A);
      close(n*Math.sin(ray.r1),Math.sin(a*rad));
      const stop=n*Math.sin(A-r)>1;
      if(stop){
        assert.equal(ray.delta,null);assert.equal(q.delta,null);
        const length=reflectedLength(a*rad,A,d,ray);
        assert.ok(length>0&&length<3.1);
        // In the prism's local frame the ray must end on the first face
        // or the base, never in free space beyond either boundary.
        const tx=d*Math.sin(a*rad),tz=-d*Math.cos(a*rad);
        const x=ray.length*Math.cos(ray.internal)+length*Math.cos(ray.reflected)-tx;
        const z=ray.length*Math.sin(ray.internal)+length*Math.sin(ray.reflected)-tz;
        const normal=x*Math.cos(a*rad)+z*Math.sin(a*rad);
        const alongBisector=-x*Math.sin(a*rad-A/2)+z*Math.cos(a*rad-A/2);
        assert.ok(Math.abs(normal)<1e-8||Math.abs(alongBisector-2.516*Math.cos(A/2))<1e-8);
        reject(input,'aim','read');reflections++;
      }else{
        close(ray.delta/rad,q.delta);
        close(Math.sin(ray.delta+A-a*rad),n*Math.sin(A-r));
        assert.ok(q.delta<limit);
      }
    }
  }
  trials++;
}
notebook(one,two,old);
catalog('lăng kính','tan sac','may quang pho','ống ngắm','spectrometer');
console.log('PASS prism · '+trials+' pairs of minima, '+reflections+' reflected rays, Snell, alignment, v1, search');
