import assert from 'node:assert/strict';
import {liveMotion} from '../dist/l3/live-motion.js?v=123';
import {experiments} from '../dist/experiments.js?v=59';

// Frame samples from the public model functions and representative instrument
// getters. This suite checks the graph adapter, not WebGL or user actions.
const vi=pair=>pair[0], en=pair=>pair[1];
const close=(a,b,id)=>assert.ok(Math.abs(a-b)<=1e-8*Math.max(1,Math.abs(b)),id+' '+a+' vs '+b);
const seen=new Set(), ids=new Set(experiments.map(row=>row.id));
let tested=0;
function sample(id,s,tools,practice){
  assert.ok(practice.validate(s),id+' invalid sampling fixture');
  const before=structuredClone(s);
  const point=liveMotion(id,s,tools,vi,practice);
  assert.ok(ids.has(id)&&point&&Number.isFinite(point.x)&&Number.isFinite(point.y),id+' missing frame');
  const english=liveMotion(id,s,tools,en,practice);
  for(const axis of ['x','y']){
    assert.equal(point[axis],english[axis],id);
    for(const data of [point,english])assert.match(data[axis+'Label'],/\(.+\)$/,id);
  }
  assert.deepEqual(s,before,id+' mutated experiment');
  assert.equal(liveMotion(id,s,{},vi,practice),null,id+' missing apparatus');
  assert.equal(liveMotion(id,{...s,phase:'setup',mode:'idle',stage:'setup',scan:'idle',released:false},tools,vi,practice),null,id+' leaked old reading');
  seen.add(id);
  tested++;
  return point;
}


const at=n=>({progress:()=>n});
const pose=q=>({pose:()=>q});
const direct={
  'cart-track':'uniform acceleration incline newton',
  'force-rail':'work impulse table_hanging contact_carts',
  'motion-observatory':'average_speed relative_motion drag_fall',
  'mechanical-events':'energy collision', 'ball-flight':'horizontal projectile',
  friction:'friction',braking:'braking',circular:'circular',elevator:'elevator',
  freefall:'freefall',atwood:'atwood',oscillation:'oscillation',pendulum:'pendulum',
  'vertical-circle':'vertical_circle','gravity-balance':'gravitational_force',
  'pendulum-catcher':'ballistic_pendulum',wave:'wave',doppler:'doppler_observer doppler_source'
};
const settings={
  uniform:{first:1,second:2,drive:false,surface:false},
  acceleration:{first:1,second:2,surface:false},
  incline:{first:1,second:2,launcher:false,drive:false},
  newton:{first:1,second:2,launcher:false,surface:false},
  friction:{surface:'custom',forceTwice:30,phase:'pulling'},braking:{gate:1},circular:{gate:1.5},
  elevator:{open:false,phase:'moving'},freefall:{phase:'falling'},atwood:{gate:'right'},
  pendulum:{massG:250,gateDeg:0,angleDeg:8,phase:'swinging'},
  horizontal:{tray:40,phase:'flying'},projectile:{tray:65,phase:'flying'},
  oscillation:{heldM:-.08,stiffnessNPerM:40,massKg:.4},
  gravitational_force:{disturbance:false,phase:'settling'},
  ballistic_pendulum:{cupG:150,offsetMm:0},wave:{detectorMm:1000,tensionMilliN:40,frequencyHz:2},
  doppler_source:{speedMps:12,gapM:15},doppler_observer:{speedMps:12,gapM:15}
};
function assembled(model,file){
  const s=model.initial();
  for(const set of [s.fitted,s.markerSet,s.parts]){
    if(set)for(const k of Object.keys(set))set[k]=true;
  }
  for(const k of Object.keys(s)){
    if(typeof s[k]==='boolean'&&!['sampled','tuned','read','captured'].includes(k))s[k]=true;
  }
  if(model.leads)Object.assign(s,{red:'A',black:'B'});
  if(typeof s.phase==='string')s.phase=file==='pendulum-bench'?'swinging':'running';
  else if('stage' in s)s.stage='running';
  else if('scan' in s)s.scan='running';
  else if('mode' in s)s.mode='running';
  if(['spring_period','oscillator_energy','damped'].includes(model.id))s.pull=40;
  Object.assign(s,settings[model.id]);
  return s;
}

