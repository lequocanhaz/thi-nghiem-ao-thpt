import {evaluate} from '../models.js?v=74';

const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const field=(key,vi,en,unit,min,max,step,value)=>({...col(key,vi,en,unit),min,max,step,value});
const commonMass=field('mass','Khối lượng','Mass','kg',.2,5,.1,1);
const fast=field('speed','Tốc độ tới','Incident speed','m/s',1,12,.2,6);
const wallSpeed=field('wall','Vận tốc vách','Wall velocity','m/s',-3,3,.1,1);
const stiffness=field('stiffness','Độ cứng lò xo','Spring stiffness','N/m',10,200,5,50);
const angle=field('angle','Góc tán xạ quả tới','Incident ball scattering angle','°',0,80,1,30);
const count=field('input','Số bi cùng thả','Balls released together','',1,3,1,1);
const speed1=col('speed1','Tốc độ quả cam sau va chạm','Orange ball outgoing speed','m/s');
const speed2=col('speed2','Tốc độ quả xanh sau va chạm','Blue ball outgoing speed','m/s');
const outgoing=col('out','Vận tốc vật bật lại','Outgoing velocity','m/s');
const energy=col('energy','Động năng truyền','Transferred kinetic energy','J');
const output=col('output','Số bi bật lên','Outgoing ball count');
const compression=col('compression','Độ nén cực đại','Maximum compression','m');

