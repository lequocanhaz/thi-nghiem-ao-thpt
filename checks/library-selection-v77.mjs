import assert from 'node:assert/strict';
import fs from 'node:fs';
import {parseHTML} from 'linkedom';
import {experiments,initialState} from '../dist/experiments.js';
import {evaluate} from '../dist/models.js';
import {buildLabModel} from '../dist/scene3d.js';
import {updateObservation} from '../dist/observation-view.js';
import {mainExperimentIds,isMainExperiment,readCollection,resolveCollection,collectionEntries,selectionInfo,selectionCopy} from '../dist/library-selection-v77.js';
import {homeMarkup,cardsMarkup,labMarkup} from '../dist/views.js';
import {translateShort} from '../dist/language-ui.js';
import {matchesSearch,searchTerms} from '../dist/catalog-search.js';

const main=collectionEntries(experiments),archive=collectionEntries(experiments,'archive');
const visible=experiments.filter(e=>!e.extra||isMainExperiment(e.id));
assert.equal(main.length,70);assert.equal(archive.length,54);
assert.equal(visible.length,124);
assert.deepEqual(archive.filter(e=>e.extra),[]);
for(const id of ['projectile','reflection','refraction','lens','freefall','prism','bridge','vector_components',
 'hydraulic_press','torricelli','doppler_source','doppler_observer','grating','wire_field','loop_axis',
 'solenoid','photoelectric','collision','collision_spring','collision_2d','newton_cradle','pressure',
 'mirror','firstlaw','pulley','communicating','ray_slab'])assert.ok(main.some(e=>e.id===id),id);
assert.equal(new Set(mainExperimentIds).size,mainExperimentIds.length);
assert.deepEqual(new Set([...main,...archive].map(e=>e.id)),new Set(visible.map(e=>e.id)));
assert.ok(main.every(e=>isMainExperiment(e.id)&&selectionInfo(e.id).kind==='main'));
assert.equal(collectionEntries(experiments,'main',true).length,visible.length,'Saved/recent entries span both collections');
assert.equal(collectionEntries(experiments,'archive',true).length,visible.length);
assert.equal(readCollection('?collection=archive&q=debroglie'),'archive');
assert.equal(readCollection('?collection=main'),'main');
assert.equal(readCollection('?collection=all'),'all');
for(const query of ['','?collection=invalid','?q=nem+xien'])assert.equal(readCollection(query),'auto');
assert.equal(resolveCollection('auto',false),'main');
assert.equal(resolveCollection('main',true),'main');
assert.equal(resolveCollection('archive',true),'archive');
const searchPool=collectionEntries(experiments,resolveCollection(readCollection('?q=nem+xien'),true));
assert.equal(searchPool.length,visible.length);
assert.ok(searchPool.some(e=>e.id==='projectile'&&matchesSearch(e,searchTerms('ném xiên'))));
assert.ok(!searchPool.some(e=>e.id==='diode_model'));
assert.ok(collectionEntries(experiments,'all',true).every(e=>visible.includes(e)));
for(const id of ['potentiometer','voltage_divider','kirchhoff_loop','diode_model','meter_loading','max_power','battery_series','battery_parallel','debroglie','voltmeter_design']){
 assert.equal(isMainExperiment(id),false);
 assert.equal(selectionInfo(id).kind,'supplementary');
 assert.ok(selectionInfo(id).reason.length>50);
}
for(const id of ['spring_period','potential_point','standing_phase']){
 const info=selectionInfo(id);assert.equal(info.kind,'supplementary');
 assert.ok(mainExperimentIds.includes(info.primary));assert.notEqual(info.primary,id);
 assert.ok(experiments.find(e=>e.id===id));
}
for(const [vi,en] of selectionCopy)assert.equal(translateShort(vi),en,'Exact bilingual collection copy: '+vi);
assert.equal(translateShort('40 thí nghiệm · 1–24'),'40 experiments · 1–24');
const prefs={favorites:['spring_period'],recent:['spring_period'],progress:{},layout:{}},filters={search:'',grade:'all',topic:'all',filter:'all',pathFilter:null};
const home=parseHTML(homeMarkup(experiments,prefs,filters,()=>'<svg></svg>')).document;
assert.equal(home.querySelector('#collectionCount').textContent,String(main.length));
assert.equal(home.querySelector('[data-collection="all"]').textContent,'Tất cả '+visible.length);
const results=parseHTML(cardsMarkup(['ohm','projectile','voltmeter_design'].map(id=>experiments.find(e=>e.id===id)),prefs,()=>'<svg></svg>',true)).document;
for(const [index,id] of ['ohm','projectile','voltmeter_design'].entries()){
 const card=results.querySelectorAll('article')[index];
 assert.equal(card.querySelectorAll('a').length,1,'One keyboard link opens '+id);
 assert.equal(card.querySelector('.card-open').getAttribute('href'),'#lab/'+id);
 assert.ok(card.querySelector('[data-favorite]')&&card.querySelector('[data-preview]'));
 assert.ok(card.textContent.includes(isMainExperiment(id)?'Bài chính':'Bài bổ trợ'));
}
assert.equal(home.querySelector('.recent-entry').getAttribute('href'),'#lab/spring_period','Old supplementary work stays resumable');
const card=parseHTML(cardsMarkup(archive,prefs,()=>'<svg></svg>')).document;
assert.equal(card.querySelectorAll('[data-selection="needs-work"]').length,0);
assert.equal(card.querySelectorAll('[data-selection="supplementary"]').length,archive.length);
assert.equal(card.querySelector('.card-limitation'),null);
for(const e of archive)assert.ok(card.querySelector(`[data-thumb="${e.id}"] img`),'Original thumbnail retained: '+e.id);
const lab=labMarkup(experiments.find(e=>e.id==='spring_period'),{prefs,state:{},config:{switches:{}},controls:'',panel:'data',mode:'explore',experiments},()=>'<svg></svg>');
assert.ok(lab.includes('href="#lab/oscillation"'));
assert.equal(parseHTML(lab).document.querySelectorAll('#labSelect option').length,visible.length);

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
assert.equal(staticCatalog.querySelectorAll('details .catalog-list a').length,archive.length);
assert.equal(staticCatalog.querySelectorAll('.catalog-list a').length,visible.length);
console.log('PASS v77: 70 main / 54 supplementary, full route and image inventory, honest limitations, related investigations, resume safety, VI/EN and reversible theoretical disclosure.');
