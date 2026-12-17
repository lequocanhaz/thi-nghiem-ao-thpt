import {limits} from './ooxml.js';

const el=(tag,cls='',text='')=>{
  const node=document.createElement(tag);
  if(cls)node.className=cls;
  node.textContent=text;
  return node;
};
const field=(tag,label)=>{
  const node=el(tag);
  node.setAttribute('aria-label',label);
  node.spellcheck=false;
  node.autocomplete='off';
  return node;
};
const button=(label,action)=>{
  const b=el('button','',label);
  b.type='button';
  b.onclick=action;
  return b;
};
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

function column(n){
  return (n<26?'':'A')+String.fromCharCode(65+n%26);
}

function sheet({root,bar,message,content,onChange,t,signal}){
  const {rows}=content;
  if(!rows.length)rows.push(['']);
  let width=Math.max(1,...rows.map(r=>r.length)),row=0,col=0;
  for(const r of rows)while(r.length<width)r.push('');
  let chars=rows.reduce((n,r)=>n+r.reduce((a,v)=>a+v.length,0),0);
  const pageSize=25, status=el('span'), grid=el('div','oe-grid'), foot=el('div','oe-caption');
  const pages=el('span'),back=button('‹',()=>jump(-1)),forward=button('›',()=>jump(1));
  back.setAttribute('aria-label',t('Nhóm hàng trước','Previous rows'));
  forward.setAttribute('aria-label',t('Nhóm hàng sau','Next rows'));
  const plusR=button(t('+ Hàng','+ Row'),()=>alter(true,1)), plusC=button(t('+ Cột','+ Column'),()=>alter(false,1));
  const minusR=button(t('Xóa hàng','Delete row'),()=>alter(true,-1)), minusC=button(t('Xóa cột','Delete column'),()=>alter(false,-1));
  const icon=path=>{
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const line=document.createElementNS(svg.namespaceURI,'path');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    line.setAttribute('d',path);svg.append(line);return svg;
  };
  const rowIcon='M3 4H21V12H3Z M3 8H21 M9 12V4 M15 12V4 M8 18H16';
  const colIcon='M4 3H12V21H4Z M8 3V21 M4 9H12 M4 15H12 M15 12H23';
  for(const [b,path,label] of [
    [plusR,rowIcon+' M12 14V22',t('Thêm hàng bên dưới','Add row below')],
    [plusC,colIcon+' M19 8V16',t('Thêm cột bên phải','Add column to the right')],
    [minusR,rowIcon,t('Xóa hàng đã chọn','Delete selected row')],
    [minusC,colIcon,t('Xóa cột đã chọn','Delete selected column')]
  ]){
    b.setAttribute('aria-label',b.textContent);
    b.title=label;
    b.replaceChildren(icon(path),el('span','',b.textContent.replace(/^\+ /,'')));
  }
  const add=el('div','oe-sheet-group'),remove=el('div','oe-sheet-group');
  add.append(plusR,plusC);remove.append(minusR,minusC);
  bar.append(add,remove);
  const entry=el('div','oe-entry'),ref=button('',()=>select()),valueBar=field('textarea',t('Nội dung ô','Cell contents'));
  ref.title=t('Đến ô đang chọn','Go to selected cell');
  valueBar.rows=1;valueBar.placeholder=t('Nhập nội dung ô','Enter cell contents');
  entry.append(ref,icon('M12 20H21 M16 4L20 8 M3 21L8 20L21 7Q22 6 18 3Q17 2 16 3L4 16Z'),valueBar);
  const tab=el('span','oe-sheet-tab',t('Trang tính 1','Sheet 1'));
  tab.prepend(icon('M3 4H21V20H3Z M3 9H21 M3 14H21 M9 9V20 M15 9V20'));
  foot.append(tab,status,back,pages,forward);
  const print=el('div','oe-print');
  root.append(entry,grid,foot,el('p','oe-note',t('Chỉ sửa giá trị của trang tính đầu tiên. Dán bảng bằng Ctrl + V. Công thức nhập vào được giữ dưới dạng chữ.','Edit values on the first worksheet. Paste a table with Ctrl + V. Formulas entered here are stored as text.')),print);
  const pageStart=()=>Math.floor(row/pageSize)*pageSize;
  const address=(r,c)=>column(c)+(r+1);
  const fmt=new Intl.NumberFormat(t('vi','en'),{maximumSignificantDigits:12});
  let active;
  function info(){
    const name=address(row,col);
    if(!grid.contains(active)||ref.textContent!==name){
      grid.querySelectorAll('.oe-current').forEach(cell=>cell.classList.remove('oe-current'));
      const table=grid.firstChild,tr=table.tBodies[0].rows[row-pageStart()];
      active=tr.cells[col+1].firstChild;
      active.parentElement.classList.add('oe-current');
      tr.cells[0].classList.add('oe-current');
      table.tHead.rows[0].cells[col+1].classList.add('oe-current');
      ref.textContent=name;
      ref.setAttribute('aria-label',ref.title+' '+name);
    }
    if(valueBar.value!==rows[row][col])valueBar.value=rows[row][col];
    if(active.value!==rows[row][col])active.value=rows[row][col];
    let sum=0;
    for(const r of rows){
      const s=r[col].trim().replace(',','.');
      if(/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s))sum+=Number(s);
    }
    status.textContent=t('Tổng cột ','Column total ')+column(col)+' = '+(Number.isFinite(sum)?fmt.format(sum):'—');
  }
  function table(start,end,staticOnly){
    const box=el('table');
    const line=box.createTHead().insertRow();
    line.append(el('th'));
    for(let i=0;i<width;i++)line.append(el('th','',column(i)));
    const body=box.createTBody();
    for(let r=start;r<end;r++){
      const tr=body.insertRow();
      tr.append(el('th','',r+1));
      rows[r].forEach((value,c)=>{
        const td=tr.insertCell();
        if(staticOnly){td.textContent=value;return}
        const input=field('textarea',address(r,c));
        input.dataset.row=r;input.dataset.col=c;input.value=value;input.rows=1;
        td.append(input);
      });
    }
    return box;
  }
  window.addEventListener('beforeprint',()=>print.replaceChildren(table(0,rows.length,true)),{signal});
  window.addEventListener('afterprint',()=>print.replaceChildren(),{signal});
  function draw(focus=true){
    const start=pageStart(),end=Math.min(start+pageSize,rows.length);
    grid.replaceChildren(table(start,end,false));
    plusR.disabled=rows.length>=limits.rows;plusC.disabled=width>=limits.cols;
    minusR.disabled=rows.length===1;minusC.disabled=width===1;
    pages.textContent=(start+1)+'–'+end+' / '+rows.length;
    back.hidden=forward.hidden=pages.hidden=rows.length<=pageSize;
    back.disabled=start===0;forward.disabled=end===rows.length;
    info();
    if(focus)select();
  }
  function select(){
    const input=grid.querySelector('[aria-label="'+address(row,col)+'"]');
    input.focus();input.select();
  }
  function jump(delta){
    row=Math.min(rows.length-1,Math.max(0,pageStart()+delta*pageSize));draw();
  }
  function alter(isRow,dir){
    const erased=dir>0?[]:isRow?rows[row]:rows.map(r=>r[col]);
    if(erased.some(Boolean)&&!confirm(t('Xóa cả dữ liệu đã chọn?','Delete these values?')))return;
    if(isRow){
      if(dir>0)rows.splice(++row,0,Array(width).fill(''));
      else {rows.splice(row,1);row=Math.min(row,rows.length-1)}
    }else{
      width+=dir;
      if(dir>0){col++;for(const r of rows)r.splice(col,0,'')}
      else {for(const r of rows)r.splice(col,1);col=Math.min(col,width-1)}
    }
    chars-=erased.reduce((n,v)=>n+v.length,0);
    message.textContent='';
    draw();onChange();
  }
  function locate(input){row=+input.dataset.row;col=+input.dataset.col}
  const warn=()=>{message.textContent=t('Vượt giới hạn. Hãy chia bảng thành các phần nhỏ hơn.','Size limit reached. Try a smaller range.')};
  grid.addEventListener('focusin',e=>{if(e.target.matches('textarea')){locate(e.target);info()}},{signal});
  grid.oninput=valueBar.oninput=e=>{
    const input=e.target;
    if(input!==valueBar)locate(input);
    const n=chars-rows[row][col].length+input.value.length;
    if(n>limits.text||input.value.length>limits.cell){
      input.value=rows[row][col];warn();return;
    }
    chars=n;rows[row][col]=input.value;message.textContent='';info();onChange();
  };
  valueBar.onkeydown=e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();select()}
  };
  grid.onkeydown=e=>{
    if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||!['Enter','ArrowUp','ArrowDown'].includes(e.key))return;
    if(e.shiftKey&&e.key==='Enter')return;
    e.preventDefault();
    const start=pageStart();
    row=Math.max(0,Math.min(rows.length-1,row+(e.key==='ArrowUp'?-1:1)));
    if(start===pageStart())select();else draw();
  };
  grid.onpaste=e=>{
    const text=e.clipboardData?.getData('text/plain');
    if(!text||!/[\t\r\n]/.test(text))return;
    e.preventDefault();
    locate(e.target);
    if(text.length>limits.text+limits.rows*(limits.cols+1))return warn();
    const lines=text.replace(/\r\n?/g,'\n').replace(/\n$/,'').split('\n');
    if(row+lines.length>limits.rows)return warn();
    const cells=lines.map(s=>s.split('\t'));
    let total=chars,max=width;
    for(const [i,line] of cells.entries()){
      max=Math.max(max,col+line.length);
      if(max>limits.cols)return warn();
      for(const [j,value] of line.entries()){
        if(value.length>limits.cell)return warn();
        total+=value.length-(rows[row+i]?.[col+j]?.length||0);
      }
    }
    if(total>limits.text)return warn();
    width=max;chars=total;
    while(rows.length<row+cells.length)rows.push([]);
    for(const r of rows)while(r.length<width)r.push('');
    cells.forEach((line,i)=>rows[row+i].splice(col,line.length,...line));
    message.textContent='';draw();onChange();
  };
  draw(false);
}

