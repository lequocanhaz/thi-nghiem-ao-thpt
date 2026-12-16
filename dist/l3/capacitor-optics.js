import * as T from '../vendor/three.module.min.js';
import {indicator} from './capacitor-model.js?v=158';

// The optical package is mounted on the resistor's current-sense module.
// Its two pins belong to the sensor, not to the student's RC circuit.
export function buildIndicator(k,r){
  const {group,mesh,cyl,ring,wire,box,label,flat,gold,silver,dark,chrome,navy,blue,white}=k;
  const mount=group(r,1.982,.236,-.048);
  box(mount,blue,-.113,-.134,.092,1.167,.228,1.681,.096);
  box(mount,white,-.105,-.027,.092,1.107,.074,1.60,.038);
  box(mount,navy,0,.021,.693,.722,.032,.318,.014);
  label(mount,0,.04,.693,.674,.283,'LED',null,'#ffffff',.86).rotation.x=-Math.PI/2;
  cyl(mount,silver,0,.048,0,.437,.074);
  cyl(mount,navy,0,.106,0,.393,.084);
  ring(mount,chrome,0,.144,0,.35,.023);
  for(const x of [-.134,.134]){
    cyl(mount,gold,x,.166,0,.076,.057);
    box(mount,chrome,x,.397,0,.064,.479,.058);
    box(mount,dark,x,.254,0,.099,.112,.088);
  }
  // Turned retaining lip, transparent epoxy, flared reflector, dies and bond.
  const profile=[[0,.394],[.347,.394],[.382,.409],[.385,.483],[.37,.498],[.333,.498],[.331,.959]];
  for(let i=1;i<=28;i++){
    const a=Math.PI*i/56;
    profile.push([.331*Math.cos(a),.959+.34*Math.sin(a)]);
  }
  // Optical tint and reflections on the curved resin. The die is visible
  // through the unlit shell. The illuminated centre follows the sensor signal.
  const signal={value:0},tint={value:new T.Color()};
  const lens=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,uniforms:{signal,tint},
    vertexShader:`
      varying vec3 normalV,eye;
      varying float height;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        normalV=normalMatrix*normal;
        eye=-pos.xyz;
        height=position.y;
        gl_Position=projectionMatrix*pos;
      }`,
    fragmentShader:`
      uniform float signal;
      uniform vec3 tint;
      varying vec3 normalV,eye;
      varying float height;
      void main(){
        vec3 n=normalize(normalV);
        float front=max(0.,dot(n,normalize(eye)));
        float edge=pow(1.-front,2.);
        float h=(height-.87)*3.;
        float spot=exp(-4.*n.x*n.x-1.9*h*h);
        float inner=signal*spot;
        vec3 smoke=vec3(.038,.133,.226);
        vec3 paint=mix(smoke,tint*(.17+signal*(.88+spot*.98)),min(1.,signal*2.));
        paint*=1.-.87*edge;
        paint+=vec3(1.,.97,.79)*smoothstep(.1,.68,inner);
        float window=exp(-285.*pow(abs(n.x+.54),2.)-6.*pow(abs(n.y-.27),2.));
        float strip=exp(-550.*pow(abs(n.x-.82),2.)-3.*n.y*n.y);
        float top=pow(max(0.,dot(n,normalize(vec3(-.34,.84,.43)))),70.);
        float gloss=clamp(window*.85+strip*.57+top*.88+edge*.23,0.,1.);
        float opacity=min(.99,.26+.64*edge+signal*(.94+.55*spot)+gloss);
        gl_FragColor=vec4(mix(paint,vec3(.91,.98,1.),gloss),opacity);
        #include <colorspace_fragment>
      }`
  });
  const dome=mesh(mount,new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),72),lens,0,0,0,false);
  dome.renderOrder=6;
  ring(mount,chrome,0,.399,0,.341,.021);
  box(mount,silver,-.073,.615,0,.173,.088,.108);
  const cup=mesh(mount,new T.CylinderGeometry(.183,.081,.151,48),chrome,-.032,.723,0,false);
  const die=flat(0x446178);
  cyl(mount,die,-.032,.799,0,.158,.017);
  ring(mount,chrome,-.032,.807,0,.173,.015);
  wire(mount,gold,[[.136,.58,0],[.235,.747,0],[.167,.92,0],[.054,.914,0],[.018,.813,0]],.009,20);
  const glow=flat(0xffffff,{transparent:true,opacity:0,depthWrite:false});
  // Soft local light on the bezel. No extra shadow pass or screen-space bloom.
  const mask=document.createElement('canvas');mask.width=mask.height=256;
  const ctx=mask.getContext('2d'),gradient=ctx.createRadialGradient(128,128,0,128,128,128);
  for(const [t,a] of [[0,1],[.25,.72],[.5,.22],[.75,.042],[1,0]])gradient.addColorStop(t,'rgba(255,255,255,'+a+')');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256);
  const map=new T.CanvasTexture(mask);
  const halo=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false}));
  halo.position.y=.862;halo.renderOrder=7;mount.add(halo);
  const spill=flat(0xffffff,{map,transparent:true,depthWrite:false});
  const pool=mesh(mount,new T.PlaneGeometry(1.37,1.37),spill,0,.148,0,false);
  pool.rotation.x=-Math.PI/2;
  const rim=ring(mount,glow,0,.504,0,.331,.014);
  const green=new T.Color(0x00f06d),amber=new T.Color(0xff7b00),smoke=new T.Color(0x759abc);
  function update(current){
    const {direction,level}=indicator(current);
    const active=direction!=='off',col=direction==='charge'?green:amber;
    signal.value=level;
    tint.value.copy(col);
    die.color.copy(active?col:smoke);
    cup.material=active?gold:chrome;
    rim.visible=halo.visible=pool.visible=active;
    if(!active)return;
    glow.color.copy(col);
    glow.opacity=Math.min(.982,.13+level*1.33);
    halo.material.color.copy(col);halo.material.opacity=.39*level;
    halo.scale.setScalar(1.24+.85*level);
    spill.color.copy(col);spill.opacity=.47*level;
  }
  return {dome,update};
}

