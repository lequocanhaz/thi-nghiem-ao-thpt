import {evaluate} from '../models.js?v=74';

const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
const field=(key,vi,en,unit,min,max,value,divisor=100)=>({...col(key,vi,en,unit),min,max,value,divisor});
const readings={
  potential:col('potential','Điện thế','Potential','V'),
  distance:col('distance','Tọa độ đo','Probe coordinate','m'),
};
export const potentialBenches={
  potential_point:{
    name:['Điện thế của điện tích điểm','Potential of a point charge'],parts:['source'],
    probe:[10,300,100],fields:[field('charge','Điện tích nguồn','Source charge','nC',-100,100,40,10)],
    columns:[readings.distance,readings.potential,col('field','Điện trường hướng ra','Outward field','N/C'),
      col('work','Thế năng của đầu dò +1 nC','Energy of +1 nC probe','nJ')],
    task:['Lắp nguồn, chỉnh dấu điện tích và đặt đầu dò ở r và 2r. So sánh tỉ số của V và E.',
      'Fit the source, select its sign, and probe at r and 2r. Compare the ratios of V and E.'],
    limit:['Điện tích điểm, gốc điện thế ở vô cực. Đầu dò +1 nC không làm thay đổi nguồn.',
      'Point charge and potential relative to infinity. The +1 nC probe does not affect the source.'],
  },
  potential_pair:{
    name:['Điện thế trên trục của lưỡng cực','Potential on the dipole axis'],parts:['positive','negative'],
    probe:[-240,240,100],fields:[field('charge','Độ lớn điện tích','Charge magnitude','nC',10,100,40,10),
      field('half','Nửa khoảng cách hai nguồn','Half spacing','m',5,30,15)],
    columns:[readings.distance,readings.potential,col('near','Đóng góp của +q','Contribution from +q','V'),
      col('far','Đóng góp của −q','Contribution from −q','V')],
    task:['Lắp hai điện tích và đo ở trung điểm. Dời đầu dò sang hai bên để đối chiếu dấu của điện thế.',
      'Fit both charges and measure at the midpoint. Probe opposite sides and compare the sign of the potential.'],
    limit:['Nguồn +q ở x = a và −q ở x = −a. Điểm trùng nguồn bị loại khỏi phép đo.',
      'The +q source is at x = a and the −q source at x = −a. A probe cannot sample at the point source.'],
  },
  equipotential_map:{
    name:['Bản đồ điện thế và hướng điện trường','Potential map and field directions'],parts:['positive','negative'],
    map:true,probe:[-200,200,40],fields:[field('charge','Độ lớn điện tích','Charge magnitude','nC',5,50,20,10)],
    columns:[col('x','Tọa độ x','x coordinate','m'),readings.potential,col('y','Tọa độ y','y coordinate','m'),
      col('ex','Điện trường theo x','x component','N/C'),col('ey','Điện trường theo y','y component','N/C')],
    task:['Đặt đầu dò trên trung trực, rồi kéo sang phía nguồn dương và nguồn âm. So sánh V với hướng E.',
      'Probe the perpendicular bisector, then move toward each source. Compare V with the direction of E.'],
    limit:['Hai điện tích điểm cố định ở x = −0,60 m và x = +0,60 m. Chỉ đo ở nửa mặt phẳng y > 0.',
      'Point charges are fixed at x = −0.60 m and x = +0.60 m. Measurements use y > 0.'],
  },
  three_charge_energy:{
    name:['Năng lượng lắp ráp ba điện tích','Assembly energy of three point charges'],parts:['one','two','third'],
    fields:[field('third','Điện tích thứ ba','Third charge','nC',-40,40,-10,10),
      field('side','Cạnh tam giác đều','Triangle side','m',10,100,40),
      field('charge','Điện tích hai đỉnh đầu','First two charges','nC',5,40,20,10)],
    columns:[col('third','Điện tích thứ ba','Third charge','nC'),col('energy','Năng lượng toàn hệ','Total energy','nJ'),
      col('workThird','Công ngoài đưa điện tích 3 vào','Work to bring in third charge','nJ'),
      col('pairEnergy','Năng lượng cặp ban đầu','Initial pair energy','nJ')],
    task:['Đặt hai nguồn dương trước rồi kéo điện tích thứ ba vào đỉnh còn lại. Đổi dấu q₃ và so công lắp ráp.',
      'Fit the first two positive charges, then bring the third charge to the empty vertex. Reverse q₃ and compare the assembly work.'],
    limit:['Tam giác đều, đưa các điện tích từ vô cực rất chậm. Bỏ tự năng điện tích điểm.',
      'Equal sides and slow placement from infinity. Point-charge self energy is excluded.'],
  },
  electric_work_paths:{
    name:['Công điện trường trên hai đường đi','Electric work along two paths'],parts:['source'],
    path:true,fields:[field('detour','Độ cao điểm vòng','Detour height','m',10,100,50),
      field('start','Tọa độ A','Start coordinate','m',10,55,20),
      field('end','Tọa độ B','End coordinate','m',60,150,100)],
    columns:[col('detour','Độ cao điểm vòng','Detour height','m'),col('straightWork','Công trên đường thẳng','Straight-path work','nJ'),
      col('detourWork','Công trên đường vòng','Detour work','nJ'),col('pathLength','Độ dài đường vòng','Detour length','m')],
    task:['Kéo điện tích thử từ A đến B dọc đường thẳng, sau đó đi qua điểm vòng. Đổi độ cao điểm vòng rồi đo lại.',
      'Drag the test charge from A to B along the straight path and then via the detour point. Change detour height and repeat.'],
    limit:['Nguồn +1 nC, điện tích thử +1 nC. Chỉ tính công của lực tĩnh điện giữa hai đầu mút.',
      'Fixed +1 nC source and +1 nC test charge. Only electrostatic work between the endpoints is counted.'],
  },
};
export const potentialPartNames={
  source:['Nguồn','Source'],positive:['Nguồn dương','Positive source'],negative:['Nguồn âm','Negative source'],
  one:['Nguồn 1','Charge 1'],two:['Nguồn 2','Charge 2'],third:['Nguồn 3','Charge 3'],
};
const msg={
  fit:['Đưa đủ các nguồn vào vị trí đánh dấu.','Place the required charges in their marked holders.'],
  two:['Lắp hai nguồn đầu trước điện tích thứ ba.','Place the first two charges before the third.'],
  probe:['Đặt đầu dò trên vùng đo đã đánh dấu.','Place the probe within the marked measurement region.'],
  singular:['Đầu dò đang trùng điện tích điểm. Dời ra khỏi nguồn rồi đo.','The probe coincides with a point charge. Move away before reading.'],
  path:['Kéo điện tích thử từ A đến B trên cả hai đường.','Move the test charge from A to B along both paths.'],
  wrong:['Đường kéo chưa đi qua các điểm cần thiết. Thử lại từ A.','That path missed a required point. Start at A and retry.'],
  read:['Đã lấy số đo. Có thể ghi vào sổ tay.','Reading captured. You can record it in the notebook.'],
  invalid:['Thiết lập ngoài thang của dụng cụ.','Setting outside the instrument range.'],
};
const plain=o=>o!==null&&typeof o==='object'&&Object.getPrototypeOf(o)===Object.prototype;
const inRange=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const round=n=>Math.abs(n)<1e-11?0:Number(n.toPrecision(8));

