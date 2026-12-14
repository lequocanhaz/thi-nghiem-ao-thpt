// A daylight mural behind the moving equipment. Keep its extent out of the
// camera fit and the raycast so orbiting and dragging still use the ramp.
export function skateHall(T) {
  const c=document.createElement('canvas');
  c.width=4096;c.height=1536;
  const g=c.getContext('2d');
  const gradient=g.createLinearGradient(0,0,0,1400);
  for(const [at,tint] of [[0,'#85c8fc'],[.36,'#a5dcff'],[.76,'#f0fbff'],[1,'#fffce9']])gradient.addColorStop(at,tint);
  g.fillStyle=gradient;g.fillRect(0,0,4096,1536);
  let seed=42;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const glow=g.createRadialGradient(1050,670,0,1050,670,850);
  glow.addColorStop(0,'#fffcec');glow.addColorStop(.4,'#fffbea77');glow.addColorStop(1,'#ffffff00');
  g.fillStyle=glow;g.fillRect(0,0,4096,1536);
  // Soft cloud banks and wooded foothills, in low contrast so the helmet
  // and all five markers remain the strongest shapes at phone sizes.
  for(const [cx,y,scale] of [[1550,845,.9],[2820,763,1.35],[3480,897,.85],[2110,556,.6],[630,850,1.1]]){
    const cloud=g.createLinearGradient(0,y-130*scale,0,y+30*scale);
    cloud.addColorStop(0,'#ffffffee');cloud.addColorStop(1,'#ffffff09');
    g.fillStyle=cloud;g.beginPath();
    for(let i=-8;i<=8;i++){
      const radius=scale*(38+rand()*57)*(1-Math.abs(i)/15);
      const x=cx+scale*i*33,top=y-scale*(10+Math.cos(i*.31)*45);
      g.moveTo(x+radius,top);g.ellipse(x,top,1.4*radius,radius,0,0,2*Math.PI);
    }
    g.fill();
  }
  for(let n=0;n<3;n++){
    const ridge=g.createLinearGradient(0,1010,0,1500);
    ridge.addColorStop(0,['#acd0ec','#93c9df','#6db9c3'][n]);
    ridge.addColorStop(1,['#e2f3f4','#d8eeec','#a2d8cc'][n]);
    g.fillStyle=ridge;
    g.beginPath();g.moveTo(0,1536);
    for(let x=0;x<=4096;x+=2){
      const y=1055+103*n+65*Math.sin(x*.006+n*2)+51*Math.cos(x*.009-1+n)+
        23*Math.sin(x*.018+n)+15*Math.cos(x*.027);
      g.lineTo(x,y-rand()*(7+n*5));
      if(n===2 && rand()<.085){
        const h=18+rand()*75;
        g.lineTo(x+8,y-h*.54);g.lineTo(x+4,y-h*.45);g.lineTo(x+10,y-h);
        g.lineTo(x+17,y-h*.31);g.lineTo(x+14,y-h*.32);g.lineTo(x+21,y);
      }
    }
    g.lineTo(4096,1536);g.fill();
  }
  for(let i=0;i<5;i++){
    g.fillStyle=i%2?'#f4fbff14':'#fafeff30';
    const x=500+rand()*3300;
    g.beginPath();g.moveTo(x,0);g.lineTo(x+100,0);g.lineTo(x-650,1536);g.lineTo(x-750,1536);g.fill();
  }
  const map=new T.CanvasTexture(c);
  map.colorSpace=T.SRGBColorSpace;
  const hall=new T.Group();
  const sky=new T.Mesh(new T.PlaneGeometry(44,12),new T.MeshBasicMaterial({map,toneMapped:false}));
  sky.position.set(0,5.09,-3.3);hall.add(sky);
  const frame=new T.MeshStandardMaterial({color:0xf6fcff,roughness:.38,metalness:.12});
  for(const s of [-1,1]){
    const side=new T.Mesh(new T.BoxGeometry(.16,12,.16),frame);
    side.position.set(12.05*s,5.09,-3.24);hall.add(side);
  }
  const sill=new T.Mesh(new T.BoxGeometry(44,.24,.37),frame);
  sill.position.set(0,-.79,-3.15);hall.add(sill);
  return hall;
}
