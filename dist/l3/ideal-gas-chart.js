import * as T from '../vendor/three.module.min.js';
import {RGAS} from '../physics.js?v=17';
import {range} from './ideal-gas-model.js?v=160';

const config={
  T:{axes:'p–V',field:'temperatureK',digits:1,unit:'K',label:'T'},
  V:{axes:'p–T',field:'volumeL',digits:2,unit:'L',label:'V'},
  P:{axes:'V–T',field:'pressureKPa',digits:1,unit:'kPa',label:'p'}
};

// p in kPa, V in litres and T in kelvin. A kPa·L is one joule.
// Compare the fixed quantity at the resolution stored by the notebook.
export function chartData(s,readings){
  const {lock,n}=s,def=config[lock],absolute=lock!=='T',volume=lock==='P';
  const low=absolute?200:2,high=absolute?500:10;
  const [from,to]=volume?range(s,'T'):[low,high];
  const predict=x=>volume?n*RGAS*x/s.P:absolute?n*RGAS*x/s.V:n*RGAS*s.T/x;
  const peak=Math.max(predict(from),predict(to));
  const order=10**Math.floor(Math.log10(peak/4));
  const step=volume?2:[1,1.5,2,2.5,3,4,5,6,8,10].find(v=>v*order>=peak/4)*order;
  const ceiling=volume?10:step*4;
  const fixed=Number(s[lock].toFixed(def.digits));
  const samples=readings.filter(row=>row.amountMol===n&&row[def.field]===fixed)
    .map(row=>[absolute?row.temperatureK:row.volumeL,volume?row.volumeL:row.pressureKPa]);
  const current=s.kit===5&&!s.open?[absolute?s.T:s.V,volume?s.V:s.P]:null;
  return {def,absolute,volume,low,high,from,to,predict,step,ceiling,fixed,samples,current};
}

