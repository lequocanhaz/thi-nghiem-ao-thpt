import {buildStation} from './measurement-station-three.js?v=120';
import * as models from './particle-path-practice.js?v=121';

function scene({THREE,p,left,right,plate,ball,box,place,cylinder,label,model}){
  const id=model.id,orbit=id==='lorentz',mass=id==='mass_spectrometer',cyclo=id==='cyclotron',selector=id==='velocity_selector';
  const magnet=root=>{
    for(const i of [-1,1]){
      box(root,i<0?p.red:p.blue,[.91,.59,.32],0,.5,i*.34);
      label(root,0,.81,i*.34,.63,.28)(i<0?'N':'S');
    }
  };
  if(cyclo){
    for(const [i,root] of [left,right].entries()){
      const arc=new THREE.CylinderGeometry(.83,.83,.17,40,1,false,i?0:Math.PI,Math.PI);
      place(arc,i?p.copper:p.silver,root,i?-1.08:1.08,.27,0);
    }
  }else{
    if(selector){
      box(left,p.red,[1.08,.55,.16],0,.49,-.42);
      box(left,p.blue,[1.08,.55,.16],0,.49,.42);
      for(const i of [-1,1])box(plate,p.silver,[.093,.38,.7],.88,.38,i*.50);
    }else{
      cylinder(left,p.silver,.17,.74,0,.54,0).rotation.z=Math.PI/2;
      cylinder(left,p.terminal,.125,.37,.39,.54,0).rotation.z=Math.PI/2;
    }
    if(selector||orbit)magnet(right);
    else{
      box(right,p.teal,[.19,.74,1.38],0,.55,0);
      for(let i=-3;i<=3;i++)box(right,p.silver,[.23,.06,.036],0,.92,.17*i);
    }
  }
  const traces=Array.from({length:mass?2:1},(_,i)=>{
    const geometry=new THREE.BufferGeometry();
    const vertex=new THREE.BufferAttribute(new Float32Array(241*3),3);
    geometry.setAttribute('position',vertex);
    const line=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:i?0xffc76a:0x57ffe9,toneMapped:false}));
    line.frustumCulled=false;
    plate.add(line);
    return {geometry,vertex,line,dot:ball(plate,i?p.orange:p.terminal,.069,0,.69,0)};
  });
  return (s,q,f,on,state)=>{
    if(cyclo){
      left.children.at(-1).position.x=state.left?1.55:0;
      right.children.at(-1).position.x=state.right?-1.55:0;
    }
    for(const [i,{geometry,vertex,line,dot}] of traces.entries()){
      const visible=on&&q.domainValid!==false;
      dot.visible=line.visible=visible;
      if(!visible)continue;
      for(let n=0;n<=240;n++){
        const u=n/240*f;
        let x,z,y=.72;
        if(orbit){
          const angle=Math.sign(s.charge)*Math.min(Math.abs(q.theta),2*Math.PI)*n/240;
          x=.85*Math.sin(angle)*Math.sign(s.charge);z=.85*Math.cos(angle)*Math.sign(s.charge);
        }else if(selector){
          x=-1+2*u;z=-.76*Math.tanh(q.force/4)*u*u;
        }else if(mass){
          const r=.9*(i?1:1/Math.sqrt((s.massNumber+1)/s.massNumber));
          x=.6-r*Math.sin(u*Math.PI);z=-.89+r*(1-Math.cos(u*Math.PI));
        }else if(cyclo){
          const r=.81*Math.sqrt(u),a=u*Math.PI*2*Math.min(q.turns,7);
          x=r*Math.cos(a);z=r*Math.sin(a);
        }else{
          const tilt=s.angle*Math.PI/180,phase=u*6*Math.PI;
          x=1.95*(u-.5)*Math.cos(tilt);
          y=.77+.51*Math.sin(tilt)*Math.sin(phase);
          z=.51*Math.sin(tilt)*Math.cos(phase);
        }
        vertex.setXYZ(n,x,y,z);
        if(n===240)dot.position.set(x,y,z);
      }
      vertex.needsUpdate=true;
      geometry.setDrawRange(0,241);
    }
  };
}
export const mountLorentz3D=api=>buildStation(api,models.lorentzPractice,scene);
export const mountVelocitySelector3D=api=>buildStation(api,models.velocity_selectorPractice,scene);
export const mountMassSpectrometer3D=api=>buildStation(api,models.mass_spectrometerPractice,scene);
export const mountCyclotron3D=api=>buildStation(api,models.cyclotronPractice,scene);
export const mountMagneticHelix3D=api=>buildStation(api,models.magnetic_helixPractice,scene);
