import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseHTML} from 'linkedom';
import {initialState} from '../dist/experiments.js';
import {experiments} from '../dist/practice-catalog.js';
import {evaluate} from '../dist/models.js';
import {buildLabModel} from '../dist/scene3d.js';
import {updateObservation} from '../dist/observation-view.js';
import {mainExperimentIds,isMainExperiment,collectionEntries,retiredExperimentIds} from '../dist/library-selection-v77.js';
import {homeMarkup,cardsMarkup,labMarkup,labPageHeader} from '../dist/views.js';
import {translateShort} from '../dist/language-ui.js';
import {matchesSearch,searchTerms} from '../dist/catalog-search.js';

const visible=collectionEntries(experiments,'all');
const published=new Set(visible.map(e=>e.id));
assert.equal(visible.length,45);
assert.equal(published.size,visible.length);
assert.equal(retiredExperimentIds.length,91);
assert.equal(new Set(retiredExperimentIds).size,retiredExperimentIds.length);
for(const id of retiredExperimentIds)assert.ok(!published.has(id),`Retired entry remains public: ${id}`);
assert.deepEqual(visible,experiments.filter(e=>(!e.extra||isMainExperiment(e.id))&&!retiredExperimentIds.includes(e.id)));
assert.equal(new Set(mainExperimentIds).size,mainExperimentIds.length);
for(const id of ['vaporization','spring_period','bridge','induction','solenoid','young','prism','laser_time','spectrometer','rutherford','surface_tension','reynolds'])assert.ok(published.has(id),id);
for(const id of ['projectile','freefall','vector_components',
 'hydraulic_press','doppler_source','doppler_observer',
 'collision','newton_cradle',
 'pulley'])assert.ok(published.has(id),id);
for(const id of ['banked_turn','drag_fall','vertical_circle','gravitational_force','orbit','oscillator_energy','voltmeter_design'])assert.ok(!published.has(id),id);
for(const id of ['diode_model','debroglie']){
 assert.ok(experiments.some(e=>e.id===id),'Legacy definition preserved: '+id);
 assert.ok(!published.has(id),'Hidden investigation absent from catalog: '+id);
}
assert.ok(visible.some(e=>e.id==='projectile'&&matchesSearch(e,searchTerms('ném xiên'))));
assert.ok(!visible.some(e=>e.id==='drag_fall'&&matchesSearch(e,searchTerms('roi co luc'))));
assert.equal(translateShort('45 thí nghiệm · 1–24'),'45 experiments · 1–24');
const prefs={favorites:['spring_period'],recent:['diode_model','spring_period'],progress:{},layout:{}};
const filters={search:'',grade:'all',topic:'all',filter:'all'};
const icon=()=>'<svg></svg>';
const home=parseHTML(homeMarkup(experiments,prefs,filters,icon)).document;
assert.equal(home.querySelector('#collectionCount').textContent,String(visible.length));
assert.ok(home.querySelector('#collectionCount').hidden);
assert.equal(home.querySelector('#resultCount').hidden,false);
assert.equal(home.querySelector('.home-purpose,.collection-switch,[data-collection],.path-section,[data-path]'),null);
assert.doesNotMatch(home.querySelector('.home-screen').textContent,/Quan sát hiện tượng\. Đo đạc và giải thích\.|Tuyến khảo sát|thí nghiệm chính|Kho bổ trợ/);
assert.equal(home.querySelector('.start-here,.class-entry,.grade-filters,[data-grade]'),null);
assert.doesNotMatch(home.querySelector('.home-screen').textContent,/Chọn lớp học/);
assert.equal(home.querySelectorAll('#library select#gradeFilter').length,1);
const gradeOptions=[...home.querySelectorAll('#gradeFilter option')];
assert.deepEqual(gradeOptions.map(option=>option.value),['all','10','11','12']);
assert.deepEqual(gradeOptions.map(option=>translateShort(option.textContent)),['All grades','Grade 10','Grade 11','Grade 12']);
for(const selector of ['.banner-resume','.recent-entry']){
 assert.equal(home.querySelector(selector).getAttribute('href'),'#lab/spring_period','Resume the latest public investigation');
}
const results=parseHTML(cardsMarkup(visible,prefs,icon)).document;
assert.equal(results.querySelector('.grade-tag,[data-selection],.card-limitation'),null);
assert.doesNotMatch([...results.querySelectorAll('article')].map(node=>node.textContent).join(' '),/Bài chính|Bài bổ trợ/);
const cards=results.querySelectorAll('article');
assert.equal(cards.length,visible.length);
for(const [index,{id}] of visible.entries()){
 const card=cards[index];
 assert.equal(card.querySelectorAll('a').length,1,'One keyboard link opens '+id);
 assert.equal(card.querySelector('.card-open').getAttribute('href'),'#lab/'+id);
 assert.ok(card.querySelector('[data-favorite]')&&card.querySelector('[data-preview]'));
 assert.ok(card.querySelector('[data-thumb="'+id+'"] img'),'Thumbnail retained: '+id);
}
const current=experiments.find(e=>e.id==='spring_period');
const lab=labMarkup(current,{prefs,state:{},config:{switches:{}},controls:'',panel:'data',mode:'explore',experiments},icon);
const page=parseHTML(lab).document;
assert.equal(page.querySelector('.selection-notice,#labSelect optgroup'),null);
assert.deepEqual([...page.querySelectorAll('#labSelect option')].map(o=>o.value),[...published]);
assert.equal(page.querySelector('#labSelect option[selected]').value,current.id);
const legacy=experiments.find(e=>e.id==='diode_model');
const direct=parseHTML(labPageHeader(legacy,{prefs,experiments},icon)).document;
assert.equal(direct.querySelector('#labSelect option[selected]').value,legacy.id);
assert.equal(direct.querySelectorAll('#labSelect option').length,published.size+1);

