import {workshop} from './electrical-instruments-three.js?v=122';
import {seriesPractice, parallelPractice} from './resistors-practice.js?v=103';
import {voltmeter_designPractice, ammeter_shuntPractice} from './galvanometer-practice.js?v=103';
import {bridgePractice, unbalanced_bridgePractice} from './bridge-practice.js?v=103';

const leadColors = [0x68b7fb, 0xf4a850, 0x3ee0b5, 0xec78bb, 0xb8a4ff, 0xf4e473];
const cartridgeColors = {5:0x2b774e, 10:0x805234, 20:0xb23b34, 30:0xd87023};
const view = {position:[1.4,7.6,10],target:[0,.46,.02]};

function circuitBench(ctx, practice) {
  const {getState,dispatch} = ctx;
  const bench = workshop(ctx);
  const {THREE,group,t,register,requestRender,paints,vector,box,cylinder,groupAt,place,material,label,rack,switchBlock} = bench;
  const tr = (vi,en) => t([vi,en]);
  const format = digits => new Intl.NumberFormat(tr('vi-VN','en-US'),{maximumFractionDigits:digits});
  const two = format(2), three = format(3);
  const calibrating = Boolean(practice.observe);
  const currentSource = practice.id === 'ammeter_shunt';
  const postPairs = calibrating ? [['P','N'],['G+','G−'],['RA','RB']] : [['P','N'],['R1A','R1B'],['R2A','R2B']];
  const postMarks = [['+','−'],calibrating?['+','−']:['A','B'],['A','B']];
  const deckColors = [paints.blue,paints.teal,paints.orange];
  const powerCaptions = [['Đóng nguồn','Switch on'],['Ngắt nguồn','Switch off']];
  const live = state => calibrating ? state.powered : state.closed;
  const source = () => dispatch({type:calibrating ? 'power' : 'toggle-switch'});
  const connect = (a,b) => dispatch({type:calibrating ? 'wire' : 'connect',from:a,to:b});
  const remove = (a,b) => dispatch({type:calibrating ? 'remove' : 'disconnect',from:a,to:b});
  const terminalPositions = new Map();
  const terminalLights = new Map();
  let selected = null;
  let preview, previousPath;
  rack();

  function select(key) {
    selected = key;
    for (const [post,highlight] of terminalLights) highlight.visible = post === key;
  }

  function leadPath(start,end,offset=0) {
    const reach = Math.min(1.56, Math.max(start.z,end.z)+.44+Math.abs(start.x-end.x)*.07+offset);
    const points = [start,
      vector(start.x,.59,reach),vector((start.x+end.x)/2,.44,reach+.05),
      vector(end.x,.59,reach),end];
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,.044,7,false);
  }

  function clearSelection() {
    const active = selected !== null || preview?.visible;
    select(null);
    if (preview) preview.visible = false;
    previousPath = null;
    return active;
  }

  function terminal(id,text,x,paint) {
    const position = vector(x,.51,.62);
    terminalPositions.set(id,position);
    const item = groupAt(x,.16,.62);
    box(item,paints.ink,[.70,.17,.63],0,.16,0);
    cylinder(item,paint,.25,.17,0,.28,0);
    cylinder(item,paints.ink,.119,.081,0,.365,0);
    const marker = place(new THREE.TorusGeometry(.266,.032,8,27).rotateX(Math.PI/2),paints.shell,item,0,.33,0);
    terminalLights.set(id,marker);
    marker.visible = false;
    label(group,x,.311,1.045,.41,.22)(text);
    register(item,{
      id:'post-'+id,plane:new THREE.Plane(vector(0,1,0),-.51),
      move(point) {
        if (live(getState())) return;
        select(id);
        const endpoint = group.worldToLocal(point.clone());
        endpoint.x = THREE.MathUtils.clamp(endpoint.x,-4.18,4.18);
        endpoint.z = THREE.MathUtils.clamp(endpoint.z,-2.23,2.2);
        if (!previousPath || previousPath.distanceToSquared(endpoint)>.0009) {
          preview.geometry.dispose();
          preview.geometry = leadPath(position,endpoint);
          previousPath = endpoint;
        }
        preview.visible = true;
      },
      cancel:clearSelection,
      up(_point,{targetId,moved}) {
        if (moved) {
          const destination = targetId?.slice(5);
          clearSelection();
          if (targetId?.startsWith('post-') && terminalPositions.has(destination) && destination!==id) connect(id,destination);
        } else if (live(getState())) {
          clearSelection();
        } else if (selected && selected!==id) {
          const from = selected;
          clearSelection();
          connect(from,id);
        } else {
          select(selected ? null : id);
        }
      }
    });
  }

  const boxes = [-3,0,3].map((x,index) => {
    const item = groupAt(x,.16,-.46);
    box(item,paints.ink,[2.76,.27,2.35],0,.14,0);
    box(item,deckColors[index],[2.58,.10,2.16],0,.32,0);
    const heading = label(item,0,.376,-.83,2.31,.25,{ink:'#10283b'});
    for (const [slot,dx] of [[0,-.63],[1,.63]]) {
      terminal(postPairs[index][slot],postMarks[index][slot],x+dx,index===0?(slot===0?paints.red:paints.black):deckColors[index]);
    }
    return {item,heading};
  });

  const cablePaints = leadColors.map(color=>material(color));
  preview = place(new THREE.BufferGeometry(),paints.shell,group,0,0,0);
  preview.visible = false;
  const terminalKeys = [...terminalPositions.keys()];
  const leadModels = new Map();
  const key = (a,b) => [a,b].sort().join(':');
  for (const [index,first] of terminalKeys.entries()) for (const second of terminalKeys.slice(index+1)) {
    const wire = place(leadPath(terminalPositions.get(first),terminalPositions.get(second),index%4*.055),cablePaints[0],group,0,0,0);
    const id = key(first,second);
    wire.visible = false;
    leadModels.set(id,wire);
    register(wire,{id:'wire-'+id,up:(_point,{moved})=>{
      if (!moved) { clearSelection(); remove(first,second); }
    }});
  }

  const power = switchBlock('power',-3.05,1.88,powerCaptions,()=>{
    clearSelection(); source();
  },paints.shell);
  const sourceMeter = label(boxes[0].item,0,.383,-.42,2.19,.47,{ink:'#adffe0',background:'#0d2835',mobile:tr('Nguồn','Supply')});
  boxes[0].heading(calibrating ? tr('Nguồn chuẩn','Reference source') : tr('Nguồn một chiều','DC supply'));

  function knob(id,x,z,action) {
    const object = groupAt(x,.50,z);
    cylinder(object,paints.black,.29,.16,0,.10,0);
    box(object,paints.shell,[.08,.035,.28],0,.19,0);
    register(object,{id,up:(_point,{moved})=>{if(!moved)action();}});
    return object;
  }

  function resistorControls() {
    const steps=[3,6,9,12], cartridges=[5,10,20,30];
    const cycle = (component,values) => {
      const value = getState()[component];
      dispatch({type:'select-component',component,value:values[(values.indexOf(value)+1)%values.length]});
    };
    knob('voltage',-3,-.29,()=>cycle('supplyV',steps));
    const branches = boxes.slice(1).map(({item,heading},index) => {
      const branch=index+1;
      const sub=['₁','₂'][index];
      heading(tr('Điện trở','Resistor')+' R'+sub);
      const component=groupAt(index*3,.57,-.29);
      const axis = geometry=>geometry.rotateZ(Math.PI/2);
      const band = (radius,length,paint,x) => place(axis(new THREE.CylinderGeometry(radius,radius,length,26)),paint,component,x,0,0);
      band(.045,1.98,paints.silver,0);
      band(.20,1.30,material(0xefce99),0);
      const first=material(cartridgeColors[10]);
      const multiplier=material(0x151917);
      band(.206,.11,first,-.35);
      band(.207,.09,paints.black,-.12);
      band(.207,.10,multiplier,.12);
      band(.205,.09,paints.copper,.38);
      register(component,{id:'resistor-'+branch,up:(_point,{moved})=>{if(!moved)cycle('r'+branch+'Ohm',cartridges);}});
      const volts=label(item,0,.383,-.46,2.25,.35,{ink:'#aaffdf',background:'#102939',mobile:'R'+sub,priority:2});
      const amps=label(item,0,.383,.62,2.25,.28,{ink:'#aaffdf',background:'#102939'});
      return (state,reading)=>{
        const ohms=state['r'+branch+'Ohm'];
        first.color.setHex(cartridgeColors[ohms]);
        multiplier.color.setHex(ohms===5?0xc69a3d:0x151917);
        volts((reading ? two.format(reading['v'+branch+'V'])+' V' : '— V')+'  ·  '+ohms+' Ω');
        amps((reading ? three.format(reading['i'+branch+'A']) : '—')+' A');
      };
    });
    return state=>{
      sourceMeter(two.format(state.supplyV)+' V');
      const reading=practice.measure(state);
      for (const paint of branches) paint(state,reading);
    };
  }

  function calibratorControls() {
    const sourceDial = groupAt(-3,.57,-.23);
    box(sourceDial,paints.black,[1.80,.12,.27],0,.02,0);
    for (const x of [-.78,-.39,0,.39,.78]) box(sourceDial,paints.silver,[.017,.015,.16],x,.087,0);
    const handle = groupAt(-3,.67,-.23);
    box(handle,paints.orange,[.25,.20,.32],0,0,0);
    const dragPlane = new THREE.Plane(vector(0,1,0),-.67);
    const levelX = level => -3.78+1.56*level/100;
    const setLevel = point => Math.round(THREE.MathUtils.clamp((point.x+3.78)/1.56,0,1)*100);
    register(handle,{id:'reference-level',plane:dragPlane,
      move:point=>{ if (getState().powered) handle.position.x=levelX(setLevel(point)); },
      cancel:()=>{handle.position.x=levelX(getState().level);},
      up:(point,{moved})=>{
        if (moved) dispatch({type:'level',value:setLevel(point)});
        handle.position.x=levelX(getState().level);
      }
    });
    boxes[1].heading(tr('Điện kế','Galvanometer'));
    const dial = groupAt(0,.55,-.59);
    box(dial,paints.black,[2.42,.16,1.49],0,0,0);
    box(dial,paints.shell,[2.24,.095,1.31],0,.10,0);
    const pivotZ=.39;
    for(let mark=0;mark<=10;mark++){
      const angle=-1.04+mark*.208;
      const tick=box(dial,mark===10?paints.red:paints.ink,[.032,.013,mark%5===0?.155:.09],Math.sin(angle)*.92,.158,pivotZ-Math.cos(angle)*.92);
      tick.rotation.y=-angle;
    }
    label(dial,-.83,.161,.23,.31,.20,{ink:'#132b38'} )('0');
    label(dial,.84,.161,.23,.43,.20,{ink:'#a32735'} )('100%');
    const needle = new THREE.Group();
    needle.position.set(0,.181,pivotZ);
    dial.add(needle);
    box(needle,paints.red,[.048,.018,.87],0,0,-.395);
    cylinder(dial,paints.black,.091,.043,0,.194,pivotZ);

    boxes[2].heading(tr('Hộp điện trở','Resistance box'));
    const resistance = label(boxes[2].item,0,.383,.31,2.15,.36,{ink:'#adffe0',background:'#102939',mobile:tr('Hộp R','Resistance box')});
    let dialReading;
    ctx.tag?.(dial,()=>dialReading,{priority:3});
    const fins = groupAt(3,.55,-.57);
    for (const x of [-.77,-.46,-.15,.16,.47,.78]) box(fins,paints.ink,[.102,.19,.68],x,.06,0);
    const confirm = switchBlock('verify',3.05,1.88,[['Xác nhận','Confirm']],()=>dispatch({type:'verify'}),paints.teal);
    return state=>{
      const measure=practice.observe(state);
      const fraction=state.powered?measure.coilA*1000/state.coilMa:0;
      dialReading=tr('Điện kế','Galvanometer')+' · '+(state.powered?two.format(fraction*100)+'%':'—');
      const unit=currentSource?' A':' V';
      sourceMeter((state.powered?three.format(measure.stimulus):'—')+unit+'  ·  '+state.level+'%');
      resistance(three.format(state.resistorOhm)+' Ω');
      needle.rotation.y=1.04-2.08*Math.min(1.08,fraction);
      handle.position.x=levelX(state.level);
      confirm(state.verified);
    };
  }

  const paintInstruments = calibrating ? calibratorControls() : resistorControls();
  function paint(state) {
    if (live(state)) clearSelection();
    power(live(state));
    for (const wire of leadModels.values()) wire.visible=false;
    for (const [index,[first,second]] of state.wires.entries()) {
      const wire=leadModels.get(key(first,second));
      wire.material=cablePaints[index%cablePaints.length];
      wire.visible=true;
    }
    paintInstruments(state);
    requestRender();
  }
  return {paint,view,clearSelection};
}

