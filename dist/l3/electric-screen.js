import {fieldAt, fieldLines} from './electric-map.js?v=138';
import {K} from '../physics.js?v=17';

const sources=['sourceA','sourceB'];
const pos='#db352d',neg='#1467ce',green='#00855c',purple='#8946bf';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const charge=(s,k)=>s[k]?(k==='sourceA'?s.aSign*(s.aNC??2):s.bSign*(s.bNC??2)):0;

export function atPoint(state){
  const p=state.probe;
  if(!p||(!state.sourceA&&!state.sourceB))return null;
  const near=sources.some(k=>state[k]&&Math.hypot(state[k].xM-p.xM,state[k].yM-p.yM)<.012-1e-10);
  return near?null:fieldAt(state,p.xM*100,p.yM*100);
}

export function pairForce(s){
  if(!s.sourceA||!s.sourceB)return null;
  const dx=s.sourceB.xM-s.sourceA.xM,dy=s.sourceB.yM-s.sourceA.yM;
  const r=Math.hypot(dx,dy);
  const nN=K*1e-9*charge(s,'sourceA')*charge(s,'sourceB')/(r*r);
  return {nN,dx:dx/r,dy:dy/r,r};
}

function arrowhead(g,x,y,angle,size,color) {
  g.save();
  g.translate(x,y);
  g.rotate(angle);
  g.beginPath();
  g.moveTo(0,0);
  g.lineTo(-size,.46*size);
  g.lineTo(-.75*size,0);
  g.lineTo(-size,-.46*size);
  g.closePath();
  g.fillStyle=color;
  g.fill();
  g.restore();
}