const motionById=new Map();
for(const [file,names] of Object.entries(direct)){
  const lib=await import('../dist/l3/'+file+'-practice.js?v=123');
  for(const id of names.split(' ')){
    const model=lib[id+'Practice']??lib.practice;
    assert.equal(model.id,id);
    motionById.set(id,{model,s:assembled(model,file)});
  }
}
function expectPoint(id,a,x,y,overrides={}){
  const {model,s}=motionById.get(id);
  const p=sample(id,{...s,...overrides},a,model);
  close(p.x,x,id);close(p.y,y,id);
}
assert.equal(liveMotion('unknown',{phase:'running'},at(.2),vi),null);
assert.equal(liveMotion('ohm',{phase:'running'},at(1),vi),null);
assert.equal(liveMotion('uniform',{phase:'running'},pose({time:0,x:NaN}),vi),null);
assert.equal(liveMotion('freefall',{phase:'falling',heightCm:100},{elapsed:()=>Infinity},vi),null);
for(const id of ['uniform','acceleration','newton','incline'])expectPoint(id,pose({time:.4,x:1.3}),.4,1.3);
for(const id of ['work','table_hanging','contact_carts','friction','braking','circular']){
  expectPoint(id,pose({t:.32,x:.5}),.32,.5);
}
expectPoint('impulse',pose({t:.21,v:-2}),.21,-2);
expectPoint('elevator',pose({t:.2,dy:1}),.2,1);
expectPoint('relative_motion',pose({time:2,position:4,reference:6}),2,-2);
for(const id of ['average_speed','drag_fall'])expectPoint(id,pose({time:2,position:6}),2,6);
for(const id of ['horizontal','projectile'])expectPoint(id,pose({position:{t:.4,y:1.8}}),.4,1.8);
for(const time of [0,.2,.4,Math.sqrt(2/9.81)]){
  expectPoint('freefall',{elapsed:()=>time},time,1-9.81*time*time/2);
  expectPoint('energy',{getVisualTime:()=>time},time,2*9.81*(2-9.81*time*time/2),
    {settings:{massKg:2,gateM:.5,releaseM:2}});
  expectPoint('oscillation',{getMotion:()=>({timeS:time})},time,-.08*Math.cos(10*time));
  expectPoint('atwood',{seconds:()=>time},time,.1*9.81*time*time);
}
const carts={settings:{mass1Kg:1,mass2Kg:1,before1Ms:3,before2Ms:-1,restitution:1,gateA:-2,gateB:2}};
expectPoint('collision',{getVisualTime:()=>1},1,0,carts);
expectPoint('collision',{getVisualTime:()=>1.75},1.75,1.25,{...carts,phase:'sampled'});
expectPoint('pendulum',{seconds:()=>.2,...pose({angle:8})},.2,8);
expectPoint('vertical_circle',pose({x:.4,y:.2}),.4,.2);
expectPoint('gravitational_force',pose({theta:.002}),.002,1);
expectPoint('ballistic_pendulum',{getVisualProgress:()=>1},Math.acos(1-.0075/.3),7.5,{phase:'sampled'});
expectPoint('wave',{elapsedSeconds:()=>1.25},1.25,.012);
for(const id of ['doppler_source','doppler_observer']){
  expectPoint(id,{time:()=>.1},.1,13.8);
}

