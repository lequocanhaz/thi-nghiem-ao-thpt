import {opticsWorkshop} from './wave-optics-three.js?v=123';
import {fixedTiming,fixedSignal,fixedWaveAt,waterTimes,packetAt,lineSignal,lineTimes,pulseAt} from './propagation-practice.js?v=123';

const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
const gold=0xffbd64,mint=0x77ebd4,blue=0x77c9f6;
const nfmt=t=>new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:4});

function panel(a,parts,z) {
  return parts.map(([id,vi,en,type],i)=>a.button(id,[vi,en],(i-(parts.length-1)/2)*1.35,z,()=>({type})));
}

function shift(a,api,object,id,key,height,restart,to,paint) {
  const {THREE,vec}=a;
  api.register(object,{id,plane:new THREE.Plane(vec(0,1,0),-height),down:()=>api.getState().stage!=='running',
    move:point=>{
      const s=api.getState();
      paint({...s,[key]:to(point.x,s),read:false,stage:restart?'setup':s.stage});
    },cancel:()=>paint(api.getState()),up:(point,{moved})=>{
      const s=api.getState();
      if(moved){const value=to(point.x,s);if(value!==s[key])api.dispatch({type:key,value});}
      paint(api.getState());
    }});
}

function line(a,ink,count=151) {
  const {THREE,group}=a;
  const points=new THREE.BufferAttribute(new Float32Array(count*3),3);
  const geometry=new THREE.BufferGeometry().setAttribute('position',points);
  const mesh=new THREE.Line(geometry,new THREE.LineBasicMaterial({color:ink}));
  mesh.frustumCulled=false;
  group.add(mesh);
  return (show,shape)=>{
    mesh.visible=show;
    if(!show)return;
    for(let i=0;i<count;i++)points.setXYZ(i,...shape(i/(count-1)));
    points.needsUpdate=true;
  };
}

function instrument(a,x,z,width=1.15) {
  const {unit,box,dark,cyan}=a;
  const body=unit('digital receiver');
  body.position.set(x,0,z);
  box(body,dark,width+.10,.13,.68,0,.36,0);
  box(body,cyan,width,.51,.61,0,.64,0);
  const text=a.label(body,width-.06,.36,0,.899,.02);
  return {body,text};
}

