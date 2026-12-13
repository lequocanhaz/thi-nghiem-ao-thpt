import {expansionExperiments} from '../expansion-catalog.js';
import {rigLayout,rigColors} from './mechanics-rig-layout.js?v=120';

const c=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const force=(key,vi,en)=>c(key,vi,en,'N');
const accel=(key,vi,en)=>c(key,vi,en,'m/s²');
const tension1=force('tension1','Lực căng trái','Left tension'),tension2=force('tension2','Lực căng phải','Right tension');
const length=c('travel','Độ dời','Displacement','m'),time=c('elapsed','Thời điểm đọc','Capture time','s');
const specs={
  double_incline:{
    name:['Hai vật trên hai dốc','Linked blocks on two slopes'],
    parts:[['Đặt vật trái','Fit left block'],['Đặt vật phải','Fit right block'],['Lắp ròng rọc','Fit pulley']],
    arm:['Mắc dây qua đỉnh','Thread the cord'],run:['Thả hai vật','Release blocks'],
    task:['Giữ góc trái và hai khối lượng. Tăng góc phải và tìm lúc gia tốc đổi dấu.',
      'Fix both masses and the left angle. Change the right angle until acceleration changes sign.'],
    limitations:['Dây căng và ròng rọc lí tưởng. Hai mặt nhẵn. Chiều dương ứng với vật phải đi xuống.',
      'Taut cord, ideal pulley and frictionless slopes. Positive displacement is down the right slope.'],
    fields:{right:'Right angle',left:'Left angle',mass:'Left mass',second:'Right mass'},
    primary:['Góc phải','Right slope'],meter:['Gia tốc','Acceleration'],
    outputs:[accel('acc','Gia tốc dọc dây','Cord acceleration'),force('tension','Lực căng dây','Cord tension'),
      force('drive','Lực kéo thuần','Net driving force'),length,time],
  },
  free_wedge:{
    name:['Nêm tự do trên đệm khí','Free wedge on an air track'],
    parts:[['Gắn đối trọng nêm','Fit wedge ballast'],['Đặt vật trên dốc','Fit sliding block'],['Lắp gia tốc kế','Fit accelerometer']],
    arm:['Mở đệm khí','Start air track'],run:['Thả vật','Release block'],
    task:['Giữ góc nghiêng và vật trượt. Đổi khối lượng nêm và so sánh độ giật lùi với độ dời dọc mặt nêm.',
      'Keep the angle and slider mass fixed. Vary wedge mass and compare recoil with travel along the surface.'],
    limitations:['Sàn và nêm nhẵn. Gia tốc nêm dương sang trái. Đọc trước khi vật rời nêm.',
      'Both contacts are frictionless. Leftward recoil is positive. Read before the block leaves the wedge.'],
    fields:{wedge:'Wedge mass',angle:'Slope angle',mass:'Block mass'},
    primary:['Nêm','Wedge'],meter:['Gia tốc nêm','Recoil'],
    outputs:[accel('wedgeAcc','Gia tốc nêm','Wedge acceleration'),accel('relativeAcc','Gia tốc dọc nêm','Acceleration along wedge'),
      force('normal','Phản lực lên vật','Normal on block'),c('recoil','Độ lùi của nêm','Recoil distance','m'),
      c('along','Độ dời dọc nêm','Travel along wedge','m'),time],
  },
  ladder_balance:{
    name:['Thang tựa tường nhẵn','Ladder on a smooth wall'],
    parts:[['Đặt đế ma sát','Fit friction pad'],['Gắn tải lên thang','Attach test load'],['Gắn cảm biến tường','Fit wall sensor']],
    arm:['Ép sát tường','Seat against wall'],run:['Bỏ chốt giữ','Remove stop'],
    task:['Di chuyển tải dọc thang. Nếu chân thang trượt, tăng độ nhám hoặc hạ tải rồi đo lại.',
      'Move the load along the ladder. If the foot slips, increase friction or move the load down before measuring again.'],
    limitations:['Thang đồng chất, tải điểm thay cho người. Chỉ đo ở cân bằng tĩnh. Mô hình này chỉ dùng cho học tập.',
      'Uniform ladder and point load representing a person. Static equilibrium only. This is a teaching model.'],
    fields:{position:'Position ratio',angle:'Ladder angle',mass:'Ladder mass',person:'Test load mass',grip:'Floor friction'},
    primary:['Vị trí','Position'],meter:['μ tối thiểu','Min. μ'],
    outputs:[c('minimumMu','Ma sát tối thiểu','Minimum friction'),force('wall','Lực tường','Wall reaction'),
      force('floor','Phản lực pháp tuyến sàn','Floor normal')],
  },
  beam_supports:{
    name:['Dầm trên hai gối đo lực','Beam on two load cells'],
    parts:[['Lắp gối trái','Fit left cell'],['Lắp gối phải','Fit right cell'],['Móc tải lên dầm','Attach load']],
    arm:['Căn hai gối','Level supports'],run:['Đặt tải','Apply load'],
    task:['Dịch tải từ đầu trái sang phải. So sánh phản lực của từng gối và tổng hai số chỉ.',
      'Slide the load from left to right. Compare both support readings and their sum.'],
    limitations:['Dầm cứng đồng chất và tải điểm. Hai gối ở hai đầu. Cảm biến đo cả trọng lượng dầm.',
      'Rigid uniform beam with a point load. The supports are at the ends and include the beam weight in their readings.'],
    fields:{position:'Position ratio',load:'Applied load',beamWeight:'Beam weight'},
    primary:['Vị trí','Position'],meter:['Gối phải','Right cell'],
    outputs:[force('rightReaction','Phản lực phải','Right reaction'),force('leftReaction','Phản lực trái','Left reaction'),
      force('sum','Tổng phản lực','Sum of reactions')],
  },
  three_strings:{
    name:['Nút dây với hai lực kế','Three cords and two gauges'],
    parts:[['Móc lực kế trái','Fit left gauge'],['Móc lực kế phải','Fit right gauge'],['Treo quả cân','Hang mass']],
    arm:['Buộc nút ba dây','Tie junction'],run:['Bỏ giá đỡ','Release support'],
    task:['Đặt hai dây cùng góc rồi hạ dần từng dây. Quan sát lực căng khi góc với phương ngang nhỏ.',
      'Set equal cord angles, then lower each cord. Observe how tension changes near the horizontal.'],
    limitations:['Dây và nút nhẹ. Góc đo từ phương ngang. Đổi thang đo nếu một trong hai lực kế quá tải.',
      'Massless cords and junction. Measure angles from horizontal. Switch ranges if either gauge overloads.'],
    fields:{left:'Left angle',right:'Right angle',mass:'Load mass',capacity:'Gauge full scale'},
    primary:['Góc trái','Left angle'],meter:['Dây trái','Left cord'],
    outputs:[tension1,tension2,force('load','Trọng lượng','Weight')],
  },
  slide_tip:{
    name:['Khối trên mặt sàn nhám','Block on a rough surface'],
    parts:[['Đặt tấm ma sát','Fit rough pad'],['Đặt quả tải','Fit ballast'],['Lắp đầu đẩy','Fit pusher']],
    arm:['Chạm đầu đẩy','Touch block'],run:['Tăng lực','Ramp force'],
    task:['Đổi độ cao điểm đẩy. Tìm vị trí mà lực gây trượt và lực gây lật bằng nhau.',
      'Vary the push height. Find the height at which sliding and tipping have the same threshold.'],
    limitations:['Tăng lực ngang rất chậm. Phản lực dịch về mép khi tăng lực. Dừng ở ngưỡng mất cân bằng.',
      'Increase the horizontal force slowly. The normal shifts towards the edge. Stop at the first loss of equilibrium.'],
    fields:{height:'Push height',width:'Base width',friction:'Friction coefficient',mass:'Block mass'},
    primary:['Độ cao','Height'],meter:['Ngưỡng','Onset'],
    outputs:[force('threshold','Lực tới hạn đầu tiên','First threshold'),force('tipForce','Lực gây lật','Tipping threshold'),
      force('slideForce','Lực gây trượt','Sliding threshold'),c('shift','Độ lệch phản lực','Normal displacement','m'),
      c('mode','Trượt 0, lật 1, đồng thời 2','Slide 0, tip 1, both 2')],
  },
  accelerating_pendulum:{
    name:['Dây dọi trên xe gia tốc','A plumb bob in an accelerating cart'],
    parts:[['Gắn thước góc','Fit protractor'],['Treo quả dọi','Hang bob'],['Gắn lực kế','Fit tension gauge']],
    arm:['Căn phương đứng','Set vertical'],run:['Cho xe chạy','Start cart'],
    task:['Thử gia tốc âm, bằng không và dương. Từ góc lệch, suy ra gia tốc bằng g tan θ.',
      'Compare negative, zero and positive accelerations. Use g tan θ to infer the acceleration.'],
    limitations:['Xét vị trí cân bằng trong xe. Góc dương khi dây nghiêng sang trái. Bỏ qua dao động lúc khởi động.',
      'Equilibrium in the cart frame. Left tilt is positive. Start-up oscillations are omitted.'],
    fields:{acc:'Cart acceleration',mass:'Bob mass'},
    primary:['Gia tốc','Acceleration'],meter:['Góc lệch','Tilt'],
    outputs:[c('tilt','Góc lệch','Tilt','°'),force('tension','Lực căng','Tension'),accel('effective','Gia tốc hiệu dụng','Effective acceleration')],
  },
  atwood_inertia:{
    name:['Ròng rọc có quán tính','Atwood machine with pulley inertia'],
    parts:[['Treo vật trái','Fit left mass'],['Treo vật phải','Fit right mass'],['Lắp đĩa quay','Fit pulley disc']],
    arm:['Căng dây','Tension cord'],run:['Thả chốt','Release pin'],
    task:['Giữ nguyên hai vật và tăng khối lượng ròng rọc. So sánh gia tốc và hai lực căng ở mỗi lượt.',
      'Fix both loads and increase pulley mass. Compare acceleration and the two cord tensions on each trial.'],
    limitations:['Đĩa đặc đồng chất, dây không trượt, trục không ma sát. Chiều dương ứng với vật phải đi xuống.',
      'Uniform solid disc, no cord slip or axle friction. Positive displacement is down on the right.'],
    fields:{pulleyMass:'Pulley mass',m1:'Left mass',m2:'Right mass'},
    primary:['Đĩa','Disc'],meter:['Gia tốc','Acceleration'],
    outputs:[accel('acc','Gia tốc dọc dây','Cord acceleration'),tension1,tension2,length,time],
  },
};
const extras={
  grip:{label:'Ma sát sàn',unit:'',value:.8,min:0,max:3,step:.01},
  capacity:{label:'Giới hạn lực kế',unit:'N',value:50,min:10,max:150,step:10},
};
const roles=['first','second','probe'];
const plain=v=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype;
const inRange=(f,n)=>Number.isFinite(n)&&n>=f.min&&n<=f.max&&Math.abs((n-f.min)/f.step-Math.round((n-f.min)/f.step))<1e-7;
const active=['Đang đo. Chờ ổn định số chỉ.','Measuring. Wait for the reading to settle.'];
const invalid=['Kiểm tra giới hạn và độ chia của dụng cụ.','Check the range and divisions of the instrument.'];
const settled=['Đã chốt số đo.','The reading is ready to record.'];
const outcomes=[['Trượt trước.','Sliding first.'],['Lật trước.','Tipping first.'],['Hai ngưỡng trùng nhau.','Both thresholds coincide.']];
const ready=['Sẵn sàng đo.','Ready to measure.'];
const slip=['Chân thang trượt. Tăng ma sát sàn, hạ tải hoặc dựng thang dốc hơn.','The foot slips. Increase floor friction, lower the load or steepen the ladder.'];
const overload=['Lực kế quá tải. Tăng giới hạn đo hoặc giảm tải treo.','Gauge overloaded. Select a higher range or a lighter load.'];
const wrong=['Sai vị trí lắp. Kéo vào khớp cùng màu.','Wrong mount. Drag to the matching color.'];
export function makeRig(id,spec=specs[id]){
  const source=expansionExperiments.find(item=>item.id===id);
  const fields=Object.entries(spec.fields).map(([key,en])=>{
    const data=extras[key]??source.params.find(f=>f.key===key);
    const vi=key==='mass'?({double_incline:'Khối lượng trái',free_wedge:'Khối lượng vật',ladder_balance:'Khối lượng thang',accelerating_pendulum:'Khối lượng quả dọi'})[id]:null;
    // The existing wedge-mass endpoints and default are multiples of 0.1 kg.
    return {...data,key,label:[vi??data.label,en],step:key==='wedge'?.1:data.step,...spec.scales?.[key]};
  });
  const axis=fields.find(f=>f.key===spec.axis)??fields[0];
  const columns=[axis,spec.outputs[0],...fields.filter(f=>f!==axis),...spec.outputs.slice(1)];
  const initial=()=>({params:Object.fromEntries(fields.map(f=>[f.key,f.value])),
    fitted:{first:false,second:false,probe:false},armed:false,phase:'setup'});
  function values(p){
    const row={...p,...source.compute(p)};
    if(id==='slide_tip'){
      row.threshold=Math.min(row.slideForce,row.tipForce);
      row.mode=Math.abs(row.slideForce-row.tipForce)<1e-10?2:row.first;
      row.shift=row.threshold*p.height/(p.mass*9.81);
    }
    if(id==='double_incline'||id==='atwood_inertia'||id==='free_wedge'){
      row.elapsed=.28;
      const factor=row.elapsed**2/2;
      if(id==='free_wedge'){row.recoil=row.wedgeAcc*factor;row.along=row.relativeAcc*factor;}
      else row.travel=row.acc*factor;
    }
    return row;
  }
  const missing=s=>roles.findIndex(key=>!s.fitted[key]);
  const fault=s=>{
    if(spec.guard)return spec.guard(s.params);
    if(id==='ladder_balance'&&values(s.params).minimumMu>s.params.grip+1e-10)return slip;
    if(id==='three_strings'){
      const {tension1,tension2}=values(s.params);
      if(Math.max(tension1,tension2)>s.params.capacity+1e-10)return overload;
    }
    return null;
  };
  const issue=s=>spec.parts[missing(s)]??(!s.armed?spec.arm:fault(s));
  const done=s=>id==='slide_tip'?outcomes[values(s.params).mode]:settled;
  function validate(s){
    return plain(s)&&Object.keys(s).length===4&&plain(s.params)&&Object.keys(s.params).length===fields.length&&
      fields.every(f=>inRange(f,s.params[f.key]))&&plain(s.fitted)&&Object.keys(s.fitted).length===roles.length&&
      roles.every(k=>typeof s.fitted[k]==='boolean')&&typeof s.armed==='boolean'&&(!s.armed||missing(s)<0)&&
      ['setup','running','latched'].includes(s.phase)&&(s.phase==='setup'||!issue(s));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:invalid};
    const update=patch=>({state:{...s,...patch}});
    if(s.phase==='running'){
      if(a.type==='latch'&&a.id===id)return {...update({phase:'latched'}),message:done(s)};
      return {message:active};
    }
    const index=roles.indexOf(a.key);
    if(a.type==='wrong'&&index>=0)return {message:wrong};
    if(a.type==='fit'&&index>=0&&!s.fitted[a.key])
      return update({fitted:{...s.fitted,[a.key]:true},armed:false,phase:'setup'});
    if(a.type==='arm'){
      if(missing(s)>=0)return {message:issue(s)};
      return {...update({armed:true,phase:'setup'}),message:fault(s)??ready};
    }
    if(a.type==='set'){
      const field=fields.find(f=>f.key===a.key);
      if(field&&inRange(field,a.value))return update({params:{...s.params,[a.key]:a.value},phase:'setup',armed:false});
    }
    if(a.type==='start')return issue(s)?{message:issue(s)}:{...update({phase:'running'}),message:active};
    return {message:invalid};
  }
  function measure(s){
    if(!validate(s)||s.phase!=='latched')return null;
    const row=values(s.params);
    return Object.fromEntries(columns.map(c=>[c.key,Number(row[c.key].toFixed(8))||0]));
  }
  const rig={id,...spec,fields,columns,initial,values,validate,apply,measure,issue,done,
    prompt:[...spec.parts,spec.arm,spec.run].reduce((text,pair)=>text.map((v,i)=>v+pair[i]+'. '),['','']),
    validateReading(s,row){
      const expected=measure(s);
      return Boolean(expected&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(c=>row[c.key]===expected[c.key]));
    },
    mount:(host,api)=>mountRig(rig,host,api)};
  return rig;
}
export const double_inclinePractice=makeRig('double_incline');
export const free_wedgePractice=makeRig('free_wedge');
export const ladder_balancePractice=makeRig('ladder_balance');
export const beam_supportsPractice=makeRig('beam_supports');
export const three_stringsPractice=makeRig('three_strings');
export const slide_tipPractice=makeRig('slide_tip');
export const accelerating_pendulumPractice=makeRig('accelerating_pendulum');
export const atwood_inertiaPractice=makeRig('atwood_inertia');

