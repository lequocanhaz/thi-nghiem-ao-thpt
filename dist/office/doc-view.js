import {node,t,button,popup} from './common.js';
import {glyph} from './settings.js';

// Count visible prose only. Do not count equation markup, image data or link targets.
function prose(part){
  if(typeof part==='string')return part;
  if(part.tag==='a')return part.label;
  if(!part.kids)return ' ';
  const text=part.kids.map(prose).join('');
  return /^(p|div|li|td|th|h[1-3])$/.test(part.tag)?text+' ':text;
}

export function documentView({paper,stage,host,content,signal}){
  const work=node('div','doc-work'),nav=node('nav','doc-outline'),items=node('div','doc-sections');
  const bar=node('div','doc-status'),total=node('span','word-count'),size=node('span','paper-size');
  const title=t('Dàn ý','Outline'),wide=matchMedia('(min-width:1160px)');
  let timer,open,zoom=100;
  const guide=node('div','paper-guide');
  guide.setAttribute('aria-hidden','true');stage.prepend(guide);
  nav.setAttribute('aria-label',title);
  nav.append(node('h2','',title),items);
  work.append(nav,stage);
  host.append(work,bar);

  function sections(parent,dialog){
    const links=[];
    for(const h of paper.querySelectorAll('h1,h2,h3')){
      const label=h.textContent.trim();
      if(!label)continue;
      const b=button(label,()=>{
        dialog?.close();
        paper.focus({preventScroll:true});
        getSelection().collapse(h,0);
        h.scrollIntoView({block:'start'});
      },'outline-item');
      b.dataset.level=h.tagName.slice(1);
      links.push(b);
    }
    parent.replaceChildren(...links);
    if(!links.length)parent.append(node('p','',t('Chọn kiểu Tiêu đề để thêm mục vào dàn ý.','Use a heading style to add a section here.')));
    return links.length;
  }
  const toggle=button('',()=>{
    if(wide.matches){open=nav.hidden;update();return}
    const {body,d,show}=popup(title),list=node('div','doc-sections');
    sections(list,d);body.append(list);show();
  },'outline-toggle',title);
  toggle.append(glyph('list'),node('span','',title));
  const minus=button('−',()=>scale(zoom-10),'zoom-out',t('Thu nhỏ','Zoom out'));
  const reset=button('100%',()=>scale(100),'zoom-value',t('Trở về 100%','Reset to 100%'));
  const plus=button('+',()=>scale(zoom+10),'zoom-in',t('Phóng to','Zoom in'));
  const controls=node('div','doc-zoom');
  controls.append(minus,reset,plus);bar.append(toggle,total,size,controls);
  function scale(value){
    zoom=Math.max(70,Math.min(value,170));
    stage.style.setProperty('--doc-zoom',zoom/100);
    reset.textContent=zoom+'%';
    minus.disabled=zoom<=70;plus.disabled=zoom>=170;
  }
  function update(){
    clearTimeout(timer);
    const n=content.blocks.reduce((sum,block)=>sum+(prose(block).match(/[\p{L}\p{N}][\p{L}\p{M}\p{N}]*/gu)?.length||0),0);
    total.textContent=n.toLocaleString(t('vi-VN','en-US'))+t(' từ',n===1?' word':' words');
    const count=wide.matches?sections(items):0;
    if(open===undefined&&wide.matches)open=count>0;
    nav.hidden=!wide.matches||!open;
    if(wide.matches)toggle.setAttribute('aria-expanded',String(!nav.hidden));
    else toggle.removeAttribute('aria-expanded');
  }
  wide.addEventListener('change',update,{signal});
  signal.addEventListener('abort',()=>clearTimeout(timer));
  update();
  return {
    zoom:scale,
    toggleRuler(){guide.hidden=!guide.hidden;return !guide.hidden},
    changed(){clearTimeout(timer);timer=setTimeout(update,180)},
    page(){
      const w=parseFloat(paper.style.width),m=content.page.margin;
      guide.style.width=w+'mm';guide.style.setProperty('--paper-edge',m+'mm');
      guide.replaceChildren();
      for(let cm=0;cm*10<w-2*m;cm++){
        const mark=node('span','',String(cm));mark.style.left=(m+10*cm)+'mm';guide.append(mark);
      }
      size.textContent=content.page.paper+' · '+(content.page.landscape?t('Ngang','Landscape'):t('Dọc','Portrait'));
    }
  };
}
