import {workshop} from './electrical-instruments-three.js?v=123';
import {pulseFlight,waveSpeed,doppler_sourcePractice,doppler_observerPractice} from './doppler-practice.js?v=123';
import {practice as soundLevel} from './sound-level-practice.js?v=104';

const view={position:[1.5,6.8,10],target:[0,.64,0]};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

function instruments(ctx){
  const build=workshop(ctx);
  const {THREE,paints,groupAt,box,cylinder,place,material,vector}=build;
  const speaker=groupAt(0,0,0);
  box(speaker,paints.ink,[1.28,.16,1.04],0,.10,0);
  box(speaker,paints.orange,[1.03,1.07,.77],0,.68,0);
  const ring=new THREE.TorusGeometry(.35,.037,8,36);
  place(ring,paints.silver,speaker,0,.71,.426);
  place(new THREE.ConeGeometry(.31,.22,36,1,true).rotateX(Math.PI/2),paints.black,speaker,0,.71,.434);
  const face=material(0xe9b766,{emissive:0xd88331,emissiveIntensity:.06});
  place(new THREE.SphereGeometry(.164,20,15).scale(1,1,.30),face,speaker,0,.71,.51);
  const microphone=groupAt(0,0,0);
  box(microphone,paints.blue,[.75,.13,.75],0,.10,0);
  cylinder(microphone,paints.ink,.085,.76,0,.49,0);
  const micHead=cylinder(microphone,paints.silver,.18,.50,0,.89,0);
  micHead.rotation.z=Math.PI/2;
  place(new THREE.SphereGeometry(.19,20,15),paints.ink,microphone,-.24,.89,0);
  return {...build,speaker,microphone,face,vector};
}

function dopplerBench(ctx,movingSource){
  const {getState,dispatch,apparatus,tag}=ctx;
  const {group,t,register,paints,vector,box,groupAt,rack,switchBlock,speaker,microphone,face}=instruments(ctx);
  const {THREE}=ctx;
  const practice=movingSource?doppler_sourcePractice:doppler_observerPractice;
  const number=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:1});
  const xOf=metres=>-2.60+.075*metres;
  const gapAt=point=>clamp(Math.round((point.x+2.60)/.075),12,48);
  const xy=new THREE.Plane(vector(0,1,0),-.92);
  rack();
  const trackZ=-.48;
  box(group,paints.silver,[7.64,.10,.94],-.05,.25,trackZ);
  for(const z of [-.76,-.21])box(group,paints.frame,[7.48,.12,.082],-.05,.34,z);
  for(let metres=-10;metres<=80;metres+=10)box(group,paints.ink,[.03,.026,.22],xOf(metres),.31,.17);
  let preview=null;
  let micText;
  const sourceCaption=t(['Loa','Speaker']), micCaption=t(['Micrô','Microphone']);
  tag?.(speaker,()=>`${sourceCaption} · ${getState().frequencyHz} Hz`);
  tag?.(microphone,()=>micText,{priority:3});
  register(speaker,{id:'doppler-speaker',up:()=>{if(!getState().speaker)dispatch({type:'install',part:'speaker'});}});
  register(microphone,{id:'doppler-mic',plane:xy,
    move(point){if(getState().receiver){preview=gapAt(point);paint(getState());}},
    cancel(){preview=null;paint(getState());},
    up(point,{moved}){
      preview=null;
      if(!getState().receiver)dispatch({type:'install',part:'receiver'});
      else if(moved)dispatch({type:'gap',value:gapAt(point)});
      paint(getState());
    }
  });
  switchBlock('doppler-start',2.98,1.62,[['Phát xung','Send pulses']],()=>apparatus?.startFlight?.(),paints.teal);
  switchBlock('doppler-reset',.95,1.62,[['Lượt mới','Reset run']],()=>dispatch({type:'reset'}),paints.shell);
  const pulses=Array.from({length:12},()=>box(group,paints.teal,[.027,.91,.85],0,.92,-.44));
  function paint(state){
    const seconds=apparatus?.time?.()??0;
    const flight=pulseFlight(state,movingSource);
    const sourceX=flight.sourceSpeed*seconds;
    const receiverX=(preview??state.gapM)+flight.detectorSpeed*seconds;
    speaker.position.set(state.speaker?xOf(sourceX):-3.02,state.speaker?.29:.16,state.speaker?trackZ:1.53);
    microphone.position.set(state.receiver?xOf(receiverX):-1.46,state.receiver?.29:.16,state.receiver?trackZ:1.55);
    face.emissiveIntensity=state.phase==='running'?.37:.06;
    for (const [i,pulse] of flight.pulses.entries())for(const [direction,index] of [[1,2*i],[-1,2*i+1]]){
      const travel=seconds-pulse.emitted;
      const at=pulse.sourceX+direction*waveSpeed*travel;
      const streak=pulses[index];
      streak.visible=state.phase!=='idle'&&travel>=0&&at>=-16&&at<=84;
      streak.position.x=xOf(at);
      streak.material=direction===1&&seconds>=pulse.arrives?paints.teal:paints.orange;
    }
    const measured=practice.measure(state);
    micText=measured?`${micCaption} · ${number.format(measured.receivedHz)} Hz`:
      state.receiver?`${micCaption} · ${preview??state.gapM} m`:micCaption;
  }
  return {paint,view,frame(){paint(getState());return apparatus?.active?.()===true;}};
}

