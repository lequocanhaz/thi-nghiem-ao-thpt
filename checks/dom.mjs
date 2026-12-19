import {heatEntries} from '../dist/heat-entries.js';
import {experiments as classroomCatalog} from '../dist/practice-catalog.js';
import {renderGraphFeedback} from '../dist/graph-feedback-v81.js';
import {installConversationNavigation} from '../dist/assistant-navigation-v81.js';
import * as librarySelection from '../dist/library-selection-v77.js';
import {mountInquiry} from '../dist/inquiry-v72.js';
import {scientificNumber,scientificText} from '../dist/number-format.js';
import {updateObservation} from '../dist/observation-view.js';
import {mountCircle,updateCircle,phaseToTime} from '../dist/shm-circle.js';
import {searchTerms,matchesSearch,searchRank} from '../dist/catalog-search.js';
import * as visualSettingsModule from '../dist/visual-settings.js';
import {rowInGraphMode,graphColumnLabel} from '../dist/electric-analysis.js';
import {loadTeaching} from '../dist/lesson-loader.js';
import {lessonGuideMarkup,lessonSummaryMarkup} from '../dist/lesson-view.js';
import * as catalogFilters from '../dist/catalog-filters.js';
import {isDriven,processFor,advanceProcess,seekProcess,cleanProcess} from '../dist/playback.js';
import {coordinateProfile,hasCoordinateGrid} from '../dist/coordinates.js';
import {libraryContext} from '../dist/assistant-context.js';
import * as parameterWindows from '../dist/parameter-window.js';
import {guideClips,readoutClips,previewClips} from '../dist/voice-recordings.js';
import * as workspace from '../dist/workspace.js';
import {fitModels,fitSummary,reportMarkup} from '../dist/research.js';
import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {parseHTML} from 'linkedom';
import {experiments,initialState,electricModes} from '../dist/experiments.js';
import {evaluate,duration,clampState} from '../dist/models.js';
import {meters,tableValues} from '../dist/measurements.js';
import {plotGrid} from '../dist/plot-grid.js';
import {graphFor} from '../dist/graphs.js';
import {themeFor,paths,coreParams,parameterFromDrag,adjustParameter,usableParams} from '../dist/learning.js';
import {homeMarkup,cardsMarkup,labMarkup,labPageHeader,discoveryMarkup,coachMarkup} from '../dist/views.js';
import {curriculumOptions,curriculumMeta,curriculumKey} from '../dist/curriculum.js';
import {tableGraph,sweepStates,segments,graphParameter,tableColumnFor} from '../dist/analytics.js';
import {sources,sourceChecked,internationalReferences,internationalChecked} from '../dist/sources.js';
import {Narrator,Tone} from '../dist/media.js';
import {englishStudy,englishIntro,englishTopic} from '../dist/english-study.js';
import {buildLabModel} from '../dist/scene3d.js';
const {document,window}=parseHTML(fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8'));
globalThis.document=document;
// LinkeDOM omits native details/dialog open reflection; model that browser property.
Object.defineProperty(window.HTMLElement.prototype,'open',{configurable:true,get(){return this.hasAttribute('open')},set(value){if(value)this.setAttribute('open','');else this.removeAttribute('open')}});
const context2d={clearRect(){},fillRect(){},strokeRect(){},fillText(){},beginPath(){},roundRect(){},fill(){},stroke(){},arc(){},moveTo(){},lineTo(){},closePath(){},measureText(s){return {width:String(s).length*20}},createLinearGradient(){return {addColorStop(){}}}};
window.HTMLCanvasElement.prototype.getContext=()=>context2d;
window.HTMLElement.prototype.scrollIntoView=function(){};
const selectPrototype=window.HTMLSelectElement.prototype;
Object.defineProperty(selectPrototype,'value',{configurable:true,get(){const option=this.querySelector('option[selected]')||this.querySelector('option');return option?.getAttribute('value')??option?.textContent??''},set(v){this.querySelectorAll('option').forEach(o=>{if((o.getAttribute('value')??o.textContent)===String(v))o.setAttribute('selected','');else o.removeAttribute('selected');});}});
document.querySelector('#dialog').showModal=function(){this.open=true};document.querySelector('#dialog').close=function(){this.open=false};
const frames=[],events=new Map(),storage={},failures=[];document.addEventListener=(name,fn)=>{const previous=events.get(name);events.set(name,previous?event=>Promise.all([previous(event),fn(event)]):fn);};
class Stage{constructor(){this.canvas=document.createElement('canvas');this.model=null;}quality(){}mount(el){assert.ok(el,'3D mount target must exist');if(!el.contains(this.canvas))el.replaceChildren(this.canvas);}update(id,s,d,c){if(!this.model||this.id!==id){this.model?.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose?.()});this.model=buildLabModel(id,s,d,{labels:true,interactive:true,config:c});}else this.model.update(s,d,c);this.id=id;this.s={...s};this.c=c;}view(){}zoom(){}capture(){return ''}dispose(){}}
class BannerScene {constructor(container,{motion=true,resolution='adaptive'}={}){this.container=container;this.motion=motion;this.resolution=resolution;}notify(){const b=document.querySelector('[data-action="banner-motion"]');if(b)b.setAttribute("aria-pressed",String(this.motion));}setResolution(v){this.resolution=v;}setMotion(v){this.motion=v;}setSpread(v){this.spread=v;}setScroll(v){this.scroll=v;}setQuality(v){this.quality=v;}dispose(){this.disposed=true;}}
const sandbox={heatEntries,mountInquiry,updateObservation,mountCircle,updateCircle,phaseToTime,searchTerms,matchesSearch,searchRank,isDriven,processFor,advanceProcess,seekProcess,cleanProcess,coordinateProfile,hasCoordinateGrid,plotGrid,LabAssistant:class{constructor({getContext}){this.getContext=getContext;}refreshContext(){this.currentKey=this.getContext()?.id||'library';}},BannerScene,guideClips,readoutClips,previewClips,SoftwareScene:class extends Stage{constructor(...args){super(...args);this.isSoftware=true;}},fitModels,fitSummary,reportMarkup,rowInGraphMode,graphColumnLabel,document,window:{scrollTo(){},addEventListener(){}},location:{hash:'',search:'',href:'https://lab.example/'},navigator:{clipboard:{writeText:async()=>{}}},localStorage:{getItem:k=>storage[k]||null,setItem:(k,v)=>storage[k]=v},requestAnimationFrame:fn=>{frames.push(fn);return frames.length},cancelAnimationFrame(){},setTimeout:fn=>0,clearTimeout(){},matchMedia:()=>({matches:false}),console,Number,Math,JSON,Object,Array,String,Map,Set,Blob,URL,URLSearchParams,structuredClone,experiments:classroomCatalog,initialState,electricModes,evaluate,duration,clampState,meters,tableValues,graphFor,themeFor,paths,coreParams,parameterFromDrag,adjustParameter,usableParams,homeMarkup,cardsMarkup,labMarkup,discoveryMarkup,coachMarkup,curriculumOptions,curriculumMeta,curriculumKey,tableGraph,sweepStates,segments,graphParameter,tableColumnFor,sources,sourceChecked,Narrator,Tone,LabScene:Stage,observeThumbnails(){},stopThumbnails(){},installMathObserver(){},getLocale(){return 'vi-VN'},englishTitle:id=>id,translateShort:text=>text,englishStudy,englishIntro,englishTopic,installLanguageUI(){}};
sandbox.TestLabScene=sandbox.LabScene;sandbox.TestSoftwareScene=sandbox.SoftwareScene;sandbox.loadRenderers=async()=>({LabScene:sandbox.TestLabScene,SoftwareScene:sandbox.TestSoftwareScene});sandbox.history={pushState(_state,_title,url){sandbox.location.href=String(url);sandbox.location.search=new URL(url).search;},replaceState(_state,_title,url){sandbox.location.href=String(url);sandbox.location.search=new URL(url).search;}};
Object.assign(sandbox,{loadTeaching,lessonGuideMarkup,lessonSummaryMarkup,labPageHeader},visualSettingsModule,catalogFilters,librarySelection,workspace,parameterWindows,{internationalReferences,internationalChecked,libraryContext,scientificNumber,scientificText,rawParameterText:workspace.parameterText,originalPlotGrid:plotGrid});Object.assign(sandbox,{renderGraphFeedback,installConversationNavigation});
// Native import() inside a VM has no implicit module base. Resolve the same
// relative URLs as app.js so the switcher can start a real lazy import.
const applicationURL=new URL('../dist/app.js',import.meta.url);
sandbox.loadApplicationModule=path=>import(new URL(path,applicationURL));
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(applicationURL,'utf8')
  .replace(/^import[^\n]+\n/gm,'')
  .replace(/\bimport\(/g,'loadApplicationModule('),sandbox);
