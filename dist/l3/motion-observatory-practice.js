import {evaluate} from '../models.js?v=74';

const plain=value=>value!==null&&typeof value==='object'&&Object.getPrototypeOf(value)===Object.prototype;
const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const field=(key,vi,en,unit,min,max,step,value)=>({...col(key,vi,en,unit),min,max,step,value});
const round=(n,d=7)=>Number(n.toFixed(d))||0;
const seconds=col('seconds','Thời gian','Time','s');
const bodySpeed=field('speed','Vận tốc xe cam','Orange cart velocity','m/s',-20,20,.2,4);
const frameSpeed=field('frame','Vận tốc xe mốc','Reference cart velocity','m/s',-20,20,.2,2);
const time=field('t','Mốc chốt số','Capture time','s',.1,30,.1,2);
const firstSpeed=field('v1','Tốc độ chặng 1','First leg speed','m/s',.5,40,.5,5);
const secondSpeed=field('v2','Tốc độ chặng 2','Second leg speed','m/s',.5,40,.5,10);
const distance=field('distance','Độ dài mỗi chặng','Length of each leg','m',1,500,1,30);
const mass=field('mass','Khối lượng rơi','Falling mass','kg',.1,10,.1,1);
const drag=field('drag','Hệ số cản','Drag coefficient','kg/s',.05,5,.05,.6);

const definitions={
  relative_motion:{
    name:['Chuyển động trong hai hệ quy chiếu','Motion in two reference frames'],
    prompt:['Đặt hai xe lên hai ray, gắn bộ ghi rồi đồng bộ đồng hồ. Chỉnh vận tốc có dấu và chạy để so sánh vị trí của xe cam với cột mốc xanh.',
      'Stage both carts, fit the recorder, and synchronize the clocks. Set signed velocities and compare the orange cart position with the blue reference.'],
    task:['Chạy cùng vận tốc để tìm trường hợp đứng yên tương đối. Sau đó cho xe mốc chạy nhanh hơn để đổi dấu vận tốc tương đối.',
      'Run at matching velocities to find relative rest. Then drive the reference cart faster to reverse the sign of relative velocity.'],
    limits:['Hai xe bắt đầu cùng tọa độ trên hai ray song song. Trục dương hướng phải. Đồng hồ và tỉ lệ ray trên hình dùng để quan sát.',
      'Both carts start at the same coordinate on parallel rails. Right is positive. The animation uses an illustrative clock and rail scale.'],
    parts:{cart:['Đặt xe cam','Stage orange cart'],frame:['Đặt xe mốc','Stage reference cart'],receiver:['Gắn bộ ghi hai ray','Fit dual-track recorder']},
    fields:[bodySpeed,frameSpeed,time],primary:'frame',metric:'relative',
    columns:[frameSpeed,col('relative','Vận tốc tương đối','Relative velocity','m/s'),bodySpeed,seconds,
      col('x','Vị trí xe cam','Orange cart position','m'),col('frameX','Vị trí xe mốc','Reference cart position','m'),
      col('offset','Vị trí xe cam so với mốc','Orange position relative to reference','m')],
  },
  average_speed:{
    name:['Tốc độ trung bình trên hai chặng','Average speed over two legs'],
    prompt:['Lắp xe và các cổng A, B, C. Đặt tốc độ mỗi chặng rồi chạy. Cổng B đánh dấu chỗ đổi tốc độ, còn cổng C chốt thời gian toàn hành trình.',
      'Stage the cart and fit gates A, B, and C. Set each leg speed and run. Gate B marks the speed change, while C latches the complete travel time.'],
    task:['Giữ hai chặng bằng nhau nhưng chọn hai tốc độ khác nhau. So sánh quãng đường chia thời gian với trung bình cộng của hai tốc độ.',
      'Keep both legs the same length and use two unequal speeds. Compare distance over time with the arithmetic mean of the speeds.'],
    limits:['Xe chạy đều trên từng chặng và chuyển tốc độ ngay tại B. Bỏ qua thời gian chuyển tiếp và kích thước của cổng.',
      'The cart travels at constant speed on each leg and changes speed at B. The transition time and gate dimensions are neglected.'],
    parts:{cart:['Đặt xe tại A','Stage the cart at A'],lineA:['Lắp cổng A','Fit gate A'],lineB:['Lắp cổng B','Fit gate B'],lineC:['Lắp cổng C','Fit gate C']},
    fields:[firstSpeed,secondSpeed,distance],primary:'v2',metric:'average',
    columns:[secondSpeed,col('average','Tốc độ trung bình','Average speed','m/s'),firstSpeed,distance,
      col('t1','Thời gian A đến B','Time from A to B','s'),col('t2','Thời gian B đến C','Time from B to C','s'),seconds,
      col('total','Tổng quãng đường','Total distance','m')],
  },
  drag_fall:{
    name:['Rơi có lực cản tuyến tính','Fall with linear resistance'],
    prompt:['Đặt quả rơi vào ngàm, nối bộ hãm và đầu dò vận tốc. Đặt mốc thời gian rồi thả vật để theo dõi vật tiến dần tới tốc độ giới hạn.',
      'Fit the release mass, drag unit, and speed sensor. Set the timing reference, then release to track the approach to terminal speed.'],
    task:['Giữ khối lượng và lực cản, đổi mốc chốt số để thấy tốc độ tăng dần còn hợp lực giảm dần. Đổi lực cản và so sánh hai tốc độ giới hạn.',
      'Keep mass and drag fixed while sampling later times. Compare terminal speeds after changing the drag coefficient.'],
    limits:['Lực cản có độ lớn b·v, vật thả từ nghỉ và không va chạm mặt đất. Tháp trên hình được thu tỉ lệ để hiện đủ hành trình.',
      'Drag has magnitude b·v. The mass starts from rest with no ground impact. The illustrated tower scales to show the full sampled travel.'],
    parts:{cart:['Đặt quả rơi','Load falling mass'],brake:['Gắn bộ hãm','Fit drag unit'],receiver:['Gắn đầu dò tốc độ','Fit speed sensor']},
    fields:[mass,drag,time],primary:'drag',metric:'v',
    columns:[seconds,col('v','Tốc độ rơi','Falling speed','m/s'),col('terminal','Tốc độ giới hạn','Terminal speed','m/s'),
      col('net','Hợp lực hướng xuống','Net downward force','N'),col('x','Quãng rơi','Fall distance','m'),mass,drag],
  },
};

