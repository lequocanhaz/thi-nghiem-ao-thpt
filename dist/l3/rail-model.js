import {G} from '../physics.js?v=17';

// Distances in the simulation are in metres along the rail. The 32 mm
// solid sphere rolls without slipping: I = 2mR²/5 and E_kin = 7mv²/10.
export const D=.032, R=D/2, L=.165, g=G, K=5*g/7;

function straight(sin,cos,h,xa,xb,diameter){
  const a=K*sin, v0=Math.sqrt(2*K*(L*sin+h*cos));
  // Time since entering the straight rail. This form also works at a = 0.
  const time=x=>2*x/(v0+Math.sqrt(v0*v0+2*a*x));
  const gate=x=>{
    // Each beam passes through the centre height. Block times come from
    // the actual sphere, whereas students use the measured chord for v.
    const start=time(x-R), end=time(x+R);
    return {start,end,mid:(start+end)/2,velocity:diameter/(end-start)};
  };
  const A=gate(xa), B=gate(xb), dt=B.start-A.start;
  // Each average speed equals the instantaneous speed at the midpoint
  // in TIME of that interruption, not the instant the beam first broke.
  const accel=(B.velocity-A.velocity)/(B.mid-A.mid);
  return {a,v0,A,B,dt,mean:(xb-xa)/dt,accel:Math.abs(accel)<1e-8?0:accel,end:time(1)};
}

export function experiment(deg,h,xa,xb){
  const angle=deg*Math.PI/180, sin=Math.sin(angle), cos=Math.cos(angle);
  const data=straight(sin,cos,h,xa,xb,D);
  const {a,v0,end}=data;

  // Centre path y = h(x/L)² on [-L,0]. Substituting x = L(u²-1)
  // removes the square-root singularity in dt = ds/v at release.
  const factor=u=>Math.sqrt(2*K*(L*sin+h*cos*(2-u*u)));
  const interval=u=>2*L*Math.hypot(1,2*h*(1-u*u)/L)/factor(u);
  const integral=(p,q)=>(q-p)*(interval(p)+4*interval((p+q)/2)+interval(q))/6;
  const steps=160, table=new Float64Array(steps+1);
  for(let i=0;i<steps;i++)table[i+1]=table[i]+integral(i/steps,(i+1)/steps);
  const join=table[steps];

  // Primitive of ds/dx. The same arc length drives rotation at all times,
  // including the transition onto the straight section.
  const slope=2*h/(L*L);
  const arc=x=>slope===0?x:(x*Math.hypot(1,slope*x)+Math.asinh(slope*x)/slope)/2;
  const starterLength=arc(L);
  function at(t){
    if(t>=join){
      const u=Math.min(end,t-join), x=u*(v0+a*u/2);
      return {x,y:0,t:u,v:v0+a*u,path:starterLength+x};
    }
    if(t<=0)return {x:-L,y:h,t:-join,v:0,path:0};
    let lo=0,hi=steps;
    while(hi-lo>1){
      const mid=(lo+hi)>>1;
      if(table[mid]<t)lo=mid;
      else hi=mid;
    }
    const p=lo/steps;
    let u=p+(t-table[lo])/(table[hi]-table[lo])/steps;
    // Refine the local inverse so the rendered speed matches ds/dt.
    for(let i=0;i<2;i++)u+=(t-table[lo]-integral(p,u))/interval(u);
    const x=L*(u*u-1);
    return {x,y:h*(1-u*u)**2,t:t-join,v:u*factor(u),path:starterLength+arc(x)};
  }
  return {...data,at,join,stop:join+end};
}

const required={stand:1,rail:1,a:1,b:1,timer:1,wa:1,wb:2,ball:1};
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
const rounded=value=>Number(value.toFixed(9));

export function reading(s){
  if(s?.phase!=='done'||!s.built||Object.keys(required).some(k=>s.built[k]!==required[k]))return null;
  const {angle:angleDeg,height:heightCm,a:gateACm,b:gateBCm,diameter:diameterMm}=s;
  if(!integer(angleDeg,0,15)||!Number.isFinite(heightCm)||!integer(heightCm*2,4,12)||
     !integer(gateACm,10,90)||!integer(gateBCm,10,90)||gateBCm-gateACm<6||
     diameterMm!==D*1000)return null;
  const angle=angleDeg*Math.PI/180;
  const {A,B,dt,mean,accel}=straight(Math.sin(angle),Math.cos(angle),
    heightCm/100,gateACm/100,gateBCm/100,diameterMm/1000);
  // Round only the exported values, never the gate times in the calculation.
  return {angleDeg,heightCm,gateACm,gateBCm,diameterMm,
    timeS:rounded(dt),blockAS:rounded(A.end-A.start),blockBS:rounded(B.end-B.start),
    speedAMs:rounded(A.velocity),speedBMs:rounded(B.velocity),
    meanMs:rounded(mean),accelerationMs2:rounded(accel)};
}