vm.runInContext('LabScene=TestLabScene;SoftwareScene=TestSoftwareScene;',sandbox);
assert.equal(document.querySelectorAll('.experiment-card').length,24);
const visibleIds=new Set(librarySelection.collectionEntries(classroomCatalog,'all').map(e=>e.id));
const exec=code=>vm.runInContext(code,sandbox);
assert.equal(visibleIds.size,131);
assert.ok(document.querySelector('#collectionCount').hidden);
assert.equal(document.querySelector('#collectionCount').textContent,String(visibleIds.size));
assert.equal(document.querySelector('.home-purpose,.path-section,[data-path],[data-collection],.grade-tag,[data-selection]'),null);
for(const scope of ['main','archive','all']){
 sandbox.location.href='https://lab.example/?collection='+scope+'#library';
 exec('renderCards()');
 assert.equal(sandbox.location.href,'https://lab.example/#library');
 assert.ok(document.querySelector('#resultCount').textContent.startsWith(visibleIds.size+' '));
 assert.equal(document.querySelector('[data-remove-filter=collection]'),null);
}
sandbox.location.href='https://lab.example/';
assert.equal(exec('assistant.getContext().totalExperiments'),visibleIds.size,'Home chat uses the real catalog count');
const click=async sel=>{const button=document.querySelector(sel);assert.ok(button,'Missing real button: '+sel);await events.get('click')({target:button});};
for(const e of experiments){sandbox.id=e.id;exec('mode="measure";renderLab(experiments.find(e=>e.id===id));rows=[];state.t=0');assert.equal(document.querySelectorAll('#inquiryWorkbook .inquiry-workbook').length,1,e.id+' inquiry mounted once');assert.equal(exec('assistant.getContext().id'),e.id);assert.equal(exec('assistant.getContext().catalog.totalExperiments'),visibleIds.size);assert.equal(document.querySelector('#dragHint'),null,'Do not auto-create missing elements');assert.ok(document.querySelector('#directValue').textContent.length>0);
 const directRange=document.querySelector('#directRange');
 assert.ok(directRange&&!directRange.closest('.direct-tools').hidden,e.id+' direct slider is available');
 const directKey=exec('config.dragKey'),directStart=exec('state[config.dragKey]');
 const step=Number(directRange.getAttribute('step')),minimum=Number(directRange.getAttribute('min')),maximum=Number(directRange.getAttribute('max'));
 assert.ok(step>0&&maximum>minimum&&directStart>=minimum&&directStart<=maximum,e.id+' slider limits');
 assert.equal(document.querySelector('label[for=directRange]').id,'directRangeLabel');
 const directTrial=directStart+step<=maximum?directStart+step:directStart-step;
 const beforeDirectRows=exec('JSON.stringify(rows)');
 directRange.value=String(directTrial);events.get('input')({target:directRange});
 assert.equal(exec('config.dragKey'),directKey);
 assert.ok(Math.abs(exec('state[config.dragKey]')-directTrial)<=Math.max(1e-12,Math.abs(directTrial)*1e-9),e.id+' direct slider changes model state');
 assert.equal(exec('JSON.stringify(rows)'),beforeDirectRows,e.id+' direct slider preserves saved readings');
 directRange.value=String(directStart);events.get('input')({target:directRange});
 if(e.id==='oscillation'){assert.ok(document.querySelector('[data-shm-cart]'),'Default linked view includes the spring mass');assert.equal(document.querySelector('#visual').hidden,true,'Linked view hides the WebGL host');await click('[data-projection="3d"]');assert.equal(document.querySelector('#shmCirclePanel').hidden,true,'Model view hides linked controls');}assert.ok(document.querySelector('#visual canvas'),e.id+' 3D tree must mount');await click('[data-action="record"]');assert.equal(document.querySelectorAll('#rows tr').length,1);const storedRows=exec('JSON.stringify(rows)'),storedState=exec('JSON.stringify(state)');assert.equal(document.querySelector('[data-projection="2d"]'),null);assert.equal(exec('config.viewMode'),'3d');assert.equal(exec('JSON.stringify(rows)'),storedRows);assert.equal(exec('JSON.stringify(state)'),storedState);const def=e.params.find(p=>p.key!=='t'),original=exec('state[active.params.find(p=>p.key!=="t").key]');let trial=original+def.step<=def.max?original+def.step:original-def.step;const input=document.querySelector(`[data-number="${def.key}"]`);input.value=String(trial);await events.get('change')({target:input});assert.ok(Math.abs(exec('state[active.params.find(p=>p.key!=="t").key]')-trial)<Math.max(1e-10,Math.abs(trial)*1e-9),e.id+' numeric adjustment in 3D');input.value=String(original);await events.get('change')({target:input});assert.equal(exec('JSON.stringify(rows)'),storedRows);await click('[data-projection="3d"]');assert.equal(exec('config.viewMode'),'3d');assert.equal(exec('JSON.stringify(rows)'),storedRows);assert.ok(!/NaN|undefined|Infinity/.test(document.querySelector('#graph').innerHTML),e.id+' actual DOM chart');
const staticMode=exec('staticIds.has(active.id)');assert.equal(document.querySelector('#play').hidden,false,e.id+' play control is available');await click('[data-action="play"]');assert.equal(exec('running'),true,e.id+' starts');if(staticMode){exec('last=1000;for(let i=1;i<=40;i++)animate(1000+i*70)');assert.ok(Math.abs(exec('config.process.position')-.35)<1e-8,e.id+' process must advance without resetting each frame');assert.ok(document.querySelector('#timeValue').textContent.includes('%'));}else{const before=exec('state.t');exec('last=1000;animate(1060)');assert.ok(exec('state.t')>before,e.id+' animation must advance');}assert.ok(document.querySelector('#timeValue').textContent.length>0);await click('[data-action="play"]');assert.equal(exec('running'),false);
for(const panel of ['discover','data','tasks','theory','sources']){await click(`[data-panel="${panel}"]`);assert.ok(document.querySelector('#panel').childElementCount>0,e.id+' '+panel);}
console.log('PASS DOM',e.id);}
// Both change listeners must execute; importing presentation tools must not replace numeric input handling.
exec('renderLab(experiments.find(e=>e.id==="projectile"));state.t=.4;rows=[];record();running=false;refresh()');
const visualCanvas54=document.querySelector('#visual canvas'),visualInput54=document.querySelector('[data-number]'),visualState54=exec('JSON.stringify([state,rows,config])');
const visualMode54=document.querySelector('[data-visual-setting="mode"]');assert.ok(visualMode54);visualMode54.value='high-contrast';await events.get('change')({target:visualMode54});
assert.equal(document.querySelector('.stage-shell').dataset.visualContrast,'high');assert.equal(document.querySelector('#visual canvas'),visualCanvas54);assert.equal(document.querySelector('[data-number]'),visualInput54);assert.equal(exec('JSON.stringify([state,rows,config])'),visualState54);assert.equal(JSON.parse(storage['quanh-visual-v1']).mode,'high-contrast');
visualMode54.value='standard';await events.get('change')({target:visualMode54});assert.equal(exec('JSON.stringify([state,rows,config])'),visualState54);
console.log('PASS visual settings DOM: shared change dispatch retains both listeners, physical state/config/rows and canvas/input identities.');
exec('renderLab(experiments.find(e=>e.id==="ohm"));rows=[];for(let i=0;i<10;i++){changeState("u",i*2/3);record();}');
exec('config.graphMode="measured";config.graphX=0;config.graphY=2;renderGraphOptions();renderGraph()');assert.equal(exec('rows.length'),10);assert.ok(document.querySelector('#graphX'));assert.ok(document.querySelector('#graphY'));
for(const selector of ['[data-action="report"]','[data-action="pin"]','[data-action="restart-view"]'])assert.equal(document.querySelector(selector),null,'Removed tool '+selector);
// Keep exercising the old renderer used to read previous sessions. All live
// links, including interference, are covered by the separate route assertions.
exec('location.hash="#sources";route();renderLab(experiments.find(e=>e.id==="interference"))');
assert.ok(document.querySelector('#visual canvas'));
assert.equal(exec('renderErrors.length'),0);assert.equal(failures.length,0);console.log('PASS parsed HTML DOM: 300 legacy renderers, direct parameter sliders, labels, mounted models, play/pause time advancement, real button actions, panel transitions, recording and simplified tools. WebGL pixels are not tested.');
// Per-lab projection/axes settings survive save, route changes, A/B and session import validation.
exec('renderLab(experiments.find(e=>e.id==="electric"));state.z1=.12;rows=[]');await click('[data-action="record"]');exec('config.viewPlane="top";refresh()');assert.equal(exec('config.viewPlane'),'top');const keep=exec('JSON.stringify(rows)');await click('[data-action="toggle-axes"]');assert.equal(exec('config.switches.axes'),false);exec('config.viewMode="2d";save();renderLab(experiments.find(e=>e.id==="ohm"));renderLab(experiments.find(e=>e.id==="electric"))');assert.equal(exec('config.viewMode'),'3d');assert.equal(exec('config.viewPlane'),'top');assert.equal(exec('config.switches.axes'),false);assert.equal(exec('JSON.stringify(rows)'),keep);assert.equal(exec('state.z1'),.12);assert.equal(exec('importedConfig({viewMode:"2d",viewPlane:"top"}).viewMode'),'3d');assert.equal(exec('importedConfig({viewMode:"invalid",viewPlane:"diagonal"}).viewMode'),'3d');
console.log('PASS v28: 300 legacy views in 3D preserve state and measurements; per-lab plane/axes restore and session schema validation. DOM only, no browser pixels.');