const messages={
  zero:['Đặt mốc đồng hồ trước khi chạy.','Zero the clock before starting.'],
  ready:['Có thể chạy lượt đo.','Ready for a trial.'],
  running:['Đang đo. Chờ bộ ghi chốt số.','Measuring. Wait for the recorder to latch the result.'],
  done:['Đã chốt số. Có thể ghi lượt này.','The reading is ready to record.'],
  placement:['Dụng cụ chưa đúng vị trí. Hãy đưa vào dấu khớp cùng màu.','The instrument is out of position. Move it to the matching mount.'],
  invalid:['Thao tác ngoài thang đo của bàn.','This setting falls outside the bench range.'],
};
export function observatorySample(id,p){
  const data=evaluate(id,p);
  if(id==='average_speed')return {...p,...data,seconds:data.t1+data.t2,total:2*p.distance};
  if(id==='relative_motion')return {...p,...data,seconds:p.t,offset:data.x-data.frameX};
  return {...p,...data,seconds:p.t};
}

export function observatoryPose(id,p,progress,sample=observatorySample(id,p)){
  const time=sample.seconds*Math.max(0,Math.min(1,progress));
  if(id==='average_speed')return {time,position:time<sample.t1?p.v1*time:p.distance+p.v2*(time-sample.t1),
    passedB:time>=sample.t1,passedC:progress>=1};
  if(id==='relative_motion')return {time,position:p.speed*time,reference:p.frame*time};
  const result=evaluate(id,{...p,t:time});
  return {time,position:result.x,velocity:result.v};
}

function inRange(value,{min,max,step}){
  return Number.isFinite(value)&&value>=min&&value<=max&&Math.abs((value-min)/step-Math.round((value-min)/step))<1e-7;
}

