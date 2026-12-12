const {cos,sin,PI,atan2}=Math;
// The oscillator coordinates are scaled for the bench. Quantitative readings
// always come from the unscaled state at the selected sampling time.
export function drawVibrations({box,part,circle,rod,arrow,post,scale,x,p,s,n,rig}){
  const id=rig.id,linked=s.armed,live=s.phase!=='setup',t=(p.t??0)*n;
  const q=rig.values({...p,t});
  const tone='metal';
  function spring(x1,y1,x2,y2,r=.10,ink='cord'){
    const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy);
    if(length<.001)return;
    const u=-dy/length,v=dx/length;
    let ax=x1,ay=y1;
    for(let j=1;j<=16;j++){
      const offset=j===16?0:sin(j*PI/2)*r;
      const bx=x1+j*dx/16+offset*u,by=y1+j*dy/16+offset*v;
      rod(ax,ay,bx,by,.047,ink,.051,.096);
      ax=bx;ay=by;
    }
  }
  function track(){
    box(x,.46,5.44,.44,'ink',0,.87);
    box(x,.72,5.35,.086,'silver',0,.79);
    scale(x-2.5,.57,5,30);
  }
  function cart(key,position){
    part(key,position,1.10,.61,.40,'box',0,.55,.089);
    if(!s.fitted[key])return;
    for(const sign of [-1,1]){
      circle(position+.18*sign,.86,.109,'ink',.65);
      circle(position+.18*sign,.86,.054,'silver',.675);
    }
  }
  if(id==='coupled_pendulums'){
    track();
    const a=x-.96+5.5*(linked?q.x1:0),b=x+.96+5.5*(linked?q.x2:0);
    cart('first',a);cart('second',b);
    for(const sign of [-1,1]){
      const end=x+2.50*sign;
      post(end,1.49);
      if(s.fitted[sign<0?'first':'second'])spring(end,1.11,(sign<0?a:b)+sign*.30,1.11,.12,tone);
    }
    part('probe',(a+b)/2,1.11,.22,.245,'box',0,.40);
    if(linked)spring(a+.30,1.11,b-.30,1.11,.069+.0034*p.coupling);
    return;
  }
  if(id==='u_tube_oscillation'){
    const gap=1.06,bottom=.56,h=3.17;
    const depth=(p.liquidLength-.12)*1.23;
    const shift=(live?q.displacement:p.amplitude)*2.46;
    box(x,.285,3.06,.146,'ink',0,.81);
    box(x,bottom,2*gap+.44,.42,'silver',0,.43);
    if(linked)box(x,bottom,2*gap+.23,.259,'blue',0,.49);
    for(const sign of [-1,1]){
      const u=x+gap*sign,level=Math.max(.01,depth-sign*shift);
      for(const edge of [-.19,.19])rod(u+edge,bottom,u+edge,h,.069,'metal',.39,-.03);
      if(linked){
        box(u,bottom+level/2,.31,level,'blue',0,.36,.05);
        box(u,bottom+level,.31,.043,'teal',0,.38,.05);
      }
    }
    part('first',x-gap,3.30,.46,.24,'box');
    part('second',x+gap,linked&&!live?bottom+Math.max(.01,depth-shift)+.06:3.29,.324,.14,'box');
    if(s.fitted.second)box(x+gap,3.40,.09,.26,'ink');
    if(s.fitted.second&&linked&&!live)rod(x+gap,bottom+Math.max(.01,depth-shift)+.06,x+gap,3.40,.073,tone);
    const mark=bottom+depth;
    part('probe',x,mark,.413,.26,'box');
    if(s.fitted.probe){
      rod(x,bottom,x,h,.079,'silver',.15);
      for(let i=0;i<=20;i++)box(x,bottom+.12*i,i%5===0?.32:.18,.019,'ink',0,.02,.091);
      if(linked)rod(x-gap,mark,x+gap,mark,.023,'red',.03,.334);
    }
    return;
  }
  if(id==='base_isolation'){
    const phase=4*PI*n,amp=live?.37/Math.max(q.transmissibility,1):0;
    const base=.94+amp*cos(phase),mass=2.58+amp*q.transmissibility*cos(phase-q.phase*PI/180);
    box(x,.304,4.27,.17,'ink',0,.95);
    post(x-1.86,3.13);post(x+1.86,3.13);
    part('first',x,base,3.15,.255,'box',0,.84);
    part('second',x,mass,2.36,.55,'box',0,.76);
    const span=mass-base-.402;
    part('probe',x+.66,base+.14+span*.32,.26,span*.64,'box',0,.35);
    if(linked){
      spring(x-.7,base+.13,x-.7,mass-.28,.18);
      rod(x+.66,base+.16,x+.66,mass-.28,.092,tone);
      rod(x,base-.14,x,.39,.145,'metal');
      arrow(x-1.58,.94,0,base-.94,'orange');
      arrow(x-1.22,2.58,0,mass-2.58,'blue');
    }
    return;
  }
  if(id==='vibration_absorber'){
    // Solve the two oscillator phases from the same complex stiffness matrix
    // as the measured amplitudes. Both movements share a common drawing scale.
    const w=2*PI*p.frequency,b=.6*w,e=.1*w,c=p.coupling,d=c-p.absorberMass*w*w,a=40+c-w*w;
    const arg=atan2(a*e+b*d-2*c*e,a*d-b*e-c*c+e*e);
    const phase=4*PI*n,scale=live?.37/Math.max(q.amplitude1,q.amplitude2,.034):0;
    const main=1.40+scale*q.amplitude1*cos(phase+atan2(e,d)-arg);
    const aux=2.88+scale*q.amplitude2*cos(phase+atan2(e,c)-arg);
    box(x,.293,3.96,.16,'ink',0,.97);
    part('first',x,main,1.76,.43,'box',0,.84);
    part('second',x,aux,.74+p.absorberMass*.39,.32,'box',0,.59);
    part('probe',x-1.62,.99,.54,.54,'disc',-phase);
    if(s.fitted.first)for(const k of [-1,1])spring(x+k*.63,.37,x+k*.63,main-.21,.11);
    if(linked){
      spring(x,main+.21,x,aux-.16,.156,tone);
      arrow(x-1.13,main,0,.6*cos(phase),'red');
      post(x-1.62,.99);
      rod(x-1.62,.99,x-1.62,main,.065,'metal');
      rod(x-1.62,main,x-.85,main,.077,tone);
    }
    return;
  }
  track();
  const feedback=id==='van_der_pol',duffing=id==='duffing';
  const pos=x+1.36*Math.tanh(q.x/(feedback?1.64:duffing?.23:.16));
  cart('second',pos);
  const anchor=x-2.25;
  part('first',anchor,1.13,.488,.61,'box');
  post(anchor,1.25);
  if(s.fitted.first&&s.fitted.second){
    const r=feedback?.113:duffing?.089+.00145*p.cubic:.085+q.stiffness*.00144;
    spring(anchor+.24,1.12,pos-.31,1.12,r);
    if(duffing)spring(anchor+.24,1.34,pos-.31,1.34,.068,'metal');
  }
  if(duffing){
    part('probe',x+2.32,1.12,.44,.46,'disc',-2*PI*p.frequency*t);
    if(linked){
      rod(pos+.31,1.12,x+2.18,1.12,.071,'metal');
      arrow(pos,1.58,p.force*.47*cos(2*PI*p.frequency*t),0,'red');
    }
  }else{
    const instrument=x+2.23;
    part('probe',instrument,1.14,.533,.462,'box');
    if(linked){
      rod(pos+.30,1.10,instrument-.27,1.10,.025,'teal');
      if(feedback){
        const ink=q.power>=0?'teal':'red';
        rod(instrument,1.31,instrument,1.96,.045,ink);
        rod(instrument,1.96,anchor,1.96,.045,ink);
        rod(anchor,1.96,anchor,1.35,.045,ink);
        arrow(pos,1.56,.63*Math.tanh(q.power),0,ink);
      }else{
        const ratio=q.stiffness/(4*PI*PI);
        box(anchor,1.67,.221,.50*ratio,'teal');
        box(anchor,1.94,.391,.062,'ink');
      }
    }
  }
}
