import * as T from '../vendor/three.module.min.js';
import {trace,projectionBounds} from './electric-projector-field.js?v=140';
const red=new T.Color('#ff4725'),blue=new T.Color('#1071fc');
const vShader = `
attribute vec3 direction;
attribute vec4 data;
uniform float thick;
varying vec4 vs;
void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 vec3 normal=cross(mat3(modelViewMatrix)*direction,normalize(-v.xyz));
 v.xyz+=normal/max(length(normal),.0001)*data.x*.31*thick;
 gl_Position=projectionMatrix*v;
 vs=data;
}`;
const fShader=`
varying vec4 vs;
uniform float tick;
void main(){
 float t=vs.y;
 vec3 hot=vec3(1.,.209,.03);
 vec3 cold=vec3(.014,.298,1.);
 vec3 violet=vec3(.47,.105,.91);
 vec3 line=mix(mix(hot,violet,smoothstep(.17,.52,t)),cold,smoothstep(.52,.83,t));
 float dx=abs(vs.x);
 float aa=min(fwidth(vs.x),.65)*.55;
 float body=1.-smoothstep(.304-aa,.304+aa,dx);
 float rim=1.-smoothstep(.435-aa,.435+aa,dx);
 float pulse=pow(max(0.,cos(vs.z*.33-tick*1.68)),34.);
 float core=(1.-smoothstep(.015,.2,dx));
 line+=vec3(.25,.39,.36)*core*(.29+.52*pulse);
 vec3 col=mix(mix(line,vec3(1.),.88*rim),line,body);
 gl_FragColor=vec4(col,clamp(body*.94+rim*.23+.25*pow(1.-dx,2.),0.,1.)*vs.w);
}`;
export function makeFlux(scene){
 const meshGeo=new T.BufferGeometry(),max=40000;
 const buf=(name,n)=>{
   const a=new T.BufferAttribute(new Float32Array(max*2*n),n).setUsage(T.DynamicDrawUsage);
   meshGeo.setAttribute(name,a);return a;
 };
 const pos=buf('position',3),dir=buf('direction',3),data=buf('data',4);
 const idx=new T.BufferAttribute(new Uint32Array(max*6),1).setUsage(T.DynamicDrawUsage);
 meshGeo.setIndex(idx);
 const shader=new T.ShaderMaterial({vertexShader:vShader,fragmentShader:fShader,side:T.DoubleSide,transparent:true,depthWrite:false,
 uniforms:{tick:{value:0},thick:{value:1}}});
 shader.forceSinglePass=true;
 const lines=new T.Mesh(meshGeo,shader);
 lines.renderOrder=6;lines.frustumCulled=false;scene.add(lines);
 const arrows=new T.InstancedMesh(new T.ConeGeometry(.36,1.16,24),new T.MeshBasicMaterial({toneMapped:false}),256);
 arrows.frustumCulled=false;arrows.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(arrows);
 const dummy=new T.Object3D(),Y=new T.Vector3(0,1,0),tangent=new T.Vector3();
 const purple=new T.Color('#631dc9'),arrCol=new T.Color();
 const draw=(sources,thick=1)=>{
   const paths=trace(sources,projectionBounds(sources),sources.length<=2?1:sources.length<=4?.8:.62);
   let n=0,count=0,a=0,top=0;
   for(let k=0;k<paths.length;k++){
     const path=paths[k],m=path.length;
     if(m+n>max)break;
     let arclength=0;
     const onSource=p=>sources.some(c=>Math.hypot(p[0]-c.x,p[1]-c.y,p[2]-c.z)<1);
     const start=onSource(path[0]),end=onSource(path[m-1]);
     const head=Math.floor((m-1)*(.42+(.15*((k*17)%7)/6)));
     for(let j=0;j<m;j++){
       const [x,y,z]=path[j],prev=path[Math.max(j-1,0)],next=path[Math.min(j+1,m-1)];
       top=Math.max(y,top);
       const dx=next[0]-prev[0],dy=next[1]-prev[1],dz=next[2]-prev[2];
       arclength+=Math.hypot(x-prev[0],y-prev[1],z-prev[2]);
       let t=0;
       if(start&&end)t=j/(m-1);
       else if(!start)t=1;
       const fade=Math.min(1,start?1:j/7,end?1:(m-1-j)/7);
       const i=2*n++;
       pos.setXYZ(i,x,y,z);pos.setXYZ(i+1,x,y,z);
       dir.setXYZ(i,dx,dy,dz);dir.setXYZ(i+1,dx,dy,dz);
       data.setXYZW(i,-1,t,arclength+k*3.6,fade);data.setXYZW(i+1,1,t,arclength+k*3.6,fade);
       if(j){
         idx.array[count++]=i-2;idx.array[count++]=i-1;idx.array[count++]=i;
         idx.array[count++]=i;idx.array[count++]=i-1;idx.array[count++]=i+1;
       }
       if(j===head&&m>=10){
         dummy.position.set(x,y,z);
         dummy.quaternion.setFromUnitVectors(Y,tangent.set(dx,dy,dz).normalize());
         dummy.scale.setScalar(Math.sqrt(thick));
         dummy.updateMatrix();
         arrows.setMatrixAt(a,dummy.matrix);
         if(t<.5)arrCol.copy(red).lerp(purple,2*t);else arrCol.copy(purple).lerp(blue,2*t-1);
         arrows.setColorAt(a++,arrCol);
       }
     }
   }
   for(const b of [pos,dir,data,idx]){
     b.clearUpdateRanges();b.addUpdateRange(0,b===idx?count:2*n*b.itemSize);b.needsUpdate=true;
   }
   meshGeo.setDrawRange(0,count);arrows.count=a;arrows.instanceMatrix.needsUpdate=true;
   if(arrows.instanceColor)arrows.instanceColor.needsUpdate=true;
   shader.uniforms.thick.value=thick;return {count:paths.length,top};
 };
 return {draw,show(on){lines.visible=arrows.visible=on},time:shader.uniforms.tick};
}
