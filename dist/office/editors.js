import {el,field,button} from './editor-controls.js';
import {sheet} from './sheets.js';
import {deck} from './slides.js';
const language=()=>document.documentElement.lang==='en'?(vi,en)=>en:(vi)=>vi;

export function mountEditor(host,kind,content,onChange){
  const root=el('div','office-editor oe-'+kind);
  const bar=el('div','oe-bar'),message=el('p','oe-msg');
  message.setAttribute('role','status');
  root.append(bar,message);
  host.replaceChildren(root);
  const life=new AbortController();
  const api={root,bar,message,content,onChange,t:language(),signal:life.signal};
  const result=({xlsx:sheet,pptx:deck,image:picture})[kind](api);
  return {...result,destroy(){life.abort();root.remove()}};
}

// Bound decoded raster memory before creating a bitmap, even for compact images.
function dimensions(width,height){
  if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||width>8192||height>8192||width*height>16e6)
    throw Error(language()('Ảnh cần có tối đa 16 triệu điểm ảnh và 8.192 px mỗi cạnh.','Maximum 16 megapixels and 8,192 px per side.'));
  return {width,height};
}
export async function validateImage(blob){
  const t=language();
  if(!blob||blob.size>16*1024*1024)throw Error(t('Ảnh tối đa 16 MiB.','Maximum image file size is 16 MiB.'));
  const a=new Uint8Array(await blob.slice(0,1048576).arrayBuffer());
  const v=new DataView(a.buffer);
  const tag=(i,s)=>[...s].every((c,j)=>a[i+j]===c.charCodeAt(0));
  if(a.length>=24&&tag(0,'\x89PNG\r\n\x1a\n')&&tag(12,'IHDR'))return dimensions(v.getUint32(16),v.getUint32(20));
  if(a.length>=13&&(tag(0,'GIF87a')||tag(0,'GIF89a')))return dimensions(v.getUint16(6,true),v.getUint16(8,true));
  if(a.length>=26&&tag(0,'BM')){
    if(v.getUint32(14,true)===12)return dimensions(v.getUint16(18,true),v.getUint16(20,true));
    if(v.getUint32(14,true)>=40)return dimensions(v.getInt32(18,true),Math.abs(v.getInt32(22,true)));
  }
  if(a.length>=30&&tag(0,'RIFF')&&tag(8,'WEBP')){
    if(tag(12,'VP8X'))return dimensions(1+(v.getUint32(24,true)&0xffffff),1+(v.getUint32(26,true)>>>8));
    if(tag(12,'VP8L')&&a[20]===47)return dimensions(1+(v.getUint16(21,true)&16383),1+((v.getUint32(21,true)>>>14)&16383));
    if(tag(12,'VP8 ')&&tag(23,'\x9d\x01\x2a'))return dimensions(v.getUint16(26,true)&16383,v.getUint16(28,true)&16383);
  }
  if(a[0]===255&&a[1]===216){
    let i=2;
    while(i+9<a.length&&a[i]===255){
      while(a[i]===255)i++;
      if(i+8>=a.length)break;
      const marker=a[i++],len=v.getUint16(i);
      if(marker===218||len<2)break;
      if([192,193,194].includes(marker))return dimensions(v.getUint16(i+5),v.getUint16(i+3));
      i+=len;
    }
  }
  throw Error(t('Chọn ảnh PNG, JPEG, WebP, BMP hoặc GIF hợp lệ.','Choose a valid PNG, JPEG, WebP, BMP or GIF image.'));
}
function picture({root,bar,message,content,onChange,t,signal}){
  let bitmap,w,h,rotation=content.rotation||0;
  const stage=el('div','oe-picture'),canvas=el('canvas');
  const size=el('span','oe-count');
  const spin=button(t('Xoay 90°','Rotate 90°'),()=>{
    rotation=(rotation+90)%360;setSize(h,w);
  });
  const reset=button(t('Ảnh gốc','Original size'),()=>{
    rotation=0;setSize(bitmap.width,bitmap.height);
  });
  const label=el('label','',t('Rộng (px)','Width (px)'));
  const width=field('input',label.textContent);
  width.type='number';width.min='1';width.max='8192';width.step='1';
  label.append(width);
  width.onchange=()=>{
    const n=width.valueAsNumber;
    const ratio=rotation%180?bitmap.width/bitmap.height:bitmap.height/bitmap.width;
    try{setSize(n,Math.max(1,Math.round(n*ratio)))}
    catch(err){message.textContent=err.message;width.value=w}
  };
  function setSize(x,y){
    dimensions(x,y);
    w=x;h=y;
    Object.assign(content,{width:w,height:h,rotation});
    paint();onChange();
  }
  function draw(c,scale){
    c.width=Math.max(1,Math.round(w*scale));c.height=Math.max(1,Math.round(h*scale));
    const ctx=c.getContext('2d');
    if(!ctx)throw Error(t('Không đủ bộ nhớ để dựng ảnh.','Insufficient memory to render image.'));
    ctx.imageSmoothingQuality='high';ctx.translate(c.width/2,c.height/2);ctx.rotate(rotation*Math.PI/180);
    const x=rotation%180?c.height:c.width,y=rotation%180?c.width:c.height;
    ctx.drawImage(bitmap,-x/2,-y/2,x,y);
  }
  function paint(){
    width.value=w;
    size.textContent=w+' × '+h+' px';
    message.textContent='';
    draw(canvas,Math.min(1,1920/Math.max(w,h)));
  }
  width.disabled=spin.disabled=reset.disabled=true;
  bar.append(spin,label,reset,size);stage.append(canvas);root.append(stage);
  message.textContent=t('Đang mở ảnh…','Loading image…');
  const ready=validateImage(content.blob).then(()=>createImageBitmap(content.blob)).then(b=>{
    if(signal.aborted){b.close();return}
    bitmap=b;
    w=content.width||b.width;h=content.height||b.height;
    dimensions(w,h);paint();width.disabled=spin.disabled=reset.disabled=false;
  });
  ready.catch(err=>{message.textContent=err.message});
  signal.addEventListener('abort',()=>{bitmap?.close();canvas.width=canvas.height=0},{once:true});
  return {async imageBlob(){
    await ready;
    if(signal.aborted)throw Error(t('Ảnh đã đóng.','Image closed.'));
    const out=el('canvas');
    draw(out,1);
    return new Promise((resolve,reject)=>out.toBlob(blob=>{
      out.width=out.height=0;
      if(blob)resolve(blob);else reject(Error(t('Không thể xuất PNG.','Cannot create PNG.')));
    },'image/png'));
  }};
}
