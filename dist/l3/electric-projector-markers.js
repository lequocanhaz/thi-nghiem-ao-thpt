import * as T from '../vendor/three.module.min.js';
const vertexShader=`
varying vec2 v;
void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const ballGeo=new T.SphereGeometry(1.09,72,48),flat=new T.PlaneGeometry(1,1);
const axis=new T.Vector3(0,1,0);
const chargeMat=[-1,1].map(q=>new T.ShaderMaterial({
 uniforms:{sgn:{value:q}},
 vertexShader:`
 varying vec3 N;varying vec3 eye;
 void main(){
  vec4 p=modelViewMatrix*vec4(position,1.);
  N=normalMatrix*normal;
  eye=-(modelViewMatrix*vec4(0.,0.,0.,1.)).xyz;
  gl_Position=projectionMatrix*p;
 }`,
 fragmentShader:`
 varying vec3 N;varying vec3 eye;
 uniform float sgn;
 void main(){
  vec3 n=normalize(N),front=normalize(eye);
  vec3 right=normalize(cross(vec3(0,1,0),front));
  vec3 up=cross(front,right);
  vec2 xy=vec2(dot(n,right),dot(n,up));
  float z=max(0.,dot(n,front));
  float fres=pow(1.-z,2.2);
  vec3 base=sgn>0.?vec3(.98,.085,.014):vec3(.008,.27,.977);
  vec3 edge=sgn>0.?vec3(1.,.66,.31):vec3(.24,.96,1.);
  float k=clamp(.49+.46*xy.y-.12*xy.x,0.,1.);
  vec3 col=base*(.62+.57*k)+edge*(.28*k*k+.36*pow(1.-k,3.));
  col+=vec3(.08,.13,.15)*pow(max(0.,dot(n,normalize(vec3(-.15,.69,.64)))),13.);
  col=mix(col,edge,clamp(fres*1.32,0.,1.));
  float glint=pow(max(0.,dot(n,normalize(-.45*right+.62*up+.61*front))),54.);
  col+=vec3(.86,1.,1.)*glint*.74;
  col+=vec3(.45,.55,.61)*smoothstep(.85,.96,fres);
  vec2 d=abs(xy);
  float dist=max(d.x-.49,d.y-.085);
  if(sgn>0.)dist=min(dist,max(d.y-.49,d.x-.085));
  float width=max(.003,.62*fwidth(dist));
  col=mix(col,vec3(1.),1.-smoothstep(-width,width,dist));
  gl_FragColor=vec4(col,1.);
 }`
}));
function translucent(fragmentShader,uniforms={},add=false){
 return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:'varying vec2 v;\n'+fragmentShader,
  transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending});
}
const fieldColors=[new T.Vector3(.06,.49,1.),new T.Vector3(1.,.29,.096)];
const ring=fieldColors.map(color=>translucent(`
 uniform vec3 color;
 void main(){
  float r=length(v-.5)*2.;
  float a=pow(max(0.,1.-r),2.);
  float w=1.-smoothstep(.006,.02,abs(r-.46));
  w+=.52*(1.-smoothstep(.01,.034,abs(r-.26)));
  gl_FragColor=vec4(mix(color,vec3(1.),.41*w),min(.94,a*.98+w));
 }`,{color:{value:color}},true));
const glow=fieldColors.map(color=>translucent(`
 uniform vec3 color;
 void main(){
   float r=length(v-.5)*2.;float a=pow(max(0.,1.-r),2.6);
   gl_FragColor=vec4(color,min(.46,1.5*a));
 }`,{color:{value:color}}));
const projMat=fieldColors.map(color=>translucent(`
 uniform vec3 color;
 void main(){
  float x=abs(v.x-.5)*2.;
  float a=(1.-smoothstep(.55,1.,x))*pow(1.-v.y,.95)*(.28+.21*cos(x*16.)*cos(x*7.));
  gl_FragColor=vec4(color,a);
 }`,{color:{value:color}},true));
const selectedMat=translucent(`
 void main(){
  float r=length(v-.5)*2.;
  float w=1.-smoothstep(.008,.032,abs(r-.73));
  float bar=step(min(abs(v.x-.5),abs(v.y-.5)),.009)*smoothstep(.64,.68,r)*(1.-smoothstep(.91,.96,r));
  gl_FragColor=vec4(vec3(.86,1.,1.),max(w,bar));
 }`);
function mesh(parent,geometry,mat,order=0){
 const m=new T.Mesh(geometry,mat);parent.add(m);m.renderOrder=order;return m;
}
const shaftGeo=new T.PlaneGeometry(1,1,1,1);
const shaftMat=translucent(`
 void main(){
   float x=abs(v.x-.5)*2.;
   float w=.068+v.y*.94;
   float d=x/w;
   float band=.58*pow(1.-smoothstep(.0,1.,d),.89)+.055*(1.-smoothstep(.01,.055,abs(d-.68)));
   float alpha=(.83+.17*cos(d*32.))*pow(1.-v.y,1.8)*band;
   gl_FragColor=vec4(vec3(.29,.91,1.),alpha);
 }`,{},true);
const coreMat=translucent(`
 void main(){float r=length(v-.5)*2.;float a=pow(max(0.,1.-r),2.8);
 gl_FragColor=vec4(vec3(.19,1.,1.),a);}`,{},true);
export function optics(scene){
 const billboards=[],spots=[];
 for(let x of [-34,34])for(let z of [-18,18]){
   const shaft=mesh(scene,shaftGeo,shaftMat,1);shaft.scale.set(13,23,1);shaft.position.set(x,11.56,z);
   const core=mesh(scene,flat,coreMat,2);core.scale.set(6,6,1);core.position.set(x,.32,z);
   billboards.push(shaft);spots.push(core);
 }
 let seed=157;
 const rnd=()=>((seed=(16807*seed)%2147483647)/2147483647);
 const positions=[];
 for(let i=0;i<405;i++)positions.push(rnd()*68-34,rnd()*24,rnd()*36-18);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 const particles=new T.Points(geo,new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{tick:{value:0},px:{value:1}},
 vertexShader:`uniform float tick,px;varying float a;
 void main(){
   vec3 p=position;
   p.y=mod(position.y+tick*1.18,24.);
   vec4 cam=modelViewMatrix*vec4(p,1.);
   gl_Position=projectionMatrix*cam;
   a=pow(1.-p.y/24.,1.52)*(.5+.35*cos(tick*1.55+position.x*3.));
   gl_PointSize=clamp(px*5.8/-cam.z,1.,7.);
 }`,
 fragmentShader:`varying float a;
 void main(){
  float r=length(gl_PointCoord-.5);
  gl_FragColor=vec4(.44,.96,1.,a*(1.-smoothstep(.2,.5,r)));
 }`}));
 particles.renderOrder=2;scene.add(particles);
 return (cam,t,px)=>{
   for(const f of billboards)f.rotation.y=Math.atan2(cam.position.x-f.position.x,cam.position.z-f.position.z);
   for(const f of spots)f.quaternion.copy(cam.quaternion);
   particles.material.uniforms.tick.value=t;particles.material.uniforms.px.value=px;
 };
}
const drops=new T.BufferGeometry().setFromPoints([new T.Vector3(),axis]);
const dropMat=new T.LineDashedMaterial({toneMapped:false,transparent:true,color:0xe4fdff,depthWrite:false,dashSize:.26,gapSize:.26});
export function marker(scene){
 const g=new T.Group();scene.add(g);
 const ball=mesh(g,ballGeo,chargeMat[0]);
 const border=mesh(g,flat,translucent(`
 void main(){
   float r=length(v-.5)*2.;
   float dash=step(.35,abs(sin(2.*atan(v.y-.5,v.x-.5)+.7854)));
   float a=(1.-smoothstep(.012,.04,abs(r-.83)))*dash;
   gl_FragColor=vec4(1.,1.,1.,a*.88);
 }`),7);border.scale.setScalar(2.99);
 const halo=mesh(g,flat,glow[0],3);halo.scale.set(5.4,5.4,1);
 const shaft=mesh(g,flat,projMat[0],2);
 const foot=mesh(g,flat,ring[0],4);foot.scale.set(7,7,1);foot.rotation.x=-Math.PI/2;foot.position.y=.046;
 const target=mesh(g,flat,selectedMat,5);target.scale.set(6.4,6.4,1);target.rotation.x=-Math.PI/2;target.position.y=.056;
 const drop=new T.Line(drops,dropMat.clone());drop.computeLineDistances();drop.renderOrder=4;g.add(drop);
 return {ball,group:g,
  update(c,sel,maxRadius=1.88){
    g.visible=!!c;
    if(!c)return;
    const s=c.q>0?1:0;
    g.position.set(c.x,0,c.z);
    const r=Math.min(c.y,maxRadius)/1.09;
    ball.scale.setScalar(r);border.scale.setScalar(2.99*r);halo.scale.set(5.4*r,5.4*r,1);
    ball.position.y=halo.position.y=c.y;ball.material=chargeMat[s];halo.material=glow[s];
    drop.scale.y=c.y;drop.material.scale=c.y;drop.material.opacity=sel?.99:.64;
    target.visible=sel;border.visible=sel;border.position.y=c.y;
    shaft.material=projMat[s];foot.material=ring[s];
    shaft.position.y=c.y*.5;shaft.scale.set(3.75,c.y,1);
  },
  orient(cam){
    if(!g.visible)return;
    border.quaternion.copy(cam.quaternion);halo.quaternion.copy(cam.quaternion);shaft.rotation.y=Math.atan2(cam.position.x-g.position.x,cam.position.z-g.position.z);
  }
 };
}