function makePractice(id){
  const def=definitions[id],parts=Object.keys(def.parts);
  const initial=()=>({params:Object.fromEntries(def.fields.map(f=>[f.key,f.value])),
    fitted:Object.fromEntries(parts.map(key=>[key,false])),zero:false,phase:'setup'});
  const missing=s=>parts.find(key=>!s.fitted[key]);
  const problem=s=>def.parts[missing(s)]??(!s.zero?messages.zero:null);
  function validate(s){
    return plain(s)&&Object.keys(s).length===4&&plain(s.params)&&plain(s.fitted)&&
      Object.keys(s.params).length===def.fields.length&&def.fields.every(f=>inRange(s.params[f.key],f))&&
      Object.keys(s.fitted).length===parts.length&&parts.every(key=>typeof s.fitted[key]==='boolean')&&
      typeof s.zero==='boolean'&&(!s.zero||!missing(s))&&['setup','running','latched'].includes(s.phase)&&
      (s.phase==='setup'||!problem(s));
  }
  function apply(s,action){
    if(!validate(s)||!plain(action))return {message:messages.invalid};
    const update=patch=>({state:{...s,phase:'setup',...patch}});
    if(s.phase==='running'){
      if(action.type==='finish'&&action.elapsed===observatorySample(id,s.params).seconds)
        return {...update({phase:'latched'}),message:messages.done};
      return {message:messages.running};
    }
    if(action.type==='misplaced'&&parts.includes(action.key))return {message:messages.placement};
    if(action.type==='fit'&&parts.includes(action.key)&&!s.fitted[action.key])
      return update({fitted:{...s.fitted,[action.key]:true}});
    if(action.type==='zero'){
      const key=missing(s);
      return key?{message:def.parts[key]}:update({zero:true});
    }
    if(action.type==='set'){
      const f=def.fields.find(f=>f.key===action.key);
      if(f&&inRange(action.value,f))return update({params:{...s.params,[f.key]:action.value}});
    }
    if(action.type==='start'){
      const warning=problem(s);
      return warning?{message:warning}:{...update({phase:'running'}),message:messages.running};
    }
    return {message:messages.invalid};
  }
  function measure(s){
    if(!validate(s)||s.phase!=='latched')return null;
    const data=observatorySample(id,s.params);
    return Object.fromEntries(def.columns.map(({key})=>[key,round(data[key])]));
  }

  function mount(host,{getState,dispatch,t,labTime=(host.ownerDocument?.defaultView??globalThis)}){
    const win=host.ownerDocument.defaultView,listener=new win.AbortController(),opts={signal:listener.signal};
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:7});
    const unit=def.columns.find(col=>col.key===def.metric).unit;
    const relative=id==='relative_motion',drop=id==='drag_fall';
    const buttons=[...Object.entries(def.parts),['zero',['Đặt mốc đồng hồ','Zero clock']],['start',['Chạy lượt đo','Run trial']]];
    host.innerHTML=`<section class="motion-observatory" aria-label="${t(def.name)}">
      <div data-motion-observatory-stage>
        <svg viewBox="0 0 400 225" aria-hidden="true">
          <rect width="400" height="225" rx="12" fill="#dcecf1"/>
          <path data-track-svg fill="none" stroke="#547784" stroke-width="6"/>
          <path data-gates-svg fill="none" stroke="#278d85" stroke-width="7"/>
          <rect data-cart-svg width="26" height="17" rx="4" fill="#d26725"/>
          <rect data-ref-svg width="26" height="17" rx="4" fill="#236aa6"/>
        </svg>
      </div>
      <div class="motion-observatory-buttons">${buttons.map(([key,label])=>`<button type="button" data-observatory-action="${key}"${key==='start'?' class="practice-primary"':''}>${t(label)}</button>`).join('')}</div>
      <div class="motion-observatory-fields">${def.fields.map(f=>`<label>${t(f.label)}
        <span><input type="number" min="${f.min}" max="${f.max}" step="${f.step}" data-observatory-field="${f.key}">${f.unit}</span></label>`).join('')}</div>
      <div class="motion-observatory-value"><span data-observatory-value></span><small>${t(['Độ chia đồng hồ 3D · 0,001','3D meter resolution · 0.001'])} ${unit}</small></div>
      <p role="status" data-observatory-status></p>
    </section>`;
    const q=sel=>host.querySelector(sel);
    const controls=[...host.querySelectorAll('[data-observatory-action]')],fields=[...host.querySelectorAll('[data-observatory-field]')];
    let timer=0,ratio=0,lastState=null,data=null;
    function draw(s){
      const pose=observatoryPose(id,s.params,ratio,data);
      const eventScale=relative?Math.max(1,Math.abs(data.x),Math.abs(data.frameX)):Math.max(1,data.x??data.total);
      const cartX=drop?173:relative?187+132*pose.position/eventScale:39+296*pose.position/eventScale;
      const cartY=drop?25+133*pose.position/eventScale:relative?72:95;
      const cart=q('[data-cart-svg]'),ref=q('[data-ref-svg]');
      cart.setAttribute('x',cartX);cart.setAttribute('y',cartY);
      cart.style.opacity=s.fitted.cart?'1':'.25';
      ref.setAttribute('x',187+132*(pose.reference??0)/eventScale);
      ref.setAttribute('y',151);
      ref.style.opacity=relative?(s.fitted.frame?'1':'.25'):'0';
      q('[data-track-svg]').setAttribute('d',drop?'M169 25V176M203 25V176':relative?'M39 90H363M39 169H363':'M39 113H363');
      q('[data-gates-svg]').setAttribute('d',id==='average_speed'?['M51 89V116','M199 89V116','M347 89V116'].filter((_,i)=>s.fitted['line'+['A','B','C'][i]]).join(' '):'');
    }
    function animate(s){
      const start=labTime.performance.now(),reduced=win.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const duration=reduced?400:1700;
      const step=now=>{
        if(getState().phase!=='running'){timer=0;return;}
        const fraction=Math.min(1,(now-start)/duration);
        ratio=reduced&&fraction<1?0:fraction;
        draw(s);
        if(fraction<1)timer=labTime.requestAnimationFrame(step);
        else{timer=0;dispatch({type:'finish',elapsed:data.seconds});}
      };
      timer=labTime.requestAnimationFrame(step);
    }
    function paint(s){
      const busy=s.phase==='running',row=measure(s);
      if(!busy&&timer){labTime.cancelAnimationFrame(timer);timer=0;}
      if(s!==lastState){lastState=s;data=observatorySample(id,s.params);}
      for(const button of controls)button.disabled=busy||Boolean(s.fitted[button.dataset.observatoryAction]);
      for(const input of fields){
        input.disabled=busy;
        if(input.ownerDocument.activeElement!==input)input.value=s.params[input.dataset.observatoryField];
      }
      q('[data-observatory-value]').textContent=(row?fmt.format(row[def.metric]):'—')+' '+unit;
      q('[data-observatory-status]').textContent=t(busy?messages.running:row?messages.done:problem(s)??messages.ready);
      if(!busy){ratio=s.phase==='setup'?0:1;draw(s);}
      else if(!timer){ratio=0;draw(s);animate(s);}
    }
    host.addEventListener('click',event=>{
      const key=event.target.closest('button')?.dataset.observatoryAction;
      if(key)dispatch(parts.includes(key)?{type:'fit',key}:{type:key});
    },opts);
    host.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.observatoryField;
      if(key){dispatch({type:'set',key,value:input.valueAsNumber});input.value=getState().params[key];}
    },opts);
    paint(getState());
    return {paint,pose:()=>observatoryPose(id,getState().params,ratio,data),destroy(){
      listener.abort();
      if(timer)labTime.cancelAnimationFrame(timer);
    }};
  }
  return {id,name:def.name,prompt:def.prompt,task:def.task,limitations:def.limits,columns:def.columns,
    fields:def.fields,parts:def.parts,primary:def.primary,metric:def.metric,initial,validate,apply,measure,mount,
    validateReading(s,row){
      const values=measure(s);
      return Boolean(values&&plain(row)&&Object.keys(row).length===def.columns.length&&
        def.columns.every(({key})=>row[key]===values[key]));
    }};
}

export const relative_motionPractice=makePractice('relative_motion');
export const average_speedPractice=makePractice('average_speed');
export const drag_fallPractice=makePractice('drag_fall');
