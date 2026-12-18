// Lucian UX/UI Prompt #048 · MIT License (c) 2026 Seokwoooo · https://lucianlabs.dev/uxui-prompt/#048
import {t,button,node} from './common.js';
import {glyph} from './settings.js';
import {canAnimate} from './motion.js';

// One keyboard-accessible tab strip per editor. Panels are real commands, kept
// mounted so switching between tabs never recreates the current paper or cell.
export function ribbon(root,groups,signal){
  const strip=node('div','ql-strip'),list=node('div','ql-tabs');
  const track=node('div','ql-track'),line=node('span','ql-line');
  line.setAttribute('aria-hidden','true');
  list.setAttribute('role','tablist');list.setAttribute('aria-label',t('Dải lệnh','Ribbon'));
  // Keep the ribbon command aligned with the editor's full File menu. The
  // download menu is still available from the dedicated Download button.
  const file=button(t('Tệp','File'),()=>document.querySelector('#top .file-button')?.click(),'ql-file');
  // The editor header owns the primary accessible File command. Keep this
  // ribbon shortcut visible while avoiding two indistinguishable landmarks
  // for screen-reader users.
  file.setAttribute('aria-label',t('Mở menu Tệp','Open File menu'));
  file.title=t('Mở menu Tệp','Open File menu');
  const fold=button('',()=>show(active,!collapsed),'ql-fold');
  fold.append(glyph('chevron'));
  track.append(list);strip.append(file,track,fold);root.prepend(strip);
  let active=0,collapsed=false;
  const tabs=groups.map(([label,panel],i)=>{
    const tab=button(label,()=>show(i),'ql-tab');
    tab.setAttribute('role','tab');tab.id='ql-tab-'+i;
    panel.classList.add('ql-pane');panel.id='ql-panel-'+i;
    panel.setAttribute('role','tabpanel');panel.setAttribute('aria-labelledby',tab.id);
    tab.setAttribute('aria-controls',panel.id);
    list.append(tab);if(!panel.parentNode)root.append(panel);
    return tab;
  });
  list.append(line);
  let sliding,drag,aligned;
  function edges(){
    const max=list.scrollWidth-list.clientWidth;
    track.classList.toggle('more-left',list.scrollLeft>4);
    track.classList.toggle('more-right',list.scrollLeft<max-4);
    list.classList.toggle('fits',max<=1);
  }
  function position(tab){
    const pad=innerWidth<=365?4:10;
    return {left:tab.offsetLeft+pad,width:Math.max(1,tab.offsetWidth-2*pad)};
  }
  function geometry(a,b,f){
    const stretch=Math.sin(f*Math.PI);
    const x=a.left+(b.left-a.left)*f-stretch*6;
    const w=a.width+(b.width-a.width)*f+stretch*26;
    return 'translateX('+x+'px) scaleX('+w+')';
  }
  function align(from,resize=false){
    if(!list.clientWidth)return; // mount happens before the editor enters the DOM
    const tab=tabs[active],to=position(tab);
    const layout=[to.left,to.width,list.clientWidth,list.scrollWidth].join('/');
    if(resize&&layout===aligned)return; // a changed font weight can resize a tab after show()
    aligned=layout;
    const moving=!!from&&canAnimate();
    sliding?.cancel();
    line.style.transform=geometry(to,to,0);
    if(moving)sliding=line.animate([0,.25,.5,.75,1].map(f=>({transform:geometry(from,to,f)})),
      {id:'qo-tabs',duration:300,easing:'cubic-bezier(.2,.8,.2,1)'});
    list.scrollTo({left:tab.offsetLeft-(list.clientWidth-tab.offsetWidth)/2,behavior:moving?'smooth':'instant'});
    edges();
  }
  const size=new ResizeObserver(()=>{if(!drag)align(null,true)});
  size.observe(list);
  for(const tab of tabs)size.observe(tab);
  // Align after a font or text scale change, even in an overflowing strip.
  document.fonts.ready.then(()=>{if(!signal.aborted)align(null,true)});
  signal.addEventListener('abort',()=>{size.disconnect();sliding?.cancel()},{once:true});
  list.addEventListener('scroll',edges,{signal,passive:true});
  function show(i,hide=false){
    const from=i!==active?position(tabs[active]):null;
    active=i;collapsed=hide;
    groups.forEach(([,panel],j)=>{
      tabs[j].setAttribute('aria-selected',String(i===j));tabs[j].tabIndex=i===j?0:-1;
      panel.hidden=hide||i!==j;
    });
    align(from);
    fold.setAttribute('aria-expanded',String(!hide));
    fold.title=hide?t('Mở dải lệnh','Show ribbon'):t('Thu gọn dải lệnh','Collapse ribbon');
    fold.setAttribute('aria-label',fold.title);
  }
  list.onkeydown=e=>{
    const n=tabs.length;
    const index=({ArrowLeft:(active+n-1)%n,ArrowRight:(active+1)%n,Home:0,End:n-1})[e.key];
    if(!Number.isInteger(index))return;
    e.preventDefault();show(index);tabs[index].focus({preventScroll:true});
  };
  // Swipe only across the tab strip, never over the document or its controls.
  // A narrow, overflowing strip keeps native horizontal scrolling instead.
  list.onpointerdown=e=>{
    if(e.pointerType!=='touch'||!e.isPrimary||!list.classList.contains('fits'))return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};
  };
  list.onpointermove=e=>{
    if(e.pointerId!==drag?.id)return;
    const dx=e.clientX-drag.x;
    if(!drag.moved&&(Math.abs(dx)<10||Math.abs(dx)<Math.abs(e.clientY-drag.y)))return;
    if(!drag.moved){list.setPointerCapture(e.pointerId);drag.moved=true;sliding?.cancel()}
    const next=active-Math.sign(dx);
    if(!tabs[next]||!dx){
      drag.target=active;
      const start=position(tabs[active]);
      line.style.transform=geometry(start,start,0);
      return;
    }
    const start=position(tabs[active]),end=position(tabs[next]);
    const f=Math.min(1,Math.abs(dx)/Math.max(1,Math.abs(end.left-start.left)));
    if(canAnimate())line.style.transform=geometry(start,end,f);
    drag.target=f>=.45?next:active;
  };
  list.onpointerup=list.onpointercancel=e=>{
    if(e.pointerId!==drag?.id)return;
    const gesture=drag;drag=null;
    if(gesture.moved)show(e.type==='pointerup'?gesture.target:active,collapsed);
  };
  // In Docs the paper is a sibling of the ribbon. Scope the shortcut to the
  // editor so that it also works with a caret on the page.
  fold.setAttribute('aria-keyshortcuts','Control+F1');
  (root.closest('#editor')||root).addEventListener('keydown',e=>{
    if(e.ctrlKey&&e.key==='F1'&&!e.isComposing){
      e.preventDefault();
      if(!collapsed&&groups[active][1].contains(e.target))tabs[active].focus({preventScroll:true});
      show(active,!collapsed);
    }
  },{signal});
  show(0);
  return show;
}