export function mountFixedReflection3D(api) {
  const {THREE,getState,apparatus,tag,dispatch,t}=api;
  const a=opticsWorkshop(api,8.55,4.95);
  const {vec,unit,mesh,box,cylinder,dark,silver,cyan,gold:brass}=a;
  const base=-3.34,x=d=>base+d*1.49,z=-.49,y=1.11;
  const f=nfmt(t);
  a.rail(x(0),x(4.5),-.68);
  a.rail(x(.5),x(4.5),.72);
  const exciter=unit('wave actuator');
  exciter.position.set(base,0,z);
  a.opticalStand(exciter);
  box(exciter,dark,.54,.47,.69,0,.95,0);
  const lever=unit('wave launch lever',exciter);
  lever.position.set(-.11,1.15,.27);
  cylinder(lever,silver,.043,.37,0,.16,0);
  mesh(lever,new THREE.SphereGeometry(.125,18,12),brass,0,.35,0);
  api.register(lever,{id:'fixed-lever',up:(_,{moved})=>{if(!moved)dispatch({type:'launch'});}});
  const clampFrame=unit('sliding fixed clamp');
  box(clampFrame,dark,.54,.116,1.28,0,.39,.32);
  box(clampFrame,cyan,.30,.81,.47,0,.79,z);
  cylinder(clampFrame,silver,.062,.54,0,1.26,z);
  box(clampFrame,dark,.32,.07,.31,0,y,z);
  const clampGrip=unit('clamp rail grip',clampFrame);
  box(clampGrip,brass,.43,.17,.42,0,.527,.92);
  shift(a,api,clampGrip,'fixed-clamp','clamp20',.527,true,p=>clamp(Math.round((p-base)/1.49*20),70,90),paint);
  for(const tick of [70,80,90])a.anchor('fixed-clamp-'+tick,x(tick/20),.527,.92);

  const sensor=unit('optical displacement probe');
  box(sensor,dark,.42,.11,1.26,0,.393,.17);
  cylinder(sensor,silver,.056,.66,0,.76,.14);
  box(sensor,cyan,.31,.27,.34,0,1.215,z+.19);
  const beam=new THREE.MeshBasicMaterial({color:0xa3fff0,toneMapped:false});
  box(sensor,beam,.053,.049,.15,0,y,z+.057);
  const sensorGrip=unit('probe rail grip',sensor);
  box(sensorGrip,cyan,.44,.18,.42,0,.526,.55);
  shift(a,api,sensorGrip,'fixed-distance','distance20',.526,false,(p,s)=>clamp(Math.round((x(s.clamp20/20)-p)/1.49*20),0,60),paint);
  const marks=[0,10,20,60].map(tick=>[tick,a.anchor('fixed-distance-'+tick,0,.526,.55)]);
  const scope=instrument(a,2.59,-1.69,1.20);
  const controls=panel(a,[['fixed-lock','Ngàm','Clamp','fixed'],['fixed-probe','Đầu dò','Probe','probe'],['fixed-launch','Phát sóng','Launch','launch'],
    ['fixed-read','Đọc số','Read','read'],['fixed-stop','Dừng','Stop','stop']],2.04);
  const rope=line(a,gold,181), baseline=line(a,0x8baab7,2);
  const ray=a.ray(.013);
  tag?.(sensor,()=>f.format(getState().distance20/20)+' m',{priority:3,anchor:[0,1.59,0]});
  tag?.(scope.body,()=>{
    const s=getState();
    return s.stage==='ready'?f.format(fixedSignal(s).signal)+' cm':t(['Đồng hồ','Meter']);
  },{priority:2,anchor:[0,1.28,0]});

  function refresh(s) {
    const timing=fixedTiming(s), length=timing.lengthM;
    const elapsed=s.stage==='running'?(apparatus?.launchFraction?.()??0):1;
    rope(true,p=>[x(p*length),y+fixedWaveAt(s,length*(1-p),elapsed,timing)*.29,z]);
    baseline(true,p=>[x(p*length),y,z]);
    return s.stage==='running';
  }
  function paint(s) {
    const end=x(s.clamp20/20);
    clampFrame.position.x=end;
    clampFrame.visible=s.fixed;
    sensor.position.x=end-s.distance20/20*1.49;
    sensor.visible=s.probe;
    for(const [tick,marker] of marks)marker.position.x=end-tick/20*1.49;
    controls.forEach((fn,i)=>fn([s.fixed,s.probe,s.stage==='running',s.read,false][i]));
    lever.rotation.z=s.stage==='running'?-.56:0;
    scope.text(s.stage==='ready'?f.format(fixedSignal(s).signal)+' cm':'—');
    const a1=vec(sensor.position.x,y,z+.03),a2=vec(sensor.position.x,y+.02,z+.16);
    ray(a1,a2,s.probe&&s.stage==='ready'?.7:0,mint);
    refresh(s);
  }
  return {view:{target:[0,.66,.01],position:[-1.55,5.63,9.2]},paint,frame:()=>getState().stage==='running'&&refresh(getState())};
}