export const mountSeries3D = ctx => circuitBench(ctx,seriesPractice);
export const mountParallel3D = ctx => circuitBench(ctx,parallelPractice);
export const mountVoltmeter3D = ctx => circuitBench(ctx,voltmeter_designPractice);
export const mountAmmeter3D = ctx => circuitBench(ctx,ammeter_shuntPractice);

function bridgeBench(ctx,practice) {
  const {getState,dispatch}=ctx;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,material,label,rack,meter,switchBlock,probes}=workshop(ctx);
  const fine = new Intl.NumberFormat(t(['vi-VN','en-US']),{minimumFractionDigits:3,maximumFractionDigits:3});
  const simple = new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:2});
  const loaded = practice.id==='unbalanced_bridge';
  const nodes = {P:{x:0,z:-1.92,tag:'+'},A:{x:-1.37,z:0,tag:'A'},B:{x:1.37,z:0,tag:'B'},N:{x:0,z:1.3,tag:'−'}};
  const keyPower=switchBlock('power',-3.17,-1.55,[['Đóng nguồn','Switch on'],['Ngắt nguồn','Switch off']],()=>dispatch({type:'power'}),paints.shell);
  const source=label(group,-3.18,.19,-2.16,1.39,.37,{ink:'#a4ffe7',background:'#102b3d'});
  const meterPaint=meter('read',3.02,-1.52,loaded?['Điện kế · Đọc số','Galvanometer · Read']:['Vôn kế · Đọc số','Voltmeter · Read'],()=>dispatch({type:'read'}));
  rack();
  const probePaint=probes({clips:[{id:'red',cColor:'red',alt:true},{id:'black',cColor:'black',alt:false}],positions:nodes,
    clipState:getState,sourceZ:1.92,connect(probe,node){dispatch({type:'place',probe,node:getState()[probe]===node?null:node});}});

  const layout=[['P','A','r1',-3.28,-.07],['A','N','r2',-3.28,1.18],['P','B','r3',3.25,-.07],['B','N','r4',3.25,1.18]];
  const paintArms=layout.map(([from,to,key,restX,restZ],index)=>{
    const a=vector(nodes[from].x,.26,nodes[from].z), b=vector(nodes[to].x,.26,nodes[to].z);
    const center=a.clone().lerp(b,.5);
    const direction=b.clone().sub(a).normalize();
    const angle=-Math.atan2(direction.z,direction.x);
    const position=groupAt(center.x,.17,center.z);
    position.rotation.y=angle;
    box(position,paints.ink,[1.37,.16,.68],0,.06,0);
    box(position,paints.silver,[1.16,.04,.55],0,.157,0);
    for (const x of [-.52,.52]){
      cylinder(position,paints.copper,.115,.108,x,.21,0);
      box(position,paints.black,[.075,.03,.055],x,.27,0);
    }
    for (const [n,sign] of [[a,-1],[b,1]]){
      const base=center.clone().addScaledVector(direction,sign*.48);
      const line=new THREE.LineCurve3(base,n);
      place(new THREE.TubeGeometry(line,1,.042,7,false),paints.copper,group,0,0,0);
    }
    register(position,{id:'socket-'+key,up:(_point,{moved})=>{if(!moved)dispatch({type:'fit',key});}});

    const part=groupAt(restX,.33,restZ);
    const turn=geometry=>geometry.rotateZ(Math.PI/2);
    place(turn(new THREE.CylinderGeometry(.053,.053,1.20,16)),paints.silver,part,0,0,0);
    place(turn(new THREE.CylinderGeometry(.177,.177,.84,24)),material([0xefd39f,0xa9ded7,0xf3bd8a,0xc2cef0][index]),part,0,0,0);
    for (const [i,x] of [-.24,-.055,.18].entries()) {
      place(turn(new THREE.CylinderGeometry(.183,.183,.065,24)),[paints.ink,paints.copper,paints.orange][i],part,x,0,0);
    }
    const tag=label(group,restX,.192,restZ+.32,1.24,.23);
    const liveTag=label(group,center.x+(restX<0?-.63:.63),.194,center.z+.22,1.22,.24);
    const dragPlane=new THREE.Plane(vector(0,1,0),-.35);
    let dragging=false;
    function paint(state){
      const mounted=state.slots[index];
      const reading='R'+(index+1)+' · '+simple.format(state[key])+' Ω';
      liveTag(mounted?reading:'R'+(index+1));
      tag(mounted?'':reading);
      if(!dragging){
        part.position.set(mounted?center.x:restX,mounted?.42:.33,mounted?center.z:restZ);
        part.rotation.y=mounted?angle:0;
      }
    }
    register(part,{id:'cartridge-'+key,plane:dragPlane,
      move(point){if(!getState().powered){dragging=true;part.position.copy(point);}},
      cancel(){dragging=false;paint(getState());},
      up(_point,{moved,targetId}){
        dragging=false;
        if(!moved||targetId==='socket-'+key) dispatch({type:'fit',key});
        paint(getState());
      }
    });
    return paint;
  });

  function paint(state){
    source(simple.format(state.sourceV)+' V');
    keyPower(state.powered);
    probePaint(state);
    for(const update of paintArms) update(state);
    const reading=practice.observe(state);
    meterPaint((reading?fine.format(loaded?reading.meterMa:reading.differenceV):'—')+(loaded?' mA':' V'));
  }
  return {paint,view};
}

export const mountWheatstone3D = ctx => bridgeBench(ctx,bridgePractice);
export const mountLoadedBridge3D = ctx => bridgeBench(ctx,unbalanced_bridgePractice);
