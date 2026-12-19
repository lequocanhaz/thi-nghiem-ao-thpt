// Shared controls for tabletop instruments. A drag previews a state without
// writing one event per pointer move. Only releasing it commits the setting.
export const msg={
  invalid:['Kiểm tra giá trị và độ chia của dụng cụ.','Check the value and the instrument increment.'],
  miss:['Chưa đúng đế. Chạm vào dụng cụ để lắp, hoặc kéo vào đế cùng số.','Wrong mount. Tap the instrument to fit it, or drag it to the matching number.'],
  live:['Ngắt nguồn trước khi thay linh kiện hoặc đổi dây.','Switch off before changing the components or leads.'],
  open:['Mạch hở. Nối đủ hai dây vào hai cọc khác nhau.','Open circuit. Connect both leads to separate posts.'],
  short:['Hai dây cùng cọc. Chuyển một dây sang cọc còn lại.','Both leads share one post. Move one lead to the other post.'],
  ready:['Đã có kết quả. Ghi số đo để so sánh các lần thử.','Reading ready. Record it to compare trials.'],
  wait:['Chờ dụng cụ vào vị trí.','Wait for the equipment to settle.']
};
export const fail=(message=msg.invalid)=>({message});
export const part=(id,vi,en,is,act=()=>({type:'fit',part:id}))=>({id,label:[vi,en],is,act});
export const port=(id,vi,en,to,act,options=['A','B'])=>({id,label:[vi,en],to,act,options});
export const field=(id,vi,en,unit,min,max,step,extra={})=>({
  id,label:[vi,en],unit,min,max,step,act:value=>({type:id,value}),...extra
});
export const op=(id,vi,en,act=()=>({type:id}),extra={})=>({id,label:[vi,en],act,...extra});
const resolve=(item,s)=>typeof item==='function'?item(s):item;
const labelFor=(item,s,t)=>t(resolve(item.label,s));
const valueFor=(def,s)=>def.get?def.get(s):s[def.id];
const no=()=>false;

// Keep raw v1 observations valid. Only complete, validated old states can
// acquire the new mechanical setup. Imported partial or forged states fail.
export function extendPractice(base,extra,complete,valid,handle,meta={}){
  const keys=Object.keys(extra);
  const strip=s=>Object.fromEntries(Object.entries(s).filter(([k])=>!keys.includes(k)));
  function validate(s){
    return !!s && Object.getPrototypeOf(s)===Object.prototype &&
      keys.every(k=>Object.hasOwn(s,k)) && base.validate(strip(s)) && valid(s);
  }
  function upgradeSession(session){
    if(session?.labId!==base.id || !Array.isArray(session.runs))return;
    const upgrade=s=>{
      if(s && keys.every(k=>!Object.hasOwn(s,k)) && base.validate(s))Object.assign(s,complete);
    };
    for(const run of session.runs){
      upgrade(run?.state);
      if(Array.isArray(run?.readings))for(const row of run.readings)upgrade(row?.state);
    }
  }
  const practice={...base,...meta,initial:()=>({...base.initial(),...extra}),validate,upgradeSession,
    measure:s=>validate(s)?base.measure(strip(s)):null,
    validateReading:(s,row)=>validate(s)&&base.validateReading(strip(s),row),
    apply(s,a){
      if(!validate(s)||!a||typeof a!=='object')return fail();
      const outcome=handle(s,a);
      if(outcome)return outcome;
      const result=base.apply(strip(s),a);
      if(result.state)result.state={...s,...result.state};
      return result;
    }
  };
  return practice;
}

export function tabletop(model,spec){
  const practice={...model,sessionTools:true,readingNotes:true,tabletop:true,
    mount:(host,api)=>mountPanel(host,api,practice,spec)};
  return practice;
}

