// A private clock for one mounted lesson. DOM input, UI timers and notebook
// timestamps always use the browser clock. The model continues to use SI units.
export function createPracticeClock(source, rate = .5) {
  let previous=source.performance.now(), elapsed=1, paused=false, hidden=false;
  let sequence=0, frame=0, timer=0, disposed=false;
  const jobs=new Map(), frames=new Map();
  let preview=false, replayingCallback=false;
  function deliver(job,time){
    replayingCallback=job.preview;
    try { job.callback(time); }
    finally { replayingCallback=false; }
  }
  function now(){
    const stamp=source.performance.now();
    if(!paused&&!hidden)elapsed+=Math.max(0,stamp-previous)*rate;
    previous=stamp;
    return elapsed;
  }
  function clear(){
    if(frame)source.cancelAnimationFrame(frame);
    if(timer)source.clearTimeout(timer);
    frame=timer=0;
  }
  function schedule(){
    if(disposed||paused||hidden||delivering)return;
    if(frames.size){
      if(timer){source.clearTimeout(timer);timer=0;}
      if(!frame)frame=source.requestAnimationFrame(tick);
    }else if(!frame && jobs.size){
      if(timer)source.clearTimeout(timer);
      const due=Math.min(...Array.from(jobs.values(),job=>job.due));
      timer=source.setTimeout(tick,Math.max(1,(due-now())/rate));
    }
  }
  let delivering=false;
  function tick(){
    timer=frame=0;
    if(paused||hidden||disposed)return;
    const time=now(), pending=[...frames];
    delivering=true;
    try {
      for(const [id,job] of [...jobs]){
        if(time<job.due||!jobs.has(id))continue;
        if(job.interval)job.due=time+job.interval;
        else jobs.delete(id);
        deliver(job);
      }
      for(const [id,job] of pending)if(frames.delete(id))deliver(job,time);
    }finally{delivering=false;schedule();}
  }
  function task(callback,delay,interval){
    const id=++sequence;
    jobs.set(id,{callback,due:now()+delay,interval,preview});
    schedule();
    return id;
  }
  function cancel(id){
    jobs.delete(id);
    frames.delete(id);
    if(!jobs.size&&!frames.size)clear();
  }
  return {
    performance:{now},
    requestAnimationFrame(callback){frames.set(++sequence,{callback,preview});schedule();return sequence;},
    cancelAnimationFrame:cancel,
    setTimeout:(fn,delay=0)=>task(fn,delay,0),
    setInterval:(fn,delay)=>task(fn,delay,delay),
    clearInterval:cancel, clearTimeout:cancel,
    setPreview(on){preview=on;},
    get replayingCallback(){return replayingCallback;},
    get delivering(){return delivering;},
    get speed(){return rate;},
    get paused(){return paused;},
    setSpeed(value){
      if(![.125,.25,.5,1].includes(value))return;
      now();rate=value;clear();schedule();
    },
    pause(flag){now();paused=flag;clear();schedule();},
    hide(flag){now();hidden=flag;clear();schedule();},
    destroy(){disposed=true;clear();frames.clear();jobs.clear();}
  };
}

export function inMotion(s){
  return s.collecting===true || s.timing===true || (s.open===true&&s.settled===false) ||
    ['phase','mode','stage','scan'].some(key=>['running','moving','flying','timing','falling','swinging','settling','pulling','scanning'].includes(s[key]));
}