const groups={
  'pendulum-bench':'large_pendulum physical_pendulum torsion_pendulum',
  'orbital-survey':'elliptic_orbit binary_orbit hohmann',
  'kepler-flight':'orbit kepler escape_speed',
  'orbit-mechanics':'gyroscope rotating_planet banked_turn',
  'rotation-demos':'rolling_race yoyo_drop angular_momentum',
  'rotor-family':'rotational_inertia rolling angular_accel',
  'impact-lab':'newton_cradle moving_wall collision_spring collision_2d',
  'oscillator-station':'damped resonance phase_difference oscillator_energy spring_period resonance_power',
  'mechanics-rig':'double_incline free_wedge atwood_inertia',
  'vibration-bench':'coupled_pendulums u_tube_oscillation parametric_oscillation duffing van_der_pol base_isolation vibration_absorber',
  'acoustic-flight':'sound_tdoa room_reverberation',
  'string-laboratory':'string_speed',
  'nuclear-station':'decay decay_chain poisson_counting',
  'magnetic-station':'induction mutual_induction coil_entering_field magnetic_braking faraday_disk',
  'particle-path':'lorentz mass_spectrometer magnetic_helix',
  'molecular-cell':'brownian_motion',
  'wave-phenomena':'standing_phase wave_packet',
  propagation:'reflection_wave dispersive_packet transmission_reflection',
  'field-optical-measurements':'poynting_energy'
};
for(const [file,names] of Object.entries(groups)){
  const lib=await import('../dist/l3/'+file+'-practice.js?v=123');
  for(const id of names.split(' ')){
    const model=lib[id+'Practice'];
    const s=assembled(model,file);
    let prev=-Infinity;
    for(const n of [0,.1,.48,.5,.75,1]){
      if(['collision_2d','collision_spring'].includes(id)&&n<.48)continue;
      const a={...at(n),fraction:()=>n,scanFraction:()=>n,launchFraction:()=>n};
      if(lib.pendulumBenchPose)a.pose=()=>lib.pendulumBenchPose(id,s.params,n);
      if(lib.orbitalSurveyPose)a.pose=()=>lib.orbitalSurveyPose(id,s.params,n);
      if(lib.flightPose)a.pose=()=>lib.flightPose(id,s,n);
      if(lib.orbitPose)a.pose=()=>lib.orbitPose(id,s.params,n);
      if(lib.demoPose)a.pose=()=>lib.demoPose(id,s,n);
      if(lib.rotorPose)a.pose=()=>lib.rotorPose(id,s,n);
      if(lib.impactPose)a.pose=()=>lib.impactPose(id,s.params,n);
      const point=sample(id,s,a,model);
      assert.ok(point.x>=prev,id+' x-axis regressed');
      prev=point.x;
      if(id==='decay')close(point.y,s.settings.n0*2**(-point.x/s.settings.half),id);
      if(id==='phase_difference'){
        close(point.x,n,id);
        close(point.y,.5*(Math.cos(n*2*Math.PI)-Math.sin(n*2*Math.PI)),id);
      }
      if(id==='room_reverberation')close(point.y,-60*n,id);
      if(id==='sound_tdoa')close(point.y,343*point.x,id);
      if(id==='string_speed')close(point.y,.04*s.probe*n,id);
      if(id==='mass_spectrometer'){
        assert.match(point.xLabel,/\(µs\)$/);
        assert.match(point.yLabel,/\(cm\)$/);
        const radius=Math.sqrt(2*s.settings.voltage*s.settings.massNumber*1.66053906660e-27/1.602176634e-19)/s.settings.magnetic;
        close(point.y,100*Math.PI*n*radius,id);
      }
      if(id==='magnetic_helix'){
        const speed=s.settings.speed*1e6*Math.cos(s.settings.angle*Math.PI/180);
        close(point.y,speed*point.x*1e-4,id);
      }
      if(n===1&&['sound_tdoa','room_reverberation','string_speed'].includes(id)){
        const terminal={...s,phase:id==='string_speed'?'sampled':'read'};
        assert.deepEqual(sample(id,terminal,at(0),model),point,id+' reset on reload');
      }
      if(n===.5&&['brownian_motion','phase_difference','damped','oscillator_energy'].includes(id)){
        const cursor={...s,mode:'complete',[id==='brownian_motion'?'t':'cursor']:50};
        assert.deepEqual(sample(id,cursor,at(n),model),point,id+' changed at cursor');
      }
      if(id==='spring_period')close(point.y,.04*Math.cos(point.x*Math.sqrt(40)),id);
      if(id==='hohmann'&&(n===0||n===1))close(point.y,n?s.params.target:s.params.start,id);
      if(id==='induction'){
        const {f,b,turns,area}=s.settings;
        close(point.y,turns*b*area*2*Math.PI*f*Math.sin(2*Math.PI*f*point.x),id);
      }
      if(id==='poynting_energy'){
        const phase=Math.floor(360*n/5)*5;
        close(point.x,phase,id);
        const field=s.amplitudeVm*Math.cos(Math.PI*phase/180);
        close(point.y,8.8541878128e-12*299792458*field*field,id);
      }
    }
  }
}
assert.equal(seen.size,88);
console.log('PASS frame samples in',seen.size,'models,',tested,'bilingual frames, no journal writes. Node adapter test only.');
