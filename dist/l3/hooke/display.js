import {instrument} from '../pendulum-lab-panel.js?v=167';

const pi=Math.PI;
const angle=f=>(-128+256*f/8)*pi/180;

export function displays(T,renderer,root,rig,en){
  const {k,stand,blue,brass,screw,turn}=rig;
  const {group,wire,box,cyl,ring,chrome,navy,flat,paint:finish,mesh,dark,silver}=k;
  const gauge=group(stand,-4.55,5.88,.35);
  box(stand,blue,-4.085,5.88,.12,.505,.522,.452,.079);
  cyl(stand,chrome,-4.39,5.88,.14,.132,.674,'x');
  turn(gauge,blue,0,0,0,[[0,-.24],[.886,-.24],[.963,-.224],[1.011,-.16],[1.027,-.097],[1.027,.079],[1.017,.143],[.987,.19],[.93,.205],[0,.205]],96).rotation.x=pi/2;
  ring(gauge,chrome,0,0,.197,.947,.055,true);
  ring(gauge,dark,0,0,.222,.886,.023,true);
  // A machined lip casts a thin inner band over the printed scale.
  turn(gauge,chrome,0,0,0,[[.978,.121],[1.006,.148],[1.006,.2],[.978,.242],[.935,.255],[.911,.239],[.893,.22]],128).rotation.x=pi/2;
  const card=document.createElement('canvas');
  card.width=card.height=1536;
  const g=card.getContext('2d');
  const ceramic=g.createRadialGradient(720,800,335,768,768,770);
  ceramic.addColorStop(0,'#ffffff');ceramic.addColorStop(.78,'#fffef5');
  ceramic.addColorStop(.94,'#e5e8e6');ceramic.addColorStop(1,'#8594a2');
  g.fillStyle=ceramic;g.fillRect(0,0,1536,1536);
  g.translate(768,768);
  function arc(r,start,end,color,w){
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();
    g.arc(0,0,r,angle(start)-pi/2,angle(end)-pi/2);g.stroke();
  }
  arc(638,0,8,'#233d5c',7);
  arc(693,0,4.08,'#007eb0',35);arc(693,4.08,8,'#f36b3c',35);
  for(let i=0;i<=80;i++){
    const a=angle(i/10),major=i%10===0;
    g.save();g.rotate(a);g.fillStyle='#0c2d52';
    g.fillRect(major?-7:-3,-643,major?14:6,major?97:i%5?41:70);
    g.restore();
    if(major)k.text(g,String(i/10),Math.sin(a)*450,-Math.cos(a)*450,116,'#102948',129);
  }
  k.text(g,'N',0,-225,173,'#174e8a',222);
  k.text(g,en?'LOAD':'TẢI TRỌNG',0,228,85,'#103768',520);
  k.text(g,'QUANH LAB',0,405,51,'#415a74',360);
  k.text(g,en?'0.1 N':'0,1 N',0,566,82,'#415a74',330);
  for(const x of [-129,129]){
    g.fillStyle='#32537c';g.fillRect(x-30,492,60,5);
  }
  const map=new T.CanvasTexture(card);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  mesh(gauge,new T.CircleGeometry(.884,100),flat(0xffffff,{map}),0,0,.225,false);
  const needle=group(gauge,0,0,.263);
  const shape=new T.Shape();
  shape.moveTo(-.045,-.218);shape.lineTo(.045,-.218);shape.lineTo(.008,.754);shape.lineTo(-.008,.754);shape.closePath();
  mesh(needle,new T.ExtrudeGeometry(shape,{depth:.01,bevelEnabled:false}),flat(0xe23718),0,0,0,false);
  cyl(gauge,navy,0,0,.302,.125,.072,'z');
  cyl(gauge,brass,0,0,.351,.092,.059,'z');
  screw(gauge,0,0,.379);
  const glass=finish(0xe2fbff,.56,.10,{opacity:.115,transparent:true,depthWrite:false});
  rig.polished.push(glass);
  const lens=mesh(gauge,new T.SphereGeometry(.899,72,32,0,pi*2,0,pi/2),glass,0,0,.266,false);
  lens.rotation.x=pi/2;lens.scale.y=.206;
  ring(gauge,chrome,0,0,.244,.909,.025,true);
  for(let i=0;i<4;i++){
    const a=pi*i/2+pi/4;
    const head=group(gauge,.959*Math.sin(a),.959*Math.cos(a),.249);
    head.scale.setScalar(.56);screw(head,0,0,0);
  }

  // Use the same instrument housing as the pendulum bench. Its feet rest on
  // the worktop behind the removable mass set.
  const monitor=group(root,3.33,0,-1.18);
  const screen=instrument(renderer,monitor,en);
  const body=monitor.children[0];
  body.position.set(0,0,0);
  body.rotation.y=-.086;
  body.scale.setScalar(.59);
  k.shadow(monitor,0,0,7.64,3.21);
  // Shielded cable with a strain relief, lock ring and a plug on the reader.
  for(const [x,y,z] of [[-4.53,5.88,.09],[1.64,.33,-1.94]]){
    cyl(stand,chrome,x,y,z,.113,.172,'z');
    cyl(stand,navy,x,y,z-.135,.073,.163,'z');
    for(let i=0;i<4;i++)ring(stand,dark,x,y,z-.086-.035*i,.073,.012,true);
  }
  wire(stand,navy,[[-4.53,5.88,.13],[-4.54,5.81,-.29],[-4.26,5.51,-.33],
    [-4.15,4.97,-.23],[-4.15,1.64,-.23],[-4.12,.881,-.41],[-3.965,.66,-1.54],
    [-3.25,.095,-2.02],[-.46,.055,-2.28],[1.58,.086,-2.4],[1.64,.33,-2.135]],.039,100);
  for(const y of [1.39,4.47]){
    cyl(stand,blue,-4.085,y,.076,.222,.115);
    cyl(stand,blue,-4.15,y,-.22,.071,.115);
    box(stand,blue,-4.15,y,-.14,.13,.105,.232);
  }
  let last='';
  function paint(s,o,rows,plot,wide,busy){
    const sig=[s.springInstalled,s.zeroMm,o.forceN,o.status,plot,wide,busy,...rows.map(r=>r.extensionM+'/'+r.forceN)].join('|');
    if(sig===last)return;
    last=sig;
    screen.update((g,W,H)=>{
      const text=(s,x,y,size,col,align='left',limit=W)=>{
        g.textAlign=align;g.fillStyle=col;g.textBaseline='middle';
        g.font='700 '+size+'px "Be Vietnam Pro",Arial,sans-serif';
        g.fillText(s,x,y,limit);
      };
      const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
      const ink='#102e56',blue='#0953bf',teal='#007965',amber='#cb470a';
      const fmt=(n,d)=>n.toFixed(d).replace('.',en?'.':',');
      const ok=o.status==='ready'&&!busy;
      const status=busy?(en?'Settling…':'Đang lắp…'):{
        missing:en?'Fit spring':'Lắp lò xo',align:en?'Set zero':'Căn vạch 0',
        misaligned:en?'Unload':'Hạ tải, căn 0',empty:en?'Add mass':'Treo quả cân',
        ready:Math.round(o.addedMassKg*1000)+' g',overload:en?'Overload':'Quá tải'
      }[o.status];
      rect(0,0,W,H,'#f4faff');rect(0,0,W,168,ink);
      text(en?'HOOKE’S LAW':'ĐỊNH LUẬT HOOKE',67,88,81,'white','left',1112);
      text(status,W-60,88,79,o.status==='overload'?'#ffb582':'#67ffe4','right',484);
      if(plot){
        const x0=155,x1=W-110,y0=744,y1=298;
        const xMax=wide?24:16,yMax=wide?6:4;
        const x=v=>x0+(x1-x0)*v/xMax,y=f=>y0-(y0-y1)*f/yMax;
        text('F (N)',51,224,62,ink);
        text((en?'Recorded':'Đã ghi')+'  '+rows.length,W-74,221,52,teal,'right');
        for(let i=0;i<=4;i++){
          const a=xMax*i/4,b=yMax*i/4;
          rect(x0,y(b)-2,x1-x0,4,'#b9d2e9');rect(x(a)-2,y1,4,y0-y1,'#b9d2e9');
          text(String(a),x(a),793,57,ink,'center');
          if(i)text(fmt(b,b%1?1:0),x0-35,y(b)+2,50,ink,'right');
        }
        rect(x0-4,y1,7,y0-y1,ink);rect(x0,y0,x1-x0,6,ink);
        // Center the axis caption under the tick labels so the rightmost
        // value remains readable at both normal and close-up views.
        text('Δℓ (cm)',(x0+x1)/2,855,58,ink,'center',322);
        // The graph is a record of measurements, separate from the live footer.
        const pts=rows.filter(v=>Number.isFinite(v.extensionM)&&Number.isFinite(v.forceN)).slice().sort((a,b)=>a.extensionM-b.extensionM);
        if(pts.length>1){
          g.strokeStyle=blue;g.lineWidth=11;g.beginPath();
          for(const p of pts)g.lineTo(x(100*p.extensionM),y(p.forceN));
          g.stroke();
        }
        for(const p of pts){
          g.fillStyle=teal;g.beginPath();g.arc(x(100*p.extensionM),y(p.forceN),20,0,2*pi);g.fill();
        }
      }else{
        text('F = k Δℓ',W/2,439,197,blue,'center');
        text('k = 24 N/m',W/2,707,100,ink,'center');
      }
      rect(0,895,W,155,'#deefff');
      text('F = '+(s.springInstalled&&!busy?fmt(o.forceN,4):'—')+' N',68,974,78,blue);
      text('Δℓ = '+(ok||o.status==='empty'&&!busy?fmt(o.rulerMm/10,1):'—')+' cm',W-67,974,79,amber,'right');
    });
  }
  return {gauge,monitor,screen,paint,point(force){needle.rotation.z=-angle(force);}};
}

