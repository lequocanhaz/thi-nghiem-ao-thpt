import {limits} from './ooxml.js';
import {ribbon} from './ribbon.js';
import {slideThemes,knownTheme} from './slide-themes.js';
import {slideBox} from './slide-layout.js';
import {el,field,button} from './editor-controls.js';
export function deck({root,bar,message,content,onChange,t,signal}){
  const {slides}=content;
  if(!slides.length)slides.push({title:'',body:''});
  let index=0;
  const frame=el('div','oe-deck'), rail=el('nav','oe-rail'), page=el('div','oe-page');
  rail.setAttribute('aria-label',t('Danh sách trang chiếu','Slides'));
  // PowerPoint permits explicit line breaks in a heading. A single-line
  // input silently discarded them when the user edited only the body.
  const title=field('textarea',t('Tiêu đề trang chiếu','Slide title'));
  title.className='oe-slide-title';title.rows=1;
  const body=field('textarea',t('Nội dung trang chiếu','Slide body'));
  body.className='oe-slide-body';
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
  function start(i){
    index=i;render();present();dialog.showModal();
  }
  const play=button(t('Trình chiếu','Present'),()=>start(index));
  const earlier=button(t('Lên trước','Move earlier'),()=>reorder(-1));
  const later=button(t('Xuống sau','Move later'),()=>reorder(1));
  earlier.dataset.action='earlier';later.dataset.action='later';
  function reorder(offset){
    const target=index+offset;
    if(target<0||target>=slides.length)return;
    const [slide]=slides.splice(index,1);
    slides.splice(target,0,slide);
    rail.replaceChildren();select(target);onChange();
  }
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
  tool(earlier,'M4 3h16M12 21V8m-6 6 6-6 6 6');
  tool(later,'M4 21h16M12 3v13m-6-6 6 6 6-6');
  bar.append(add,duplicate,remove,earlier,later,count,play);
  const design=el('div','ql-actions oe-design'),show=el('div','ql-actions oe-present');
  const labels={
    sunrise:t('Bình minh','Sunrise'),lagoon:t('Đầm xanh','Lagoon'),
    orbit:t('Quỹ đạo','Orbit'),paper:t('Giấy trắng','Paper')
  };
  const colorize=(node,key)=>{
    const colors=slideThemes[key];
    for(const k of ['ink','paper','accent'])node.style.setProperty('--slide-'+k,'#'+colors[k]);
    colors.rings.forEach((rgb,i)=>node.style.setProperty('--ring-'+i,'#'+rgb));
    node.classList.toggle('oe-plain',key==='paper');
  };
  function apply(key){
    colorize(root,key);
    for(const choice of design.querySelectorAll('button')){
      choice.setAttribute('aria-pressed',String(choice.dataset.themeKey===key));
    }
  }
  for(const [key,label] of Object.entries(labels)){
    const choice=button(label,()=>{
      content.theme=key;apply(key);onChange();
    });
    choice.dataset.themeKey=key;
    const sample=el('span','oe-swatch','Aa');
    sample.setAttribute('aria-hidden','true');colorize(sample,key);
    choice.prepend(sample);design.append(choice);
  }
  design.append(el('small','',t('Áp dụng cho tất cả trang chiếu','Applies to all slides')));
  apply(knownTheme(content.theme)?content.theme:'sunrise');
  const first=button(t('Từ đầu','From beginning'),()=>start(0));
  const current=button(t('Từ trang hiện tại','From current slide'),()=>start(index));
  tool(first,'M3 4h18v13H3zM12 17v4m-4 0h8M8 8v5M11 8l5 2.5-5 2.5z');
  tool(current,'M3 4h18v13H3zM12 17v4m-4 0h8M10 8l5 2.5-5 2.5z');
  show.append(first,current,el('small','',t('← → chuyển trang · Esc để thoát','← → change slides · Esc to exit')));
  bar.after(design,show);
  ribbon(root,[[t('Trang đầu','Home'),bar],[t('Thiết kế','Design'),design],[t('Trình chiếu','Slide show'),show]],signal);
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
    const delta={ArrowRight:1,ArrowLeft:-1,PageUp:-1,PageDown:1,Home:-index,End:slides.length-index-1}[e.key];
    if(Number.isInteger(delta)){e.preventDefault();move(delta)}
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
    const offset={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1,Home:-index,End:slides.length-index-1}[e.key];
    if(!Number.isInteger(offset))return;
    e.preventDefault();
    if(e.altKey&&Math.abs(offset)===1){reorder(offset);return}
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
    earlier.disabled=index===0;later.disabled=index===slides.length-1;
    remove.disabled=slides.length===1;add.disabled=duplicate.disabled=slides.length>=limits.slides;
    title.value=slides[index].title;body.value=slides[index].body;message.textContent='';
    title.scrollTop=body.scrollTop=0;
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
  return {exportAdvice(){
    const dense=[],decorated=content.theme!=='paper';
    slides.forEach(({title,body},i)=>{
      if(slideBox(title,true,decorated).size<24||slideBox(body,false,decorated).size<18)dense.push(i+1);
    });
    if(!dense.length)return '';
    const pages=dense.join(', ');
    return t('Trang '+pages+' có nhiều chữ. PowerPoint sẽ dùng chữ nhỏ. Hãy cân nhắc rút gọn hoặc tách trang trước khi trình chiếu.',
      'Small text on slides '+pages+'. Consider shortening the text or splitting these slides before presenting.');
  }};
}
