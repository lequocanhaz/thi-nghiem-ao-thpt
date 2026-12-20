import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createPracticeSession, parsePracticeSession, serializePracticeSession, exportPracticeCSV} from '../dist/l3/practice-session.js';
import {collectionEntries} from '../dist/library-selection-v77.js';
import {experiments} from '../dist/practice-catalog.js';
import {matchesSearch,searchTerms} from '../dist/catalog-search.js';
import {precisionEntries,precisionPreview} from '../dist/precision-entries.js';

export function testing(model){
  const change=(s,...actions)=>{
    for(const item of actions){
      const a=typeof item==='string'?{type:item}:item;
      const before=structuredClone(s);
      const result=model.apply(s,a);
      assert.deepEqual(s,before,'immutable model state');
      assert.equal(model.validate(result.state),true,JSON.stringify({s,a,result}));
      s=result.state;
    }
    return s;
  };
  const reject=(s,...actions)=>{
    for(const item of actions){
      const a=typeof item==='string'?{type:item}:item;
      const before=structuredClone(s);
      const result=model.apply(s,a);
      assert.equal(result.state,undefined,JSON.stringify({s,a,result}));
      assert.ok(result.message[0]&&result.message[1]);
      assert.deepEqual(before,s);
    }
  };
  function notebook(first,second,old){
    const session=createPracticeSession(model);
    const run=session.runs[0];
    run.state=second;
    run.notes={prediction:'dự đoán',analysis:'đối chiếu',conclusion:'kết luận'};
    run.readings=[first,second].map((state,i)=>({
      state:structuredClone(state),values:model.measure(state),recordedAt:new Date(1e12+i).toISOString(),
      note:i?'=1+2':'Học sinh, "A"'
    }));
    for(const row of run.readings){
      assert.ok(row.values);
      assert.equal(model.validateReading(row.state,row.values),true);
    }
    const parsed=parsePracticeSession(serializePracticeSession(session),model);
    assert.deepEqual(parsed,session);
    const csv=exportPracticeCSV(parsed,model);
    assert.ok(csv.startsWith('\uFEFF"lab_id"'));
    assert.ok(csv.includes('"note"')&&csv.includes('"Học sinh, ""A"""')&&csv.includes('"\t=1+2"'));
    assert.equal(csv.split('\r\n').length,3);
    for(const column of model.columns){
      const tampered=structuredClone(session);
      tampered.runs[0].readings[1].values[column.key]+=0.01;
      assert.throws(()=>parsePracticeSession(JSON.stringify(tampered),model),TypeError,column.key);
    }
    for(const invalid of [null,{...second,unrelated:1},{...second,[Object.keys(second)[0]]:'unknown'}]){
      const copy=structuredClone(session);
      copy.runs[0].state=invalid;
      assert.throws(()=>parsePracticeSession(JSON.stringify(copy),model));
    }
    if(old){
      const legacy=structuredClone(session);
      const inputs=[legacy.runs[0].state,...legacy.runs[0].readings.map(r=>r.state)];
      for(const s of inputs)for(const k in s)if(!Object.hasOwn(old.initial(),k))delete s[k];
      const raw=serializePracticeSession(legacy);
      const before=parsePracticeSession(raw,old);
      const after=parsePracticeSession(raw,model);
      assert.deepEqual(after.runs[0].readings.map(r=>r.values),before.runs[0].readings.map(r=>r.values));
      assert.equal(model.validate(after.runs[0].state),true);
      assert.deepEqual(after.runs[0].notes,run.notes);
    }
  }
  function catalog(...terms){
    const id=model.id,e=collectionEntries(experiments,'all').find(item=>item.id===id);
    assert.ok(e,id);
    for(const query of terms)assert.ok(matchesSearch(e,searchTerms(query)),query);
    for(const i of [0,1]){
      const p=precisionPreview(e,i);
      assert.equal(p.description,precisionEntries[id].intro[i]);
      assert.ok(p.previewReadings.length===3&&p.previewLatex&&p.learning.goal);
    }
    const read=f=>readFileSync(new URL('../dist/'+f,import.meta.url),'utf8');
    assert.ok(read('experiments/index.html').includes('href="'+id+'.html"'));
    assert.ok(read('sitemap.xml').includes('/experiments/'+id+'.html'));
    const folder=e.standalone?'v194':'v193';
    const cover=readFileSync(new URL('../dist/previews/'+folder+'/'+id+'.webp',import.meta.url));
    assert.ok(cover.length>4096&&cover.toString('ascii',8,12)==='WEBP',id+' preview');
    const page=read('experiments/'+id+'.html');
    assert.ok(page.includes('#lab/'+id+'"')&&page.includes('/previews/'+folder+'/'+id+'.webp'));
  }
  const initial=model.initial();
  assert.ok(model.validate(initial));
  assert.equal(model.measure(initial),null);
  assert.equal(model.validateReading(initial,{}),false);
  reject(initial,{type:'invalid'});
  return {initial,change,reject,notebook,catalog};
}
export const fit=part=>({type:'fit',part});
export const set=(type,value)=>({type,value});
export const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<=tol,a+' vs '+b+' ± '+tol);
