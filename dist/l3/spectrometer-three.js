import {laboratory,flexibleLead} from './precision-bench.js?v=193';
import {line,drawText} from './precision-display.js?v=193';
import {mountPad,switchKey,stand,refreshEvery} from './measurement-three.js?v=194';
import {go,running,complete} from './measurement-practice.js?v=194';
import {spectrum,gases,reading} from './spectrometer-practice.js?v=194';

const pi=Math.PI;
// Display colours for orientation only. Line positions come from the sampled CCD.
const colours=[[380,'#7028c9'],[422,'#6733fa'],[455,'#246aff'],[486,'#00a5d2'],[510,'#00ad88'],
  [543,'#00a83e'],[572,'#d4ba04'],[588,'#f39a00'],[613,'#ff6716'],[656,'#ea2234'],[710,'#c21f43'],[760,'#911a45']];
export function mountBench3D(api){return laboratory(api,create);}
function create({T,V,k,root,views,part,adjust,button,screen,apparatus,clamp,fmt,str,folded,heldPart,send}){
  const {box,group,cyl,ring,turn,panel,label,top,hit,chassis,screw,knurl,
    red,blueSteel,satin,chrome,rubber,brass,cream,enamel,jade,signal}=k;
  const x=folded?-3.484:-4.588,z=-1.126,w=folded?10.5:14.329;
  const source=chassis(root,x,z,folded?3.214:4.436,3.012,str('ĐÈN PHỔ    •    ỐNG KHÍ','EMISSION SOURCE'));
  const power=group(source,0,.463,0);
  power.scale.x=folded?.809:1;
  box(power,enamel,0,.898,0,3.781,1.783,2.511,.151);
  box(power,satin,0,.873,1.204,3.702,1.683,.216,.106);
  box(power,cream,0,.877,1.311,3.588,1.572,.088,.044);
  for(const i of [-1,1]){
    for(const j of [-1,1])screw(power,1.637*i,.872+j*.641,1.36,false,.78);
    k.vents(power,i*1.891,.897,-.913,15);
  }
  label(power,0,1.387,1.364,2.887,.242,str('NGUỒN PHÓNG ĐIỆN','TUBE POWER SUPPLY'),null,k.ink,.86);
  const element=k.screen(power,-.554,.81,1.371,1.665,.623,'#e6fcff','#18526b');
  const powerLed=k.led(power,-.58,.324,1.358,.063);
  button(switchKey(k,power,.951,.827,1.366,1.027,.619,str('ĐÈN','LAMP')),'power',()=>({type:'lamp'}),power);
  // Ceramic sockets and insulated baffle leave a window at the capillary.
  const tower=group(root,x,0,z);
  box(tower,enamel,0,5.243,-.777,1.884,6.332,.429,.201);
  box(tower,satin,0,5.235,-.562,1.751,6.118,.119,.056);
  box(tower,k.paint(0x225575,.12,.45),0,5.267,-.477,1.568,5.95,.094,.044);
  const backlight=k.flat(0xffffff,{transparent:true,opacity:.24,depthWrite:false});
  const stripe=box(tower,backlight,0,5.26,-.421,.296,5.216,.021,.01);
  for(const i of [-1,1]){
    cyl(tower,chrome,i*.865,5.136,-.603,.064,5.613);
    for(const j of [-1,1])screw(tower,i*.663,5.247+j*2.459,-.397,false,.69);
  }
  for(const j of [-1,1]){
    const socket=group(tower,0,5.256+2.754*j,0);
    socket.rotation.z=j===1?pi:0;
    box(socket,enamel,0,0,-.102,1.914,.632,1.423,.144);
    box(socket,chrome,0,.202,.035,1.72,.213,1.257,.081);
    cyl(socket,cream,0,.334,.031,.459,.377);
    for(let i=0;i<3;i++)ring(socket,cream,0,.289+i*.102,.031,.459,.061);
    ring(socket,brass,0,.539,.031,.308,.044);
    cyl(socket,blueSteel,0,.541,.031,.266,.023);
    for(const i of [-1,1])screw(socket,.775*i,0,.612,false,.736);
  }
  const name=k.dataLabel(tower,0,8.016,.621,1.217,.412,'#1b6696','white');
  const tray=chassis(root,0,2.874,w,2.642,str('SPECTRA    •    QUANG HỌC','SPECTRA    •    OPTICS'),jade);
  const tubeHome=[folded?-2.795:-4.242,1.066,2.39];
  const hX=folded?2.607:3.805;
  const dockX=folded?2.315:3.291,dockZ=-.457,scale=folded?.82:1;
  const cradle=chassis(root,dockX,dockZ,5.997*scale,2.821,str('THU NHẬN    •    CCD','ACQUISITION    •    CCD'));
  for(const side of [-1,1]){
    const base=group(tray,tubeHome[0]+side*1.496,.464,tubeHome[2]-tray.position.z);
    box(base,blueSteel,0,.191,0,.327,.379,1.032,.079);
    for(const sign of [-1,1])box(base,rubber,0,.392,.359*sign,.357,.185,.17,.052);
  }
  top(tray,tubeHome[0],.469,.601,3.6,.33,str('1    Ống phóng điện','1    Discharge tube'),null,k.ink,.79);
  const lamp=group(root);
  const glass=k.glass.clone();glass.opacity=.315;
  const half=[[.099,0],[.099,.862],[.122,.966],[.222,1.041],[.281,1.154],[.281,1.79],[.25,1.86],[.22,1.93]];
  const profile=[...half.slice(1).reverse().map(([r,y])=>[r,-y]),...half];
  turn(lamp,glass,0,0,0,profile).renderOrder=6;
  const discharge=k.flat(0xff73a8);
  const plasma=turn(lamp,discharge,0,0,0,profile.map(([r,y])=>[r*.744,y]));
  const haloMat=k.flat(0xff7ea1,{transparent:true,opacity:.24,depthWrite:false});
  const halo=cyl(lamp,haloMat,0,0,0,.179,2.251);
  const shine=cyl(lamp,k.flat(0xfff9ef),0,0,.038,.028,1.832);
  for(const sign of [-1,1]){
    cyl(lamp,chrome,0,sign*1.989,0,.23,.26);
    cyl(lamp,brass,0,sign*2.154,0,.15,.137);
    cyl(lamp,blueSteel,0,sign*1.744,0,.096,.331);
    ring(lamp,jade,0,sign*1.91,0,.242,.033);
    for(let i=0;i<3;i++)ring(lamp,satin,0,sign*(1.99+.058*i),0,.231,.013);
    cyl(lamp,k.ice,-.191,sign*1.483,.194,.012,.606);
  }
  const tubeMount=group(tower,0,5.256,.025);
  const lampMark=group(tubeMount);
  box(lampMark,signal,0,0,-.306,.856,.953,.201,.088);
  label(lampMark,0,0,-.181,.774,.737,'1',null,'#513311',.947);
  part('lamp',lamp,tubeHome,[x,5.256,z+.031],{target:hit(lamp,0,0,0,.697,4.49,.688),
    mount:hit(tubeMount,0,0,0,.793,4.55,.69),mark:lampMark,badge:false,
    rotation:(_,fit)=>new T.Euler(0,0,fit?0:-pi/2),minY:.882,lift:2.406,delay:814,can:s=>!running(s),
    tap:()=>send({type:'lamp'})});
  views.lamp=lamp;
  const dock=mountPad(k,cradle,0,.532,0,5.117*scale,2.283);
  const spec=group(root);
  views.meter=spec;
  spec.scale.setScalar(scale);
  const meterHome=[hX,.555,2.86];
  mountPad(k,tray,hX,.534,-.014,5.065*scale,2.056*scale).visible=false;
  top(tray,hX,.467,1.138,3.994,.221,str('2    Máy quang phổ số','2    Digital spectrometer'),null,k.ink,.889);
  box(spec,blueSteel,0,.936,0,4.918,1.846,2.014,.183);
  box(spec,enamel,0,1.404,-.045,4.997,1.056,1.994,.143);
  box(spec,satin,0,.958,.975,4.854,1.734,.179,.088);
  box(spec,cream,0,.954,1.069,4.739,1.63,.076,.033);
  for(const i of [-1,1]){
    for(const j of [-1,1])screw(spec,i*2.227,.959+j*.644,1.11,false,.718);
    k.vents(spec,i*2.501,1.42,-.676,12);
  }
  const intake=group(spec,-1.76,.94,1.102);
  label(spec,-1.77,1.512,1.115,.82,.211,'SMA',null,k.ink,.85);
  cyl(intake,jade,0,0,.07,.341,.119,'z');
  cyl(intake,chrome,0,0,.16,.274,.169,'z');
  for(let i=0;i<5;i++)ring(intake,satin,0,0,.099+i*.034,.259,.019,true);
  cyl(intake,rubber,0,0,.251,.166,.029,'z');
  const digits=k.screen(spec,-.331,1.216,1.114,1.795,.573,'#0a4053','#b1ffe4');
  label(spec,-.364,1.621,1.114,1.915,.176,'CCD   •   380 – 760 nm',null,k.ink,.887);
  const gain=knurl(spec,1.604,1.12,1.124,.353,brass);
  k.graduations(spec,1.604,1.106,1.12,.487);
  const ms=k.dataLabel(spec,1.607,.5,1.115,1.242,.268,'#156595','white');
  const darkKey=switchKey(k,spec,-.854,.527,1.115,.827,.36,str('TỐI','DARK'),jade);
  const scanKey=switchKey(k,spec,.193,.527,1.115,.944,.36,str('QUÉT','SCAN'));
  const led=k.led(spec,1.027,.578,1.125);
  top(spec,0,1.944,-.124,3.021,.444,'SPECTRA    •    CCD',null,'white',.87);
  k.repeat(spec,k.unitBox,rubber,20,(o,i)=>{
    o.scale.set(.061,.012,.358);o.position.set(-1.69+.179*i,1.936,-.639);
  });
  const mask=hit(spec,0,.974,-.002,4.98,1.961,2.085);
  part('spectrometer',spec,meterHome,[dockX,.548,dockZ],{target:mask,mark:dock,mount:hit(cradle,0,.753,0,4.93*scale,1.026,2.27),
    minY:.463,delay:688,lift:1.756,tap:()=>send({type:'read'}),can:s=>!running(s)});
  button(darkKey,'dark',()=>({type:'dark'}));
  button(scanKey,'scan',go);
  const read=hit(spec,-.331,1.242,1.174,1.997,.837,.159);
  button(read,'read',()=>({type:'read'}),spec);
  adjust(gain,'integration',{can:s=>!running(s)&&!s.powered&&s.spectrometer,focusObject:spec,
    action:(p,s,o)=>({type:'integrationMs',value:clamp(s.integrationMs+Math.round((p.x-o.x)*12)*5,10,200)}),
    tap:s=>({type:'integrationMs',value:s.integrationMs>=200?10:s.integrationMs+5})});
  // Pickup and SMA plug travel together as a single fibre assembly. The
  // cable deforms continuously between the two sockets as the part moves.
  const fx=folded?-.038:-.355;
  const standX=x+1.546,standZ=z+.031;
  const holder=group(root,standX,0,standZ);
  const foot=folded?group(holder):group(holder,0,.463,0);
  if(folded){
    box(foot,blueSteel,0,.161,-.144,.647,.32,1.02,.081);
    foot.position.x=.243;
  }
  stand(k,foot,0,folded?.32:0,0,.373);
  cyl(foot,chrome,0,2.592,0,.096,5.091);
  box(foot,blueSteel,folded?-.113:0,folded?4.909:4.531,0,folded?.77:.532,.432,.523,.074);
  const support=group(holder,0,5.156,0);
  knurl(support,0,-.084,.245,.164,brass);
  const socket=group(holder,0,5.278,0);
  const guide=group(socket);
  ring(guide,signal,0,0,0,.301,.053,true).rotation.y=pi/2;
  box(guide,signal,0,-.703,.414,.462,.471,.112,.037);
  label(guide,0,-.707,.477,.437,.421,'3',null,k.ink,.9);
  const sensor=group(root);
  views.sensor=sensor;
  cyl(sensor,satin,-.161,0,0,.232,.936,'x');
  cyl(sensor,jade,.238,0,0,.202,.554,'x');
  for(let i=0;i<6;i++)cyl(sensor,i%2?blueSteel:chrome,-.731+i*.059,0,0,.313,.062,'x');
  cyl(sensor,rubber,-.774,0,0,.247,.029,'x');
  cyl(sensor,k.ice,-.797,0,0,.151,.023,'x');
  cyl(sensor,brass,.58,0,0,.152,.217,'x');
  for(let i=0;i<5;i++)cyl(sensor,rubber,.642+.052*i,0,0,.131-i*.009,.041,'x');
  const benchPoint=V(standX,5.278,standZ);
  const fibreHome=folded?[-.831,1.093,3.349]:[fx,1.075,2.366];
  if(folded)fibreHome[0]=-1.17;
  const storage=group(tray,fibreHome[0],.47,fibreHome[2]-tray.position.z);
  box(storage,jade,0,.142,0,1.653,.286,.5,.092);
  for(const i of [-1,1])box(storage,cream,i*.516,.345,0,.243,.181,.477,.046);
  label(storage,0,.152,.26,1.601,.264,str('3   Sợi quang','3   Fibre'),'#05747e','white',.907);
  const plug=group(root);
  cyl(plug,brass,0,0,.085,.161,.2,'z');
  cyl(plug,chrome,0,0,.207,.206,.252,'z');
  for(let i=0;i<5;i++)ring(plug,satin,0,0,.121+i*.042,.209,.017,true);
  cyl(plug,jade,0,0,.466,.145,.309,'z');
  for(let i=0;i<4;i++)ring(plug,rubber,0,0,.55+.055*i,.127-.012*i,.022,true);
  const cable=flexibleLead(T,root,k.coat(0xef7d08,.6),.054);
  const plugHome=V(folded?-.075:fx-.546,.756,folded?2.326:3.24);
  const a=V(),b=V(),c=V(),d=V(),e=V(),f=V();
  const plugEnd=V(dockX-1.76*scale,.548+.94*scale,dockZ+1.335*scale);
  let previous='';
  function flex(){
    const {x,y,z}=sensor.position;
    const key=x+'/'+y+'/'+z;
    if(key===previous)return;
    previous=key;
    const u=clamp((y-fibreHome[1])/(benchPoint.y-fibreHome[1]),0,1);
    plug.position.lerpVectors(plugHome,plugEnd,u);
    plug.rotation.y=-pi*.5*(1-u);
    a.set(x+.851,y,z);
    b.set(x+1.308,y-.123,z+.059);
    c.set(x+1.456,y*.548+.344,z+.771);
    d.set(plug.position.x-.983,plug.position.y-.101,plug.position.z+.932*u+(1-u)*.465);
    plug.updateMatrix();
    e.set(0,0,1.118).applyMatrix4(plug.matrix);
    f.set(0,0,.678).applyMatrix4(plug.matrix);
    cable([a,b,c,d,e,f]);
  }
  part('fibre',sensor,fibreHome,benchPoint,{target:hit(sensor,0,0,0,1.815,.737,.773),
    mark:guide,badge:false,mount:hit(socket,0,0,0,1.377,.871,.721),delay:777,lift:.685,minY:.611,can:s=>!s.powered,
    tap:()=>send({type:'fit',part:'fibre'})});
  const monitorW=folded?5.766:7.925,monitorH=folded?3.947:4.787;
  const {display,plot}=screen({x:folded?1.872:2.851,y:folded?5.004:5.341,z:-2.996,w:monitorW,h:monitorH,
    yaw:-.065,tilt:-.087,caption:'SPECTRA    •    1 nm'});
  const cursor=group(display.head);
  const X=nm=>155+(nm-380)*3.2;
  const hitWidth=monitorW*1216/1440;
  box(cursor,k.flat(0xde4928),0,.04,.232,.018,monitorH*.513,.015,.005);
  cyl(cursor,red,0,monitorH*.256,.241,.083,.038,'z');
  adjust(hit(cursor,0,.023,.253,.338,monitorH*.596,.112),'wavelength',{can:complete,focusObject:display.face,
    action:(p,s,o)=>{
      let value=clamp(Math.round(s.wavelengthNm+(p.x-o.x)*380/hitWidth),380,760);
      const nearest=spectrum(s).peaks.find(n=>Math.abs(n-value)<=2);
      return {type:'wavelengthNm',value:nearest??value};
    },tap:()=>({type:'next'})});
  const nextButton=switchKey(k,display.head,monitorW*.323,-monitorH*.5-.083,.183,1.278,.325,str('VẠCH  ›','NEXT  ›'));
  button(nextButton,'next',()=>({type:'next'}),display.face);
  const repaint=refreshEvery(75);
  function update(s,rows,force){
    const scanning=running(s),done=complete(s),acquired=done||scanning;
    const pixel=scanning?380+Math.floor(380*apparatus.progress(s)):s.wavelengthNm;
    const q=spectrum(s);
    cursor.visible=acquired&&apparatus.graph().visible;
    cursor.position.x=monitorW*(X(pixel)/1440-.5);
    if(!repaint(force))return;
    if(scanning)apparatus.updateStrip({...s,pixel});
    const intensity=q.channels[pixel-380];
    const channelLimit=scanning?pixel:done?760:379;
    const active=s.read?reading(s):null;
    digits(!s.spectrometer?'—':done&&q.clipped?str('BÃO HÒA','CLIPPED'):acquired?pixel+' nm':s.dark?'0  /  '+q.baseline:'—');
    const selected=rows.filter(r=>r.gas===s.gas&&r.integrationMs===s.integrationMs).map(r=>[r.wavelengthNm,r.intensity]);
    const status=scanning?str('Đang quét','Scanning'):done?(q.clipped?str('Bão hòa','Clipped'):gases[s.gas].symbol+'   ·   '+s.integrationMs+' ms'):
      s.powered?str('Đèn bật','Lamp on'):s.dark?str('Đã đo tối','Calibrated'):str('Chờ đo tối','Standby');
    const counts=[str('Số đếm','Counts'),acquired?String(intensity):'—'];
    const lambda=['λ',acquired?pixel+' nm':'—'];
    const energy=['ΔE',active?fmt(active.energyEv,3)+' eV':'—'];
    plot({title:str('PHỔ PHÁT XẠ','EMISSION SPECTRUM'),status,header:'#146e87',
      revision:[s.gas,s.integrationMs,channelLimit,s.dark,pixel],points:selected,
      top:[lambda,counts,energy],bottom:[lambda,counts,energy],
      custom(g){
        const lower=183,base=566,range=apparatus.graph().wide?5000:4096;
        const Y=v=>base-(base-232)*v/range;
        drawText(g,str('Số đếm sau trừ tối','Background-corrected counts'),48,lower,43,'#17467d','left',822);
        drawText(g,'FWHM   3 nm',1371,lower,43,'#117566','right',469);
        const gradient=g.createLinearGradient(X(380),0,X(760),0);
        for(const [nm,colour] of colours)gradient.addColorStop((nm-380)/380,colour);
        for(let i=0;i<=4;i++){
          const y=Y(range*i/4);
          line(g,X(380),y,X(760),y,'#cfdeed',3);
          drawText(g,''+(range*i/4),138,y,39,'#214669','right',126);
        }
        for(const nm of [380,450,530,610,690,760]){
          line(g,X(nm),227,X(nm),base,'#dae5ee',3);
          drawText(g,String(nm),X(nm),669,42);
        }
        line(g,X(380),222,X(380),base,'#597993',4);
        line(g,X(380),base,X(760),base,'#597993',4);
        drawText(g,str('Bước sóng  λ  (nm)','Wavelength  λ  (nm)'),750,725,44);
        g.fillStyle=gradient;g.fillRect(X(380),585,X(760)-X(380),12);
        g.fillStyle='#203451';g.fillRect(X(380),600,X(760)-X(380),31);
        if(!acquired)return;
        g.fillStyle=gradient;
        g.beginPath();g.moveTo(X(380),base);
        for(let nm=380;nm<=channelLimit;nm++){
          const count=q.channels[nm-380];
          g.lineTo(X(nm),Y(count));
          if(count){
            g.globalAlpha=Math.min(1,.11+Math.sqrt(count/3050));
            g.fillRect(X(nm)-1.5,600,3.63,31);
          }
        }
        g.globalAlpha=1;g.lineWidth=8;g.lineJoin='round';g.strokeStyle=gradient;g.stroke();
        g.lineTo(X(channelLimit),base);g.closePath();g.globalAlpha=.38;g.fill();g.globalAlpha=1;
        for(const [nm,n] of selected){
          g.beginPath();g.arc(X(nm),Y(n),11,0,2*pi);g.fillStyle='#057965';g.fill();g.strokeStyle='white';g.lineWidth=3;g.stroke();
        }
        if(done){
          g.beginPath();g.arc(X(pixel),Y(intensity),12,0,2*pi);g.fillStyle='#d44a23';g.fill();g.strokeStyle='white';g.lineWidth=3;g.stroke();
          if(q.peaks.includes(pixel)){
            const side=pixel>=690?-1:1;
            const left=X(pixel)+(side>0?32:-228),y=Math.max(255,Y(intensity)-47);
            g.fillStyle='#fff9ec';g.fillRect(left,y-26,196,52);
            drawText(g,pixel+' nm',left+98,y,42,'#8b381e','center',183);
          }
        }
      }
    });
  }
  return {support:source,theme:'optics',fitBounds:new T.Box3(V(-w/2-.113,.03,-3.698),V(w/2+.113,8.734,4.315)),
    view:{target:[.024,4.006,.317],position:folded?[.968,10.458,22]:[1.984,9.576,21],padding:.967},
    paint(s,rows,busy,assembling){
      const gas=gases[s.gas];
      for(const material of [discharge,haloMat,backlight])material.color.setHex(gas.colour);
      stripe.visible=plasma.visible=shine.visible=halo.visible=s.powered;
      powerLed(s.powered);led(s.dark);
      element(s.lamp?gas.symbol+'  ·  '+s.gas:'—');
      name(gas.symbol+'   /   '+s.gas);ms(s.integrationMs+' ms');
      gain.rotation.z=(105-s.integrationMs)/95*2.21;
      darkKey.visible=scanKey.visible=read.visible=s.spectrometer&&!assembling;
      if(!assembling)flex();
      update(s,rows,true);
    },
    tick(s,rows,busy){
      if(busy||heldPart()===sensor)flex();
      if(!running(s))return false;
      update(s,rows,false);return true;
    }
  };
}