export const mountDopplerSource3D=ctx=>dopplerBench(ctx,true);
export const mountDopplerObserver3D=ctx=>dopplerBench(ctx,false);

export function mountSoundLevel3D(ctx){
  const {getState,dispatch,tag}=ctx;
  const {THREE,group,t,register,paints,vector,box,rack,meter,switchBlock,speaker,microphone,face}=instruments(ctx);
  const zOf=cm=>cm*.071;
  const cmAt=z=>clamp(Math.round(z/.071),-20,20);
  const micX=1.39;
  let edit=null,micText;
  rack();
  box(group,paints.silver,[.97,.075,3.07],micX,.22,0);
  for (const x of [micX-.26,micX+.26])box(group,paints.frame,[.065,.08,2.99],x,.29,0);
  for(const sign of [-1,1])box(group,paints.teal,[1.15,.055,.044],micX,.27,zOf(sign*4));
  const guide=new THREE.ArrowHelper(vector(1,0,0),vector(-2,.82,0),3.2,0xffb564,.23,.14);
  group.add(guide);
  const speakerModes=['off','reference','sample'];
  register(speaker,{id:'spl-source',up:()=>{
    const s=getState();
    dispatch(s.source?{type:'signal',value:speakerModes[(speakerModes.indexOf(s.signal)+1)%3]}:{type:'mount-source'});
  }});
  register(microphone,{id:'spl-microphone',plane:new THREE.Plane(vector(0,1,0),-.95),
    move(point){if(getState().micCm!==null){edit=cmAt(point.z);paint(getState());}},
    cancel(){edit=null;paint(getState());},
    up(point,{moved}){
      edit=null;
      if(getState().micCm===null)dispatch({type:'mount-mic'});
      else if(moved)dispatch({type:'position',value:cmAt(point.z)});
      paint(getState());
    }
  });
  const caption=t(['Bộ phát','Speaker']);
  const modeLabels={off:t(['Tắt','Off']),reference:t(['Chuẩn I₀','I₀ reference']),sample:t(['Khảo sát','Test signal'])};
  tag?.(speaker,()=>getState().source?caption+' · '+modeLabels[getState().signal]:caption);
  tag?.(microphone,()=>micText,{priority:2});
  const read=meter('spl-read',3.08,-1.51,['Máy đo âm','Sound meter'],()=>dispatch({type:'read'}));
  switchBlock('spl-calibrate',-1.47,1.70,[['Đặt mốc','Set reference']],()=>dispatch({type:'calibrate'}),paints.teal);
  function paint(state){
    speaker.position.set(-2.79,.17,state.source?0:1.42);
    speaker.rotation.y=1.02;
    microphone.position.set(state.micCm===null?3.05:micX,state.micCm===null?.18:.30,state.micCm===null?1.37:zOf(edit??state.micCm));
    guide.visible=state.source&&state.signal!=='off';
    face.emissiveIntensity=guide.visible?.42:.06;
    read(state.read?soundLevel.measure(state).decibels+' dB':state.calibrated&&state.signal==='reference'?'0 dB':'— dB');
    micText=state.micCm===null?t(['Micrô','Microphone']):`${t(['Mic','Mic'])} · ${edit??state.micCm} cm`;
  }
  return {paint,view};
}
