import {evaluate} from '../models.js?v=74';
import {G} from '../physics.js?v=17';
import {flightSample} from './kepler-flight-practice.js?v=123';
import {pendulumPasses} from './pendulum-practice.js?v=123';
import {sampleOscillator} from './oscillation-practice.js?v=123';
import {stringDisplacementM} from './wave-practice.js?v=123';
import {fixedTiming,fixedWaveAt,waterTimes,packetAt,lineTimes,pulseAt} from './propagation-practice.js?v=123';
import {standingMotion,packetSignal} from './wave-phenomena-practice.js?v=123';
import {rotorPlan} from './rotor-family-practice.js?v=123';
import {demoPlan} from './rotation-demos-practice.js?v=123';
import {collisionCapture} from './mechanical-events-practice.js?v=123';
import {catchObservation} from './pendulum-catcher-practice.js?v=123';

// Read-only frame samples. Never dispatch an event, accept a measurement or
// derive time from wall-clock speed. Only sample motion after the learner
// starts the apparatus. Rewinding or disassembling returns a gap in the graph.
const number=Number.isFinite;
const turns=2*Math.PI;
const fraction=n=>number(n)&&n>=0&&n<=1;
const movingPhases=new Set(['running','moving','flying','falling','pulling','swinging','settling',
  'landed','arrived','arrival','captured','measured','caught','sampled','missed','hit','slipped','latched']);