export const impactDefinitions={
  collision_2d:{
    name:['Va chạm đàn hồi xiên','Oblique elastic collision'],
    prompt:['Đặt hai quả cầu lên bàn, căn camera từ trên rồi thả quả cam. Xoay núm góc để đổi vị trí đặt quả đích và so sánh hai đường ra.',
      'Set both balls on the table, align the overhead camera, then launch the orange ball. Change the dial to reposition the target and compare the outgoing paths.'],
    task:['Giữ tốc độ tới và khối lượng. Đo ở góc 0°, 30° và 45°. Tìm góc hai quả có cùng tốc độ và kiểm tra động lượng theo hai trục.',
      'Keep speed and mass fixed. Measure at 0°, 30°, and 45°. Find where the outgoing speeds match and check momentum along both axes.'],
    limits:['Hai quả cầu bằng khối lượng, quả xanh đứng yên ban đầu. Mặt bàn nhẵn, bỏ qua quay. Mốc 0° là tiếp xúc lướt.',
      'Equal masses, with the blue ball initially stationary. The surface is frictionless and spin is ignored. At 0° the balls graze.'],
    parts:{input:['Đặt quả cam vào máng','Seat the orange ball in its chute'],target:['Đặt quả xanh trên bàn','Place the blue ball on the table'],sensor:['Lắp camera phía trên','Fit the overhead camera']},
    arm:['Căn camera theo lưới','Align camera to the grid'],go:['Thả quả cam','Launch orange ball'],
    fields:[angle,fast,commonMass],primary:'angle',metric:'speed1',
    columns:[angle,speed1,speed2,fast,commonMass,col('energy','Tổng động năng sau va chạm','Total outgoing kinetic energy','J'),
      col('v1x','Vận tốc quả cam theo x','Orange ball x velocity','m/s'),col('v1y','Vận tốc quả cam theo y','Orange ball y velocity','m/s'),
      col('v2x','Vận tốc quả xanh theo x','Blue ball x velocity','m/s'),col('v2y','Vận tốc quả xanh theo y','Blue ball y velocity','m/s')],
  },
  newton_cradle:{
    name:['Dãy bi Newton','Newton’s cradle'],
    prompt:['Treo cụm năm bi, cài càng nhấc và đặt bộ đếm. Chọn số bi cần nâng. Khi gài càng, các bi được nâng cùng độ cao theo tốc độ đã đặt.',
      'Hang the five-ball rack and fit the lifting fork and counter. Select how many balls to raise. Engage the fork to raise the selected balls to the height for the chosen speed.'],
    task:['Giữ tốc độ, đổi số bi thả từ một đến ba. Đếm số bi bật ở phía bên kia và so sánh động lượng, động năng.',
      'Keep speed fixed and release one to three balls. Count the balls on the opposite side and compare momentum and kinetic energy.'],
    limits:['Năm bi giống nhau, tiếp xúc đồng thời và đàn hồi lí tưởng. Hình mô tả chuyển động trước và sau cú chạm.',
      'Five identical balls with ideal elastic and simultaneous contacts. The view shows the swing before and after the impact.'],
    parts:{input:['Treo cụm năm bi','Hang the five-ball rack'],target:['Cài càng nâng bi','Fit the lifting fork'],sensor:['Gắn bộ đếm đầu ra','Fit the outgoing ball counter']},
    arm:['Nâng nhóm bi tới','Raise incoming balls'],go:['Nhả càng','Release fork'],
    fields:[count,field('speed','Tốc độ tại điểm thấp nhất','Speed at the lowest point','m/s',.2,3,.1,1),
      field('ballMass','Khối lượng mỗi bi','Mass per ball','kg',.02,.2,.01,.05)],
    primary:'input',metric:'output',
    columns:[count,output,col('speed','Tốc độ ở điểm thấp nhất','Speed at the lowest point','m/s'),
      col('ballMass','Khối lượng mỗi bi','Mass per ball','kg'),col('momentum','Động lượng truyền','Transferred momentum','kg·m/s'),
      energy,col('height','Độ cao nhấc bi','Ball lifting height','m')],
  },
  moving_wall:{
    name:['Phản xạ từ vách chuyển động','Reflection from a moving wall'],
    prompt:['Đặt xe tới, gắn vách vào bệ trượt và lắp cổng đo. Gạt núm vận tốc vách qua hai phía của số 0. Đồng bộ cổng rồi phóng xe.',
      'Seat the cart, mount the wall on its sled, and fit the speed gate. Slide the wall velocity across zero. Synchronize the gate and launch the cart.'],
    task:['Giữ tốc độ xe và đổi chiều vách. Kiểm tra lúc nào xe tăng động năng, và khi nào xe sau va chạm vẫn đi theo chiều dương.',
      'Keep the cart speed fixed and reverse the wall. Find when the cart gains energy and when its outgoing velocity is still positive.'],
    limits:['Vách giữ vận tốc không đổi nhờ cơ cấu truyền động. Lấy chiều xe tới làm chiều dương. Vận tốc phản xạ được đo trong hệ gắn với bàn.',
      'The wall drive keeps the wall velocity constant. The incident direction is positive. The outgoing velocity is measured in the bench frame.'],
    parts:{input:['Đặt xe tới','Stage the incoming cart'],target:['Gắn vách trượt','Mount the sliding wall'],sensor:['Lắp cổng đo vận tốc','Fit the speed gate']},
    arm:['Đồng bộ cổng đo','Sync speed gate'],go:['Phóng xe tới','Launch incoming cart'],
    fields:[wallSpeed,field('speed','Tốc độ xe tới','Incident cart speed','m/s',4,12,.2,6),commonMass],
    primary:'wall',metric:'out',
    columns:[wallSpeed,outgoing,col('speed','Tốc độ xe tới','Incident cart speed','m/s'),commonMass,
      col('deltaEnergy','Độ biến thiên động năng','Kinetic energy change','J'),col('impulse','Xung lượng lên xe','Impulse on cart','N·s'),
      col('delay','Thời gian tới vách','Time to the wall','s')],
  },
  collision_spring:{
    name:['Va chạm mềm rồi nén lò xo','Inelastic collision and spring compression'],
    prompt:['Đặt hai xe, móc lò xo vào bệ và lắp thước chốt đỉnh. Căn thước khi lò xo chưa biến dạng. Thả xe cam để hai xe dính vào nhau rồi nén lò xo.',
      'Stage the two carts, attach the spring, and fit the peak ruler. Zero the ruler with the spring relaxed. Release the orange cart so the carts stick and compress the spring.'],
    task:['Giữ khối lượng và tốc độ tới. Tăng độ cứng lò xo từ 50 lên 200 N/m. So sánh độ nén và phần động năng mất ngay khi hai xe dính.',
      'Keep cart masses and incident speed fixed. Increase stiffness from 50 to 200 N/m. Compare compression and the kinetic energy lost when the carts latch.'],
    limits:['Hai xe dính tức thời trên ray nhẵn. Lò xo lí tưởng và không biến dạng lúc hai xe chạm. Thước ghi vị trí đầu tiên mà hai xe cùng dừng.',
      'The carts stick instantly on a frictionless track. The ideal spring starts undeformed at impact. The ruler latches the first point at which both carts stop.'],
    parts:{input:['Đặt xe cam lên ray','Stage the orange cart'],target:['Đặt xe xanh và móc lò xo','Fit the blue cart and spring'],sensor:['Lắp thước chốt đỉnh','Fit the peak ruler']},
    arm:['Căn thước về 0','Zero the ruler'],go:['Thả xe cam','Release orange cart'],
    fields:[stiffness,field('speed','Tốc độ xe cam','Orange cart initial speed','m/s',.2,5,.1,2),
      commonMass,field('second','Khối lượng xe xanh','Blue cart mass','kg',.2,5,.1,1)],
    primary:'stiffness',metric:'compression',
    columns:[stiffness,compression,col('speed','Tốc độ xe cam','Orange cart initial speed','m/s'),commonMass,
      col('second','Khối lượng xe xanh','Blue cart mass','kg'),col('common','Tốc độ chung ngay sau va chạm','Shared speed just after impact','m/s'),
      col('lost','Động năng mất khi va chạm','Kinetic energy lost in impact','J'),
      col('elastic','Thế năng tại đỉnh nén','Peak elastic energy','J'),col('quarter','Thời gian từ chạm đến nén cực đại','Time from impact to maximum compression','s')],
  },
};

