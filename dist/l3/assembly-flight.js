// Visual motion only. The lab owns assembly order, validation and measurements.
// The scene's existing frame loop drives every part, including concurrent taps.
export const easeFit=t=>t*t*(3-2*t);
export const arcHeight=u=>4*u*(1-u);
export const tapSlop=e=>e.pointerType==='touch'?11:6;

export function createFlights(){
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const active=new Map();
  function sample(object,m,t){
    const u=easeFit(t);
    object.position.lerpVectors(m.a,m.b,u);
    object.position.y+=m.lift*arcHeight(u);
    if(m.ra){
      const {ra,rb}=m;
      object.rotation.set(ra.x+(rb.x-ra.x)*u,ra.y+(rb.y-ra.y)*u,ra.z+(rb.z-ra.z)*u);
    }
    m.onUpdate?.(u);
  }
  return {
    get active(){return active.size>0},
    has:object=>active.has(object),
    clear(){active.clear()},
    finish(){
      for(const [object,m] of active)sample(object,m,1);
      active.clear()
    },
    cancel(object){active.delete(object)},
    move(object,{from=object.position,to=object.position,fromRotation,toRotation,
        duration=465,lift=.54,onUpdate}={}){
      const turns=fromRotation||toRotation;
      const m={a:from.clone(),b:to.clone(),lift,duration,onUpdate,
        ra:turns&&{x:(fromRotation||object.rotation).x,y:(fromRotation||object.rotation).y,z:(fromRotation||object.rotation).z},
        rb:turns&&{x:(toRotation||object.rotation).x,y:(toRotation||object.rotation).y,z:(toRotation||object.rotation).z},
        last:null,elapsed:0};
      active.delete(object);
      if(reduced?.matches||duration<=0){sample(object,m,1);return}
      active.set(object,m);sample(object,m,0);
    },
    tick(now=performance.now()){
      const changed=active.size>0;
      for(const [object,m] of active){
        // Start on the first visible frame. A shader warm-up, tab switch
        // or delayed frame must not consume the entire animated gesture.
        if(m.last!==null)m.elapsed+=Math.max(0,Math.min(64,now-m.last));
        m.last=now;
        const t=reduced?.matches?1:Math.min(1,m.elapsed/m.duration);
        if(t===1)active.delete(object);
        sample(object,m,t);
      }
      return changed;
    }
  };
}

// Include the visible body of a part, even when the small label is missed.
// Exclude contact shadows, hidden parents and invisible helpers.
export function hitsPart(ray,object){
  return ray.intersectObject(object,true).some(({object:m})=>{
    if(!m.isMesh||!m.material.visible||m.material.opacity===0)return false;
    if(m.geometry.type==='PlaneGeometry'&&m.material.transparent&&!m.material.depthWrite)return false;
    for(let p=m;p;p=p.parent)if(!p.visible)return false;
    return true;
  });
}