// Theoretical disclosure is optional; its closed initial state must not remove
// the scientific content or close the user's choice after a locale change.
const {document,window}=parseHTML('<html><body><section id="host"></section><section id="other"></section></body></html>');
Object.assign(globalThis,{document,window,matchMedia:()=>({matches:false})});
window.HTMLCanvasElement.prototype.getContext=()=>({clearRect(){},fillRect(){},fillText(){},measureText:s=>({width:s.length*14})});
const host=document.querySelector('#host'),other=document.querySelector('#other');
for(const node of [host,other])Object.defineProperty(node,'clientWidth',{value:360});
const build=id=>{const e=experiments.find(e=>e.id===id),s=initialState(e);return buildLabModel(id,s,evaluate(id,s),{labels:false});};
const relation=build('vector_sum');
updateObservation(host,relation.group,'vector_sum','vi-VN',{initialOpen:false});
assert.equal(host.hidden,false);assert.equal(host.querySelector('.observation-details').hasAttribute('open'),false);
assert.ok(host.querySelector('.observation-chart'));
host.querySelector('.observation-details').setAttribute('open','');
updateObservation(host,relation.group,'vector_sum','en-US',{initialOpen:false});
assert.ok(host.querySelector('.observation-details').hasAttribute('open'));
updateObservation(other,relation.group,'vector_sum');
assert.ok(other.querySelector('.observation-details').hasAttribute('open'),'Standalone callers keep the existing default');
const lens=build('ray_slab');
updateObservation(other,lens.group,'ray_slab','vi-VN',{initialOpen:false});
assert.ok(other.querySelector('.observation-details').hasAttribute('open'),'Ray legend stays open');
assert.ok(other.querySelector('.optics-notes'));
for(const model of [relation,lens])model.group.traverse(n=>{n.geometry?.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material]){m?.map?.dispose();m?.dispose();}});
const index=fs.readFileSync(new URL('../dist/experiments/index.html',import.meta.url),'utf8');
const staticCatalog=parseHTML(index).document;
assert.equal(staticCatalog.querySelectorAll('details .catalog-list a').length,0);
const links=[...staticCatalog.querySelectorAll('.catalog-list a')].map(a=>a.getAttribute('href'));
assert.equal(links.length,visible.length);
assert.deepEqual(new Set(links),new Set(visible.map(e=>e.id==='vaporization'?'../#lab/vaporization':e.id+'.html')));
console.log('PASS: '+visible.length+' public investigations in one catalog, image and route inventory, recent work, legacy links, VI/EN and theoretical disclosure.');