function build(id){
  const def=potentialBenches[id], map=Boolean(def.map), path=Boolean(def.path), triangle=id==='three_charge_energy';
  const columns=[...def.columns,...def.fields.filter(f=>!def.columns.some(col=>col.key===f.key))];
  const initial=()=>({fitted:Object.fromEntries(def.parts.map(part=>[part,false])),
    x:null,y:null,straight:false,detourDone:false,sampled:false,...Object.fromEntries(def.fields.map(f=>[f.key,f.value]))});
  function settings(s){
    const q=Object.fromEntries(def.fields.map(f=>[f.key,s[f.key]/f.divisor]));
    if(map)return {...q,x:s.x/100,y:s.y/100};
    if(def.probe)return {...q,distance:s.x/100};
    return q;
  }
  function fault(s){
    if(!def.parts.every(part=>s.fitted[part]))return 'fit';
    if(path&&!(s.straight&&s.detourDone))return 'path';
    if(def.probe&&s.x===null)return 'probe';
    if(id==='potential_pair'&&Math.abs(s.x)===s.half)return 'singular';
    return null;
  }
  function observe(s){
    if(def.probe&&s.x===null)return null;
    const config=settings(s), raw=evaluate(id,config);
    if(raw.potential===null)return null;
    return Object.fromEntries(columns.map(c=>[c.key,round(raw[c.key]??config[c.key])]));
  }
  function validate(s){
    return plain(s)&&Object.keys(s).length===def.fields.length+6&&plain(s.fitted)&&
      Object.keys(s.fitted).length===def.parts.length&&def.parts.every(k=>typeof s.fitted[k]==='boolean')&&
      ['straight','detourDone','sampled'].every(key=>typeof s[key]==='boolean')&&
      (s.x===null||def.probe&&inRange(s.x,def.probe[0],def.probe[1]))&&
      (map?s.x===null?s.y===null:inRange(s.y,10,200):s.y===null)&&
      (path||!(s.straight||s.detourDone))&&(!triangle||!s.fitted.third||s.fitted.one&&s.fitted.two)&&
      def.fields.every(f=>inRange(s[f.key],f.min,f.max))&&(!s.sampled||!fault(s));
  }
  const measure=s=>validate(s)&&s.sampled?observe(s):null;
  function apply(s,a){
    if(!validate(s)||!plain(a))return {message:msg.invalid};
    const update=(delta,message)=>({state:{...s,sampled:false,...delta},...(message?{message:msg[message]}:{})});
    const clearPaths=path?{straight:false,detourDone:false}:{};
    switch(a.type){
      case 'fit':
        if(def.parts.includes(a.part)&&typeof a.value==='boolean'){
          if(triangle&&((a.part==='third'&&a.value&&!(s.fitted.one&&s.fitted.two))||
            (a.part!=='third'&&!a.value&&s.fitted.third)))return {message:msg.two};
          return update({fitted:{...s.fitted,[a.part]:a.value},...clearPaths});
        }
        break;
      case 'miss':return {message:msg.fit};
      case 'probe':
        if(def.probe&&((a.x===null&&a.y===null)||inRange(a.x,def.probe[0],def.probe[1])&&
          (map?inRange(a.y,10,200):a.y===null)))return update({x:a.x,y:a.y},a.x===null?'probe':undefined);
        break;
      case 'adjust':{
        const f=def.fields.find(f=>f.key===a.key);
        if(f&&inRange(a.value,f.min,f.max))return update({[f.key]:a.value,...clearPaths});
        break;
      }
      case 'path':
        if(path){
          if(!s.fitted.source)return {message:msg.fit};
          if(['straight','detourDone'].includes(a.route))return update({[a.route]:true});
          return {message:msg.wrong};
        }
        break;
      case 'read':{
        const problem=fault(s);
        return problem?{message:msg[problem]}:update({sampled:true},'read');
      }
    }
    return {message:msg.invalid};
  }
  function apparatus(host,{t,getState,dispatch}){
    const events=new AbortController(),signal=events.signal;
    const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumSignificantDigits:6});
    const probeControls=def.probe?[field('x','Tọa độ đầu dò','Probe position','m',...def.probe),...(map?[
      field('y','Tọa độ y','y coordinate','m',10,200,60)]:[])]:[];
    const specs=[...probeControls,...def.fields];
    host.innerHTML=`<div class="practice-force-table" data-potential-bench-stage>
      <svg viewBox="0 0 360 105" role="img" aria-label="${t(def.name)}">
        <rect width="360" height="105" rx="11" fill="#213c51"/>
        <path d="M22 72H337" stroke="#9fc7dd" stroke-width="3"/>
        <text x="180" y="27" fill="#f3faff" text-anchor="middle" font-size="15">${t(def.name)}</text>
        <circle cx="74" cy="72" r="8" fill="#f6a452" data-potential-dot />
      </svg>
      <div class="practice-force-controls" data-potential-bench-controls>
        ${def.parts.map(k=>`<button type="button" data-potential-fit="${k}">${t(potentialPartNames[k])}</button>`).join('')}
        ${specs.map(f=>`<label>${t(f.label)} (${f.unit})<input type="number" data-potential-setting="${f.key}"
          min="${f.min/f.divisor}" max="${f.max/f.divisor}" step="${1/f.divisor}"></label>`).join('')}
        ${path?`<button type="button" data-potential-route="straight">${t(['Đi đường thẳng','Straight path'])}</button>
          <button type="button" data-potential-route="detourDone">${t(['Đi qua điểm vòng','Detour path'])}</button>`:''}
        <button type="button" data-potential-read>${t(['Đọc số','Read'])}</button>
      </div><output data-potential-output></output></div>`;
    const controls=host.querySelector('[data-potential-bench-controls]');
    const primary=def.columns[1];
    function update(field,s){
      const spec=specs.find(f=>f.key===field.dataset.potentialSetting);
      field.value=s[spec.key]===null?'':s[spec.key]/spec.divisor;
    }
    function paint(s){
      for(const b of controls.querySelectorAll('[data-potential-fit]'))b.setAttribute('aria-pressed',String(s.fitted[b.dataset.potentialFit]));
      for(const b of controls.querySelectorAll('[data-potential-route]'))b.setAttribute('aria-pressed',String(s[b.dataset.potentialRoute]));
      for(const input of controls.querySelectorAll('input'))if(input.ownerDocument.activeElement!==input)update(input,s);
      const dot=host.querySelector('[data-potential-dot]');
      dot.style.visibility=s.x===null?'hidden':'visible';
      if(s.x!==null)dot.setAttribute('cx',22+315*(s.x-def.probe[0])/(def.probe[1]-def.probe[0]));
      const row=measure(s);
      host.querySelector('[data-potential-output]').textContent=row?fmt.format(row[primary.key])+' '+primary.unit:'—';
    }
    controls.addEventListener('click',event=>{
      const b=event.target.closest('button'),part=b?.dataset.potentialFit,route=b?.dataset.potentialRoute;
      if(part)dispatch({type:'fit',part,value:!getState().fitted[part]});
      if(route)dispatch({type:'path',route});
      if(b?.hasAttribute('data-potential-read'))dispatch({type:'read'});
    },{signal});
    controls.addEventListener('change',event=>{
      const input=event.target,key=input.dataset.potentialSetting,s=getState();
      const spec=specs.find(f=>f.key===key);
      if(!spec)return;
      const value=Math.round(input.valueAsNumber*spec.divisor);
      if(key==='x'||key==='y'){
        const cleared=input.value==='';
        dispatch({type:'probe',x:cleared?null:key==='x'?value:s.x??def.probe[2],
          y:cleared||!map?null:key==='y'?value:s.y??60});
      }else dispatch({type:'adjust',key,value});
      update(input,getState());
    },{signal});
    paint(getState());
    return {paint,destroy(){events.abort();}};
  }
  return {id,name:def.name,initial,apply,validate,measure,mount:apparatus,observe,columns,task:def.task,limitations:def.limit,
    prompt:['Gắn các nguồn điện tích đúng giá. Thực hiện thao tác đo ngay trên bàn và ghi kết quả.',
      'Fit the charges in their marked holders. Make a measurement on the bench and record it.'],
    validateReading(s,row){
      const want=measure(s);
      return Boolean(want&&plain(row)&&Object.keys(row).length===columns.length&&columns.every(c=>row[c.key]===want[c.key]));
    }};
}

export const potential_pointPractice=build('potential_point');
export const potential_pairPractice=build('potential_pair');
export const equipotential_mapPractice=build('equipotential_map');
export const three_charge_energyPractice=build('three_charge_energy');
export const electric_work_pathsPractice=build('electric_work_paths');
