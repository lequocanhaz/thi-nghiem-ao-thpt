const pi=Math.PI;
// Approximate display colours for visible wavelengths, not a spectrometer calibration.
export function wavelengthRGB(nm){
  const v=nm<440?[(440-nm)/60,0,1]:nm<490?[0,(nm-440)/50,1]:
    nm<510?[0,1,(510-nm)/20]:nm<580?[(nm-510)/70,1,0]:
    nm<645?[1,(645-nm)/65,0]:[1,0,0];
  return v.map(x=>Math.round(255*Math.max(.006,Math.min(1,x))**.68));
}
export function beam(T,k,root,size=.026){
  const g=k.group(root),mat=k.flat(0xf95023);
  const line=k.cyl(g,mat,0,.5,0,size,1);line.castShadow=line.receiveShadow=false;
  const halo=k.flat(0xff3011,{transparent:true,opacity:.16,depthWrite:false});
  const outer=k.cyl(g,halo,0,.5,0,size*2.651,1);
  outer.renderOrder=9;
  const direction=new T.Vector3(),axis=new T.Vector3(0,1,0);
  line.renderOrder=8;
  return (from,to,col)=>{
    g.visible=!!(from&&to);
    if(!g.visible)return;
    direction.subVectors(to,from);g.position.copy(from);g.scale.y=direction.length();
    if(g.scale.y<1e-5){g.visible=false;return;}
    g.quaternion.setFromUnitVectors(axis,direction.normalize());
    mat.color.set(col);halo.color.copy(mat.color);
  };
}
// The local optical axis is +z. Lenses, lock rings, eyepiece and micrometer
// remain separate machined surfaces for inspection at high zoom.
export function lensBarrel(T,k,parent,{r=.432,l=1.957,paint=k.edge,ocular=false}={}){
  const a=k.group(parent);
  const {cyl,ring,brass,satin,chrome,rubber,blueSteel}=k;
  cyl(a,paint,0,0,0,r,l,'z');
  for(const d of [-1,1]){
    const z=d*l/2;
    cyl(a,satin,0,0,z,r*1.044,.146,'z');
    cyl(a,rubber,0,0,z+d*.087,r*.986,.097,'z');
    ring(a,chrome,0,0,z+d*.099,r*.931,.022,true);
    for(let j=0;j<3;j++)ring(a,blueSteel,0,0,z-d*(.138+j*.065),r,.018,true);
  }
  const shade=k.paint(0x1a8cc9,.46,.084,{envMapIntensity:1.94});
  const lens=k.mesh(a,new T.SphereGeometry(r*.768,48,24),shade,0,0,l/2+.134);
  lens.scale.z=.187;
  ring(a,brass,0,0,l/2+.159,.819*r,.018,true);
  const rim=k.group(a,0,0,-l/2-.17);
  cyl(rim,blueSteel,0,0,0,r*.91,.195,'z');
  if(ocular){
    cyl(rim,rubber,0,0,-.279,r*.733,.407,'z');
    ring(rim,rubber,0,0,-.48,r*.649,.051,true);
    cyl(rim,shade,0,0,-.481,r*.536,.016,'z');
    k.knurl(a,r-.011,0,-l*.184,.164,brass).rotation.y=pi/2;
  }
  k.repeat(rim,k.unitBox,rubber,40,(o,i)=>{
    const u=i*pi/20;o.rotation.z=-u;
    o.position.set(Math.sin(u)*r*.923,Math.cos(u)*r*.923,0);
    o.scale.set(.034,.036,.151);
  });
  return a;
}

export function sliderBase(k,p,w=1.26,d=1.23){
  const {box,cyl,screw,knurl,chrome,blueSteel,edge,satin,brass}=k;
  box(p,blueSteel,0,.056,0,w,.11,d,.047);
  box(p,k.enamel,0,.199,0,w+.041,.269,d+.054,.083);
  box(p,satin,0,.333,0,w*.896,.069,d*.916,.032);
  for(const i of [-1,1])for(const j of [-1,1])screw(p,w*.34*i,.367,d*.341*j,true,.73);
  cyl(p,edge,0,.509,0,.217,.286);
  cyl(p,chrome,0,.934,0,.125,.788);
  cyl(p,blueSteel,0,1.339,0,.187,.29);
  knurl(p,0,.495,.207,.143,brass);
  return knurl(p,0,.169,d/2+.036,.162,chrome);
}
