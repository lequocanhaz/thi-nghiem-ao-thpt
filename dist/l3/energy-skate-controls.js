import {skateAt,skateTime,skateFields,locate} from './energy-sample.js?v=134';
import {drawSkatePlot} from './energy-skate-plot.js?v=133';

const bars=[
  ['kineticJ',['Động năng','Kinetic energy']],
  ['potentialJ',['Thế năng','Potential energy']],
  ['totalJ',['Cơ năng','Total energy']]
];

function diagram() {
  return `<div data-skate-board hidden>
    <svg viewBox="0 0 1000 418" aria-hidden="true">
      <path fill="#91bdfa" d="M75 100A425 212.5 0 0 0 925 100V369H75Z"/>
      <path d="M35 100H75A425 212.5 0 0 0 925 100H965" stroke-width="28" stroke="#244bc3" fill="none"/>
      <path d="M35 91H84A416 203.5 0 0 0 916 91H965" stroke-width="10" stroke="#ffbb59" fill="none"/>
      <path stroke="#305681" stroke-dasharray="6 8" stroke-width="3" data-skate-level/>
      <g data-skate-figure stroke-linecap="round">
        <path d="M-39 -15H39" stroke="#17459e" stroke-width="10"/>
        <circle cx="-28" cy="-6" r="6"/><circle cx="28" cy="-6" r="6"/>
        <g stroke="#c3aaa2" stroke-width="1.7" fill="#fffaf5">
          <ellipse cx="-8" cy="-25" rx="7" ry="5"/><ellipse cx="8" cy="-25" rx="7" ry="5"/>
          <ellipse cx="-28" cy="-46" rx="10" ry="7"/><ellipse cx="28" cy="-46" rx="10" ry="7"/>
          <ellipse cy="-42" rx="26" ry="20"/>
          <circle cx="-25" cy="-108" r="7"/><circle cx="25" cy="-108" r="7"/>
          <path d="M-42 -77Q-42 -112 0 -112T42 -77Q42 -47 0 -48T-42 -77Z"/>
        </g>
        <g fill="#492826"><circle cx="-12" cy="-84" r="5"/><circle cx="12" cy="-84" r="5"/></g>
        <g fill="white"><circle cx="-12" cy="-86" r="2"/><circle cx="12" cy="-86" r="2"/></g>
        <g fill="#ffadba"><ellipse cx="-20" cy="-75" rx="7" ry="5"/><ellipse cx="20" cy="-75" rx="7" ry="5"/></g>
        <path d="M-14 -95l6 -2 M14 -95l-6 -2 M-5 -76q3 5 5 0q2 5 5 0 M0 -78v2 M-1 -69h2"
          stroke="#492826" stroke-width="2.4" fill="none"/>
        <path d="M-23 -77l-2 4m6 -4l-2 4m6 -4l-2 4m34 -4l-2 4m6 -4l-2 4m6 -4l-2 4"
          stroke="#603134" stroke-width="1.4"/>
      </g>
    </svg>
  </div>`;
}