export function mountDispersivePacket3D(api) {
  const {THREE,getState,apparatus,t,tag,dispatch}=api;
  const a=opticsWorkshop(api,8.75,5.83);
  const {group,unit,mesh,box,cylinder,dark,silver,cyan,gold:brass}=a;
  const x=m=>-3.28+m*2.17, z=-.46, width=6.51, top=.48;
  const f=nfmt(t);
  const tank=unit('transparent wave flume');
  tank.position.set(.0,0,z);
  const pane=a.metal(0x5fa9c4,{transparent:true,opacity:.33,depthWrite:false});
  box(tank,dark,width+.34,.13,1.90,0,.38,0);
  for(const side of [-1,1]) {
    box(tank,pane,width+.24,.58,.07,0,.70,side*.87);
    box(tank,pane,.12,.58,1.74,side*(width/2+.06),.70,0);
    box(tank,silver,width+.22,.04,.063,0,1.015,side*.91);
  }
  const liquid=a.metal(0x228aaf,{transparent:true,opacity:.69,roughness:.25,depthWrite:false});
  const volume=box(tank,liquid,width,.12,1.71,0,top,0);
  const plane=new THREE.PlaneGeometry(width,1.69,151,5);
  const heights=plane.getAttribute('position');
  const surface=mesh(tank,plane,a.metal(0x62cea8,{transparent:true,opacity:.74,roughness:.32,side:THREE.DoubleSide,depthWrite:false}),0,top,0);
  surface.rotation.x=-Math.PI/2;
  surface.frustumCulled=false;
  const profile=line(a,blue,181),upper=line(a,0x99f0cd),lower=line(a,0x99f0cd);
  const assembly=unit('packet paddle');
  assembly.position.set(x(0)-.15,0,z);
  box(assembly,dark,.49,.41,.65,0,.62,0);
  cylinder(assembly,silver,.076,.67,0,.95,0);
  const paddle=box(assembly,brass,.055,.47,1.33,.22,.74,0);
  const trigger=unit('packet launcher grip',assembly);
  box(trigger,brass,.45,.13,.38,-.04,1.36,.08);
  api.register(trigger,{id:'packet-trigger',up:(_,{moved})=>{if(!moved)dispatch({type:'launch'});}});

  const detectorSpecs=[{key:'gateA',position:'gateA20',id:'packet-gate-a',z:.90,label:'A',finish:brass},
    {key:'gateB',position:'gateB20',id:'packet-gate-b',z:-1.73,label:'B',finish:cyan}];
  for(const g of detectorSpecs) {
    a.rail(x(.2),x(2.8),g.z);
    const body=unit(g.id);
    box(body,dark,.48,.097,.61,0,.342,g.z);
    cylinder(body,silver,.051,.71,0,.733,g.z);
    const bridgeZ=(g.z+z)/2;
    box(body,g.finish,.115,.094,Math.abs(g.z-z),0,1.124,bridgeZ);
    box(body,g.finish,.26,.169,.31,0,1.124,z);
    const grip=unit('gate foot',body);
    box(grip,g.finish,.44,.17,.39,0,.52,g.z);
    g.labelText=a.label(body,.61,.30,0,1.19,g.z);
    g.body=body;
    shift(a,api,grip,g.id,g.position,.52,true,p=>clamp(Math.round((p-x(0))/2.17*20),4,56),paint);
    for(const tick of [4,12,32,48,56])a.anchor(g.id+'-'+tick,x(tick/20),.52,g.z);
    tag?.(body,()=>g.label+' · '+f.format(getState()[g.position]/20)+' m',{priority:3,anchor:[0,1.42,g.z]});
  }

  const stageDepth=unit('flume depth controller');
  const depthZ=1.67;
  const depthX=ticks=>-3.22+(ticks-1)*3.1/99;
  a.rail(-3.43,.04,depthZ);
  box(stageDepth,brass,.45,.158,.40,0,.52,depthZ);
  for(const tick of [1,10,50,100])a.anchor('packet-depth-'+tick,depthX(tick),.52,depthZ);
  shift(a,api,stageDepth,'packet-depth','depth50',.52,true,p=>clamp(Math.round((p+3.22)/3.1*99+1),1,100),paint);
  const timer=instrument(a,2.18,1.40,1.26);
  const switches=panel(a,[['packet-fill','Đổ nước','Fill','water'],['packet-fit-a','Gắn A','Fit A','gateA'],['packet-fit-b','Gắn B','Fit B','gateB'],
    ['packet-launch','Phát bó','Launch','launch'],['packet-read','Đọc số','Read','read'],['packet-stop','Dừng','Stop','stop']],2.48);
  tag?.(stageDepth,()=>f.format(getState().depth50/50)+' m',{priority:1,anchor:[0,.83,depthZ]});
  tag?.(timer.body,()=>{
    const s=getState();
    return s.stage==='ready'?f.format(waterTimes(s).group)+' m/s':t(['Bộ đếm','Timer']);
  },{priority:2,anchor:[0,1.24,0]});

  function animate(s) {
    const times=waterTimes(s);
    const fraction=s.stage==='running'?(apparatus?.launchFraction?.()??0):1;
    const y=surface.position.y;
    if(s.water) {
      for(let i=0;i<=151;i++) {
        const point=packetAt(s,3*i/151,fraction,times);
        for(let row=0;row<=5;row++)heights.setZ(i+row*152,.146*point.wave);
      }
      heights.needsUpdate=true;
      plane.computeVertexNormals();
    }
    profile(s.water,p=>[x(p*3),y+.156*packetAt(s,3*p,fraction,times).wave,z]);
    const track=s.water&&s.stage!=='setup';
    upper(track,p=>[x(p*3),y+.19*packetAt(s,3*p,fraction,times).envelope,z+.24]);
    lower(track,p=>[x(p*3),y-.19*packetAt(s,3*p,fraction,times).envelope,z+.24]);
    const time=fraction*(times.secondS+.18*times.periodS);
    if(s.stage==='ready')timer.text(f.format(times.secondS-times.firstS)+' s');
    else if(s.stage==='running')timer.text(f.format(time)+' s');
    else timer.text('—');
    const arrivals=[times.firstS,times.secondS];
    for(const [i,g] of detectorSpecs.entries()) {
      const latched=s.stage==='ready'||s.stage==='running'&&time>=arrivals[i];
      g.labelText(latched?f.format(arrivals[i])+' s':g.label);
    }
    if(s.stage==='running')paddle.position.x=.22+.10*Math.sin(2*Math.PI*fraction*4);
    else paddle.position.x=.22;
    return s.stage==='running';
  }
  function paint(s) {
    for(const g of detectorSpecs){g.body.visible=s[g.key];g.body.position.x=x(s[g.position]/20);}
    switches.forEach((fn,i)=>fn([s.water,s.gateA,s.gateB,s.stage==='running',s.read,false][i]));
    const level=.07+.29*s.depth50/100;
    volume.visible=surface.visible=stageDepth.visible=s.water;
    volume.scale.y=level;
    volume.position.y=top+level/2;
    surface.position.y=top+level+.002;
    stageDepth.position.x=depthX(s.depth50);
    animate(s);
  }
  return {view:{target:[0,.60,.03],position:[-1.52,6.65,9.17]},paint,frame:()=>getState().stage==='running'&&animate(getState())};
}

