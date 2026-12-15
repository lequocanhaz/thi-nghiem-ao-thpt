import * as T from '../vendor/three.module.min.js';

// Use a separate time scale for the phase only. Crest spacing is in metres,
// the cart and counter run on the actual experiment clock.
export function wavefronts(parent,k){
  const curve=new T.CatmullRomCurve3(Array.from({length:21},(_,i)=>{
    const a=(i-10)*.071;
    return new T.Vector3(Math.cos(a)-1,Math.sin(a),0);
  }));
  const shape=new T.TubeGeometry(curve,26,.025,6,false);
  const waves=new T.InstancedMesh(shape,k.flat(0x00aef0,{transparent:true,opacity:.88,depthWrite:false}),56);
  waves.frustumCulled=false;
  const pose=new T.Object3D();
  const cyan=new T.Color(0x00bce2),ultra=new T.Color(0x145be5);
  parent.add(waves);
  return (s,t,m)=>{
    waves.visible=s.phase==='running'||s.phase==='captured';
    if(!waves.visible)return;
    const spacing=m.wavelength*7.4;
    const start=7.4*m.speakerX+.48,end=7.4*m.micX-.6;
    let n=0;
    // Advance phase in the lab frame. A receding source must not pull the
    // emitted crests backwards when its motion outpaces the slow preview.
    const offset=T.MathUtils.euclideanModulo(t*2.2*spacing-start,spacing);
    for(let x=start+offset;x<end&&n<56;x+=spacing){
      const z=Math.min(1,(x-start)*.45);
      pose.position.set(x,2.86,0);
      pose.scale.set(.6,.48+.54*z,1);
      pose.updateMatrix();
      waves.setMatrixAt(n,pose.matrix);
      waves.setColorAt(n,n%3===0?ultra:cyan);
      n++;
    }
    waves.count=n;
    waves.instanceMatrix.needsUpdate=true;
    if(n)waves.instanceColor.needsUpdate=true;
  };
}

export function frequencyBoard(root,k,en){
  const {group,box,cyl,navy,blue,chrome,white,silver,dark,panel,text,shadow,fmt,bolt}=k;
  const p=group(root,0,0,-2.78);
  shadow(p,0,0,9,2);
  box(p,navy,0,.13,0,5.8,.26,1.04,.11);
  box(p,silver,0,.275,0,5.48,.08,.98);
  for(const x of [-2.28,2.28]){
    cyl(p,chrome,x,2.48,0,.09,4.47);
    for(const y of [.41,3.99])cyl(p,blue,x,y,0,.156,.27);
  }
  const y=5.44;
  box(p,blue,0,y,0,7.11,2.85,.35,.16);
  box(p,silver,0,y,.143,7.045,2.79,.13,.064);
  box(p,dark,0,y,.196,6.96,2.71,.081,.041);
  for(const x of [-3.47,3.47])for(const h of [-1.25,1.25])bolt(p,x,y+h,.20);
  const lcd=panel(p,0,y,.24,6.80,2.54,1800,672);
  const tr=(a,b)=>en?b:a;
  let previous='';
  return (s,seen,m)=>{
    const key=[seen,s.frequency,s.speed,s.approach,s.mode,s.step===8].join('/');
    if(previous===key)return;
    previous=key;
    lcd.update((g,w,h)=>{
      const white='#f6fbff',ink='#0c3156',blue='#125ace';
      const accent=s.approach?'#04785e':'#bc3c16';
      const span=Math.max(1,Math.ceil(s.frequency*.60/342*1.1));
      const step=span/2;
      g.fillStyle=white;g.fillRect(0,0,w,h);
      g.fillStyle='#0a3573';g.fillRect(0,0,w,135);
      text(g,tr('ĐỘ LỆCH TẦN SỐ','FREQUENCY SHIFT'),405,71,67,white,750);
      const value=seen?(m.shift>0?'+':'')+fmt(m.shift,2)+' Hz':'—';
      text(g,'Δf = '+value,1375,71,88,'#84fff1',800);
      const draw=(x,y,u,v,color,width=3)=>{
        g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
      };
      const center=w/2;
      for(let i=-10;i<=10;i++){
        const x=center+i*76;
        draw(x,175,x,514,i%5?'#deebf7':'#b6d0ea',i%5?2:4);
        if(i%5===0){
          const delta=step*i/5;
          text(g,delta===0?'0':(delta>0?'+':'')+fmt(delta,Number.isInteger(delta)?0:1),x,561,52,ink,240);
        }
      }
      for(let i=0;i<4;i++)draw(101,204+77*i,w-101,204+77*i,'#d6e6f4',2);
      draw(88,510,w-88,510,ink,6);
      draw(center,510,center,268,blue,10);
      g.fillStyle=blue;g.beginPath();g.arc(center,268,16,0,Math.PI*2);g.fill();
      text(g,'f',center,207,70,blue,150);
      if(seen){
        const x=center+m.shift/span*760;
        draw(x,510,x,268,accent,12);
        g.fillStyle=accent;g.beginPath();g.arc(x,268,19,0,Math.PI*2);g.fill();
        text(g,'f′',x+(s.approach?30:-30),208,70,accent,130);
        if(Math.abs(x-center)>90){
          draw(center,390,x,390,accent,7);
          const sign=Math.sign(x-center);
          for(const d of [-1,1])draw(x-sign*32,390+d*18,x,390,accent,8);
          text(g,'Δf',(center+x)*.5,337,57,accent,Math.abs(x-center)-12);
        }
      }else{
        text(g,s.step===8?tr('Sẵn sàng','Ready'):tr('Lắp dụng cụ','Assembly'),1340,360,61,blue,600);
      }
      text(g,tr('So với tần số phát (Hz)','Relative to emitted frequency (Hz)'),center,631,48,ink,1480);
    });
  };
}
