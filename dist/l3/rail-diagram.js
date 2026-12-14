import {D,L,timerReading} from './rail-model.js?v=136';

// The accessible 2D view has no WebGL dependency. Distances are in CSS
// pixels except where the shared rail model supplies SI coordinates.
export function diagram(host,s,english){
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
  canvas.dataset.practiceCanvas='';
  canvas.setAttribute('aria-label',english?'Rail, ball and optical gates':'Máng đo, viên bi và hai cổng quang');
  host.append(canvas);
  const targets={},bindings=new Map(),hits=[];
  const instant=s.mode==='instant';
  const light={off:'#abbcd0',ready:'#ffbc2c',blocked:'#ff3011',clear:'#31e3b2'};
  const blue='#1361c5',red='#c3471b',ink='#173556',green='#007b61',orange='#fe831a';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const fmt=(n,d=3)=>english?n.toFixed(d):n.toFixed(d).replace('.',',');
  const project=p=>({x:p.x,y:p.y});
  let w,h,u,m,elapsed=0,gap=null,raf=0,scale,angle,endX,endY,mm,datum;
  function box(x,y,b,a,c,r=4){
    g.beginPath();g.roundRect(x,y,b,a,r);g.fillStyle=c;g.fill();
  }
  function line(x,y,X,Y,c,k=1){
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=k;g.stroke();
  }
  function dot(x,y,r,c){
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();
  }
  function text(str,x,y,size,color=ink,max=w){
    g.font='bold '+size+'px Arial, sans-serif';
    g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(str,x,y,max);
  }
  function target(id,x,y,b,a,key=id){
    targets[id]={x,y};
    hits.push({x,y,b:Math.max(b,30),a:Math.max(a,30),key});
  }
  function sphere(x,y,r,spin){
    const light=g.createLinearGradient(0,y-r,0,y+r);
    for(const [p,c] of [[0,'#698aaa'],[.32,'#fff'],[.5,'#a5c9ea'],[.52,ink],[.75,'#e6eff8'],[1,'#6383a5']])
      light.addColorStop(p,c);
    dot(x,y,r+.8,ink);dot(x,y,r,light);
    g.save();g.translate(x,y);g.rotate(spin);line(0,-r,0,r,orange,Math.max(1.7,r*.09));
    dot(-r*.37,-r*.4,r*.17,'#fff');g.restore();
  }
  function geometry(){
    angle=s.angle*Math.PI/180;
    scale=Math.min(w*.739,h*1.17);
    endX=w/2+scale*.58;endY=h*.49;
    mm=Math.min(w/155,h/66);
    datum=w/2-60*mm;
  }
  function onRail(x,y=0){
    const d=scale*(1-x);
    return {x:endX-d*Math.cos(angle)+y*Math.sin(angle),y:endY-d*Math.sin(angle)-y*Math.cos(angle)};
  }
  function graph(x,y,b,a,t){
    const v=s.graph==='v',max=v?Math.ceil((m.v0+m.a*m.end)*5)/5:1;
    box(x-3,y-3,b+6,a+6,ink,7);box(x,y,b,a,'#fff');
    target('plot',x+b/2,y+a/2,b,a);
    const left=x+2.6*u,bottom=y+a-1.75*u,dx=b-4.25*u,dy=a-4.35*u;
    const X=time=>left+dx*time/m.end,Y=value=>bottom-dy*value/max;
    text(v?'v (m/s)':'x (m)',x+3*u,y+1.03*u,u,ink);
    text('t (s)',x+b-2.25*u,y+1.03*u,u);
    for(let i=0;i<=4;i++){
      const xx=left+dx*i/4,yy=bottom-dy*i/4;
      line(xx,bottom,xx,bottom-dy,i?'#cedeed':ink);
      line(left,yy,left+dx,yy,i?'#cedeed':ink);
      if(!(i%2)){
        text(fmt(max*i/4,1),x+1.3*u,yy,u*.94);
        text(fmt(m.end*i/4,2),xx,bottom+u*.93,u*.94);
      }
    }
    if(!s.built.ball||!s.built.wa||!s.built.wb)return;
    if(s.b-s.a<6){
      text(english?'Gate gap ≥ 6 cm':'Cách nhau ≥ 6 cm',x+b/2,y+a/2,u,red,b*.9);return;
    }
    for(const [gate,c] of [[m.A,blue],[m.B,red]]){
      const xx=X(gate.start),end=X(gate.end);
      g.setLineDash([3,3]);line(xx,bottom,xx,bottom-dy,c);
      if(instant){
        g.fillStyle=c+'30';g.fillRect(xx,bottom-dy,end-xx,dy);
        line(end,bottom,end,bottom-dy,c);
      }
      g.setLineDash([]);
    }
    if(t<0)return;
    const stop=Math.min(t,m.end);
    const val=q=>v?m.v0+m.a*q:q*(m.v0+m.a*q/2);
    g.beginPath();
    for(let i=0;i<=64;i++){
      const q=i*stop/64;
      g.lineTo(X(q),Y(val(q)));
    }
    g.strokeStyle=blue;g.lineWidth=2.6;g.stroke();dot(X(stop),Y(val(stop)),4,red);
  }
  function drawRail(){
    const b=s.built,q=m.at(elapsed);
    const stand=onRail(-L),timerY=h*.784,timerW=w*.363,mid=w*.229;
    const timerH=Math.min(6*u,h*.22);
    const labelH=2.08*u,base=h*.595;
    const radius=Math.max(5,scale*D/2);
    const arm=onRail(0);
    if(b.stand){
      for(const d of [-.43,.43])line(stand.x+d*u,stand.y-1.6*u,stand.x+d*u,base,'#7790a8',.31*u);
      line(endX,endY,endX,base,'#7690a9',.4*u);
      for(const x of [stand.x,endX])box(x-2*u,base-u*.6,4*u,.62*u,blue);
    }
    target('stand',stand.x,base-u,4*u,3*u,b.stand?'slope':'kit-stand');
    targets.rail=onRail(.5);
    g.save();g.translate(arm.x,arm.y);g.rotate(angle);
    box(-L*scale,0,scale*(1+L),1.26*u,b.rail?'#1470ca':'#92b4d7',2);
    box(0,.1*u,scale,.89*u,'#eff7ff',0);
    for(let i=0;i<=100;i+=w<550?5:1){
      const x=i*scale/100;
      line(x,.1*u,x,u*(i%10?.43:.89),ink,i%10?1:1.5);
    }
    const height=s.height*scale/100;
    g.beginPath();g.moveTo(-L*scale,-height);g.quadraticCurveTo(-L*scale/2,0,0,0);
    g.strokeStyle=b.rail?'#365f84':'#9bbedb';g.lineWidth=.48*u;g.stroke();
    g.restore();
    if(b.rail){
      const x=stand.x,y=stand.y+1.44*u;
      box(x-1.53*u,y-u*.89,3.06*u,1.78*u,ink);
      text(s.angle+'°',x,y,u*1.1,'#fff');
      target('slope',x,y,3.1*u,2*u);
    }
    const ball=b.ball?onRail(q.x,radius+q.y*scale):{x:w*.915,y:h*.129};
    const gatePoints=['a','b'].map((k,i)=>{
      const close=b.a&&b.b&&Math.abs(s.a-s.b)*scale/100<2.52*u;
      const gate=b[k]?onRail(s[k]/100,radius+u*(1.99+(close&&i?2.35:0))):{x:w*(.37+i*.115),y:h*.12};
      const color=i?red:blue;
      const socket={x:mid+(i?.31:-.31)*timerW,y:timerY-timerH/2};
      targets['w'+k]=socket;
      if(b.timer)hits.push({...socket,b:32,a:32,key:'reset'});
      if(b[k]){
        const end=onRail(s[k]/100);
        line(gate.x,gate.y,end.x,end.y,color,2);
        if(b['w'+k]){
          const x=mid+timerW*(b['w'+k]===2?.31:-.31);
          const cable=onRail(s[k]/100,-u);
          g.beginPath();g.moveTo(cable.x,cable.y);g.bezierCurveTo(end.x,base+1.7*u,x,base-u,x,socket.y);
          g.strokeStyle=color;g.lineWidth=.25*u;g.stroke();
        }
      }
      return gate;
    });
    for(let i=0;i<=100;i+=20){
      const p=onRail(i/100,-1.97*u);
      box(p.x-1.03*u,p.y-.52*u,u*2.06,u*1.04,'#f2f8ff',2);
      text(String(i),p.x,p.y,u*.89);
    }
    const steel='#99acbc';
    target('timer',mid,timerY,timerW,timerH,b.timer?'reset':'kit-timer');
    box(mid-timerW/2,timerY-timerH/2,timerW,timerH,steel,7);
    box(mid-timerW*.483,timerY-timerH*.46,timerW*.966,timerH*.915,'#fffaf1',6);
    const dial=timerReading(s,m,q.t);
    const title=instant?(english?'Gate ':'Cổng ')+dial.gate:dial.gate;
    box(mid-timerW*.445,timerY-.19*timerH,timerW*.676,.54*timerH,'#220f19');
    text((dial.value===null?'– – –':fmt(dial.value))+' '+dial.unit,mid-timerW*.104,timerY+.08*timerH,
      Math.min(timerH*.42,timerW*.19),'#ff7462',timerW*.636);
    text(title,mid,timerY-timerH*.314,Math.min(u*1.19,timerH*.205),instant?(dial.gate==='A'?blue:red):ink,timerW*.46);
    dot(mid+timerW*.342,timerY+.055*timerH,.084*timerW,blue);
    text('↺',mid+timerW*.342,timerY+.055*timerH,.155*timerW,'#fff');
    for(const [id,c] of [['wa',blue],['wb',red]]){
      const p=targets[id];
      dot(p.x,p.y,u*.69,c);dot(p.x,p.y,.31*u,ink);
      dot(p.x,p.y+.962*u,.24*u,light[dial[id[1]]]);
    }
    graph(w*.478,h*.625,w*.481,h*.333,q.t);

    // Unassembled parts occupy their own shelf, separate from drop targets.
    if(!b.stand){
      box(stand.x-2*u,base-.68*u,4*u,.72*u,blue);
      for(const p of [-1,1])line(stand.x-1.5*u,base+p*.18*u,stand.x+1.6*u,base+p*.18*u,steel,2);
    }
    sphere(ball.x,ball.y,b.ball?radius:u*1.05,q.path/(D/2)+angle);
    hits.push({...ball,b:Math.max(30,2.5*radius),a:Math.max(30,2.5*radius),key:b.ball?'ball':'kit-ball'});
    targets.ball=ball;
    if(!b.ball)targets.ball=onRail(-L,height+radius);
    for(const [i,k] of ['a','b'].entries()){
      const p=gatePoints[i],c=i?red:blue;
      const wide=Math.max(2.12*u,22),key='w'+k;
      box(p.x-wide/2,p.y-labelH/2,wide,labelH,c);
      text(k.toUpperCase(),p.x,p.y,u*1.31,'white');
      target(k,p.x,p.y,wide,labelH,b[k]?k:'kit-'+k);
      if(!b[k])targets[k]=onRail(s[k]/100,radius+1.99*u);
      if(b[k]){
        dot(p.x,p.y-labelH*.49,.31*u,light[dial[k]]);
      }
      if(b[key]){
        const cable=onRail(s[k]/100,-2.57*u);
        hits.push({...cable,b:24,a:20,key});
      }else{
        const x=w*(i?.793:.645),y=h*.137;
        for(let r=0;r<3;r++){
          g.beginPath();g.ellipse(x,y-r*2,1.62*u,.62*u,0,0,2*Math.PI);
          g.strokeStyle=c;g.lineWidth=2;g.stroke();
        }
        line(x-u,y+.62*u,x-.51*u,y+u,c,3);
        hits.push({x,y,b:Math.max(30,3.4*u),a:30,key:b[k]?key:'kit-'+key});
      }
    }
  }
  function drawCaliper(){
    g.save();g.translate(datum,h*.5);g.scale(mm,mm);
    const steel=g.createLinearGradient(0,-24,0,32);
    steel.addColorStop(0,'#aac0d1');steel.addColorStop(.54,'#f6faf9');steel.addColorStop(1,'#8398ae');
    box(-12,-14,143,13,steel,1);
    for(let i=0;i<=125;i++){
      line(i,-1,i,i%5===0?-5:-3,ink,.28);
      if(i%10===0&&i!==0&&!(i>=gap-3&&i<=gap+57))text(String(i),i,-9,4.3,ink,9);
    }
    for(const [x,side] of [[0,-1],[gap,1]]){
      g.save();g.translate(x,0);g.scale(side,1);
      g.fillStyle=steel;g.beginPath();
      g.moveTo(0,-14);g.lineTo(12,-14);g.lineTo(12,6);g.lineTo(5,16);
      g.lineTo(2,28);g.lineTo(0,28);g.closePath();g.fill();
      g.lineWidth=.32;g.strokeStyle='#587296';g.stroke();
      line(0,-1,0,28,ink,.43);
      g.restore();
    }
    sphere(16,16,16,-.28);
    box(gap,-21,54,24,blue,2);
    box(gap+2,-19,50,17,'#d4e5d8',1);
    text(fmt(gap,1)+' mm',gap+27,-10.5,12,'#152a27',47);
    text(english?'‹ SLIDE ›':'‹ KÉO ›',gap+27,.46,4.4,'white',43);
    dot(gap+49,.46,1.28,gap===32?'#35ff93':'#ffbe48');
    g.restore();
    hits.push({x:datum+(gap+27)*mm,y:h*.5-9*mm,b:60*mm,a:Math.max(44,29*mm),key:'slide'},
      {x:datum+(gap+4)*mm,y:h*.5+14*mm,b:Math.max(36,14*mm),a:31*mm,key:'slide'});
  }
  function draw(){
    if(!m||!w||!h)return;
    hits.length=0;
    geometry();
    const bg=g.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,'#f5faff');bg.addColorStop(1,'#d7e6f4');
    g.fillStyle=bg;g.fillRect(0,0,w,h);
    if(gap!==null){drawCaliper();return;}
    drawRail();
    for(const [el,{key,up}] of bindings){
      const p=targets[key];
      if(!p||el.hidden)continue;
      const margin=Math.min(w/2,Math.max(30,el.offsetWidth/2+3));
      const x=key==='wa'?Math.min(p.x,w*.153):key==='wb'?Math.max(p.x,w*.325):p.x;
      el.style.left=clamp(x,margin,w-margin)+'px';
      el.style.top=clamp(p.y-up*scale/14.75,23,h-24)+'px';
    }
  }
  function invalidate(){
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;draw();});
  }
  function resize(){
    w=host.clientWidth;h=host.clientHeight;
    if(!w||!h)return;
    const k=Math.min(3840/w,2160/h,Math.max(1.5,window.devicePixelRatio||1));
    u=Math.min(18,Math.max(10,Math.min(w/56,h/32)));
    canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);
    g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    draw();
  }
  const observer=new ResizeObserver(resize);
  observer.observe(host);resize();
  function getPos(x,y){
    const cm=100*(1+((x-endX)*Math.cos(angle)+(y-endY)*Math.sin(angle))/scale);
    const rad=Math.asin(clamp((endY-y+1.44*u)/((1+L)*scale),-.5,.5));
    return {cm:Math.round(cm),angle:Math.round(180*rad/Math.PI),mm:(x-datum)/mm};
  }
  function hit(x,y){
    let chosen=null,best=Infinity;
    for(const o of hits){
      const dx=Math.abs(o.x-x),dy=Math.abs(o.y-y);
      if(dx>o.b/2||dy>o.a/2)continue;
      const dist=Math.hypot(dx,dy);
      if(dist<=best){best=dist;chosen=o.key;}
    }
    if(!chosen&&!s.built.rail&&gap===null){
      const {cm}=getPos(x,y),p=onRail(cm/100);
      if(cm>=-16&&cm<=100&&Math.abs(p.y-y)<19)return 'kit-rail';
    }
    return chosen;
  }
  return {canvas,targets,project,getPos,hit,invalidate,
    set(model,t){m=model;elapsed=t;draw();},
    caliper(value){gap=value;draw();},
    home(){s.viewHome=true;resize();},
    bind(key,el,up=0){bindings.set(el,{key,up});invalidate();},
    destroy(){observer.disconnect();cancelAnimationFrame(raf);bindings.clear();canvas.remove();}
  };
}
