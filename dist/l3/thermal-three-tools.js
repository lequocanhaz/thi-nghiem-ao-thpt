import {makeBench} from './hydrostatics-three.js?v=123';

export const clamp = (value,min,max) => Math.max(min,Math.min(max,value));
export const benchView = {position:[.62,4.9,10.9],target:[0,1.51,.1]};

export function thermalTools(context) {
  const {THREE,group,register,tag,t} = context;
  const b=makeBench(context);
  const {p,box,tube,rod,ring,digits,label}=b;
  const text=(vi,en)=>t([vi,en]);
  const piece=(x=0,y=0,z=0)=>{
    const node=new THREE.Group();
    node.position.set(x,y,z);
    group.add(node);
    return node;
  };
  function plate(id,x,y,z,vi,en,action,width=1.02,color=p.teal) {
    const button=b.button(group,color,x,y,z,width);
    label(group,text(vi,en),x,y,z+.109,width-.07,.144);
    tap(button,id,action);
    return button;
  }
  function tap(node,id,action) {
    register(node,{id,up(_,{moved}){if(!moved)action();}});
  }
  function move(node,id,{paint,release,preview,tap:activate}) {
    let start;
    register(node,{
      id,plane:point=>new THREE.Plane().setFromNormalAndCoplanarPoint(new THREE.Vector3(0,0,1),point),
      down(point){start={point:point.clone(),position:node.position.clone()};},
      move(point){if(start)preview?.(point.clone().sub(start.point),start.position);},
      up(point,{moved}){
        if(start&&moved)release?.(point.clone().sub(start.point),start.position);
        else if(!moved)activate?.();
        start=null;
        paint?.();
      },
      cancel(){start=null;paint?.();}
    });
  }
  function install(node,id,target,action,paint,wrong,tolerance=.56) {
    move(node,id,{
      preview(delta,start){node.position.copy(start).add(delta);},
      release(delta,start){
        const [x,y]=target();
        if(Math.hypot(start.x+delta.x-x,start.y+delta.y-y)<=tolerance)action();
        else wrong?.();
      },tap:action,paint
    });
  }
  function probe(id,name,x,y,z,action) {
    const node=piece(x,y,z);
    const body=box(node,p.frame,.51,.31,.27,0,.18,0);
    box(node,p.teal,.44,.23,.035,0,.18,.15);
    tube(node,p.charcoal,.084,.094,0,.014,0);
    tube(node,p.brass,.058,.036,0,-.045,0);
    rod(node,p.aluminum,.042,[0,.04,0],[0,-.53,0]);
    tube(node,p.copper,.055,.13,0,-.54,0);
    label(node,name,0,.18,.174,.40,.16,true);
    if(action)tap(body,id,action);
    return {node,body};
  }
  function dial(id,name,x,y,z,action,color=p.brass) {
    const node=piece(x,y,z);
    const knob=tube(node,color,.23,.17,0,0,0);
    knob.rotation.x=Math.PI/2;
    tube(node,p.aluminum,.279,.072,0,0,-.088).rotation.x=Math.PI/2;
    tube(node,p.dark,.257,.040,0,0,-.041).rotation.x=Math.PI/2;
    box(node,p.dark,.045,.19,.03,0,.055,.092);
    label(node,name,0,-.36,.103,.95,.17);
    if(action)tap(knob,id,action);
    return {node,knob};
  }
  function display(name,x,y,z,anchor,width=1.38,priority=1) {
    box(group,p.frame,width+.18,.53,.18,x,y,z);
    box(group,p.dark,width+.055,.29,.043,x,y-.066,z+.086);
    label(group,name,x,y+.135,z+.107,width,.147);
    const draw=digits(group,x,y-.067,z+.111,width,.235);
    let value='—';
    if(anchor)tag?.(anchor,()=>name+' '+value,{priority,anchor:[0,.26,0]});
    return next=>{value=next;draw(next);};
  }
  function vessel(node,radius,bottom,top,{glass=p.glass,lip=p.aluminum,floor=p.frame}={}) {
    tube(node,glass,radius,top-bottom,0,(top+bottom)/2,0,true);
    ring(node,lip,radius,0,top,0);
    tube(node,floor,radius+.035,.11,0,bottom,0);
    ring(node,p.aluminum,radius,bottom+.046,0);
    // Etched, unnumbered divisions stay attached to the glass vessel.
    const ticks=new THREE.InstancedMesh(new THREE.BoxGeometry(),p.charcoal,9);
    const matrix=new THREE.Matrix4();
    for(let i=1;i<=9;i++){
      matrix.makeScale(i%5===0?.20:.11,.012,.008);
      matrix.setPosition(0,bottom+(top-bottom)*i/10,radius+.003);
      ticks.setMatrixAt(i-1,matrix);
    }
    node.add(ticks);
  }
  function liquid(node,radius,color) {
    const volume=tube(node,color,radius,.01,0,0,0);
    return (bottom,top)=>{
      volume.visible=top>bottom;
      volume.position.y=(top+bottom)/2;
      volume.scale.y=Math.max(.01,top-bottom);
    };
  }
  function ruler(x,y,z,ticks,spacing,unit) {
    box(group,p.white,.36,spacing*(ticks.length-1)+.36,.06,x,y+spacing*(ticks.length-1)/2,z);
    for(const [index,value] of ticks.entries()){
      const h=y+index*spacing;
      box(group,p.frame,.113,.012,.017,x-.10,h,z+.036);
      label(group,String(value),x+.045,h,z+.045,.19,.13);
    }
    label(group,unit,x,y+spacing*(ticks.length-1)+.26,z+.05,.52,.18,true);
  }
  return {...b,text,piece,plate,tap,move,install,probe,dial,display,vessel,liquid,ruler};
}