function mountRig(rig,host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
  const win=host.ownerDocument.defaultView,abort=new win.AbortController(),opt={signal:abort.signal};
  const primary=rig.columns[1],format=new Intl.NumberFormat(t(['vi-VN','en-US']),{minimumFractionDigits:3,maximumFractionDigits:3});
  const button=(key,pair)=>'<button type="button" data-rig-action="'+key+'"'+(key==='start'?' class="practice-primary"':'')+'>'+t(pair)+'</button>';
  const field=f=>'<label>'+t(f.label)+'<span><input type="number" min="'+f.min+'" max="'+f.max+'" step="'+f.step+
    '" data-rig-field="'+f.key+'"> '+f.unit+'</span></label>';
  host.innerHTML='<section class="mechanics-rig" aria-label="'+t(rig.name)+'"><div data-mechanics-rig-stage>'+
    '<svg viewBox="-4 -4 6.3 4.1" aria-hidden="true"><rect x="-4" y="-4" width="6.3" height="4.1" rx=".15" fill="#dceef3"/>'+
    '<g transform="scale(1,-1)" data-rig-side></g></svg></div>'+
    '<div class="mechanics-rig-actions">'+roles.map((key,i)=>button(key,rig.parts[i])).join('')+
    button('arm',rig.arm)+button('start',rig.run)+'</div>'+
    '<div class="mechanics-rig-fields">'+rig.fields.map(field).join('')+'</div>'+
    '<div class="mechanics-rig-readout"><strong data-rig-value></strong><small>'+
    t(['Độ chia 0,001','Resolution 0.001'])+' '+primary.unit+'</small></div><p data-rig-status role="status"></p></section>';
  const inputs=[...host.querySelectorAll('[data-rig-field]')],buttons=[...host.querySelectorAll('[data-rig-action]')];
  const output=host.querySelector('[data-rig-value]'),status=host.querySelector('[data-rig-status]'),side=host.querySelector('[data-rig-side]');
  let frame=0,n=0;
  function draw(s){
    const {parts,items}=rigLayout(rig,s,n);
    side.innerHTML=items.concat(Object.values(parts)).map(item=>{
      const {shape,key,x,y,w,h,a,tone}=item,ink='#'+rigColors[tone].toString(16).padStart(6,'0');
      const mark=key&&!s.fitted[key]?' fill="none" stroke="'+ink+'" stroke-width=".035" stroke-dasharray=".08 .04"':' fill="'+ink+'"';
      return shape==='disc'||shape==='ball'?'<circle cx="'+x+'" cy="'+y+'" r="'+w/2+'"'+mark+'/>':
        '<rect x="'+(-w/2)+'" y="'+(-h/2)+'" width="'+w+'" height="'+h+'" transform="translate('+x+','+y+') rotate('+(a*180/Math.PI)+')"'+mark+'/>';
    }).join('');
  }
  function play(s){
    const start=labTime.performance.now(),reduce=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const step=now=>{
      if(getState().phase!=='running'){frame=0;return;}
      const ratio=Math.max(0,Math.min(1,(now-start)/(reduce?340:(rig.duration?.(s.params)??1370))));
      n=reduce&&ratio<1?0:ratio;
      if(!side.closest('[hidden]'))draw(s);
      if(ratio<1)frame=labTime.requestAnimationFrame(step);
      else{frame=0;dispatch({type:'latch',id:rig.id});}
    };
    frame=labTime.requestAnimationFrame(step);
  }
  function paint(s){
    const busy=s.phase==='running',row=rig.measure(s);
    if(!busy&&frame){labTime.cancelAnimationFrame(frame);frame=0;}
    for(const input of inputs){
      input.disabled=busy;
      if(input!==host.ownerDocument.activeElement)input.value=s.params[input.dataset.rigField];
    }
    for(const button of buttons)button.disabled=busy||Boolean(s.fitted[button.dataset.rigAction]);
    output.textContent=t(rig.meter)+' · '+(row?format.format(row[primary.key]):'—')+' '+primary.unit;
    status.textContent=t(busy?active:row?rig.done(s):rig.issue(s)??ready);
    if(!busy){n=row?1:0;draw(s);}
    else if(!frame){n=0;draw(s);play(s);}
  }
  host.addEventListener('click',event=>{
    const key=event.target.closest('button')?.dataset.rigAction;
    if(key)dispatch(roles.includes(key)?{type:'fit',key}:{type:key});
  },opt);
  host.addEventListener('change',event=>{
    const input=event.target,key=input.dataset.rigField;
    if(key){dispatch({type:'set',key,value:input.valueAsNumber});input.value=getState().params[key];}
  },opt);
  paint(getState());
  return {paint,progress:()=>n,destroy(){
    abort.abort();
    if(frame)labTime.cancelAnimationFrame(frame);
  }};
}
