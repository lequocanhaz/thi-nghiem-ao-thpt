// Keep page offsets transient. Never put document text in web storage or URLs.
import {node,button,field,t} from './common.js';
import {glyph} from './settings.js';

const fold=s=>s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replaceAll('đ','d').replace(/\s/g,'');
const maxHits=5000;
export function pageString(text){
  return text.items.map(item=>(item.str||'')+(item.hasEOL?'\n':'')).join('').trim();
}
function findInPage(items,query){
  // Do not depend on how a given PDF producer split text into glyph runs.
  const str=items.map(i=>fold(i.str||'')).join('');
  const hits=[];
  for(let i=0;hits.length<maxHits;){
    i=str.indexOf(query,i);
    if(i===-1)break;
    hits.push(i);
    i+=query.length;
  }
  return hits;
}
export function createFind({openPage,readPage,pageCount,currentPage,close}){
  const form=node('div','pdf-find'),query=field(t('Tìm trong PDF','Find in PDF'),'','search');
  form.hidden=true;
  query.maxLength=160;
  const count=node('output'),prev=button('',()=>step(-1),'',t('Kết quả trước','Previous match')),
    next=button('',()=>step(1),'',t('Kết quả tiếp','Next match')),
    cancel=button('×',close,'',t('Đóng tìm kiếm','Close search'));
  prev.append(glyph('back'));next.append(glyph('right'));
  form.append(glyph('search'),query,count,prev,next,cancel);
  let timer,session=0,needle='',results=[],active=-1,running=false,painted,foundText=false,skipped=0;
  function sync(){
    prev.disabled=next.disabled=!results.length;
    count.textContent=!needle?'':results.length?((active+1)+' / '+results.length+
      (running?'…':results.length===maxHits?'+':'')):running?t('Đang tìm…','Searching…'):
      !foundText&&!skipped?t('Không có lớp chữ','No text layer'):t('Không tìm thấy','No matches');
    if(!running&&skipped)count.textContent+=' · '+skipped+t(' trang không đọc được',' unreadable pages');
  }
  function step(by){
    if(!results.length)return;
    active=(active+by+results.length)%results.length;
    sync();
    openPage(results[active].n,true);
  }
  function paint(layer,marks,scroll=false){
    painted={layer,marks};
    marks.replaceChildren();
    if(!needle||form.hidden||!layer)return;
    const n=currentPage(),hits=results.filter(h=>h.n===n);
    if(!hits.length)return;
    // Range rectangles allow highlights inside a run (including rotated text).
    const origin=marks.getBoundingClientRect();
    let offset=0,index=0,focus,pieces=0;
    for(const el of layer.textDivs){
      if(index>=hits.length||pieces>3000)break;
      const text=el.firstChild;
      if(!text||text.nodeType!==3)continue;
      const raw=text.data,len=fold(raw).length;
      if(!len)continue;
      if(hits[index].at<offset+len){
        const map=[];
        let pos=0;
        for(const char of raw){
          for(let j=0;j<fold(char).length;j++)map.push([pos,pos+char.length]);
          pos+=char.length;
        }
        for(;index<hits.length&&hits[index].at<offset+len;index++){
          const hit=hits[index],start=hit.at-offset,end=start+needle.length;
          if(end<=0)continue;
          const r=document.createRange();
          r.setStart(text,map[Math.max(0,start)][0]);
          r.setEnd(text,map[Math.min(len,end)-1][1]);
          for(const rect of r.getClientRects()){
            const span=node('i',hit===results[active]?'selected':'');
            Object.assign(span.style,{left:(rect.left-origin.left)+'px',top:(rect.top-origin.top)+'px',
              width:rect.width+'px',height:rect.height+'px'});
            marks.append(span);
            if(hit===results[active])focus??=span;
            pieces++;
          }
          if(end>len)break;
        }
      }
      offset+=len;
    }
    if(scroll)focus?.scrollIntoView({block:'center',inline:'nearest'});
  }
  async function run(id){
    let shown=false;
    for(let n=1;n<=pageCount()&&results.length<maxHits;n++){
      if(id!==session)return;
      try{
        const content=await readPage(n);
        if(id!==session)return;
        if(!content){skipped++;continue}
        const items=content.items;
        foundText ||= items.some(i=>i.str?.trim());
        for(const at of findInPage(items,needle)){
          if(results.length>=maxHits)break;
          results.push({n,at});
        }
        if(results.length&&!shown){shown=true;active=0;openPage(results[0].n,true)}
        else if(n===currentPage()&&painted)paint(painted.layer,painted.marks);
      }catch{if(id!==session)return;skipped++}
      sync();
      if(n%10===0)await new Promise(ok=>setTimeout(ok,0));
    }
    if(id===session){running=false;sync()}
  }
  function reset(){
    session++;clearTimeout(timer);
    results=[];needle='';active=-1;skipped=0;foundText=running=false;
    painted?.marks.replaceChildren();
    sync();
  }
  function search(immediate){
    reset();
    needle=fold(query.value);
    if(!needle)return;
    running=true;sync();
    if(immediate)run(session);
    else timer=setTimeout(()=>run(session),200);
  }
  query.oninput=()=>search(false);
  query.onkeydown=e=>{
    if(e.key==='Escape'){e.preventDefault();close()}
    else if(e.key==='Enter'&&!e.isComposing){
      e.preventDefault();
      if(results.length)step(e.shiftKey?-1:1);
      else search(true);
    }
  };
  return {form,paint,clear(){painted=null},show(){form.hidden=false;query.focus();query.select();search(false)},
    hide(){form.hidden=true;reset()},destroy(){reset();painted=null}};
}