function mountPanel(host,api,model,spec){
  const {t,getState,getReadings,refreshState,dispatch}=api;
  const {parts,ports=[],fields=[],ops=[],formula,guide,values}=spec;
  const en=t(['vi','en'])==='en';
  const fmt=(v,d=1)=>v==null?'—':(Number(v.toFixed(d))===0?0:v).toFixed(d).replace('.',en?'.':',');
  const str=(vi,eng)=>en?eng:vi;
  const q=sel=>host.querySelector(sel);
  const events=new AbortController();
  const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:events.signal});
  // Resolve a tap against the student's actual setup, never a historical
  // part or a transient playback frame. Leave camera/loop controls alone.
  function interrupt(event){
    if(api.replay?.preview&&event.target.closest('[data-practice-canvas],[data-lab-settings]'))api.replay.stop();
  }
  for(const type of ['pointerdown','keydown'])host.addEventListener(type,interrupt,{capture:true,signal:events.signal});
  const first=getState();
  const command=op=>'<button type="button" data-op="'+op.id+'" class="'+(op.main?'pb-primary':'')+'"></button>';
  function setting(d){
    const name=t(d.label)+(d.unit?' ('+d.unit+')':'');
    const scale=' min="'+d.min+'" max="'+d.max+'" step="'+d.step+'"';
    if(d.options)return '<label class="pb-select">'+name+'<select data-field="'+d.id+'">'+
      d.options.map(v=>'<option value="'+v+'">'+(d.describe?d.describe(v,t):v)+'</option>').join('')+'</select></label>';
    return '<div class="pb-field"><label for="pb-'+d.id+'">'+name+'</label>'+
      '<input id="pb-'+d.id+'" data-field="'+d.id+'" type="number" inputmode="decimal"'+scale+'>'+
      (d.noSlider?'':'<input aria-label="'+name+'" type="range" data-slide="'+d.id+'"'+scale+'>')+'</div>';
  }
  host.innerHTML='<section class="precision-bench" data-tabletop="'+model.id+'">'+
    '<div data-lab-guide role="status" aria-atomic="true"><b></b><span></span></div>'+
    '<div data-precision-stage hidden></div>'+
    '<div class="pb-strip" aria-live="off"></div>'+
    '<div class="pb-focus"><span>'+str('Xem gần','Inspect')+'</span>'+
    spec.views.map(([id,vi,eng])=>'<button type="button" data-macro="'+id+'">'+str(vi,eng)+'</button>').join('')+'</div>'+
    '<section data-lab-settings>'+
    '<div class="pb-parts">'+parts.map((part,i)=>'<button type="button" data-part="'+part.id+'"><i>'+(i+1)+'</i><span>'+labelFor(part,first,t)+'</span></button>').join('')+'</div>'+
    (ports.length?'<div class="pb-ports">'+ports.map((p,i)=>'<label><span class="'+(i%2?'pb-black':'pb-red')+'">'+t(p.label)+'</span><select data-port="'+p.id+'"><option value="">—</option>'+
      p.options.map(v=>'<option value="'+v+'">'+(v==='P'?'+':v==='N'?'−':v)+'</option>').join('')+'</select></label>').join('')+'</div>':'')+
    '<div class="pb-ops">'+ops.filter(o=>!o.below).map(command).join('')+'</div>'+
    '<div class="pb-settings">'+fields.filter(d=>!d.advanced).map(setting).join('')+'</div>'+
    (fields.some(d=>d.advanced)?'<details class="pb-extra"><summary>'+t(spec.extraTitle)+'</summary><div class="pb-settings">'+fields.filter(d=>d.advanced).map(setting).join('')+'</div></details>':'')+
    (ops.some(o=>o.below)?'<div class="pb-ops">'+ops.filter(o=>o.below).map(command).join('')+'</div>':'')+
    '<div class="pb-law"><strong>'+formula+'</strong><span>'+t(spec.limit)+'</span></div></section></section>';
  const bar=q('[data-lab-guide]'),counter=q('[data-lab-guide] b'),hint=q('[data-lab-guide] span');
  const strip=q('.pb-strip');
  const buttons=parts.map(d=>[d,q('[data-part="'+d.id+'"]')]);
  const controls=fields.map(d=>[d,q('[data-field="'+d.id+'"]'),q('[data-slide="'+d.id+'"]')]);
  const connectors=ports.map(d=>[d,q('[data-port="'+d.id+'"]')]);
  const actions=ops.map(d=>[d,q('[data-op="'+d.id+'"]')]);
  let rendering=null, held=false, draft=null, visible=true, wide=false, note=null,mode='free';
  let lastValues='';
  const busy=()=>held||draft!==null;
  function updateStrip(s){
    const items=values(s,fmt,str);
    const key=JSON.stringify(items);
    if(key===lastValues)return;
    lastValues=key;
    if(strip.childElementCount!==items.length){
      strip.replaceChildren(...items.map(()=>{
        const cell=document.createElement('div');
        cell.append(document.createElement('span'),document.createElement('b'));return cell;
      }));
    }
    items.forEach(([caption,text],i)=>{
      const cell=strip.children[i];cell.firstChild.textContent=caption;cell.lastChild.textContent=text;
    });
  }
  function instruct(s){
    const n=parts.filter(p=>p.is(s)).length;
    const info=guide(s,fmt,str);
    counter.textContent=n<parts.length?str('Lắp ','Fit ')+n+'/'+parts.length:
      model.measure(s)?str('Sẵn sàng','Ready'):str('Đo','Measure');
    hint.textContent=note?t(note):mode==='challenge'&&!model.measure(s)?t(model.task):info;
    bar.dataset.status=note?'error':model.measure(s)?'done':'work';
  }
  function sync(s,sliding=false){
    for(const [d,node,slider] of controls){
      const value=valueFor(d,s),off=value==null||!!d.off?.(s);
      for(const input of [node,slider])if(input){
        input.disabled=off;
        if(d.maxFor)input.max=d.maxFor(s);
        const next=value??d.fallback??d.min;
        if(input.value!==String(next))input.value=next;
      }
    }
    updateStrip(s);
    instruct(s);
    if(sliding)return;
    for(const [d,b] of buttons){
      const fitted=d.is(s);
      b.setAttribute('aria-pressed',String(fitted));
      b.firstChild.textContent=fitted?'✓':String(parts.indexOf(d)+1);
      b.title=(fitted?str('Tháo ','Remove '):str('Lắp ','Fit '))+labelFor(d,s,t);
    }
    for(const [d,select] of connectors)select.value=s[d.id]??'';
    for(const [d,b] of actions){
      b.textContent=labelFor(d,s,t);
      b.disabled=!!d.off?.(s);
      if(d.pressed)b.setAttribute('aria-pressed',String(d.pressed(s)));
    }
  }
  function paint(s){note=null;draft=null;sync(s);}
  function warn(message){
    note=message??msg.invalid;instruct(getState());
  }
  function send(action){
    draft=null;
    if(!action){sync(getState());return false;}
    note=null;
    const accepted=dispatch(action);
    if(!accepted){
      const issue=note;
      rendering?.reset();
      note=issue;sync(getState());refreshState();
    }
    return accepted;
  }
  function preview(s,fromScene=false){
    const old=busy();
    draft=s;note=null;
    sync(s??getState(),true);
    if(!fromScene)rendering?.preview(s??getState());
    if(old!==busy())refreshState();
  }
  function adjust(d,value,commit){
    const action=d.act(value,getState());
    if(commit)return send(action);
    const probe=model.apply(getState(),action);
    if(probe.state)preview(probe.state);
  }
  for(const [d,node,slider] of controls){
    on(node,'change',()=>adjust(d,d.options?Number(node.value):node.valueAsNumber,true));
    if(slider){
      on(slider,'input',()=>adjust(d,slider.valueAsNumber,false));
      on(slider,'change',()=>adjust(d,slider.valueAsNumber,true));
      on(slider,'pointercancel',()=>preview(null));
      on(slider,'blur',()=>{if(draft)preview(null);});
      on(slider,'pointerup',()=>queueMicrotask(()=>{if(draft&&slider.valueAsNumber===valueFor(d,getState()))preview(null);}));
    }
  }
  for(const [d,b] of buttons)on(b,'click',()=>send(d.act(getState())));
  for(const [d,node] of connectors)on(node,'change',()=>send(d.act(node.value||null,getState())));
  for(const [d,b] of actions)on(b,'click',()=>send(d.act(getState())));
  for(const b of host.querySelectorAll('[data-macro]'))on(b,'click',()=>rendering?.focus(b.dataset.macro));
  function next(){
    const state=getState(),missing=parts.find(d=>!d.is(state));
    if(missing)return send(missing.act(state));
    const loose=ports.find(p=>!state[p.id]);
    if(loose)return send(loose.act(loose.to,state));
    const step=spec.next?.(state)??ops.find(d=>d.main&&!(d.off??no)(state))?.act(state);
    return step&&send(step);
  }
  const extra=spec.controller?.({...api,send,updateStrip,redraw:()=>rendering?.redraw()})??{};
  return {
    ...extra,model,spec,fmt,str,send,next,warn,preview,getReadings,updateStrip,
    connect(view){rendering=view;},
    setBusy(value){if(held!==value){held=value;refreshState();}},
    isBusy:busy,graph:()=>({visible,wide}),
    setGraph(on,broad){visible=on;wide=broad;rendering?.redraw();},
    setGuidance(value){mode=value;instruct(getState());},
    updateReadings(){rendering?.redraw();},
    guard(s,a){
      const taking=['start','mark','read','read-probe','power','toggle-current','lamp'].includes(a.type);
      const result=held&&taking?fail(msg.wait):model.apply(s,a);
      if(!result.state)warn(result.message);
      return result;
    },
    paint(s){paint(s);extra.onPaint?.(s);},
    destroy(){events.abort();extra.destroy?.();rendering=null;}
  };
}
