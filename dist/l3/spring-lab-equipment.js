import * as T from '../vendor/three.module.min.js';
import {labKit} from './heat-kit.js?v=151';

const pi=Math.PI,V=T.Vector3;
const X=-4.55,Y=2.42,hook=13.15,U=15;
const sides=[-1,1];

// Group families of screws, ribs and collars on each rigid assembly.
function batch(root,skip=[]){
  const groups=new Map();
  root.updateWorldMatrix(true,true);
  const inv=root.matrixWorld.clone().invert(),m=new T.Matrix4();
  function walk(parent){
    for(const o of parent.children){
      if(skip.includes(o))continue;
      if(o.isGroup){walk(o);continue}
      if(!o.isMesh||o.material.transparent||o.isInstancedMesh)continue;
      const key=[o.material.id,o.geometry.id,o.castShadow,o.receiveShadow].join('/');
      if(!groups.has(key))groups.set(key,[]);
      groups.get(key).push(o);
    }
  }
  walk(root);
  for(const parts of groups.values()){
    if(parts.length<3)continue;
    const first=parts[0],many=new T.InstancedMesh(first.geometry,first.material,parts.length);
    many.castShadow=first.castShadow;many.receiveShadow=first.receiveShadow;
    parts.forEach((o,i)=>{
      many.setMatrixAt(i,m.multiplyMatrices(inv,o.matrixWorld));
      o.removeFromParent();
    });
    root.add(many);
  }
}


