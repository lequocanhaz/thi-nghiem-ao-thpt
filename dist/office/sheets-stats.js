// Numeric projections for Sheets. This module stays independent from the DOM
// so importers, tests and future chart tools can share the same calculation.
export function numberValue(raw){
  const s=String(raw??'').trim().replace(',','.');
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
