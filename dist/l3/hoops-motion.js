// Metres and seconds in the vertical plane through the centre of the hoop.
// The release is at x = -distanceM. The ball radius matters for all contacts.
// The educational model enlarges the ball, ring and net together by 15%.
// Keep release height, backboard, throw distance and rim level unchanged.
const g = 9.81, launch = 2, ball = .138;
const rimY = 3.048, opening = .26289, tube = .0115, net = .4572*1.15;
const board = .381, low = 2.8956, high = 3.9624;
const left = -12.73, right = 1.6;
const inRange = (n, a, b) => Number.isFinite(n) && n >= a && n <= b;
const validAim = (angle, distance) => inRange(angle,15,80) && inRange(distance,1.5,11);

function advance(s,t) {
  return {x:s.x+s.vx*t, y:s.y+t*(s.vy-.5*g*t), vx:s.vx, vy:s.vy-g*t};
}
function descending(s, level) {
  const d = s.vy*s.vy+2*g*(s.y-level);
  return d>0 ? (s.vy+Math.sqrt(d))/g : Infinity;
}

// Bracketed negative-to-positive zero. The solver runs once per shot,
// so seeking and dropped animation frames cannot change the collisions.
function root(f, a, b) {
  for(let i=0;i<48;i++) {
    const t = (a+b)/2;
    if(f(t)<0) a=t;
    else b=t;
  }
  return (a+b)/2;
}

// Sweep the parabolic centre against a circular obstacle enlarged by the
// ball radius. Squared distance is quartic. Its slope is monotone between
// the two possible roots of the second derivative, so check each minimum.
function circleTime(s,cx,cy,r,end) {
  const x = s.x-cx, y = s.y-cy, {vx,vy} = s;
  if(Math.min(x,x+vx*end)>r || Math.max(x,x+vx*end)<-r) return Infinity;
  const gap = t => (x+t*vx)**2 + (y+t*(vy-.5*g*t))**2 - r*r;
  const slope = t => (x+t*vx)*vx + (y+t*(vy-.5*g*t))*(vy-g*t);
  const w = Math.sqrt(Math.max(0,(vy*vy+2*g*y-2*vx*vx)/3));
  let a=0;
  for(const b of [(vy-w)/g,(vy+w)/g,end]) {
    if(b<=a || b>end) continue;
    const t = slope(a)<0 && slope(b)>0 ? root(slope,a,b) : b;
    if(gap(t)<0) return root(u=>-gap(u),0,t);
    a=b;
  }
  return Infinity;
}

function nextEvent(s) {
  const floor = descending(s,ball);
  const edge = s.vx ? ((s.vx>0?right:left)-s.x)/s.vx : Infinity;
  let event = floor<=edge ? {dt:floor,kind:'floor'} : {dt:edge,kind:'out'};
  const crossing = descending(s,rimY);
  if(crossing>0 && crossing<event.dt && Math.abs(s.x+s.vx*crossing)<=opening-ball)
    event={dt:crossing,kind:'score'};

  // In this plane the board is a segment with rounded collision caps.
  const side = -Math.sign(s.vx);
  const dt = (board+side*ball-s.x)/s.vx;
  if(dt>0 && dt<event.dt && inRange(advance(s,dt).y,low,high))
    event={dt,kind:'board',nx:side,ny:0};

  function circle(cx,cy,r,kind) {
    const dt = circleTime(s,cx,cy,r,event.dt);
    if(dt>=event.dt) return;
    const p = advance(s,dt);
    event={dt,kind,nx:(p.x-cx)/r,ny:(p.y-cy)/r};
  }
  circle(board,low,ball,'board');
  circle(board,high,ball,'board');
  circle(-opening-tube,rimY-tube,ball+tube,'rim');
  circle( opening+tube,rimY-tube,ball+tube,'rim');
  return event;
}

