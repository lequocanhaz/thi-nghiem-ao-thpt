import {numberValue,linearRegression} from './sheets-stats.js';

const svgNS='http://www.w3.org/2000/svg';
const node=(tag,attrs={})=>{
  const el=document.createElementNS(svgNS,tag);
  for(const [key,value] of Object.entries(attrs))el.setAttribute(key,String(value));
  return el;
};

export function numericPairs(rows,xCol,yCol,{header=true}={}){
  const points=[];
  const start=header?1:0;
  for(let i=start;i<(rows||[]).length;i++){
    const x=numberValue(rows[i]?.[xCol]),y=numberValue(rows[i]?.[yCol]);
    if(Number.isFinite(x)&&Number.isFinite(y))points.push({x,y,row:i+1});
  }
  return points;
}

function nice(value){
  if(!Number.isFinite(value))return '—';
  const abs=Math.abs(value);
  if(abs!==0&&(abs>=1e5||abs<1e-4))return value.toExponential(3).replace('e+','e');
  return new Intl.NumberFormat(document.documentElement.lang==='en'?'en':'vi',{maximumSignificantDigits:6}).format(value);
}

function extent(points,key){
  const values=points.map(p=>p[key]),min=Math.min(...values),max=Math.max(...values);
  if(min===max){const pad=Math.max(1,Math.abs(min)*.08);return [min-pad,max+pad]}
  const pad=(max-min)*.08;return [min-pad,max+pad];
}

export function renderGraph(container,{points,xLabel,yLabel,title,subtitle,t,highlight=''}={}){
  if(!container)throw new TypeError('Graph container is required');
  container.replaceChildren();
  const ordered=(points||[]).slice().sort((a,b)=>a.x-b.x||a.row-b.row);
  const regression=linearRegression(points);
  if(!points?.length)return {regression,svg:null};
  const svg=node('svg',{viewBox:'0 0 760 470',role:'img','aria-label':title||t?.('Đồ thị','Chart')||'Chart'});
  const titleNode=node('title');titleNode.textContent=title||'Chart';
  const desc=node('desc');desc.textContent=subtitle||`${points.length} points`;
  svg.append(titleNode,desc);
  const plot={left:74,right:24,top:38,bottom:64},w=760-plot.left-plot.right,h=470-plot.top-plot.bottom;
  const [xmin,xmax]=extent(ordered,'x'),[ymin,ymax]=extent(ordered,'y');
  const sx=x=>plot.left+(x-xmin)/(xmax-xmin)*w,sy=y=>plot.top+h-(y-ymin)/(ymax-ymin)*h;
  const grid=node('g',{'aria-hidden':'true'});
  for(let i=0;i<=5;i++){
    const fx=i/5, x=plot.left+fx*w, y=plot.top+h-fx*h;
    grid.append(node('line',{x1:x,y1:plot.top,x2:x,y2:plot.top+h,stroke:'currentColor','stroke-opacity':'.13'}));
    grid.append(node('line',{x1:plot.left,y1:y,x2:plot.left+w,y2:y,stroke:'currentColor','stroke-opacity':'.13'}));
    const xt=node('text',{x,y:plot.top+h+22,'text-anchor':'middle'});xt.textContent=nice(xmin+fx*(xmax-xmin));grid.append(xt);
    const yt=node('text',{x:plot.left-10,y:y+4,'text-anchor':'end'});yt.textContent=nice(ymin+fx*(ymax-ymin));grid.append(yt);
  }
  svg.append(grid);
  svg.append(node('line',{x1:plot.left,y1:plot.top+h,x2:plot.left+w,y2:plot.top+h,stroke:'currentColor','stroke-width':'1.6'}));
  svg.append(node('line',{x1:plot.left,y1:plot.top,x2:plot.left,y2:plot.top+h,stroke:'currentColor','stroke-width':'1.6'}));
  const line=node('polyline',{fill:'none',stroke:'var(--module-ink,#087653)','stroke-width':'2.8','stroke-linejoin':'round','points':ordered.map(p=>`${sx(p.x)},${sy(p.y)}`).join(' ')});
  svg.append(line);
  for(const p of ordered)svg.append(node('circle',{cx:sx(p.x),cy:sy(p.y),r:'5',fill:'var(--module-ink,#087653)',stroke:'var(--sheet,#fff)','stroke-width':'2'}));
  if(Number.isFinite(regression.slope)){
    const fit=node('line',{x1:sx(xmin),y1:sy(regression.slope*xmin+regression.intercept),x2:sx(xmax),y2:sy(regression.slope*xmax+regression.intercept),stroke:'var(--blue,#1769aa)','stroke-width':'2','stroke-dasharray':'8 6'});
    svg.append(fit);
  }
  const xText=node('text',{x:plot.left+w/2,y:455,'text-anchor':'middle','font-weight':'650'});xText.textContent=xLabel||'X';svg.append(xText);
  const yText=node('text',{x:18,y:plot.top+h/2,'text-anchor':'middle','font-weight':'650',transform:`rotate(-90 18 ${plot.top+h/2})`});yText.textContent=yLabel||'Y';svg.append(yText);
  container.append(svg);
  const meta=document.createElement('p');meta.className='oe-chart-meta';
  if(Number.isFinite(regression.slope)){
    const equation=`y = ${nice(regression.slope)}x ${regression.intercept<0?'−':'+'} ${nice(Math.abs(regression.intercept))}`;
    meta.textContent=(highlight?highlight+' · ':'')+equation+' · R² = '+nice(regression.r2)+' · '+points.length+(t?.(' điểm đo',' measured points')||' measured points');
  }else meta.textContent=(highlight?highlight+' · ':'')+points.length+(t?.(' điểm đo',' measured points')||' measured points');
  container.append(meta);
  return {regression,svg};
}
