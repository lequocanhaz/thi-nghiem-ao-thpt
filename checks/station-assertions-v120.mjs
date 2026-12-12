import assert from 'node:assert/strict';

export function verifyStations(models,references){
  const near=(value,want,label)=>{
    assert.ok(Number.isFinite(value)&&Number.isFinite(want)&&Math.abs(value-want)<=1e-10+1e-8*Math.abs(want),
      label+' '+value+' vs '+want);
  };
  for(const m of Object.values(models)){
    const update=(s,a)=>{
      const result=m.apply(s,a);
      assert.equal(m.validate(result.state),true,JSON.stringify({id:m.id,a,result}));
      return result.state;
    };
    const blocked=(s,a)=>{
      const result=m.apply(s,a);
      assert.ok(result.message?.every(Boolean)&&!result.state,JSON.stringify({id:m.id,a,result}));
    };
    let setup=m.initial();
    assert.equal(m.validate(setup),true,m.id);
    assert.equal(m.measure(setup),null);
    blocked(setup,{type:'start'});
    blocked(setup,{type:'miss'});
    setup=update(setup,{type:'fit',part:'left'});
    blocked(setup,{type:'start'});
    setup=update(setup,{type:'fit',part:'right'});
    if(m.leads){
      const wire=(lead,post)=>setup=update(setup,{type:'wire',lead,post});
      blocked(setup,{type:'start'});
      wire('red','B');wire('black','B');
      blocked(setup,{type:'start'});
      wire('black','A');
      blocked(setup,{type:'start'});
      wire('red','A');wire('black','B');
    }
    const adjust=(s,key,value)=>update(s,{type:'adjust',key,value});
    for(const f of m.fields){
      for(const value of [NaN,f.min-f.step,f.max+f.step,f.min+f.step*.3]){
        blocked(setup,{type:'adjust',key:f.key,value});
        assert.equal(m.validate({...setup,settings:{...setup.settings,[f.key]:value}}),false);
      }
    }
    let count=0,invalid=0;
    function test(s){
      const ref=references[m.id](s.settings);
      if(!ref){
        blocked(s,{type:'start'});invalid++;
        assert.equal(m.validate({...s,mode:'complete',sampled:true}),false);
        return;
      }
      const run=update(s,{type:'start'});
      blocked(run,{type:'read'});
      blocked(run,{type:'fit',part:'right'});
      assert.equal(m.measure(run),null);
      const settled=update(run,{type:'finish'});
      assert.equal(m.measure(settled),null);
      const done=update(settled,{type:'read'});
      const row=m.measure(done);
      for(const [key,value] of Object.entries(ref))near(row[key],value,m.id+'.'+key);
      assert.equal(m.validateReading(JSON.parse(JSON.stringify(done)),row),true);
      assert.equal(m.validateReading(done,{...row,[m.metric.key]:row[m.metric.key]+1}),false);
      const repeat=update(update(update(done,{type:'start'}),{type:'finish'}),{type:'read'});
      assert.deepEqual(m.measure(repeat),row);
      assert.equal(m.measure(update(repeat,{type:'fit',part:'left'})),null);
      count++;
    }
    test(setup);
    for(const f of m.fields)for(const v of [f.min,f.max])test(adjust(setup,f.key,v));
    for(let i=0;i<97;i++){
      let s=setup;
      for(const [j,f] of m.fields.entries()){
        const n=Math.round((f.max-f.min)/f.step*((i*(13+6*j))%97)/96);
        s=adjust(s,f.key,Number((f.min+f.step*n).toPrecision(10)));
      }
      test(s);
    }
    if(m.id==='spherical_capacitor')test(adjust(adjust(setup,'outer',.05),'inner',.05));
    console.log('PASS',m.id,count,'independent, repeated measurements and',invalid,'outside the physical domain');
  }
}
