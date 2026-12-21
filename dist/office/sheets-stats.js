// Numeric projections for Sheets. This module stays independent from the DOM
// so importers, tests and future chart tools can share the same calculation.
export function numberValue(raw){
  let s=String(raw??'').trim().replace(/[\u00a0\u202f\s]/g,'');
  if(!s)return NaN;
  const comma=s.lastIndexOf(','),dot=s.lastIndexOf('.');
  if(comma>=0&&dot>=0){
    if(comma>dot)s=s.replace(/\./g,'').replace(',', '.');
    else s=s.replace(/,/g,'');
  }else if(comma>=0){
    const parts=s.split(',');
    s=parts.length>2&&parts.slice(1).every(p=>/^\d{3}$/.test(p))?parts.join(''):s.replace(/,/g,'.');
  }else if((s.match(/\./g)||[]).length>1){
    const parts=s.split('.');
    if(parts.slice(1).every(p=>/^\d{3}$/.test(p)))s=parts.join('');
  }
  return /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(s)?Number(s):NaN;
}

export function columnStatistics(rows,col){
  const values=[];
  for(const row of rows||[]){
    const value=numberValue(row?.[col]);
    if(Number.isFinite(value))values.push(value);
  }
  if(!values.length)return {count:0,sum:0,mean:null,min:null,max:null};
  const sum=values.reduce((total,value)=>total+value,0);
  return {count:values.length,sum,mean:sum/values.length,min:Math.min(...values),max:Math.max(...values)};
}

// Ordinary least-squares fit for a numeric pair of columns. The calculation is
// intentionally independent from the editor so it can be reused by charts and
// future measurement reports without evaluating spreadsheet formulas.
export function linearRegression(points){
  const clean=(points||[]).filter(p=>Number.isFinite(p?.x)&&Number.isFinite(p?.y));
  const count=clean.length;
  if(count<2)return {count,slope:null,intercept:null,r2:null,residualRms:null};
  const meanX=clean.reduce((sum,p)=>sum+p.x,0)/count;
  const meanY=clean.reduce((sum,p)=>sum+p.y,0)/count;
  let xx=0,xy=0,yy=0;
  for(const p of clean){const dx=p.x-meanX,dy=p.y-meanY;xx+=dx*dx;xy+=dx*dy;yy+=dy*dy;}
  if(xx===0)return {count,slope:null,intercept:null,r2:null,residualRms:null};
  const slope=xy/xx,intercept=meanY-slope*meanX;
  const residuals=clean.map(p=>p.y-(slope*p.x+intercept));
  const ssRes=residuals.reduce((sum,v)=>sum+v*v,0);
  const r2=yy===0?1:Math.max(0,1-ssRes/yy);
  return {count,slope,intercept,r2,residualRms:Math.sqrt(ssRes/count)};
}
