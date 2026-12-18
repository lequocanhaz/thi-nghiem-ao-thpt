// Commands in this palette are fixed strings, never imported markup.
import {button,node,t,field,popup} from './common.js';
import {equation} from './math.js';

const commands=list=>list.split(' ').map(s=>'\\'+s);
export function symbolSets(){
  return [
    [t('Chữ Hy Lạp','Greek letters'),commands('alpha beta gamma delta varepsilon zeta eta theta iota kappa lambda mu nu xi pi rho sigma tau upsilon varphi chi psi omega epsilon phi vartheta varrho varpi varsigma varkappa')],
    [t('Chữ hoa','Capitals'),commands('Gamma Delta Theta Lambda Xi Pi Sigma Upsilon Phi Psi Omega')],
    [t('Phép tính','Operations'),commands('pm mp times div cdot circ ast oplus otimes odot sum prod int iint iiint oint oiint oiiint partial nabla infty propto hbar ell')],
    [t('Quan hệ','Relations'),commands('le ge ne approx equiv simeq sim cong ll gg in notin subset subseteq supset supseteq emptyset forall exists cup cap therefore because angle perp parallel')],
    [t('Mũi tên','Arrows'),commands('to leftarrow leftrightarrow Rightarrow Leftarrow Leftrightarrow longrightarrow longleftarrow rightleftharpoons mapsto uparrow downarrow')],
    [t('Đơn vị','Units'),['{}^{\\circ}','{}^{\\circ}\\mathrm{C}','\\Omega',...['m','s','kg','mol','Hz','N','Pa','J','W','A','V','C','F','H','T','K','m/s','m/s^2','kg/m^3'].map(s=>'\\mathrm{'+s+'}')]]
  ];
}
export function symbolPicker(head,shelf,insert,reset){
  const sets=symbolSets(),picker=node('select','eq-symbols'),label=t('Ký hiệu','Symbols');
  picker.setAttribute('aria-label',label);
  picker.add(new Option(label,''));
  sets.forEach(([name],i)=>picker.add(new Option(name,i)));
  picker.onchange=()=>{
    if(picker.value===''){reset();return}
    const list=sets[Number(picker.value)][1];
    for(const b of head.parentElement.querySelectorAll('.eq-groups button'))b.setAttribute('aria-pressed','false');
    shelf.classList.add('symbols');
    shelf.replaceChildren(...list.map(tex=>{
      const b=button('',()=>insert(tex),'',tex);
      b.innerHTML=equation(tex).html;return b;
    }));
  };
  head.append(picker);
  return ()=>{picker.value='';shelf.classList.remove('symbols')};
}

const expression='.eq,.eq-review';
export function equationIndex(host,paper,onEdit,signal){
  const title=t('Danh sách công thức','Equation list');
  const bar=host.querySelector('.doc-status');
  const showAll=button('',()=>open(),'eq-count',title);
  bar.insertBefore(showAll,bar.querySelector('.paper-size'));
  function count(){
    const total=paper.querySelectorAll(expression).length,missing=paper.querySelectorAll('.eq-review').length;
    showAll.hidden=total===0;
    showAll.textContent='∑ '+total+(missing?' · ! '+missing:'');
    showAll.classList.toggle('needs-review',!!missing);
    showAll.title=title+' · '+total+(missing?' · '+missing+t(' cần đối chiếu',' to verify'):'');
    showAll.setAttribute('aria-label',showAll.title);
  }
  const observer=new MutationObserver(count);
  observer.observe(paper,{childList:true,subtree:true});
  count();signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
  function open(){
    const {body,d,show}=popup(title);
    body.classList.add('eq-index');
    const items=[...paper.querySelectorAll(expression)].map((el,i)=>{
      const tex=el.dataset.tex||'',raw=el.querySelector('math semantics')?.firstElementChild?.textContent||'';
      return {el,tex,n:i+1,text:(tex+' '+raw).toLowerCase(),marker:el.dataset.index};
    });
    const query=field(t('Tìm ký hiệu, LaTeX hoặc số thứ tự','Search symbol, LaTeX or number'),'','search');
    const filter=node('input'),row=node('label','eq-filter'),matches=node('div','eq-results'),count=node('output');
    filter.type='checkbox';row.append(filter,t('Chỉ mục cần đối chiếu','Only items needing review'));
    const missing=items.filter(i=>i.marker);
    row.hidden=!missing.length;
    const titleRow=node('div','eq-index-info');titleRow.append(row,count);
    body.append(query,titleRow,matches);
    const jump=item=>{
      d.close();
      item.el.focus({preventScroll:true});
      item.el.scrollIntoView({block:'center',inline:'nearest'});
      item.el.classList.add('eq-target');
      setTimeout(()=>item.el.classList.remove('eq-target'),2300);
    };
    function draw(){
      const q=query.value.trim().toLowerCase(),num=/^#?\d+$/.test(q)?Number(q.replace('#','')):0;
      const results=items.filter(item=>(!filter.checked||item.marker)&&
        (num?item.n===num||Number(item.marker)===num:item.text.includes(q)));
      count.textContent=results.length+' / '+items.length;
      matches.replaceChildren();
      if(!results.length){
        matches.append(node('p','muted',items.length?t('Không có kết quả.','No matches.'):t('Chưa có công thức trong văn bản.','No equations yet.')));
        return;
      }
      for(const item of results){
        const label=t('Công thức số ','Equation ')+item.n;
        const line=node('div','eq-index-row'),link=button('',()=>jump(item),'eq-jump',label);
        const preview=node('span','eq-index-preview');
        if(item.marker){
          preview.classList.add('needs-review');
          preview.textContent=item.el.textContent;
        }else{
          // Clone only the renderer's visible output. Do not rebuild 200 expressions.
          const math=item.el.querySelector('.katex-html');
          if(math){
            const wrap=node('span','katex');wrap.append(math.cloneNode(true));preview.append(wrap);
          }else preview.textContent=item.tex;
        }
        link.append(node('span','',item.n),preview);
        const edit=button(t('Sửa','Edit'),()=>{jump(item);onEdit(item.el)},'',t('Sửa mục ','Edit item ')+item.n);
        line.append(link,edit);matches.append(line);
      }
    }
    query.oninput=filter.onchange=draw;
    query.onkeydown=e=>{
      if(e.key==='Enter'&&!e.isComposing){e.preventDefault();matches.querySelector('button')?.click()}
    };
    draw();show();query.focus();
  }
  return open;
}
