import {heatTransportChannels,heatTransportConfig,heatTransportTools,observeHeatTransport} from './heat-transport-practice.js?v=109';
import {thermalTools,clamp} from './thermal-three-tools.js?v=104';

function mountThermalRack(context,id){
  const {group,getState,dispatch,register,tag,t}=context;
  const b=thermalTools(context);
  const {p,box,tube,rod,ring,ball,digits,label,probe,plate,piece,text}=b;
  const wall=id==='layered_wall',bar=id==='transient_heat_bar',balance=id==='radiative_balance';
  const model=heatTransportConfig(id);
  const locale=t(['vi-VN','en-US']);
  const fmt=new Intl.NumberFormat(locale,{maximumFractionDigits:3});
  const act=(type,fields)=>dispatch({type,...fields});
  const installable=[];
  const visual=(key,home,target,painter)=>{
    const node=piece(...home);
    painter(node);
    const dock=typeof target==='function'?target:()=>target;
    const fit=()=>act('fit',{tool:key});
    b.install(node,'ht:'+key,()=>getState().installed[key]?home:dock(getState()),
      fit,()=>paint(getState()),()=>act('placement'),.79);
    installable.push({key,home,dock,node});
    return node;
  };
  const title=(node,key,y,z,width)=>label(node,t(heatTransportTools[key]),0,y,z,width,.14,true);
  const frame=(node,color,width,height,depth)=>{
    box(node,p.frame,width+.13,height+.08,depth+.08,0,0,0);
    return box(node,color,width,height,depth,0,0,.049);
  };
  const railCenter=.14,railHalf=1.85,rodY=1.24,rodZ=-.21;
  const rail=progress=>railCenter+(progress-.5)*2*railHalf;
  const layerWidth=(state,index)=>index===1?.35+state.thickness1*4:.32+state.thickness2*3;
  const join=.04;
  const wallProbeX=(state,slot)=>slot==='interface'?join:slot==='hot'
    ?join-layerWidth(state,1)-.14:join+layerWidth(state,2)+.14;
  let paintShape,probePreview;
  if(wall||bar){
    box(group,p.frame,5.15,.15,.92,.06,.49,-.10);
    box(group,p.aluminum,5.03,.065,.76,.06,.59,-.08);
    for(const x of [-2.13,2.24])box(group,p.frame,.17,.56,.47,x,.86,-.22);
    const partRackY=.72,front=.98;
    const platePart=(key,color,home,dock)=>visual(key,home,dock,node=>{
      frame(node,color,.38,.84,.87);
      title(node,key,.02,.52,.69);
    });
    const parkProbe=[-2.53,2.10,.13],heads=probe(null,'T',...parkProbe);
    const probeDock=(state,value)=>[wall?wallProbeX(state,value):rail(value/100),1.92,rodZ+.22];
    const nearestWall=(state,x)=>['hot','interface','cold'].reduce((closest,key)=>
      Math.abs(wallProbeX(state,key)-x)<Math.abs(wallProbeX(state,closest)-x)?key:closest);
    const fromPoint=(state,x)=>wall?nearestWall(state,x):clamp(Math.round((.5+(x-railCenter)/(2*railHalf))*20)*5,10,90);
    b.move(heads.node,'ht:probe',{
      tap(){if(!getState().running)act('fit',{tool:'probe'});},
      preview(delta,start){
        const state=getState();
        if(!state.installed.probe)heads.node.position.copy(start).add(delta);
        else{
          probePreview=fromPoint(state,start.x+delta.x);
          paint(state);
        }
      },
      release(delta,start){
        const state=getState();
        const x=start.x+delta.x;
        if(state.installed.probe)act('position',{value:fromPoint(state,x)});
        else if(Math.abs(start.y+delta.y-1.92)<.67&&Math.abs(x)<2.44)act('fit',{tool:'probe'});
        else act('placement');
      },
      paint(){probePreview=undefined;paint(getState());}
    });
    if(wall){
      const warm=platePart('hot',p.red,[-2.74,partRackY,front],state=>[wallProbeX(state,'hot')-.14,rodY,rodZ]);
      const cold=platePart('cold',p.blue,[2.66,partRackY,front],state=>[wallProbeX(state,'cold')+.14,rodY,rodZ]);
      const bricks=[1,2].map((index)=>{
        const key='layer'+index;
        const sign=index===1?-1:1;
        const home=[sign*1.09,.76,1.16];
        const dock=state=>[join+sign*layerWidth(state,index)/2,rodY,rodZ];
        const node=visual(key,home,dock,part=>{
          frame(part,index===1?p.amber:p.teal,.80,1.04,.78);
          for(const x of [-.27,-.09,.09,.27])box(part,p.aluminum,.027,.87,.023,x,0,.458);
          title(part,key,.18,.484,.79);
        });
        return {key,node,index};
      });
      visual('flux',[2.75,1.99,.20],state=>[wallProbeX(state,'cold')+.29,1.96,.42],node=>{
        frame(node,p.teal,.64,.40,.48);
        title(node,'flux',0,.295,.60);
      });
      const marker=ring(group,p.white,.10,join,1.78,rodZ+.28);
      marker.rotation.x=0;
      register(marker,{id:'ht:join'});
      const slope=rod(group,p.copper,.056,[-1.55,1.28,-.02],[1.55,1.28,-.02]);
      paintShape=state=>{
        for(const {key,node,index} of bricks)node.scale.x=state.installed[key]?layerWidth(state,index)/.93:1;
        warm.rotation.y=state.installed.hot?0:-.16;
        cold.rotation.y=state.installed.cold?0:.16;
        marker.visible=state.installed.layer1&&state.installed.layer2;
        slope.visible=state.running;
        heads.node.position.set(...(state.installed.probe?probeDock(state,probePreview??state.probePosition):parkProbe));
      };
    }else{
      platePart('leftBath',p.blue,[-2.74,partRackY,front],[rail(0)-.14,rodY,rodZ]);
      platePart('rightBath',p.blue,[2.70,partRackY,front],[rail(1)+.14,rodY,rodZ]);
      const barHome=[1.08,.79,1.04];
      const width=2*railHalf;
      const pieces=[];
      visual('bar',barHome,[railCenter,rodY,rodZ],node=>{
        box(node,p.frame,width+.05,.26,.34,0,0,0);
        for(let index=0;index<13;index++){
          const material=p.blue.clone();
          box(node,material,width/13-.016,.20,.30,-width/2+width*(index+.5)/13,.032,.059);
          pieces.push(material);
        }
      });
      box(group,p.frame,width+.11,.17,.12,railCenter,rodY-.35,.36);
      for(let i=0;i<=10;i++){
        box(group,p.aluminum,.014,.054,.013,rail(i/10),rodY-.32,.432);
        if(i%5===0)label(group,String(i*10)+'%',rail(i/10),rodY-.392,.431,.29,.075,true);
      }
      paintShape=(state,observed)=>{
        for(const [index,material] of pieces.entries()){
          const section=Math.sin(Math.PI*(index+.5)/pieces.length);
          material.color.copy(p.blue.color).lerp(p.red.color,section*(state.running?observed.amplitude/80:1)*.9);
        }
        heads.node.position.set(...(state.installed.probe?probeDock(state,probePreview??state.probePosition):parkProbe));
      };
    }
  }else{
    const sampleHome=[-.37,.66,1.12],sampleDock=[.61,1.21,-.19];
    const pad=p.red.clone();
    const sample=visual('sample',sampleHome,sampleDock,node=>{
      box(node,p.frame,.83,.19,.78,0,-.33,0);
      if(balance)frame(node,pad,.83,.83,.15);
      else tube(node,pad,.41,.54,0,0,0);
      title(node,'sample',-.10,.456,.76);
    });
    const traceMaterial=b.transparent(0xffd36c,.29);
    let activeShape,ambientShape;
    if(balance){
      const home=[-2.59,.75,1.08],dock=[-1.88,1.18,-.17];
      const lamp=piece(...home),hood=piece();
      box(lamp,p.frame,.77,.19,.68,0,-.32,0);
      lamp.add(hood);
      tube(hood,p.amber,.32,.63,0,0,0).rotation.z=Math.PI/2;
      tube(hood,p.brass,.31,.08,.33,0,0).rotation.z=Math.PI/2;
      title(lamp,'lamp',-.32,.38,.77);
      b.move(lamp,'ht:lamp',{
        tap(){
          const state=getState();
          if(!state.installed.lamp)act('fit',{tool:'lamp'});
          else act('aim',{value:!state.aimed});
        },
        preview(delta,start){if(!getState().installed.lamp)lamp.position.copy(start).add(delta);},
        release(delta,start){
          const state=getState();
          if(state.installed.lamp)act('aim',{value:delta.x>0});
          else if(Math.hypot(start.x+delta.x-dock[0],start.y+delta.y-dock[1])<.78)act('fit',{tool:'lamp'});
          else act('placement');
        },
        paint(){paint(getState());}
      });
      const chamber=visual('shield',[1.80,.88,1.02],[.61,1.12,-.21],node=>{
        box(node,p.glass,1.28,1.26,1.22,0,.03,0);
        for(const x of [-.59,.59])for(const z of [-.54,.54])box(node,p.aluminum,.065,1.25,.065,x,.03,z);
        box(node,p.frame,1.37,.12,1.25,0,-.58,0);
        box(node,p.aluminum,1.37,.10,1.25,0,.69,0);
        title(node,'shield',-.55,.644,1.21);
      });
      const beam=rod(group,traceMaterial,.24,[-1.57,1.18,-.17],[.47,1.21,-.19]);
      activeShape=state=>{
        lamp.position.set(...(state.installed.lamp?dock:home));
        hood.rotation.y=state.aimed?0:-.58;
        chamber.rotation.y=state.installed.shield?0:.12;
        beam.visible=state.running;
        traceMaterial.opacity=.14+.22*(state.intensity-100)/1400;
      };
    }else{
      visual('coating',[-2.44,.79,1.06],[.61,1.22,-.17],node=>{
        tube(node,p.aluminum,.47,.43,0,0,0,true);
        ring(node,p.frame,.46,0,.23,0);
        title(node,'coating',-.10,.48,.83);
      });
      const cover=visual('airGuard',[2.48,1.01,.97],[.61,1.41,-.29],node=>{
        const glass=b.transparent(0x8acddf,.36);
        box(node,glass,1.37,1.23,1.18,0,0,-.09);
        for(const x of [-.63,.63])box(node,p.aluminum,.07,1.26,1.18,x,0,-.09);
        box(node,p.frame,1.34,.16,1.22,0,.61,-.08);
        title(node,'airGuard',.55,.549,1.15);
      });
      const tracerMaterial=b.transparent(0xd88341,.66);
      const jets=[-.28,0,.28].map((x)=>rod(group,tracerMaterial,.04,[.61+x,1.60,-.15],[.61+x*1.6,2.02,.11]));
      activeShape=state=>{
        if(state.running)cover.position.set(.61,1.70,-.47);
        for(const jet of jets)jet.visible=state.running;
      };
      ambientShape=observed=>{tracerMaterial.opacity=clamp(observed.convection/160,.1,.8);};
    }
    visual('probe',[-2.44,2.02,.10],[.79,2.02,.06],node=>{
      frame(node,p.teal,.57,.31,.25);
      rod(node,p.aluminum,.043,[0,-.12,0],[0,-.54,0]);
      tube(node,p.copper,.056,.17,0,-.62,0);
      label(node,'T',0,0,.183,.49,.13,true);
    });
    paintShape=(state,observed)=>{
      sample.scale.x=balance?1:.87+.19*state.mass;
      const temp=state.running?observed.temperature:balance?300:state.initial;
      pad.color.copy(p.blue.color).lerp(p.red.color,clamp((temp-300)/180,.1,1));
      activeShape(state);
      ambientShape?.(observed);
    };
  }
  const start=plate('ht:start',-2.66,.42,1.76,'Bắt đầu','Start',()=>act('start'),1.12,p.green);
  plate('ht:wait',-.93,.42,1.76,'Chờ một bước','Wait one step',()=>act('wait'),1.18,p.brass);
  const read=plate('ht:read',.91,.42,1.76,'Đọc số đo','Read measures',()=>act('sample'),1.15);
  plate('ht:reset',2.66,.42,1.76,'Đặt lại','Reset trial',()=>act('reset'),1.13,p.blue);

  for(const x of [-1.47,1.47]){
    box(group,p.aluminum,.42,.12,.61,x,.26,-.92);
    box(group,p.frame,.13,2.49,.15,x,1.47,-.92);
  }
  box(group,p.frame,5.36,.14,.21,0,2.68,-.65);
  const displays=heatTransportChannels(id).map(({symbol,source,digits:decimals,unit},index)=>{
    const x=(index-1)*1.80;
    const name=Array.isArray(symbol)?t(symbol):symbol;
    box(group,p.frame,1.60,.45,.20,x,2.70,.26);
    box(group,p.frame,.18,.13,.78,x,2.68,-.24);
    label(group,name,x,2.81,.368,1.41,.112,true);
    const draw=digits(group,x,2.65,.369,1.45,.188,true,name);
    return {source,decimals,unit,draw};
  });
  let timeCopy='—';
  const timer=piece(0,2.13,.52);
  box(timer,p.frame,1.37,.25,.14,0,0,0);
  const timePanel=digits(timer,0,0,.079,1.24,.17,true);
  tag?.(timer,()=>text('Chờ','Elapsed')+' · '+timeCopy);
  function paint(state){
    const observed=observeHeatTransport(id,state);
    for(const {key,node,home,dock} of installable)node.position.set(...(state.installed[key]?dock(state):home));
    paintShape(state,observed);
    const ready=state.running&&(!model.steady||state.clock===3)&&(!wall||state.probePosition==='interface');
    for(const {source,decimals,unit,draw} of displays){
      const value=Number(observed[source].toFixed(decimals));
      draw(ready?value.toLocaleString(locale,{minimumFractionDigits:decimals,maximumFractionDigits:decimals})+' '+unit:'—');
    }
    timeCopy=model.steady?state.clock+'/3':fmt.format(observed.timeS)+' s';
    timePanel(timeCopy);
    start.material=state.running?p.amber:p.green;
    read.material=state.sampled?p.green:p.teal;
  }
  return {paint,view:{position:[.56,5.15,10.8],target:[0,1.46,.21]}};
}

export const mountLayeredWall3D=context=>mountThermalRack(context,'layered_wall');
export const mountTransientBar3D=context=>mountThermalRack(context,'transient_heat_bar');
export const mountConvectionRadiation3D=context=>mountThermalRack(context,'convection_radiation');
export const mountRadiativeBalance3D=context=>mountThermalRack(context,'radiative_balance');
