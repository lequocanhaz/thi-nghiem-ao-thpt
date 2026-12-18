// The visual mode snapshots rendered pages. It never infers mathematical
// meaning from glyph order and never embeds the PDF in the new document.
import {t,node,button,popup,field,labeled,asData,MiB} from './common.js';
import {plain,sanitize} from './document.js';
import {png,selectedPages} from './pdf-tools.js';

async function imageBlock(canvas,limit){
  let data=await png(canvas);
  if(data.size>limit){
    data=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.91));
  }
  if(!data||data.size>limit)throw Error(t('Hình quá lớn. Chọn ít trang hơn hoặc trích một vùng.',
    'Image too large. Choose fewer pages or clip a region.'));
  const scale=Math.min(1,620/canvas.width,918/canvas.height);
  const img={tag:'img',src:await asData(data),w:Math.max(1,Math.round(canvas.width*scale)),h:Math.max(1,Math.round(canvas.height*scale))};
  return {size:data.size,block:{tag:'p',style:{textAlign:'center',marginBottom:'0pt'},kids:[img]}};
}

export async function clippedDocument(canvas){
  const doc=plain();
  doc.blocks=[(await imageBlock(canvas,4*MiB)).block,{tag:'p',kids:[{tag:'br'}]}];
  return sanitize(doc);
}
export function convertPDF({pdf,current,bookmarks,alive,textFor,create}){
  const {d,body,show}=popup(t('Chuyển PDF sang Docs','Convert PDF to Docs'));
  const range=field(t('Phạm vi trang','Page range'),String(current)),options=node('div','actions');
  range.maxLength=2000;
  options.append(button(t('Trang hiện tại','Current'),()=>{range.value=String(current)}));
  if(bookmarks.length)options.append(button(t('Trang đã đánh dấu','Bookmarks'),()=>{range.value=bookmarks.join(', ')}));
  options.append(button(t('Tất cả','All pages'),()=>{range.value='1-'+pdf.numPages}));
  const status=node('p','muted'),choices=node('div','pdf-convert-options');
  status.setAttribute('role','status');
  let render,working=false,closed=false;
  const active=()=>!closed&&alive()&&body.isConnected&&d.open;
  d.addEventListener('close',()=>{closed=true;render?.cancel()},{once:true});
  const option=(label,note,visual)=>{
    const b=button('',()=>run(visual),'pdf-docs-option');
    b.append(node('strong','',label),node('small','',note));return b;
  };
  choices.append(
    option(t('Giữ hình và công thức','Keep images and equations'),
      t('Mỗi trang là một ảnh. Giữ bố cục để xem và in, không sửa riêng được ký hiệu. Tối đa 40 trang, 10 MiB ảnh.',
        'One image per page for reading and printing. Symbols are not individually editable. Up to 40 pages and 10 MiB of images.'),true),
    option(t('Lấy chữ để chỉnh sửa','Extract editable text'),
      t('Dùng lớp chữ có sẵn. Cột, bảng và công thức có thể sai thứ tự. Hãy đối chiếu PDF trước khi dùng.',
        'Uses the existing text layer. Columns, tables and equations may be out of order. Check against the PDF.'),false)
  );
  async function run(visual){
    if(working)return;
    const controls=body.querySelectorAll('button,input');
    working=true;
    for(const el of controls)el.disabled=true;
    try{
      status.className='muted';
      const pages=selectedPages(range.value,pdf.numPages),doc=plain();
      if(visual&&pages.length>40)throw Error(t('Chọn tối đa 40 trang khi lấy ảnh.','Select up to 40 pages for images.'));
      doc.blocks=[];
      let remaining=10*MiB,pixels=0,total=0,empty=0;
      for(let i=0;i<pages.length;i++){
        if(!active())return;
        const n=pages[i]+1;
        status.textContent=t('Đang chuyển trang ','Converting page ')+n+' · '+(i+1)+' / '+pages.length;
        if(visual){
          const page=await pdf.getPage(n),canvas=node('canvas');
          if(!active())return;
          try{
            const base=page.getViewport({scale:1});
            const scale=Math.min(2.5,2400/Math.max(base.width,base.height),Math.sqrt(45e6/pages.length/(base.width*base.height)));
            if(!(scale>0&&Number.isFinite(scale)))throw Error();
            const viewport=page.getViewport({scale});
            canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
            if(!canvas.width||!canvas.height||canvas.width*canvas.height>16e6||(pixels+=canvas.width*canvas.height)>48e6)
              throw Error(t('Quá nhiều điểm ảnh. Chọn ít trang hơn.','Too many pixels. Select fewer pages.'));
            render=page.render({canvas,viewport,background:'white'});
            await render.promise;
            if(!active())return;
            const image=await imageBlock(canvas,Math.min(4*MiB,remaining));
            remaining-=image.size;
            if(i)doc.blocks.push({tag:'hr'});
            doc.blocks.push(image.block);
          }finally{
            render=null;canvas.width=canvas.height=0;
            if(n!==current)page.cleanup();
          }
        }else{
          const text=await textFor(n);
          if(!text)empty++;
          const lines=(text||t('[Trang không có lớp chữ]','[Page has no text layer]')).split(/\r?\n/);
          if((total+=text.length+24)>200000||doc.blocks.length+lines.length>11500)
            throw Error(t('Quá nhiều chữ. Chọn ít trang hơn.','Too much text. Select fewer pages.'));
          doc.blocks.push({tag:'h2',kids:[t('Trang ','Page ')+n]});
          for(const line of lines)doc.blocks.push({tag:'p',kids:[line||{tag:'br'}]});
        }
      }
      if(empty===pages.length)throw Error(t('Không có lớp chữ. Chọn “Giữ hình và công thức”.',
        'No text layer. Choose “Keep images and equations”.'));
      if(active())await create(sanitize(doc),visual?t('Ảnh trang','Page images'):t('Văn bản','Text'),active);
      if(active())d.close();
    }catch(e){
      if(active()){
        status.className='bad';
        status.textContent=e?.name==='QuotaExceededError'?t('Bộ nhớ đã đầy.','Storage full.'):
          e?.message||t('Không thể tạo tài liệu.','Unable to create document.');
      }
    }finally{
      working=false;
      for(const el of controls)el.disabled=false;
    }
  }
  body.append(labeled(t('Trang trong PDF · ','Pages in PDF · ')+pdf.numPages,range),options,
    node('small','muted',t('Ví dụ 1, 3-5. Bản mới được lưu riêng trên máy.','Example 1, 3-5. A new copy is saved locally.')),choices,status);
  show();range.focus();range.select();
}