// The centre of the trolley and the upper eye of the hanger are the two
// origins used by the simulation. Both end hooks on the rail are fixed.
export function equipment(renderer,scene,en=false){
  const k=labKit(renderer,en);
  const {paint,flat,mesh,group,box,cyl,ring,label,panel,shadow,bolt,navy,gold,dark,white,chrome}=k;
  const steel=paint(0xe0edf9,.65,.26),satin=paint(0x9eafc4,.68,.32);
  const blue=paint(0x0058ce,.35,.22),cyan=paint(0x1799ed,.29,.25);
  const copper=paint(0xe79129,.69,.25),brass=paint(0xffbf56,.72,.24),orange=paint(0xff5310,.15,.23);
  const charcoal=paint(0x17253b,.12,.42),rubber=paint(0x121c2a,.08,.68);
  const glow=flat(0x43ffc5),fire=flat(0xff420d),laser=flat(0xff1227);
  const halo=flat(0xff2812,{transparent:true,opacity:.22,depthWrite:false});
  const list=[],gatePoint=new V(),lights=[],wheels=[];
  const tr=(a,b)=>en?b:a;
  function add(name,home,grip){
    const o=group(scene,...home);o.name=name;
    list.push({o,home,grip});return o;
  }
  function mark(parent,x,y,z,w,h,s,bg='#104387',fg='#ffffff'){
    return label(parent,x,y,z,w,h,s,bg,fg,.82);
  }
  function hex(p,x,y,z){
    cyl(p,chrome,x,y,z,.078,.041);cyl(p,dark,x,y+.022,z,.048,.008);
    box(p,steel,x,y+.028,z,.101,.011,.023).rotation.y=.58;
  }
  function thumb(p,x,y,z,color,r=.224){
    const knob=group(p,x,y,z);
    cyl(knob,navy,0,0,0,r,.195,'z');
    cyl(knob,color,0,0,.126,r*.912,.129,'z');
    for(let j=0;j<20;j++){
      const a=j*pi/10;
      cyl(knob,chrome,r*Math.sin(a),r*Math.cos(a),.007,.014,.177,'z');
    }
    bolt(knob,0,0,.193);
    return knob;
  }
  function foot(p,x,z){
    shadow(p,x,z,1.973,1.586);
    cyl(p,rubber,x,.074,z,.397,.148);
    cyl(p,chrome,x,.152,z,.361,.067);
    cyl(p,navy,x,.206,z,.259,.094);
    cyl(p,steel,x,.293,z,.161,.119);
    cyl(p,blue,x,.643,z,.262,.148);
    for(let i=0;i<18;i++){
      const a=pi*i/9;cyl(p,satin,x+.266*Math.cos(a),.643,z+.266*Math.sin(a),.018,.118);
    }
    cyl(p,satin,x,.717,z,.192,.035);hex(p,x,.742,z);
  }
  function level(parent,x,y,z){
    const p=group(parent,x,y,z);
    box(p,navy,0,0,0,1.407,.237,.409,.079);
    cyl(p,flat(0xb7ec32),0,.102,.105,.128,1.149,'x');
    for(const s of sides)cyl(p,navy,s*.183,.102,.105,.132,.018,'x');
    mesh(p,new T.SphereGeometry(.109,24,18),white,0,.141,.151).scale.x=1.21;
  }
  function readMass(parent,x,y,z,w,h){
    const display=panel(parent,x,y,z,w,h,640,246);
    let last;
    return m=>{
      if(m===last)return;
      last=m;
      display.update((g,W,H)=>{
        g.fillStyle='#062344';g.fillRect(0,0,W,H);
        g.textAlign='center';g.textBaseline='middle';
        g.font='bold 178px Arial';g.fillStyle='#ebfaff';g.fillText(m+' g',W/2,129,W-32);
      });
    };
  }
  // Place all marks by the SI distance along the support, even when
  // the origin is near the top rather than the middle of a scale.
  function ruler(parent,x,y,z,vertical){
    const n=vertical?80:112,d=vertical?1.04:.584,len=(n+4)*.15;
    const r=panel(parent,x,y,z,vertical?d:len,vertical?len:d,vertical?384:4096,vertical?4096:156);
    r.update((g,w,h)=>{
      g.fillStyle='#fffae4';g.fillRect(0,0,w,h);
      g.textAlign='center';g.textBaseline='middle';g.font='bold '+(vertical?90:71)+'px Arial';
      for(let j=0;j<=n*2;j++){
        const value=j/2-(vertical?0:n/2),major=value%5===0;
        const p=(j*.5+2)/(n+4)*(vertical?h:w);
        g.fillStyle=value===0?'#d7320b':'#153966';
        if(vertical){
          g.fillRect(0,p-(major?4:2),major?141:j%2?44:81,major?8:4);
          if(major)g.fillText(String(value),245,p,179);
        }else{
          g.fillRect(p-(major?4:2),0,major?68:j%2?23:39,major?8:4);
          if(major)g.fillText(String(value).replace('-','−'),p,112,157);
        }
      }
    });
  }

  const rail=add('Linear track',[X,0,-3.4],[-3.71,1.326,1]);
  shadow(rail,0,0,22.65,5.713);
  for(const s of sides){
    const x=s*7.074;
    box(rail,blue,x,.442,0,1.38,.259,4.335,.09);
    for(const d of sides)foot(rail,x,d*1.862);
    box(rail,navy,x,.563,0,1.263,.17,2.781);
    mark(rail,x,.45,2.175,.846,.189,s<0?'01':'02');
  }
  box(rail,satin,0,.724,0,18.226,.268,2.49,.046);
  box(rail,steel,0,1.052,0,18.31,.553,2.549,.067);
  box(rail,navy,0,.651,1.28,18.225,.348,.068);
  box(rail,cyan,0,.805,1.286,18.25,.058,.076);
  for(const s of sides){
    const z=.847*s;
    box(rail,navy,0,1.342,z,18.03,.047,.193);
    box(rail,chrome,0,1.384,z,18.02,.072,.137,.023);
    box(rail,dark,0,1.343,s*.431,18.027,.025,.053);
    box(rail,chrome,0,1.342,s*1.207,18.097,.043,.054);
  }
  box(rail,satin,0,1.334,0,18.04,.022,.337);
  ruler(rail,0,1.103,1.287,false);
  mark(rail,0,.639,1.319,2.48,.251,'QUANH LAB');
  mark(rail,5.34,.639,1.319,2.59,.244,'x   →    cm');
  mark(rail,-5.34,.639,1.319,2.59,.244,tr('RAY NHÔM','LINEAR TRACK'));
  level(rail,6.48,1.49,.879);
  for(const s of sides){
    const wall=group(rail,8.85*s,0,0);
    box(wall,blue,0,1.862,0,.464,1.67,2.466,.094);
    box(wall,satin,0,2.604,0,.489,.134,2.41);
    box(wall,navy,0,2.376,0,.478,.343,1.83);
    cyl(wall,chrome,-s*.219,Y,0,.109,.254,'x');
    ring(wall,gold,-s*.47,Y,0,.154,.042,true);
    for(const d of sides){
      hex(wall,0,2.697,d*.829);
      bolt(wall,0,1.402,1.238*d);
    }
    thumb(wall,0,2.248,1.242,orange,.17);
    for(const x of [1.64,3.41,7.125,8.524])bolt(rail,x*s,.633,1.323);
  }
  batch(rail);

  const cart=add('Low friction cart',[-10.7,1,3.53],[0,.311,.985]);
  const seat=shadow(cart,0,0,3.737,2.868);seat.position.y=-.985;
  box(cart,navy,0,-.416,0,2.437,.428,1.786,.103);
  box(cart,orange,0,-.082,0,2.64,.752,1.981,.106);
  box(cart,copper,0,-.328,0,2.656,.061,1.995);
  box(cart,satin,0,.331,0,2.42,.147,1.823);
  box(cart,navy,0,.432,0,2.214,.066,1.641);
  for(const s of sides){
    cyl(cart,chrome,1.397*s,0,0,.118,.197,'x');
    ring(cart,gold,1.63*s,0,0,.166,.042,true);
    for(const d of sides){
      const wheel=group(cart,.836*s,-.692,.847*d);
      cyl(wheel,rubber,0,0,0,.308,.206,'z');
      cyl(wheel,steel,0,0,.14*d,.239,.093,'z');
      ring(wheel,chrome,0,0,.186*d,.192,.017,true);
      cyl(wheel,navy,0,0,.197*d,.114,.063,'z');
      cyl(wheel,satin,0,0,.235*d,.071,.044,'z');
      box(wheel,orange,0,.168,.198*d,.035,.074,.018);
      wheels.push(wheel);hex(cart,1.08*s,.408,.777*d);
    }
  }
  const cartMass=readMass(cart,0,-.018,1.003,1.21,.436);
  const plates=[];
  for(let i=0;i<4;i++){
    const p=group(cart,0,.521+i*.114,-.23);
    box(p,steel,0,0,0,1.917,.108,1.102,.041);
    box(p,gold,0,0,.552,.821,.045,.015);
    plates.push(p);
  }
  for(const x of [-1.055,-.916,.916,1.055])bolt(cart,x,-.129,1.004);
  const flag=group(cart,0,3.99-Y,0);
  cyl(flag,satin,0,-.574,.46,.058,1.18);
  box(flag,navy,0,0,.247,.069,.542,.638);
  box(flag,orange,0,.283,.245,.081,.041,.662);
  const arrow=mesh(cart,new T.ConeGeometry(.093,.23,14),orange,0,-.876,1.311,false);
  arrow.rotation.z=pi;
  box(cart,navy,0,-.548,1.289,.077,.421,.048);
  box(cart,navy,0,-.359,1.176,.083,.077,.254);
  batch(cart,[...plates,...wheels]);

  function optical(p,z,width){
    const s=Math.sign(z);
    box(p,blue,0,.032,z,.415,.575,.464,.081);
    box(p,navy,0,.189,z,.428,.071,.471);
    cyl(p,chrome,0,0,z-s*.248,.128,.117,'z');
    cyl(p,navy,0,0,z-s*.344,.089,.076,'z');
    cyl(p,laser,0,0,z-s*.391,.058,.031,'z');
    const diode=cyl(p,glow,0,.327,z,.069,.047);
    lights.push(diode);
    if(s>0)mark(p,0,-.028,z+.242,.304,.224,'IR','#fff','#075ec7');
    if(s<0){
      const ray=cyl(p,laser,0,0,0,.021,width,'z');ray.castShadow=false;
      cyl(p,halo,0,0,0,.061,width,'z');
    }
  }
  const gate=add('Overhead photogate',[-.70,0,3.4],[0,3.196,1.068]);
  const beamY=3.99-1.269;
  box(gate,navy,0,.178,-1.411,1.03,.344,.476);
  box(gate,blue,0,.336,-1.442,.914,.285,.534);
  cyl(gate,chrome,0,1.837,-1.412,.126,2.851);
  box(gate,steel,0,beamY+.615,-.114,.386,.209,2.635);
  box(gate,navy,0,beamY+.737,-.124,.251,.063,2.575);
  for(const side of sides){
    box(gate,satin,0,beamY+.416,side*1.058,.244,.357,.324);
    hex(gate,0,beamY+.754,side*1.058);
    optical(group(gate,0,beamY,0),side*1.058,1.329);
  }
  thumb(gate,0,beamY+.614,1.226,orange,.164);
  batch(gate,lights);

  // The low, recessed pan under the hanger provides clearance even for
  // 500 g on the softest spring at the bottom of a 12 cm oscillation.
  const base=add('Vertical base',[X,0,-3.4],[1.898,.69,1.673]);
  shadow(base,0,0,10.29,6.114);
  box(base,satin,0,.069,0,5.512,.106,3.702);
  box(base,dark,0,.126,0,5.217,.018,2.93);
  ring(base,orange,0,.148,0,.856,.022);
  for(const s of sides){
    box(base,blue,s*2.953,.422,0,.943,.482,4.29,.099);
    box(base,steel,s*2.953,.661,0,.849,.044,3.932);
    for(const d of sides)foot(base,s*2.964,d*1.602);
    box(base,blue,0,.381,s*1.844,5.396,.512,.591,.081);
    box(base,cyan,0,.326,s*2.136,5.014,.074,.044);
    for(const x of [-2.146,2.146])bolt(base,x,.439,s*2.147);
  }
  mark(base,0,.445,2.157,3.27,.289,'QUANH LAB');
  level(base,1.643,.698,1.883);
  for(const x of [-1.681,1.681]){
    cyl(base,steel,x,.664,-1.847,.323,.069);
    cyl(base,navy,x,.691,-1.847,.193,.026);
    ring(base,gold,x,.697,-1.847,.258,.018);
  }
  batch(base);

  const support=add('Stand with graduated rule',[-11.95,0,-1.61],[-1.681,5.224,.068]);
  const root=.699,top=hook-root;
  for(const x of [-1.681,1.681]){
    cyl(support,chrome,x,top*.5,0,.142,top);
    for(const [m,y,r,h] of [
      [navy,.054,.319,.107],[blue,.263,.301,.362],[steel,.467,.293,.058],
      [cyan,.579,.231,.18],[copper,.701,.189,.07],[blue,top-.117,.267,.503],
      [brass,top+.142,.274,.053],[navy,top+.234,.228,.13]
    ])cyl(support,m,x,y,0,r,h);
    thumb(support,x,.253,.264,orange,.142);
    thumb(support,x,top-.068,.248,chrome,.153);
  }
  box(support,blue,0,top,0,3.971,.398,.535,.091);
  box(support,steel,0,top+.179,0,3.884,.121,.566);
  box(support,chrome,0,top,.907,.377,.307,1.941);
  box(support,navy,0,top+.169,.909,.23,.067,1.701);
  cyl(support,copper,0,top,1.681,.178,.346,'z');
  ring(support,chrome,0,top,1.847,.149,.052,true);
  for(const s of sides)hex(support,s*1.181,top+.256,0);
  const tx=1.681,extent=84*.15;
  // The scale spans 80 cm plus a two-centimetre margin at both ends.
  // Its 0 mark is at hook height. The strip ends above the table.
  const scaleY=top-40*.15;
  box(support,navy,tx,scaleY,.407,1.136,extent,.127,.047);
  ruler(support,tx,scaleY,.478,true);
  for(const y of [1.28,top-1.03]){
    box(support,satin,tx,y,.18,.436,.218,.368);
    cyl(support,blue,tx,y,0,.203,.311);
  }
  const natural=group(support,tx,top-4.5,.531),equilibrium=group(support,tx,top-4.5,.532);
  for(const [i,tab] of [natural,equilibrium].entries()){
    const mat=i?blue:orange;
    box(tab,mat,-.482,0,0,.577,.053,.037);
    box(tab,mat,.467,0,0,.239,.053,.037);
    box(tab,mat,.971,0,0,.854,.431,.166,.076);
    mark(tab,.973,0,.087,.745,.326,i?tr('CB','EQ'):'L₀',i?'#0053ce':'#c74700');
  }
  batch(support,[equilibrium]);

  // Brass slotted weights expand symmetrically around the same mass
  // centre. Changing the load does not change either hook's location.
  const hanger=add('Slotted weights',[-9.24,1.79,4.345],[0,-.834,.572]);
  ring(hanger,chrome,0,0,0,.148,.038,true);
  cyl(hanger,chrome,0,-.923,0,.089,1.448);
  cyl(hanger,copper,0,-.234,0,.224,.102);
  cyl(hanger,brass,0,-1.642,0,.396,.093);
  cyl(hanger,navy,0,-1.736,0,.278,.106);
  const discs=[];
  for(let i=0;i<5;i++){
    const unit=group(hanger);
    cyl(unit,brass,0,0,0,.516,.219);
    cyl(unit,copper,0,.076,0,.529,.034);
    cyl(unit,copper,0,-.079,0,.529,.036);
    for(const s of sides)ring(unit,gold,0,s*.101,0,.496,.011);
    discs.push(unit);
  }
  // Offset the tag so the near photodiode never masks it at equilibrium.
  box(hanger,satin,.401,-.778,.41,.723,.098,.078);
  box(hanger,navy,.795,-.778,.458,.944,.416,.081,.038);
  const hangingMass=readMass(hanger,.795,-.778,.503,.848,.323);
  // This index points to spring length, not to the centre of the discs.
  // The end of the index almost touches the ruler face to minimise parallax.
  box(hanger,orange,.464,0,0,.663,.047,.066);
  box(hanger,orange,.768,0,-.63,.062,.048,1.315);
  box(hanger,orange,.934,0,-1.254,.317,.047,.066);
  const tip=mesh(hanger,new T.ConeGeometry(.078,.316,16),orange,1.194,0,-1.255,false);
  tip.rotation.z=-pi/2;

  const barrier=add('Adjustable photogate',[-1,.339,4.65],[-1.681,.027,.473]);
  box(barrier,navy,-1.681,0,-.403,.429,.587,2.774,.103);
  box(barrier,blue,-1.681,0,-1.847,.567,.677,.683,.105);
  box(barrier,satin,-1.681,0,0,.302,.367,2.442);
  thumb(barrier,-1.681,0,1.222,orange,.194);
  for(const s of sides){
    box(barrier,blue,-.931,0,s*1.143,1.592,.312,.362);
    optical(barrier,s*1.143,1.51);
  }
  batch(barrier,lights);

  let load,lit;
  function update(s,f,triggered=false){
    const vertical=s.mode==='vertical';
    rail.position.set(X,0,0);
    cart.position.set(X+U*f.x,Y,0);
    gate.position.set(X+U*s.gate/100,1.269,0);
    for(const w of wheels)w.rotation.z=-U*f.x/.308;
    base.position.set(X,0,0);
    support.position.set(X,root,-1.847);
    const eq=U*(.3+s.massG*.00981/s.k);
    equilibrium.position.y=top-eq;
    hanger.position.set(X,hook-eq-U*f.x,0);
    barrier.position.set(X,hook-eq-.91-U*s.gate/100,0);
    if(vertical)gatePoint.copy(barrier.position);
    else gatePoint.set(gate.position.x,3.99,0);
    if(load!==s.massG){
      load=s.massG;
      cartMass(load);hangingMass(load);
      // The last plate may be a fraction of 100 g. Keep the centre of
      // the hanging stack fixed even when one plate is thinner.
      const units=load/100;
      plates.forEach((p,i)=>{
        const r=T.MathUtils.clamp(units-1-i,0,1);
        p.visible=r>0;p.scale.y=r;p.position.y=.464+(i+.5*r)*.114;
      });
      discs.forEach((d,i)=>{
        const r=T.MathUtils.clamp(units-i,0,1);
        d.visible=r>0;d.scale.y=r;d.position.y=-.91+(i+.5*r-units/2)*.231;
      });
    }
    if(lit!==triggered){
      lit=triggered;
      for(const light of lights)light.material=lit?fire:glow;
    }
  }
  return {list,update,gatePoint};
}