export function liveMotion(id,s,apparatus,t,practice=apparatus?.practice) {
  if(!s||!apparatus||typeof t!=='function'||(practice?.id&&id!==practice.id))return null;
  const modeActive=s.mode==='running'||s.mode==='complete';
  const stageActive=s.stage==='running'||s.stage==='ready';
  if(!movingPhases.has(s.phase)&&!modeActive&&!stageActive&&
    !(id==='oscillation'&&s.released)&&!(id==='poynting_energy'&&['running','done'].includes(s.scan))&&
    !(id.startsWith('doppler_')&&s.phase==='complete')&&
    !(['sound_tdoa','room_reverberation'].includes(id)&&s.phase==='read')&&
    !(['standing_phase','wave_packet'].includes(id)&&s.phase==='ready'))return null;

  const pair=(x,y,xLabel,yLabel)=>number(x)&&number(y)?{x,y,xLabel:t(xLabel),yLabel:t(yLabel)}:null;
  const timed=(x,y,vi,en,unit='s')=>number(x)&&x>=0?
    pair(x,y,['Thời gian ('+unit+')','Time ('+unit+')'],[vi,en]):null;
  const distance=(x,y)=>timed(x,y,'Quãng đường (m)','Distance (m)');
  const position=(x,y)=>timed(x,y,'Vị trí (m)','Position (m)');
  const height=(x,y)=>timed(x,y,'Độ cao (m)','Height (m)');
  const displacement=(x,y)=>timed(x,y,'Li độ (m)','Displacement (m)');
  const angle=(x,y)=>timed(x,y,'Góc quay (rad)','Angle (rad)');
  const pose=apparatus.pose?.(), p=s.params;
  // These detector timers start afresh on mount. A restored terminal
  // state has already traversed the entire path, even with an idle clock.
  const progress=apparatus.progress?.();
  const detected=['string_speed','sound_tdoa','room_reverberation'].includes(id)&&
    ['arrived','sampled','read'].includes(s.phase);
  const n=detected&&fraction(progress)?1:progress;
  switch(id){
    case 'uniform': case 'acceleration': case 'newton': case 'incline':
      return position(pose?.time,pose?.x);
    case 'braking': case 'friction': case 'work': case 'table_hanging': case 'contact_carts':
      return position(pose?.t,pose?.x);
    case 'impulse':
      return timed(pose?.t,pose?.v,'Vận tốc (m/s)','Velocity (m/s)');
    case 'elevator':
      return timed(pose?.t,pose?.dy,'Độ dời (m)','Displacement (m)');
    case 'average_speed': case 'drag_fall':
      return distance(pose?.time,pose?.position);
    case 'relative_motion':
      return timed(pose?.time,pose?.position-pose?.reference,'Vị trí tương đối (m)','Relative position (m)');
    case 'horizontal': case 'projectile':
      return height(pose?.position?.t,pose?.position?.y);
    case 'freefall': {
      const time=apparatus.elapsed?.();
      return height(time,Math.max(0,s.heightCm/100-G*time*time/2));
    }
    case 'energy': {
      const time=apparatus.getVisualTime?.(),q=s.settings;
      if(!q||q.gateM>q.releaseM)return null;
      return timed(time,q.massKg*G*Math.max(q.gateM,q.releaseM-G*time*time/2),'Thế năng (J)','Potential energy (J)');
    }
    case 'collision': {
      const time=apparatus.getVisualTime?.(),q=s.settings;
      if(!q||!number(time))return null;
      const contact=collisionCapture(q);
      const x=contact.result&&time>=contact.time?contact.position+contact.result.out1*(time-contact.time):-3+q.before1Ms*time;
      return timed(time,x,'Vị trí xe 1 (m)','Cart 1 position (m)');
    }
    case 'atwood': {
      const time=apparatus.seconds?.();
      if(!number(time)||s.m1===s.m2)return null;
      const q=evaluate('atwood',{m1:s.m1/100,m2:s.m2/100});
      return timed(time,q.acc*time*time/2,'Độ dời vật phải (m)','Right mass displacement (m)');
    }
    case 'circular':
      return timed(pose?.t,pose?.x,'Tọa độ x (m)','Horizontal position (m)');
    case 'pendulum': {
      const time=s.phase==='measured'?pendulumPasses(s)?.at(-1):apparatus.seconds?.();
      return timed(time,pose?.angle,'Li độ góc (°)','Angular displacement (°)');
    }
    case 'large_pendulum': case 'physical_pendulum': case 'torsion_pendulum':
      return timed(pose?.time,pose?.angle,'Li độ góc (rad)','Angular displacement (rad)');
    case 'oscillation': {
      const time=apparatus.getMotion?.()?.timeS;
      return number(time)&&s.released?displacement(time,sampleOscillator(s,time).positionM):null;
    }
    case 'ballistic_pendulum': {
      // The ramp animation is an illustration. During the swing the two
      // physical coordinates of the catcher are related by its 30 cm arm.
      const f=apparatus.getVisualProgress?.(), q=catchObservation(s);
      if(!q||!fraction(f)||f<.55)return null;
      const theta=Math.acos(1-q.height/.3)*Math.sin((f-.55)*Math.PI/.9);
      return pair(theta,300*(1-Math.cos(theta)),['Góc lệch (rad)','Deflection (rad)'],['Độ dâng (mm)','Rise (mm)']);
    }
    case 'vertical_circle':
      return pair(pose?.x,pose?.y,['Vị trí ngang (m)','Horizontal position (m)'],['Vị trí đứng (m)','Vertical position (m)']);
    case 'gravitational_force':
      // The settling sequence has no calibrated response time.
      return pair(pose?.theta,pose?.theta*.0001/.2*1e6,['Góc xoắn (rad)','Twist (rad)'],['Lực chỉ thị (µN)','Indicated force (µN)']);
    case 'elliptic_orbit': case 'hohmann':
      return timed(pose?.elapsed,Math.hypot(...(pose?.body??[NaN])),'Bán kính (km)','Radius (km)','h');
    case 'binary_orbit':
      return timed(pose?.elapsed,pose?.body?.[0],'Vị trí x vật 2 (10⁸ m)','Body 2 x (10⁸ m)','h');
    case 'doppler_source': case 'doppler_observer': {
      const time=apparatus.time?.();
      return timed(time,s.gapM-time*s.speedMps,'Khoảng cách nguồn – máy thu (m)','Source to receiver distance (m)');
    }
    case 'wave': {
      const time=apparatus.elapsedSeconds?.();
      return number(time)&&number(s.detectorMm)?displacement(time,stringDisplacementM(s,s.detectorMm/1000,time)):null;
    }
    case 'standing_phase': case 'wave_packet': {
      const f=s.phase==='ready'?1:apparatus.fraction?.();
      if(!fraction(f))return null;
      if(id==='standing_phase')return timed(2*f,standingMotion({...s,phase:'running'},s.position50/50,f),'Li độ (cm)','Displacement (cm)');
      return timed(6.8*f,packetSignal(s,s.position10/10,6.8*f).signal,'Tín hiệu (tương đối)','Signal (relative)');
    }
    case 'reflection_wave': case 'dispersive_packet': case 'transmission_reflection': {
      const f=s.stage==='ready'?1:apparatus.launchFraction?.();
      if(!fraction(f))return null;
      // At rest the detector can show a later, independently selected strobe.
      // Finish the trace at the end of the original acquisition instead.
      const sweep=s.stage==='ready'?{...s,stage:'running'}:s;
      if(id==='reflection_wave'){
        const q=fixedTiming(s);
        return timed(f*q.roundTripS,fixedWaveAt(sweep,s.distance20/20,f,q),'Li độ (cm)','Displacement (cm)');
      }
      if(id==='dispersive_packet'){
        const q=waterTimes(s);
        return timed(f*(q.secondS+.18*q.periodS),packetAt(sweep,s.gateB20/20,f,q).wave,'Tín hiệu (tương đối)','Signal (relative)');
      }
      const q=lineTimes(s);
      return timed(f*(2*q.lengthM/q.metresPerNs+3.5),pulseAt(sweep,q.probeM,f,q),'Điện áp (V)','Voltage (V)','ns');
    }
    case 'poynting_energy': {
      const f=s.scan==='done'?1:apparatus.scanFraction?.();
      if(!fraction(f))return null;
      const phase=Math.floor(72*f)*5;
      return pair(phase,evaluate(id,{amplitude:s.amplitudeVm,phase}).instant,['Pha (°)','Phase (°)'],['Mật độ dòng năng lượng (W/m²)','Energy flux (W/m²)']);
    }
  }

  if(!fraction(n))return null;
  switch(id){
    case 'rotational_inertia': case 'angular_accel': case 'rolling':
      return angle(n*rotorPlan(id,s).duration,pose?.angle);
    case 'yoyo_drop': case 'rolling_race': case 'angular_momentum': {
      if(!p||!pose)return null;
      const time=n*demoPlan(id,s).duration;
      if(id==='yoyo_drop')return distance(time,p.height*pose.fraction);
      if(id==='rolling_race')return timed(time,p.distance*pose[0],'Quãng đường quả cầu (m)','Sphere travel (m)');
      return angle(time,pose.angle);
    }
    case 'gyroscope': case 'rotating_planet': case 'banked_turn': {
      if(!p||!number(pose?.yaw))return null;
      const duration=id==='gyroscope'?evaluate(id,p).period:id==='rotating_planet'?p.period*3600:
        p.trial>0?Math.PI*p.radius/(2*p.trial):0;
      return duration>0?angle(n*duration,pose.yaw):null;
    }
    case 'orbit': case 'kepler': case 'escape_speed': {
      if(!p||!pose)return null;
      const time=n*flightSample(id,s).duration;
      if(id==='orbit')return timed(time,p.radius*pose.x,'Vị trí x (km)','Position x (km)','min');
      if(id==='kepler')return timed(time,p.axis*Math.hypot(pose.x,pose.z),'Bán kính (AU)','Radius (AU)','yr');
      return timed(time,p.radius*pose.distance,'Bán kính (km)','Radius (km)');
    }
    case 'moving_wall': case 'collision_spring': case 'collision_2d': case 'newton_cradle': {
      if(!p||!pose)return null;
      // The impact animation devotes 48% of the frames to the approach.
      // Do not label the uncalibrated approach coordinates as metres.
      const ahead=Math.min(1,n/.48), after=Math.max(0,(n-.48)/.52);
      if(id==='moving_wall'){
        const hit=.8/(p.speed-p.wall), elapsed=.105*after;
        return position(hit*ahead+elapsed,n<.48?-.8+p.speed*hit*ahead:p.wall*hit+evaluate(id,p).out*elapsed);
      }
      if(id==='collision_spring'){
        if(n<.48)return null;
        const quarter=Math.PI/2*Math.sqrt((p.mass+p.second)/p.stiffness);
        return pair(after*quarter,pose.compression,['Thời gian sau va chạm (s)','Time after impact (s)'],['Độ nén (m)','Compression (m)']);
      }
      if(id==='collision_2d'){
        if(n<.48)return null;
        return pair(after*.16,pose.input?.[0],['Thời gian sau va chạm (s)','Time after impact (s)'],['Độ dời x của bi 1 (m)','Ball 1 x displacement (m)']);
      }
      if(!Array.isArray(pose.angles)||!pose.angles.length)return null;
      const theta=n<.48?pose.angles[0]:pose.angles.at(-1);
      return pair(theta,.7*(1-Math.cos(theta)),['Góc bi ngoài (rad)','Outer ball angle (rad)'],['Độ cao (m)','Height (m)']);
    }
  }

  // Families that already expose their calibrated instrument functions.
  // The caller passes the active practice so no second registry is loaded.
  if(p&&practice?.values){
    if(['double_incline','free_wedge','atwood_inertia'].includes(id)){
      const row=practice.values(p);
      return timed(n*row.elapsed,n*n*(id==='free_wedge'?row.recoil:row.travel),'Độ dời (m)','Displacement (m)');
    }
    if(['coupled_pendulums','u_tube_oscillation','duffing','parametric_oscillation','van_der_pol'].includes(id)){
      const time=n*p.t;
      if(!number(time))return null;
      const q=practice.values({...p,t:time});
      return displacement(time,id==='coupled_pendulums'?q.x1:id==='u_tube_oscillation'?q.displacement:q.x);
    }
    if(id==='base_isolation'){
      const q=practice.values(p);
      return pair(n*720,q.transmissibility*Math.cos(2*turns*n-q.phase*Math.PI/180),
        ['Pha đế (°)','Base phase (°)'],['Li độ vật / biên độ đế (1)','Mass displacement / base amplitude (1)']);
    }
    if(id==='vibration_absorber'){
      const q=practice.values(p),w=turns*p.frequency,c=p.coupling;
      // Same complex response and two drive cycles as drawVibrations.
      const b=.6*w,e=.1*w,d=c-p.absorberMass*w*w,a=40+c-w*w;
      const lag=Math.atan2(a*e+b*d-2*c*e,a*d-b*e-c*c+e*e)-Math.atan2(e,d);
      return displacement(2*n/p.frequency,q.amplitude1*Math.cos(2*turns*n-lag));
    }
  }
  if(!practice?.observe)return null;
  if(id==='string_speed'){
    const path=.04*s.probe*n;
    return distance(path/practice.observe(s).speed,path);
  }
  if(id==='sound_tdoa'){
    const q=practice.observe(s),path=n*Math.max(q.leftDistance,q.rightDistance);
    return distance(path/343,path);
  }
  if(id==='room_reverberation'){
    const q=practice.observe(s);
    return timed(n*q.reverb,-n*q.reverb*q.decay,'Mức âm tương đối (dB)','Relative level (dB)');
  }
  if(!modeActive)return null;
  if(['damped','resonance','spring_period','oscillator_energy','phase_difference','resonance_power'].includes(id)){
    const q=practice.observe(s,n);
    if(id==='damped')return timed(q.t,q.x,'Li độ (cm)','Displacement (cm)');
    if(id==='oscillator_energy')return timed(q.t,q.kinetic,'Động năng (J)','Kinetic energy (J)');
    if(id==='phase_difference')return timed(q.t,q.sum,'Li độ tổng (cm)','Combined displacement (cm)');
    if(id==='spring_period')return displacement(q.t,q.pull*Math.cos(turns*q.t/q.period));
    if(id==='resonance_power'){
      const omega=turns*q.frequency;
      return displacement(q.t,q.amplitude*Math.cos(omega*q.t-Math.atan2(q.damping*omega,40-omega*omega)));
    }
    return displacement(q.t,q.x);
  }
  if(id==='brownian_motion'){
    const time=n*10;
    return timed(time,practice.observe(s,{t:time}).x,'Vị trí x (µm)','Position x (µm)');
  }
  const settings=s.settings;
  if(!settings)return null;
  if(id==='poisson_counting'){
    const time=settings.interval*n;
    return timed(time,practice.observe(s,{interval:time}).count,'Số đếm (xung)','Count (pulses)');
  }
  if(id==='mass_spectrometer'){
    const q=practice.observe(s);
    const path=Math.PI*n*q.radius;
    return timed(path*10/q.speed,path,'Độ dài cung (cm)','Arc length (cm)','µs');
  }
  if(id==='magnetic_helix'){
    const q=practice.observe(s);
    return timed(3*n*q.period,3*n*q.pitch,'Độ dời dọc trục (cm)','Axial displacement (cm)','µs');
  }
  if(!number(settings.t)||!['decay','decay_chain','lorentz','induction','mutual_induction',
    'coil_entering_field','magnetic_braking','faraday_disk'].includes(id))return null;
  const time=n*settings.t, q=practice.observe(s,{t:time});
  switch(id){
    case 'decay':return timed(time,q.N,'Số hạt còn lại (hạt)','Remaining nuclei (count)');
    case 'decay_chain':return timed(time,q.daughter,'Số hạt con (hạt)','Daughter nuclei (count)');
    case 'lorentz':return position(time,q.x);
    case 'induction': case 'mutual_induction': case 'coil_entering_field':
      return timed(time,q.emf,'Suất điện động (V)','EMF (V)');
    case 'magnetic_braking':return timed(time,q.speed,'Tốc độ (m/s)','Speed (m/s)');
    case 'faraday_disk':return angle(time,q.theta);
  }
  return null;
}
