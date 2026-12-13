import {buildStation} from './measurement-station-three.js?v=122';
import * as models from './magnetic-station-practice.js?v=120';

function scene({THREE,p,left,right,plate,ball,box,ring,cylinder,material,label,model}){
  const id=model.id;
  const steel=material(0xb7d7eb,{metalness:.42,roughness:.27});
  function magnet(root){
    for(const sign of [-1,1]){
      box(root,sign<0?p.red:p.blue,[.91,.78,.33],0,.59,sign*.36);
      label(root,0,.986,sign*.36,.48,.28)(sign<0?'N':'S');
    }
    box(root,steel,[.88,.19,.47],0,.34,0);
  }
  function load(root,mark='R'){
    box(root,p.terminal,[.87,.57,.79],0,.48,0);
    label(root,0,.773,0,.73,.48,{ink:'#163148'})(mark);
    for(const x of [-.22,.22])cylinder(root,p.copper,.095,.2,x,.82,.28);
  }
  function coils(root){
    for(let i=-3;i<=3;i++)ring(root,p.copper,.39,.055,i*.126,.64,0).rotation.y=Math.PI/2;
    const rod=cylinder(root,steel,.23,1.16,0,.64,0);rod.rotation.z=Math.PI/2;
  }
  function frame(root,w,h){
    const obj=new THREE.Group();root.add(obj);
    for(const sign of [-1,1]){
      box(obj,p.orange,[.065,.08,h],w*sign/2,0,0);
      box(obj,p.copper,[w,.08,.065],0,0,h*sign/2);
    }
    return obj;
  }
  if(id==='magnetic'||id==='induction'){
    magnet(left);
    const rotor=id==='induction';
    const instrument=rotor?frame(right,1.24,1.01):box(right,p.copper,[1.78,.11,.12],0,.9,0);
    if(!rotor)instrument.rotation.x=.1;
    const indicator=box(plate,p.terminal,[.085,1,.085],0,.4,0);
    const dot=ball(plate,p.orange,.12,0,.41,0);
    for(const z of [-.63,.63])box(plate,z<0?p.red:p.blue,[1.54,.2,.18],0,.27,z);
    return (s,q,f,on,state)=>{
      instrument.position.set(state.right?-1.6:0,.91,0);
      instrument.scale.x=state.right?1:.53;
      instrument.rotation.y=rotor?0:Math.PI*(90-s.angle)/180;
      instrument.rotation.x=rotor?Math.PI/2+q.theta:0;
      const sign=rotor?q.emf:q.fy;
      const dy=.68*Math.tanh(sign*(rotor ? .2 :1.3))*f;
      dot.visible=indicator.visible=on;
      dot.position.set(.26,1.05+dy,.19);
      indicator.position.set(.26,1.05+dy/2,.19);
      indicator.scale.y=Math.abs(dy);
    };
  }
  if(id==='wire_pair'){
    const wires=[left,right].map(root=>{
      const rod=cylinder(root,p.copper,.075,1.74,0,.61,0);
      rod.rotation.x=Math.PI/2;
      const charge=ball(root,p.terminal,.107,0,.63,0);
      return {rod,charge};
    });
    return (s,q,f,on,state)=>wires.forEach(({rod,charge},i)=>{
      const side=i?1:-1;
      const x=state[i?'right':'left']?side*(-1.63+.22+5.1*s.distance):0;
      rod.position.x=charge.position.x=x;
      charge.position.z=(f-.5)*1.5*Math.sign(i?s.current2:s.current1);
      charge.visible=on;
    });
  }
  if(id==='ampere_loop'){
    const wire=cylinder(left,p.copper,.082,1.5,0,.85,0);
    const loop=ring(plate,p.teal,1,.035,0,.62,0);loop.rotation.x=Math.PI/2;
    const probe=box(right,p.orange,[.31,.38,.24],0,.65,0);
    return (s,q,f,on,state)=>{
      const r=.2+2.66*s.radius,a=f*Math.PI*2;
      wire.position.x=state.left?1.63:0;
      loop.scale.setScalar(r);
      probe.position.set(state.right?r*Math.cos(a)-1.63:0,.69,state.right?r*Math.sin(a):0);
    };
  }
  if(id==='hall_voltage'){
    magnet(right);
    const chip=box(left,p.purple,[1.78,.19,1.21],0,.64,0);
    const dots=Array.from({length:8},(_,i)=>ball(left,p.terminal,.069,-.72+i*.205,.81,0));
    return(s,q,f,on,state)=>{
      chip.position.x=state.left?1.56:0;
      chip.scale.x=state.left?1.78:1;
      dots.forEach((dot,i)=>{
        dot.visible=state.left;dot.material=s.type?p.red:p.terminal;
        dot.position.x=chip.position.x-.72+i*.205;
        dot.position.z=-.45*f*Math.sign(s.magnetic);
      });
    };
  }
  if(id==='sliding_rod'||id==='magnetic_braking'){
    load(right);
    const drag=id==='sliding_rod';
    const rod=cylinder(left,p.copper,.085,1.49,0,.65,0);
    rod.rotation.x=Math.PI/2;
    const rails=[-1,1].map(()=>box(plate,steel,[3.17,.1,.108],0,.55,0));
    return(s,q,f,on,state)=>{
      const length=drag ? .68+s.length*.9:1.2;
      rails.forEach((rail,i)=>rail.position.z=(i?1:-1)*length/2);
      rod.scale.y=(length+.19)/1.49;
      rod.position.x=state.left?1.63+(drag?f*1.3*s.speed/5:2.6*q.distance/(3*Math.max(s.t,.01))-1.3):0;
    };
  }
  if(id==='coil_entering_field'){
    magnet(right);
    const loop=frame(left,.68,1.22);
    box(plate,p.teal,[1.7,.087,1.81],0,.18,0);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)cylinder(plate,steel,.035,.03,i*.51,.24,j*.58);
    return(s,q,f,on,state)=>{
      loop.position.set(state.left?1.63+.85*((on?q.x:-1)-.6):0,.57,0);
    };
  }
  if(id==='mutual_induction'){
    coils(left);coils(right);
    const bridge=box(plate,p.terminal,[2.4,.18,.18],0,.72,0);
    return(s,q,f,on,state)=>{
      if(state.left)left.position.x=-1.63+.94*s.coupling;
      if(state.right)right.position.x=1.63-.94*s.coupling;
      bridge.visible=on&&s.coupling>0;
      bridge.scale.x=3-1.88*s.coupling;
      bridge.material=q.emf<0?p.red:p.terminal;
    };
  }
  const disk=cylinder(left,p.copper,1,.16,0,.68,0);
  const pin=ball(left,p.terminal,.084,0,.82,0);
  const brush=box(right,steel,[1,.14,.12],0,.86,0);
  cylinder(plate,steel,.09,1.1,0,.59,0);
  return(s,q,f,on,state)=>{
    const radius=state.left ? .28+1.84*s.radius:.47;
    disk.position.x=state.left?1.63:0;
    disk.scale.set(radius,1,radius);
    pin.position.set(disk.position.x+.83*radius*Math.cos(q.theta),.82,.83*radius*Math.sin(q.theta));
    brush.scale.x=state.right?1.7-radius:.6;
    brush.position.x=state.right?-brush.scale.x/2:0;
  };
}
export const mountMagnetic3D=api=>buildStation(api,models.magneticPractice,scene);
export const mountInduction3D=api=>buildStation(api,models.inductionPractice,scene);
export const mountWirePair3D=api=>buildStation(api,models.wire_pairPractice,scene);
export const mountAmpereLoop3D=api=>buildStation(api,models.ampere_loopPractice,scene);
export const mountHallVoltage3D=api=>buildStation(api,models.hall_voltagePractice,scene);
export const mountSlidingRod3D=api=>buildStation(api,models.sliding_rodPractice,scene);
export const mountMagneticBraking3D=api=>buildStation(api,models.magnetic_brakingPractice,scene);
export const mountCoilEnteringField3D=api=>buildStation(api,models.coil_entering_fieldPractice,scene);
export const mountMutualInduction3D=api=>buildStation(api,models.mutual_inductionPractice,scene);
export const mountFaradayDisk3D=api=>buildStation(api,models.faraday_diskPractice,scene);