// Failure of the renderer must leave the numerical experiment usable.
Stage.forceFailure=true;const constructor=Stage;
sandbox.TestLabScene=class {constructor(){throw Error('Synthetic WebGL construction failure')}};exec('LabScene=TestLabScene');
exec('viewer?.dispose();viewer=null;viewFailed=false;renderLab(experiments.find(e=>e.id==="ohm"));rows=[]');assert.ok(document.querySelector('[data-action="retry-3d"]'));assert.equal(exec('viewer.isSoftware'),true);assert.equal(document.querySelector('#rendererNotice').hidden,false);assert.ok(document.querySelector('#readouts').textContent.includes('Dòng điện'));await click('[data-action="record"]');assert.equal(exec('rows.length'),1);assert.equal(document.querySelectorAll('#rows tr').length,1);
sandbox.TestLabScene=constructor;exec('LabScene=TestLabScene');await click('[data-action="retry-3d"]');assert.ok(document.querySelector('#visual canvas'));assert.equal(exec('rows.length'),1);
exec('renderLab(experiments.find(e=>e.id==="refraction"))');assert.equal(document.querySelector('[data-action="play"]').textContent,'Phát tia');await click('[data-action="play"]');exec('last=1000;animate(1200)');assert.equal(exec('running'),true);await click('[data-action="play"]');assert.equal(exec('running'),false);
exec('renderLab(experiments.find(e=>e.id==="hooke"))');assert.equal(document.querySelector('[data-action="play"]').hasAttribute('hidden'),false);await click('[data-action="step"]');assert.ok(exec('config.process.position')>0);assert.equal(document.querySelector('.static-hint'),null);
assert.ok(exec('renderErrors.some(e=>e.includes("Synthetic WebGL"))'));exec('renderErrors=[]');console.log('PASS renderer failure fallback, numerical recording, renderer retry without data loss, optical emission control and honest static experiment controls.');
exec('active=null;document.querySelector("#main").innerHTML="<section class=\\"startup-state\\">Loading</section>";location.hash="#main";route()');assert.equal(document.querySelectorAll('.experiment-card').length,24,'#main must not strand the startup screen');
console.log('PASS startup-anchor regression.');
// Keep an already-open assistant synchronized on non-lab routes too.
exec('let linkedSetupForTest;const originalOpenPracticeForRouteTest=openPractice;openPractice=(id,generation,setup)=>{practicePendingId=id;linkedSetupForTest=setup};openDialog("Xem trước", "Định luật Ohm");location.hash="#lab/ohm";route()');
assert.equal(exec('practicePendingId'),'ohm','Opening the default Ohm link launches the hands-on bench');
assert.equal(document.querySelector('#dialog').open,false,'Opening practice closes the quick preview dialog');
assert.deepEqual(Array.from(exec('Object.keys(practiceLoaders)')).sort(),classroomCatalog.map(e=>e.id).sort());
for(const id of exec('Object.keys(practiceLoaders)').filter(id=>id!=='ohm')){
  sandbox.practiceRouteId=id;
  assert.ok(classroomCatalog.some(experiment=>experiment.id===id),id+' is a real catalog experiment');
  exec('location.hash="#lab/"+practiceRouteId;route()');
  assert.equal(exec('practicePendingId'),id,id+' primary link opens the hands-on bench');
}
exec('location.hash="#lab/ohm?source=classroom";route()');assert.equal(exec('practicePendingId'),'ohm','Metadata in a link keeps the hands-on bench');
exec('location.hash="#lab/ohm?practice=1";route()');assert.equal(exec('practicePendingId'),'ohm','Previously shared practice links still work');
exec('location.hash="#lab/ohm?view=model&practice=1&source=classroom&s="+encodeURIComponent(JSON.stringify({state:{u:12,r:20}}));route()');
assert.equal(exec('practicePendingId'),'ohm','All former model and practice links open the primary equipment');
const linkedOhm = JSON.parse(exec('JSON.stringify(legacyLinkedLabSession(experiments.find(e=>e.id==="ohm"),linkedSetupForTest))'));
assert.equal(linkedOhm.schema,'thpt.session.v1');
assert.equal(linkedOhm.state.u,12);
assert.equal(linkedOhm.state.r,20);
const redirectedOhm = new URLSearchParams(new URL(sandbox.location.href).hash.split('?')[1]);
assert.equal(redirectedOhm.get('source'),'classroom');
assert.equal(redirectedOhm.get('view'),null);
assert.equal(redirectedOhm.get('practice'),null);
assert.equal(redirectedOhm.get('s'),exec('linkedSetupForTest'));
assert.equal(exec('legacyLinkedLabSession(experiments.find(e=>e.id==="ohm"),"{bad")'),null);
exec('openPractice=originalOpenPracticeForRouteTest');
exec('location.hash="#library";route()');assert.equal(exec('assistant.currentKey'),'library');
exec('location.hash="#lab/wave?view=model";route();location.hash="#sources";route()');assert.equal(exec('assistant.currentKey'),'library');assert.equal(document.title,'Nguồn học liệu · Quanh Lab');
exec('location.hash="#";route()');assert.ok(document.querySelector('#bannerTitle'));
exec('mode="measure";renderLab(experiments.find(e=>e.id==="ohm"));applyLayout()');
const responsiveGraph=document.querySelector('#graph');Object.defineProperty(responsiveGraph,'clientWidth',{configurable:true,value:264});Object.defineProperty(responsiveGraph,'clientHeight',{configurable:true,value:380});exec('renderGraph()');assert.equal(document.querySelector('#graph svg').getAttribute('viewBox'),'0 0 264 380');
Object.defineProperty(responsiveGraph,'clientWidth',{configurable:true,value:390});exec('applyLayout()');assert.equal(document.querySelector('#graph svg').getAttribute('viewBox'),'0 0 390 380');
console.log('PASS v34: real routes reset assistant context on library/sources; actual graph width and layout resize update the SVG viewBox.');
// The simplified workspace keeps real recording, fits and notes.
const change=async(sel,value,checked)=>{const el=document.querySelector(sel);assert.ok(el,'Missing change control '+sel);if(value!==undefined)el.value=value;if(checked!==undefined)el.checked=checked;await events.get('change')({target:el});};
exec('mode="measure";renderLab(experiments.find(e=>e.id==="ohm"));rows=[];state.u=6;state.r=10');
exec('for(let i=0;i<10;i++){changeState("u",i*2/3);record();}config.graphMode="measured";config.graphX=0;config.graphY=2;renderGraphOptions();renderGraph();');
await change('#fitLine',undefined,true);assert.ok(document.querySelector('#fitModel'));assert.ok(document.querySelector('.fit-metrics').textContent.includes('RMSE'));assert.ok(document.querySelector('.residual-plot svg'));assert.ok(exec('rows.every(r=>r.recordedAt&&r.s.r===10)'));
await change('#fitModel','square');assert.ok(document.querySelector('.fit-equation').textContent.includes('x²'));await change('#fitModel','linear');
exec('state.u=6;state.r=20');await click('[data-action="record"]');assert.ok(document.querySelector('.analysis-notice').textContent.includes('Điện trở'));
await click('[data-panel="tasks"]');document.querySelector('#notes').value='Nhận xét <script> không chạy';exec('download=(text,name,type)=>{globalThis.exported={text,name,type}}');await click('[data-action="notes"]');assert.equal(exec('panel'),'tasks');assert.equal(sandbox.exported.text,'Nhận xét <script> không chạy');assert.equal(sandbox.exported.type,'text/plain;charset=utf-8');
await click('[data-action="focus"]');assert.ok(document.querySelector('.lab.focus'));await click('[data-action="focus"]');assert.equal(document.querySelector('.lab.focus'),null);
await change('#labSelect','phasechange');
exec('route()');
assert.equal(exec('practicePendingId'),'phasechange');
assert.equal(document.querySelector('.lab-interactive #labSelect').value,'phasechange');
// Leave before the asynchronous mount, like a quick back navigation.
exec('location.hash="#library";route()');
assert.equal(exec('practicePendingId'),null);
exec('renderLab(experiments.find(e=>e.id==="phasechange"));rows=[];const maximum=duration(active,state,getData());for(let i=0;i<10;i++){state.t=maximum*i/9;record();}config.graphMode="measured";config.graphX=0;config.graphY=1;renderGraphOptions();renderGraph()');assert.equal(exec('rows.length'),10);assert.ok(exec('rows.at(-1).s.t')>10);assert.ok(exec('rows.every(r=>r.s.mass===rows[0].s.mass&&r.s.power===rows[0].s.power)'));assert.ok(!/NaN|undefined|Infinity/.test(document.querySelector('#graph').innerHTML));
assert.equal(exec('renderErrors.length'),0);
console.log('PASS research DOM: fit selection/residuals, recorded timestamps, mixed-conditions notice, plain text notes, focus, experiment switcher and time sampling beyond 10 seconds.');
// New catalog controls must reach every experiment without mounting 150 cards at once.
exec('catalogPage=1;catalogSort="default";filter="all";grade="all";topic="all";search="";renderHome()');
assert.equal(document.querySelectorAll('.experiment-card').length,24);assert.ok(document.querySelector('#resultCount').textContent.startsWith(visibleIds.size+' '));const seen=new Set();
for(let page=1;page<=Math.ceil(visibleIds.size/24);page++){
 exec('catalogPage='+page+';renderCards()');
 for(const card of document.querySelectorAll('[data-thumb]'))seen.add(card.dataset.thumb);
}
assert.deepEqual(seen,visibleIds,'Every experiment must be reachable by pagination');
const selectedSection=curriculumOptions(experiments).find(item=>item.grade===11&&item.key==='11:Điện trường');
assert.ok(selectedSection,'grade 11 electric-field curriculum section exists');
await change('#curriculumTopicFilter',selectedSection.key);
assert.ok([...document.querySelectorAll('[data-thumb]')].every(node=>curriculumKey(experiments.find(e=>e.id===node.dataset.thumb))===selectedSection.key),'Curriculum selector filters by grade and topic');
await click('[data-action="clear-filters"]');
assert.equal(exec('curriculumFilter'),'all','Clear filters resets curriculum selector');
assert.equal(document.querySelector('#levelFilter'),null);
await change('#catalogSort','name');assert.equal(exec('catalogPage'),1);
exec('search="quang dien";catalogPage=1;renderCards()');assert.ok(document.querySelector('[data-thumb="photoelectric"]'));
await loadTeaching(experiments.find(e=>e.id==='hydraulic_press'));
exec('renderLab(experiments.find(e=>e.id==="hydraulic_press"));config.guideStep=0;renderCoach()');const originalForce=exec('state.force');await click('#coach [data-action="lesson-control"]');assert.equal(exec('state.force'),originalForce,'Selecting the investigation does not replace conditions with arbitrary presets');assert.equal(exec('config.processKey'),exec('active.lesson.controlKey'));await click('[data-coach="1"]');await click('[data-action="coach-record"]');assert.equal(exec('config.guideStep'),2);assert.ok(exec('rows.length')>0);assert.equal(document.querySelector('#coach p').textContent,experiments.find(e=>e.id==='hydraulic_press').lesson.explanation);
for(const e of experiments){await loadTeaching(e);sandbox.id=e.id;exec('renderLab(experiments.find(e=>e.id===id));config.guideStep=0;renderCoach()');assert.equal(document.querySelector('#coach p').textContent,e.lesson.investigation);const before=exec('JSON.stringify(state)');await click('#coach [data-action="lesson-control"]');assert.equal(exec('JSON.stringify(state)'),before,e.id+' preserves initial conditions');assert.ok(!/NaN|undefined/.test(document.querySelector('#readouts').textContent),e.id+' guided state');}
exec('renderLab(experiments.find(e=>e.id==="lc_oscillator"))');await click('[data-action="play"]');exec('last=1000;animate(1060)');assert.ok(exec('running'),'Slowed LC should remain running after a display frame');assert.ok(exec('state.t')>0);assert.equal(exec('renderErrors.length'),0);
console.log('PASS published pagination, subject/search/sort, 300 authored investigations, safe control selection and recording, and slowed LC with physical model time.');
// v9: layout changes share the same state, rows and renderer.
exec('mode="measure";renderLab(experiments.find(e=>e.id==="ohm"));rows=[];changeState("u",6);record();panel="tasks";renderPanel()');
document.querySelector('#notes').value='Giữ điện trở cố định';
const beforeLayout=exec('JSON.stringify({state,rows,pinned})'),originalViewer=exec('viewer');
await click('[data-mode="present"]');assert.equal(document.querySelector('.lab').dataset.layout,'present');assert.equal(exec('viewer'),originalViewer);assert.equal(exec('JSON.stringify({state,rows,pinned})'),beforeLayout);
await click('[data-action="exit-present"]');assert.equal(exec('mode'),'measure');assert.equal(exec('panel'),'tasks');assert.equal(document.querySelector('#notes').value,'Giữ điện trở cố định');assert.equal(exec('JSON.stringify({state,rows,pinned})'),beforeLayout);
await click('[data-mode="explore"]');assert.equal(document.querySelector('.lab').dataset.dockCollapsed,'true');await click('[data-action="toggle-dock"]');assert.equal(document.querySelector('.lab').dataset.dockCollapsed,'false');
assert.equal(document.querySelector('#guidePanel').open,false);await click('[data-action="toggle-guidance"]');assert.equal(document.querySelector('.lab').dataset.guidance,'true');assert.equal(document.querySelector('#guidePanel').open,true);await click('[data-action="toggle-guidance"]');assert.equal(document.querySelector('.lab').dataset.guidance,'false');assert.equal(document.querySelector('#guidePanel').open,false);
await click('[data-action="toggle-controls"]');assert.equal(document.querySelector('.lab').dataset.controlsCollapsed,'true');await click('[data-action="restore-layout"]');assert.equal(document.querySelector('.lab').dataset.controlsCollapsed,'false');
await click('[data-mode="measure"]');
const keydown=async(sel,key)=>{const el=document.querySelector(sel);assert.ok(el,sel);await events.get('keydown')({target:el,key,preventDefault(){}});};
await keydown('[data-resize="dockWidth"]','End');assert.equal(exec('prefs.layout.dockWidth'),900);await keydown('[data-resize="dockWidth"]','ArrowLeft');assert.equal(exec('prefs.layout.dockWidth'),890);
const handle=document.querySelector('[data-resize="controlsWidth"]');events.get('pointerdown')({target:handle,clientX:100,clientY:0,pointerId:1,preventDefault(){}});events.get('pointermove')({clientX:200,clientY:0,pointerId:2});assert.equal(exec('prefs.layout.controlsWidth'),380,'Ignore a second pointer during resize');events.get('pointermove')({clientX:125,clientY:0,pointerId:1});events.get('pointerup')({pointerId:1});assert.equal(exec('prefs.layout.controlsWidth'),355);
await keydown('[data-resize="chartHeight"]','End');assert.equal(exec('prefs.layout.chartHeight'),900);await keydown('[data-resize="tableHeight"]','Home');assert.equal(exec('prefs.layout.tableHeight'),240);
const chart=document.querySelector('#chartPanel');chart.open=false;events.get('toggle')({target:chart});await click('[data-mode="present"]');await click('[data-action="exit-present"]');assert.equal(document.querySelector('#chartPanel').hasAttribute('open'),false,'chart collapse survives layout transitions');await click('[data-action="restore-layout"]');assert.equal(document.querySelector('#chartPanel').open,true);
// Select chart points by recorded index, preserving graph axes and exact apparatus state.
exec('rows=[];state.u=0;record();state.u=6;record();state.u=12;record();config.graphMode="measured";config.graphX=0;config.graphY=2;renderGraphOptions();renderGraph()');
await click('[data-graph-row="1"]');assert.equal(exec('state.u'),6);assert.equal(exec('selectedRow'),1);assert.equal(exec('config.graphY'),2);assert.equal(document.querySelectorAll('.selected-row').length,1);assert.ok(document.querySelector('.selected-point'));assert.equal(document.querySelector('#selectedState').hidden,false);
await keydown('[data-graph-row="0"]','Enter');assert.equal(exec('state.u'),0);assert.equal(exec('selectedRow'),0);
exec('changeState("u",3)');assert.equal(exec('selectedRow'),-1);assert.equal(document.querySelectorAll('.selected-row').length,0);assert.equal(document.querySelectorAll('.selected-point').length,0);assert.equal(document.querySelector('#selectedState').hidden,true);
exec('rows.push({values:[4,10,.4,10,1.6]});renderRows();renderGraph()');assert.ok(document.querySelector('[data-row="3"]').disabled);const beforeIncomplete=exec('JSON.stringify(state)');await click('[data-graph-row="3"]');assert.equal(exec('JSON.stringify(state)'),beforeIncomplete);assert.ok(document.querySelector('#toast').textContent.includes('thiếu thiết lập'));
await click('[data-graph-row="1"]');await click('[data-action="reset"]');assert.equal(exec('rows.length'),4);assert.equal(exec('selectedRow'),-1);
// Real markup for all previews and native mathematical expressions.
// quickPreview uses classroom benches, which can have different apparatus
// and formulas from the original models checked above. Include vaporization.
const previewFormulas={
  incline:'a = g(sin α − μₖ cos α)',pulley:'F = (m + M)g/n,  s = nh',
  lever:'ΣM = 0',torque_angle:'M = Fr sin α = Fd',hydraulic_press:'F₁/S₁ = F₂/S₂',
  vaporization:'L = PΔt / (m₀ − m)'
};
for(const e of classroomCatalog){
  sandbox.id=e.id;exec('quickPreview(id)');
  assert.ok(document.querySelector('.quick-preview'));
  if(e.id==='isobaric')assert.equal(document.querySelector('#dialogTitle').textContent,'Định luật Charles');
  assert.equal(document.querySelector('.quick-preview a').getAttribute('href'),'#lab/'+e.id);
  const formula=previewFormulas[e.id]??e.lesson?.formulaText??e.formula;
  assert.equal(document.querySelector('.quick-preview math').getAttribute('aria-label'),formula,e.id);
  assert.ok(!/NaN|undefined|Infinity/.test(document.querySelector('.preview-readings').textContent),e.id+' preview finite');
  document.querySelector('#dialog').close();
}
exec('grade="all";topic="all";search="";filter="all";catalogPage=1;renderHome()');await click('[data-preview]');assert.equal(document.querySelector('#dialog').open,true);document.querySelector('#dialog').close();assert.equal(document.querySelector('.start-here,.class-entry,.grade-filters,[data-grade]'),null);assert.ok(document.querySelector('#library select#gradeFilter'));assert.ok(document.querySelector('.continue-entry'));
// Touch scrolling must not seek the physical state. Only a completed tap may seek.
exec('mode="measure";renderLab(experiments.find(e=>e.id==="ohm"));rows=[];config.graphMode="model";record();state.u=3;refresh()');
const graphSVG=document.querySelector('#graph svg');graphSVG.getBoundingClientRect=()=>({left:0,top:0,width:720,height:380});graphSVG.createSVGPoint=()=>({x:0,y:0,matrixTransform(){return {x:this.x,y:this.y}}});graphSVG.getScreenCTM=()=>({inverse:()=>({})});
const tapX=exec('graphLayout.m.l+graphLayout.pw*.72'),touchSnapshot=exec('JSON.stringify({state,rows})');
events.get('pointerdown')({target:graphSVG,pointerType:'touch',pointerId:7,clientX:tapX,clientY:100});assert.equal(exec('JSON.stringify({state,rows})'),touchSnapshot);
events.get('pointermove')({pointerId:7,clientX:tapX,clientY:125});events.get('pointerup')({pointerId:7,clientX:tapX,clientY:125});assert.equal(exec('JSON.stringify({state,rows})'),touchSnapshot,'Scroll preserves physical parameters');
events.get('pointerdown')({target:graphSVG,pointerType:'touch',pointerId:8,clientX:tapX,clientY:100});events.get('pointerup')({pointerId:8,clientX:tapX,clientY:101});assert.notEqual(exec('JSON.stringify(state)'),JSON.stringify(JSON.parse(touchSnapshot).state));assert.equal(exec('rows.length'),1);
const afterTap=exec('JSON.stringify(state)');events.get('pointerdown')({target:document.querySelector('#graph svg'),pointerType:'touch',pointerId:9,clientX:tapX,clientY:100});events.get('pointercancel')({pointerId:9});events.get('pointerup')({pointerId:9,clientX:tapX,clientY:100});assert.equal(exec('JSON.stringify(state)'),afterTap);
// CSS fullscreen works when native fullscreen is unavailable, preserving measurements.
const fullscreenSnapshot=exec('JSON.stringify({state,rows})');await click('[data-action="fullscreen"]');assert.ok(document.querySelector('.stage-shell.is-fullscreen'));assert.equal(document.documentElement.classList.contains('model-fullscreen'),true);assert.equal(document.querySelector('[data-action="fullscreen"]').getAttribute('aria-pressed'),'true');assert.ok(exec('fullscreenFocusables(document.querySelector(".stage-shell")).every(n=>!n.closest("[hidden]"))'));let trapped=false;events.get('keydown')({key:'Tab',target:document.querySelector('#visual'),preventDefault(){trapped=true;}});assert.equal(trapped,true);await click('[data-action="fullscreen"]');assert.equal(document.querySelector('.stage-shell.is-fullscreen'),null);assert.equal(exec('JSON.stringify({state,rows})'),fullscreenSnapshot);
await click('[data-action="fullscreen"]');events.get('keydown')({key:'Escape',target:document.querySelector('#visual')});assert.equal(document.querySelector('.stage-shell.is-fullscreen'),null);
console.log('PASS mobile gestures: graph scroll/cancel preserve state, tap seeks; independent resize pointer; fullscreen fallback and Escape preserve data. DOM events only.');
// Compact-screen controls are inline and visible, not hidden in a drawer.
sandbox.matchMedia=q=>({matches:q.includes('max-width: 1100px')||q.includes('pointer: coarse')});exec('prefs.layout.controlsCollapsed=false;renderLab(experiments.find(e=>e.id==="ohm"))');assert.ok(document.querySelector('.stage-shell').nextElementSibling.matches('.controls'));assert.equal(document.querySelector('.lab').dataset.controlsCollapsed,'false');assert.ok(document.querySelector('.controls input[type="number"]'));await click('[data-action="toggle-controls"]');assert.equal(document.querySelector('.lab').dataset.controlsCollapsed,'true');const mobileHeading=document.querySelector('.control-heading h2');let headingFocus=0,numberFocus=0;mobileHeading.focus=()=>headingFocus++;document.querySelector('.controls input[type="number"]').focus=()=>numberFocus++;await click('[data-action="open-parameters"]');assert.equal(document.querySelector('.lab').dataset.controlsCollapsed,'false');assert.equal(headingFocus,1);assert.equal(numberFocus,0,'Opening parameters must not summon mobile keyboard');await click('[data-action="touch-interaction"]');assert.equal(exec('touchInteraction'),true);await click('[data-action="touch-interaction"]');assert.equal(exec('touchInteraction'),false);
exec('sceneHover({key:"source-voltage",clientX:10,clientY:10,dragging:true})');assert.equal(document.querySelector('#sceneTooltip').hidden,false);assert.ok(document.querySelector('#sceneTooltip').textContent.includes('V'));exec('sceneHover(null)');assert.equal(document.querySelector('#sceneTooltip').hidden,true);
assert.equal(exec('renderErrors.length'),0);
console.log('PASS v12 DOM: 3 persistent layouts, prior notebook recovery, collapses, mouse/keyboard resizing, chart/row/model selection, incomplete rows refused, all 300 previews/MathML, inline numeric controls and touch-mode events. No browser pixels or real touch test.');

