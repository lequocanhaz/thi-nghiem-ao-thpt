import {circuitLoad, observeCircuit} from './ohm-practice.js?v=123';
import {mountClassroom} from './standing-room.js?v=136';
import {makeChartDisplay} from './laboratory-display.js?v=133';
import {motionLayer} from './laboratory-frame.js?v=133';
import {buildLeads} from './ohm-leads.js?v=133';

export const view = {position:[0,7.7,11.05],target:[0,1.79,.05],padding:1.015,fov:53,daylight:true};

// A physical panel in the same coordinate space and state as the schematic.
// Canvas lettering is drawn only at setup or when its actual value changes.
export function mountBench3D({THREE:T,group:root,getState,dispatch,t,apparatus,register,tag,requestRender,project,focus,folded,labTime=globalThis}){
 const PI=Math.PI, V=(...p)=>new T.Vector3(...p);
 const locale = t(['vi-VN','en-US']);
 const valueFormat = new Intl.NumberFormat(locale,{maximumFractionDigits:2});
 const meterNumber = new Intl.NumberFormat(locale,{minimumFractionDigits:3,maximumFractionDigits:3});
 const views={}, dynamicLabels=new Map();
 const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 const values={};
 const compact=(value,unit) => (Number.isFinite(value) ? (unit==='A'?meterNumber:valueFormat).format(value) : '—')+' '+unit;
 const mat=(color,roughness=.48,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
 // Batch identical hardware in its own picking group, so a plug or knob
 // can still move as a single part. Dynamic highlights are excluded.
 const instances=[];
 function batchHardware(parent){
   const bins=new Map();
   for (const part of parent.children) {
     if (part.isGroup) batchHardware(part);
     if (!part.isMesh || !part.visible || part.material.transparent) continue;
     const key=[part.geometry.id,part.material.id,part.castShadow,part.receiveShadow].join('/');
     if (!bins.has(key)) bins.set(key,[]);
     bins.get(key).push(part);
   }
   for (const parts of bins.values()) {
     if (parts.length<3) continue;
     const item=parts[0];
     const batch=new T.InstancedMesh(item.geometry,item.material,parts.length);
     batch.castShadow=item.castShadow;
     batch.receiveShadow=item.receiveShadow;
     parts.forEach((part,i)=>{
       part.updateMatrix();
       batch.setMatrixAt(i,part.matrix);
       parent.remove(part);
     });
     parent.add(batch);
     instances.push(batch);
   }
 }
 const blue=mat(0x1e3eaf,.385),border=mat(0x11215b,.44),ink=mat(0x122032,.51),black=mat(0x19222c,.77),cream=mat(0xedece4,.5),stone=mat(0xc8cdcf,.71),steel=mat(0xc1ccd5,.27,.94),brass=mat(0xe2aa4e,.32,.93),gold=mat(0xf6c05b,.32),red=mat(0xbf322c,.42),slate=mat(0x354559,.4);
 // Low-contrast molded finish on the enclosure. Preserve the actual printed
 // surfaces, the wire colours and the measurement textures at every zoom.
 function finish(brushed){
   const n=256,data=new Uint8Array(n*n*4);
   let seed=371;
   const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed>>>24;};
   for(let j=0;j<n;j++){
     const line=brushed?(random()>>2):0;
     for(let i=0;i<n;i++){
       const k=(j*n+i)*4;
       const tone=brushed?171+line+(random()>>4):200+(random()>>3);
       data[k]=data[k+1]=data[k+2]=tone;
       data[k+3]=255;
     }
   }
   const texture=new T.DataTexture(data,n,n);
   texture.wrapS=texture.wrapT=T.RepeatWrapping;
   texture.repeat.set(brushed?1:4,4);
   texture.generateMipmaps=true;
   texture.magFilter=T.LinearFilter;
   texture.minFilter=T.LinearMipmapLinearFilter;
   texture.needsUpdate=true;
   return texture;
 }
 const satin=finish(false);
 for(const m of [blue,border,stone,cream]){
   m.roughnessMap=satin;
   m.bumpMap=satin;
   m.bumpScale=.009;
 }
 steel.roughnessMap=finish(true);
 steel.roughness=.4;
 const aluminium=mat(0x8e9ba9,.42,.83);
 aluminium.roughnessMap=steel.roughnessMap;
 function group(parent,x,y,z){let q=new T.Group();parent.add(q);q.position.set(x,y,z);return q}
 const rounded=new Map(), cylinders=new Map();
 function boxGeom(w,h,d,r){
   const code=[w,h,d,r].join('/');if(rounded.has(code))return rounded.get(code);
   const n=r?6:1,m=new T.BoxGeometry(w,h,d,n,n,n);
   if(r>0){
     const p=m.attributes.position,N=m.attributes.normal, ext=V(w/2,h/2,d/2), a=V(), b=V(), c=V(), mi=ext.clone().multiplyScalar(-1).addScalar(r),mx=ext.clone().addScalar(-r);
     for(let j=0;j<p.count;j++){
       a.fromBufferAttribute(p,j);
       for(const k of ['x','y','z']){const sign=Math.sign(a[k]);let v=Math.abs(a[k])/ext[k];a[k]=sign*(v<.3?v*mx[k]/.3:mx[k]+(v-.3)/.7*r)}
       b.copy(a).clamp(mi,mx);c.copy(a).sub(b).normalize();b.addScaledVector(c,r);
       p.setXYZ(j,b.x,b.y,b.z);N.setXYZ(j,c.x,c.y,c.z);
     }
   }
   rounded.set(code,m);return m;
 }
 const mesh=(parent,geo,material,x,y,z,shadow=true)=>{
   const q=new T.Mesh(geo,material);q.position.set(x,y,z);q.castShadow=shadow;q.receiveShadow=shadow;parent.add(q);return q;
 };
 const box=(parent,material,w,h,d,x,y,z,r=0,sh=true)=>mesh(parent,boxGeom(w,h,d,Math.min(r,w*.485,h*.485,d*.485)),material,x,y,z,sh);
 function cyl(parent,material,r,d,x,y,z,axis='z',n=32){
   const id=[r,d,n].join('/');if(!cylinders.has(id))cylinders.set(id,new T.CylinderGeometry(r,r,d,n));
   const q=mesh(parent,cylinders.get(id),material,x,y,z);
   if(axis==='z')q.rotation.x=PI/2;if(axis==='x')q.rotation.z=PI/2;return q;
 }
 // A single lathed profile gives each turned metal part a rounded edge,
 // a shoulder and recessed face without stacking coincident cylinders.
 function turned(parent,material,key,profile,x,y,z,n=48){
   if(!cylinders.has(key)){
     cylinders.set(key,new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n));
   }
   const part=mesh(parent,cylinders.get(key),material,x,y,z);
   part.rotation.x=PI/2;
   return part;
 }
 function ring(parent,material,r,d,x,y,z){
   const key='ring/'+r+'/'+d;
   if(!cylinders.has(key))cylinders.set(key,new T.TorusGeometry(r,d,12,56));
   return mesh(parent,cylinders.get(key),material,x,y,z);
 }
 const anis=8;
 function paper(parent,w,h,x,y,z,draw,W=768){
   const cn=document.createElement('canvas');cn.width=W;cn.height=Math.max(48,Math.round(W*h/w));
   const ct=cn.getContext('2d'),map=new T.CanvasTexture(cn);map.colorSpace=T.SRGBColorSpace;map.anisotropy=anis;
   const material=new T.MeshBasicMaterial({map,transparent:true,toneMapped:false,depthWrite:false});
   const q=mesh(parent,new T.PlaneGeometry(w,h),material,x,y,z,false);
   const redraw=(data)=>{ct.clearRect(0,0,cn.width,cn.height);draw(ct,cn.width,cn.height,data);map.needsUpdate=true};redraw('');
   return {q,redraw};
 }
 function label(parent,txt,w,h,x,y,z,color='#122442',weight=700,binding){
   const plate=paper(parent,w,h,x,y,z,(c,a,b,value)=>{
     const s=(value||txt).normalize('NFC');c.fillStyle=color;c.textAlign='center';c.textBaseline='alphabetic';
     let size=Math.floor(b*.77);
     const set=()=>c.font=(weight>=700?700:600)+' '+size+'px "Be Vietnam Pro",Arial,sans-serif';
     set();let m=c.measureText(s);size=Math.floor(size*Math.min(1,(b*.88)/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent),a*.966/m.width));set();
     m=c.measureText(s);c.fillText(s,a*.5,(b+m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)*.5);
   },w>1?768:256);
   if (binding) {
     let previous=txt;
     dynamicLabels.set(binding,value=>{
       if (value===previous) return;
       plate.redraw(value);
       previous=value;
     });
   }
   return plate.q;
 }
 function screw(parent,x,y,z){
   turned(parent,aluminium,'screw',[[0,-.011],[.053,-.011],[.059,-.005],
     [.059,.002],[.052,.009],[.041,.012],[0,.012]],x,y,z,32);
   const angle=.54+x*.57+y*.36;
   for(const offset of [0,PI/2]){
     const slot=box(parent,ink,.067,.011,.003,x,y,z+.012,0,false);
     slot.rotation.z=angle+offset;
   }
 }
 function occlusion(parent,x,y,z,w,h,alpha=.55){
   const t=paper(parent,w+.8,h+.8,x,y,z,(c,a,b)=>{
     const m=a*.4/(w+.8);c.fillStyle='#0c162d';c.filter='blur('+m*.4+'px)';c.globalAlpha=alpha;
     c.fillRect(m,m,a-m*2,b-m*2)
   },384);t.q.rotation.x=-PI/2;
 }
 const bench=group(root,0,-.165,0);
 occlusion(bench,0,.007,0,11.11,7.76,.67);
 box(bench,border,11.1,.21,7.8,0,.15,0,.09);
 box(bench,blue,11.12,.13,7.82,0,.249,0,.052);
 box(bench,stone,10.94,.071,7.65,0,.332,0,.032);
 function flat(parent,x,y,z){let q=group(parent,x,y,z);q.rotation.x=-PI/2;return q}
 const deck=flat(bench,0,.37,0);
 for(const u of [-1,1])for(const v of [-1,1]){screw(deck,u*5.26,v*3.613,0);cyl(bench,black,.18,.08,u*5.05,.045,v*3.54,'y')}
 const ports={}, toggles=[],needles=[];
 function jack(parent,id,x,y,positive,mark=true){
   const q=group(parent,x,y,0),resin=positive?red:black;
   cyl(q,ink,.153,.038,0,0,.02);
   cyl(q,resin,.135,.186,0,0,.12);ring(q,resin,.118,.017,0,0,.214);
   cyl(q,brass,.088,.018,0,0,.221);cyl(q,ink,.052,.012,0,0,.233);
   if(mark)label(q,positive?'+':'−',.221,.232,positive?-.291:.291,-.082,.01,positive?'#9a1d20':'#112143');
   ports[id]=q;
 }
 // Seal the real gap between the printed scale and the face glass. A
 // shared rounded extrusion also gives the inner lip a shadow at oblique angles.
 function bezelPath(path,x,y,r){
   path.moveTo(-x+r,-y);
   path.lineTo(x-r,-y);path.quadraticCurveTo(x,-y,x,-y+r);
   path.lineTo(x,y-r);path.quadraticCurveTo(x,y,x-r,y);
   path.lineTo(-x+r,y);path.quadraticCurveTo(-x,y,-x,y-r);
   path.lineTo(-x,-y+r);path.quadraticCurveTo(-x,-y,-x+r,-y);
   return path;
 }
 const casing=bezelPath(new T.Shape(),1.509,1.05,.073);
 casing.holes.push(bezelPath(new T.Path(),1.472,1.015,.044));
 const bezel=new T.ExtrudeGeometry(casing,{depth:.205,curveSegments:7,
   bevelThickness:.007,bevelSize:.007,bevelSegments:3});
 function instrument(x,unit,max,step,name,id){
   const q=group(bench,x,.37,-1.935);
   occlusion(q,0,.006,0,3.38,3.16,.65);
   box(q,black,3.34,.17,3.12,0,.12,.005,.067);
   box(q,blue,3.38,.38,3.12,0,.32,0,.111);
   box(q,cream,3.231,.112,1.15,0,.509,.92,.052);
   const ft=flat(q,0,.57,.954);
   jack(ft,id+'P',-.949,-.035,true);jack(ft,id+'N',.949,-.035,false);
   label(ft,name,1.47,.262,0,.22,.004);
   label(ft,'DC   /   '+max+' '+unit,1.12,.18,0,-.216,.004,'#30405a',600,unit+'Range');
   for(let j of [-1,1])screw(ft,j*1.453,.342,0);
   box(q,blue,3.075,1.663,.59,0,1.241,-1.219,.108);
   box(q,blue,3.075,.807,.834,0,.864,-1.023,.099);
   const f=group(q,0,1.546,-.406);f.rotation.x=-.49;
   box(f,border,3.21,2.315,.72,0,0,-.28,.127);
   box(f,blue,3.247,2.37,.337,0,0,-.064,.119);
   box(f,steel,3.114,2.203,.123,0,0,.107,.058);
   box(f,ink,3.035,2.118,.09,0,0,.156,.044);
   box(f,cream,2.962,2.043,.055,0,0,.198,.027);
   mesh(f,bezel,ink,0,0,.192);
   for(const u of [-1,1])for(const v of [-1,1])screw(f,u*1.393,v*.925,.235);
   const nt=max/step;
   const scale=paper(f,2.765,1.844,0,0,.23,(c,w,h,range)=>{
     c.save();c.scale(w/2.765,h/1.844);c.translate(1.3825,1.561);
     c.lineWidth=.011;
     for(let i=0;i<=nt;i++){
       c.save();const t=i/nt*1.957-0.9785;
       c.rotate(t);
       const thick=i%(nt/6)===0;
       c.lineWidth=thick?.022:.0096;
       c.strokeStyle=i>nt*.9?'#ad2729':'#11213b';c.beginPath();c.moveTo(0,-1.102);c.lineTo(0,thick?-1.255:-1.19);c.stroke();
       if(thick){
         c.translate(0,-1.387);c.rotate(-t);
         c.fillStyle='#132342';c.textAlign='center';c.textBaseline='middle';c.font='700 .169px "Be Vietnam Pro"';
         c.fillText(valueFormat.format(i*(range||max)/nt),0,0);
       }c.restore()
     }
     c.strokeStyle='#182542';c.beginPath();c.arc(0,0,1.102,-Math.PI/2-.979,-Math.PI/2+.979);c.stroke();
     c.strokeStyle='#bb3332';c.lineWidth=.013;c.beginPath();c.arc(0,0,.984,-Math.PI/2-.979,-Math.PI/2+.979);c.stroke();c.restore()
   },1536);
   label(f,unit,.67,.46,-.962,-.463,.235,'#0d2148',700);
   label(f,'Quanh Lab',.953,.171,.882,-.591,.235,'#2344bc');
   label(f,'DC',.50,.157,-.959,-.748,.234,'#2f4057');
   label(f,'QL   /   0'+(unit==='V'?1:2),.747,.146,.879,-.79,.234,'#2f4057',600);
   const ptr=group(f,0,-.64,.267);
   box(ptr,ink,.023,1.26,.014,0,.611,0,.005,false);
   box(ptr,red,.029,.403,.016,0,1.057,.001,.004,false);
   cyl(f,ink,.172,.055,0,-.64,.298,'z',64);
   turned(f,aluminium,'pivot',[[0,-.018],[.128,-.018],[.136,-.012],[.136,.009],
     [.121,.02],[.098,.02],[.09,.016],[.084,.008],[0,.008]],0,-.64,.335,64);
   turned(f,brass,'zero',[[0,-.017],[.075,-.017],[.075,.002],[.067,.009],[0,.009]],0,-.64,.364);
   box(f,ink,.096,.013,.004,0,-.64,.373,0,false).rotation.z=.17;
   // Recess shadow and a restrained reflection of the side window. A
   // single static alpha layer keeps the live needle and divisions clear.
   paper(f,2.951,2.037,0,0,.4,(c,w,h)=>{
     const shade=(gradient,stops)=>{
       for(const [pos,tone] of stops)gradient.addColorStop(pos,tone);
       c.fillStyle=gradient;
       c.fillRect(0,0,w,h);
     };
     shade(c.createLinearGradient(0,0,0,h),[[0,'#05142b5a'],[.02,'#12244320'],
       [.08,'#12244300'],[.95,'#12244300'],[1,'#142b4532']]);
     shade(c.createLinearGradient(0,0,w,0),[[0,'#121d3935'],[.035,'#101d3000'],
       [.956,'#121d3900'],[1,'#1123444f']]);
     shade(c.createLinearGradient(0,0,w,h*.75),[[0,'#ffffff64'],[.135,'#ffffff26'],
       [.14,'#ffffff04'],[.16,'#ffffff04'],[.165,'#ffffff20'],[.292,'#ffffff0e'],
       [.298,'#ffffff00'],[.84,'#ffffff00'],[1,'#bddaff35']]);
   },768);
   const alarm=label(f,'',1.27,.205,0,-.14,.244,'#a62d27',700,unit+'Alarm');
   alarm.visible=false;
   views[unit]=f;
   register(f,{id:'face:'+id,focusObject:f,up(_point,{moved}){if(!moved)focus?.(f);}});
   const needle={ptr,goal:.9785,range:max,set(value,range,warning){
     if (range!==needle.range) {
       scale.redraw(range);
       needle.range=range;
       dynamicLabels.get(unit+'Range')('DC   /   '+range+' '+unit);
     }
     const idle=!Number.isFinite(value)&&!warning;
     alarm.visible=Boolean(warning)||idle;
     if(alarm.visible) dynamicLabels.get(unit+'Alarm')(warning||t(['Chờ đo','Waiting']));
     ptr.visible=!warning;
     needle.goal=.9785-1.957*T.MathUtils.clamp((value||0)/range,0,1);
     if (!ptr.visible || reducedMotion.matches) ptr.rotation.z=needle.goal;
   }};
   ptr.rotation.z=needle.goal;
   needles.push(needle);
 }
 instrument(-3.657,'V',12,.2,t(['Vôn kế','Voltmeter']),'voltmeter');
 instrument(3.657,'A',3,.1,t(['Ampe kế','Ammeter']),'ammeter');
 const ps=group(bench,0,.376,-2.336);occlusion(ps,0,.006,0,3.2,2.467,.71);
 box(ps,black,3.04,.122,2.43,0,.067,0,.052);
 box(ps,blue,3.125,.355,2.15,0,.249,-.073,.086);box(ps,blue,3.121,1.141,.674,0,.685,-.843,.111);
 const supply=group(ps,0,1.086,.047);supply.rotation.x=-.978;
 box(supply,border,3.111,2.49,.304,0,0,-.098,.113);
 box(supply,cream,2.98,2.36,.133,0,0,.03,.059);
 const panel=group(supply,0,0,.10);
 for(let x of [-1.32,1.32])for(let y of [-1.01,1.01])screw(panel,x,y,0);
 label(panel,t(['Nguồn một chiều','DC supply']),2.54,.293,0,.879,.012);
 box(panel,ink,1.538,.817,.097,-.478,.205,.047,.047);
 const screen=paper(panel,1.419,.699,-.48,.205,.099,(c,w,h,str)=>{
   c.fillStyle='#102735';c.fillRect(0,0,w,h);c.fillStyle='#a6ffe2';c.font='700 '+(h*.72)+'px "Be Vietnam Pro"';c.textAlign='center';c.textBaseline='middle';const text=str+' V';const size=h*.72*Math.min(1,.92*w/c.measureText(text).width);c.font='700 '+size+'px "Be Vietnam Pro"';c.fillText(text,w*.5,h*.505);
 },768);
 const dial=group(panel,.77,.196,.019);
 cyl(dial,black,.367,.047,0,0,.027,'z',72);
 turned(dial,steel,'knob',[[0,.042],[.304,.042],[.328,.064],[.331,.083],
   [.331,.251],[.327,.271],[.314,.287],[.298,.296],[.289,.291],[0,.291]],0,0,0,96);
 for(let j=0;j<48;j++){
   const a=j*2*PI/48;
   box(dial,slate,.016,.014,.163,Math.sin(a)*.33,Math.cos(a)*.33,.167,0,false).rotation.z=-a;
 }
 turned(dial,slate,'cap',[[0,.286],[.288,.286],[.29,.299],[.278,.314],
   [.264,.319],[.227,.319],[.221,.315],[.214,.319],[0,.319]],0,0,0,96);
 box(dial,gold,.055,.196,.012,0,.165,.326,.005);
 for(let j=-4;j<=4;j++){const a=j*.424;box(panel,ink,.016,.053,.009,.77+Math.sin(a)*.431,.196+Math.cos(a)*.431,.012,0,false).rotation.z=-a}
 jack(panel,'sourceN',-.887,-.691,false);jack(panel,'sourceP',.887,-.691,true);
 label(panel,'DC',.54,.22,0,-.684,.009);
 const tile=group(bench,0,.381,1.726);
 occlusion(tile,0,.007,0,6.54,3.72,.72);
 box(tile,border,6.445,.22,3.816,0,.122,0,.081);
 box(tile,blue,6.487,.121,3.843,0,.224,0,.053);
 box(tile,cream,6.318,.081,3.681,0,.316,0,.039);
 const pcb=flat(tile,0,.36,0);
 for(let x of [-2.975,2.975])for(let y of [-1.662,1.662])screw(pcb,x,y,0);
 const line=(x1,y1,x2,y2)=>box(pcb,blue,Math.abs(x2-x1)+.045,Math.abs(y2-y1)+.045,.005,(x1+x2)/2,(y1+y2)/2,.004,0,false);
 for(let sign of [-1,1]){
   let x=sign*2.693;
   line(x,-1.104,x,1.386);line(x,1.386,sign*1.94,1.386);line(x,-1.104,sign<0?-1.66:1.874,-1.104);
   jack(pcb,sign<0?'resistorP':'resistorN',sign*1.94,1.386,sign<0);
   jack(pcb,sign<0?'senseP':'senseN',x,.731,sign<0);
 }
 label(pcb,t(['Định luật Ohm',"Ohm's law"]),3.11,.386,0,1.407,.013,'#173889');
 line(-2.693,.175,-.744,.175);line(.744,.175,2.693,.175);
 for(let x of [-.744,.744])line(x,-.171,x,.52);
 function resistor(n,r,x,y,w){
   const a=group(pcb,x,y,.01);
   cyl(a,steel,.032,w+.014,0,0,.122,'x',16);
   for(let side of [-1,1]){
     cyl(a,side===-1?red:ink,.108,.179,side*w/2,0,.107);
     cyl(a,brass,.056,.025,side*w/2,0,.206);
     cyl(a,black,.027,.012,side*w/2,0,.223);
   }
   box(a,mat(0xf6f2e6,.41),w-.395,.405,.253,0,0,.162,.04);
   for(let side of [-1,1])box(a,steel,.056,.415,.259,side*(w/2-.227),0,.162,.017);
   label(a,'R'+n+'  '+r+' Ω',w-.457,.204,0,0,.298,'#16253f',700,'r'+n);
 }
 resistor(1,10,0,.52,1.488);resistor(2,10,0,-.171,1.488);
 resistor(3,5,-.588,-1.104,1.488);resistor(4,5,1.129,-1.104,1.488);
 line(-1.706,-1.104,-1.332,-1.104);line(.156,-1.104,.385,-1.104);line(1.873,-1.104,1.98,-1.104);
 function toggle(x,y,id){
   const base=group(pcb,x,y,.016);box(base,ink,.699,.482,.119,0,0,.079,.049);
   const rocker=group(base,0,0,.17);box(rocker,gold,.599,.38,.141,0,0,0,.061);
   label(rocker,'O',.13,.154,-.148,0,.076);label(rocker,'I',.13,.154,.148,0,.076);
   label(base,id,.541,.242,0,-.427,0);
   const lamp=mat(0x019b76,.34);cyl(base,ink,.082,.041,.432,.152,.029);cyl(base,lamp,.065,.034,.432,.152,.062);
   toggles.push({base,rocker,lamp});
 }
 toggle(-2.011,.175,'K1');toggle(-2.011,-1.104,'K2');
 label(pcb,t(['Song song','Parallel']),1.69,.213,1.64,.561,.01,'#243a5e',600);
 label(pcb,t(['Nối tiếp','Series']),1.48,.212,1.579,-.494,.01,'#243a5e',600);
 label(deck,'Quanh Lab',1.892,.399,4.336,-2.812,.01,'#2344bc');
 label(deck,t(['VẬT LÍ   /   ĐIỆN','PHYSICS   /   DC']),1.814,.173,4.334,-3.148,.01,'#30405a',600);

 views.board=tile;
 tag(screen.q,()=>t(['Nguồn DC','DC supply'])+' · '+values.source,{priority:3});
 tag(views.A,()=>t(['Ampe kế','Ammeter'])+' · '+values.A,{priority:2});
 tag(views.V,()=>t(['Vôn kế','Voltmeter'])+' · '+values.V,{priority:2});
 tag(tile,()=>t(['Điện trở','Resistance'])+' · '+values.R,{priority:1});

 const leads=buildLeads({THREE:T,bench,deck,ports,register,requestRender,apparatus,getState,dispatch,project,
   mat,group,cyl,ring,label,mesh,box,brass,ink});
 for (const [i,{base}] of toggles.entries()) {
   register(base,{id:i?'switch':'switch-k1',focusObject:tile,up(_point,{moved}){
     if (!moved) dispatch({type:'switch',key:i?'k2':'k1'});
   }});
 }

 // Preview a turn of the knob locally. On release, save just one undoable action.
 let turn=null, shownSupply;
 function showSupply(value) {
   if (shownSupply===value) return;
   shownSupply=value;
   values.source=compact(value,'V');
   screen.redraw(valueFormat.format(value));
   dial.rotation.z=(6-value)*.28;
   requestRender();
 }
 register(dial,{
   id:'supply-knob', staticShadow:true, focusObject:supply,
   down(point) {turn={x:point.x,y:point.y,value:getState().supplyV};},
   move(point) {
     if (!turn) return;
     const offset=(point.x-turn.x+point.y-turn.y)*2;
     showSupply(T.MathUtils.clamp(Math.round((turn.value+offset)*10)/10,0,12));
   },
   up(_point,{moved}) {
     const value=moved?shownSupply:getState().supplyV===6?9:6;
     turn=null;
     if(value!==getState().supplyV) dispatch({type:'set',key:'supplyV',value});
     showSupply(getState().supplyV);
   },
   cancel(){ turn=null;showSupply(getState().supplyV); }
 });

 let previousTime=0;
 function paint(state) {
   const reading=observeCircuit(state), load=circuitLoad(state);
   if (!turn) showSupply(state.supplyV);
   const overload=reading.status==='overload';
   const polarity=t(['Ngược cực','Reversed']);
   needles[0].set(reading.voltage,12,reading.voltage<0?polarity:'');
   needles[1].set(reading.current,load.rangeA,overload?t(['Quá thang','Overload']):reading.current<0?polarity:'');
   values.A=overload?t(['Quá thang','Overload']):compact(reading.current,'A');
   values.V=compact(reading.voltage,'V');
   values.R=Number.isFinite(load.resistance)?compact(load.resistance,'Ω'):'∞ Ω';
   for (const n of [3,4]) dynamicLabels.get('r'+n)('R'+n+'  '+compact(load['r'+n],'Ω'));
   const fault=reading.status==='short'||overload;
   toggles.forEach(({rocker,lamp},i)=>{
     const on=i?load.k2:load.k1;
     rocker.rotation.y=on?.24:-.24;
     lamp.color.setHex(on?(fault?0xe34134:0x0fb784):0x465063);
     lamp.emissive.setHex(on?(fault?0x9d211d:0x05925e):0x000000);
   });
   leads.paint(state);
   previousTime=labTime.performance.now();
 }
 function frame(){
   leads.frame();
   const now=labTime.performance.now(),dt=Math.max(0,now-previousTime);
   previousTime=now;
   let moving=false;
   for (const {ptr,goal} of needles) {
     const delta=goal-ptr.rotation.z;
     if(Math.abs(delta)<.001) ptr.rotation.z=goal;
     else {
       ptr.rotation.z+=delta*(1-Math.exp(-dt/67));
       moving=true;
     }
   }
   return moving;
 }
 batchHardware(bench);
 let room,lifted;
 const backdrop=motionLayer(T);
 // Keep the connector tray clear. In portrait the screen sits in front
 // of the source instead of shrinking both meters into the left half.
 const layout={...view,plotWidth:folded?7.9:6.28,
   plotTarget:folded?[0,1.08,2.79]:[3.38,1.22,.26],
   plotDirection:folded?[0,.84,1]:[0,.53,1]};
 return {paint,frame,views,view:layout,staticShadow:true,
   placeDisplay(T,scene,graph,topY){
     return makeChartDisplay(T,scene,graph,{x:folded?0:9.08,y:topY,
       z:folded?6.44:1.12,tilt:folded?1.26:.65});
   },
   mountRoom(scene,scenery){
     room=mountClassroom(T,scene,scenery,false,locale==='en-US',{
       theme:'electric',scale:folded?.64:.69,x:folded?0:3.35,
       table:{width:folded?26:30,depth:folded?22:14,z:folded?3.45:0,pad:false}
     });
   },
   beforeRender(camera){room.beforeRender(camera);},
   renderScene(renderer,scene,camera,fitted){
     // While held by its plug, the lead is above the front panel. Rebuild
     // the complete depth buffer whenever it is seated or the camera moves.
     const next=fitted?leads.lifted:null;
     if(next!==lifted){lifted=next;renderer.shadowMap.needsUpdate=true;}
     backdrop.draw(renderer,scene,camera,lifted);
   },
   invalidateFrame:backdrop.invalidate,
   stageSelector:'.ohm-bench',clearSelection:leads.clearSelection,
   destroy(){backdrop.dispose();room?.dispose();leads.destroy();for (const part of instances)part.dispose();}
 };
}