export function simulate({angleDeg,speedMs,distanceM}) {
  if(!validAim(angleDeg,distanceM) || !inRange(speedMs,3,13))
    throw new RangeError('Invalid basketball shot');
  const a = angleDeg*Math.PI/180;
  let s={x:-distanceM,y:launch,vx:speedMs*Math.cos(a),vy:speedMs*Math.sin(a)};
  let duration=0, peakM=launch, scoreTime=null, exit='rest';
  const arcs=[], contacts=[];
  function fly(dt) {
    arcs.push({start:duration,s});
    peakM=Math.max(peakM,advance(s,Math.max(0,Math.min(dt,s.vy/g))).y);
    s=advance(s,dt);
    duration+=dt;
  }
  // Bound the contact sequence in case of a prolonged rattle on the rim.
  for(let i=0;i<192;i++) {
    const {dt,kind,nx,ny}=nextEvent(s);
    fly(dt);
    if(kind==='out'||kind==='floor'){exit=kind;break;}
    if(kind==='score'){
      scoreTime=duration;
      // Idealised net: absorb lateral momentum, guide the ball towards
      // the centre, and release it vertically at the lower opening.
      const speed=Math.hypot(s.vx,s.vy);
      s={...s,vy:.72*s.vy};
      const through=descending(s,rimY-net);
      s.vx=-Math.sign(s.x)*Math.min(Math.abs(s.x)/through,.5*speed);
      fly(through);
      s={...s,vx:0};
      fly(descending(s,ball));
      exit='floor';
      break;
    }
    contacts.push({time:duration,kind});
    // Frictionless normal impulse with illustrative restitution values.
    // Treat sub-millimetre bounces as elastic to avoid numerical sticking
    // while the ball still has enough tangential motion to roll off the rim.
    const normal=s.vx*nx+s.vy*ny;
    const restitution=Math.abs(normal)<.04 ? 1 : kind==='board' ? .77 : .66;
    const impulse=(1+restitution)*normal;
    s={x:s.x+1e-9*nx,y:s.y+1e-9*ny,vx:s.vx-impulse*nx,vy:s.vy-impulse*ny};
  }
  function at(t) {
    t=Math.max(0,Math.min(duration,t));
    if(exit==='rest' && t===duration)return {...s,vx:0,vy:0};
    let i=arcs.length-1;
    while(i>0 && arcs[i].start>=t)i--;
    const arc=arcs[i];
    return advance(arc.s,t-arc.start);
  }
  return {at,duration,peakM,scoreTime,scored:scoreTime!==null,exit,
    hitRim:contacts.some(c=>c.kind==='rim'),hitBoard:contacts.some(c=>c.kind==='board'),
    firstImpactTime:contacts[0]?.time??null,contacts};
}

export function targetSpeed(angleDeg,distanceM) {
  if(!validAim(angleDeg,distanceM))return null;
  const a=angleDeg*Math.PI/180, rise=distanceM*Math.tan(a);
  if(rise<=2*(rimY-launch))return null; // must reach the target on descent
  const speedMs=distanceM/Math.cos(a)*Math.sqrt(g/(2*(rise+launch-rimY)));
  if(!inRange(speedMs,3,13))return null;
  // For a shallow approach the centre may hit its target algebraically
  // but the finite ball can still clip the near rim.
  const shot=simulate({angleDeg,distanceM,speedMs});
  return shot.scored && !shot.contacts.length ? speedMs : null;
}

// A shallow shot can clip the front rim after rounding the theoretical
// speed. Verify the two adjacent dial marks before offering a student hint.
export function suggestedSpeed(angleDeg,distanceM) {
  const v=targetSpeed(angleDeg,distanceM);
  if(v===null)return null;
  const dial=[Math.floor(v*100)/100,Math.ceil(v*100)/100];
  dial.sort((a,b)=>Math.abs(v-a)-Math.abs(v-b));
  for(const speedMs of dial) {
    const shot=simulate({angleDeg,distanceM,speedMs});
    if(shot.scored && !shot.contacts.length)return speedMs;
  }
  return null;
}
