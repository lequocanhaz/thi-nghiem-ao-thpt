import assert from 'node:assert/strict';
import {elliptic_orbitPractice,binary_orbitPractice,hohmannPractice,tidal_gradientPractice,
  orbitalSurveyPose} from '../dist/l3/orbital-survey-practice.js';

const earth=6.6743e-11*5.972e24;
const moon=6.6743e-11*7.342e22;
const close=(actual,expected,tol=5.02e-9)=>assert.ok(Math.abs(actual-expected)<tol,JSON.stringify({actual,expected,tol}));
function timedByArea(p,areaRate){
  const n=256,phi=p.angle*Math.PI/180,h=phi/n;
  const l=p.axis*(1-p.eccentricity*p.eccentricity);
  let sweep=0;
  for(let i=0;i<=n;i++){
    const term=(l/(1+p.eccentricity*Math.cos(i*h)))**2;
    sweep+=(i===0||i===n?1:i%2===0?2:4)*term;
  }
  return sweep*h/(6*areaRate*3600);
}
const scenarios=[
  {practice:elliptic_orbitPractice,count:216,
    params:i=>({angle:(i%73)*5,eccentricity:i%36/50,axis:8000+(i*7%45)*500}),
    reject:p=>p.axis-p.axis*p.eccentricity<6371,
    verify(p,row){
      const radius=p.axis*(1-p.eccentricity*p.eccentricity)/(1+p.eccentricity*Math.cos(p.angle*Math.PI/180));
      const pericenter=p.axis*(1-p.eccentricity);
      close(row.radius,radius);
      close(row.pericenter,pericenter);
      close(row.speed,Math.sqrt(earth*(2/(radius*1000)-1/(p.axis*1000)))/1000);
      const h=Math.sqrt(earth*1000*pericenter*(1+p.eccentricity));
      close(2*row.areaRate,h/1e6,1.01e-8);
      close(row.arrival,timedByArea(p,row.areaRate),2e-7);
      const end=orbitalSurveyPose('elliptic_orbit',p,1,'latched');
      close(Math.hypot(...end.body),radius,1.1e-8);
      close(end.body[0],end.probe[0],1.1e-8);
      close(end.body[1],end.probe[1],1.1e-8);
    }},
  {practice:binary_orbitPractice,count:168,
    params:i=>({massRatio:(2+(5*i)%39)/20,separation:(5+(7*i)%46)/10}),
    verify(p,row){
      close(row.r1+row.r2,p.separation,1.01e-8);
      close(row.r1,row.r2*p.massRatio,5.02e-9*(1+p.massRatio));
      const omega=2*Math.PI/(row.period*3600);
      const acceleration=omega*omega*row.r2*1e8;
      close(acceleration,earth/(p.separation*1e8)**2,6e-9);
      const middle=orbitalSurveyPose('binary_orbit',p,.25);
      close(middle.host[0],0);
      close(middle.body[0],0);
      close(middle.host[1],-row.r1);
      close(middle.body[1],row.r2);
    }},
  {practice:hohmannPractice,count:204,
    params:i=>({start:6500+(i%11)*100,target:8000+(i*17%69)*500}),
    verify(p,row){
      const vStart=Math.sqrt(earth/(p.start*1000));
      const vEnd=Math.sqrt(earth/(p.target*1000));
      const first=vStart+row.firstBurn*1000,second=vEnd-row.secondBurn*1000;
      const energyFirst=first*first/2-earth/(p.start*1000);
      const energySecond=second*second/2-earth/(p.target*1000);
      close(energyFirst,energySecond,.13);
      close(first*p.start,second*p.target,.32);
      close(row.deltaV,row.firstBurn+row.secondBurn,1.51e-8);
      const a=-earth/(2*energyFirst);
      close(row.transferTime,Math.PI*Math.sqrt(a**3/earth)/3600,8e-8);
      const before=orbitalSurveyPose('hohmann',p,0);
      close(before.body[0],p.start);
      const arrived=orbitalSurveyPose('hohmann',p,1,'arrival');
      const done=orbitalSurveyPose('hohmann',p,1,'latched');
      close(arrived.body[0],-p.target);
      assert.equal(arrived.circular,false);
      assert.equal(done.circular,true);
    }},
  {practice:tidal_gradientPractice,count:180,
    params:i=>({distance:(200+(i*17)%801)/100,halfSize:(1000+i*107%9001)/1000}),
    verify(p,row){
      const d=p.distance*1e8,L=p.halfSize*1e6;
      const near=moon*L*(2*d-L)/(d*d*(d-L)**2)*1e6;
      const far=-moon*L*(2*d+L)/(d*d*(d+L)**2)*1e6;
      close(row.near,near);
      close(row.far,far);
      close(row.linear,2*moon*L/d**3*1e6);
      close(row.center,moon/d**2*1e6);
      assert.ok(row.near>row.linear&&row.linear>-row.far&&row.far<0);
    }},
];
function next(practice,state,action){
  const response=practice.apply(state,action);
  assert.ok(response.state,{id:practice.id,action,response});
  assert.ok(practice.validate(response.state));
  return response.state;
}
for(const {practice,count,params,verify,reject} of scenarios){
  const initial=practice.initial(),test=type=>practice.apply(initial,{type});
  assert.ok(practice.validate(initial));
  for(const action of ['start','arm','second'])assert.equal(test(action).state,undefined);
  assert.equal(practice.apply(initial,{type:'wrong',key:'host'}).state,undefined);
  const installed=Object.keys(initial.fitted).reduce((state,key)=>next(practice,state,{type:'fit',key}),initial);
  let passed=0,guarded=0;
  const values=[...Array.from({length:count},(_,i)=>params(i)),
    Object.fromEntries(practice.fields.map(f=>[f.key,f.min])),Object.fromEntries(practice.fields.map(f=>[f.key,f.max]))];
  for(const p of values){
    let s=installed;
    for(const [key,value] of Object.entries(p))s=next(practice,s,{type:'set',key,value});
    assert.equal(practice.measure(s),null);
    if(reject?.(p)){
      assert.equal(practice.apply(s,{type:'arm'}).state,undefined);
      assert.match(practice.apply(s,{type:'start'}).message[0],/đi vào Trái Đất/);
      guarded++;
      continue;
    }
    s=next(practice,s,{type:'arm'});
    s=next(practice,s,{type:'start'});
    assert.equal(practice.apply(s,{type:'complete',full:false}).state,undefined);
    assert.equal(practice.apply(s,{type:'second'}).state,undefined);
    s=next(practice,s,{type:'complete',full:true});
    if(practice.id==='hohmann'){
      assert.equal(practice.measure(s),null);
      assert.equal(practice.apply(s,{type:'start'}).state,undefined);
      s=next(practice,s,{type:'second'});
    }
    const row=practice.measure(s);
    assert.ok(practice.validateReading(s,row));
    assert.equal(practice.validateReading(s,{...row,[practice.metric]:row[practice.metric]+1}),false);
    verify(p,row);
    let repeat=next(practice,s,{type:'start'});
    repeat=next(practice,repeat,{type:'complete',full:true});
    if(practice.id==='hohmann')repeat=next(practice,repeat,{type:'second'});
    assert.deepEqual(practice.measure(repeat),row);
    passed++;
  }
  console.log('PASS',practice.id,passed,'independent valid trials',guarded,'rejected domain cases');
}