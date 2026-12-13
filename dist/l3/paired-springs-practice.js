import {evaluateAtlas} from '../atlas-catalog.js?v=54';
import {workshop} from './electrical-instruments-three.js?v=122';

const parts={
  a:['Lò xo 1','Spring 1'],b:['Lò xo 2','Spring 2'],
  pair:['Bộ nối hai lò xo','Spring coupling'],
};
const copy={
  springs:['Lắp đủ hai lò xo.','Fit both springs.'],
  pair:['Lắp bộ nối để tải chỉ tác dụng lên hai lò xo.','Fit the coupling before loading both springs.'],
  zero:['Đặt mốc 0 khi móc treo chưa có tải.','Zero the displacement gauge with the hanger unloaded.'],
  load:['Treo quả cân vào móc phía dưới.','Hang the weight from the lower hook.'],
  unload:['Hạ tải trước khi lắp lại dụng cụ hoặc đặt mốc.','Unload the hanger before refitting equipment or zeroing.'],
  range:['Độ dãn vượt thang ngắn. Chọn thang dài hoặc giảm tải.','The extension exceeds the short range. Select the long range or reduce the load.'],
  wrongHook:['Thả quả cân vào móc dưới của cả hệ.','Drop the weight onto the bottom hook of the assembly.'],
  ready:['Thước đã ổn định. Có thể đọc độ dãn.','The displacement is steady. Read the gauge.'],
  measured:['Đã đọc độ dãn. Ghi số đo rồi thử tải khác.','Displacement read. Record it before applying another load.'],
  invalid:['Thiết lập ngoài miền đo.','The setting is outside the measuring range.'],
};
const fields={
  k1:{label:['Độ cứng lò xo 1 (N/m)','Spring 1 stiffness (N/m)'],min:10,max:100,scale:1},
  k2:{label:['Độ cứng lò xo 2 (N/m)','Spring 2 stiffness (N/m)'],min:10,max:100,scale:1},
  mass:{label:['Khối lượng quả cân (kg)','Hanging mass (kg)'],min:20,max:500,scale:100},
};
const round=(value,places)=>Number(value.toFixed(places));
const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const valid=(key,value)=>Object.hasOwn(fields,key)&&Number.isInteger(value)&&value>=fields[key].min&&value<=fields[key].max;
const col=(key,vi,en,unit)=>({key,label:[vi,en],unit});
const initial=()=>({a:false,b:false,pair:false,zero:false,load:false,long:false,sampled:false,k1:30,k2:50,mass:100});
const assembly=state=>!state.a||!state.b?'springs':!state.pair?'pair':null;
const rangeFor=(state,series)=>state.long?series?10:2.5:.5;