function deck({root,bar,message,content,onChange,t,signal}){
  const {slides}=content;
  if(!slides.length)slides.push({title:'',body:''});
  let index=0;
  const frame=el('div','oe-deck'), rail=el('nav','oe-rail'), page=el('div','oe-page');
  rail.setAttribute('aria-label',t('Danh sách trang chiếu','Slides'));
  const title=field('input',t('Tiêu đề trang chiếu','Slide title'));
  const body=field('textarea',t('Nội dung trang chiếu','Slide body'));
  title.placeholder=t('Nhập tiêu đề','Add a title');body.placeholder=t('Nhập nội dung…','Add slide text…');
  title.maxLength=limits.title;body.maxLength=limits.body;
  const add=button(t('+ Trang chiếu','+ Slide'),()=>{
    slides.splice(++index,0,{title:'',body:''});render();title.focus();onChange();
  });
  const duplicate=button(t('Nhân bản','Duplicate slide'),()=>{
    const copy={...slides[index]};
    const total=slides.reduce((sum,s)=>sum+s.title.length+s.body.length,0);
    if(total+copy.title.length+copy.body.length>limits.text){
      message.textContent=t('Không đủ chỗ cho bản sao. Hãy rút gọn nội dung.','Not enough space for a copy. Shorten the slide text.');return;
    }
    slides.splice(++index,0,copy);render();title.focus();title.select();onChange();
  });
  const remove=button(t('Xóa trang','Delete slide'),()=>{
    if((title.value||body.value)&&!confirm(t('Xóa trang chiếu này?','Delete this slide?')))return;
    slides.splice(index,1);index=Math.min(index,slides.length-1);render();onChange();
  });
  const count=el('span','oe-count');
  const dialog=el('dialog','oe-show');
  const preview=el('div','oe-page'), prev=button(t('Trước','Previous'),()=>move(-1));
  const next=button(t('Sau','Next'),()=>move(1)),exit=button(t('Đóng','Close'),()=>dialog.close());
  const controls=el('div','oe-bar'), counter=el('span');
  controls.append(prev,counter,next,exit);dialog.append(preview,controls);
  const play=button(t('Trình chiếu','Present'),()=>{present();dialog.showModal()});
  function tool(control,d){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
    const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('d',d);
    svg.append(path);
    const label=control.textContent;
    control.setAttribute('aria-label',label);control.title=label;
    control.replaceChildren(svg,el('span','',label.replace(/^\+ /,'')));
  }
  tool(add,'M14 5H3v14h18v-8M18 2v6m-3-3h6M7 10h5m-5 4h9');
  tool(duplicate,'M8 9h13v11H8zM5 15H3V4h13v2M12 14h5M14.5 11.5v5');
  tool(remove,'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7');
  tool(play,'M3 4h18v13H3zM12 17v4m-4 0h8M10 8l5 2.5-5 2.5z');
  count.setAttribute('aria-live','polite');
  bar.append(add,duplicate,remove,count,play);
  const print=el('div','oe-print');
  page.append(title,body);frame.append(rail,page);root.append(frame,dialog,print);
  function nodes(slide){
    return [el('h2','',slide.title),el('div','',slide.body)];
  }
  window.addEventListener('beforeprint',()=>print.replaceChildren(...slides.map(slide=>{
    const out=el('section');out.append(...nodes(slide));return out;
  })),{signal});
  window.addEventListener('afterprint',()=>print.replaceChildren(),{signal});
  function present(){
    preview.replaceChildren(...nodes(slides[index]));
    preview.scrollTop=0;
    counter.textContent=(index+1)+' / '+slides.length;
    prev.disabled=index===0;next.disabled=index===slides.length-1;
  }
  function move(d){
    index=Math.max(0,Math.min(slides.length-1,index+d));render();present();
  }
  dialog.onkeydown=e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1)}
  };
  const name=i=>(i+1)+'. '+(slides[i].title||t('Chưa có tiêu đề','Untitled'));
  function thumbnail(tab,i){
    tab.title=name(i);tab.setAttribute('aria-label',tab.title);
    const mini=tab.lastChild;
    mini.firstChild.textContent=slides[i].title||title.placeholder;
    mini.lastChild.textContent=slides[i].body.slice(0,160);
  }
  function select(i){
    index=i;render();rail.children[index].focus({preventScroll:true});
  }
  rail.onkeydown=e=>{
    const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];
    if(!offset)return;
    e.preventDefault();
    select(Math.min(slides.length-1,Math.max(0,index+offset)));
  };
  function render(){
    if(rail.children.length!==slides.length){
      rail.replaceChildren(...slides.map((_,i)=>{
        const tab=button('',()=>select(i)),mini=el('span','oe-mini');
        mini.append(el('strong'),el('span'));
        tab.append(el('span','oe-number',i+1),mini);
        thumbnail(tab,i);
        return tab;
      }));
    }
    for(let i=0;i<rail.children.length;i++){
      const tab=rail.children[i];
      tab.setAttribute('aria-current',String(i===index));
      tab.tabIndex=i===index?0:-1;
    }
    const current=rail.children[index];
    // Keep the active thumbnail in view without scrolling the whole editor.
    if(current.offsetTop<rail.scrollTop)rail.scrollTop=current.offsetTop;
    if(current.offsetTop+current.offsetHeight>rail.scrollTop+rail.clientHeight)rail.scrollTop=current.offsetTop+current.offsetHeight-rail.clientHeight;
    if(current.offsetLeft<rail.scrollLeft)rail.scrollLeft=current.offsetLeft;
    if(current.offsetLeft+current.offsetWidth>rail.scrollLeft+rail.clientWidth)rail.scrollLeft=current.offsetLeft+current.offsetWidth-rail.clientWidth;
    count.textContent=(index+1)+' / '+slides.length;
    remove.disabled=slides.length===1;add.disabled=duplicate.disabled=slides.length>=limits.slides;
    title.value=slides[index].title;body.value=slides[index].body;message.textContent='';
  }
  body.oninput=title.oninput=()=>{
    let n=title.value.length+body.value.length;
    slides.forEach((s,i)=>{if(i!==index)n+=s.title.length+s.body.length});
    if(n>limits.text){
      title.value=slides[index].title;body.value=slides[index].body;
      message.textContent=t('Bộ trang chiếu đã đạt giới hạn văn bản.','The slide deck has reached its text limit.');return;
    }
    message.textContent='';
    slides[index]={title:title.value,body:body.value};
    thumbnail(rail.children[index],index);
    onChange();
  };
  render();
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
  throw Error(t('Hãy chọn ảnh PNG, JPEG hoặc WebP hợp lệ.','Choose a valid PNG, JPEG or WebP image.'));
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