// The quick demo is replaced with textbook entry links.
exec('location.hash="";renderHome()');assert.equal(document.querySelector('#tryExperiment'),null);assert.equal(document.querySelectorAll('.home-book').length,3);for(const grade of [10,11,12])assert.ok(document.querySelector('.home-book[href="books.html?grade='+grade+'"]'));assert.equal(exec('heroState'),null);
exec('renderLab(experiments.find(e=>e.id==="ohm"));rows=[];record()');await click('[data-action="toggle-renderer"]');assert.equal(exec('viewer.isSoftware'),true);assert.equal(exec('rows.length'),1);await click('[data-action="toggle-renderer"]');assert.ok(!exec('viewer.isSoftware'));assert.equal(exec('rows.length'),1);
console.log('PASS textbook links, software fallback on WebGL failure and manual mode switching without losing data.');
// Library comes before optional demo; collapse/open and breakpoint relocation retain state.
exec('renderHome()');assert.ok(document.querySelector('#library'));assert.equal(document.querySelector('#tryExperiment'),null);assert.equal(exec('heroState'),null);
sandbox.matchMedia=()=>({matches:false});exec('mode="measure";renderLab(experiments.find(e=>e.id==="ohm"));rows=[];record();panel="tasks";renderPanel()');document.querySelector('#notes').value='Ghi chú qua điểm chuyển bố cục';events.get('input')({target:document.querySelector('#notes')});const beforeBreakpoint=exec('JSON.stringify({state,rows,pinned})'),originalInputs=document.querySelector('.controls');sandbox.matchMedia=q=>({matches:q.includes('max-width: 1100px')});exec('applyLayout()');assert.equal(document.querySelector('.stage-shell').nextElementSibling,originalInputs);sandbox.matchMedia=()=>({matches:false});exec('applyLayout()');assert.equal(document.querySelector('.controls-rail > .controls'),originalInputs);assert.equal(exec('JSON.stringify({state,rows,pinned})'),beforeBreakpoint);assert.equal(document.querySelector('#notes').value,'Ghi chú qua điểm chuyển bố cục');
// Native guide toggles update the same persisted preference as the toolbar.
document.querySelector('#guidePanel').open=true;events.get('toggle')({target:document.querySelector('#guidePanel')});assert.equal(exec('prefs.layout.guidance'),true);document.querySelector('#guidePanel').open=false;events.get('toggle')({target:document.querySelector('#guidePanel')});assert.equal(exec('prefs.layout.guidance'),false);assert.equal(document.querySelector('[data-action="toggle-guidance"]').getAttribute('aria-pressed'),'false');
exec('setLayout("explore");prefs.layout.exploreDock=false;applyLayout();config.guideStep=2;renderCoach()');await click('#coach [data-panel="tasks"]');assert.equal(exec('panel'),'tasks');assert.equal(document.querySelector('.lab').dataset.dockCollapsed,'false');assert.equal(document.querySelector('#notes').value,'Ghi chú qua điểm chuyển bố cục');await click('[data-action="save-session"]');assert.ok(sandbox.exported.name.endsWith('-phien.json'));assert.equal(JSON.parse(sandbox.exported.text).notes,'Ghi chú qua điểm chuyển bố cục');assert.equal(JSON.parse(sandbox.exported.text).rows.length,1);
console.log('PASS v12 textbook links and removed quick demo, same controls across breakpoints, preserved notes/rows, native guide toggle, visible notebook shortcut and header session export.');
exec('changeState("u",5)');await change('[data-number="u"]','');assert.equal(exec('state.u'),5);assert.ok(document.querySelector('#toast').textContent.includes('Giá trị trước'));await change('[data-number="u"]','999');assert.equal(exec('state.u'),experiments.find(e=>e.id==='ohm').params.find(p=>p.key==='u').max);assert.ok(document.querySelector('#toast').textContent.includes('giới hạn'));console.log('PASS numeric input feedback: empty entry preserves state; out-of-range entry clamps with an explanation.');