// Each LCD uses the same high-resolution glyph sheet. Only vertex
// coordinates change as the voltage, current and clock advance.
export function displays(k){
  const sheet=document.createElement('canvas');
  sheet.width=2048;sheet.height=1024;
  const g=sheet.getContext('2d'),chars='0123456789.,+-−<>VIAmstτ —',metrics=new Map();
  g.font='bold 184px "Be Vietnam Pro",Arial,sans-serif';
  g.fillStyle='white';g.textAlign='center';g.textBaseline='alphabetic';
  for(const [i,c] of [...chars].entries()){
    const x=i%8,y=Math.floor(i/8);
    g.fillText(c,256*x+128,256*y+185,227);
    metrics.set(c,{u:x/8,v:1-(y+1)/4,width:/[0-9]/.test(c)?120:g.measureText(c).width});
  }
  const atlas=new T.CanvasTexture(sheet);
  atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
  return function screen(parent,x,y,z,w,h,fg='#063458',bg='#d4f5dc'){
    k.box(parent,k.dark,x,y,z,w+.119,h+.117,.084,.04);
    const plate=k.flat(bg,{fog:false});
    k.mesh(parent,new T.PlaneGeometry(w,h),plate,x,y,z+.043,false);
    const geometry=new T.BufferGeometry();
    const positions=new T.BufferAttribute(new Float32Array(16*6*3),3).setUsage(T.DynamicDrawUsage);
    const uv=new T.BufferAttribute(new Float32Array(16*6*2),2).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',positions);geometry.setAttribute('uv',uv);
    const digits=k.mesh(parent,geometry,k.flat(fg,{map:atlas,transparent:true,fog:false,depthWrite:false}),x,y,z+.048,false);
    digits.frustumCulled=false;digits.renderOrder=5;
    const corners=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]];
    let previous;
    return value=>{
      if(value===previous)return;
      previous=value;
      const glyphs=Array.from(value,c=>metrics.get(c)||metrics.get(' '));
      const advance=glyphs.reduce((sum,cell)=>sum+cell.width,0);
      const scale=Math.min(w*.945/advance,h/194);
      let pos=-advance/2,n=0;
      for(const {u,v,width} of glyphs){
        for(const [a,b] of corners){
          positions.setXYZ(n,(pos+width/2+(a-.5)*256)*scale,(b-.5)*256*scale,0);
          uv.setXY(n,u+(a*254+1)/2048,v+(b*254+1)/1024);
          n++;
        }
        pos+=width;
      }
      geometry.setDrawRange(0,n);
      positions.needsUpdate=uv.needsUpdate=true;
    };
  };
}
