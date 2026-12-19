import {inMotion} from './practice-clock.js?v=123';

// Playback uses the real apparatus and an isolated state. Repeating a flight
// or revisiting a circuit must never append notebook rows, events or trials.
export function createReplay({clock, practice, current, draw, apparatus, onCycle}) {
  let loop=false, sample=null, flight=null, handle=0, launching=false;
  let history=[], index=0, changed=()=>{};
  const state=()=>sample??current();
  function queue(fn,ms) {
    if(handle)clock.clearTimeout(handle);
    // Slow motion should not make the gap between trials last several seconds.
    handle=loop?clock.setTimeout(()=>{handle=0;fn();},ms*Math.max(.25,clock.speed)):0;
  }
  function display(value){
    sample=value;
    clock.setPreview(sample!==null);
    draw(state());
    changed();
  }
  function stop(){
    loop=false;
    apparatus()?.setReplay?.(false);
    if(handle)clock.clearTimeout(handle);
    handle=0;
    if(sample){
      // These two lessons maintain a separate release epoch.
      if(flight&&['pendulum','doppler_observer','doppler_source'].includes(practice.id)){
        sample=flight.before;
        draw(sample);
      }
      display(null);
    }
    changed();
  }
  function finish(){
    display(null);
    queue(begin,650);
  }
  const manipulating=()=>practice.tabletop&&apparatus()?.isBusy?.();
  function advance(){
    if(!loop)return;
    if(manipulating()){queue(advance,120);return;}
    if(index>=history.length-1){finish();return;}
    display(history[index++]);
    queue(advance,640);
  }
  function begin(){
    if(!loop||inMotion(current()))return;
    if(manipulating()){queue(begin,120);return;}
    onCycle();
    if(flight){
      display(flight.before);
      const device=apparatus();
      launching=true;
      try {
        if(practice.id==='pendulum')device.release();
        else if(practice.id.startsWith('doppler_'))device.startFlight();
        else display(flight.active);
      }finally{launching=false;}
      if(!inMotion(sample??current()))stop();
    }else if(history.length>1 && practice.measure(current())) {
      index=0;
      advance();
    }else changed();
  }
  function accepted(before,after,action) {
    if(handle)clock.clearTimeout(handle);
    handle=0;
    if(apparatus()?.setReplay){
      changed();
      return;
    }
    if(!inMotion(before)&&inMotion(after)){
      history=[];
      flight={before,active:after};
      onCycle();
    } else if(inMotion(before)){
      if(!inMotion(after)){
        if(['start','stop','reset','hold','cancel','abort','pause','seek'].includes(action.type))flight=null;
        if(flight)queue(begin,650);
      }
    } else if(flight && ['read','sample','capture','cursor','mark'].includes(action.type)) {
      queue(begin,1100);
    } else {
      flight=null;
      if(!history.length)history.push(before);
      history.push(after);
      if(history.length>32)history.shift();
      // Do not start replay in the middle of a learner's wiring/assembly.
      if(practice.measure(after))queue(begin,1100);
    }
    changed();
  }
  return {
    state, accepted, stop,
    get enabled(){return loop;},
    get preview(){return sample!==null;},
    get ready(){return !!flight||!!(history.length>1 && practice.measure(current()))||!!apparatus()?.getMotion?.()?.running;},
    listen(callback){changed=callback;changed();},
    toggle(){
      if(loop){stop();return;}
      loop=true;
      if(apparatus()?.setReplay)apparatus().setReplay(true);
      else if(!inMotion(current()))queue(begin,120);
      changed();
    },
    // Only the apparatus clock can progress a replay. A learner action
    // interrupts playback before it is applied to the actual trial.
    intercept(action){
      // A cancelled flight can still have a browser callback in flight.
      if(!sample)return clock.replayingCallback?false:null;
      if(!clock.delivering&&!launching){stop();return null;}
      // Static playback already includes any thermal ticks in its saved steps.
      if(!flight)return true;
      const result=practice.apply(sample,action);
      if(!result?.state||!practice.validate(result.state))return false;
      if(inMotion(result.state))display(result.state);
      else finish();
      return true;
    },
    destroy(){loop=false;sample=null;if(handle)clock.clearTimeout(handle);changed=()=>{};}
  };
}
