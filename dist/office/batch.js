import {t,node,button,notice,popup,MiB} from './common.js';

// Process one file at a time. Each successful original and its projection
// share a single transaction. An interrupted batch never rolls back earlier
// files or silently accepts a partial equation conversion.
export function batch(files,{prepareFile,save,pathOf,refresh,openLocal}){
  if(files.length>30||files.reduce((s,f)=>s+f.size,0)>128*MiB){
    notice(t('Mỗi lượt tối đa 30 tệp và 128 MiB. Hãy chia thành nhóm nhỏ hơn.',
      'Choose up to 30 files and 128 MiB per batch. Split these into smaller groups.'),true);
    return;
  }
  const {body,d,show}=popup(t('Mở nhiều tệp','Open multiple files'));
  body.classList.add('batch-import');
  const heading=node('strong','batch-status'),note=node('small','',t(
    'Mỗi tệp tạo một bản riêng trên thiết bị. Tệp trùng tên được giữ cả hai.',
    'Each file becomes a separate local copy. Matching names are kept separately.'));
  heading.setAttribute('role','status');
  const list=node('ol','batch-list'),actions=node('div','actions'),progress=node('progress');
  progress.setAttribute('aria-label',t('Tiến độ nhập tệp','Import progress'));progress.value=0;progress.hidden=true;
  const control=new AbortController(),{signal}=control;
  let working=false,success=0;
  const close=button(t('Hủy','Cancel'),()=>d.close());
  const confirm=button(t('Nhập vào thư viện','Import to library'),start,'primary');
  const items=files.map(file=>{
    const row=node('li'),label=node('label'),check=node('input'),desc=node('div'),info=node('small');
    check.type='checkbox';check.checked=true;check.onchange=selection;
    info.textContent=file.size<MiB?Math.ceil(file.size/1024)+' KiB':(file.size/MiB).toFixed(1)+' MiB';
    desc.append(node('strong','',file.name),info);
    label.append(check,desc);row.append(label);list.append(row);
    return {file,check,row,info};
  });
  function selection(){
    const n=items.filter(x=>x.check.checked).length;
    heading.textContent=t('Đã chọn ','Selected ')+n+' / '+items.length;
    confirm.disabled=!n;
  }
  async function start(){
    if(working)return;
    working=true;
    const selected=items.filter(x=>x.check.checked);
    confirm.remove();
    close.textContent=t('Dừng nhập','Stop import');
    progress.max=selected.length;progress.hidden=false;
    for(const {row,check} of items){
      if(!check.checked)row.remove();
      check.disabled=true;
    }
    for(const {file,info,row} of selected){
      if(signal.aborted||!d.open||!body.isConnected)break;
      heading.textContent=t('Đang nhập ','Processing ')+(progress.value+1)+' / '+selected.length;
      info.textContent=t('Đang đọc trên máy…','Reading on device…');
      row.scrollIntoView({block:'nearest'});
      try{
        const item=await prepareFile(file,signal);
        if(!d.open||!body.isConnected)break;
        signal.throwIfAborted();
        if(item.preview!==undefined)throw Error(t('Chọn xem trước khi lưu.','Preview before saving.'));
        const meta=await save(file,item);
        success++;
        info.textContent=item.hint||(item.kind==='pdf'?t('Đã lưu PDF. Mở để kiểm tra trang.','PDF saved. Open to check its pages.'):t('Đã lưu trên máy','Saved locally'));
        const a=node('a','batch-open',t('Mở','Open'));
        a.href=pathOf(meta);a.setAttribute('aria-label',t('Mở ','Open ')+file.name);
        a.hidden=true;row.append(a);
      }catch(error){
        if(signal.aborted)break;
        info.className='bad';
        info.textContent=error.name==='QuotaExceededError'?t('Bộ nhớ đã đầy.','Storage full.'):
          error.name==='EquationReviewError'?t('Cần đối chiếu công thức số ','Check equation ')+error.index:
          String(error.message||t('Chưa mở được.','Cannot open.')).slice(0,240);
        const retry=button(t('Mở riêng','Open separately'),()=>{d.close();openLocal(file)},'batch-retry');
        retry.hidden=true;
        retry.setAttribute('aria-label',t('Mở riêng ','Open separately ')+file.name);row.append(retry);
      }
      progress.value++;
    }
    working=false;
    if(success)refresh();
    if(!d.open||!body.isConnected)return;
    for(const option of list.querySelectorAll('.batch-open,.batch-retry'))option.hidden=false;
    heading.textContent=t('Đã lưu ','Saved ')+success+' / '+selected.length+t(' tệp',' files');
    close.textContent=t('Xong','Done');
    progress.hidden=true;list.scrollTop=0;
    close.focus({preventScroll:true});
  }
  d.addEventListener('close',()=>{control.abort()},{once:true});
  actions.append(close,confirm);
  body.append(heading,note,progress,list,actions);selection();show();
}
