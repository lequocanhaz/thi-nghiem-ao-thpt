import {measurementEntries} from '../measurement-entries.js?v=194';
import {tabletop,fail,part,op} from './precision-panel.js?v=193';

export const col=(key,vi,en,unit='')=>({key,label:[vi,en],unit});
export const round=(v,n)=>Number(v.toFixed(n));
export const step=(v,min,max,inc=1)=>Number.isFinite(v)&&v>=min&&v<=max&&
  Math.abs(Math.round((v-min)/inc)-(v-min)/inc)<1e-8;
export const running=s=>s.phase==='running';
export const complete=s=>s.phase==='complete';
export const go=s=>({type:running(s)?'stop':'start'});
export const start=(vi,en)=>({...op('start','','',go,{main:true}),
  label:s=>running(s)?['Dừng','Stop']:[vi,en]});
export const wait=['Đang đo. Chờ kết thúc hoặc bấm Dừng để chỉnh dụng cụ.',
  'Measurement in progress. Wait for completion or press Stop to adjust the equipment.'];

// One acquisition, driven by the same pause/speed/replay clock as the scene.
// A restored measurement in progress restarts at t=0. Frames never write data.
export function acquisition(duration){
  return ({labTime,dispatch,getState,redraw})=>{
    let epoch=0,job=0;
    function stop(){if(job)labTime.clearTimeout(job);job=0;}
    return {
      progress(s){
        if(!running(s))return complete(s)?1:0;
        return Math.min(1,Math.max(0,(labTime.performance.now()-epoch)/duration(s)));
      },
      onPaint(s){
        stop();
        if(!running(s))return;
        epoch=labTime.performance.now();
        job=labTime.setTimeout(()=>{
          job=0;
          if(running(getState()))dispatch({type:'finish'});
          redraw();
        },duration(s));
      },
      destroy:stop
    };
  };
}

// Keep the file format flat and numeric for the notebook. Only a deliberate
// read of a valid, completed acquisition can be saved or imported.
export function instrument(id,{defaults,columns,valid,apply,reading,duration,parts,...spec}){
  const entry=measurementEntries[id],keys=Object.keys(defaults);
  const bools=keys.filter(k=>typeof defaults[k]==='boolean');
  function validate(s){
    return !!s&&Object.getPrototypeOf(s)===Object.prototype&&Object.keys(s).length===keys.length&&
      keys.every(k=>Object.hasOwn(s,k))&&bools.every(k=>typeof s[k]==='boolean')&&
      ['idle','running','complete'].includes(s.phase)&&(!s.read||complete(s))&&!!valid(s);
  }
  const measure=s=>validate(s)&&s.read?reading(s):null;
  return tabletop({
    id,name:entry.name,prompt:entry.intro,task:entry.goal,limitations:entry.limit,
    columns,initial:()=>({...defaults}),validate,measure,
    validateReading(s,row){
      const expected=measure(s);
      return !!expected&&!!row&&Object.getPrototypeOf(row)===Object.prototype&&
        Object.keys(row).length===columns.length&&columns.every(({key})=>Number.isFinite(row[key])&&row[key]===expected[key]);
    },
    apply(s,a){
      if(!validate(s)||typeof a?.type!=='string')return fail();
      return apply(s,a)??fail();
    }
  },{
    parts:parts.map(([key,vi,en])=>part(key,vi,en,s=>s[key])),
    formula:entry.formula,limit:entry.limit,controller:acquisition(duration),values:(s,fmt,str)=>columns.slice(0,3).map(c=>[str(c.label[0],c.label[1]),measure(s)?.[c.key]??'—']),...spec
  });
}
