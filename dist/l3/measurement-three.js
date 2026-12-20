// Common hardware. The table is at y=0, the top of a chassis at y=.46.
export function mountPad(k,parent,x,y,z,w,d){
  const pad=k.group(parent,x,y,z);
  k.box(pad,k.blueSteel,0,-.035,0,w,.07,d,.03);
  k.box(pad,k.rubber,0,.004,0,w-.085,.02,d-.085,.009);
  const mark=k.group(pad,0,.017,0);
  for(const side of [-1,1])for(const end of [-1,1]){
    k.box(mark,k.signal,side*(w/2-.172),0,end*(d/2-.083),.263,.021,.064,.008);
    k.box(mark,k.signal,side*(w/2-.074),0,end*(d/2-.17),.062,.022,.236,.008);
  }
  return mark;
}
export function socket(k,p,x,y,z,material,name){
  const a=k.post(p,x,y,z,material,name);
  k.ring(a,k.chrome,0,0,.064,.165,.023,true);
  k.ring(a,k.satin,0,0,.13,.157,.018,true);
  for(const i of [-1,1])k.cyl(a,k.chrome,i*.17,0,.104,.024,.065,'x');
  return a;
}
export function switchKey(k,p,x,y,z,w,h,name,mat=k.signal){
  const a=k.group(p,x,y,z);
  k.box(a,k.blueSteel,0,0,.043,w+.074,h+.072,.098,.045);
  k.box(a,mat,0,0,.108,w,h,.115,.053);
  k.label(a,0,0,.17,w*.94,h*.79,name,null,mat===k.signal?'#402804':'#fff',.83);
  return k.hit(a,0,0,.104,w+.09,h+.11,.234);
}
export function stand(k,p,x,y,z,r=.42){
  const foot=k.group(p,x,y,z);
  k.turn(foot,k.satin,0,0,0,[[0,0],[r,0],[r,.094],[r*.9,.12],[r*.53,.133],[r*.48,.32],[r*.4,.376],[0,.376]]);
  k.ring(foot,k.chrome,0,.096,0,r*.94,.018);
  k.ring(foot,k.brass,0,.326,0,r*.451,.018);
  for(const side of [-1,1])k.screw(foot,side*r*.72,.123,0,true,.69);
  return foot;
}
export function glassWall(k,p,x,y,z,r,h,alpha=.18){
  const a=k.group(p,x,y,z),glass=k.glass.clone();
  glass.opacity=alpha;
  k.shell(a,glass,0,0,0,r,r,h).renderOrder=5;
  for(const side of [-1,1]){
    k.ring(a,k.ice,0,side*h/2,0,r,Math.min(.033,.063*r));
    k.cyl(a,k.ice,side*r*.988,0,r*.122,Math.min(.014,.024*r),h);
  }
  const shine=k.flat(0xffffff,{transparent:true,opacity:.48,depthWrite:false});
  k.cyl(a,shine,r*-.72,0,r*.697,.014,h*.972).renderOrder=6;
  return a;
}
// Display updates are throttled independently from full-rate mesh movement.
export function refreshEvery(ms=80){
  let last=-Infinity;
  return force=>{
    const now=performance.now();
    if(!force&&now-last<ms)return false;
    last=now;
    return true;
  };
}
