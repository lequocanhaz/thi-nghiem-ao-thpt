// Orthographic rig coordinates, shared by the WebGL model and the 2D side view.
// Distances in the drawing are scaled for visibility. Readings use the SI model.
const rad=n=>n*Math.PI/180;
const {sin,cos}=Math;
const tones={first:'orange',second:'blue',probe:'teal'};
export const rigColors={orange:0xf79435,blue:0x2789dc,teal:0x18af9b,metal:0x8299aa,
  silver:0xc8dce6,ink:0x203c52,cord:0x743d29,arrow:0x006351,red:0xd54850,paper:0xeef5f6};
export function rigLayout(rig,s,n){
  const p=s.params,parts={},items=[],x=-.85;
  const box=(x,y,w,h,tone,a=0,d=.32,z=0)=>items.push({shape:'box',x,y,w,h,tone,a,d,z});
  const circle=(x,y,r,tone,d=.18,z=0)=>items.push({shape:'disc',x,y,w:r*2,h:r*2,tone,a:0,d,z});
  function part(key,x,y,w,h,shape='box',a=0,d=.43,z=.15){
    parts[key]={key,shape,x,y,w,h,a,d,z,tone:tones[key]};
  }
  function rod(x1,y1,x2,y2,w=.04,tone='cord',d=w,z=.12){
    box((x1+x2)/2,(y1+y2)/2,Math.hypot(x2-x1,y2-y1),w,tone,Math.atan2(y2-y1,x2-x1),d,z);
  }
  function arrow(x,y,dx,dy,color='arrow',z=.56){
    const a=Math.atan2(dy,dx),length=Math.hypot(dx,dy);
    if(length<.008)return;
    const endX=x+dx,endY=y+dy;
    rod(x,y,endX,endY,.045,color,.045,z);
    for(const b of [a-.52,a+.52]){
      const l=Math.min(length*.6,.13);
      rod(endX,endY,endX-l*cos(b),endY-l*sin(b),.045,color,.045,z);
    }
  }
  function post(x,y){
    box(x,(y+.22)/2,.105,y-.22,'metal',0,.15,-.22);
    box(x,.26,.51,.14,'ink',0,.68,-.22);
    circle(x,y,.091,'ink',.4,-.10);
  }
  function scale(x,y,length,count){
    for(let j=0;j<=count;j++)box(x+length*j/count,y,.016,j%5===0?.116:.06,'ink',0,.02,.26);
  }
  if(rig.draw){
    rig.draw({box,part,circle,rod,arrow,post,scale,x,p,s,n,rig});
    return {items,parts};
  }
  const v=rig.values(p),travel=v.travel*n*n;
  switch(rig.id){
    case 'double_incline':{
      const left=rad(p.left),right=rad(p.right),height=.41+2.48*Math.max(sin(left),sin(right));
      post(x,height);
      const roller=.17;
      part('probe',x,height,roller*2,roller*2,'disc',-travel/roller,.24,.17);
      for(const k of [-1,1]){
        const a=k<0?left:right,len=2.48,u=k*cos(a),w=-sin(a);
        const dx=x+len*u,dy=height+len*w;
        rod(x,height,dx,dy,.11,'metal',.63,-.04);
        box(dx,(dy+.2)/2,.075,dy-.2,'ink',0,.36,-.08);
        const offset=1.25+k*travel*1.75;
        const nx=x+k*roller*sin(a),ny=height+roller*cos(a);
        const bx=nx+u*offset,by=ny+w*offset;
        part(k<0?'first':'second',bx,by,.53,.24,'box',-k*a,.46,.12);
        if(s.armed)rod(nx,ny,bx,by,.037,'cord',.037,.16);
      }
      if(s.armed){
        for(let j=0;j<12;j++){
          const a=-left+(left+right)*j/12,b=a+(left+right)/12;
          rod(x+roller*sin(a),height+roller*cos(a),x+roller*sin(b),height+roller*cos(b),.036,'cord',.036,.16);
        }
      }
      break;
    }
    case 'free_wedge':{
      const a=rad(p.angle),len=3.28,bottom=.56,edge=x+len*cos(a)/2-v.recoil*n*n*1.68;
      const top=edge-len*cos(a),h=bottom+len*sin(a);
      box(x,.285,5.42,.105,'ink',0,.92);
      box((top+edge)/2,bottom-.071,edge-top+.15,.14,'metal',0,.82);
      rod(top,bottom,top,h,.11,'metal',.68,-.02);
      rod(top,h,edge,bottom,.097,'silver',.75);
      for(let i=1;i<6;i++)rod(top+len*cos(a)*i/6,bottom,top+len*cos(a)*i/6,h-len*sin(a)*i/6,.066,'metal',.55);
      if(s.armed)for(let i=0;i<5;i++)box(top+(edge-top)*i/4,.384,.085,.052,'teal',0,.58);
      const distance=.47+1.68*v.along*n*n;
      part('first',top+(edge-top)*.24,bottom+.036,.58,.23,'box',0,.16,.46);
      part('second',top+distance*cos(a)+.20*sin(a),h-distance*sin(a)+.20*cos(a),.58,.30,'box',-a);
      part('probe',edge-.30,bottom-.048,.40,.22,'box',0,.16,.48);
      if(n>0)arrow(top,bottom+.14,-.65,0);
      break;
    }
    case 'ladder_balance':{
      const a=rad(p.angle),len=3.21,b=.48,wall=x+1.36,foot=wall-len*cos(a)-(s.armed?0:.22);
      const top=foot+len*cos(a),h=b+len*sin(a);
      box(wall+.217,1.96,.15,3.48,'metal',0,.97);
      box(x,.26,5.36,.14,'ink',0,.98);
      for(const z of [-.29,.29])rod(foot,b,top,h,.094,'metal',.085,z);
      for(let j=1;j<=10;j++)box(foot+len*j*cos(a)/11,b+len*j*sin(a)/11,.079,.079,'silver',a,.64);
      part('first',foot,b-.073,.52,.16,'box',0,.83,0);
      part('second',foot+len*p.position*cos(a),b+len*p.position*sin(a)+.15,.39,.34,'box',a,.26,.36);
      part('probe',wall+.06,h,.16,.34,'box',0,.87,.02);
      if(n>0){arrow(wall,h,-.79*n,0);arrow(foot,b,.79*n,0);arrow(foot,b,0,.89*n);}
      break;
    }
    case 'beam_supports':{
      const left=x-2.18,right=x+2.18,h=1.17;
      box(x,h,4.71,.24,'metal',0,.50);
      box(x,h+.11,4.59,.055,'silver',0,.52);
      scale(left,h,right-left,20);
      for(const k of [-1,1]){
        const b=k<0?left:right;
        box(b,.405,.79,.37,'ink',0,.88);
        part(k<0?'first':'second',b,s.armed?.814:.755,.51,.47,'box',0,.65,.01);
        const r=k<0?v.leftReaction:v.rightReaction;
        if(n>0&&r>0)arrow(b,h+.16,0,(.28+1.14*r/Math.max(v.sum,1))*n);
      }
      const xload=left+p.position*(right-left);
      part('probe',xload,h+.64-.25*n,.41,.51,'weight',0,.48);
      if(n>0&&p.load>0)arrow(xload,h+1.36,0,-.64*n,'red');
      break;
    }
    case 'three_strings':{
      const mid=1.19,h=2.13;
      for(const k of [-1,1]){
        const a=rad(k<0?p.left:p.right),end=x+k*h*cos(a),y=mid+h*sin(a);
        post(end,y);
        const u=x+k*h*cos(a)*.71,v=mid+h*sin(a)*.71;
        part(k<0?'first':'second',u,v,.56,.205,'box',k*a,.29);
        if(s.armed)rod(x,mid,end,y);
      }
      circle(x,mid,.108,'ink',.11,.17);
      if(s.armed)rod(x,mid,x,.73);
      part('probe',x,.655,.43,.475,'weight');
      if(n<1)box(x,.36-.19*n,.82,.124,'silver',0,.63);
      break;
    }
    case 'slide_tip':{
      const base=.48,w=p.width*1.67,h=2.57,y=base+1.67*p.height;
      box(x,.28,5.37,.15,'ink',0,.98);
      part('first',x,base-.068,2.23,.14,'box',0,.87,0);
      box(x,base+h/2,w,h,'silver',0,.76);
      box(x,base+h/2,.027,h-.08,'ink',0,.03,.39);
      part('second',x,base+h/2,Math.min(.57,w),.39,'box',0,.16,.47);
      const rail=x-2.02,tip=x-w/2-(s.armed?0:.28);
      post(rail,3.18);
      rod(rail,y,tip-.24,y,.092,'metal',.24);
      part('probe',tip-.174,y,.345,.21,'box',0,.39);
      if(n>0){
        arrow(tip-.94,y,.94*n,0,'red');
        arrow(x+v.shift*1.67*n,base,0,.65);
      }
      break;
    }
    case 'accelerating_pendulum':{
      const at=x+.018*p.acc*n*n,height=3.13;
      const angle=n>0?rad(v.tilt):0,dx=-1.68*sin(angle),dy=-1.68*cos(angle);
      box(x,.32,5.37,.155,'metal',0,.91);
      box(at,.77,3.16,.26,'blue',0,.89);
      for(const k of [-1,1]){
        circle(at+k*1.04,.55,.174,'ink',.88);
        circle(at+k*1.04,.55,.066,'silver',.89);
        rod(at+k*1.38,.84,at+k*1.38,height,.097,'metal',.17,-.24);
      }
      box(at,height,2.97,.107,'metal',0,.32,-.16);
      part('first',at,height-.126,.87,.87,'disc',0,.066,-.036);
      if(s.fitted.first)for(let j=-4;j<=4;j++){
        const a=rad(j*10);
        rod(at+.36*sin(a),height-.36*cos(a),at+.49*sin(a),height-.49*cos(a),.019,'ink',.027,.05);
      }
      if(s.armed)rod(at,height,at,height-1.76,.022,'red',.027,.058);
      if(s.fitted.second)rod(at,height,at+dx,height+dy);
      part('second',at+dx,height+dy,.40,.40,'ball');
      part('probe',at+.47*dx,height+.47*dy,.383,.186,'box',Math.PI/2-angle,.26);
      if(n>0&&p.acc!==0)arrow(at,1.06,p.acc*.14,0);
      break;
    }
    case 'atwood_inertia':{
      const radius=.612,h=2.77,l=1.41;
      post(x,h);
      part('probe',x,h,radius*2,radius*2,'disc',-travel*2/radius,.30,.10);
      for(const k of [-1,1]){
        const b=x+k*radius,y=l-k*2*travel;
        if(s.armed)rod(b,h,b,y);
        part(k<0?'first':'second',b,y,.42,.475,'weight');
      }
      if(s.armed)for(let j=0;j<18;j++){
        const a=Math.PI*j/18,b=a+Math.PI/18;
        rod(x+radius*cos(a),h+radius*sin(a),x+radius*cos(b),h+radius*sin(b),.034,'cord',.034,.15);
      }
      break;
    }
  }
  return {items,parts};
}