const running=['Đang thực hiện lượt thử. Hãy chờ dụng cụ chốt số.','Trial in progress. Wait for the instrument to latch the reading.'];
const ready=['Đã chốt số đo.','The reading is ready to record.'];
const misplaced=['Dụng cụ chưa ở đúng vị trí. Hãy đưa đến khớp được đánh dấu.','The instrument is out of position. Move it to the marked mount.'];
const invalid=['Thiết lập nằm ngoài thang đo.','The setting falls outside the apparatus range.'];
const empty=['Có thể bắt đầu lượt thử.','Ready to run a trial.'];
const degrees=Math.PI/180;
const g=9.81;
const length=.70;
const rad=value=>value*degrees;

export function impactReading(id,p){
  const data=evaluate(id,p);
  if(id==='newton_cradle')return {...p,...data,height:p.speed*p.speed/(2*g)};
  if(id==='moving_wall')return {...p,...data,delay:.8/(p.speed-p.wall)};
  if(id==='collision_spring')return {...p,...data,elastic:.5*p.stiffness*data.compression**2,
    quarter:Math.PI/2*Math.sqrt((p.mass+p.second)/p.stiffness)};
  return {...p,...data};
}

export function impactPose(id,p,progress,armed=true,data=impactReading(id,p)){
  const fraction=Math.max(0,Math.min(1,progress)),after=fraction>=.48;
  const a=Math.min(1,fraction/.48),b=Math.max(0,(fraction-.48)/.52);
  if(id==='newton_cradle'){
    const raise=Math.acos(1-data.height/length);
    const index=p.input;
    return {after,angles:Array.from({length:5},(_,i)=>
      after?(i>=5-index?raise*Math.sin(Math.PI/2*b):0)
        :(armed&&i<index?-raise*Math.cos(Math.PI/2*a):0))};
  }
  if(id==='collision_2d'){
    const phi=rad(p.angle),travel=b*.16;
    return {after,input:[after?data.v1x*travel:-2.65*(1-a),-data.v1y*travel],
      target:[.51*Math.sin(phi)+data.v2x*travel,.51*Math.cos(phi)-data.v2y*travel]};
  }
  if(id==='moving_wall'){
    const position=data.delay*p.wall,follow=.105;
    const extent=Math.max(.8,Math.abs(position),Math.abs(position+data.out*follow),Math.abs(position+p.wall*follow));
    const scale=Math.min(1.7,2.35/extent);
    return {after,input:scale*(after?position+data.out*b*follow:-.8+p.speed*data.delay*a)-.47,
      target:scale*(after?position+p.wall*b*follow:position*a)};
  }
  const compression=data.compression*Math.sin(Math.PI/2*b);
  const shift=compression/(1+data.compression)*1.47;
  return {after,input:after?-.64+shift:-2.78+2.14*a,target:.11+shift,compression,shift};
}

const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const round=n=>Number(n.toFixed(7))||0;
const inRange=(value,field)=>Number.isFinite(value)&&value>=field.min&&value<=field.max&&
  Math.abs((value-field.min)/field.step-Math.round((value-field.min)/field.step))<1e-7;
const params=fields=>Object.fromEntries(fields.map(f=>[f.key,f.value]));
export const impactStateDuration=1800;

