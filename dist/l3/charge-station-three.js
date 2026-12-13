import {buildStation} from './measurement-station-three.js?v=123';
import * as models from './charge-station-practice.js?v=123';

function scene({THREE,p,left,right,plate,ball,box,ring,place,cylinder,material,label,model}){
  const id=model.id;
  const metal=material(0x9acedc,{metalness:.32,roughness:.25});
  const glass=material(0x6dc6de,{transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide});
  const horizontal=(root,paint,r,length,x,y,z)=>{
    const body=cylinder(root,paint,r,length,x,y,z);
    body.rotation.z=Math.PI/2;
    return body;
  };
  const contact=(root,paint)=>{
    cylinder(root,metal,.15,.42,0,.41,0);
    return ball(root,paint,.44,0,.90,0);
  };
  const block=(root,paint,caption)=>{
    box(root,paint,[.85,.72,.79],0,.54,0);
    label(root,0,.907,0,.72,.53,{ink:'#142637'})(caption);
    cylinder(root,p.ink,.10,.17,0,.58,.435).rotation.x=Math.PI/2;
  };
  if(id==='connected_spheres'){
    const a=contact(left,p.copper),b=contact(right,metal);
    const wire=horizontal(plate,p.orange,.038,3.26,0,.98,0);
    const charges=Array.from({length:24},()=>ball(plate,p.red,.054,0,0,0));
    return (s,q,f,on,state)=>{
      a.scale.setScalar(.52+s.radius1*.09);b.scale.setScalar(.52+s.radius2*.09);
      wire.visible=on;
      const n=Math.round(24*(1-f*s.radius2/(s.radius1+s.radius2)));
      charges.forEach((dot,i)=>{
        dot.visible=state.left&&state.right&&s.charge!==0;
        const theta=i*2*Math.PI/24, first=i<n, r=.47*(first?a:b).scale.x;
        dot.position.set((first?-1.63:1.63)+r*Math.cos(theta),1.02+r*Math.sin(theta),.12);
        dot.material=s.charge>0?p.red:p.blue;
      });
    };
  }
  if(id==='conducting_shell'){
    const mantle=place(new THREE.SphereGeometry(.88,40,24,0,Math.PI*2,Math.PI/2,Math.PI/2),metal,left,0,1.01,0);
    mantle.material.side=THREE.DoubleSide;
    ring(left,p.copper,.666,.215,0,1.01,0).rotation.x=Math.PI/2;
    const source=ball(left,p.red,.13,0,1.06,0);
    box(right,p.terminal,[.65,.76,.64],0,.58,0);
    const arm=horizontal(right,p.silver,.044,3.25,-1.62,1.16,0);
    const tip=ball(right,p.orange,.105,0,1.16,0);
    return (s,q,f,on,state)=>{
      source.material=s.central===0?p.silver:s.central>0?p.red:p.blue;
      arm.visible=tip.visible=state.right&&state.left;
      const d=3.26-1.76*s.distance;
      arm.scale.y=d/3.25;arm.position.x=-d/2;tip.position.x=-d;
      tip.material=on&&q.field===0?p.teal:p.orange;
    };
  }
  if(id==='coaxial_capacitor'){
    const core=horizontal(left,p.copper,.11,2.36,1.37,.94,0);
    const sleeve=horizontal(right,glass,.64,2.36,-1.37,.94,0);
    const rims=[-1,1].map(()=>ring(right,metal,.64,.045,0,.94,0));
    return (s,q,f,on,state)=>{
      const size=.36+s.outer*.096,len=1.1+s.length*.68;
      core.position.x=state.left?1.45:.25;core.scale.y=state.left?1:.36;
      sleeve.position.x=state.right?-1.63:0;sleeve.scale.set(size,state.right?len/2.36:.34,size);
      rims.forEach((r,i)=>{
        r.rotation.y=Math.PI/2;r.scale.setScalar(size);
        r.position.x=sleeve.position.x+(i?1:-1)*(state.right?len/2:.40);
      });
      core.material=on?p.orange:p.copper;
    };
  }
  if(id==='spherical_capacitor'){
    const core=ball(left,p.copper,.36,0,.94,0);
    const shell=place(new THREE.SphereGeometry(1,44,24,0,Math.PI*2,.78,Math.PI-.78),glass,right,0,.94,0);
    const lip=ring(right,metal,.703,.036,0,1.65,0);
    lip.rotation.x=Math.PI/2;
    for(const parent of [left,right])horizontal(parent,p.silver,.055,1.62,parent===left?.81:-.81,.94,0);
    return (s,q,f,on,state)=>{
      core.position.x=state.left?1.63:0;core.scale.setScalar(.25+s.inner*15);
      shell.position.x=lip.position.x=state.right?-1.63:0;
      const size=state.right?.38+s.outer*1.96:.5;
      shell.scale.setScalar(size);lip.scale.setScalar(size);lip.position.y=.94+.71*size;
      core.material=on?p.orange:p.copper;
    };
  }
  if(id==='dipole_torque'||id==='uniform_field'){
    box(left,p.red,[.19,1.23,1.47],0,.82,0);
    box(right,p.blue,[.19,1.23,1.47],0,.82,0);
    const lines=[-.51,0,.51].map(z=>horizontal(plate,p.terminal,.015,3.1,0,.64,z));
    const rotor=new THREE.Group();plate.add(rotor);rotor.position.y=.91;
    const plus=ball(rotor,p.red,.173,0,0,0);
    if(id==='dipole_torque'){
      plus.position.x=.70;ball(rotor,p.blue,.173,-.70,0,0);
      horizontal(rotor,p.silver,.06,1.40,0,0,0);
      ring(plate,metal,.92,.025,0,.15,0).rotation.x=Math.PI/2;
    }
    return (s,q,f,on)=>{
      lines.forEach(line=>line.visible=on&&s.field>0);
      if(id==='dipole_torque')rotor.rotation.y=s.angle*Math.PI/180;
      else{
        plus.material=s.charge<0?p.blue:s.charge>0?p.red:p.silver;
        plus.position.x=1.23*Math.tanh(q.acc/105)*f*f;
      }
    };
  }
  if(id==='electric_turning'){
    contact(left,p.red);
    block(right,p.teal,'v₀');
    horizontal(plate,p.silver,.046,2.83,0,.71,0);
    const particle=ball(plate,p.orange,.13,0,.88,0);
    const mark=box(plate,p.terminal,[.04,.46,.26],0,.53,0);
    return (s,q,f,on,state)=>{
      particle.visible=state.right;
      mark.visible=on;
      const turn=-1.04+2.4*q.turning/s.initial;
      mark.position.x=turn;
      particle.position.x=turn+(1.36-turn)*Math.pow(1-f,2);
    };
  }
  const copper=id==='drift';
  block(left,p.terminal,copper?'I':'e⁻');
  if(copper)block(right,p.silver,'v');
  else cylinder(right,p.copper,.4,.59,0,.54,0,.3,true);
  const wire=horizontal(plate,copper?p.copper:glass,.17,2.63,0,.70,0);
  const electrons=Array.from({length:14},()=>ball(plate,p.terminal,.061,0,.83,0));
  return(s,q,f,on,state)=>{
    wire.visible=state.left&&state.right;
    wire.scale.x=wire.scale.z=copper?Math.sqrt(s.area):1;
    electrons.forEach((dot,i)=>{
      dot.visible=on&&(copper||i<s.electrons);
      const shift=copper?-f*3*Math.sqrt(q.drift):f;
      dot.position.x=2.44*(((i/14+shift)%1+1)%1-.5);
      dot.position.y=.73+.17*wire.scale.x;
    });
  };
}

export const mountConnectedSpheres3D=api=>buildStation(api,models.connected_spheresPractice,scene);
export const mountConductingShell3D=api=>buildStation(api,models.conducting_shellPractice,scene);
export const mountCoaxialCapacitor3D=api=>buildStation(api,models.coaxial_capacitorPractice,scene);
export const mountSphericalCapacitor3D=api=>buildStation(api,models.spherical_capacitorPractice,scene);
export const mountUniformField3D=api=>buildStation(api,models.uniform_fieldPractice,scene);
export const mountDipoleTorque3D=api=>buildStation(api,models.dipole_torquePractice,scene);
export const mountElectricTurning3D=api=>buildStation(api,models.electric_turningPractice,scene);
export const mountChargeQuantization3D=api=>buildStation(api,models.charge_quantizationPractice,scene);
export const mountDrift3D=api=>buildStation(api,models.driftPractice,scene);
