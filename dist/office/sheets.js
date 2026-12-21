import {limits} from './ooxml.js';
import {el,field,button} from './editor-controls.js';
import {ribbon} from './ribbon.js';
import {popup} from './common.js';
import {columnStatistics,numberValue} from './sheets-stats.js';
import {numericPairs,renderGraph} from './sheets-graph.js';

function column(n){
  return (n<26?'':'A')+String.fromCharCode(65+n%26);
}

export function sheet({root,bar,message,content,onChange,t,signal}){
  const sheets=content.sheets||[{name:t('Trang tính 1','Sheet 1'),rows:content.rows}];
  let sheetIndex=0,rows=sheets[0].rows;
  const activeSheet=()=>sheets[sheetIndex];
  const origin=()=>activeSheet().formulas||{};
  let width=Math.max(1,...rows.map(r=>r.length)),row=0,col=0;
  // Empty visible cells are virtual. Grow the stored sheet only on a real edit.
  function ensure(height,columns){
    width=Math.max(columns,width);
    while(rows.length<height)rows.push([]);
    for(const r of rows)while(r.length<width)r.push('');
  }
  const at=(r,c)=>rows[r]?.[c]??'';
  let chars=sheets.reduce((v,s)=>v+s.rows.reduce((n,r)=>n+r.reduce((a,x)=>a+x.length,0),0),0);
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
  const go=button(t('Đến ô','Go to'),goTo),find=button(t('Tìm','Find'),showSearch);
  for(const [b,path,label] of [
    [go,'M12 2V6 M12 18V22 M2 12H6 M18 12H22 M12 4A8 8 0 1 1 11.99 4 M12 10A2 2 0 1 1 11.99 10',t('Đến ô (Ctrl+G)','Go to cell (Ctrl+G)')],
    [find,'M18 18L22 22 M17 10A7 7 0 1 1 3 10A7 7 0 1 1 17 10Z M15 15L19 19',t('Tìm trong trang tính (Ctrl+F)','Find in sheet (Ctrl+F)')],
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
  const navigation=el('div','oe-sheet-group');
  navigation.append(go,find);
  bar.append(add,remove,navigation);
  const data=el('div','ql-actions'),view=el('div','ql-actions');
  bar.after(data,view);
  const show=ribbon(root,[[t('Trang đầu','Home'),bar],[t('Dữ liệu','Data'),data],[t('Xem','View'),view]],signal);
  const header=field('input',t('Hàng đầu là tiêu đề','First row is a header'));
  header.type='checkbox';header.checked=true;
  const label=el('label');label.append(header,header.getAttribute('aria-label'));
  const ascending=button(t('Tăng dần','Ascending'),()=>sort(1));
  const descending=button(t('Giảm dần','Descending'),()=>sort(-1));
  const sortBy=el('span','oe-sort');
  const search=field('input',t('Tìm trong trang tính','Find in sheet'));
  search.type='search';search.placeholder=search.getAttribute('aria-label');search.maxLength=limits.cell;
  search.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();findNext()}};
  const graph=button(t('Đồ thị','Chart'),showGraph);
  graph.setAttribute('aria-label',t('Đồ thị số liệu','Data chart'));
  data.append(sortBy,ascending,descending,label,search,button(t('Tìm tiếp','Find next'),findNext),graph);
  const lines=button(t('Đường lưới','Gridlines'),()=>{
    lines.setAttribute('aria-pressed',String(!grid.classList.toggle('oe-no-lines')));
  });
  lines.setAttribute('aria-pressed','true');
  const zoom=field('select',t('Thu phóng','Zoom'));
  for(const pct of [75,90,100,110,125,150,175,200])zoom.append(new Option(pct+'%',pct,false,pct===100));
  zoom.onchange=()=>{grid.firstChild.style.zoom=zoom.value+'%';active.scrollIntoView({block:'nearest',inline:'nearest'})};
  view.append(lines,zoom);
  const entry=el('div','oe-entry'),ref=button('',goTo),valueBar=field('textarea',t('Nội dung ô','Cell contents'));
  const location=field('input',t('Địa chỉ ô','Cell address'));
  location.className='oe-address';location.hidden=true;location.maxLength=12;location.placeholder='A1';
  ref.title=t('Đến ô (Ctrl+G)','Go to cell (Ctrl+G)');
  function goTo(){
    ref.hidden=true;location.hidden=false;location.value=address(row,col);
    location.focus();location.select();
  }
  location.onblur=()=>{location.hidden=true;ref.hidden=false};
  location.onkeydown=e=>{
    if(e.isComposing)return;
    if(e.key==='Escape'){message.textContent='';select();return}
    if(e.key!=='Enter')return;
    e.preventDefault();
    const parts=/^(A?[A-Z])([1-9]\d{0,2})$/.exec(location.value.trim().toUpperCase());
    if(!parts||+parts[2]>limits.rows){
      message.textContent=t('Nhập địa chỉ từ A1 đến AZ500.','Enter an address from A1 to AZ500.');
      location.select();return;
    }
    const letters=parts[1];
    message.textContent='';
    row=Number(parts[2])-1;
    col=26*(letters.length-1)+letters.charCodeAt(letters.length-1)-65;
    select();
  };
  function showSearch(){show(1);search.focus();search.select()}
  root.addEventListener('keydown',e=>{
    if(!e.ctrlKey||e.altKey||e.isComposing)return;
    if(e.key.toLowerCase()==='g'){e.preventDefault();goTo()}
    if(e.key.toLowerCase()==='f'){e.preventDefault();showSearch()}
  },{signal});
  valueBar.rows=1;valueBar.placeholder=t('Nhập nội dung ô','Enter cell contents');
  entry.append(ref,location,icon('M12 20H21 M16 4L20 8 M3 21L8 20L21 7Q22 6 18 3Q17 2 16 3L4 16Z'),valueBar);
  const tab=field('select',t('Trang tính','Worksheet'));
  tab.className='oe-sheet-tab';
  const more=button('+',()=>editSheet(true)),rename=button('✎',()=>editSheet(false));
  more.title=t('Thêm trang tính','Add worksheet');rename.title=t('Đổi tên trang tính','Rename worksheet');
  for(const b of [more,rename])b.setAttribute('aria-label',b.title);
  const book=el('div','oe-book');
  book.append(tab,rename,more);foot.append(book,status,back,pages,forward);
  function listSheets(){
    tab.replaceChildren(...sheets.map((s,i)=>new Option(s.name,i)));
    tab.value=String(sheetIndex);more.disabled=sheets.length>=32;
  }
  function switchTo(n){
    if(graphState?.dialog?.open)graphState.dialog.close();
    sheetIndex=n;rows=activeSheet().rows;
    width=Math.max(1,...rows.map(r=>r.length));row=col=0;
    message.textContent='';search.value='';
    listSheets();draw(false);grid.scrollTo(0,0);
  }
  function editSheet(add){
    const title=add?more.title:rename.title;
    const {body,d,show}=popup(title);
    const name=field('input',t('Tên trang tính','Worksheet name')),warning=el('p','bad');
    name.maxLength=31;
    let n=sheets.length+1;
    const exists=value=>sheets.some((s,i)=>(add||i!==sheetIndex)&&s.name.toLowerCase()===value.toLowerCase());
    while(exists(t('Trang tính ','Sheet ')+n))n++;
    name.value=add?t('Trang tính ','Sheet ')+n:activeSheet().name;
    const save=button(t('Lưu','Save'),()=>{
      const value=name.value.trim();
      if(!value||exists(value)||/[\\/?*:[\]]|^'|'$/.test(value)){
        warning.textContent=t('Tên không hợp lệ hoặc đã dùng.','Invalid or duplicate name.');return;
      }
      d.close();
      if(add)sheets.push({name:value,rows:[['']]});
      else activeSheet().name=value;
      content.sheets=sheets;content.rows=sheets[0].rows;
      switchTo(add?sheets.length-1:sheetIndex);onChange();
    });
    save.className='primary';
    name.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)save.click()};
    body.append(name,warning,save);show();name.select();
  }
  listSheets();tab.onchange=()=>switchTo(+tab.value);
  const original=el('div','oe-formula-original');
  const print=el('div','oe-print');
  let graphState=null;
  root.append(entry,original,grid,foot,el('p','oe-note',t('Hiển thị giá trị đã lưu. Công thức gốc chỉ để xem, ô thiếu kết quả sẽ giữ mã dưới dạng chữ.',
    'Shows saved values. Original formulas are for reference. Missing results are kept as text.')),print);
  const pageStart=()=>Math.floor(row/pageSize)*pageSize;
  const address=(r,c)=>column(c)+(r+1);
  const fmt=new Intl.NumberFormat(t('vi','en'),{maximumSignificantDigits:12});
  const collator=new Intl.Collator(t('vi','en'),{numeric:true,sensitivity:'base'});
  const number=numberValue;
  function showGraph(){
    const {body,d,show:open}=popup(t('Đồ thị số liệu','Data chart'));
    const controls=el('div','oe-chart-controls');
    const makeSelect=(labelText)=>{
      const label=el('label','oe-chart-field',labelText),select=field('select',labelText);
      label.append(select);return {label,select};
    };
    const xField=makeSelect(t('Trục X','X axis')),yField=makeSelect(t('Trục Y','Y axis'));
    const options=[];
    const metadataColumns=content.measurement?.columns||[];
    const metadataByKey=new Map(metadataColumns.map((item,index)=>[item?.key,index]));
    const hookeX=metadataByKey.get('extensionM'),hookeY=metadataByKey.get('forceN');
    for(let c=0;c<width;c++){
      const labelText=`${column(c)} · ${String(header.checked?at(0,c):'Cột '+column(c)).trim()||column(c)}`;
      options.push({c,labelText,numeric:columnStatistics(rows,c).count});
      xField.select.append(new Option(labelText,String(c)));
      yField.select.append(new Option(labelText,String(c)));
    }
    const numeric=options.filter(o=>o.numeric>=2);
    const selectedY=Number.isInteger(hookeY)&&hookeY<width?hookeY:(numeric.some(o=>o.c===col)?col:(numeric[1]?.c??numeric[0]?.c??Math.min(1,width-1)));
    const selectedX=Number.isInteger(hookeX)&&hookeX<width?hookeX:(numeric.find(o=>o.c!==selectedY)?.c??(selectedY===0?Math.min(1,width-1):0));
    xField.select.value=String(selectedX);yField.select.value=String(selectedY);
    controls.append(xField.label,yField.label);
    const chart=el('div','oe-chart');
    const help=el('p','oe-chart-help',t('Ô trống và chữ được bỏ qua. Đường nét đứt là hồi quy tuyến tính.',
      'Blank and text cells are skipped. The dashed line is the linear fit.'));
    body.append(controls,chart,help);
    const drawGraph=()=>{
      const xCol=Number(xField.select.value),yCol=Number(yField.select.value);
      const points=numericPairs(rows,xCol,yCol,{header:header.checked});
      chart.replaceChildren();
      if(points.length<2){
        chart.append(el('p','bad',t('Cần ít nhất hai hàng có số ở cả hai cột.','At least two rows need numbers in both columns.')));
        return;
      }
      const xLabel=String(header.checked?at(0,xCol):'Cột '+column(xCol)).trim()||column(xCol);
      const yLabel=String(header.checked?at(0,yCol):'Cột '+column(yCol)).trim()||column(yCol);
      const highlight=(Number.isInteger(hookeX)&&xCol===hookeX&&Number.isInteger(hookeY)&&yCol===hookeY)||(/^(?:F|Lực|force)/i.test(yLabel)&&/^(?:Δ?l|Độ dãn|extension|x)/i.test(xLabel))?t('Định luật Hooke · k là hệ số góc','Hooke’s law · k is the slope'):'';
      renderGraph(chart,{points,xLabel,yLabel,title:`${yLabel} theo ${xLabel}`,
        subtitle:t(`${points.length} điểm đo · ô không hợp lệ đã bỏ qua`,`${points.length} measured points · invalid cells skipped`),t,highlight});
    };
    xField.select.onchange=drawGraph;yField.select.onchange=drawGraph;
    graphState={dialog:d,draw:drawGraph};d.addEventListener('close',()=>{if(graphState?.dialog===d)graphState=null},{once:true});
    drawGraph();open();
  }
  function sort(dir){
    const start=header.checked?1:0,sorted=rows.slice(start);
    if(sorted.length<2)return;
    sorted.sort((a,b)=>{
      const x=(a[col]??'').trim(),y=(b[col]??'').trim();
      if(!x||!y)return Number(!x)-Number(!y);
      const left=number(x),right=number(y);
      const numeric=Number.isFinite(left),other=Number.isFinite(right);
      if(numeric!==other)return numeric?-1:1;
      return dir*(numeric?left-right:collator.compare(x,y));
    });
    if(sorted.every((r,i)=>rows[start+i]===r))return;
    const chosen=rows[row];
    const oldRows=rows.slice();
    rows.splice(start,sorted.length,...sorted);
    if(activeSheet().formulas)remap((r,c)=>[rows.indexOf(oldRows[r]),c]);
    if(chosen)row=rows.indexOf(chosen);
    message.textContent='';draw();graphState?.draw();onChange();
  }
  function findNext(){
    const query=search.value.toLowerCase();
    if(!query){search.focus();return}
    const count=rows.length*width;
    const start=row*width+Math.min(col,width-1);
    for(let i=1;i<=count;i++){
      const index=(start+i)%count,r=Math.floor(index/width),c=index%width;
      if(!at(r,c).toLowerCase().includes(query))continue;
      row=r;col=c;message.textContent='';select();return;
    }
    message.textContent=t('Không tìm thấy nội dung này.','No matches found.');
  }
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
    plusR.disabled=rows.length>=limits.rows||row>=limits.rows-1;
    plusC.disabled=width>=limits.cols||col>=limits.cols-1;
    minusR.disabled=rows.length<=1||row>=rows.length;
    minusC.disabled=width===1||col>=width;
    sortBy.textContent=t('Sắp xếp cột ','Sort column ')+column(col);
    ascending.disabled=descending.disabled=col>=width||rows.length<2+Number(header.checked);
    const value=at(row,col);
    const expression=origin()[row+':'+col];
    original.hidden=!expression;
    original.textContent=expression?t('Công thức gốc · ','Original formula · ')+expression:'';
    if(valueBar.value!==value)valueBar.value=value;
    if(active.value!==value)active.value=value;
    const stats=columnStatistics(rows,col);
    if(!stats.count){
      status.textContent=t('Cột ','Column ')+column(col)+t(' · 0 ô số · Chưa có số liệu',' · 0 numeric cells · No numeric values');
      return;
    }
    const formatted=value=>fmt.format(value);
    status.textContent=t('Cột ','Column ')+column(col)+' · '+stats.count+t(' ô số · Tổng ',' numeric cells · Total ')+formatted(stats.sum)+
      t(' · Trung bình ',' · Average ')+formatted(stats.mean)+t(' · Nhỏ nhất ',' · Min ')+formatted(stats.min)+
      t(' · Lớn nhất ',' · Max ')+formatted(stats.max);
  }
  header.onchange=info;
  function table(start,end,staticOnly){
    const box=el('table');
    const line=box.createTHead().insertRow();
    line.append(el('th'));
    const columns=staticOnly?width:Math.max(12,width,col+1);
    if(!staticOnly)box.style.zoom=zoom.value+'%';
    for(let i=0;i<columns;i++)line.append(el('th','',column(i)));
    const body=box.createTBody();
    for(let r=start;r<end;r++){
      const tr=body.insertRow();
      tr.append(el('th','',r+1));
      for(let c=0;c<columns;c++){
        const td=tr.insertCell(),value=at(r,c);
        if(staticOnly){td.textContent=value;continue}
        const input=field('textarea',address(r,c));
        const formula=origin()[r+':'+c];
        if(formula){td.classList.add('oe-has-fx');input.title=formula}
        input.dataset.row=r;input.dataset.col=c;input.value=value;input.rows=1;
        td.append(input);
      }
    }
    return box;
  }
  window.addEventListener('beforeprint',()=>print.replaceChildren(table(0,rows.length,true)),{signal});
  window.addEventListener('afterprint',()=>print.replaceChildren(),{signal});
  function draw(focus=true){
    const start=pageStart(),end=Math.min(start+pageSize,limits.rows);
    grid.replaceChildren(table(start,end,false));
    grid.firstChild.style.zoom=zoom.value+'%';
    pages.textContent=(start+1)+'–'+end+' / '+limits.rows;
    back.disabled=start===0;forward.disabled=end===limits.rows;
    info();
    if(focus)select();
  }
  function select(){
    if(!grid.querySelector('[aria-label="'+address(row,col)+'"]'))draw(false);
    else info();
    active.focus();active.select();
  }
  function jump(delta){
    row=Math.min(limits.rows-1,Math.max(0,pageStart()+delta*pageSize));draw();
  }
  function remap(fn){
    const next={};
    for(const [k,value] of Object.entries(origin())){
      const pos=fn(...k.split(':').map(Number));
      if(pos&&pos[0]>=0)next[pos.join(':')]=value;
    }
    activeSheet().formulas=next;
  }
  function forget(r,c){
    if(!origin()[r+':'+c])return;
    delete activeSheet().formulas[r+':'+c];
    const input=grid.querySelector('[aria-label="'+address(r,c)+'"]');
    if(input){input.title='';input.parentElement.classList.remove('oe-has-fx')}
  }
  function alter(isRow,dir){
    const erased=dir>0?[]:isRow?rows[row]:rows.map(r=>r[col]??'');
    if(erased.some(Boolean)&&!confirm(t('Xóa cả dữ liệu đã chọn?','Delete these values?')))return;
    ensure(isRow?row+1:1,isRow?width:col+1);
    if(activeSheet().formulas)remap((r,c)=>{
      const key=isRow?r:c,at=isRow?row:col;
      if(dir<0&&key===at)return null;
      const offset=key>at?dir:0;
      return isRow?[r+offset,c]:[r,c+offset];
    });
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
    const n=chars-at(row,col).length+input.value.length;
    if(n>limits.text||input.value.length>limits.cell){
      input.value=at(row,col);warn();return;
    }
    if(row>=rows.length||col>=rows[row].length)ensure(row+1,col+1);
    forget(row,col);
    chars=n;rows[row][col]=input.value;message.textContent='';info();graphState?.draw();onChange();
  };
  valueBar.onkeydown=e=>{
    if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();select()}
  };
  grid.onkeydown=e=>{
    if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      const {selectionStart:start,selectionEnd:end,value}=e.target;
      const step=e.key==='ArrowLeft'?-1:1;
      // Keep cursor movement inside text until the caret reaches an edge.
      const atEdge=start===end&&start===(step<0?0:value.length);
      const allSelected=start===0&&end===value.length;
      if(!atEdge&&!allSelected)return;
      col=Math.max(0,Math.min(limits.cols-1,col+step));
    }else if(e.key==='Enter'||e.key==='ArrowUp'||e.key==='ArrowDown'){
      row=Math.max(0,Math.min(limits.rows-1,row+(e.key==='ArrowUp'?-1:1)));
    }else return;
    e.preventDefault();select();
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
    ensure(row+cells.length,max);chars=total;
    cells.forEach((line,i)=>{
      line.forEach((_,j)=>forget(row+i,col+j));
      rows[row+i].splice(col,line.length,...line);
    });
    message.textContent='';draw();graphState?.draw();onChange();
  };
  draw(false);
  return {selectedRows:()=>rows,exportAdvice:()=>t('XLSX giữ giá trị của các trang tính hiện. CSV và TSV chỉ gồm trang đang chọn. Không tính lại công thức.',
    'XLSX saves visible worksheets as values. CSV and TSV use the current sheet only. Formulas are not recalculated.')};
}
