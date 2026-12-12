import {buildStation} from './measurement-station-three.js?v=120';
import {skin_depthPractice,seebeckPractice,brayton_cyclePractice} from './transport-station-practice.js?v=121';

function conductor({THREE,p,left,right,plate,box,material,ring,cylinder,place}){
  const mount=cylinder(left,p.copper,.53,.55,0,.47,0);
  const scales=new THREE.Group();left.add(scales);
  scales.position.set(0,.755,0);
  const rings=Array.from({length:20},(_,i)=>{
    const r=(i+.5)/20;
    const mesh=place(new THREE.RingGeometry(i/20,(i+1)/20,48),
      material(0x317299,{side:THREE.DoubleSide}),scales,0,0,0);
    mesh.rotation.x=-Math.PI/2;
    return {mesh,r};
  });
  box(right,p.silver,[.55,1.14,.61],0,.74,0);
  const arm=box(right,p.teal,[1,.16,.19],0,1.28,0);
  const probe=cylinder(right,p.orange,.069,.42,0,1.02,0);
  const hub=ring(right,p.terminal,.17,.035,0,.90,.32);
  const trace=box(plate,p.copper,[3.24,.055,.055],0,.24,.42);
  const cool=new THREE.Color(0x274667),hot=new THREE.Color(0xffbf4c);
  return (s,q,f,on,state)=>{
    const radius=.27+.29*Math.log1p(s.radius)/Math.log(26);
    mount.scale.x=mount.scale.z=radius/.53;
    scales.scale.setScalar(radius);
    const ratio=q.depth/(s.radius*1000);
    for(const {mesh,r} of rings){
      const amplitude=Math.exp(-(1-r)/ratio);
      mesh.material.color.copy(cool).lerp(hot,on?amplitude:.12);
    }
    const length=3.26-radius+radius*f*Math.min(1,ratio);
    arm.visible=probe.visible=trace.visible=state.left&&state.right;
    arm.scale.x=length;arm.position.x=-length/2;probe.position.x=-length;
    hub.material=on?p.orange:p.terminal;
  };
}

function thermocouple({THREE,p,left,right,plate,ball,box,label,place,material,cylinder,vector}){
  const cold=new THREE.Color(0x37b1f7),hot=new THREE.Color(0xff7544);
  const baths=[left,right].map(root=>{
    const glass=material(0xc5efff,{opacity:.30,transparent:true,depthWrite:false});
    cylinder(root,glass,.50,.81,0,.57,0,.47,true);
    const fluid=cylinder(root,material(0x56baca),.455,.60,0,.50,0);
    const tip=ball(root,p.silver,.115,0,.875,0);
    cylinder(root,p.ink,.045,.69,0,.87,0);
    const value=label(root,0,1.24,0,1.04,.34,{background:'#15364b'});
    return {fluid,tip,value};
  });
  const paths=[-1,1].map((sign,i)=>{
    const spline=new THREE.CatmullRomCurve3([vector(-1.63,.99,0),vector(-1.19,1.05,sign*.52),
      vector(0,1.05,sign*.62),vector(1.19,1.05,sign*.52),vector(1.63,.99,0)]);
    const tube=place(new THREE.TubeGeometry(spline,48,.049,8,false),i?p.copper:p.silver,plate,0,0,0);
    const dot=ball(plate,p.terminal,.105,0,0,0);
    return {tube,dot,spline,sign};
  });
  const zero=box(plate,p.ink,[.94,.11,.49],0,.23,0);
  const needle=box(plate,p.orange,[.42,.10,.065],0,.31,0);
  return (s,q,f,on,state)=>{
    baths.forEach(({fluid,tip,value},i)=>{
      const T=300+(i?-.5:.5)*s.difference*f;
      fluid.material.color.copy(cold).lerp(hot,(T-250)/100);
      tip.material=on?(T>300?p.red:T<300?p.blue:p.silver):p.silver;
      value(Math.round(T*10)/10+' K');
    });
    for(const {tube,dot,spline,sign} of paths){
      tube.visible=state.left&&state.right;
      dot.visible=on&&s.difference!==0;
      const u=(2*f)%1;
      dot.position.copy(spline.getPoint(sign*q.current>0?u:1-u));
    }
    zero.visible=needle.visible=state.left&&state.right;
    needle.position.x=.23*Math.tanh(q.current*2)*f;
  };
}

function cycle({THREE,p,left,right,plate,box,cylinder,ball,place,material,label,ring}){
  const rotors=[left,right].map((root,i)=>{
    const rotor=new THREE.Group();root.add(rotor);rotor.position.y=.85;
    cylinder(rotor,p.silver,.16,.91,0,0,0).rotation.z=Math.PI/2;
    for(let j=0;j<9;j++){
      const a=j*2*Math.PI/9;
      const blade=box(rotor,i?p.orange:p.teal,[.40,.40,.085],0,.32*Math.cos(a),.32*Math.sin(a));
      blade.rotation.x=a;blade.rotation.y=i?-.24:.24;
    }
    for(const x of [-.34,.34])ring(root,p.silver,.556,.045,x,.85,0).rotation.y=Math.PI/2;
    const caseMat=material(0x9fbfd2,{transparent:true,opacity:.26,depthWrite:false,side:THREE.DoubleSide});
    cylinder(root,caseMat,i?.58:.44,.68,0,.85,0,i?.44:.58,true).rotation.z=Math.PI/2;
    return rotor;
  });
  const shaft=cylinder(plate,p.silver,.061,3.31,0,.94,0);shaft.rotation.z=Math.PI/2;
  const heater=box(plate,p.copper,[1.71,.41,.40],0,.78,-.78);
  const cooler=box(plate,p.blue,[1.71,.41,.40],0,.78,.78);
  const lines=[-.78,.78].map(z=>{
    const bar=cylinder(plate,z>0?p.blue:p.red,.066,3.19,0,.78,z);
    bar.rotation.z=Math.PI/2;
    return bar;
  });
  const tag=label(plate,0,1.005,-.78,1.5,.35,{background:'#522e2b'});
  const packet=ball(plate,p.orange,.123,0,.84,0);
  return(s,q,f,on,state)=>{
    const connected=state.left&&state.right;
    shaft.visible=connected;
    lines.forEach(line=>line.visible=connected);
    for(const rotor of rotors)rotor.rotation.x=f*2*Math.PI*(1+s.pressureRatio);
    heater.material=on?p.red:p.copper;cooler.material=on?p.blue:p.ink;
    tag(s.hot+' K');
    packet.visible=on;
    packet.position.set(-1.55*Math.cos(2*Math.PI*f),1.09,-.78*Math.sin(2*Math.PI*f));
    packet.material=f<.5?p.orange:p.terminal;
  };
}
export const mountSkinDepth3D=api=>buildStation(api,skin_depthPractice,conductor);
export const mountSeebeck3D=api=>buildStation(api,seebeckPractice,thermocouple);
export const mountBraytonCycle3D=api=>buildStation(api,brayton_cyclePractice,cycle);