export function mountTransmissionReflection3D(api) {
  const {THREE,getState,apparatus,register,dispatch,tag,t}=api;
  const a=opticsWorkshop(api,8.65,6.15);
  const {group,vec,unit,mesh,box,cylinder,dark,silver,cyan,gold:brass}=a;
  const x=m=>-3.05+m*1.47, z=.02,y=.99;
  const f=nfmt(t);
  const source=unit('pulse generator');
  source.position.set(-3.43,0,z);
  box(source,dark,.67,.56,.72,0,.72,0);
  box(source,brass,.65,.070,.70,0,1.006,0);
  const button=unit('pulse button',source);
  cylinder(button,brass,.14,.097,0,1.150,0);
  register(button,{id:'line-trigger',up:(_,{moved})=>{if(!moved)dispatch({type:'launch'});}});
  a.rail(x(0)-.20,x(4)+.12,.62);
  const coax=a.metal(0x487388,{roughness:.65});
  cylinder(group,coax,.083,x(4)-x(0),.5*(x(4)+x(0)),y,z).rotateZ(Math.PI/2);
  const signal=line(a,gold,171);
  const copper=a.metal(0xd49854,{metalness:.38,roughness:.46});
  const load=unit('termination cartridge');
  load.position.set(x(4),0,z);
  a.slot('resistive load socket',x(4),z);
  box(load,dark,.57,.13,.69,0,.38,0);
  cylinder(load,silver,.066,.49,0,.65,0);
  cylinder(load,copper,.17,.64,.41,y,0).rotateZ(Math.PI/2);
  for(let i=0;i<3;i++)cylinder(load,dark,.177,.045,.23+i*.11,y,0).rotateZ(Math.PI/2);
  const rLabel=a.label(load,.77,.31,.33,1.215,0);
  const coupler=unit('directional coupler');
  box(coupler,dark,.54,.12,.56,0,.38,.60);
  cylinder(coupler,silver,.061,.58,0,.67,.44);
  box(coupler,cyan,.42,.31,.39,0,y,.13);
  const grip=unit('coupler carriage grip',coupler);
  box(grip,cyan,.45,.165,.40,0,.52,.70);
  shift(a,api,grip,'line-coupler','coupler10',.52,true,p=>clamp(Math.round((p-x(0))/1.47*10),0,40),paint);
  for(const m of [0,10,20,30,40])a.anchor('line-coupler-'+m,x(m/10),.52,.70);
  const voltageClip=unit('termination voltage probe');
  voltageClip.position.set(x(4),0,z-.63);
  box(voltageClip,dark,.48,.13,.50,0,.40,0);
  cylinder(voltageClip,silver,.066,.65,0,.71,0);
  box(voltageClip,brass,.26,.20,.37,0,1.09,.20);
  const bridge=a.ray(.021);
  const monitor=unit('dual-channel oscilloscope');
  monitor.position.set(.10,0,-1.94);
  box(monitor,dark,2.92,.14,.77,0,.38,0);
  box(monitor,dark,2.79,1.30,.31,0,1.055,0);
  const graph=a.graphic(monitor,2.62,1.06,[0,1.08,.161],[0,0,0]);
  const headline=a.label(monitor,2.74,.33,0,1.723,.01);
  const controls=panel(a,[['line-load','Cắm tải','Load','load'],['line-fit-coupler','Bộ ghép','Coupler','probe'],['line-fit-load-probe','Đo tải','Load probe','loadProbe'],
    ['line-launch','Phát xung','Launch','launch'],['line-read','Đọc số','Read','read'],['line-stop','Dừng','Stop','stop']],2.40);
  tag?.(coupler,()=>f.format(getState().coupler10/10)+' m',{priority:3,anchor:[0,1.28,.64]});
  tag?.(load,()=>getState().loadOhm+' Ω',{priority:2,anchor:[.35,1.47,0]});
  tag?.(monitor,()=>{
    const s=getState();return s.stage==='ready'?'Γ '+f.format(lineSignal(s).reflection):t(['Dao động kí','Oscilloscope']);
  },{priority:2,anchor:[0,1.96,0]});
  let prev;
  function render(s,times,values,fraction) {
    const {ctx,canvas,refresh}=graph,w=canvas.width,h=canvas.height;
    const phase=Math.round(fraction*75);
    const key=[s.stage,s.coupler10,s.impedanceOhm,s.loadOhm,s.amplitudeHalf,phase].join('/');
    if(prev===key)return;
    prev=key;
    ctx.fillStyle='#152d39';ctx.fillRect(0,0,w,h);
    ctx.strokeStyle='#487788';ctx.lineWidth=2;
    for(let i=1;i<=8;i++){
      ctx.beginPath();ctx.moveTo(i*w/9,0);ctx.lineTo(i*w/9,h);ctx.stroke();
    }
    function trace(channel,pulse,center){
      ctx.strokeStyle=channel;ctx.lineWidth=5;ctx.beginPath();
      for(let i=0;i<=130;i++){
        const ns=i/130*43,d=ns-center;
        const shape=d>=0&&d<=3?Math.sin(d*Math.PI/3)**2:0;
        const strength=s.stage==='setup'||s.stage==='running'&&ns>43*fraction?0:shape*pulse;
        const px=i/130*w,py=h*.5-strength*h*.38;
        if(i)ctx.lineTo(px,py);else ctx.moveTo(px,py);
      }
      ctx.stroke();
    }
    trace('#ffc983',1,times.forwardNs);
    trace('#77dfe9',values.reflection,times.returnNs);
    refresh();
  }
  function animate(s) {
    const fraction=s.stage==='running'?(apparatus?.launchFraction?.()??0):1;
    const times=lineTimes(s),values=lineSignal(s);
    signal(s.stage==='running',p=>[x(4*p),y+.18+.11*pulseAt(s,4*p,fraction,times,values),z]);
    render(s,times,values,fraction);
    if(s.stage==='ready')headline('Γ = '+f.format(values.reflection)+'  ·  '+f.format(values.loadVoltage)+' V');
    else headline(s.stage==='running'?Math.round(fraction*100)+'%':t(['Xung tới / phản xạ','Forward / reflected']));
    return s.stage==='running';
  }
  function paint(s) {
    load.visible=s.load;
    coupler.visible=s.probe;
    coupler.position.x=x(s.coupler10/10);
    voltageClip.visible=s.loadProbe;
    rLabel(s.loadOhm+' Ω');
    bridge(vec(x(4),1.09,z-.23),vec(x(4)+.27,y,z),s.loadProbe&&s.load?.73:0,mint);
    controls.forEach((fn,i)=>fn([s.load,s.probe,s.loadProbe,s.stage==='running',s.read,false][i]));
    animate(s);
  }
  return {view:{target:[0,.64,.09],position:[-1.20,6.20,9.34]},paint,frame:()=>getState().stage==='running'&&animate(getState())};
}