// v18: banner always starts, with no visible media or source annotations.
sandbox.matchMedia=()=>({matches:false});exec('renderHome()');assert.ok(document.querySelector('#bannerTitle'));assert.ok(document.querySelector('.banner-model-links a[href="#lab/ohm"]'));const homeBanner=exec('banner');assert.equal(exec('banner.motion'),true);assert.equal(document.querySelector('[data-action="banner-motion"]'),null);assert.equal(document.querySelector('#bannerSpread'),null);assert.equal(document.querySelector('#bannerStatus'),null);assert.ok(!/NASA|Full HD|Phát video|Tạm dừng video/.test(document.querySelector('.main-banner').textContent));assert.ok(document.querySelector('[data-action="banner-fullscreen"]'));
await click('[data-action="settings"]');await change('#motion',undefined,false);assert.equal(exec('prefs.motion'),false);assert.equal(exec('banner.motion'),true,'interface effects must not stop the banner');await click('[data-action="close-dialog"]');exec('renderLab(experiments.find(e=>e.id==="ohm"))');assert.equal(homeBanner.disposed,true);assert.equal(exec('banner'),null);console.log('PASS v18 continuous banner independent of UI motion preferences, removed media/source annotations, retained fullscreen and route cleanup.');

// v14: catalog controls must retain context and never restart the 3D banner for filtering.
exec('mode="measure";grade="all";topic="all";filter="all";search="";catalogSort="default";catalogPage=1;renderHome()');
const filterBanner=exec('banner');document.querySelector('#search').value='  QUANG    DIEN  ';events.get('input')({target:document.querySelector('#search')});assert.equal(document.querySelector('[data-thumb]').dataset.thumb,'photoelectric','title phrase should rank ahead of incidental description words');assert.equal(exec('banner'),filterBanner);assert.ok(document.querySelector('[data-remove-filter="search"]'));assert.equal(document.querySelector('[data-action="clear-search"]').hidden,false);
await change('#gradeFilter','12');
assert.equal(exec('grade'),'12');
assert.equal(document.querySelector('[data-thumb]').dataset.thumb,'photoelectric');
assert.ok(document.querySelector('[data-remove-filter="grade"]'));
await click('[data-remove-filter="grade"]');
assert.equal(exec('grade'),'all');
assert.equal(document.querySelector('#gradeFilter').value,'all');
assert.equal(exec('search'),'  QUANG    DIEN  ');
await click('[data-action="clear-search"]');
assert.equal(exec('search'),'');
assert.equal(exec('banner'),filterBanner);
await change('#gradeFilter','11');
await click('[data-action="clear-filters"]');
assert.equal(document.querySelector('#gradeFilter').value,'all');
assert.equal(document.querySelector('#activeFilters').hidden,true);
assert.equal(exec('banner'),filterBanner);
const jumped=new Set();
for(let page=1;page<=Math.ceil(visibleIds.size/24);page++){
 await change('#catalogPageSelect',String(page));
 for(const c of document.querySelectorAll('[data-thumb]'))jumped.add(c.dataset.thumb);
}
assert.deepEqual(jumped,visibleIds);assert.ok(document.querySelectorAll('.page-numbers button').length<=7);
exec('prefs.favorites=[];filter="favorites";catalogPage=1;renderCards()');assert.ok(document.querySelector('.empty').textContent.includes('Bấm ngôi sao'));assert.equal(document.querySelectorAll('[data-thumb]').length,0);await click('.empty [data-action="show-all-experiments"]');assert.equal(document.querySelector('#collectionCount').textContent,String(visibleIds.size));assert.equal(document.querySelectorAll('[data-thumb]').length,24);
let shortcut=0;events.get('keydown')({target:document.querySelector('.home'),key:'/',preventDefault(){shortcut++}});assert.equal(shortcut,1);events.get('keydown')({target:document.querySelector('#search'),key:'/',preventDefault(){shortcut++}});assert.equal(shortcut,1,'typing a slash must not be hijacked');
console.log('PASS v14 catalog: relevant search ordering, whitespace/diacritic folding, independent filter removal, no banner remount, all published items via native page jump, explanatory saved-empty state and typing-safe search shortcut.');
// Every experiment exposes an accessible numerical route to its selected 3D parameter.
for(const e of experiments){sandbox.id=e.id;exec('renderLab(experiments.find(e=>e.id===id));config.dragKey=usableParams(active,config).at(-1).key;syncControls()');await click('[data-action="locate-parameter"]');const key=exec('config.dragKey'),field=document.querySelector(`[data-number="${key}"]`);assert.ok(field,e.id+' numerical field');assert.ok(field.getAttribute('aria-describedby'));assert.equal(document.querySelector(`[data-param="${key}"]`).getAttribute('aria-valuetext'),workspace.parameterText(exec('state[config.dragKey]'),e.params.find(p=>p.key===key).unit));for(let parent=field.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')assert.equal(parent.open,true);assert.equal(document.querySelectorAll('.parameter.is-selected').length,1);const ids=[...document.querySelectorAll('#main [id]')].map(el=>el.id);assert.equal(new Set(ids).size,ids.length,e.id+' unique element IDs');assert.equal(document.querySelector('.parameter label label'),null,'numeric label must not be nested in the range label');}
exec('mode="measure";renderLab(experiments.find(e=>e.id==="ohm"));rows=[];state.u=3;record();state.u=6;record();');const recorded=exec('JSON.stringify(rows)'),modelBeforeDelete=exec('JSON.stringify(state)');assert.equal(document.querySelector('[data-measurement-count]').textContent,'2');assert.equal(document.querySelector('#rows tr:first-child td:first-child button').dataset.row,'0');await click('[data-action="clear"]');assert.equal(document.querySelector('#dialog').open,true,'v59 delete requires confirmation');assert.equal(exec('JSON.stringify(rows)'),recorded,'opening confirmation preserves all rows');await click('#dialog [data-action="close-dialog"]');assert.equal(exec('JSON.stringify(rows)'),recorded,'cancel retains rows');await click('[data-action="clear"]');await click('[data-action="confirm-clear-data"]');assert.equal(exec('rows.length'),0);assert.ok(document.querySelector('[data-action="restore-data"]'));assert.ok(document.querySelector('[data-action="csv"]').disabled);assert.ok(document.querySelector('[data-action="clear"]').disabled);assert.equal(exec('JSON.stringify(state)'),modelBeforeDelete);await click('[data-mode="present"]');await click('[data-action="exit-present"]');await click('[data-action="restore-data"]');assert.equal(exec('JSON.stringify(rows)'),recorded);assert.equal(document.querySelector('[data-measurement-count]').textContent,'2');assert.equal(document.querySelector('[data-action="csv"]').disabled,false);await click('[data-row="0"]');assert.equal(exec('state.u'),3);await click('[data-action="clear"]');await click('[data-action="confirm-clear-data"]');exec('renderLab(experiments.find(e=>e.id==="pendulum"));rows=[];renderPanel()');assert.equal(document.querySelector('[data-action="restore-data"]'),null,'a deleted table from another experiment cannot be restored here');
exec('renderLab(experiments.find(e=>e.id==="ohm"));rows=[];deletedRows=null;renderPanel()');await click('#emptyData [data-action="record"]');assert.equal(exec('rows.length'),1);assert.equal(document.querySelector('[data-measurement-count]').textContent,'1');await click('[data-action="play"]');const uSlider=document.querySelector('[data-param="u"]');uSlider.value='4';events.get('input')({target:uSlider});assert.equal(exec('running'),false);assert.equal(exec('state.u'),4);assert.ok(document.querySelector('[data-parameter="u"]').classList.contains('is-selected'));
console.log('PASS v14 all 300 numerical parameter routes, unique IDs/labels, advanced-disclosure opening, selected variable, reversible table deletion isolated by experiment, sticky-column replay action, data counts and parameter changes pause the clock.');
// Opening tools from focus/presentation must reveal a working panel, with no data loss.
exec('mode="measure";renderLab(experiments.find(e=>e.id==="ohm"));rows=[];record();panel="tasks";renderPanel()');document.querySelector('#notes').value='Bảo toàn dữ liệu qua bố cục';exec('save()');const focusedSnapshot=exec('JSON.stringify({state,rows})');await click('[data-action="focus"]');await click('[data-action="open-parameters"]');assert.equal(document.querySelector('.lab.focus'),null);assert.equal(document.querySelector('.lab').dataset.controlsCollapsed,'false');await click('[data-action="focus"]');await click('[data-action="toggle-dock"]');assert.equal(document.querySelector('.lab.focus'),null);assert.equal(document.querySelector('.lab').dataset.dockCollapsed,'false');await click('[data-action="focus"]');await click('[data-action="restore-layout"]');assert.equal(document.querySelector('.lab.focus'),null);await click('[data-mode="present"]');await click('.transport [data-action="toggle-guidance"]');assert.equal(exec('mode'),'measure');assert.equal(document.querySelector('#guidePanel').open,true);assert.equal(exec('JSON.stringify({state,rows})'),focusedSnapshot);assert.equal(document.querySelector('#notes').value,'Bảo toàn dữ liệu qua bố cục');
console.log('PASS tools reveal their panels from focus/presentation without losing model state, rows or draft notes.');

// Physical time may be nanoseconds or thousands of seconds; controls must scale to each model.
let timedCases=0;
for(const e of experiments){sandbox.id=e.id;exec('mode="measure";renderLab(experiments.find(e=>e.id===id));state.t=0;config.loop=false;refresh()');if(exec('staticIds.has(active.id)'))continue;const max=exec('duration(active,state,getData())');assert.ok(+document.querySelector('#time').step>0&&+document.querySelector('#time').step<=max/100,e.id+' scrub resolution follows model duration');assert.equal(document.querySelector('#play').textContent,e.visualOnly?'Phát tia':'Chạy',e.id+' initial action');await click('[data-action="step"]');const afterStep=exec('state.t');assert.ok(afterStep>0&&afterStep<max,e.id+' a step is smaller than the interval');assert.ok(Math.abs(afterStep/max-1/200)<1e-10,e.id+' proportional time step');await click('[data-action="play"]');assert.equal(exec('state.t'),afterStep,e.id+' resume does not reset short model time');await click('[data-action="play"]');assert.equal(exec('state.t'),afterStep,e.id+' pause preserves short time');exec('state.t=duration(active,state,getData());refresh()');assert.equal(document.querySelector('#runStatus').textContent,'Đã kết thúc');await click('[data-action="play"]');assert.equal(exec('state.t'),0,e.id+' completed run restarts at zero');await click('[data-action="play"]');timedCases++;}
console.log('PASS v14 time controls:',timedCases,'dynamic investigations: correct initial label, 1/200 interval steps, pause/resume without tiny-time resets, finished status and restart.');

// Voice controls stay outside the apparatus and reflect the same real narrator state.
exec('updateSpeech({speaking:true,paused:false,loading:false,voices:[]})');assert.equal(document.querySelector('#speechMini').hidden,false);assert.ok([...document.querySelectorAll('[data-action="speech-pause"]')].every(b=>b.textContent==='Tạm dừng'&&!b.disabled));exec('updateSpeech({speaking:true,paused:true,loading:false,voices:[]})');assert.ok([...document.querySelectorAll('[data-action="speech-pause"]')].every(b=>b.textContent==='Tiếp tục'));exec('updateSpeech({speaking:false,paused:false,loading:true,voices:[]})');assert.ok(document.querySelector('#speechMiniStatus').textContent.includes('Đang tải'));assert.ok(document.querySelector('#speechMini [data-action="speech-pause"]').disabled);assert.equal(document.querySelector('#speechMini [data-action="speech-stop"]').disabled,false);exec('updateSpeech({speaking:false,paused:false,loading:false,voices:[]})');assert.equal(document.querySelector('#speechMini').hidden,true);assert.ok(document.querySelector('[data-action="speech-stop"]').disabled);
assert.ok(document.querySelector('.view-menu > summary'),'Scene tools have a native keyboard-accessible menu');await click('[data-action="focus"]');assert.ok(document.querySelector('.lab.focus'));await keydown('#lessonTitle','Escape');assert.equal(document.querySelector('.lab.focus'),null);await click('[data-mode="present"]');await keydown('#lessonTitle','Escape');assert.equal(exec('mode'),'measure');assert.equal(document.querySelector('#dialog').getAttribute('aria-labelledby'),'dialogTitle');assert.equal(exec('renderErrors.length'),0);
console.log('PASS v14 shared voice loading/pause/resume/stop UI, grouped scene tools, Escape restores workspace, native dialog heading label. Audio device and browser focus behavior remain untested.');

// The always-moving banner survives filtering and reloads with UI effects disabled.
exec('prefs.motion=false;renderHome()');const cinematicBanner=exec('banner');assert.equal(exec('banner.motion'),true);assert.equal(document.querySelector('[data-banner-view]'),null);assert.equal(document.querySelector('.main-banner .banner-model-links'),null);assert.ok(document.querySelector('.main-banner .cinematic-poster'));assert.equal(document.querySelector('#bannerResolution'),null);assert.equal(document.querySelector('#bannerResolutionInfo'),null);exec('renderHome()');assert.equal(cinematicBanner.disposed,true);assert.equal(exec('banner.motion'),true);
console.log('PASS v18 clean banner markup and continuous playback policy; actual autoplay is tested with media fixtures separately.');

// Window changes affect only slider precision; typed values still use the full physical domain.
exec('mode="measure";renderLab(experiments.find(e=>e.id==="ohm"));rows=[];state.u=6;record();state.u=9;record();changeState("u",6)');
const windowRows=exec('JSON.stringify(rows)'),windowState=exec('JSON.stringify(state)'),windowData=exec('JSON.stringify(getData())');
document.querySelector('[data-window-min="u"]').value='3';document.querySelector('[data-window-max="u"]').value='9';await click('[data-window-apply="u"]');assert.equal(+document.querySelector('[data-param="u"]').getAttribute('min'),3);assert.equal(+document.querySelector('[data-param="u"]').getAttribute('max'),9);assert.equal(exec('JSON.stringify(state)'),windowState);assert.equal(exec('JSON.stringify(getData())'),windowData);assert.equal(exec('JSON.stringify(rows)'),windowRows);
await click('[data-action="save-session"]');const windowSession=JSON.parse(sandbox.exported.text);assert.equal(windowSession.config.paramWindows.u.min,3);assert.equal(windowSession.config.paramWindows.u.max,9);
await change('[data-number="u"]','12');assert.equal(exec('state.u'),12);assert.equal(exec('config.paramWindows.u'),undefined);assert.equal(+document.querySelector('[data-param="u"]').getAttribute('max'),experiments.find(e=>e.id==='ohm').params.find(p=>p.key==='u').max);assert.equal(exec('JSON.stringify(rows)'),windowRows);
await click('[data-action="restore-layout"]');assert.equal(document.querySelector('#researchPanel').parentElement,document.querySelector('.workspace'));const beforeDock=exec('JSON.stringify({state,rows,config})');await click('[data-action="expand-data"]');assert.equal(document.querySelector('#researchPanel').parentElement,document.querySelector('.experiment-work'));await click('[data-action="expand-data"]');assert.equal(document.querySelector('#researchPanel').parentElement,document.querySelector('.workspace'));await click('[data-mode="present"]');await click('[data-action="exit-present"]');assert.equal(exec('JSON.stringify({state,rows,config})'),beforeDock);
exec('changeState("u",6)');document.querySelector('[data-window-min="u"]').value='8';document.querySelector('[data-window-max="u"]').value='2';await click('[data-window-apply="u"]');assert.equal(exec('config.paramWindows.u'),undefined);assert.ok(document.querySelector('#toast').textContent.includes('khoảng'));
const fileControl=document.querySelector('#sessionFile');fileControl.files=[{size:1000,text:async()=>JSON.stringify(windowSession)}];await events.get('change')({target:fileControl});assert.equal(document.querySelector('#dialog').open,true,'v59 importing a session requires confirmation');assert.equal(exec('config.paramWindows.u'),undefined,'import preview must not replace current parameters');assert.equal(exec('JSON.stringify(rows)'),windowRows);await click('#dialog [data-action="close-dialog"]');assert.equal(exec('config.paramWindows.u'),undefined,'cancel import preserves current configuration');await events.get('change')({target:fileControl});await click('[data-action="confirm-import-session"]');assert.equal(exec('state.u'),6);assert.equal(exec('config.paramWindows.u.min'),3);assert.equal(exec('JSON.stringify(rows)'),windowRows);assert.equal(+document.querySelector('[data-param="u"]').getAttribute('min'),3);await click('[data-action="reset"]');assert.equal(exec('JSON.stringify(rows)'),windowRows);
exec('location.hash="#sources";route()');assert.equal(document.querySelectorAll('.international-sources li').length,12);assert.equal(document.querySelectorAll('.source-page>details').length,visibleIds.size);assert.ok(document.querySelector('.international-sources').textContent.includes('chưa nạp dữ liệu XCOM'));assert.equal(document.querySelectorAll('.source-page a[href*="feynmanlectures"]').length>9,true);
console.log('PASS v16 window apply/validation, full-domain typing, session round trip, model reset retains rows, full-width data dock and modes retain state, 12 international references and all published source entries.');

// v31: grid toggles, route changes and motion preferences preserve scientific state.
exec('mode="measure";renderLab(experiments.find(e=>e.id==="wave"));rows=[];config.switches.axes=true;config.switches.grid=true;config.plotGrid=true;refresh();record()');
const gridState=exec('JSON.stringify(state)'),gridRows=exec('JSON.stringify(rows)');
await click('[data-action="toggle-grid"]');assert.equal(exec('config.switches.grid'),false);assert.equal(document.querySelector('[data-action="toggle-grid"]').getAttribute('aria-pressed'),'false');
await click('[data-action="toggle-plot-grid"]');assert.equal(exec('config.plotGrid'),false);assert.equal(document.querySelectorAll('.plot-grid-major,.plot-grid-minor').length,0);assert.ok(document.querySelectorAll('.plot-tick').length>0);
exec('renderLab(experiments.find(e=>e.id==="ohm"));renderLab(experiments.find(e=>e.id==="wave"))');assert.equal(exec('config.switches.grid'),false);assert.equal(exec('config.plotGrid'),false);assert.equal(exec('JSON.stringify(state)'),gridState);assert.equal(exec('JSON.stringify(rows)'),gridRows);
await click('[data-action="toggle-plot-grid"]');assert.equal(document.querySelectorAll('.plot-grid-major,.plot-grid-minor').length,2);
assert.equal(exec('importedConfig({plotGrid:false,switches:{grid:false}}).plotGrid'),false);assert.equal(exec('importedConfig({switches:{grid:false}}).switches.grid'),false);
assert.ok(!document.querySelector('footer').textContent.includes('Bằng chứng'));assert.ok(!document.querySelector('#guidePanel summary').textContent.includes('Thay đổi'));assert.equal(document.querySelector('.parameter-note'),null);
const animations=[];window.HTMLElement.prototype.animate=function(frames,options){animations.push({frames,options});};
exec('prefs.motion=true;enterSurface(document.createElement("div"))');assert.equal(animations.length,1);assert.equal(animations[0].options.duration,220);
exec('prefs.motion=false;enterSurface(document.createElement("div"))');assert.equal(animations.length,1);
const savedMedia=sandbox.matchMedia;sandbox.matchMedia=q=>({matches:q.includes('prefers-reduced-motion')});exec('prefs.motion=true;enterSurface(document.createElement("div"))');assert.equal(animations.length,1);sandbox.matchMedia=savedMedia;
console.log('PASS v31: model/chart grids preserve data and per-lab preferences; grid-free plots retain ticks; transitions respect settings and reduced motion; redundant notes removed. DOM contracts only.');

// Editing must interrupt a process before a frame can overwrite the focused input.
exec('renderLab(experiments.find(e=>e.id==="hooke"));delete config.process');
await click('[data-action="play"]');assert.equal(exec('running'),true);
await events.get('focusin')({target:document.querySelector('[data-number]')});assert.equal(exec('running'),false);
await click('[data-action="play"]');exec('last=1000;animate(1070)');await click('[data-action="play"]');
const pausedProcess=exec('JSON.stringify(config.process)');exec('save();renderLab(experiments.find(e=>e.id==="hooke"))');assert.equal(exec('JSON.stringify(config.process)'),pausedProcess);
assert.equal(exec('importedConfig({...config,process:{...config.process,position:2}}).process'),undefined);
await click('[data-action="reset"]');assert.equal(exec('config.process'),undefined);assert.equal(document.querySelector('#timeValue').textContent,'0%');
console.log('PASS v32: focused number entry pauses playback, saved progress restores, malformed imported process is rejected, reset clears procedure.');

// Enlarged AI images must retain native dialog focus while the apparatus is fullscreen.
exec('mode="measure";renderLab(experiments.find(e=>e.id==="hooke"))');await click('[data-action="fullscreen"]');
const imageDialog=document.createElement('dialog');imageDialog.setAttribute('open','');const imageClose=document.createElement('button');imageClose.textContent='Đóng ảnh';imageDialog.append(imageClose);document.body.append(imageDialog);let imageFocusTrap=false;
events.get('keydown')({key:'Tab',target:imageClose,preventDefault(){imageFocusTrap=true;}});assert.equal(imageFocusTrap,false);imageDialog.remove();await click('[data-action="fullscreen"]');
console.log('PASS v33 AI image dialogs keep focus over fullscreen apparatus.');

// v49: combined catalog filters, Vietnamese composition and classroom controls.
exec('grade="all";topic="all";search="";filter="all";subjectFilter="all";bookSeriesFilter="all";renderHome()');
assert.equal(document.querySelector('#subjectFilter'),null);assert.equal(document.querySelector('#bookSeriesFilter'),null);
exec('subjectFilter="chemistry";renderCards()');assert.equal(document.querySelectorAll('.experiment-card').length,0);assert.ok(document.querySelector('[data-remove-filter=subject]').textContent.includes('Hóa học'));await click('[data-remove-filter=subject]');assert.equal(document.querySelectorAll('.experiment-card').length,24);
exec('subjectFilter="physics";renderCards()');await change('#gradeFilter','11');
assert.ok([...document.querySelectorAll('.experiment-card')].every(card=>card.querySelector('.card-badges').textContent.includes('Lớp 11')),'Grade filtering keeps class metadata on every card');
exec('bookSeriesFilter="ket-noi";renderCards()');assert.equal(document.querySelectorAll('.experiment-card').length,0);
await click('[data-action="clear-filters"]');assert.equal(document.querySelectorAll('.experiment-card').length,24);
const searchNode=document.querySelector('#search');events.get('compositionstart')({target:searchNode});searchNode.value='điện';events.get('input')({target:searchNode,isComposing:true});assert.equal(exec('search'),'');events.get('compositionend')({target:searchNode});assert.equal(exec('search'),'điện');
exec('renderLab(experiments.find(e=>e.id==="ohm"));rows=[]');await click('[data-action="record"]');
const classroomState=exec('JSON.stringify({state,rows,config})');await click('[data-action="reset-camera"]');assert.equal(exec('JSON.stringify({state,rows,config})'),classroomState);
await click('[data-action="teacher-mode"]');assert.equal(document.documentElement.classList.contains('teacher-mode'),true);assert.equal(exec('mode'),'present');
const guide=document.querySelector('.teaching-guide');assert.ok(guide.textContent.includes('Các bước thực hiện'));guide.open=true;events.get('keydown')({key:'Escape',target:guide.querySelector('summary'),preventDefault(){}});assert.equal(guide.open,false);assert.equal(exec('mode'),'present');
events.get('keydown')({key:'Escape',target:document.querySelector('[data-action="teacher-mode"]'),preventDefault(){}});assert.equal(document.documentElement.classList.contains('teacher-mode'),false);assert.equal(exec('JSON.stringify({state,rows,config})'),classroomState);
Object.defineProperty(document,'hidden',{configurable:true,value:true});exec('running=true');events.get('visibilitychange')();assert.equal(exec('running'),false);assert.ok(document.querySelector('#toast').textContent.includes('tạm dừng'));Object.defineProperty(document,'hidden',{configurable:true,value:false});
console.log('PASS v49 combined subject/grade/book filters, Vietnamese IME, classroom tools/guide/Escape and hidden-tab pause preserve numerical state and recorded rows.');

// v51/v72: keep model modes separate and hold source charge fixed for the inverse-square fit.
exec('mode="measure";renderLab(experiments.find(e=>e.id==="electric"));rows=[];state.q1=4');
for(let mode=0;mode<4;mode++){await click(`[data-electric-mode="${mode}"]`);await click('[data-action="record"]');}
await click('[data-electric-mode="1"]');
await change('#graphMode','measured');await change('#graphX','4');await change('#graphY','6');
assert.ok(document.querySelector('#graph svg').getAttribute('aria-label').includes('E (N/C)'));
assert.deepEqual([...document.querySelectorAll('[data-graph-row]')].map(n=>n.dataset.graphRow),['1']);
assert.ok(document.querySelector('#legend').textContent.includes('3 dòng'));
assert.ok(document.querySelector('#graphY option[value="6"]').textContent.includes('E (N/C)'));
await click('[data-electric-mode="0"]');
assert.ok(document.querySelector('#graph svg').getAttribute('aria-label').includes('F (N)'));
assert.ok(document.querySelector('#graphY option[value="6"]').textContent.includes('F (N)'));
assert.deepEqual([...document.querySelectorAll('[data-graph-row]')].map(n=>n.dataset.graphRow),['0']);
assert.equal(exec('rows.length'),4);assert.equal(document.querySelectorAll('#rows tr').length,4);
await click('[data-action="csv"]');assert.equal(sandbox.exported.text.split('\r\n').length,5);
await click('[data-electric-mode="1"]');
exec('state.x1=0;state.y1=0;state.z1=0;state.py=0;state.pz=0;state.q1=4;for(const r of [.05,.1,.2,.4]){state.px=r;record();}');
await change('#fitLine',undefined,true);await change('#fitModel','inverseSquare');
assert.ok(document.querySelector('.fit-equation').textContent.includes('1/x²'));
assert.equal(exec('tableGraph(active,rows,4,6,"inverseSquare",config).regression.n'),5);
exec('state.q1=8;record()');assert.equal(exec('tableGraph(active,rows,4,6,"inverseSquare",config).regression'),null,'Different source charges cannot share an inverse-square fit');assert.equal(exec('tableGraph(active,rows,4,6,"inverseSquare",config).points.length'),6,'Mixed-charge points remain visible');exec('rows.pop();state.q1=4;renderRows();refresh()');
assert.equal(exec('rows.length'),8);
const electricSaved=exec('JSON.stringify(rows)');
exec('config.viewMode="2d";save();renderLab(experiments.find(e=>e.id==="ohm"));renderLab(experiments.find(e=>e.id==="electric"))');
assert.equal(exec('JSON.stringify(rows)'),electricSaved);assert.equal(exec('config.fitModel'),'inverseSquare');
assert.equal(document.querySelector('#graphOptions').hasAttribute('aria-pressed'),false,'Noninteractive graph options must not receive button-only state');
assert.equal(document.querySelector('.table-scroll').getAttribute('role'),'region','Named keyboard-scrollable measurement table exposes a region');
assert.equal(document.querySelector('button[data-electric-mode="1"]').getAttribute('aria-pressed'),'true');
console.log('PASS v51 DOM: 4 electric modes, live F/E axis/options, mixed-row filtering with full table/CSV retained, inverse-square UI and persisted rows/fit on navigation. Synthetic DOM only.');

// v52: retain live nodes, move graph marker, and invalidate cached plot when data/layout changes.
exec('mode="measure";renderLab(experiments.find(e=>e.id==="uniform"));rows=[];state.t=0;config.graphMode="model";selectedRow=-1;refresh()');
const meter52=document.querySelector('#readouts .meter'),value52=meter52.querySelector('strong'),plot52=document.querySelector('#graph svg'),play52=document.querySelector('#play').firstChild,point52=plot52.querySelector('.current-point'),cx52=point52.getAttribute('cx');
exec('state.t=.25;refresh();refresh()');
assert.equal(document.querySelector('#readouts .meter'),meter52);assert.equal(meter52.querySelector('strong'),value52);assert.equal(document.querySelector('#graph svg'),plot52);assert.equal(document.querySelector('#play').firstChild,play52);assert.notEqual(point52.getAttribute('cx'),cx52,'Current marker moves without replacing SVG');
exec('config.plotGrid=false;renderGraph()');assert.notEqual(document.querySelector('#graph svg'),plot52,'Grid change invalidates SVG');
const grid52=document.querySelector('#graph svg');Object.defineProperty(document.querySelector('#graph'),'clientWidth',{configurable:true,value:301});exec('renderGraph()');assert.notEqual(document.querySelector('#graph svg'),grid52,'Resize invalidates plot');
await click('[data-action="record"]');const recorded52=document.querySelector('#graph svg');exec('state.t=.5;refresh()');assert.equal(document.querySelector('#graph svg'),recorded52,'Recorded markers remain when only time changes');
const recordedState52=exec('rows[0].s.t');await click('[data-graph-row="0"]');assert.equal(exec('state.t'),recordedState52);assert.equal(document.querySelector('[data-graph-row="0"]').getAttribute('aria-pressed'),'true');
exec('state.t=.75;refresh()');events.get('keydown')({key:'Enter',target:document.querySelector('[data-graph-row="0"]'),preventDefault(){}});assert.equal(exec('state.t'),recordedState52,'Keyboard selection still restores recorded state');
exec('renderLab(experiments.find(e=>e.id==="electric"));config.mode=0;refresh()');assert.ok(document.querySelector('#readouts').textContent.includes('N'));const electricMeter52=document.querySelector('#readouts .meter');exec('config.mode=1;refresh()');assert.equal(document.querySelector('#readouts .meter'),electricMeter52);assert.ok(document.querySelector('#readouts').textContent.includes('N/C'),'Cached readouts update F/E unit');
// A single animation tick must not update the stage again from the UI refresh.
exec('renderLab(experiments.find(e=>e.id==="uniform"));config.loop=true;running=true;state.t=0;sceneAccumulator=0;uiAccumulator=.1;last=1000;viewer.updateCount52=0;const update52=viewer.update;viewer.update=function(...args){this.updateCount52++;return update52.apply(this,args)};animate(1017)');assert.equal(exec('viewer.updateCount52'),1);exec('animate(1033.4)');assert.equal(exec('viewer.updateCount52'),2,'Fractional frame time carries forward');exec('running=false;viewer.update=update52');
assert.equal(exec('renderErrors.length'),0);console.log('PASS v52 DOM: persistent meters/play/SVG, current marker, grid/resize/rows invalidation, mouse/keyboard row restoration, F/E units and no duplicate stage update.');

// Current-version layout choices must survive startup, including the full-width dock preference.
exec('location.hash=""');storage['thpt-ui-v3']=JSON.stringify({interfaceVersion:16,favorites:[],recent:[],progress:{},layout:{controlsWidth:480,dockWidth:740,chartHeight:620,tableHeight:560,dataExpanded:false}});events.clear();const validReload={...sandbox};vm.createContext(validReload);vm.runInContext(fs.readFileSync(new URL('../dist/app.js',import.meta.url),'utf8').replace(/^import[^\n]+\n/gm,''),validReload);assert.equal(vm.runInContext('prefs.layout.controlsWidth',validReload),480);assert.equal(vm.runInContext('prefs.layout.dockWidth',validReload),740);assert.equal(vm.runInContext('prefs.layout.dataExpanded',validReload),false);
// Old or damaged preferences must not strand the startup screen.
storage['thpt-lab-v1']='null';storage['thpt-ui-v3']=JSON.stringify({favorites:null,recent:{},progress:{ohm:7,pendulum:{every:false},fake:[true,true,true]},layout:null,rate:'broken',voice:5});events.clear();const fresh={...sandbox};vm.createContext(fresh);vm.runInContext(fs.readFileSync(new URL('../dist/app.js',import.meta.url),'utf8').replace(/^import[^\n]+\n/gm,''),fresh);assert.equal(document.querySelectorAll('.experiment-card').length,24);assert.equal(vm.runInContext('prefs.rate',fresh),.95);assert.equal(vm.runInContext('prefs.favorites.length',fresh),0);assert.equal(vm.runInContext('Object.keys(prefs.progress).length',fresh),0);console.log('PASS startup recovery from null/invalid saved preferences without clearing valid experiment data.');

// A direct startup anchor must hydrate the library rather than leave static cards.
const startupMain=parseHTML(fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8')).document.querySelector('#main').innerHTML;
for(const anchor of ['#library','#main']){
 exec('renderHome()');document.querySelector('#main').innerHTML=startupMain;
 sandbox.startupAnchor=anchor;exec('location.hash=startupAnchor;route()');
 assert.ok(document.querySelector('#search'),anchor+' hydrates the real search input');
 assert.equal(document.querySelectorAll('#cards .experiment-card').length,24,anchor+' hydrates the first catalog page');
 assert.equal(document.querySelector('.startup-library'),null,anchor+' replaces startup markup');
}
console.log('PASS v53 cold #library/#main links hydrate search and catalog; hydrated anchor navigation retains the existing banner.');

// Privacy settings may throw when the localStorage property is accessed, before getItem runs.
events.clear();const blockedStorage54={...sandbox};Object.defineProperty(blockedStorage54,'localStorage',{get(){throw new Error('Storage access denied');}});vm.createContext(blockedStorage54);vm.runInContext(fs.readFileSync(new URL('../dist/app.js',import.meta.url),'utf8').replace(/^import[^\n]+\n/gm,''),blockedStorage54);assert.equal(document.querySelectorAll('.experiment-card').length,24);assert.equal(vm.runInContext('visualSettings.mode',blockedStorage54),'standard');console.log('PASS storage-denied startup retains library and default visual settings.');