export function makeMonitor(scene,k,en,canvas){
  const {group,box,paint,chrome,navy,blue,silver,bolt,shadow,panel,flat,mesh}=k;
  const stand=group(scene),head=group(stand),columns=[];
  const dark=paint(0x102338,.46,.24),alloy=paint(0xbacbdd,.7,.24);
  box(stand,dark,0,.096,0,6.52,.185,2.12,.08);
  box(stand,alloy,0,.214,0,6.45,.14,2.04,.067);
  box(stand,blue,0,.255,.05,6.34,.095,1.91,.047);
  shadow(stand,0,0,9.3,4.18);
  for(const x of [-2.48,2.48]){
    box(stand,navy,x,.404,0,.62,.31,.74);
    columns.push(box(stand,chrome,x,0,0,.32,1,.365));
    box(head,alloy,x,0,-.37,.65,1.7,.28);
    for(const a of [-1,1])bolt(stand,x+a*.42,.16,1.04);
  }
  box(head,navy,0,0,0,9.34,6.26,.42,.17);
  box(head,silver,0,0,.184,9.29,6.21,.14,.064);
  const bezel=box(head,dark,0,0,.245,9.22,6.16,.087,.042);
  box(head,blue,0,-3.01,.297,4.56,.048,.021);
  const back=group(head,0,0,-.209);
  back.rotation.y=Math.PI;
  box(back,alloy,0,0,.035,8.94,5.86,.109);
  box(back,navy,0,0,.096,8.75,5.68,.038);
  box(back,dark,0,0,.153,6.31,2.48,.14);
  k.label(back,0,0,.226,3.63,.56,'QUANH LAB','#14273e','white',.73);
  for(const x of [-2.48,2.48]){
    box(back,alloy,x,0,.254,.665,1.993,.091);
    for(const y of [-.74,.74])bolt(back,x,y,.321);
  }
  for(const x of [-4.18,4.18])for(const y of [-2.625,2.625])bolt(back,x,y,.147);
  for(let i=-13;i<=13;i++)box(back,dark,i*.25,2.24,.125,.123,.539,.041);
  const face=panel(head,0,0,.299,8.96,5.84,1792,1168);
  face.face.material.fog=false;
  // Keep the scale and curve on a cached texture. Move only the tracking
  // crosshair during a drag, without uploading a fresh graph every frame.
  const indicator=group(head);
  const ink=flat(0xfb5800,{fog:false}),white=flat(0xffffff,{fog:false});
  mesh(indicator,new T.CircleGeometry(.17,40),white,0,0,.324,false);
  mesh(indicator,new T.CircleGeometry(.117,40),ink,0,0,.335,false);
  const dash=flat(0xf98536,{fog:false});
  const vertical=mesh(head,new T.PlaneGeometry(.019,1),dash,0,0,.31,false);
  const horizontal=mesh(head,new T.PlaneGeometry(1,.019),dash,0,0,.31,false);

  function place(compact){
    stand.position.set(compact?0:12.22,0,compact?-4.37:-.92);
    stand.rotation.y=compact?0:-.225;
    stand.scale.setScalar(compact?1.26:1);
    head.position.y=compact?9.26:4.73;
    head.rotation.x=compact?0:-.074;
    for(const bar of columns){
      bar.scale.y=head.position.y-.4;
      bar.position.y=.4+bar.scale.y/2;
    }
    stand.updateMatrixWorld(true)
  }
  const fmt=(v,d=0)=>v.toFixed(d).replace('.',en?'.':',');
  const left=249,right=1668,top=345,bottom=965;
  let signature='',rows=[],state;
  function draw(s){
    state=s;
    const {def,absolute,volume,low,high,from,to,predict,step,ceiling,fixed,samples,current}=chartData(s,rows);
    const x=v=>left+(right-left)*(v-low)/(high-low);
    const y=v=>bottom-(bottom-top)*Math.min(v,ceiling)/ceiling;
    const ref=s.kit!==5||s.open;
    const note=ref?(en?'Prediction':'Dự đoán'):(en?'Readings':'Đã ghi')+'  '+samples.length;
    const key=[s.lock,s[s.lock],s.n,note].join('|');
    if(signature!==key){
      signature=key;
      face.update((g,W,H)=>{
        const text=(v,px,py,sz,col='#103451',align='left',weight=650)=>{
          g.fillStyle=col;g.font=weight+' '+sz+'px "Be Vietnam Pro", Arial, sans-serif';
          g.textAlign=align;g.textBaseline='middle';g.fillText(v,px,py)
        };
        function line(ax,ay,bx,by,color,width){
          g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(ax,ay);g.lineTo(bx,by);g.stroke()
        }
        g.fillStyle='#fbfdff';g.fillRect(0,0,W,H);
        g.fillStyle='#e4f1ff';g.fillRect(0,0,W,166);
        text(def.axes,53,88,104,'#0955b4','left',800);
        text(def.label+' = '+fmt(fixed,def.digits)+' '+def.unit,1736,90,79,'#0955b4','right');
        const grid='#c3d9ea',axis='#244969';
        for(let i=0;i<=(absolute?3:4);i++){
          const a=low+i*(absolute?100:2);
          line(x(a),top,x(a),bottom,grid,5);
          text(a,x(a),bottom+67,68,axis,'center')
        }
        for(let i=0;i<=(volume?5:4);i++){
          const a=i*step;
          line(left,y(a),right,y(a),grid,5);
          text(fmt(a,Number.isInteger(step)?0:1),left-30,y(a),65,axis,'right')
        }
        line(left,top,left,bottom,axis,7);line(left,bottom,right,bottom,axis,7);
        text(volume?'V (L)':'p (kPa)',69,243,71);
        text(absolute?'T (K)':'V (L)',right+28,H-56,67,axis,'right');
        text(note,66,H-56,63,'#007468');
        g.beginPath();
        for(let i=0;i<=160;i++){
          const a=from+i*(to-from)/160;
          g.lineTo(x(a),y(predict(a)))
        }
        g.lineCap='round';g.lineWidth=18;g.strokeStyle='#1262df';g.stroke();
        for(const [a,b] of samples){
          g.beginPath();g.arc(x(a),y(b),40,0,2*Math.PI);
          g.fillStyle='#fff';g.fill();g.lineWidth=13;g.strokeStyle='#00887a';g.stroke()
        }
      });
      canvas.dataset.graph=def.axes;
      canvas.dataset.samples=String(samples.length);
    }
    vertical.visible=horizontal.visible=indicator.visible=!!current;
    if(current){
      const dx=x(current[0])-left,dy=bottom-y(current[1]);
      const a=(left+dx)/200-4.48,b=2.92-(bottom-dy)/200;
      indicator.position.set(a,b,0);
      vertical.position.set(a,b-dy/400,.31);vertical.scale.y=dy/200;
      horizontal.position.set(a-dx/400,b,.31);horizontal.scale.x=dx/200;
      canvas.dataset.cursor=JSON.stringify(current)
    }else delete canvas.dataset.cursor;
  }
  function samples(next){rows=next;signature='';if(state)draw(state)}
  return {place,draw,samples,head,stand,bezel,face:face.face};
}