export function createPractice(series){
  const id=series?'spring_series':'spring_parallel';
  const name=series?['Hai lò xo ghép nối tiếp','Two springs in series']:['Hai lò xo ghép song song','Two springs in parallel'];
  const prompt=series?
    ['Móc lò xo dưới vào lò xo trên qua khớp nối. Đặt mốc rồi treo tải để đo tổng độ dãn.',
      'Connect the lower spring to the upper spring. Zero the gauge, then hang a load to measure the total extension.']:
    ['Gắn hai lò xo vào cùng thanh ngang. Đặt mốc rồi treo tải vào giữa thanh để đo độ dãn chung.',
      'Link both springs to the same crossbar. Zero the gauge, then hang the load from the center to measure their shared extension.'];
  function observe(state){
    return evaluateAtlas(id,{mass:state.mass/100,k1:state.k1,k2:state.k2});
  }
  function issue(state){
    return assembly(state)||(!state.zero?'zero':!state.load?'load':observe(state).extension>rangeFor(state,series)?'range':null);
  }
  function validate(state){
    return plain(state)&&Object.keys(state).length===10&&
      ['a','b','pair','zero','load','long','sampled'].every(key=>typeof state[key]==='boolean')&&
      Object.keys(fields).every(key=>valid(key,state[key]))&&
      (!state.pair||(state.a&&state.b))&&(!state.zero||state.pair)&&(!state.load||state.pair)&&(!state.sampled||!issue(state));
  }
  function apply(state,action){
    if(!validate(state)||!plain(action))return {message:copy.invalid};
    const update=patch=>({state:{...state,...patch,sampled:false}});
    switch(action.type){
      case 'fit':
        if(state.load)return {message:copy.unload};
        if(action.part==='a'||action.part==='b')return update({[action.part]:!state[action.part],pair:false,zero:false});
        if(action.part==='pair')return state.a&&state.b?update({pair:!state.pair,zero:false}):{message:copy.springs};
        break;
      case 'zero':
        if(state.load)return {message:copy.unload};
        return assembly(state)?{message:copy[assembly(state)]}:update({zero:true});
      case 'load':
        return assembly(state)?{message:copy[assembly(state)]}:update({load:!state.load});
      case 'invalid-drop': return {message:copy.wrongHook};
      case 'range':return update({long:!state.long});
      case 'set':
        if(!valid(action.key,action.value))break;
        if(action.key!=='mass'&&state.load)return {message:copy.unload};
        return update({[action.key]:action.value,...(action.key!=='mass'?{zero:false}:{})});
      case 'read': {
        const problem=issue(state);
        return problem?{message:copy[problem]}:{state:{...state,sampled:true},message:copy.measured};
      }
    }
    return {message:copy.invalid};
  }
  function measure(state){
    if(!validate(state)||!state.sampled)return null;
    const observed=observe(state),extensionM=round(observed.extension,3);
    const loadN=round(observed.extension*observed.effective,4);
    return {loadN,extensionM,effectiveNm:round(loadN/extensionM,2),massKg:state.mass/100,
      k1:state.k1,k2:state.k2,rangeM:rangeFor(state,series)};
  }
  const columns=[col('loadN','Lực tải','Load','N'),col('extensionM','Độ dãn đo được','Measured extension','m'),
    col('effectiveNm','Độ cứng suy ra','Inferred stiffness','N/m'),col('massKg','Khối lượng','Mass','kg'),
    col('k1','Độ cứng lò xo 1','Spring 1 stiffness','N/m'),col('k2','Độ cứng lò xo 2','Spring 2 stiffness','N/m'),
    col('rangeM','Thang đo','Displacement range','m')];
  function mount(host,{getState,dispatch,t}){
    const controller=new AbortController(),options={signal:controller.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
    host.innerHTML=`<div class="practice-force-table">
      <div data-spring-pair-figure><svg viewBox="0 0 400 250" role="img" aria-label="${t(name)}">
        <rect fill="#23475b" width="400" height="250" rx="12"/>
        <path d="M90 30H312M90 30V226H311" fill="none" stroke="#bbd5e2" stroke-width="5"/>
        <path data-pair-path="a" fill="none" stroke="#f7a853" stroke-width="4"/>
        <path data-pair-path="b" fill="none" stroke="#50c3ff" stroke-width="4"/>
        <path data-pair-yoke stroke="#e6edf1" fill="none" stroke-width="4"/>
        <rect data-pair-weight x="186" width="36" height="28" rx="5" fill="#ffc858"/>
      </svg></div>
      <div class="practice-force-controls">
        ${Object.entries(parts).map(([part,text])=>`<button type="button" data-pair-part="${part}" aria-pressed="false">${t(text)}</button>`).join('')}
        ${Object.entries(fields).map(([key,{label,min,max,scale}])=>`<label>${t(label)} <input type="number" min="${min/scale}"
          max="${max/scale}" step="${1/scale}" data-pair-setting="${key}"></label>`).join('')}
        <button type="button" data-pair-action="zero">${t(['Đặt mốc 0','Zero the gauge'])}</button>
        <button type="button" data-pair-action="load"></button>
        <button type="button" data-pair-action="range"></button>
        <button type="button" class="practice-primary" data-pair-action="read">${t(['Đọc độ dãn','Read the extension'])}</button>
      </div><output data-pair-state role="status"></output>
    </div>`;
    const q=selector=>host.querySelector(selector);
    const mass=q('[data-pair-weight]');
    const zigzag=(x,start,end)=>'M'+x+' '+start+Array.from({length:14},(_,i)=>
      `L${x+(i===13?0:i%2?6:-6)} ${start+(end-start)*(i+1)/14}`).join('');
    function paint(state){
      for(const entry of host.querySelectorAll('[data-pair-part]'))entry.setAttribute('aria-pressed',String(state[entry.dataset.pairPart]));
      for(const field of host.querySelectorAll('[data-pair-setting]')){
        const key=field.dataset.pairSetting;
        if(field.ownerDocument.activeElement!==field)field.value=state[key]/fields[key].scale;
      }
      const end=128+(state.load?Math.min(70,70*observe(state).extension/(series?10:2.5)):0);
      const middle=(34+128)/2+(end-128)*state.k2/(state.k1+state.k2);
      q('[data-pair-path=a]').setAttribute('d',state.a?zigzag(series?204:169,34,series?middle:end):'');
      q('[data-pair-path=b]').setAttribute('d',state.b?zigzag(series?204:239,series?middle:34,end):'');
      q('[data-pair-yoke]').setAttribute('d',!state.pair?'':series?`M196 ${middle}h16`:`M169 ${end}h70`);
      mass.setAttribute('y',String(end+4));mass.style.opacity=state.load?'1':'.18';
      q('[data-pair-action=load]').textContent=t(state.load?['Hạ tải','Unload']:['Treo tải','Hang the load']);
      q('[data-pair-action=range]').textContent=t(['Thang đo','Range'])+' · '+fmt.format(rangeFor(state,series))+' m';
      const row=measure(state),problem=issue(state);
      q('[data-pair-state]').textContent=row?fmt.format(row.extensionM)+' m · '+fmt.format(row.loadN)+' N':t(problem?copy[problem]:copy.ready);
    }
    host.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(button?.dataset.pairPart)dispatch({type:'fit',part:button.dataset.pairPart});
      else if(button?.dataset.pairAction)dispatch({type:button.dataset.pairAction});
    },options);
    host.addEventListener('change',event=>{
      const field=event.target,key=field.dataset.pairSetting;
      if(key){dispatch({type:'set',key,value:Math.round(field.valueAsNumber*fields[key].scale)});field.value=getState()[key]/fields[key].scale;}
    },options);
    paint(getState());
    return {paint,destroy:()=>controller.abort()};
  }
  return {id,name,prompt,columns,initial,validate,apply,measure,mount,
    task:['Ghi độ dãn cho hai tải. So sánh độ dốc của đồ thị với độ cứng suy ra từ từng lượt.',
      'Record the extension for two loads. Compare the slope of the graph to the stiffness inferred from each reading.'],
    limitations:['Đọc sau khi tải đứng yên. Lò xo và móc nối lí tưởng. Độ chia thước 0,001 m. Chuyển động trên hình theo tỉ lệ của giá thí nghiệm.',
      'Read after the load comes to rest. Ideal springs and connectors. The displacement gauge resolution is 0.001 m. The stand uses a schematic scale.'],
    validateReading(state,row){
      const expected=measure(state);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(({key})=>row[key]===expected[key]));
    }
  };
}

