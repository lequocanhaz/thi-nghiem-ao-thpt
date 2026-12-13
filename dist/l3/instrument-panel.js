import * as T from '../vendor/three.module.min.js';
import {experiments} from '../experiments.js?v=59';

// Each scale, datum and signal stays on its original measurement surface.
// Only the outside edge of a fixed base receives a nameplate.
const colours = {
  'Cơ học':'#ed9932','Điện trường':'#21afbb','Dao động':'#ab7be0',
  'Sóng':'#00acc4','Quang học':'#388dff','Khí lí tưởng':'#df6a44',
  'Điện từ':'#7b85e5','Dòng điện':'#d94849','Vật lí nhiệt':'#ee7833',
  'Chất lưu':'#008c9c','Hạt nhân':'#8c70ce','Vật lí hiện đại':'#4072ea'
};

function plateTexture(title,width,lesson,index) {
  const canvas=document.createElement('canvas');
  canvas.width=2048;
  canvas.height=Math.ceil(2048/width);
  const g=canvas.getContext('2d');
  const w=canvas.width,h=canvas.height, colour=colours[lesson.topic]||'#1c48c2';
  g.fillStyle='#f7f6ee';
  g.fillRect(0,0,w,h);
  g.fillStyle='#152c76';
  g.fillRect(0,0,412,h);
  g.fillStyle=colour;
  g.fillRect(400,0,22,h);
  g.fillRect(w-247,0,9,h);
  g.textAlign='center';
  function write(text,x,size,limit,ink) {
    const font=px=>'700 '+Math.round(px)+'px "Be Vietnam Pro",system-ui,sans-serif';
    g.font=font(size);
    const value=String(text).normalize('NFC');
    g.font=font(size*Math.min(1,limit/g.measureText(value).width));
    const metrics=g.measureText(value);
    g.fillStyle=ink;
    g.fillText(value,x,(h+metrics.actualBoundingBoxAscent-metrics.actualBoundingBoxDescent)/2);
  }
  write('Quanh Lab',205,h*.49,321,'#ffffff');
  write(title,1111,h*.57,1300,'#122448');
  write('QL '+String(index+1).padStart(3,'0'),w-124,h*.42,195,'#354765');
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}

function footprint(group) {
  let largest=0, surface;
  group.updateMatrixWorld(true);
  for(const part of group.children) {
    if(!part.visible || part.geometry?.type!=='BoxGeometry'||part.material?.transparent)continue;
    const size=new T.Box3().setFromObject(part);
    const {x:w,y:h,z:d}=size.getSize(new T.Vector3());
    if(w<3||d<1.4||h>.55||size.min.y>.45||w*d<=largest)continue;
    largest=w*d;
    surface=size;
  }
  return surface;
}

export function mountPanel(group,id,title) {
  const lessonIndex=experiments.findIndex(row=>row.id===id);
  const lesson=experiments[lessonIndex];
  if(!lesson || id==='ohm')return;
  const base=footprint(group);
  if(!base)return;
  const size=base.getSize(new T.Vector3()), center=base.getCenter(new T.Vector3());
  const w=size.x*.986, d=Math.min(.48,w*.059);
  const frame=new T.Group();
  frame.position.set(center.x,base.min.y+.036,base.max.z-.022);
  frame.name='Quanh Lab · '+id;
  group.add(frame);
  const dark=new T.MeshStandardMaterial({color:0x1b3899,roughness:.36});
  const silver=new T.MeshStandardMaterial({color:0xb8c8d7,roughness:.26,metalness:.87});
  const mount=(geometry,material,x,y,z)=>{
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);
    frame.add(mesh);
    return mesh;
  };
  const chassis=mount(new T.BoxGeometry(w,.10,d),dark,0,.056,d*.48);
  chassis.receiveShadow=chassis.castShadow=true;
  mount(new T.BoxGeometry(w*.977,.028,d*.935),silver,0,.116,d*.48);
  const bw=w*.89,bh=d*.84;
  const texture=plateTexture(title||lesson.title,bw/bh,lesson,lessonIndex);
  const name=mount(new T.PlaneGeometry(bw,bh),new T.MeshBasicMaterial({map:texture,toneMapped:false}),
    0,.134,d*.48);
  name.rotation.x=-Math.PI/2;
  // Recessed fasteners with split heads in the end caps.
  const head=new T.CylinderGeometry(.055,.061,.024,24),slot=new T.BoxGeometry(.075,.008,.018);
  for(const sign of [-1,1]){
    mount(head,silver,sign*w*.468,.137,d*.48);
    mount(slot,dark,sign*w*.468,.149,d*.48).rotation.y=sign*.66;
  }
  frame.rotation.x=.10;
  return {base,frame};
}
