const MAX_ROWS=500,MAX_COLS=52,MAX_CHARS=200000;
const labels={
 pendulum:{lengthM:['Chiều dài','m'],periodSquaredS2:['Bình phương chu kì','s²'],massKg:['Khối lượng','kg'],launchDeg:['Góc thả','°'],durationS:['Thời gian hai chu kì','s'],periodS:['Chu kì đo','s'],mode:['Chế độ','1'],length2M:['Chiều dài quả 2','m'],mass2Kg:['Khối lượng quả 2','kg'],launch2Deg:['Góc thả quả 2','°'],gateDeg:['Góc cổng','°'],speed2Max:['Tốc độ cực đại quả 2','m/s'],energyDrift:['Độ trôi cơ năng','J']},
 ohm:{voltage:['Hiệu điện thế đo','V'],current:['Dòng điện đo','A'],resistance:['Điện trở','Ω']},
 hooke:{forceN:['Lực kéo F','N'],extensionM:['Độ dãn Δℓ','m'],addedMassKg:['Khối lượng quả cân','kg']}
};
const legacyHeaders={
 ohm:['U (V)','R (Ω)','I (A)','U/I (Ω)','P (W)'],
 hooke:['m (kg)','k (N/m)','F (N)','Δl (m)','Wt (J)'],
 pendulum:['t (s)','Góc (°)','T (s)','v (m/s)','Wđ (J)','Wt (J)']
};
const plain=v=>v==null?'':typeof v==='number'?(Number.isFinite(v)?String(v):''):typeof v==='string'?v:String(v);
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const safeKey=k=>typeof k==='string'&&k.length>0&&k.length<=64&&!/^(__proto__|constructor|prototype)$/.test(k);
function checkRows(rows){
 if(!Array.isArray(rows)||rows.length>MAX_ROWS) throw new RangeError('Measurement rows exceed Sheets limit');
 const width=rows.reduce((n,r)=>Math.max(n,Array.isArray(r)?r.length:0),0); if(width>MAX_COLS) throw new RangeError('Measurement columns exceed Sheets limit');
 let chars=0; for(const r of rows){if(!Array.isArray(r))throw new TypeError('Invalid sheet row'); for(const v of r){if(typeof v==='object'&&v!==null)throw new TypeError('Cell must be scalar'); chars+=plain(v).length;}} if(chars>MAX_CHARS)throw new RangeError('Measurement content exceeds Sheets limit');
}
function modelColumns(lab,keys){const map=labels[lab]||{};return keys.map(k=>{const x=map[k];return {key:k,label:x?.[0]||k,unit:x?.[1]||'1'};});}
function knownLab(lab){return Object.hasOwn(labels,lab);}
function detectLab(p){return p.labId||p.activity||p.experiment||p.id||'unknown';}
function native(p,t){
 const lab=detectLab(p), runs=p.runs; if(!Array.isArray(runs)||!runs.length)throw new TypeError('Practice session has no runs');
 const all=[]; const keys=[]; for(let i=0;i<runs.length;i++){const rs=runs[i]?.readings;if(!Array.isArray(rs))throw new TypeError('Invalid run readings'); for(const r of rs){if(!record(r)||!record(r.values))throw new TypeError('Invalid reading'); for(const k of Object.keys(r.values)){if(!safeKey(k))throw new TypeError('Invalid measurement key');if(!keys.includes(k))keys.push(k);} all.push({run:i+1,at:r.recordedAt,values:r.values});}}
 const cols=modelColumns(lab,keys), header=[...cols.map(c=>c.label+(c.unit!=='1'?' ('+c.unit+')':'')),'Lượt','Thời gian'];
 const rows=[header,...all.map(r=>[...keys.map(k=>plain(r.values[k])),String(r.run),plain(r.at)])]; checkRows(rows);
 return {rows,sheets:[{name:'Số đo',rows,columns:cols}],measurement:{schema:'quanh.measurements/1',labId:lab,datasetId:crypto.randomUUID(),sourceType:'simulation',columns:cols.map(c=>({...c,role:'measured'}))}};
}
function thpt(p){
 const data=Array.isArray(p.rows)?p.rows:Array.isArray(p.values)?p.values:[];
 if(!data.length)throw new TypeError('THPT session has no values');
 const objectRows=data.every(r=>r&&typeof r==='object'&&!Array.isArray(r)&&Array.isArray(r.values));
 let width=objectRows?Math.max(...data.map(r=>r.values.length)):Math.max(...data.map(r=>Array.isArray(r)?r.length:0));
 if(!Number.isInteger(width)||width<1)throw new TypeError('Invalid THPT table');
 const lab=detectLab(p), names=legacyHeaders[lab]||[];
 const header=[...Array.from({length:width},(_,i)=>names[i]||'Cột '+(i+1)),'Lượt','Thời gian'];
 const rows=[header,...data.map((r,i)=>{
   const values=objectRows?r.values:r;
   if(!Array.isArray(values))throw new TypeError('Invalid THPT row');
   return [...Array.from({length:width},(_,j)=>plain(values[j])),String(i+1),plain(objectRows?r.recordedAt:null)];
 })];
 checkRows(rows);
 return {rows,sheets:[{name:'Số đo',rows}],measurement:{schema:'quanh.measurements/1',labId:lab,datasetId:crypto.randomUUID(),sourceType:'unknown'}};
}
export function measurementBook(parsed,t=(_,en)=>en){
 let p=typeof parsed==='string'?JSON.parse(parsed):parsed; if(!p||typeof p!=='object')throw new TypeError('Invalid measurement input');
 if(p.schema==='quanh.measurements/1'){
  if(!Array.isArray(p.rows)||!Array.isArray(p.columns)||!p.columns.length||p.columns.length>MAX_COLS)throw new TypeError('Invalid measurement book');
  const lab=p.source?.labId||'';
  if(!knownLab(lab)&&p.columns.some(c=>c?.unit&&c.unit!=='1'))throw new TypeError('Unverified units for unknown lab');
  const seen=new Set();
  const columns=p.columns.map(c=>{
   if(!record(c)||!safeKey(c.key)||seen.has(c.key)||typeof c.label!=='string'||!c.label||c.label.length>200||typeof c.unit!=='string'||c.unit.length>32)throw new TypeError('Invalid column');
   seen.add(c.key);return c;
  });
  const expected=labels[lab]||{};
  for(const c of columns)if(expected[c.key]&&c.unit!==expected[c.key][1])throw new TypeError('Unit does not match lab');
  const keys=columns.map(c=>c.key);
  const header=[...columns.map(c=>c.label+(c.unit!=='1'?' ('+c.unit+')':'')),'ID','Thời gian'];
  const rows=[header,...p.rows.map(r=>{if(!record(r)||!record(r.values))throw new TypeError('Invalid measurement row');return [...keys.map(k=>plain(r.values[k])),plain(r.id),plain(r.recordedAt)]})];
  checkRows(rows);return {rows,sheets:[{name:'Số đo',rows}],measurement:{schema:p.schema,labId:p.source?.labId||'',datasetId:p.datasetId,sourceType:p.source?.type||'unknown',columns}};
 }
 if(p.schema==='quanh.practice.v1')return native(p,t); if(p.schema==='thpt.session.v1')return thpt(p); throw new TypeError('Unsupported measurement schema');
}