function practiceFor(id){
  const def=impactDefinitions[id],keys=Object.keys(def.parts);
  const initial=()=>({params:params(def.fields),fitted:Object.fromEntries(keys.map(key=>[key,false])),phase:'setup',armed:false});
  const missing=s=>keys.find(key=>!s.fitted[key]);
  const needsArm=[def.arm[0]+' trước khi đo.',def.arm[1]+' before measuring.'];
  const guard=s=>def.parts[missing(s)]??(!s.armed?needsArm:null);
  function validate(s){
    return plain(s)&&Object.keys(s).length===4&&plain(s.params)&&Object.keys(s.params).length===def.fields.length&&
      def.fields.every(f=>inRange(s.params[f.key],f))&&plain(s.fitted)&&Object.keys(s.fitted).length===keys.length&&
      keys.every(key=>typeof s.fitted[key]==='boolean')&&
      typeof s.armed==='boolean'&&(!s.armed||!missing(s))&&
      ['setup','running','latched'].includes(s.phase)&&(s.phase==='setup'||!guard(s));
  }
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:invalid};
    const set=patch=>({state:{...s,...patch}});
    if(s.phase==='running'){
      if(a.type==='end'&&a.frames===impactStateDuration)return {...set({phase:'latched'}),message:ready};
      return {message:running};
    }
    if(a.type==='wrong'&&keys.includes(a.key))return {message:misplaced};
    if(a.type==='fit'&&keys.includes(a.key)&&!s.fitted[a.key])
      return set({fitted:{...s.fitted,[a.key]:true},phase:'setup'});
    if(a.type==='set'){
      const f=def.fields.find(f=>f.key===a.key);
      if(f&&inRange(a.value,f))return set({params:{...s.params,[a.key]:a.value},phase:'setup',armed:false});
    }
    if(a.type==='arm'){
      const part=missing(s);
      return part?{message:def.parts[part]}:set({armed:true,phase:'setup'});
    }
    if(a.type==='start'){
      const issue=guard(s);
      return issue?{message:issue}:{...set({phase:'running'}),message:running};
    }
    return {message:invalid};
  }
  function measure(s){
    if(!validate(s)||s.phase!=='latched')return null;
    const data=impactReading(id,s.params);
    return Object.fromEntries(def.columns.map(({key})=>[key,round(data[key])]));
  }
  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const win=host.ownerDocument.defaultView,listen=new win.AbortController(),opt={signal:listen.signal};
    const metric=def.columns.find(c=>c.key===def.metric);
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:7});
    const button=([key,label])=>'<button type="button" data-impact-action="'+key+'"'+
      (key==='start'?' class="practice-primary"':'')+'>'+t(label)+'</button>';
    const field=f=>'<label>'+t(f.label)+'<span><input type="number" min="'+f.min+'" max="'+f.max+'" step="'+
      f.step+'" data-impact-field="'+f.key+'"> '+f.unit+'</span></label>';
    host.innerHTML='<section class="impact-lab" aria-label="'+t(def.name)+'"><div data-impact-stage>'+
      '<svg viewBox="0 0 384 192" aria-hidden="true"><rect width="384" height="192" rx="11" fill="#dcedf0"/>'+
      '<path data-impact-back fill="none" stroke="#527681" stroke-width="4"/><path data-impact-strings stroke="#527681" fill="none"/>'+
      '<g data-impact-actors></g></svg></div><div class="impact-lab-controls">'+
      [...Object.entries(def.parts),['arm',def.arm],['start',def.go]].map(button).join('')+
      '</div><div class="impact-lab-fields">'+def.fields.map(field).join('')+
      '</div><div class="impact-lab-reading"><span data-impact-reading></span><small>'+
      (metric.unit?t(['Độ chia hiển thị 3D · 0,001','3D display resolution · 0.001'])+' '+metric.unit:t(['Bộ đếm từng bi','One-ball counter resolution']))+
      '</small></div><p role="status" data-impact-status></p></section>';
    const q=selector=>host.querySelector(selector);
    const fields=[...host.querySelectorAll('[data-impact-field]')],buttons=[...host.querySelectorAll('[data-impact-action]')];
    let frame=0,progress=0,lastParams,data;
    const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
    const cradle=id==='newton_cradle',oblique=id==='collision_2d';
    function current(s){return impactPose(id,s.params,progress,s.armed,data);}
    function draw(s){
      const pose=current(s);
      const orange=s.fitted.input?'#c6672e':'#dac4b6',teal=s.fitted.target?'#238983':'#aec8c7';
      const back=q('[data-impact-back]'),actors=q('[data-impact-actors]');
      if(cradle){
        back.setAttribute('d','M34 126V29H349V126M25 145H358');
        const points=pose.angles.map((theta,i)=>[108+i*42,108+i*42+57*Math.sin(theta),30+57*Math.cos(theta)]);
        q('[data-impact-strings]').setAttribute('d',points.map(([x,cx,cy])=>'M'+x+' 29L'+cx+' '+cy).join(' '));
        actors.innerHTML=points.map(([,x,y],i)=>circle(x,y,18,s.fitted.input?(i<s.params.input?orange:teal):'#b1c1c6')).join('');
      }else{
        const track=oblique?'M31 97H351M195 19V173':'M22 121H360M22 130H360';
        const ix=155+(oblique?pose.input[0]:pose.input)*44,iy=oblique?97+pose.input[1]*40:104;
        const tx=155+(oblique?pose.target[0]:pose.target)*44,ty=oblique?97+pose.target[1]*40:104;
        back.setAttribute('d',track);
        if(id==='collision_spring'){
          const anchor=260;
          const coil=Array.from({length:13},(_,i)=>(tx+13+(anchor-tx-13)*i/12)+','+(i%2===1?113:95)).join(' ');
          actors.innerHTML='<polyline points="'+coil+'" stroke="#365981" stroke-width="4" fill="none"/>';
        }else actors.innerHTML='';
        actors.innerHTML+=circle(ix,iy,oblique?11:13,orange)+
          (id==='moving_wall'?'<rect x="'+tx+'" y="62" width="13" height="72" rx="3" fill="'+teal+'"/>'
            :circle(tx,ty,oblique?11:13,teal));
      }
    }
    function animation(s){
      const start=labTime.performance.now(),reduced=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration=reduced?390:impactStateDuration;
      const tick=time=>{
        if(getState().phase!=='running'){frame=0;return;}
        const ratio=Math.min(1,(time-start)/duration);
        progress=reduced&&ratio<1?0:ratio;
        draw(s);
        if(ratio<1)frame=labTime.requestAnimationFrame(tick);
        else{frame=0;dispatch({type:'end',frames:impactStateDuration});}
      };
      frame=labTime.requestAnimationFrame(tick);
    }
    function paint(s){
      if(lastParams!==s.params){lastParams=s.params;data=impactReading(id,s.params);}
      const busy=s.phase==='running',row=measure(s);
      if(!busy&&frame){labTime.cancelAnimationFrame(frame);frame=0;}
      for(const item of buttons)item.disabled=busy||Boolean(s.fitted[item.dataset.impactAction]);
      for(const item of fields){
        item.disabled=busy;
        if(item.ownerDocument.activeElement!==item)item.value=s.params[item.dataset.impactField];
      }
      q('[data-impact-reading]').textContent=(row?fmt.format(row[metric.key]):'—')+(metric.unit?' '+metric.unit:'');
      q('[data-impact-status]').textContent=t(busy?running:row?ready:guard(s)??empty);
      if(!busy){progress=s.phase==='latched'?1:0;draw(s);}
      else if(!frame){progress=0;draw(s);animation(s);}
    }
    host.addEventListener('click',event=>{
      const key=event.target.closest('[data-impact-action]')?.dataset.impactAction;
      if(key)dispatch(keys.includes(key)?{type:'fit',key}:{type:key});
    },opt);
    host.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.impactField;
      if(key){dispatch({type:'set',key,value:input.valueAsNumber});input.value=getState().params[key];}
    },opt);
    paint(getState());
    return {paint,progress:()=>progress,pose:()=>current(getState()),destroy(){
      listen.abort();
      if(frame)labTime.cancelAnimationFrame(frame);
    }};
  }
  return {id,...def,limitations:def.limits,initial,validate,apply,measure,mount,validateReading(state,row){
    const values=measure(state);
    return Boolean(values&&plain(row)&&Object.keys(row).length===def.columns.length&&
      def.columns.every(({key})=>row[key]===values[key]));
  }};
}
export const collision_2dPractice=practiceFor('collision_2d');
export const newton_cradlePractice=practiceFor('newton_cradle');
export const moving_wallPractice=practiceFor('moving_wall');
export const collision_springPractice=practiceFor('collision_spring');
