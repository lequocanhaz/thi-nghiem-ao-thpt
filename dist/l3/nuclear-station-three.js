import {buildStation} from './measurement-station-three.js?v=120';
import * as models from './nuclear-station-practice.js?v=121';

const turn=2*Math.PI;
function rig({THREE,p,left,right,plate,ball,box,ring,cylinder,material,label,model,t}){
  const id=model.id;
  const glass=material(0x91dbed,{transparent:true,opacity:.20,depthWrite:false,side:THREE.DoubleSide});
  const aqua=new THREE.MeshBasicMaterial({color:0x5dffc8,toneMapped:false});
  const gold=new THREE.MeshBasicMaterial({color:0xffcf6e,toneMapped:false});
  const horizontal=(root,paint,r,len,x,y,z)=>{
    const part=cylinder(root,paint,r,len,x,y,z);part.rotation.z=Math.PI/2;
    return part;
  };
  function cell(root,color){
    cylinder(root,p.silver,.43,.15,0,.27,0);
    cylinder(root,glass,.40,.67,0,.67,0);
    cylinder(root,color,.43,.10,0,1.05,0);
    return Array.from({length:14},(_,i)=>ball(root,i%2?color:p.shell,.087,
      .227*Math.sin(i*2.38),.44+.135*(i%4),.227*Math.cos(i*2.38)));
  }
  function timer(root){
    cylinder(root,p.frame,.455,.28,0,.42,0);
    cylinder(root,p.shell,.403,.043,0,.585,0);
    for(let i=0;i<12;i++)ball(root,p.ink,.021,.346*Math.sin(turn*i/12),.61,.346*Math.cos(turn*i/12));
    const needle=box(root,p.red,[.047,.034,.299],0,.62,0);
    return f=>{
      const angle=turn*f;
      needle.rotation.y=-angle;
      needle.position.set(.149*Math.sin(angle),.62,-.149*Math.cos(angle));
    };
  }
  const display=(w=2.26)=>label(plate,0,.104,.974,w,.334,{background:'#193744',ink:'#aeffe4'});
  if(id==='decay'){
    const sample=cell(left,p.orange),clock=timer(right),read=display();
    const points=Array.from({length:64},(_,i)=>ball(plate,p.teal,.085,(i%8-3.5)*.223,.218,(Math.floor(i/8)-3.5)*.207-.16));
    return (s,q,f,on,state)=>{
      clock(on?f:0);
      points.forEach((point,i)=>{
        point.visible=state.left;
        point.material=!on||(i*37%64)<Math.round(64*q.remaining)?aqua:p.frame;
      });
      sample.forEach((item,i)=>{item.visible=!on||i<Math.round(sample.length*q.remaining);});
      read(on?q.t.toFixed(2)+' s':'—');
    };
  }
  if(id==='decay_chain'){
    cell(left,p.orange);
    const pillars=[p.orange,p.teal,p.purple];
    const bars=pillars.map((mat,i)=>{
      const x=(i-1)*.584;
      cylinder(plate,glass,.215,1.715,x,.97,-.14);
      label(plate,x,.107,.694,.54,.264)(t([['Mẹ','Parent'],['Con','Child'],['Bền','Stable']][i]));
      box(right,mat,[.78,.186,.68],0,.32+i*.209,0);
      return cylinder(plate,mat,.186,1,x,.52,-.14);
    });
    return (s,q,f,on,state)=>{
      for(const [i,bar] of bars.entries()){
        const ratio=on?[q.parent,q.daughter,q.stable][i]/1000:i===0?1:0;
        bar.visible=state.left&&ratio>1e-7;
        bar.scale.y=1.66*ratio;bar.position.y=.12+.83*ratio;
      }
    };
  }
  if(id==='binding_energy'){
    const separate=cell(left,p.blue),bound=cell(right,p.copper);
    const axis=horizontal(plate,p.silver,.059,.89,0,.547,0);
    axis.rotation.set(Math.PI/2,0,0);
    cylinder(plate,p.silver,.064,.75,0,.45,0);
    const beam=box(plate,p.orange,[1.93,.083,.137],0,.787,0);
    const cups=[-1,1].map(side=>cylinder(plate,side<0?p.blue:p.copper,.25,.09,.89*side,.93,0));
    const read=display();
    return (s,q,f,on)=>{
      const theta=on?.238*Math.sqrt(s.defect)*f:0;
      beam.rotation.z=theta;
      cups.forEach((cup,i)=>cup.position.y=.884+(2*i-1)*.89*Math.sin(theta));
      separate.forEach((v,i)=>{
        v.visible=bound[i].visible=i<Math.min(14,s.nucleons);
        bound[i].position.set(.15*Math.sin(i*2.38),.427+.107*(i%4),.16*Math.cos(i*2.38));
      });
      read(on?'Δm = '+s.defect+' u':'—');
    };
  }
  if(id==='alpha_recoil'){
    for(const [i,root] of [left,right].entries()){
      horizontal(root,p.silver,.397,.51,0,.68,0);
      horizontal(root,i?p.orange:p.teal,.356,.14,i?-.274:.274,.68,0);
      label(root,0,1.084,0,.85,.307)(i?'α':t(['Con','Daughter']));
    }
    const parent=ball(plate,p.shell,.349,0,.77,0);
    const daughter=ball(plate,p.teal,.31,0,.77,0),alpha=ball(plate,p.orange,.142,0,.77,0);
    const leftMark=box(plate,aqua,[.03,.034,.047],0,.77,0);
    const rightMark=box(plate,gold,[.03,.034,.047],0,.77,0);
    const read=display();
    return (s,q,f,on,state)=>{
      parent.visible=!on&&state.left&&state.right;
      daughter.visible=alpha.visible=leftMark.visible=rightMark.visible=on;
      daughter.position.x=-.90*f;alpha.position.x=1.127*Math.min(1,f*(s.massNumber-4)/4);
      for(const [obj,particle] of [[leftMark,daughter],[rightMark,alpha]]){
        obj.scale.x=Math.max(.001,Math.abs(particle.position.x));
        obj.position.x=particle.position.x/2;
      }
      read(on?'Q = '+s.energy+' MeV':'—');
    };
  }
  if(id==='reaction_threshold'){
    horizontal(left,p.blue,.29,.65,0,.62,0);
    horizontal(left,p.silver,.24,.126,.371,.62,0);
    cylinder(right,p.silver,.085,.56,0,.48,0);
    const target=ball(right,p.purple,.24,0,.673,0);
    const projectile=ball(plate,p.orange,.127,-1.12,.71,0);
    const products=[ball(plate,p.teal,.154,0,.71,0),ball(plate,p.shell,.198,0,.71,0)];
    const read=display(2.5);
    return (s,q,f,on,state)=>{
      const impact=on&&f>.58;
      target.visible=!impact;target.scale.setScalar(.83+.069*Math.sqrt(s.target));
      projectile.visible=state.left&&!impact;
      projectile.position.x=-1.11+(on?Math.min(1,f/.58)*2.47:0);
      products.forEach((v,i)=>{
        v.visible=impact;
        const k=Math.max(0,(f-.58)/.42);
        v.position.set(1.37+.626*k,.774,(i?1:-1)*.79*k);
      });
      read(on?'Q = '+q.qValue.toFixed(3)+' MeV':'—');
    };
  }
  if(id==='gamma_attenuation'){
    horizontal(left,p.orange,.292,.79,0,.679,0);
    box(right,p.silver,[.496,.843,.845],0,.64,0);
    box(right,p.teal,[.07,.68,.732],-.276,.64,0);
    const slab=box(plate,glass,[.5,1.03,.97],0,.666,0);
    const front=box(plate,p.silver,[.05,.044,.97],0,1.182,0);
    const incoming=box(plate,gold,[1.17,.073,.073],-.585,.768,0);
    const outgoing=box(plate,aqua,[1.27,.073,.073],.635,.768,0);
    const read=display();
    return (s,q,f,on)=>{
      slab.visible=front.visible=s.thickness>0;
      slab.scale.x=s.thickness*.086;front.position.x=slab.scale.x/2;
      incoming.visible=on;outgoing.visible=on&&f>.5&&q.fraction>.001;
      const x1=1.17-slab.scale.x/2,x2=1.27-slab.scale.x/2;
      incoming.scale.x=x1*Math.min(1,2*f);incoming.position.x=-1.17+incoming.scale.x/2;
      outgoing.scale.x=x2*Math.max(0,2*f-1);outgoing.position.x=slab.scale.x/2+outgoing.scale.x/2;
      outgoing.scale.y=outgoing.scale.z=.073*Math.sqrt(q.fraction/100);
      read('x = '+s.thickness+' cm');
    };
  }
  if(id==='poisson_counting'){
    box(left,p.shell,[.92,.57,.8],0,.501,0);
    const lamp=ball(left,p.teal,.14,0,.803,0);
    const clock=timer(right),read=display();
    const lights=Array.from({length:64},(_,i)=>box(plate,p.frame,[.166,.14,.149],i%8*.224-.784,.179,Math.floor(i/8)*.208-.91));
    return (s,q,f,on,state)=>{
      clock(on?f:0);
      const current=on?model.observe(state,{interval:s.interval*f}).count:0;
      lights.forEach((dot,i)=>{dot.material=i<current?aqua:p.frame;});
      lamp.material=current%2?gold:p.teal;
      read(on?String(current)+' / '+s.interval+' s':'—');
    };
  }
}

export const mountDecay3D=api=>buildStation(api,models.decayPractice,rig);
export const mountBindingEnergy3D=api=>buildStation(api,models.binding_energyPractice,rig);
export const mountDecayChain3D=api=>buildStation(api,models.decay_chainPractice,rig);
export const mountAlphaRecoil3D=api=>buildStation(api,models.alpha_recoilPractice,rig);
export const mountReactionThreshold3D=api=>buildStation(api,models.reaction_thresholdPractice,rig);
export const mountGammaAttenuation3D=api=>buildStation(api,models.gamma_attenuationPractice,rig);
export const mountPoissonCounting3D=api=>buildStation(api,models.poisson_countingPractice,rig);
