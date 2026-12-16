export const format=(v,en,d=2)=>(Math.abs(v)<.5*10**-d?0:v).toFixed(d).replace('.',en?'.':',');
export function steps(en){
  return en?['Position the base','Fit the rear frame','Fit the front frame',...Array.from({length:5},(_,i)=>'Hang ball '+(i+1))]:
    ['Đặt đế gỗ','Lắp khung sau','Lắp khung trước',...Array.from({length:5},(_,i)=>'Treo bi '+(i+1))];
}
export function marker(T,scene){
  const img=document.createElement('canvas');img.width=img.height=192;
  const map=new T.CanvasTexture(img);map.colorSpace=T.SRGBColorSpace;
  const badge=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false,toneMapped:false}));
  let old;
  badge.userData.number=value=>{
    if(old===value)return;
    old=value;
    const g=img.getContext('2d');
    g.clearRect(0,0,192,192);g.beginPath();g.arc(96,96,84,0,Math.PI*2);
    g.fillStyle='#155be2';g.fill();g.lineWidth=10;g.strokeStyle='#fff';g.stroke();
    g.fillStyle='white';g.font='bold 112px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(value,96,104);
    map.needsUpdate=true;
  };
  const target=new T.Group();
  for(const [r,w,color] of [[.4,.1,0xffffff],[.4,.067,0xff7200],[.085,.07,0xff7200]]){
    target.add(new T.Mesh(new T.RingGeometry(r-w,r+w,64),new T.MeshBasicMaterial({
      color,depthTest:false,depthWrite:false,toneMapped:false,transparent:true
    })));
  }
  badge.renderOrder=20;target.renderOrder=19;
  scene.add(badge,target);
  return {badge,target};
}
export function drawPanel(g,w,h,stage,s,p,f,t,en){
  g.save();g.scale(w/2560,h/456);
  const tr=(a,b)=>en?b:a;
  const rect=(x,y,width,height,color)=>{g.fillStyle=color;g.fillRect(x,y,width,height)};
  const text=(label,x,y,size,color,max=2100)=>{
    g.font='700 '+size+'px "Be Vietnam Pro",Arial,sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=color;
    g.fillText(label,x,y,max);
  };
  rect(0,0,2560,456,'#0b2848');
  if(stage<8){
    rect(0,0,500,456,'#115abb');
    text(tr('LẮP BỘ','ASSEMBLY'),250,86,72,'#def5ff',432);
    text((stage+1)+' / 8',250,212,121,'white',430);
    text(steps(en)[stage],1510,185,145,'white',1860);
    for(let i=0;i<8;i++)rect(625+i*224,336,202,30,i<stage?'#47f1c1':i===stage?'#ffc052':'#476785');
  }else{
    const v=Math.max(...f.velocities.map(Math.abs));
    for(const [i,[heading,value,color]] of [
      [tr('QUA ĐÁY','PASSES'),f.hits+' / 6','#ffbc60'],
      [tr('TỐC ĐỘ · m/s','SPEED · m/s'),format(v,en,3),'#67dfff'],
      [tr('ĐỘ CAO · cm','HEIGHT · cm'),format(f.potential*100/(s.count*.0456*9.81),en,2),'#60f2ba'],
      [tr('THỜI GIAN · s','TIME · s'),format(t,en,3),'#ffffff']
    ].entries()){
      if(i)rect(i*640,64,3,328,'#527593');
      text(heading,320+i*640,105,73,'#dcf1ff',584);
      text(value,320+i*640,280,158,color,589);
    }
  }
  g.restore();
}