export const spring_seriesPractice=createPractice(true);
export const spring_parallelPractice=createPractice(false);

function mountPairedSprings(api,series){
  const {getState,dispatch,tag}=api;
  const {measure}=series?spring_seriesPractice:spring_parallelPractice;
  const {THREE,group,t,register,paints,vector,box,cylinder,groupAt,place,rack,meter,switchBlock}=workshop(api);
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const depth=-.32,top=3.96,x0=-.62,rest=series?2.39:2.56;
  const maxRange=series?10:2.5;
  rack();
  for(const x of [-3.12,2.28])box(group,paints.frame,[.28,4.02,.29],x,2.18,depth);
  box(group,paints.frame,[5.81,.26,.47],-.42,4.03,depth);
  box(group,paints.silver,[1.87,.13,.29],x0,3.86,depth);
  box(group,paints.ink,[.27,3.28,.16],1.35,2.05,depth+.105);
  for(let i=0;i<=12;i++){
    const wide=i%3===0;
    box(group,paints.silver,[wide?.22:.12,.025,.025],wide?1.37:1.42,.7+i*.22,depth+.207);
  }
  function spring(part,paint,x){
    const spring=groupAt(x,top,depth);
    const points=Array.from({length:97},(_,i)=>{
      const pos=i/96,angle=pos*2*Math.PI*8;
      return vector(.145*Math.cos(angle),-pos,.145*Math.sin(angle));
    });
    const geometry=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),96,.038,6,false);
    const coil=place(geometry,paint,spring,0,0,0);
    box(spring,paints.silver,[.47,.15,.33],0,.05,0);
    // Keep a generous pick surface for the spring hanger when it is parked.
    register(spring,{id:'pair-spring-'+part,up:()=>dispatch({type:'fit',part})});
    tag?.(spring,()=>t(parts[part])+' · '+fmt.format(getState()[part==='a'?'k1':'k2'])+' N/m',{priority:1});
    return (installed,center,from,to)=>{
      spring.position.set(installed?center:x,installed?from:2.72,installed?depth:.68);
      coil.scale.y=installed?from-to:1.11;
    };
  }
  const springA=spring('a',paints.orange,-2.34);
  const springB=spring('b',paints.blue,.52);
  const connector=groupAt(-2.83,.41,1.22);
  box(connector,paints.terminal,[series?.53:1.53,.20,.36],0,0,0);
  for(const dx of (series?[-.2,.2]:[-.58,.58]))cylinder(connector,paints.silver,.07,.10,dx,.121,0);
  register(connector,{id:'pair-connector',up:()=>dispatch({type:'fit',part:'pair'})});
  tag?.(connector,()=>!getState().pair?t(series?['Khớp nối','Coupling']:['Thanh ngang','Crossbar']):'',{priority:1});
  const hook=groupAt(x0,rest-.2,depth);
  place(new THREE.TorusGeometry(.17,.043,8,20,Math.PI*1.62),paints.silver,hook,0,0,.03);
  register(hook,{id:'pair-hook',up:()=>dispatch({type:'load'})});
  const weight=groupAt(-.63,.46,1.7);
  cylinder(weight,paints.orange,.31,.44,0,0,0);
  cylinder(weight,paints.silver,.22,.07,0,.24,0);
  place(new THREE.TorusGeometry(.105,.032,8,20),paints.silver,weight,0,.33,.02);
  const dragPlane=new THREE.Plane(vector(0,0,1),-1.7);
  let dragged=null;
  function reset(){dragged=null;paint(getState());}
  register(weight,{id:'pair-load',plane:dragPlane,move(point){
    if(!getState().load){dragged=point;paint(getState());}
  },cancel:reset,up(_,{moved,targetId}){
    dispatch({type:!moved||targetId==='pair-hook'?'load':'invalid-drop'});
    reset();
  }});
  const buttonSet=(id,x,z,labels,type)=>switchBlock(id,x,z,labels,()=>dispatch({type}),paints.shell);
  const zero=buttonSet('pair-zero',-3.03,1.75,[['Đặt mốc','Zero'],['Đã đặt mốc','Zeroed']],'zero');
  const range=buttonSet('pair-range',3.16,-1.59,[['0,5 m','0.5 m'],[fmt.format(maxRange)+' m',fmt.format(maxRange)+' m']],'range');
  const read=meter('pair-read',2.89,1.67,['Độ dãn','Extension'],()=>dispatch({type:'read'}));
  const pointer=box(group,paints.orange,[.32,.065,.16],1.12,rest,depth+.21);
  tag?.(weight,()=>fmt.format(getState().mass/100)+' kg',{priority:2});
  function paint(state){
    const physical=state.load?evaluateAtlas(series?'spring_series':'spring_parallel',{mass:state.mass/100,k1:state.k1,k2:state.k2}).extension:0;
    const shift=1.74*Math.min(physical/maxRange,1);
    const balance=rest-shift,mid=(top+rest)/2-shift*state.k2/(state.k1+state.k2);
    springA(state.a,series?x0:x0-.63,top,series?mid:balance);
    springB(state.b,series&&state.pair?x0:x0+.63,series&&state.pair?mid:top,series&&!state.pair?2.9:balance);
    connector.position.set(state.pair?x0:-2.83,state.pair?series?mid:balance:.42,state.pair?depth:1.22);
    hook.visible=state.pair;
    hook.position.y=balance-.169;
    pointer.position.y=balance;
    if(dragged)weight.position.copy(dragged);
    else weight.position.set(state.load?x0:-.63,state.load?balance-.524:.45,state.load?depth:1.7);
    zero(state.zero);
    range(state.long);
    const row=measure(state);
    read(row?fmt.format(row.extensionM)+' m':'— m');
  }
  return {paint,view:{position:[1.68,5.65,9.4],target:[0,2.05,0]}};
}

export const mountSpringSeries3D=api=>mountPairedSprings(api,true);
export const mountSpringParallel3D=api=>mountPairedSprings(api,false);