export function mountSkate(host,{dispatch,getState,t,labTime}) {
  const life=new AbortController();
  const on=(node,event,fn)=>node.addEventListener(event,fn,{signal:life.signal});
  const fmt=new Intl.NumberFormat(t(['vi-VN','en-US']),{maximumFractionDigits:3});
  const number=x=>fmt.format(Number(x.toFixed(3)));
  const field=([key,f])=>`<label>${t(f.label)}
      <input type="number" data-skate-field="${key}" min="${f.min}" max="${f.max}" step="${f.step}" inputmode="decimal"> ${f.unit}</label>`;
  host.innerHTML=`<section class="skate-lab">
    <div class="skate-meters">${bars.map(([key,label])=>`<div class="skate-meter skate-${key}">
      <span>${t(label)}</span><strong data-skate-stat="${key}"></strong><i><b></b></i></div>`).join('')}</div>
    ${diagram()}
    <div class="skate-strip"><button type="button" data-skate-play></button>
      <label><span>${t(['Vị trí','Position'])}</span>
      <input type="range" min="0" max="1000" step="1" data-skate-seek></label>
    </div>
    <div class="skate-fields">${Object.entries(skateFields).map(field).join('')}</div>
    <p class="skate-hint">${t(['Kéo Chiikawa hoặc chọn mốc 1–5. Dừng để ghi số đo.','Drag Chiikawa or select marks 1–5. Pause to record a reading.'])}</p>
  </section>`;
  const q=sel=>host.querySelector(sel);
  const board=q('[data-skate-board]'), figure=q('[data-skate-figure]'), level=q('[data-skate-level]');
  const meters=q('.skate-meters'), strip=q('.skate-strip'), play=q('[data-skate-play]'), seek=q('[data-skate-seek]');
  const fields=[...host.querySelectorAll('[data-skate-field]')];
  const values=bars.map(([key])=>{
    const node=q('[data-skate-stat="'+key+'"]');
    return {key,node,fill:node.parentElement.querySelector('b')};
  });
  const markers=Array.from({length:5},(_,i)=>{
    const node=document.createElement('button');
    node.type='button';
    node.textContent=node.dataset.skateMark=String(i+1);
    node.setAttribute('aria-label',t(['Mốc ','Mark '])+(i+1));
    // Zooming on touch can move a mark below the finger before the browser
    // emits click. Accept pointer clicks only if they began on that mark.
    let pressed=false;
    on(host,'pointerdown',event=>{pressed=event.target===node;});
    on(node,'pointercancel',()=>{pressed=false;});
    on(node,'click',event=>{
      if(!event.detail||pressed)commit(i/4);
      pressed=false;
    });
    return node;
  });
  let frame, startTime=0, running=false, loop=false, endLeg=2, sample, preview=null, redraw=()=>{}, output;
  let observer, previewRows, receiptTimer;
  const record=host.parentElement.querySelector('[data-practice-action=record]');
  const recordLabel=record.textContent;
  record.setAttribute('aria-label',recordLabel);
  strip.append(record);
  function previewReadout(list){
    const rows=[
      ['heightM',['Độ cao','Height'],'m'],['speedMs',['Tốc độ','Speed'],'m/s'],
      ['kineticJ',bars[0][1],'J'],['potentialJ',bars[1][1],'J'],
      ['totalJ',bars[2][1],'J'],['timeS',['Thời gian','Time'],'s']
    ];
    list.replaceChildren();
    previewRows=rows.map(([key,label,unit])=>{
      const block=document.createElement('div');
      const name=document.createElement('dt'), value=document.createElement('dd');
      name.textContent=t(label);
      block.append(name,value);
      list.append(block);
      return {key,unit,value};
    });
    refreshReadings();
  }
  function refreshReadings(){
    if(!previewRows?.[0].value.isConnected)return;
    for(const {key,unit,value} of previewRows){
      const text=number(sample[key])+' '+unit;
      if(value.textContent!==text)value.textContent=text;
    }
  }
  // Geometry, bars and the plot follow every simulation frame. Allocate
  // localized strings less often, flushing immediately on pause or drag.
  let lastReading=-Infinity;
  function show(next,animating=false) {
    sample=next;
    const now=performance.now(), read=!animating || now-lastReading>=40;
    if(read){
      lastReading=now;
      refreshReadings();
    }
    const p=sample.progress;
    seek.value=Math.round(1000*p);
    if(read)seek.setAttribute('aria-valuetext',number(1+4*p)+' / 5');
    for(const {key,node,fill} of values){
      if(read){
        const text=number(sample[key])+' J';
        if(node.textContent!==text)node.textContent=text;
        node.dataset.value=sample[key];
      }
      fill.style.transform='scaleX('+sample[key]/sample.totalJ+')';
    }
    for(const [i,mark] of markers.entries()) {
      const current=Math.abs(i/4-p)<.012;
      if(mark.getAttribute('aria-pressed')!==String(current))mark.setAttribute('aria-pressed',String(current));
    }
    if(!board.hidden){
      const a=p*Math.PI,x=500-425*Math.cos(a),y=100+212.5*Math.sin(a);
      const angle=Math.atan2(Math.cos(a),2*Math.sin(a))*180/Math.PI;
      figure.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+')');
      level.setAttribute('d','M75 '+y+'H925');
    }
    if(output && read){
      output.hidden=false;
      output.textContent='h = '+number(sample.heightM)+' m   ·   v = '+number(sample.speedMs)+' m/s   ·   t = '+number(sample.timeS)+' s';
    }
  }
  function tick(now){
    if(!running)return;
    const state=getState();
    if(state.phase!=='running')return;
    const next=skateTime(state.settings,(now-startTime)/1000,endLeg);
    if(preview===null)show(next,true);
    if(next.leg>=endLeg && preview===null){
      running=false;
      dispatch({type:'finish',elapsedS:next.timeS,leg:next.leg});
    }else frame=labTime.requestAnimationFrame(tick);
  }
  function paint(state){
    if(frame)labTime.cancelAnimationFrame(frame);
    preview=null;
    running=state.phase==='running';
    const start=skateAt(state.settings,state.progress,state.leg);
    endLeg=loop?Infinity:2+2*Math.floor(start.leg/2);
    show(start);
    for(const input of fields){
      input.disabled=running;
      input.value=state.settings[input.dataset.skateField];
    }
    play.textContent=t(running?['Ⅱ  Dừng','Ⅱ  Pause']:state.progress===0&&start.leg>0?['↻  Trượt lại','↻  Again']:
      state.progress>0?['▶  Tiếp tục','▶  Resume']:['▶  Trượt','▶  Ride']);
    play.setAttribute('aria-pressed',String(running));
    if(running){
      startTime=labTime.performance.now()-start.timeS*1000;
      frame=labTime.requestAnimationFrame(tick);
    }
  }
  function inspect(p){
    preview=p;
    show(skateAt(getState().settings,p));
    redraw();
  }
  function cancel(){
    preview=null;
    const s=getState();
    show(running?skateTime(s.settings,(labTime.performance.now()-startTime)/1000,endLeg):skateAt(s.settings,s.progress,s.leg));
    redraw();
  }
  function commit(progress){
    preview=null;
    if(!dispatch({type:'seek',progress}))cancel();
  }
  function toggle(){
    dispatch(running?{type:'pause',progress:sample.progress,leg:sample.leg}:{type:'start'});
  }
  const track=board.querySelector('svg');
  let hold;
  const trackPoint=event=>{
    const rect=track.getBoundingClientRect();
    const x=(event.clientX-rect.left)*1000/rect.width;
    const y=(event.clientY-rect.top)*418/rect.height;
    return locate({x:(x-500)/42.5,y:(312.5-y)/42.5});
  };
  on(track,'pointerdown',event=>{
    if(event.button!==0||hold)return;
    hold={id:event.pointerId,x:event.clientX,y:event.clientY,rider:figure.contains(event.target)};
    track.setPointerCapture(hold.id);
  });
  on(track,'pointermove',event=>{
    if(hold?.id!==event.pointerId)return;
    if(Math.hypot(event.clientX-hold.x,event.clientY-hold.y)>4)hold.moved=true;
    if(hold.moved)inspect(trackPoint(event));
  });
  on(track,'pointerup',event=>{
    if(hold?.id!==event.pointerId)return;
    if(!hold.moved && hold.rider)toggle();
    else commit(trackPoint(event));
    hold=null;
  });
  on(track,'lostpointercapture',event=>{
    if(hold?.id===event.pointerId){hold=null;cancel();}
  });
  on(play,'click',toggle);
  on(seek,'input',()=>inspect(Number(seek.value)/1000));
  on(seek,'change',()=>commit(Number(seek.value)/1000));
  on(seek,'pointercancel',cancel);
  on(seek,'pointerup',()=>{if(preview===null)commit(Number(seek.value)/1000);});
  for(const input of fields)on(input,'change',()=>{
    const key=input.dataset.skateField;
    const value=input.valueAsNumber;
    dispatch({type:'setting',key,value:Number.isFinite(value)?value:null});
    input.value=getState().settings[key];
  });
  function flatMarkers(){
    markers.forEach((mark,i)=>{
      const a=Math.PI*i/4;
      mark.style.left=(50-42.5*Math.cos(a))+'%';
      mark.style.top=(100*(165+202*Math.sin(a))/418)+'%';
      mark.hidden=false;
      board.append(mark);
    });
  }
  flatMarkers();
  return {
    paint,toggle,inspect,commit,cancel,markers,flatMarkers,previewReadout,
    recorded(){
      clearTimeout(receiptTimer);
      record.dataset.saved='';
      receiptTimer=setTimeout(()=>{delete record.dataset.saved;},1150);
    },
    // Keep a single physical clock. Turning Loop off lets this trip finish
    // at the left lip and never jumps to a previously recorded state.
    setReplay(enabled){
      loop=enabled;
      if(running)endLeg=enabled?Infinity:2+2*Math.floor(sample.leg/2);
    },
    skateSample:()=>sample, drawSkatePlot,
    getVisualTime:()=>sample.timeS,
    viewReserve:()=>Math.max(114,strip.getBoundingClientRect().bottom-host.querySelector('.practice-three-stage').getBoundingClientRect().bottom+18),
    connectView(shell,stage,refresh){
      output=shell.querySelector('.practice-live-reading');
      shell.querySelector('[data-practice-pause]').hidden=true;
      stage.before(meters);
      stage.after(board);
      board.after(strip);
      strip.after(host.querySelector('.practice-flat-plot'));
      observer=new ResizeObserver(()=>{
        record.textContent=shell.clientWidth<445?t(['Ghi','Save']):recordLabel;
      });
      observer.observe(shell);
      redraw=refresh;
      show(sample);
    },
    setSpatialMode(enabled){if(!enabled){flatMarkers();show(sample);}},
    destroy(){running=false;clearTimeout(receiptTimer);observer?.disconnect();labTime.cancelAnimationFrame(frame);life.abort();}
  };
}
