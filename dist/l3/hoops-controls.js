import {bindCanvasViews} from './bench-views.js?v=145';
import {simulate,suggestedSpeed} from './hoops-motion.js?v=142';

export function mount(host,{getState,dispatch,t,labTime:clock,replay},settings){
  const tr=(vi,en)=>t([vi,en]), en=tr(false,true);
  const life=new AbortController(), on=(el,type,fn)=>el.addEventListener(type,fn,{signal:life.signal});
  const q=sel=>host.querySelector(sel);
  const fmt=(n,d=2)=>n.toFixed(d).replace('.',en?'.':',');
  const presets=[[3,tr('Gần','Close')],[4.19,tr('Ném phạt','Free throw')],[7.24,tr('Ba điểm','Three-point')]];
  const fields=[
    ['angleDeg',tr('Góc ném','Angle'),'°','α'],
    ['distanceM',tr('Cự ly đến rổ','Distance to hoop'),'m','d'],
    ['speedMs',tr('Tốc độ đầu','Launch speed'),'m/s','v₀']
  ];
  const aim=tr('Kéo Chiikawa để đổi cự ly. Kéo đầu mũi tên để ngắm.','Drag Chiikawa to move. Drag the arrow tip to aim.');
  host.classList.add('hoops');
  host.innerHTML=`<div class="hp-layout">
    <section class="hp-game">
      <div class="hp-toolbar">
        <div class="hp-score"><b>${tr('Vào rổ','Baskets')}</b><strong data-hp-score>0 / 0</strong></div>
        <button type="button" data-hp-wide aria-pressed="false">${tr('Toàn sân','Wide view')}</button>
        <button type="button" data-practice-fit aria-label="${tr('Đặt lại góc nhìn','Reset camera')}" title="${tr('Đặt lại góc nhìn','Reset camera')}">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 10V4h6M3 4l3 3a8 8 0 1 1-1.6 8"/></svg>
        </button>
        <select data-practice-quality aria-label="${tr('Độ nét','Quality')}"><option value="auto">${tr('Tự động','Auto')}</option><option value="fhd">Full HD</option><option value="4k">4K</option></select>
      </div>
      <div class="hp-stage">
        <canvas data-practice-canvas tabindex="0" aria-label="${aim}"></canvas>
        <div data-hp-label hidden></div>
        <div data-hp-distance hidden></div>
        <div data-hp-loader role="status">${tr('Đang mở sân bóng…','Opening the court…')}</div>
      </div>
      <div class="hp-metrics">
        <div><span>${tr('Thời gian','Time')}</span><b data-hp-time></b></div>
        <div><span data-hp-y-label></span><b data-hp-height></b></div>
        <div><span>${tr('Độ dời','Displacement')} x</span><b data-hp-x></b></div>
        <div><span>${tr('Tốc độ','Speed')} v</span><b data-hp-speed></b></div>
      </div>
    </section>
    <section class="hp-controls">
      <div class="hp-spots">${presets.map(([n,s])=>`<button type="button" data-hp-spot="${n}">${s}</button>`).join('')}</div>
      ${fields.map(([k,label,unit,letter])=>{
        const {min,max,step}=settings[k];
        return `<div class="hp-setting">
          <label for="hp-${k}"><i>${letter}</i>${label}</label>
          <div><input type="number" inputmode="decimal" id="hp-${k}" data-hp-value="${k}" min="${min}" max="${max}" step="${step}"><span>${unit}</span></div>
          <input type="range" aria-label="${label}" data-hp-range="${k}" min="${min}" max="${max}" step="${step}">
        </div>`;
      }).join('')}
      <div class="hp-play">
        <button type="button" data-hp-shoot>${tr('Ném bóng','Shoot')}</button>
        <button type="button" data-practice-pause disabled></button>
        <select data-hp-rate aria-label="${tr('Tốc độ phát','Playback speed')}">
          ${[.125,.25,.5,1].map(r=>`<option value="${r}">${String(r).replace('.',en?'.':',')}×</option>`).join('')}
        </select>
      </div>
      <div class="hp-choices">
        <label><input type="checkbox" data-hp-path checked>${tr('Quỹ đạo','Trajectory')}</label>
        <label><input type="checkbox" data-hp-loop>${tr('Lặp lại','Replay loop')}</label>
      </div>
      <div class="hp-feedback" role="status"><b data-hp-title></b><span data-hp-tip></span></div>
      <details data-hp-hints><summary>${tr('Gợi ý cách ngắm','Aiming hint')}</summary>
        <p data-hp-advice></p><button type="button" data-hp-use></button>
      </details>
    </section>
  </div>`;
  const quality=q('[data-practice-quality]'),wide=q('[data-hp-wide]'),load=q('[data-hp-loader]');
  const shoot=q('[data-hp-shoot]'),pause=q('[data-practice-pause]'),rate=q('[data-hp-rate]');
  const loop=q('[data-hp-loop]'),path=q('[data-hp-path]'),use=q('[data-hp-use]');
  const status=q('[data-hp-title]'),tip=q('[data-hp-tip]'),badge=q('[data-hp-score]');
  const stats=['time','height','x','speed'].map(k=>q('[data-hp-'+k+']'));
  const controls=fields.map(([key])=>({key,input:q('[data-hp-value='+key+']'),slider:q('[data-hp-range='+key+']')}));
  const spots=[...host.querySelectorAll('[data-hp-spot]')];
  let view,frame=0,epoch=0,plan,shown,previous,pose,advice,flight=false,stage='',elapsed=0;
  const wind=.36/.65;
  const setText=(el,v)=>{if(el.textContent!==v)el.textContent=v};
  function feedback(s,phase){
    if(stage===phase)return;
    stage=phase;
    const live=phase==='flying',won=phase==='made';
    status.parentElement.dataset.result=phase;
    status.textContent=won?tr('Vào rổ!','Basket!'):live?tr('Bóng đang bay','In flight'):
      phase==='ready'?tr('Sẵn sàng','Ready'):tr('Chưa vào rổ','Missed');
    if(phase==='ready')tip.textContent=aim;
    else if(won)tip.textContent=(plan.hitBoard?tr('Bật bảng','Off the board'):plan.hitRim?tr('Chạm vành','Off the rim'):tr('Lọt thẳng qua vành','Swish'))+' · '+fmt(plan.scoreTime,3)+' s';
    else if(live)tip.textContent=tr('Quan sát độ cao khi bóng đi qua đỉnh quỹ đạo.','Watch the height as the ball passes its apex.');
    else if(plan.exit==='rest')tip.textContent=tr('Bóng kẹt ở vành. Thử thay đổi tốc độ.','The ball wedged at the rim. Change the speed.');
    else if(plan.exit==='out')tip.textContent=tr('Bóng đã ra ngoài vùng đo của nửa sân.','The ball left the monitored half court.');
    else if(plan.hitRim)tip.textContent=tr('Bóng bật vành. Thử chỉnh tốc độ từng 0,01 m/s.','The ball hit the rim. Adjust the speed in 0.01 m/s steps.');
    else if(plan.hitBoard)tip.textContent=tr('Bóng bật bảng. Thử giảm tốc độ đầu.','Off the board. Try lowering the speed.');
    else if(plan.peakM<3.048||plan.at(plan.duration).x<0)tip.textContent=tr('Bóng chưa tới vành. Thử ném mạnh hơn hoặc đứng gần hơn.','Short of the rim. Increase speed or move closer.');
    else tip.textContent=tr('Thử đổi góc ném hoặc mở gợi ý để tìm tốc độ phù hợp.','Change the angle or open the hint to find a suitable speed.');
  }
  function render(t=elapsed){
    if(!shown||!plan)return;
    const playing=shown.phase==='flying',active=playing||shown.phase==='done';
    const time=active?Math.max(0,Math.min(t,plan.duration)):0;
    const p=plan.at(time);
    const scored=plan.scored&&time>=plan.scoreTime;
    const phase=scored?'made':playing?'flying':active?'missed':'ready';
    pose={position:{...p,t:time}};
    feedback(shown,phase);
    setText(stats[0],fmt(time,3)+' s');
    setText(q('[data-hp-y-label]'), !active||t<0?tr('Lúc rời tay','Release y'):tr('Độ cao y','Height y'));
    setText(stats[1],fmt(p.y)+' m');
    setText(stats[2],fmt(p.x+shown.distanceM)+' m');
    setText(stats[3],fmt(Math.hypot(p.vx,p.vy))+' m/s');
    setText(badge,(shown.baskets+Number(playing&&scored))+' / '+(shown.attempts+Number(playing)));
    view?.show(shown,plan,time,playing?Math.min(1,(t+wind)/wind):active?1:0,scored);
  }
  function tick(stamp){
    frame=0;
    if(!flight||life.signal.aborted)return;
    elapsed=(stamp-epoch)/1000-wind;
    render();
    if(elapsed>=plan.duration) {
      if(!dispatch({type:'finish',elapsedS:plan.duration})){
        flight=false;shoot.disabled=false;pause.disabled=true;
      }
    }else frame=clock.requestAnimationFrame(tick);
  }
  function paint(s,preview=false){
    shown=s;
    const playing=s.phase==='flying';
    const changed=!previous||fields.some(([k])=>s[k]!==previous[k]);
    if(changed){
      plan=simulate(s);advice=suggestedSpeed(s.angleDeg,s.distanceM);
      const txt=q('[data-hp-advice]');
      txt.textContent=advice===null?tr('Thử đổi góc ném hoặc đứng gần rổ hơn.','Try another angle or move closer to the hoop.'):
        tr('Để bóng đi xuống qua tâm vành, thử tốc độ','To reach the center on descent, try')+' '+fmt(advice)+' m/s.';
      use.hidden=advice===null;
      use.textContent=tr('Đặt tốc độ gợi ý','Use suggested speed');
    }
    if(changed||previous?.phase!==s.phase)stage='';
    previous=s;
    for(const {key,input,slider} of controls){
      input.value=slider.value=String(s[key]);input.disabled=slider.disabled=playing;
    }
    for(const b of spots){
      b.disabled=playing;b.setAttribute('aria-pressed',String(+b.dataset.hpSpot===s.distanceM));
    }
    use.disabled=playing;
    shoot.disabled=playing||!view;
    pause.disabled=!playing;
    pause.textContent=clock.paused?tr('Tiếp tục','Resume'):tr('Tạm dừng','Pause');
    if(!preview){
      if(!playing){
        if(frame)clock.cancelAnimationFrame(frame);
        frame=0;flight=false;
        if(clock.paused)clock.pause(false);
      }else if(!flight&&view){
        flight=true;epoch=clock.performance.now();elapsed=-wind;
        frame=clock.requestAnimationFrame(tick);
      }
    }
    if(!playing)elapsed=s.phase==='done'?plan.duration:0;
    render();
  }
  function adjust(key,value,commit){
    const s=getState(),{min,max,step}=settings[key];
    if(s.phase==='flying'||!Number.isFinite(value))return;
    value=Number(Math.max(min,Math.min(max,Math.round(value/step)*step)).toFixed(2));
    if(commit){
      if(value===s[key]||!dispatch({type:'setting',key,value}))paint(getState());
    }else paint({...s,[key]:value,phase:'ready'},true);
  }
  for(const {key,input,slider} of controls){
    on(slider,'input',()=>adjust(key,+slider.value,false));
    on(slider,'change',()=>adjust(key,+slider.value,true));
    on(slider,'pointercancel',()=>paint(getState()));
    on(input,'change',()=>{
      if(input.value===''||!input.checkValidity())paint(getState());
      else adjust(key,input.valueAsNumber,true);
    });
    on(input,'keydown',e=>{if(e.key==='Enter')input.blur()});
  }
  for(const b of spots)on(b,'click',()=>adjust('distanceM',+b.dataset.hpSpot,true));
  on(use,'click',()=>{if(advice!==null)adjust('speedMs',advice,true)});
  on(shoot,'click',()=>{if(!flight)dispatch({type:'release'})});
  on(pause,'click',()=>{clock.pause(!clock.paused);paint(getState())});
  on(loop,'change',()=>{
    const s=getState(),requested=loop.checked;
    if(requested&&s.phase==='done'&&!replay.ready){
      // A restored notebook has a completed shot but no live playback queue.
      const before={...s,phase:'ready',attempts:s.attempts-1,baskets:s.baskets-Number(plan.scored)};
      replay.accepted(before,{...before,phase:'flying'},{type:'release'});
    }
    if(requested!==replay.enabled)replay.toggle();
  });
  replay.listen(()=>{loop.checked=replay.enabled});
  rate.value=String(clock.speed);
  on(rate,'change',()=>clock.setSpeed(+rate.value));
  const options={guide:true,quality:'auto',wide:false};
  try{
    const v=localStorage.getItem('quanh-3d-quality-v1');
    if(['4k','fhd'].includes(v))options.quality=v;
  }catch{}
  quality.value=options.quality;
  on(quality,'change',()=>{
    options.quality=quality.value;
    try{localStorage.setItem('quanh-3d-quality-v1',options.quality)}catch{}
    view?.resize();
  });
  on(path,'change',()=>{options.guide=path.checked;render()});
  on(wide,'click',()=>{
    options.wide=!options.wide;
    wide.setAttribute('aria-pressed',String(options.wide));
    view?.reset();
  });
  on(q('[data-practice-fit]'),'click',()=>view?.reset());
  const ctx={options,adjust,getState,cancel:()=>paint(getState()),en,
    angleLabel:q('[data-hp-label]'),distanceLabel:q('[data-hp-distance]')};
  bindCanvasViews(host,life,{
    async load(mode) {
      const create=mode==='2d' ? (await import('./hoops-plan.js?v=143')).buildPlan
        : (await import('./hoops-three.js?v=143')).build;
      return canvas=>create({...ctx,canvas});
    },
    activate(next,initial) {
      view=next;
      wide.hidden=quality.hidden=!view.spatial;
      if(!view.spatial)ctx.angleLabel.hidden=ctx.distanceLabel.hidden=true;
      load.hidden=true;
      if(initial)paint(getState());
      else render();
    },
    failed(error) {
      load.textContent=tr('Không mở được sân. Hãy tải lại trang.','Court unavailable. Reload the page.');
      console.error(error);
    }
  });
  return {paint,pose:()=>pose,destroy(){life.abort();clock.cancelAnimationFrame(frame);view=null}};
}