// One metric plane serves both the front of the TV and the flat view.
// The layer behind P is cached while sampling many points on the same map.
export function connectElectricScreen({getState,dispatch,apparatus,stage,t},{aspect,update,canvas}){
  const output=canvas??document.createElement('canvas');
  const layer=document.createElement('canvas');
  const palette=document.createElement('canvas');
  const raster=palette.getContext('2d',{willReadFrequently:true});
  let image;
  const g=output.getContext('2d',{alpha:false,willReadFrequently:true}), bg=layer.getContext('2d',{alpha:false,willReadFrequently:true});
  let drag=null, hovering=false, lastKey='', zoom, width, height, unit, scale, cx, cy, mobile;
  const X=x=>cx+x*scale, Y=y=>cy-y*scale;
  const point=k=>[X(k.xM*100),Y(k.yM*100)];
  const locale=t(['vi-VN','en-US']);
  const fmt=new Intl.NumberFormat(locale,{maximumFractionDigits:0});
  const options=apparatus.options;
  const round=x=>Math.round(x*1000)/1000 || 0;
  const frame=stage??output;
  function size(s){
    const css=frame.clientWidth||680;
    mobile=css<620;
    const ratio=typeof aspect==='function'?aspect():aspect;
    // Keep the texture upload small only while moving. The settled TV is redrawn at full resolution.
    const w=Math.min(drag||hovering?1200:4096,Math.max(900,Math.round(css*(mobile?2.6:2))));
    if(width!==w||height!==Math.round(w/ratio)){
      width=w; height=Math.round(w/ratio);
      output.width=layer.width=width;output.height=layer.height=height;
      cx=width/2;cy=height/2;lastKey='';
    }
    unit=width/Math.max(305,Math.min(css,1250));
    // Allow a wide desktop setup to remain fully visible after rotating a phone.
    if(!drag){
      const far=Math.max(...[...sources,'probe'].map(k=>Math.abs(s[k]?.xM||0)*100));
      zoom=Math.max(11.5*ratio,11.5,far+1.45);
    }
    scale=cx/zoom;
  }
  function stroke(x,y,dx,dy,ink,weight,dotted=false){
    if(Math.hypot(dx,dy)<.5)return;
    g.save();
    g.lineCap='round';
    if(dotted)g.setLineDash([4*unit,4*unit]);
    g.beginPath();g.moveTo(x,y);g.lineTo(x+dx,y+dy);
    g.strokeStyle='#ffffffee';g.lineWidth=(weight+2.8)*unit;g.stroke();
    g.strokeStyle=ink;g.lineWidth=weight*unit;g.stroke();
    if(!dotted)arrowhead(g,x+dx,y+dy,Math.atan2(dy,dx),Math.min(13*unit,.52*Math.hypot(dx,dy)),ink);
    g.restore();
  }
  function paintMap(s){
    const [mx,my]=[cx/scale,cy/scale];
    const key=[width,height,zoom,options.lines,options.grid,options.arrows,options.voltage,
      ...sources.flatMap(k=>[charge(s,k),s[k]?.xM,s[k]?.yM])].join('/');
    if(lastKey===key)return;
    lastKey=key;
    const sky=bg.createLinearGradient(0,0,0,height);
    sky.addColorStop(0,'#f5faff');sky.addColorStop(1,'#e7f2fb');
    bg.fillStyle=sky;bg.fillRect(0,0,width,height);
    if(options.voltage){
      // V is a signed scalar; use the total potential, not two tinted discs.
      const w=drag?92:220,h=Math.round(w*height/width);
      if(w!==palette.width||h!==palette.height){
        palette.width=w;palette.height=h;
        image=raster.createImageData(w,h);
      }
      // Work in cm. Precompute the numerator and x contribution for each
      // source, avoiding field vector allocation for every colour sample.
      const terms=sources.filter(k=>s[k]).map(k=>{
        const dx2=Float64Array.from({length:w},(_,i)=>(((i+.5)/w*2-1)*mx-100*s[k].xM)**2);
        return {dx2,y:100*s[k].yM,q:K*1e-7*charge(s,k)};
      });
      for(let j=0;j<h;j++){
        const y=(1-2*(j+.5)/h)*my;
        for(const term of terms)term.dy2=(y-term.y)**2;
        for(let i=0;i<w;i++){
          let v=0;
          for(const term of terms)v+=term.q/Math.sqrt(term.dx2[i]+term.dy2);
          const a=Math.tanh(Math.abs(v)/400),k=4*(i+j*w);
          image.data[k]=247+(v>0?8:-180)*a;
          image.data[k+1]=247-(v>0?115:90)*a;
          image.data[k+2]=247+(v>0?-147:8)*a;
          image.data[k+3]=255;
        }
      }
      raster.putImageData(image,0,0);
      bg.drawImage(palette,0,0,width,height);
    }
    if(options.grid){
      for(let i=-Math.floor(Math.max(mx,my));i<=Math.max(mx,my);i++){
        bg.strokeStyle=i===0?'#5379959f':i%5?'#7c9fb42c':'#668da749';
        bg.lineWidth=(i===0?1.25:i%5?.65:.9)*unit;
        bg.beginPath();
        bg.moveTo(X(i),0);bg.lineTo(X(i),height);bg.moveTo(0,Y(i));bg.lineTo(width,Y(i));
        bg.stroke();
      }
    }
    if(options.arrows){
      const inc=mobile?2.5:2;
      for(let i=-Math.floor(mx/inc);i<=mx/inc;i++)for(let j=-Math.floor(my/inc);j<=my/inc;j++){
        const a=i*inc,b=j*inc;
        const f=fieldAt(s,a,b);
        if(!f||f.E<1e-6)continue;
        const length=scale*inc*.53;
        const dx=length*f.ex/f.E,dy=-length*f.ey/f.E;
        const x=X(a),y=Y(b);
        bg.strokeStyle=options.lines?'#3b789680':'#156882';bg.lineWidth=unit*1.65;
        bg.beginPath();bg.moveTo(x-dx/2,y-dy/2);bg.lineTo(x+dx/2,y+dy/2);bg.stroke();
        arrowhead(bg,x+dx/2,y+dy/2,Math.atan2(dy,dx),Math.min(length*.5,9*unit),bg.strokeStyle);
      }
    }
    if(options.lines){
      bg.lineCap=bg.lineJoin='round';
      const lines=fieldLines(s,{xmin:-mx,xmax:mx,ymin:-my,ymax:my});
      for(const line of lines){
        const pts=line.map(([x,y])=>[X(x),Y(y)]);
        let d=0;
        const lengths=pts.map(([x,y],i)=>i?d+=Math.hypot(x-pts[i-1][0],y-pts[i-1][1]):0);
        bg.beginPath();bg.moveTo(...pts[0]);
        for(let i=1;i<pts.length;i++)bg.lineTo(...pts[i]);
        bg.lineWidth=(mobile?1.15:1.65)*unit;
        bg.strokeStyle=options.voltage?'#253b63bc':'#23538dcc';
        bg.stroke();
        const n=Math.max(1,Math.round(d/(scale*7.8)));
        for(let a=0;a<n;a++){
          const index=lengths.findIndex(len=>len>=(a+.5)*d/n);
          if(index<=0)continue;
          const [x,y]=pts[index],p=pts[index-1];
          if(sources.some(k=>s[k]&&Math.hypot(x-X(100*s[k].xM),y-Y(100*s[k].yM))<2*scale))continue;
          arrowhead(bg,x,y,Math.atan2(y-p[1],x-p[0]),(mobile?7.5:10.8)*unit,'#163f75');
        }
      }
    }
    if(options.grid){
      bg.textAlign='center';bg.textBaseline='middle';bg.font='600 '+(mobile?11:13)*unit+'px "Be Vietnam Pro",sans-serif';
      const tick=(str,x,y)=>{
        bg.lineWidth=3*unit;bg.strokeStyle='#eff7ff';bg.strokeText(str,x,y);
        bg.fillStyle='#345374';bg.fillText(str,x,y);
      };
      for(let i=-15;i<=15;i+=5){
        if(i&&X(i)>17*unit&&X(i)<width-17*unit)tick(i,X(i),height-12*unit);
        if(i&&Y(i)>14*unit&&Y(i)<height-14*unit)tick(i,16*unit,Y(i));
      }
      tick('x',width-10*unit,cy-10*unit);tick('y',cx+10*unit,12*unit);
    }
  }
  function chargeDisc(s,k){
    if(!s[k])return;
    const [x,y]=point(s[k]),q=charge(s,k),positive=q>0;
    const r=radius(),color=positive?pos:neg;
    g.save();
    const glow=g.createRadialGradient(x,y,r,x,y,r*2.3);
    glow.addColorStop(0,positive?'#f4473044':'#0063e744');glow.addColorStop(1,'#ffffff00');
    g.fillStyle=glow;g.fillRect(x-2.4*r,y-2.4*r,4.8*r,4.8*r);
    const fill=g.createRadialGradient(x-r*.3,y-r*.56,.05*r,x,y,r*1.1);
    fill.addColorStop(0,positive?'#ff9880':'#78caff');
    fill.addColorStop(.55,positive?'#ef3b29':'#0878e6');fill.addColorStop(1,positive?'#b72022':'#0b42ac');
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=fill;g.fill();
    g.lineWidth=2*unit;g.strokeStyle='#fff';g.stroke();
    g.beginPath();g.moveTo(x-r*.44,y);g.lineTo(x+r*.44,y);
    if(positive){g.moveTo(x,y-r*.44);g.lineTo(x,y+r*.44)}
    g.lineWidth=r*.19;g.lineCap='round';g.stroke();
    const text=mobile?k.slice(-1):k.slice(-1)+'   '+(q>0?'+':'−')+Math.abs(q)+' nC';
    const fs=(mobile?12:14)*unit;
    g.font='700 '+fs+'px "Be Vietnam Pro",sans-serif';
    const w=g.measureText(text).width+fs,h=fs*1.6;
    let tx=clamp(x,w/2+2*unit,width-w/2-2*unit);
    const other=s[k==='sourceA'?'sourceB':'sourceA'];
    const gap=r+h/2+4*unit;
    const overlaps=other&&Math.abs(X(other.xM*100)-tx)<w+unit*3&&Math.abs(Y(other.yM*100)-y)<gap*2;
    const below=overlaps&&(y>Y(other.yM*100)||y===Y(other.yM*100)&&k==='sourceB');
    let ty=y<gap+h/2||below&&y+gap+h/2<height?y+gap:y-gap;
    if(overlaps&&Math.abs(Y(other.yM*100)-y)<h&&Math.abs(X(other.xM*100)-x)<w){
      const side=X(other.xM*100)>x?-1:1;
      tx=clamp(x+side*(w/2-r*.65),w/2+unit,width-w/2-unit);
    }
    if(options.pair&&other){
      // Labels stay out of the line of action, even for vertical pairs.
      const [ox,oy]=point(other);
      const sign=x<ox?-1:1;
      if(Math.abs(y-oy)>Math.abs(x-ox)||Math.hypot(x-ox,y-oy)<4*scale){
        tx=clamp(x+sign*(w/2+r+4*unit),w/2+unit,width-w/2-unit);
        ty=y;
      }
    }
    g.fillStyle='#fff';g.beginPath();g.roundRect(tx-w/2,ty-h/2,w,h,h*.45);g.fill();
    g.strokeStyle=color;g.lineWidth=unit;g.stroke();
    g.fillStyle=positive?'#a82b20':'#114fa2';g.textAlign='center';g.textBaseline='middle';
    g.fillText(text,tx,ty);
    g.restore();
  }
  const radius=()=>Math.min(scale*.96,(mobile?15:24)*unit);
  function vectors(s,f){
    const [x,y]=point(s.probe);
    const force=options.test;
    const sign=force||1;
    const extent=Math.max(f.E,options.components?Math.max(...f.parts.map(p=>Math.hypot(p.ex,p.ey))):0);
    const length=Math.min((mobile?3.25:3.45)*scale,105*unit);
    let factor=extent?length/extent:0;
    const vectors=options.components?[f,...f.parts]:[f];
    for(const vec of vectors){
      const dx=vec.ex*sign,dy=-vec.ey*sign;
      if(dx)factor=Math.min(factor,Math.max(0,(dx>0?width-x:x)-unit*3)/Math.abs(dx));
      if(dy)factor=Math.min(factor,Math.max(0,(dy>0?height-y:y)-unit*3)/Math.abs(dy));
    }
    // Preserve a common vector scale when a tip would disappear under a charge.
    for(const v of vectors){
      const magnitude=Math.hypot(v.ex,v.ey);
      if(!magnitude)continue;
      for(const k of sources)if(s[k]){
        const [sx,sy]=point(s[k]);
        const along=sign*((sx-x)*v.ex-(sy-y)*v.ey)/magnitude;
        const across=((sx-x)*v.ey+(sy-y)*v.ex)/magnitude;
        const gap=radius()+3*unit;
        if(along>0&&Math.abs(across)<gap){
          const tip=along-Math.sqrt(gap*gap-across*across);
          if(tip>10*unit&&tip<magnitude*factor&&magnitude*factor<along+gap+12*unit)
            factor=tip/magnitude;
        }
      }
    }
    const dx=f.ex*factor*sign,dy=-f.ey*factor*sign;
    if(options.components&&f.parts.length===2){
      for(const part of f.parts){
        const a=part.ex*factor*sign,b=-part.ey*factor*sign;
        stroke(x+a,y+b,dx-a,dy-b,'#5a6690',1.5,true);
        stroke(x,y,a,b,part.piece==='sourceA'?'#ed7e10':'#7753bc',3.5);
      }
    }
    const ink=force?purple:green;
    if(f.E>1e-6)stroke(x,y,dx,dy,ink,4.5);
    g.fillStyle=ink;g.strokeStyle='#fff';g.lineWidth=2*unit;
    g.beginPath();g.arc(x,y,5.3*unit,0,2*Math.PI);g.fill();g.stroke();
    g.font='700 '+(mobile?13:16)*unit+'px "Be Vietnam Pro",sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.lineWidth=3.6*unit;
    const text=f.E<1e-6?(force?'F = 0':'E = 0'):'P';
    const tx=clamp(x+(Math.abs(dy)>Math.abs(dx)?14:0)*unit,20*unit,width-20*unit);
    const ty=clamp(y+(dy<0?16:-16)*unit,12*unit,height-12*unit);
    g.strokeText(text,tx,ty);g.fillText(text,tx,ty);
  }
  function paint(s,preview=false){
    size(s);
    paintMap(s);
    g.drawImage(layer,0,0);
    const f=atPoint(s);
    if(options.pair){
      const pair=pairForce(s);
      if(pair)for(const [i,k] of sources.entries()){
        const [x,y]=point(s[k]);
        const dir=Math.sign(pair.nN)*(i?1:-1);
        const len=Math.min(4*scale,pair.r*scale*42);
        // Offset both attraction arrows from the line of centres when the
        // space between the two charges is narrower than an arrowhead.
        const close=pair.nN<0&&len<radius()+14*unit;
        const offset=close?(radius()+6*unit)*(i?1:-1):0;
        stroke(x+pair.dy*offset,y+pair.dx*offset,pair.dx*len*dir,-pair.dy*len*dir,purple,4.5);
      }
    }else if(f&&options.point)vectors(s,f);
    sources.forEach(k=>chargeDisc(s,k));
    const headline=options.pair||options.test?'F':'E';
    const val=options.pair?Math.abs(pairForce(s)?.nN):f?.E;
    if(Number.isFinite(val)&&(options.point||options.pair)){
      const text=headline+' = '+fmt.format(val)+(headline==='E'?' N/C':' nN');
      const fs=unit*(mobile?12:17);
      g.font='700 '+fs+'px "Be Vietnam Pro",sans-serif';
      const w=g.measureText(text).width+fs*1.6;
      if(![...sources,'probe'].some(k=>s[k]&&point(s[k])[0]<w+2*fs&&point(s[k])[1]<4*fs)){
        g.fillStyle=headline==='E'?'#00604f':'#643196';
        g.beginPath();g.roundRect(.75*fs,.75*fs,w,2.05*fs,fs*.6);g.fill();
        g.fillStyle='white';g.textAlign='left';g.textBaseline='middle';
        g.fillText(text,fs*1.55,fs*1.8);
      }
    }
    update(output);
    apparatus.preview(s,preview);
  }

  function map(u,v){
    const x=(u*width-cx)/scale,y=(cy-v*height)/scale;
    const max=Math.min(18,Math.max(10,zoom-1.12));
    return {xM:round(clamp(x,-max,max)/100),yM:round(clamp(y,-10,10)/100)};
  }
  function hit(u,v){
    const s=getState();
    let best=null,min=Math.max(radius()*1.25,22*unit);
    for(const k of sources)if(s[k]){
      const [x,y]=point(s[k]),d=Math.hypot(x-u*width,y-v*height);
      if(d<min){min=d;best=k}
    }
    return best;
  }
  function candidate(u,v){
    const s=getState(),piece=drag?.piece||'probe';
    const next=map(u+(drag?.du||0),v+(drag?.dv||0));
    return {...s,[piece]:next,read:false};
  }
  const crowded=s=>s.sourceA&&s.sourceB&&Math.hypot(s.sourceA.xM-s.sourceB.xM,s.sourceA.yM-s.sourceB.yM)<.02-1e-12;
  function down(u,v){
    hovering=false;
    const piece=hit(u,v)||'probe';
    if((options.pair||!options.point)&&piece==='probe')return false;
    const [x,y]=piece==='probe'?[u*width,v*height]:point(getState()[piece]);
    drag={piece,du:x/width-u,dv:y/height-v};
    apparatus.select(piece);
  }
  function move(u,v){
    if(!drag)return;
    const s=candidate(u,v);
    if(crowded(s)){apparatus.crowded();return}
    paint(s,true);
  }
  function up(u,v){
    if(!drag)return;
    const s=candidate(u,v), {piece}=drag, prev=getState()[piece],next=s[piece];
    drag=null;
    if(prev?.xM===next.xM&&prev?.yM===next.yM){paint(getState());return}
    if(!dispatch({type:'place-piece',piece,point:next})){
      paint(getState());
      if(crowded(s))apparatus.crowded();
    }
  }
  function hover(u,v){
    if(drag)return;
    if(u==null||!options.point||options.pair||hit(u,v)||Math.abs((u-.5)*width/scale)>18||Math.abs((v-.5)*height/scale)>10){
      const restore=hovering;
      hovering=false;
      if(restore)paint(getState());
      return;
    }
    hovering=true;
    paint(candidate(u,v),true);
  }
  function cancel(){
    const busy=Boolean(drag||hovering);
    drag=null;hovering=false;
    if(busy)paint(getState());
    return busy;
  }
  const detach=apparatus.bindScreen(()=>paint(getState()));
  paint(getState());
  return {paint,down,move,up,hover,cancel,clearSelection:cancel,dispose(){detach();layer.width=1;if(!canvas)output.width=1}};
}
