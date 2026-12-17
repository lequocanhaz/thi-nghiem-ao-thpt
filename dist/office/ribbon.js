import {t,button,node} from './common.js';
import {glyph} from './settings.js';

// One keyboard-accessible tab strip per editor. Panels are real commands, kept
// mounted so switching between tabs never recreates the current paper or cell.
export function ribbon(root,groups,signal){
  const strip=node('div','ql-strip'),list=node('div','ql-tabs');
  list.setAttribute('role','tablist');list.setAttribute('aria-label',t('Dải lệnh','Ribbon'));
  const file=button(t('Tệp','File'),()=>document.querySelector('#top .export-file')?.click(),'ql-file');
  const fold=button('',()=>show(active,!collapsed),'ql-fold');
  fold.append(glyph('chevron'));
  strip.append(file,list,fold);root.prepend(strip);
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
  function show(i,hide=false){
    active=i;collapsed=hide;
    groups.forEach(([,panel],j)=>{
      tabs[j].setAttribute('aria-selected',String(i===j));tabs[j].tabIndex=i===j?0:-1;
      panel.hidden=hide||i!==j;
    });
    const tab=tabs[i];
    if(tab.offsetLeft<list.scrollLeft)list.scrollLeft=tab.offsetLeft;
    if(tab.offsetLeft+tab.offsetWidth>list.scrollLeft+list.clientWidth)list.scrollLeft=tab.offsetLeft+tab.offsetWidth-list.clientWidth;
    fold.setAttribute('aria-expanded',String(!hide));
    fold.title=hide?t('Mở dải lệnh','Show ribbon'):t('Thu gọn dải lệnh','Collapse ribbon');
    fold.setAttribute('aria-label',fold.title);
  }
  list.onkeydown=e=>{
    const n=tabs.length;
    const index=({ArrowLeft:(active+n-1)%n,ArrowRight:(active+1)%n,Home:0,End:n-1})[e.key];
    if(!Number.isInteger(index))return;
    e.preventDefault();show(index);tabs[index].focus();
  };
  root.addEventListener('keydown',e=>{
    if(e.ctrlKey&&e.key==='F1'){e.preventDefault();show(active,!collapsed)}
  },{signal});
  show(0);
  return show;
}
