import {renderGraphFeedback} from './graph-feedback-v81.js?v=81';
import {installConversationNavigation} from './assistant-navigation-v81.js?v=81';
import {collectionEntries} from './library-selection-v77.js?v=198';
import {mountInquiry} from './inquiry-v72.js?v=72';
import {linkedImage} from './studio-export-v69.js?v=69';
import {scientificNumber,scientificText} from './number-format.js?v=66';
import {updateObservation} from './observation-view.js?v=77';
import {mountCircle,updateCircle,phaseToTime} from './shm-circle.js?v=69';
import {searchTerms,matchesSearch,searchRank} from './catalog-search.js?v=196';
import {loadVisualSettings,saveVisualSettings,updateVisualSetting,visualRenderConfig,applyVisualAppearance,syncVisualSettings} from './visual-settings.js?v=54';
import {rowInGraphMode,graphColumnLabel} from './electric-analysis.js?v=59';
import {loadTeaching} from './lesson-loader.js?v=50';
import {lessonGuideMarkup,lessonSummaryMarkup,practiceReferenceMarkup} from './lesson-view.js?v=100';
import {subjects,bookSeries,matchesCatalog,readCatalogURL} from './catalog-filters.js?v=51';
import {installMathObserver} from './math.js?v=52';
import {isDriven,processFor,advanceProcess,seekProcess,cleanProcess} from './playback.js?v=74';
import {coordinateProfile,hasCoordinateGrid} from './coordinate-profile.js?v=74';
import {libraryContext} from './assistant-context.js?v=24';
import {LabAssistant} from './assistant.js?v=173';
import {parameterLimits,parameterWindow,cleanParameterWindows,revealParameterWindows} from './parameter-window.js?v=17';
import {BannerScene} from './banner.js?v=18';
import {atEnd,pageWindow,parameterText as rawParameterText,layoutDefaults,cleanLayout,restorableRow,rowMatches,metricColor,toolDescription,formulaMarkup,previewMarkup} from './workspace.js?v=193';
import {fitModels,fitSummary,reportMarkup} from './research.js?v=51';
import {themeFor,coreParams,parameterFromDrag,adjustParameter,usableParams} from './learning.js?v=17';
import {homeMarkup,cardsMarkup,labMarkup,labPageHeader,discoveryMarkup,coachMarkup} from './views.js?v=198';
import {curriculumOptions,curriculumMeta,curriculumKey} from './curriculum.js?v=39';
import {tableGraph,sweepStates,segments,graphParameter,tableColumnFor} from './analytics.js?v=72';
import {experiments} from './practice-catalog.js?v=198';
import {precisionEntries,precisionPreview} from './precision-entries.js?v=198';
import {heatEntries} from './heat-entries.js?v=156';
import {initialState,electricModes} from './experiments.js?v=59';
import {evaluate,duration,clampState} from './models.js?v=74';
import {meters,tableValues} from './measurements.js?v=59';
import {plotGrid as originalPlotGrid} from './plot-grid.js?v=37';
import {graphFor} from './graphs.js?v=74';
import {loadRenderers} from './lab-loader.js?v=74';
let LabScene,SoftwareScene,sceneLoading=false,sceneError='',sceneProgress=0;
import {observeThumbnails,stopThumbnails} from './thumbnails.js?v=96';
import {Narrator,Tone} from './media.js?v=55';
import {getLocale,englishTitle,translateShort,installLanguageUI} from './language-ui.js?v=198';
import {englishIntro,englishTopic,englishStudy} from './english-study.js?v=56';
import {guideClips,readoutClips,previewClips} from './voice-recordings.js?v=17';
import {sources,sourceChecked,internationalReferences,internationalChecked} from './sources.js?v=54';
const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,d=2)=>Number.isFinite(n)?Math.abs(n)>1e5||(Math.abs(n)<.001&&n!==0)?scientificNumber(n,{locale:getLocale(),digits:2}):n.toLocaleString(getLocale(),{minimumFractionDigits:d,maximumFractionDigits:d}):'—';
// Keep the validated 300-preview rendering sources untouched; adapt display strings at the UI boundary.
const parameterText=(...args)=>scientificText(rawParameterText(...args));
const plotGrid=(...args)=>{
 const result=originalPlotGrid(...args);
 const markup=result.markup.replace(/(<text class="plot-tick"[^>]*>)([^<]*)(<\/text>)/g,
  (_full,open,value,close)=>open+scientificText(value,{compact:true})+close);
 return {...result,markup};
};
const normalize=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/đ/g,'d');
const publishedExperiments=collectionEntries(experiments,'all');
const defaults={viewMode:'3d',viewPlane:'front',paramWindows:{},loop:false,mode:0,capMode:'charge',gasAxis:'tK',switches:{lines:true,connections:true,components:true,resultant:true,parallelogram:true,axes:true,grid:true,vectors:true,trajectory:true,handles:false,light:true,labels:false}};
let saved={},prefs={favorites:[],recent:[],quality:'high',voice:'',rate:.95,textSize:1,progress:{},renderer:'auto',motion:!matchMedia('(prefers-reduced-motion: reduce)').matches};try{saved=JSON.parse(localStorage.getItem('thpt-lab-v1')||'{}');prefs={...prefs,...JSON.parse(localStorage.getItem('thpt-ui-v3')||'{}')}}catch{}
if(!saved||typeof saved!=='object'||Array.isArray(saved))saved={};
for(const key of ['favorites','recent'])prefs[key]=Array.isArray(prefs[key])?prefs[key].filter(id=>experiments.some(e=>e.id===id)):[];
if(!prefs.progress||typeof prefs.progress!=='object'||Array.isArray(prefs.progress))prefs.progress={};
for(const [id,steps]of Object.entries(prefs.progress)){if(!experiments.some(e=>e.id===id)||!Array.isArray(steps)||steps.length!==3)delete prefs.progress[id];else prefs.progress[id]=steps.map(Boolean);}
prefs.voice=typeof prefs.voice==='string'?prefs.voice:'';prefs.rate=Number.isFinite(+prefs.rate)?Math.max(.6,Math.min(1.4,+prefs.rate)):.95;prefs.quality=prefs.quality==='low'?'low':'high';prefs.textSize=+prefs.textSize===1.15?1.15:1;
function visualStorage(){try{return globalThis.localStorage;}catch{return undefined;}}
// Office shares text size with Lab. Read this preference alone, keeping the
// current experiment, notes, favorites and keyboard focus in this tab intact.
function syncTextSize(){
 let value;
 try{value=JSON.parse(localStorage.getItem('thpt-ui-v3')||'{}')?.textSize;}catch{return;}
 const size=+value===1.15?1.15:1;
 if(size===prefs.textSize)return;
 prefs.textSize=size;document.documentElement.style.setProperty('--text-scale',size);
 const control=document.querySelector('#textSize');
 if(control)control.value=String(size);
}
window.addEventListener('storage',event=>{if(event.key==='thpt-ui-v3'||event.key===null)syncTextSize();});
window.addEventListener('pageshow',event=>{if(event.persisted)syncTextSize();});
function libraryMotion(enabled){document.documentElement.classList.toggle('library-still',!enabled);}
libraryMotion(prefs.motion);
document.addEventListener('change',event=>{if(event.target.id==='motion')libraryMotion(event.target.checked);});
let visualSettings=loadVisualSettings(visualStorage());
let active=null,state={},rows=[],config=structuredClone(defaults),running=false,viewer=null,viewFailed=false,panel='data',mode=['explore','measure'].includes(prefs.layoutMode)?prefs.layoutMode:'explore',pinned=null,catalogPage=1,catalogSort='default',filter='all',grade='all',topic='all',curriculumFilter='all',search='',speed=1,last=0,accumulator=0,toastTimer,dragFrame=0,queuedDrag=null,storageWarned=false,graphLayout=null,sceneAccumulator=0,uiAccumulator=0,renderErrors=[],dragStart=null;
let subjectFilter='all',bookSeriesFilter='all',searchComposing=false,catalogSearchEditing=false,pendingClearId=null,pendingSession=null;
({search,grade,subject:subjectFilter,series:bookSeriesFilter}=readCatalogURL(location.search));
let webglUnavailable=false,lastRenderIssue='';
// Presentation is a UI preference, separate from the saved scientific session.
let oscillatorView='linked';
try{if(localStorage.getItem('quanh-shm-view-v69')==='model')oscillatorView='model';}catch{}
function linkedOscillator(){return active?.id==='oscillation'&&oscillatorView==='linked';}
function chooseOscillatorView(value){oscillatorView=value;try{localStorage.setItem('quanh-shm-view-v69',value);}catch{}}

let inquiry=null;
let selectedRow=-1,priorLayout=null,hoverInfo=null,resizeDrag=null,graphTouch=null,mobileControls=false,touchInteraction=false,deletedRows=null,dialogReturn=null;
prefs.layout=cleanLayout(prefs.layout);if(![13,14,16].includes(prefs.interfaceVersion)){prefs.layout.controlsCollapsed=false;prefs.layout.controlsWidth=layoutDefaults.controlsWidth;prefs.layout.guidance=false;}if(prefs.interfaceVersion!==16){prefs.layout.controlsWidth=Math.max(380,prefs.layout.controlsWidth);prefs.layout.chartHeight=Math.max(380,prefs.layout.chartHeight);prefs.layout.tableHeight=Math.max(360,prefs.layout.tableHeight);prefs.layout.dataExpanded=true;}prefs.interfaceVersion=16;
const tone=new Tone();let heroState=null,banner=null,assistant=null;
function stopBanner(){banner?.dispose();banner=null;}
function mountBanner(){const host=$('#bannerCanvas');if(!host)return;try{banner=new BannerScene(host,{onError:()=>{}});}catch{host.replaceChildren();}}
function updateSpeech(status){
 const en=status.locale==='en-US',busy=!!(status.speaking||status.loading),label=status.loading?(en?'Loading English voice…':'Đang tải giọng Việt…'):status.speaking?(status.paused?(en?'Paused':'Đã tạm dừng'):(en?'Speaking English':'Đang đọc tiếng Việt')):status.error||(prefs.voice&&status.voices.some(v=>!v.bundled&&v.name===prefs.voice)?prefs.voice:(en?'English voice · Device speech':'Hoài My · Tiếng Việt tích hợp'));
 for(const b of document.querySelectorAll('[data-action="speech-pause"]')){b.textContent=status.paused?(en?'Resume':'Tiếp tục'):(en?'Pause':'Tạm dừng');b.disabled=!status.speaking;}
 for(const b of document.querySelectorAll('[data-action="speech-stop"]'))b.disabled=!busy;
 for(const b of document.querySelectorAll('[data-action="speak-intro"]'))b.setAttribute('aria-pressed',busy);
 const mini=$('#speechMini');if(mini)mini.hidden=!busy;
 for(const id of ['voiceState','speechMiniStatus']){const el=$('#'+id);if(el&&el.textContent!==label)el.textContent=label;}
 updateVoiceChoices(status);if(status.error)toast(status.error);
}
const narrator=new Narrator(updateSpeech);narrator.setLocale(getLocale());narrator.voiceName=prefs.voice;narrator.rate=prefs.rate;
document.addEventListener('quanh-locale-change',event=>{syncIllustrationLocale(event.detail.locale);inquiry?.setLocale(event.detail.locale);updateObservation($('#conceptObservation'),linkedOscillator()?null:viewer?.model?.group,active?.id,event.detail.locale,{initialOpen:false});if(active?.id==='oscillation'){const host=$('#shmCirclePanel');mountCircle(host,seekCircle,event.detail.locale);updateCircle(host,state,getData(),event.detail.locale);}narrator.setLocale(event.detail.locale);prefs.voice='';updateSpeech(narrator.status());if(active){const guide=$('.teaching-guide-content');if(guide)guide.innerHTML=lessonGuideMarkup(active);const summary=$('.lesson-summary-host');if(summary)summary.innerHTML=lessonSummaryMarkup(active);renderCoach();if(panel==='data')renderGraph();if(panel==='theory')renderPanel();if(panel==='discover'){const en=event.detail.locale==='en-US',study=englishStudy(active),q=$('.discovery-prompt h2');if(q)q.textContent=en?study.question:active.tasks[0];const lines=document.querySelectorAll('.investigation-steps small');const english=['Write a testable prediction.',study.investigation,study.misconception];lines.forEach((line,i)=>line.textContent=en?english[i]:(i===0?'Nêu điều bạn nghĩ sẽ xảy ra':active.tasks[i]));}}assistant?.render?.();});
// A locale change does not advance or rebuild the simulation. Keep the
// illustrative clock's visible and accessible values in sync at the same time.
function syncIllustrationLocale(locale){
 if(!active?.visualOnly||isDriven(active))return;
 const en=locale==='en-US',text=en?'Slow illustration':'Minh họa chậm';
 const value=$('#timeValue'),slider=$('#time');
 if(value)value.textContent=text;
 if(slider){slider.setAttribute('aria-valuetext',text);slider.setAttribute('aria-label',en?'Experiment time':'Thời điểm thí nghiệm');}
}
const staticIds=new Set(['electric','lever','hooke','magnetic',...experiments.filter(e=>e.static&&!e.visualOnly).map(e=>e.id)]);
const icon=(name)=>{const paths={more:'M5 12h.01M12 12h.01M19 12h.01',sliders:'M4 6h16M4 12h16M4 18h16M8 3v6M16 9v6M10 15v6',table:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18',info:'M12 11v6M12 7h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',plus:'M12 5v14M5 12h14',minus:'M5 12h14',loop:'M4 8h12l4 4-4 4M20 12H8l-4 4',axes:'M12 3v18M3 12h18M9 6l3-3 3 3M18 9l3 3-3 3',grid:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18','arrow-up-right':'M6 18 18 6M6 6h12v12','arrow-right':'M4 12h16M14 6l6 6-6 6',play:'M9 5l12 7-12 7z',pause:'M8 5v14M16 5v14',voice:'M4 10h4l5-5v14l-5-5H4zM17 8q6 4 0 8',star:'M12 3l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',search:'M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',reset:'M4 6v6h6M4 12a8 8 0 1 1 2 6',step:'M6 5l11 7-11 7zM19 5v14',camera:'M3 7h5l2-3h4l2 3h5v13H3zM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',expand:'M8 3H3v5M16 3h5v5M3 16v5h5M21 16v5h-5'};return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name]||paths.play}"/></svg>`;};
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3500);}
function save(){if(active){saved[active.id]={state:{...state},rows,notes:$('#notes')?.dataset.notesFor===active.id?$('#notes').value:(saved[active.id]?.notes||''),prediction:$('#prediction')?.dataset.notesFor===active.id?$('#prediction').value:(saved[active.id]?.prediction||''),pinned,config:structuredClone(config)};}try{localStorage.setItem('thpt-lab-v1',JSON.stringify(saved));localStorage.setItem('thpt-ui-v3',JSON.stringify(prefs));const status=$('.session-storage');if(status)status.textContent='Đã lưu trên thiết bị này';}catch{const status=$('.session-storage');if(status)status.textContent='Chưa lưu được · hãy tải bản sao phiên';if(!storageWarned){storageWarned=true;toast('Trình duyệt không lưu được phiên này. Bạn có thể tải phiên về.');}}}
function setModelFullscreen(on){
 const shell=$('.stage-shell'),was=shell?.classList.contains('is-fullscreen');
 shell?.classList.toggle('is-fullscreen',on);document.documentElement.classList.toggle('model-fullscreen',on);placeReadouts();
 const button=$('[data-action="fullscreen"]');if(button){button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',on?'Thu nhỏ mô hình':'Toàn màn hình');if(on||was)button.focus?.({preventScroll:true});}
 requestAnimationFrame(()=>viewer?.resize?.());
}
function fullscreenFocusables(shell){return [...shell.querySelectorAll('button,input,select,summary,canvas[tabindex]')].filter(node=>{
 if(node.disabled||node.closest('[hidden]'))return false;
 if(node.getClientRects&&!node.getClientRects().length)return false;
 for(let parent=node.parentElement;parent&&parent!==shell;parent=parent.parentElement){if(parent.tagName==='DETAILS'&&!parent.open&&!parent.querySelector('summary')?.contains(node))return false;}
 return true;
});}
async function toggleModelFullscreen(){const shell=$('.stage-shell');if(!shell)return;if(document.fullscreenElement){await document.exitFullscreen?.();return;}if(shell.classList.contains('is-fullscreen')){setModelFullscreen(false);return;}if(shell.requestFullscreen){try{await shell.requestFullscreen();return;}catch{}}setModelFullscreen(true);}
document.addEventListener('fullscreenchange',()=>{placeReadouts();const on=!!document.fullscreenElement,button=$('[data-action="fullscreen"]');button?.setAttribute('aria-pressed',String(on));button?.setAttribute('aria-label',on?'Thu nhỏ mô hình':'Toàn màn hình');viewer?.resize?.();});
// Move existing readouts after parameters on phones without cloning live values.
function placeReadouts(){
 const stage=$('.stage-shell'),controls=$('.controls'),readouts=$('.readouts');if(!stage||!controls||!readouts)return;
 const mobile=matchMedia('(max-width: 620px)').matches&&!stage.classList.contains('is-fullscreen')&&document.fullscreenElement!==stage&&mode!=='present'&&!$('.lab')?.classList.contains('focus');
 if(mobile){if(controls.nextElementSibling!==readouts)controls.after(readouts);}
 else if(readouts.parentElement!==stage){const next=stage.querySelector('.space-controls');if(next?.parentElement===stage)stage.insertBefore(readouts,next);else stage.append(readouts);}
}
function placeControls(){const controls=$('.controls'),workspace=$('.controls-rail'),stage=$('.stage-shell');if(!controls||!workspace||!stage)return;if(matchMedia('(max-width: 1100px)').matches){if(controls.parentElement!==stage.parentElement)stage.after(controls);}else if(controls.parentElement!==workspace)workspace.append(controls);placeReadouts();}
function exitFocus(){const lab=$('.lab'),was=lab?.classList.contains('focus')||false;lab?.classList.remove('focus');$('[data-action=focus]')?.setAttribute('aria-pressed','false');placeReadouts();return was;}
// Jump to an existing workspace destination without toggling it closed or replacing state.
function canDismissWorkspaceMenu(menu){return !menu.matches('.playback-options')||matchMedia('(max-width: 620px)').matches;}
function focusWorkspace(target){if(!target)return;target.setAttribute('tabindex','-1');target.scrollIntoView({behavior:'auto',block:'start'});target.focus?.({preventScroll:true});}
function openWorkspaceData(){exitFocus();if(mode==='present')setLayout(priorLayout?.mode||'explore');prefs.layout.exploreDock=true;prefs.layout.dockCollapsed=false;panel='data';renderPanel();applyLayout();save();focusWorkspace($('#researchPanel .dock-title h2'));}
function placeTeachingTools(){const tools=$('.stage-viewport>.teaching-tools')||$('.stage-shell>.teaching-tools'),viewport=$('.stage-viewport'),stage=$('.stage-shell');if(!tools||!viewport||!stage)return;const parent=matchMedia('(max-width: 620px)').matches?stage:viewport;if(tools.parentElement!==parent)parent.append(tools);}
function openParameters(){exitFocus();if(mode==='present')setLayout(priorLayout?.mode||'explore');prefs.layout.controlsCollapsed=false;mobileControls=false;applyLayout();$('.controls')?.scrollIntoView({behavior:prefs.motion?'smooth':'auto',block:'nearest'});const target=(matchMedia('(pointer: coarse)').matches||matchMedia('(max-width: 620px)').matches)?$('.control-heading h2'):$('.controls input[type="number"]');if(target?.matches('h2'))focusWorkspace(target);else target?.focus?.({preventScroll:true});save();}
function updateVoiceChoices(status){const el=$('#voiceName');if(!el)return;const en=status.locale==='en-US';const key=status.locale+'|'+status.voices.map(v=>v.name+'|'+v.lang).join(';');if(el.dataset.voices===key)return;el.dataset.voices=key;el.innerHTML='<option value="">'+(en?'Automatically choose an English voice':'Tự chọn giọng Việt phù hợp')+'</option>'+status.voices.map(v=>`<option value="${esc(v.name)}" ${v.name===prefs.voice?'selected':''}>${esc(v.name)} · ${esc(v.lang)}</option>`).join('');const note=$('#voiceAvailability');if(note)note.textContent=en?(status.voices.length?'English voices listed here are supplied by your browser or operating system. No external API key is required.':'No English voice was found. Install an English speech voice in your device settings, then refresh voices.'):(status.voices.length?'Giọng tích hợp: Hoài My (Microsoft), được tạo sẵn cho từng bài và chỉ tải khi bấm Nghe. Các giọng khác do thiết bị cung cấp.':'Chưa tìm thấy giọng tiếng Việt trên thiết bị. Có thể làm mới hoặc cài giọng Việt trong phần trợ năng của hệ thống.');}
function applyLayout(){document.documentElement.classList.toggle('teacher-mode',!!active&&mode==='present');document.querySelectorAll('[data-action=teacher-mode]').forEach(button=>{button.setAttribute('aria-pressed',String(mode==='present'));button.setAttribute('aria-label',mode==='present'?'Thoát trình chiếu':'Chế độ trình chiếu');button.querySelector('span').textContent=mode==='present'?'Thoát trình chiếu':'Chế độ trình chiếu';});const lab=$('.lab');if(!lab)return;const study=$('.study-mode-menu>summary');if(study)study.textContent=({explore:['Khám phá','Explore'],measure:['Phân tích','Analyse'],present:['Trình chiếu','Present']})[mode][getLocale()==='en-US'?1:0];const l=prefs.layout,coarse=matchMedia('(pointer: coarse)').matches;placeControls();placeTeachingTools();const researchDock=$('#researchPanel'),work=$('.experiment-work'),workspace=$('.workspace');if(researchDock&&work&&workspace){const parent=l.dataExpanded?workspace:work;if(researchDock.parentElement!==parent)parent.append(researchDock);}lab.dataset.dataExpanded=String(l.dataExpanded);const expand=$('[data-action=expand-data]');if(expand){expand.textContent=l.dataExpanded?'Thu chiều rộng':'Mở rộng số liệu';expand.setAttribute('aria-pressed',l.dataExpanded);}const guide=$('#guidePanel');if(guide&&guide.open!==l.guidance)guide.open=l.guidance;lab.dataset.layout=mode;lab.dataset.controlsCollapsed=String(l.controlsCollapsed);lab.dataset.dockCollapsed=String(l.dockCollapsed||(mode==='explore'&&!l.exploreDock));lab.dataset.guidance=String(l.guidance);lab.dataset.mobileControls=String(mobileControls);for(const [key,css]of [['controlsWidth','--controls-width'],['dockWidth','--dock-width'],['chartHeight','--chart-height'],['tableHeight','--table-height']])lab.style.setProperty(css,l[key]+'px');document.querySelectorAll('[data-mode]').forEach(v=>{const on=v.dataset.mode===mode;v.classList.toggle('selected',on);v.setAttribute('aria-pressed',on)});document.querySelectorAll('[data-panel]').forEach(v=>{const on=v.dataset.panel===panel;v.classList.toggle('selected',on);v.setAttribute('aria-pressed',on)});document.querySelectorAll('[data-action="toggle-guidance"]').forEach(v=>v.setAttribute('aria-pressed',l.guidance));const controls=$('[data-action="toggle-controls"]');if(controls)controls.setAttribute('aria-expanded',!l.controlsCollapsed);const dock=$('[data-action="toggle-dock"]');if(dock)dock.setAttribute('aria-expanded',lab.dataset.dockCollapsed==='false');for(const el of document.querySelectorAll('[data-resize]')){const key=el.dataset.resize;el.setAttribute('aria-valuenow',l[key]);const bounds=resizeBounds(key);el.setAttribute('aria-valuemin',bounds[0]);el.setAttribute('aria-valuemax',bounds[1]);}viewer?.setInteraction?.(!coarse||touchInteraction);const btn=$('[data-action="touch-interaction"]');if(btn){btn.setAttribute('aria-pressed',touchInteraction);btn.textContent=touchInteraction?'Dừng tương tác':'Bật tương tác 3D';}viewer?.resize?.();if(panel==='data')renderGraph();}
function setLayout(next){if(!['explore','measure','present'].includes(next)||!active)return;save();if(next==='present'&&mode!=='present'){priorLayout={mode,panel};mobileControls=false;}if(mode==='present'&&next!=='present'&&priorLayout&&next===priorLayout.mode)panel=priorLayout.panel;else if(next!=='present')panel=next==='measure'?'data':'discover';mode=next;if(next!=='present'){prefs.layoutMode=next;priorLayout=null;}renderPanel();applyLayout();refresh();save();}
function resizeBounds(key){return {controlsWidth:[300,560],dockWidth:[360,900],chartHeight:[260,900],tableHeight:[240,900]}[key]||[0,0];}
function resizeValue(key,value){const [min,max]=resizeBounds(key);prefs.layout[key]=Math.round(Math.max(min,Math.min(max,value)));applyLayout();}
function sceneHover(info){hoverInfo=info;const box=$('#sceneTooltip');if(!box||!active)return;if(!info){box.hidden=true;return;}const tool=toolDescription(active,state,info.key);if(!tool){box.hidden=true;return;}box.innerHTML=`<b>${esc(tool.label)}</b><strong>${esc(tool.value)}</strong><span>${esc(info.dragging?'Đang điều chỉnh · thả để kết thúc':tool.hint)}</span>`;box.hidden=false;const viewport=$('.stage-viewport'),r=viewport?.getBoundingClientRect?.();if(r){box.style.left=Math.max(8,Math.min(r.width-244,info.clientX-r.left+14))+'px';box.style.top=Math.max(8,Math.min(r.height-100,info.clientY-r.top-90))+'px';}}
function selectRow(index){const focused=document.activeElement,focusSelector=focused?.matches?.('[data-row]')?`[data-row="${index}"]`:focused?.matches?.('[data-graph-row]')?`[data-graph-row="${index}"]`:null;const r=rows[index];if(!restorableRow(active,r)){toast('Dòng đo thiếu thiết lập gốc. Có thể xem số liệu, nhưng không khôi phục mô hình.');return false;}const next={...r.s},physics={...config,...r.c};const d=evaluate(active.id,next,physics);if((next.t||0)>duration(active,next,d)*(1+1e-8)){toast('Thời điểm của dòng này nằm ngoài miền áp dụng của mô hình.');return false;}running=false;state=clampState(active,next);const ui=Object.fromEntries(['graphMode','graphX','graphY','fitLine','fitModel','gasAxis','dragKey','guideStep','paramWindows'].filter(k=>Object.hasOwn(config,k)).map(k=>[k,config[k]]));config={...structuredClone(defaults),...r.c,...ui,switches:{...defaults.switches,...config.switches}};selectedRow=index;$('.controls').innerHTML=renderControls();syncControls();renderRows();refresh();save();if(focusSelector)$(focusSelector)?.focus?.({preventScroll:true});toast(`Đang xem lần ${index+1}`);return true;}
function quickPreview(id){
 const item=experiments.find(e=>e.id===id);if(!item)return;
 const entry=heatEntries[id],lang=getLocale()==='en-US'?1:0;
 const preview=precisionPreview(item,lang);
 if(preview){
   const image=$('[data-thumb="'+id+'"] img')?.getAttribute('src')||'';
   return openDialog(lang?englishTitle(id):item.shortTitle,previewMarkup(preview,preview.previewReadings,image,themeFor(item).icon));
 }
 const e=entry?{...item,shortTitle:entry.name[lang],description:entry.intro[lang]}:id==='hydraulic_press'?{
  ...item,
  subtitle:lang?'Connect both cylinders, open the valve and compare the two piston strokes.':'Nối hai xi lanh, mở van rồi so sánh hành trình của hai pít-tông.',
  previewStateLabel:lang?'Hydraulic press · 4 and 12 cm²':'Máy ép · 4 và 12 cm²'
 }:id==='lever'?{
  ...item,
  subtitle:lang?'Add one weight at a time. Can different total masses balance?':'Thêm từng quả cân. Hai bên có tổng khối lượng khác nhau có thể cân bằng không?',
  previewStateLabel:lang?'Level beam · 3 weights':'Đòn cân bằng · 3 quả cân'
 }:id==='torque_angle'?{
  ...item,
  subtitle:lang?'Slide the ring and pull the spring scale. Compare the moment arm at 0°, 30° and 90°.':'Trượt vòng và kéo lực kế. So sánh cánh tay đòn khi góc kéo bằng 0°, 30° và 90°.',
  previewStateLabel:lang?'Torque · 1 m · 10 N · 30°':'Moment lực · 1 m · 10 N · 30°'
 }:id==='vector_sum'?{
  ...item,
  subtitle:lang?'Adjust the sensor until the ring is centred. Compare the resultant with the equilibrant.':'Chỉnh cảm biến đến khi vòng về tâm. So sánh hợp lực với lực cân bằng.',
  previewStateLabel:lang?'Force table · 3 N and 4 N at 90°':'Bàn lực · 3 N và 4 N · góc 90°'
 }:id==='vector_components'?{
  ...item,
  subtitle:lang?'Drag the spring scale. Compare both components at 0°, 45° and 90°.':'Kéo lực kế đổi hướng. So sánh hai thành phần lực ở 0°, 45° và 90°.',
  previewStateLabel:lang?'Force board · 10 N · 30°':'Bảng phân tích lực · 10 N · 30°'
 }:id==='circular'?{
  ...item,
  subtitle:lang?'Measure the period with a photogate. Double the speed and compare the forces.':'Đo chu kì bằng cổng quang. Tăng tốc độ gấp đôi rồi so sánh lực hướng tâm.',
  previewStateLabel:lang?'Turntable · 200 g · radius 0.30 m · 1.20 m/s':'Bàn quay · 200 g · bán kính 0,30 m · 1,20 m/s'
 }:id==='pulley'?{
  ...item,
  subtitle:lang?'Compare the work needed to lift the same load by 20 cm.':'So sánh công cần thiết để nâng cùng một tải lên 20 cm.',
  previewStateLabel:lang?'Movable pulley · 500 g load · ideal wheel':'Ròng rọc động · tải 500 g · bỏ qua khối lượng bánh'
 }:item;
 const initialReadings=id==='hydraulic_press'?[
  {label:'F₁',value:20,unit:'N'},
  {label:'F₂',value:60,unit:'N'},
  {label:'p',value:50,unit:'kPa'}
 ]:id==='lever'?[
  {label:lang?'Left':'Bên trái',value:lang?'11.772':'11,772',unit:'N·m'},
  {label:lang?'Right':'Bên phải',value:lang?'-11.772':'-11,772',unit:'N·m'},
  {label:lang?'Net moment':'Tổng moment',value:0,unit:'N·m'}
 ]:id==='torque_angle'?[
  {label:'F',value:10,unit:'N'},
  {label:'d',value:lang?'0.500':'0,500',unit:'m'},
  {label:'M',value:lang?'5.000':'5,000',unit:'N·m'}
 ]:id==='vector_sum'?[
  {label:lang?'Force A':'Lực A',value:3,unit:'N'},
  {label:lang?'Force B':'Lực B',value:4,unit:'N'},
  {label:lang?'Resultant':'Hợp lực',value:lang?'5.000':'5,000',unit:'N'}
 ]:id==='vector_components'?[
  {label:'F',value:10,unit:'N'},
  {label:'Fₓ',value:lang?'8.660':'8,660',unit:'N'},
  {label:'Fᵧ',value:lang?'5.000':'5,000',unit:'N'}
 ]:id==='circular'?[
  {label:lang?'Period':'Chu kì',value:lang?'1.571':'1,571',unit:'s'},
  {label:lang?'Angular speed':'Tốc độ góc',value:4,unit:'rad/s'},
  {label:lang?'Centripetal force':'Lực hướng tâm',value:lang?'0.96':'0,96',unit:'N'}
 ]:id==='pulley'?[
  {label:lang?'Pulling force':'Lực kéo',value:lang?'2.4525':'2,4525',unit:'N'},
  {label:lang?'Rope pulled':'Dây đã kéo',value:40,unit:'cm'},
  {label:lang?'Lift':'Độ nâng',value:20,unit:'cm'}
 ]:id==='capacitor'?[
  {label:lang?'Supply':'Nguồn',value:6,unit:'V'},{label:lang?'Resistance':'Điện trở',value:2,unit:'kΩ'},
  {label:lang?'Capacitance':'Điện dung',value:1000,unit:'µF'}
 ]:id==='closed_pipe'?[
  {label:lang?'Frequency':'Tần số',value:500,unit:'Hz'},{label:lang?'Temperature':'Nhiệt độ',value:20,unit:'°C'},
  {label:lang?'Scale division':'Độ chia thước',value:1,unit:'mm'}
 ]:id==='isobaric'?[
  {label:'Nhiệt độ khí',value:300.15,unit:'K'},{label:'Tổng thể tích',value:43,unit:'mL'},
  {label:'Áp suất tuyệt đối',value:100,unit:'kPa'}
 ]:id==='boyle'?[
  {label:'Thể tích',value:60,unit:'mL'},{label:'Áp suất tuyệt đối',value:100,unit:'kPa'},
  {label:'Nhiệt độ',value:27,unit:'°C'}
 ]:e.previewReadings;
 if(initialReadings){
  const image=$(`[data-thumb="${id}"] img`)?.getAttribute('src')||'';
  return openDialog(e.shortTitle,previewMarkup(e,initialReadings,image,themeFor(e).icon));
 }
 const ss=initialState(e),d=evaluate(e.id,ss,defaults);const readouts=meters[e.id].map(m=>({label:m.label,value:fmt(meterValue(d,ss,m)===null?NaN:meterValue(d,ss,m)*m.scale,m.digits),unit:e.id==='electric'&&['magnitude','z'].includes(m.key)?d?.unit:m.unit}));const image=$(`[data-thumb="${id}"] img`)?.getAttribute('src')||'';openDialog(e.shortTitle,previewMarkup(e,readouts,image,themeFor(e).icon));}
function updateMeasurementCount(){for(const el of document.querySelectorAll('[data-measurement-count]'))el.textContent=rows.length;const dataButton=$('[data-action=toggle-dock]');if(dataButton)dataButton.setAttribute('aria-label','Dữ liệu và ghi chép, '+rows.length+' điểm đã ghi');}
let dataSignature,dataSample;
function sceneConfig(){return {...visualRenderConfig(config,visualSettings,{presentation:mode==='present',motion:prefs.motion}),playing:running};}
function setDomainNotice(data){
 const viewport=$('.stage-viewport'),visual=$('#visual');if(!viewport||!visual)return;
 const invalid=data?.domainValid===false;visual.style.visibility=invalid?'hidden':'';
 let notice=viewport.querySelector('.domain-notice');
 if(invalid&&!notice){notice=document.createElement('div');notice.className='domain-notice';notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');viewport.append(notice);}
 if(notice){notice.hidden=!invalid;if(invalid)notice.textContent=data.domainMessage+' Mô hình tạm ẩn; hãy điều chỉnh tham số để trở lại miền áp dụng. Số liệu đã ghi được giữ.';}
 for(const button of document.querySelectorAll('[data-action=play],[data-action=step],[data-action=record],[data-action=png]')){button.disabled=invalid;if(invalid)button.setAttribute('aria-describedby','modelStatus');else button.removeAttribute('aria-describedby');}
}
function getData(){const signature=JSON.stringify([active.id,state,config.mode,config.capMode]);if(signature!==dataSignature){dataSample=evaluate(active.id,state,config);dataSignature=signature;}return dataSample;}
function writeMarkup(node,markup){if(node&&node.quanhMarkup!==markup){node.innerHTML=markup;node.quanhMarkup=markup;}}
function renderMeters(specs,d){
 const host=$('#readouts');
 const values=specs.map(m=>{const value=d?(Object.hasOwn(d,m.key)?d[m.key]:state[m.key]):null;return {display:fmt(value===null?NaN:value*m.scale,m.digits),unit:active.id==='electric'&&['magnitude','z'].includes(m.key)?d?.unit||'N':m.unit};});
 if(host.dataset.metersFor!==active.id||host.children.length!==specs.length){host.innerHTML=specs.map((m,i)=>`<div style="--metric-color:${metricColor(active,m.key,i)}" class="meter"><span>${m.label}</span><strong>${values[i].display}<small>${values[i].unit}</small></strong></div>`).join('');host.dataset.metersFor=active.id;}
 [...host.children].forEach((meter,i)=>{const {display,unit}=values[i],value=meter.querySelector('strong'),label=value.querySelector('small');if(value.firstChild.nodeValue!==display)value.firstChild.nodeValue=display;if(label.textContent!==unit)label.textContent=unit;meter.classList.toggle('compact-value',display.length>7);});
}

function seekCircle(phase){
 if(active?.id!=='oscillation')return;
 const next=phaseToTime(phase,state.period,state.t,duration(active,state,getData()));
 if(next===null)return;
 running=false;state.t=next;syncControls();refresh();save();
}
function pauseForParameterChange(){if(!running)return;running=false;stopTone();toast(getLocale()==='en-US'?'Paused after changing a parameter. Recorded measurements are kept.':'Đã tạm dừng khi đổi tham số. Số liệu đã ghi được giữ.');}
function changeState(key,value){if(!active)return;pauseForParameterChange();running=false;delete config.process;state[key]=value;clampState(active,state);syncControls();refresh();save();}
function sourceVoltageKey(){return ['u','voltage','emf','source1','input','peak'].find(key=>active?.params.some(p=>p.key===key));}
function selectParam(key){if(!active)return;pauseForParameterChange();running=false;dragStart={...state};const map={'source-voltage':sourceVoltageKey(),'source-voltage-fine':sourceVoltageKey(),'q1':'x1','q2':'x2','p':'px','height':'h0','energy-height':'h0','circular-radius':'radius','pendulum-length':'length','standing-probe':'probeX','oscillator-amplitude':'a','wave-amplitude':'a','gas-volume':'v','freefall-height':'h0','launch-angle':'angle','ramp-angle':'angle','optics-angle':'angle','work-angle':'angle','wire-angle':'angle','image-distance':'distance','polarization-angle':'angle','pressure-depth':'depth','buoyancy-depth':'fraction','fringe-probe':'probe','thermal-length':'length','spring-load':'m'};const param=key.startsWith('param:')?key.slice(6):map[key]||key;if(active.params.some(p=>p.key===param)){config.dragKey=param;$('#dragKey').value=param;syncControls();refresh();}}
function finishParameterChange(key,value){
 if(!active||!key||!Number.isFinite(value))return;
 config.dragKey=key;
 changeState(key,value);
}
function adjustSelected(direction){
 if(!active)return;
 const key=config.dragKey||coreParams(active)[0]?.key;
 const next={...state};
 if(adjustParameter(active,next,key,direction))finishParameterChange(key,next[key]);
}
function loadSceneTools(){
 if(sceneLoading||sceneError||LabScene)return;
 sceneLoading=true;
 loadRenderers({onProgress:value=>{sceneProgress=value;const progress=$('#sceneLoadProgress');if(progress)progress.value=value;const label=$('#sceneLoadStatus');if(label)label.textContent=`Đang tải công cụ 3D: ${value}%`;}})
 .then(modules=>{({LabScene,SoftwareScene}=modules);sceneError='';})
 .catch(error=>{sceneError=error.message;})
 .finally(()=>{sceneLoading=false;if(active)refresh();});
}
function sceneLoadingMarkup(){return sceneError?`<div class="render-fallback" role="status" aria-live="polite"><h3>Chưa tải được mô hình</h3><p>${esc(sceneError)}</p><p>Thông số và bảng đo vẫn được giữ.</p><button class="button secondary" data-action="retry-3d">Thử lại</button></div>`:`<div class="render-fallback" role="status" aria-live="polite"><label id="sceneLoadStatus" for="sceneLoadProgress">Đang tải công cụ 3D: ${sceneProgress}%</label><progress id="sceneLoadProgress" value="${sceneProgress}" max="100">${sceneProgress}%</progress></div>`;}
function balanceLegacyLighting(viewer){
 const lights=viewer.scene?.children;
 if(!lights)return;
 const sky=lights.find(light=>light.isHemisphereLight);
 const key=lights.find(light=>light.isDirectionalLight&&light.castShadow);
 if(sky){sky.intensity=1.36;sky.groundColor.setHex(0x96aeca);}
 if(key){key.intensity=2.45;key.color.setHex(0xfff3e3);}
 viewer.renderer.toneMappingExposure=1;
}
function ensureViewer(){if(!LabScene){loadSceneTools();return null;}if(viewFailed)return null;if(viewer)return viewer;const Scene=prefs.renderer==='diagram'||webglUnavailable?SoftwareScene:LabScene;try{viewer=new Scene((key,p)=>{queuedDrag={key,p};if(dragFrame)return;dragFrame=requestAnimationFrame(()=>{dragFrame=0;const q=queuedDrag;queuedDrag=null;if(!q||!active)return;pauseForParameterChange();running=false;const {key,p}=q;delete config.process;
if(key.startsWith('param:')){const a=parameterFromDrag(active,key.slice(6),p);if(a)state[a.key]=a.value;}
else if(active.id==='electric'){const keys=key==='q1'?['x1','y1']:key==='q2'?['x2','y2']:['px','py'];state[keys[0]]=Math.round(p.x*100)/100;state[keys[1]]=Math.round(p.y*100)/100;}
else{let keyParam,value;if(key==='height'){keyParam='h0';value=(p.y-.65)/.20;}if(key==='source-voltage'||key==='source-voltage-fine'){keyParam=sourceVoltageKey();value=(dragStart?.[keyParam]??state[keyParam])+(p.x+(key==='source-voltage'?2.8:2.36))*(key==='source-voltage'?3:.5);}if(key==='gas-volume'){keyParam='v';value=(p.x+2.5)*2;}if(key==='oscillator-amplitude'){keyParam='a';value=Math.abs(p.x)/.12;}if(key==='wave-amplitude'){keyParam='a';value=Math.abs(p.y-1.3)/.7;}if(key==='energy-height'){keyParam='h0';value=(p.y-.25)*5;}if(key==='circular-radius'){keyParam='radius';value=Math.hypot(p.x,p.z);}if(key==='pendulum-length'){keyParam='length';value=Math.hypot(p.x,3.5-p.y)/1.3;}if(key==='standing-probe'){keyParam='probeX';value=(p.x+3)/6*state.length;}if(key==='freefall-height'){keyParam='h0';value=(p.y-.25)/.105;}if(key==='launch-angle'){keyParam='angle';value=Math.atan2(p.y-.35,p.x+3)*180/Math.PI;}if(key==='ramp-angle'){keyParam='angle';value=Math.asin(Math.max(-1,Math.min(1,(p.y-.35)/5)))*180/Math.PI;}if(key==='l1'||key==='l2'){keyParam=key;value=Math.abs(p.x)/1.3;}if(key==='spring-load'){keyParam='m';value=(3.45-.65-p.y-.25)*state.k/9.81;}if(key==='wire-angle'){keyParam='angle';value=Math.atan2(p.z,p.x)*180/Math.PI;}if(key==='optics-angle'){keyParam='angle';value=Math.atan2(Math.abs(p.x),p.y-1.7)*180/Math.PI;}if(key==='work-angle'){keyParam='angle';value=Math.atan2(p.y-.8,p.x+2.5)*180/Math.PI;}if(key==='polarization-angle'){keyParam='angle';value=Math.atan2(p.z,p.y-1.3)*180/Math.PI;if(value<0)value+=180;}if(key==='image-distance'){keyParam='distance';value=-p.x/.045;}if(key==='pressure-depth'){keyParam='depth';value=(2.3-p.y)/.4;}if(key==='buoyancy-depth'){keyParam='fraction';value=.5-(p.y-2.3)/(.7*Math.cbrt(state.volume));}if(key==='fringe-probe'){keyParam='probe';value=p.z/1.55*(active.id==='young'?12:20);}if(key==='thermal-length'){keyParam='length';value=active.id==='thermalexpansion'?(()=>{const a=state.alpha*(state.temp-20)/30000,b=.4+.35*a,c=.35-Math.max(0,p.x)/2;return a>1e-9?(-b+Math.sqrt(Math.max(0,b*b-1.6*a*c)))/(.8*a):(Math.max(0,p.x)/2-.35)/.4})():Math.max(.1,p.x/2-.5);}if(key==='interference-probe'){state.probeX=p.x;state.probeZ=p.z+1.7;}if(keyParam){const def=active.params.find(q=>q.key===keyParam);state[keyParam]=Math.max(def.min,Math.min(def.max,value));}if(!['interference-probe','standing-probe','gas-volume'].includes(key))state.t=0;if(key==='circular-radius'){const theta=(Math.atan2(p.z,p.x)+Math.PI*2)%(Math.PI*2);state.t=theta*state.radius/state.v;}}
clampState(active,state);syncControls();refresh();save();});},selectParam,adjustSelected,sceneHover);if(active&&Scene===LabScene) balanceLegacyLighting(viewer);viewer.quality(prefs.quality);return viewer;}catch(error){lastRenderIssue=String(error);renderErrors.push(active?.id+': '+lastRenderIssue);if(Scene===LabScene){webglUnavailable=true;viewer=null;return ensureViewer();}viewFailed=true;return null;}}
function recoverRenderer(error){lastRenderIssue=String(error||'WebGL bị gián đoạn');renderErrors.push((active?.id||'home')+': '+lastRenderIssue);const failedSoftware=!!viewer?.isSoftware;viewer?.dispose();viewer=null;webglUnavailable=true;viewFailed=failedSoftware;}
function rendererNotice(){const el=$('#rendererNotice');if(!el)return;el.hidden=!viewer?.isSoftware;el.innerHTML=viewer?.isSoftware?(webglUnavailable?'WebGL không khả dụng trên thiết bị này. Đang dùng đồ họa nhẹ; thông số và dữ liệu được giữ':'Đồ họa nhẹ · thông số và dữ liệu được giữ')+' <button data-action=retry-3d>Thử lại 3D</button> <button data-action=diagnostics>Chi tiết</button>':'';const b=$('[data-action=toggle-renderer]');if(b){b.textContent=viewer?.isSoftware?'Đồ họa đầy đủ':'Đồ họa nhẹ';b.setAttribute('aria-label','Đổi giữa 3D và sơ đồ giản lược');}}
function selectHero(id){const e=experiments.find(e=>e.id===id),stage=ensureViewer();if(!e||!stage)return;const s=initialState(e);if(id==='ohm'){s.u=6;s.r=10;}s.t=.15;heroState={id,s};stage.setInteraction?.(!matchMedia('(pointer: coarse)').matches);stage.mount($('#heroCanvas'));try{stage.update(id,s,evaluate(id,s),{hero:true,motion:prefs.motion,switches:defaults.switches});stage.view('iso');}catch(error){recoverRenderer(error);if(!viewFailed)return selectHero(id);$('#heroCanvas').innerHTML='<p class=render-fallback>Chọn bài để điều chỉnh và xem số liệu.</p>';}if($('#heroDemo'))$('#heroDemo').hidden=id!=='ohm';if(id==='ohm'){$('#heroVoltage').value=String(s.u);$('#heroResistance').value=String(s.r);$('#heroVoltageValue').textContent=fmt(s.u,1)+' V';$('#heroCurrent').textContent=fmt(s.u/s.r,2)+' A';$('#heroDemoLink').href='#lab/ohm';}$('#heroTitle').textContent=e.shortTitle;$('#heroLink').href='#lab/'+id;document.querySelectorAll('[data-hero]').forEach(b=>{const on=b.dataset.hero===id;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on)});}
function enterSurface(element){
 if(!element||!prefs.motion||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 element.getAnimations?.().forEach(animation=>animation.cancel());
 element.animate?.([{opacity:0,transform:'translateY(8px)'},{opacity:1,transform:'translateY(0)'}],{duration:220,easing:'cubic-bezier(.2,.7,.2,1)'});
}
function renderHome(){inquiry?.destroy();inquiry=null;document.documentElement.classList.remove('teacher-mode');stopBanner();viewer?.dispose();viewer=null;hoverInfo=null;mobileControls=false;active=null;running=false;stopTone();narrator.stop();document.title='Quanh Lab · Thư viện thí nghiệm';$('#main').innerHTML=homeMarkup(experiments,prefs,{search,grade,topic,filter},icon);renderCards();heroState=null;mountBanner();enterSurface($('#main').firstElementChild);}
function updateHeroDemo(){if(!heroState||heroState.id!=='ohm')return;const s=heroState.s;s.u=+$('#heroVoltage').value;s.r=+$('#heroResistance').value;const d=evaluate('ohm',s);$('#heroVoltageValue').textContent=fmt(s.u,1)+' V';$('#heroCurrent').textContent=fmt(d.i,2)+' A';try{viewer?.update('ohm',s,d,{hero:true,motion:prefs.motion,switches:defaults.switches});}catch(error){recoverRenderer(error);}}
function renderCards(historyMode='push'){
 if(!$('#cards'))return;
 const terms=searchTerms(search),entries=publishedExperiments;
 const matches=e=>matchesCatalog(e,subjectFilter,bookSeriesFilter)&&(grade==='all'||e.grade===+grade)&&(topic==='all'||e.topic===topic)&&(curriculumFilter==='all'||curriculumKey(e)===curriculumFilter)&&matchesSearch(e,terms)&&(filter!=='favorites'||prefs.favorites.includes(e.id))&&(filter!=='recent'||prefs.recent.includes(e.id));
 let list=entries.filter(matches);
 if(filter==='recent')list.sort((a,b)=>prefs.recent.indexOf(a.id)-prefs.recent.indexOf(b.id));
 if(terms.length&&catalogSort==='default')list.sort((a,b)=>searchRank(b,terms)-searchRank(a,terms));
 if(catalogSort==='name')list.sort((a,b)=>(getLocale()==='en-US'?englishTitle(a.id):a.shortTitle).localeCompare(getLocale()==='en-US'?englishTitle(b.id):b.shortTitle,getLocale()));
 if(catalogSort==='grade')list.sort((a,b)=>a.grade-b.grade);
 const size=24,pages=Math.max(1,Math.ceil(list.length/size));catalogPage=Math.max(1,Math.min(pages,catalogPage));const start=(catalogPage-1)*size;
 $('#resultCount').textContent=`${list.length} thí nghiệm${list.length>size?' · '+(start+1)+'–'+Math.min(start+size,list.length):''}`;
 $('#cards').innerHTML=cardsMarkup(list.slice(start,start+size),prefs,icon);
 if(!list.length){const detail=filter==='favorites'&&!prefs.favorites.length?'Bấm ngôi sao trên một thí nghiệm để lưu vào đây.':filter==='recent'&&!prefs.recent.length?'Những bài bạn mở sẽ xuất hiện ở đây.':'Thử từ khóa ngắn hơn hoặc bỏ bớt bộ lọc.';$('#cards').innerHTML=`<div class="empty"><span class="empty-symbol" aria-hidden="true">${filter==='favorites'?'☆':'⌕'}</span><h3>${filter==='favorites'&&!prefs.favorites.length?'Chưa có thí nghiệm đã lưu':'Chưa tìm thấy thí nghiệm phù hợp'}</h3><p>${detail}</p><button class="button secondary" data-action="show-all-experiments">Xem tất cả thí nghiệm</button></div>`;}
 $('#pagination').innerHTML=pages>1?`<button data-page="${catalogPage-1}" ${catalogPage===1?'disabled':''} aria-label="Trang trước">←</button><div class="page-numbers">${pageWindow(catalogPage,pages).map(n=>n===null?'<span class="page-gap" aria-hidden="true">…</span>':`<button data-page="${n}" ${catalogPage===n?'aria-current="page"':''} aria-label="Trang ${n}">${n}</button>`).join('')}</div><label class="page-jump">Trang <select id="catalogPageSelect" aria-label="Chọn trang thí nghiệm">${Array.from({length:pages},(_,i)=>`<option value="${i+1}" ${catalogPage===i+1?'selected':''}>${i+1} / ${pages}</option>`).join('')}</select></label><button data-page="${catalogPage+1}" ${catalogPage===pages?'disabled':''} aria-label="Trang sau">→</button>`:'';
 if($('#subjectFilter'))$('#subjectFilter').value=subjectFilter;if($('#bookSeriesFilter'))$('#bookSeriesFilter').value=bookSeriesFilter;
 if($('#catalogSort'))$('#catalogSort').value=catalogSort;
 const curriculumSelect=$('#curriculumTopicFilter');
 if(curriculumSelect){
  const safe=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  curriculumSelect.innerHTML='<option value="all">Tất cả mạch kiến thức</option>'+curriculumOptions(entries,grade).map(item=>`<option value="${safe(item.key)}">Lớp ${item.grade} · ${safe(item.label)} (${item.count})</option>`).join('');
  curriculumSelect.value=curriculumFilter;
 }
 const summary=$('#curriculumSummary');
 if(summary){
  const selected=experiments.find(e=>curriculumKey(e)===curriculumFilter);
  summary.textContent=selected?`Đang xem: Lớp ${selected.grade} · ${curriculumMeta(selected).label}. Đây là phân loại theo chủ đề GDPT 2018, chưa đối chiếu số bài của từng bộ sách.`:'Chọn lớp và mạch kiến thức phù hợp với chương trình GDPT 2018. Nhãn tương tác cho biết cách khảo sát từng bài.';
 }
 syncCatalogFilters();saveCatalogURL(historyMode);observeThumbnails(experiments);
}
function saveCatalogURL(historyMode='push'){
 const url=new URL(location.href);
 if(url.searchParams.has('collection')){url.searchParams.delete('collection');historyMode='replace';}
 for(const [key,value]of Object.entries({q:search.trim(),grade,subject:subjectFilter,series:bookSeriesFilter})){
  if(value&&value!=='all')url.searchParams.set(key,value);else url.searchParams.delete(key);
 }
 if(url.href!==location.href)history[historyMode==='replace'?'replaceState':'pushState'](null,'',url);
}
window.addEventListener('popstate',()=>{catalogSearchEditing=false;({search,grade,subject:subjectFilter,series:bookSeriesFilter}=readCatalogURL(location.search));if(!active){if($('#search'))$('#search').value=search;catalogPage=1;renderCards();}});
document.addEventListener('focusout',event=>{if(event.target.id==='search')catalogSearchEditing=false;});
document.addEventListener('compositionstart',e=>{if(e.target.id==='search')searchComposing=true;});
document.addEventListener('compositionend',e=>{if(e.target.id==='search'){searchComposing=false;search=e.target.value;catalogPage=1;renderCards(catalogSearchEditing?'replace':'push');catalogSearchEditing=true;}});
function syncCatalogFilters(){
 const selected=[['subject',subjectFilter==='all'?'':subjects.find(([v])=>v===subjectFilter)?.[1]],['series',bookSeriesFilter==='all'?'':bookSeries.find(([v])=>v===bookSeriesFilter)?.[1]],['search',search.trim()?'“'+search.trim()+'”':''],['grade',grade!=='all'?'Lớp '+grade:''],['topic',topic!=='all'?topic:''],['curriculum',curriculumFilter!=='all'?(curriculumOptions(experiments).find(x=>x.key===curriculumFilter)?.label||curriculumFilter):''],['filter',filter==='favorites'?'Đã lưu':filter==='recent'?'Gần đây':'']].filter(([,text])=>text);
 const el=$('#activeFilters');if(el){el.hidden=!selected.length;el.innerHTML=selected.map(([key,text])=>`<button data-remove-filter="${key}" aria-label="Bỏ lọc ${esc(text)}"><span>${esc(text)}</span><b aria-hidden="true">×</b></button>`).join('');}
 const clear=$('[data-action="clear-filters"]');if(clear)clear.hidden=!selected.length;
 const clearSearch=$('[data-action="clear-search"]');if(clearSearch)clearSearch.hidden=!search;
 if($('#gradeFilter'))$('#gradeFilter').value=String(grade);
 for(const b of document.querySelectorAll('[data-topic]')){const on=b.dataset.topic===topic;b.setAttribute('aria-pressed',on);b.classList.toggle('selected',on);}
 for(const action of ['favorites','recent']){const b=$('.filters [data-action="'+action+'-home"]');if(b){const on=filter===(action==='favorites'?'favorites':'recent');b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on);}}
}
function clearCatalogFilter(key='all'){
 catalogSearchEditing=false;
 if(key==='all'||key==='subject')subjectFilter='all';if(key==='all'||key==='series')bookSeriesFilter='all';
 if(key==='all'||key==='search')search='';if(key==='all'||key==='grade')grade='all';if(key==='all'||key==='topic')topic='all';if(key==='all'||key==='curriculum')curriculumFilter='all';if(key==='all'||key==='filter')filter='all';catalogPage=1;
 if($('#search'))$('#search').value=search;renderCards();
}
function goToCatalogPage(value){catalogPage=+value;renderCards();$('#library')?.scrollIntoView({behavior:'auto'});$('#cards .card-open')?.focus?.();}
function renderCoach(){if($('#coach'))$('#coach').innerHTML=coachMarkup(active,config.guideStep||0);}
function parameter(p){
 if(p.key==='t')return '';const value=state[p.key],hard=parameterLimits(active,p,state),w=parameterWindow(active,p,state,config.paramWindows);
 return `<div class="parameter ${config.dragKey===p.key?'is-selected':''}" data-parameter="${p.key}"><div class="parameter-label"><label for="p-${p.key}">${p.label}</label><label class="value-entry"><span class="sr-only">${p.label}, giá trị</span><input data-number="${p.key}" type="number" inputmode="decimal" step="${p.step}" min="${hard.min}" max="${hard.max}" value="${value}" aria-label="${p.label}, giá trị" aria-describedby="bounds-${p.key}"><span>${p.unit}</span></label></div><input data-param="${p.key}" id="p-${p.key}" type="range" min="${w.min}" max="${w.max}" step="${p.step}" value="${value}" aria-label="${p.label}" aria-valuetext="${parameterText(value,p.unit)}" aria-describedby="bounds-${p.key}"><div class="parameter-bounds" id="bounds-${p.key}"><span>${parameterText(w.min,p.unit)}</span><span>${parameterText(w.max,p.unit)}</span></div><details class="parameter-window"><summary>Khoảng thanh trượt</summary><p>Giới hạn mô hình: ${parameterText(hard.min,p.unit)} đến ${parameterText(hard.max,p.unit)}.</p><div class="window-inputs"><label>Từ<input type="number" data-window-min="${p.key}" value="${w.min}" step="${p.step}" min="${hard.min}" max="${hard.max}" aria-label="Cận dưới thanh trượt ${p.label}"></label><label>Đến<input type="number" data-window-max="${p.key}" value="${w.max}" step="${p.step}" min="${hard.min}" max="${hard.max}" aria-label="Cận trên thanh trượt ${p.label}"></label></div><div class="window-actions"><button data-window-apply="${p.key}">Áp dụng khoảng</button><button data-window-reset="${p.key}">Toàn miền</button></div></details></div>`;
}
function locateParameter(){
 if(!active)return;openParameters();const key=config.dragKey||coreParams(active)[0]?.key,node=$(`[data-number="${key}"]`);if(!node)return;
 for(let parent=node.parentElement;parent;parent=parent.parentElement)if(parent.tagName==='DETAILS')parent.open=true;
 syncControls();node.scrollIntoView?.({behavior:prefs.motion?'smooth':'auto',block:'nearest'});node.focus?.({preventScroll:true});node.select?.();
}
function renderControls(){let params=active.params.filter(p=>p.key!=='t'),advanced=[];if(active.id==='electric'){const allowed=config.mode===0?['q1','q2','x1','y1','z1','x2','y2','z2','scale']:config.mode===1?['q1','x1','y1','z1','px','py','pz','scale']:['q1','q2',...(config.mode===2?['q0']:[]),'x1','y1','z1','x2','y2','z2','px','py','pz','scale'];params=params.filter(p=>allowed.includes(p.key));advanced=params.filter(p=>!p.key.startsWith('q'));params=params.filter(p=>p.key.startsWith('q'));}else{const core=coreParams(active);advanced=params.filter(p=>!core.some(q=>q.key===p.key));params=core;}let switches=active.id==='electric'?[['lines','Đường sức'],['components','Vectơ thành phần'],['resultant','Vectơ tổng'],['connections','Đường nối'],['parallelogram','Hình bình hành'],['axes','Trục tọa độ']]:[];if(active.id!=='electric'){if(['oscillation','uniform','acceleration','horizontal','projectile','newton','incline','collision','circular','pendulum','magnetic','freefall','friction','work','impulse','buoyancy','lorentz','solenoid'].includes(active.id))switches.push(['vectors','Vectơ lực / vận tốc']);if(['horizontal','projectile','freefall','work','lens','mirror','lorentz'].includes(active.id))switches.push(['trajectory','Đường chuyển động / tia']);}if(active.id!=='electric'&&coordinateProfile(active.id,state))switches.push(['axes','Trục tọa độ']);if(hasCoordinateGrid(coordinateProfile(active.id,state)))switches.push(['grid','Lưới tọa độ']);if(active.visualOnly)switches.push(['light','Chỉ thị ánh sáng']);switches.push(['handles','Điểm kéo thông số'],['labels','Nhãn trong mô hình']);return `<div class="control-heading"><h2 tabindex="-1">Thông số thí nghiệm</h2><button data-action="close-controls" class="close-controls icon-button" aria-label="Đóng thiết lập">×</button><button data-action="reset" class="icon-button" aria-label="Đặt lại mô hình">${icon('reset')}</button></div><div class="control-body" role="region" aria-label="Điều chỉnh thông số" tabindex="0">${active.id==='capacitor'?`<div class="segmented">${[['charge','Nạp'],['discharge','Phóng']].map(([m,t])=>`<button data-cap-mode="${m}" class="${config.capMode===m?'selected':''}" aria-pressed="${config.capMode===m}">${t}</button>`).join('')}</div>`:''}<label class="preset-label">Mẫu thiết lập<select id="preset"><option value="">Tự điều chỉnh</option>${active.presets.map((p,i)=>`<option value="${i}">${p.name}</option>`).join('')}</select></label>${params.map(parameter).join('')}${advanced.length?`<details class="advanced"><summary>${active.id==='electric'?'Vị trí & tỉ lệ':'Thêm thông số'}</summary>${advanced.map(parameter).join('')}</details>`:''}<details class="display-settings"><summary>Hiển thị</summary>${switches.map(([key,label])=>`<label class="check"><input type="checkbox" data-switch="${key}" ${config.switches[key]?'checked':''}>${label}</label>`).join('')}</details><button data-action="info" class="quiet-button">Điều kiện mô hình ⓘ</button></div>`;}
function prepareLesson(e){
 loadTeaching(e).then(()=>{
  if(active!==e)return;
  const guide=$('.teaching-guide-content');if(guide)guide.innerHTML=lessonGuideMarkup(e);
  const summary=$('.lesson-summary-host');if(summary)summary.innerHTML=lessonSummaryMarkup(e);
  renderCoach();
  if(panel==='theory'||panel==='sources')renderPanel();
 }).catch(()=>{if(active!==e)return;for(const status of document.querySelectorAll('.lesson-status'))status.innerHTML='Chưa tải được bài học. Thông số và bảng đo vẫn được giữ. <button class="button secondary" data-action="retry-lesson">Thử lại</button>';});
}
const practiceLoaders = {
  photoelectric: () => import('./l3/advanced-bench-practice.js?v=196'),
  planck_led: () => import('./l3/advanced-bench-practice.js?v=196'),
  torricelli: () => import('./l3/jet-lab-practice.js?v=196'),
  pressure: () => import('./l3/hydro-lab-practice.js?v=196'),
  wire_field: () => import('./l3/advanced-bench-practice.js?v=196'),
  laser_time: () => import('./l3/laser-time-practice.js?v=194'),
  spectrometer: () => import('./l3/spectrometer-practice.js?v=194'),
  rutherford: () => import('./l3/rutherford-practice.js?v=194'),
  surface_tension: () => import('./l3/surface-tension-practice.js?v=194'),
  reynolds: () => import('./l3/reynolds-practice.js?v=194'),
  lorentz: () => import('./l3/particle-path-practice.js?v=123'),
  velocity_selector: () => import('./l3/particle-path-practice.js?v=123'),
  mass_spectrometer: () => import('./l3/particle-path-practice.js?v=123'),
  cyclotron: () => import('./l3/particle-path-practice.js?v=123'),
  magnetic_helix: () => import('./l3/particle-path-practice.js?v=123'),

  skin_depth: () => import('./l3/transport-station-practice.js?v=123'),
  seebeck: () => import('./l3/transport-station-practice.js?v=123'),
  brayton_cycle: () => import('./l3/transport-station-practice.js?v=123'),

  decay: () => import('./l3/nuclear-station-practice.js?v=123'),
  binding_energy: () => import('./l3/nuclear-station-practice.js?v=123'),
  decay_chain: () => import('./l3/nuclear-station-practice.js?v=123'),
  alpha_recoil: () => import('./l3/nuclear-station-practice.js?v=123'),
  reaction_threshold: () => import('./l3/nuclear-station-practice.js?v=123'),
  gamma_attenuation: () => import('./l3/nuclear-station-practice.js?v=123'),
  poisson_counting: () => import('./l3/nuclear-station-practice.js?v=123'),

  coupled_pendulums: () => import('./l3/vibration-bench-practice.js?v=123'),
  u_tube_oscillation: () => import('./l3/vibration-bench-practice.js?v=123'),
  vibration_absorber: () => import('./l3/vibration-bench-practice.js?v=123'),
  base_isolation: () => import('./l3/vibration-bench-practice.js?v=123'),
  parametric_oscillation: () => import('./l3/vibration-bench-practice.js?v=123'),
  duffing: () => import('./l3/vibration-bench-practice.js?v=123'),
  van_der_pol: () => import('./l3/vibration-bench-practice.js?v=123'),

  magnetic: () => import('./l3/magnetic-station-practice.js?v=123'),
  induction: () => import('./l3/precision-induction.js?v=193'),
  wire_pair: () => import('./l3/magnetic-station-practice.js?v=123'),
  ampere_loop: () => import('./l3/magnetic-station-practice.js?v=123'),
  hall_voltage: () => import('./l3/magnetic-station-practice.js?v=123'),
  sliding_rod: () => import('./l3/magnetic-station-practice.js?v=123'),
  magnetic_braking: () => import('./l3/magnetic-station-practice.js?v=123'),
  coil_entering_field: () => import('./l3/magnetic-station-practice.js?v=123'),
  mutual_induction: () => import('./l3/magnetic-station-practice.js?v=123'),
  faraday_disk: () => import('./l3/magnetic-station-practice.js?v=123'),

  ac: () => import('./l3/ac-instruments-practice.js?v=120'),
  rlc_resonance: () => import('./l3/ac-instruments-practice.js?v=120'),
  rlc_bandwidth: () => import('./l3/ac-instruments-practice.js?v=120'),
  ac_capacitance_bridge: () => import('./l3/ac-instruments-practice.js?v=120'),
  transformer: () => import('./l3/ac-instruments-practice.js?v=120'),
  meter_loading: () => import('./l3/ac-instruments-practice.js?v=120'),

  debroglie: () => import('./l3/quantum-bench-practice.js?v=120'),
  hydrogen_lines: () => import('./l3/quantum-bench-practice.js?v=120'),
  franck_hertz: () => import('./l3/quantum-bench-practice.js?v=120'),
  compton_scattering: () => import('./l3/quantum-bench-practice.js?v=120'),
  electron_bragg: () => import('./l3/quantum-bench-practice.js?v=120'),
  quantum_box: () => import('./l3/quantum-bench-practice.js?v=120'),
  radiation_pressure: () => import('./l3/quantum-bench-practice.js?v=120'),

  connected_spheres: () => import('./l3/charge-station-practice.js?v=123'),
  conducting_shell: () => import('./l3/charge-station-practice.js?v=123'),
  coaxial_capacitor: () => import('./l3/charge-station-practice.js?v=123'),
  spherical_capacitor: () => import('./l3/charge-station-practice.js?v=123'),
  uniform_field: () => import('./l3/charge-station-practice.js?v=123'),
  dipole_torque: () => import('./l3/charge-station-practice.js?v=123'),
  electric_turning: () => import('./l3/charge-station-practice.js?v=123'),
  charge_quantization: () => import('./l3/charge-station-practice.js?v=123'),
  drift: () => import('./l3/charge-station-practice.js?v=123'),

  double_incline: () => import('./l3/mechanics-rig-practice.js?v=123'),
  free_wedge: () => import('./l3/mechanics-rig-practice.js?v=123'),
  ladder_balance: () => import('./l3/mechanics-rig-practice.js?v=123'),
  beam_supports: () => import('./l3/mechanics-rig-practice.js?v=123'),
  three_strings: () => import('./l3/mechanics-rig-practice.js?v=123'),
  slide_tip: () => import('./l3/mechanics-rig-practice.js?v=123'),
  accelerating_pendulum: () => import('./l3/mechanics-rig-practice.js?v=123'),
  atwood_inertia: () => import('./l3/mechanics-rig-practice.js?v=123'),

  ohm: () => import('./l3/ohm-practice.js?v=136'),
  lens: () => import('./l3/lens-practice.js?v=94'),
  oscillation: () => import('./l3/oscillation-practice.js?v=127'),
  gas: () => import('./l3/ideal-gas-practice.js?v=164'),
  lever: () => import('./l3/balance-beam-practice.js?v=180'),
  reflection: () => import('./l3/reflection-practice.js?v=104'),
  boyle: () => import('./l3/boyle-lab-practice.js?v=164'),
  wave: () => import('./l3/travel-lab-practice.js?v=164'),
  electric: () => import('./l3/electric-volume.js?v=148'),
  series: () => import('./l3/resistors-practice.js?v=103'),
  parallel: () => import('./l3/resistors-practice.js?v=103'),
  freefall: () => import('./l3/newton-tube-practice.js?v=164'),
  refraction: () => import('./l3/snell-practice.js?v=104'),
  tir: () => import('./l3/snell-practice.js?v=104'),
  buoyancy: () => import('./l3/buoyancy-practice.js?v=103'),
  pendulum: () => import('./l3/pendulum-lab-practice.js?v=167'),
  isochoric: () => import('./l3/isochoric-practice.js?v=123'),
  hooke: () => import('./l3/hooke-practice.js?v=192'),
  calorimetry: () => import('./l3/heat-lab-practice.js?v=164'),
  solenoid: () => import('./l3/precision-solenoid.js?v=193'),
  young: () => import('./l3/precision-young.js?v=193'),
  diffraction: () => import('./l3/slit-optics-practice.js?v=103'),
  capacitor: () => import('./l3/capacitor-practice.js?v=164'),
  friction: () => import('./l3/friction-practice.js?v=123'),
  flux_angle: () => import('./l3/flux-angle-practice.js?v=104'),
  polarization: () => import('./l3/optical-instruments-practice.js?v=103'),
  mirror_rotation: () => import('./l3/optical-instruments-practice.js?v=103'),
  doppler_source: () => import('./l3/doppler-lab-practice.js?v=164'),
  doppler_observer: () => import('./l3/doppler-lab-practice.js?v=164'),
  thermalexpansion: () => import('./l3/thermal-bars-practice.js?v=123'),
  heattransfer: () => import('./l3/thermal-bars-practice.js?v=123'),
  uniform: () => import('./l3/rail-practice.js?v=164'),
  acceleration: () => import('./l3/rail-practice.js?v=164'),
  newton: () => import('./l3/newton-dynamics-practice.js?v=164'),
  incline: () => import('./l3/incline-lab-practice.js?v=170'),
  sound_level: () => import('./l3/sound-level-practice.js?v=104'),
  horizontal: () => import('./l3/horizontal-practice.js?v=148'),
  projectile: () => import('./l3/hoops-practice.js?v=148'),
  phasechange: () => import('./l3/heat-lab-practice.js?v=164'),
  vaporization: () => import('./l3/heat-lab-practice.js?v=164'),
  newton_cooling: () => import('./l3/temperature-process-practice.js?v=123'),
  mirror: () => import('./l3/image-optics-practice.js?v=104'),
  prism: () => import('./l3/precision-prism.js?v=193'),
  hydraulic_press: () => import('./l3/pascal-practice.js?v=181'),
  voltmeter_design: () => import('./l3/galvanometer-practice.js?v=103'),
  ammeter_shunt: () => import('./l3/galvanometer-practice.js?v=103'),
  isobaric: () => import('./l3/charles-lab-practice.js?v=164'),
  inverse_square_light: () => import('./l3/point-source-practice.js?v=104'),
  intensity_distance: () => import('./l3/point-source-practice.js?v=104'),
  bridge: () => import('./l3/precision-bridge.js?v=193'),
  unbalanced_bridge: () => import('./l3/bridge-practice.js?v=103'),
  firstlaw: () => import('./l3/first-law-practice.js?v=104'),
  communicating: () => import('./l3/communicating-vessels-practice.js?v=123'),
  voltage_divider: () => import('./l3/divider-practice.js?v=101'),
  potentiometer: () => import('./l3/divider-practice.js?v=101'),
  energy: () => import('./l3/energy-skate-practice.js?v=134'),
  collision: () => import('./l3/collision-practice.js?v=166'),
  ray_slab: () => import('./l3/refraction-rail-practice.js?v=102'),
  apparent_depth: () => import('./l3/refraction-rail-practice.js?v=102'),
  venturi: () => import('./l3/venturi-practice.js?v=198'),
  poiseuille: () => import('./l3/pipe-flow-practice.js?v=196'),
  joule: () => import('./l3/joule-practice.js?v=101'),
  brewster: () => import('./l3/brewster-practice.js?v=102'),
  internalresistance: () => import('./l3/real-source-practice.js?v=101'),
  capillary_rise: () => import('./l3/capillary-rise-practice.js?v=123'),
  ballistic_pendulum: () => import('./l3/pendulum-catcher-practice.js?v=123'),
  atwood: () => import('./l3/atwood-practice.js?v=123'),
  pulley: () => import('./l3/pulley-lab-practice.js?v=171'),
  grating_resolution: () => import('./l3/grating-resolution-practice.js?v=104'),
  circular: () => import('./l3/circular-practice.js?v=175'),
  vector_sum: () => import('./l3/vector-sum-practice.js?v=178'),
  vector_components: () => import('./l3/vector-components-practice.js?v=176'),
  grating: () => import('./l3/grating-practice.js?v=105'),
  carnot: () => import('./l3/carnot-practice.js?v=105'),
  elevator: () => import('./l3/elevator-practice.js?v=123'),
  torque_angle: () => import('./l3/moment-practice.js?v=179'),
  braking: () => import('./l3/braking-practice.js?v=123'),
  wave_plate: () => import('./l3/wave-plate-practice.js?v=105'),
  adiabatic: () => import('./l3/adiabatic-practice.js?v=105'),
  spring_series: () => import('./l3/paired-springs-practice.js?v=123'),
  spring_parallel: () => import('./l3/paired-springs-practice.js?v=123'),
  gravitational_force: () => import('./l3/gravity-balance-practice.js?v=187'),
  spring_energy: () => import('./l3/spring-energy-practice.js?v=123'),
  lens_power: () => import('./l3/focal-rail-practice.js?v=107'),
  lenses_contact: () => import('./l3/focal-rail-practice.js?v=107'),
  refrigerator: () => import('./l3/refrigerator-practice.js?v=123'),
  vertical_circle: () => import('./l3/vertical-circle-practice.js?v=186'),
  open_pipe: () => import('./l3/acoustic-resonance-practice.js?v=108'),
  closed_pipe: () => import('./l3/air-column-practice.js?v=164'),
  helmholtz: () => import('./l3/acoustic-resonance-practice.js?v=108'),
  rotational_inertia: () => import('./l3/rotor-family-practice.js?v=123'),
  angular_accel: () => import('./l3/rotor-family-practice.js?v=123'),
  rolling: () => import('./l3/rotor-family-practice.js?v=123'),
  otto_cycle: () => import('./l3/engine-cycle-practice.js?v=108'),
  diesel_cycle: () => import('./l3/engine-cycle-practice.js?v=108'),
  stirling_regenerator: () => import('./l3/engine-cycle-practice.js?v=108'),
  separated_lenses: () => import('./l3/imaging-rail-practice.js?v=108'),
  magnifier: () => import('./l3/imaging-rail-practice.js?v=108'),
  telescope: () => import('./l3/imaging-rail-practice.js?v=108'),
  microscope: () => import('./l3/imaging-rail-practice.js?v=108'),
  pinhole: () => import('./l3/imaging-rail-practice.js?v=108'),
  string_speed: () => import('./l3/string-laboratory-practice.js?v=123'),
  string_resonance: () => import('./l3/string-laboratory-practice.js?v=123'),
  string_boundary: () => import('./l3/string-laboratory-practice.js?v=123'),
  bead_scattering: () => import('./l3/string-laboratory-practice.js?v=123'),
  string_power: () => import('./l3/string-laboratory-practice.js?v=123'),
  rolling_race: () => import('./l3/rotation-demos-practice.js?v=123'),
  yoyo_drop: () => import('./l3/rotation-demos-practice.js?v=123'),
  angular_momentum: () => import('./l3/rotation-demos-practice.js?v=123'),
  layered_wall: () => import('./l3/heat-transport-practice.js?v=109'),
  transient_heat_bar: () => import('./l3/heat-transport-practice.js?v=109'),
  convection_radiation: () => import('./l3/heat-transport-practice.js?v=109'),
  radiative_balance: () => import('./l3/heat-transport-practice.js?v=109'),
  sound: () => import('./l3/signal-bench-practice.js?v=109'),
  beat: () => import('./l3/signal-bench-practice.js?v=109'),
  harmonic_timbre: () => import('./l3/signal-bench-practice.js?v=109'),
  camera_defocus: () => import('./l3/focus-optics-practice.js?v=109'),
  eye_correction: () => import('./l3/focus-optics-practice.js?v=109'),
  spherical_aberration: () => import('./l3/focus-optics-practice.js?v=109'),
  chromatic_lens: () => import('./l3/focus-optics-practice.js?v=109'),
  sound_tdoa: () => import('./l3/acoustic-flight-practice.js?v=123'),
  room_reverberation: () => import('./l3/acoustic-flight-practice.js?v=123'),
  vapor_pressure: () => import('./l3/pressure-cell-practice.js?v=110'),
  van_der_waals: () => import('./l3/pressure-cell-practice.js?v=110'),
  gyroscope: () => import('./l3/orbit-mechanics-practice.js?v=184'),
  rotating_planet: () => import('./l3/orbit-mechanics-practice.js?v=184'),
  banked_turn: () => import('./l3/orbit-mechanics-practice.js?v=184'),
  thin_film: () => import('./l3/interference-ring-practice.js?v=110'),
  newton_rings: () => import('./l3/interference-ring-practice.js?v=110'),
  airy_pattern: () => import('./l3/interference-ring-practice.js?v=110'),
  capacitor_series: () => import('./l3/capacitor-board-practice.js?v=111'),
  capacitor_parallel: () => import('./l3/capacitor-board-practice.js?v=111'),
  charge_sharing: () => import('./l3/capacitor-board-practice.js?v=111'),
  capacitor_plate: () => import('./l3/plate-cell-practice.js?v=112'),
  capacitor_force: () => import('./l3/plate-cell-practice.js?v=112'),
  dielectric: () => import('./l3/plate-cell-practice.js?v=112'),
  isolated_dielectric: () => import('./l3/plate-cell-practice.js?v=112'),
  layered_dielectric: () => import('./l3/plate-cell-practice.js?v=112'),
  michelson: () => import('./l3/interferometer-lab-practice.js?v=123'),
  fabry_perot: () => import('./l3/interferometer-lab-practice.js?v=123'),
  fringe_visibility: () => import('./l3/interferometer-lab-practice.js?v=123'),
  orbit: () => import('./l3/kepler-flight-practice.js?v=188'),
  kepler: () => import('./l3/kepler-flight-practice.js?v=188'),
  escape_speed: () => import('./l3/kepler-flight-practice.js?v=188'),
  siphon: () => import('./l3/fluid-vessels-practice.js?v=123'),
  stokes_settling: () => import('./l3/fluid-vessels-practice.js?v=123'),
  metacentric: () => import('./l3/fluid-vessels-practice.js?v=123'),
  rc_lowpass: () => import('./l3/rc-scope-practice.js?v=113'),
  rc_highpass: () => import('./l3/rc-scope-practice.js?v=113'),
  rc_square: () => import('./l3/rc-scope-practice.js?v=113'),
  two_stage_rc: () => import('./l3/rc-scope-practice.js?v=113'),
  rc_meter_loading: () => import('./l3/rc-scope-practice.js?v=113'),
  relative_motion: () => import('./l3/motion-observatory-practice.js?v=124'),
  average_speed: () => import('./l3/motion-observatory-practice.js?v=124'),
  drag_fall: () => import('./l3/motion-observatory-practice.js?v=124'),
  collision_2d: () => import('./l3/impact-lab-practice.js?v=123'),
  newton_cradle: () => import('./l3/cradle-practice.js?v=166'),
  moving_wall: () => import('./l3/impact-lab-practice.js?v=123'),
  collision_spring: () => import('./l3/impact-lab-practice.js?v=123'),
  battery_series: () => import('./l3/power-board-practice.js?v=113'),
  battery_parallel: () => import('./l3/power-board-practice.js?v=113'),
  max_power: () => import('./l3/power-board-practice.js?v=113'),
  kirchhoff_loop: () => import('./l3/inline-network-practice.js?v=114'),
  two_meshes: () => import('./l3/inline-network-practice.js?v=114'),
  thevenin_norton: () => import('./l3/inline-network-practice.js?v=114'),
  resistor_ladder: () => import('./l3/inline-network-practice.js?v=114'),
  finite_double_slit: () => import('./l3/aperture-lab-practice.js?v=113'),
  resolving_power: () => import('./l3/aperture-lab-practice.js?v=113'),
  fiber_acceptance: () => import('./l3/aperture-lab-practice.js?v=113'),
  water_refraction: () => import('./l3/wave-field-practice.js?v=123'),
  interference: () => import('./l3/wave-field-practice.js?v=137'),
  standing: () => import('./l3/standing-practice.js?v=136'),
  loop_axis: () => import('./l3/field-geometry-practice.js?v=114'),
  helmholtz_coils: () => import('./l3/field-geometry-practice.js?v=114'),
  finite_solenoid: () => import('./l3/field-geometry-practice.js?v=114'),
  toroid: () => import('./l3/field-geometry-practice.js?v=114'),
  compass_coil: () => import('./l3/field-geometry-practice.js?v=114'),
  charged_ring: () => import('./l3/electric-field-scan-practice.js?v=115'),
  charged_rod: () => import('./l3/electric-field-scan-practice.js?v=115'),
  charged_disk: () => import('./l3/electric-field-scan-practice.js?v=115'),
  charged_solid_sphere: () => import('./l3/electric-field-scan-practice.js?v=115'),
  charged_plane: () => import('./l3/electric-field-scan-practice.js?v=115'),
  large_pendulum: () => import('./l3/pendulum-bench-practice.js?v=123'),
  physical_pendulum: () => import('./l3/pendulum-bench-practice.js?v=123'),
  torsion_pendulum: () => import('./l3/pendulum-bench-practice.js?v=123'),
  photoelasticity: () => import('./l3/field-optical-measurements-practice.js?v=123'),
  em_plane_wave: () => import('./l3/field-optical-measurements-practice.js?v=123'),
  poynting_energy: () => import('./l3/field-optical-measurements-practice.js?v=123'),
  emf_compensation: () => import('./l3/precision-circuit-practice.js?v=136'),
  kelvin_four_wire: () => import('./l3/precision-circuit-practice.js?v=136'),
  star_delta: () => import('./l3/precision-circuit-practice.js?v=136'),
  damped: () => import('./l3/oscillator-station-practice.js?v=123'),
  resonance: () => import('./l3/oscillator-station-practice.js?v=123'),
  spring_period: () => import('./l3/spring-lab-practice.js?v=169'),
  oscillator_energy: () => import('./l3/oscillator-station-practice.js?v=123'),
  phase_difference: () => import('./l3/oscillator-station-practice.js?v=123'),
  resonance_power: () => import('./l3/oscillator-station-practice.js?v=123'),
  rl_response: () => import('./l3/coil-response-practice.js?v=117'),
  lc_oscillator: () => import('./l3/coil-response-practice.js?v=117'),
  rlc_free: () => import('./l3/coil-response-practice.js?v=117'),
  inductor_energy: () => import('./l3/coil-response-practice.js?v=117'),
  potential_point: () => import('./l3/potential-bench-practice.js?v=117'),
  potential_pair: () => import('./l3/potential-bench-practice.js?v=117'),
  equipotential_map: () => import('./l3/potential-bench-practice.js?v=117'),
  three_charge_energy: () => import('./l3/potential-bench-practice.js?v=117'),
  electric_work_paths: () => import('./l3/potential-bench-practice.js?v=117'),
  elliptic_orbit: () => import('./l3/orbital-survey-practice.js?v=123'),
  binary_orbit: () => import('./l3/orbital-survey-practice.js?v=123'),
  hohmann: () => import('./l3/orbital-survey-practice.js?v=123'),
  tidal_gradient: () => import('./l3/orbital-survey-practice.js?v=123'),
  reflection_wave: () => import('./l3/propagation-practice.js?v=123'),
  dispersive_packet: () => import('./l3/propagation-practice.js?v=123'),
  transmission_reflection: () => import('./l3/propagation-practice.js?v=123'),
  elastic_modulus: () => import('./l3/wire-specimen-practice.js?v=118'),
  resistivity: () => import('./l3/wire-specimen-practice.js?v=118'),
  wire_stretch: () => import('./l3/wire-specimen-practice.js?v=118'),
  half_rectifier: () => import('./l3/diode-bench-practice.js?v=118'),
  bridge_rectifier: () => import('./l3/diode-bench-practice.js?v=118'),
  rectifier_filter: () => import('./l3/diode-bench-practice.js?v=118'),
  zener_regulator: () => import('./l3/diode-bench-practice.js?v=118'),
  work: () => import('./l3/force-rail-practice.js?v=123'),
  impulse: () => import('./l3/force-rail-practice.js?v=123'),
  table_hanging: () => import('./l3/force-rail-practice.js?v=123'),
  contact_carts: () => import('./l3/force-rail-practice.js?v=123'),
  standing_phase: () => import('./l3/wave-phenomena-practice.js?v=123'),
  wave_packet: () => import('./l3/wave-phenomena-practice.js?v=123'),
  mach_cone: () => import('./l3/wave-phenomena-practice.js?v=123'),
  kinetic: () => import('./l3/molecular-cell-practice.js?v=123'),
  maxwell_distribution: () => import('./l3/molecular-cell-practice.js?v=123'),
  two_level_boltzmann: () => import('./l3/molecular-cell-practice.js?v=123'),
  brownian_motion: () => import('./l3/molecular-cell-practice.js?v=123'),
  flyback_diode: () => import('./l3/electric-measurement-practice.js?v=119'),
  diode_model: () => import('./l3/electric-measurement-practice.js?v=119'),
  diode_clipper: () => import('./l3/electric-measurement-practice.js?v=119'),
  power_factor: () => import('./l3/electric-measurement-practice.js?v=119')
};
const practiceStyles = {
  laser_time:'precision',spectrometer:'precision',rutherford:'precision',surface_tension:'precision',reynolds:'precision',photoelectric:'precision',planck_led:'precision',torricelli:'precision',pressure:'precision',wire_field:'precision',
  bridge:'precision',
  pendulum:'pendulum-lab',
  lorentz:'force-table',velocity_selector:'force-table',mass_spectrometer:'force-table',cyclotron:'force-table',magnetic_helix:'force-table',

  skin_depth:'force-table',seebeck:'force-table',brayton_cycle:'force-table',

  decay:'force-table',binding_energy:'force-table',decay_chain:'force-table',alpha_recoil:'force-table',reaction_threshold:'force-table',gamma_attenuation:'force-table',poisson_counting:'force-table',

  coupled_pendulums:'mechanics-rig',u_tube_oscillation:'mechanics-rig',vibration_absorber:'mechanics-rig',base_isolation:'mechanics-rig',parametric_oscillation:'mechanics-rig',duffing:'mechanics-rig',van_der_pol:'mechanics-rig',

  magnetic:'force-table',induction:'precision',wire_pair:'force-table',ampere_loop:'force-table',hall_voltage:'force-table',sliding_rod:'force-table',magnetic_braking:'force-table',coil_entering_field:'force-table',mutual_induction:'force-table',faraday_disk:'force-table',

  ac:'ac-instruments',rlc_resonance:'ac-instruments',rlc_bandwidth:'ac-instruments',ac_capacitance_bridge:'ac-instruments',transformer:'ac-instruments',meter_loading:'ac-instruments',

  debroglie:'quantum-bench',hydrogen_lines:'quantum-bench',franck_hertz:'quantum-bench',compton_scattering:'quantum-bench',electron_bragg:'quantum-bench',quantum_box:'quantum-bench',radiation_pressure:'quantum-bench',

  connected_spheres:'force-table',conducting_shell:'force-table',coaxial_capacitor:'force-table',spherical_capacitor:'force-table',uniform_field:'force-table',dipole_torque:'force-table',electric_turning:'force-table',charge_quantization:'force-table',drift:'force-table',

  double_incline:'mechanics-rig',free_wedge:'mechanics-rig',ladder_balance:'mechanics-rig',beam_supports:'mechanics-rig',three_strings:'mechanics-rig',slide_tip:'mechanics-rig',accelerating_pendulum:'mechanics-rig',atwood_inertia:'mechanics-rig',

  atwood:'rigging',pulley:'pulley-lab',grating_resolution:'grating-resolution',
  vector_sum:'vector-sum',vector_components:'vector-components',torque_angle:'moment',lever:'balance-beam',
  wave_plate:'wave-plate',
  spring_series:'force-table',spring_parallel:'force-table',spring_energy:'force-table',
  gravitational_force:'gravity-balance',
  lens_power:'focal-rail',lenses_contact:'focal-rail',
  vertical_circle:'vertical-circle',
  open_pipe:'force-table',closed_pipe:'air-column',helmholtz:'force-table',
  rotational_inertia:'rotor-family',angular_accel:'rotor-family',rolling:'rotor-family',
  otto_cycle:'engine-cycle',diesel_cycle:'engine-cycle',stirling_regenerator:'engine-cycle',
  separated_lenses:'imaging-rail',magnifier:'imaging-rail',telescope:'imaging-rail',microscope:'imaging-rail',pinhole:'imaging-rail',
  string_speed:'force-table',string_resonance:'force-table',string_boundary:'force-table',bead_scattering:'force-table',string_power:'force-table',
  rolling_race:'rotation-demos',yoyo_drop:'rotation-demos',angular_momentum:'rotation-demos',
  layered_wall:'heat-transport',transient_heat_bar:'heat-transport',convection_radiation:'heat-transport',radiative_balance:'heat-transport',
  sound:'force-table',beat:'force-table',harmonic_timbre:'force-table',
  camera_defocus:'focus-optics',eye_correction:'focus-optics',spherical_aberration:'focus-optics',chromatic_lens:'focus-optics',
  sound_tdoa:'force-table',room_reverberation:'force-table',
  vapor_pressure:'pressure-cell',van_der_waals:'pressure-cell',
  gyroscope:'orbit-mechanics',rotating_planet:'orbit-mechanics',banked_turn:'orbit-mechanics',
  thin_film:'interference-ring',newton_rings:'interference-ring',airy_pattern:'interference-ring',
  capacitor_series:'force-table',capacitor_parallel:'force-table',charge_sharing:'force-table',
  capacitor_plate:'force-table',capacitor_force:'force-table',dielectric:'force-table',
  isolated_dielectric:'force-table',layered_dielectric:'force-table',
  michelson:'interferometer-lab',fabry_perot:'interferometer-lab',fringe_visibility:'interferometer-lab',
  orbit:'kepler-flight',kepler:'kepler-flight',escape_speed:'kepler-flight',
  siphon:'fluid-vessels',stokes_settling:'fluid-vessels',metacentric:'fluid-vessels',
  rc_lowpass:'force-table',rc_highpass:'force-table',rc_square:'force-table',
  two_stage_rc:'force-table',rc_meter_loading:'force-table',
  relative_motion:'motion-observatory',average_speed:'motion-observatory',drag_fall:'motion-observatory',
  collision_2d:'impact-lab',newton_cradle:'cradle',moving_wall:'impact-lab',collision_spring:'impact-lab',
  battery_series:'power-board',battery_parallel:'power-board',max_power:'power-board',
  kirchhoff_loop:'inline-network',two_meshes:'inline-network',thevenin_norton:'inline-network',resistor_ladder:'inline-network',
  finite_double_slit:'aperture-lab',resolving_power:'aperture-lab',fiber_acceptance:'aperture-lab',
  water_refraction:'wave-field',interference:'wave-field',
  loop_axis:'force-table',helmholtz_coils:'force-table',finite_solenoid:'force-table',toroid:'force-table',compass_coil:'force-table',
  charged_ring:'force-table',charged_rod:'force-table',charged_disk:'force-table',charged_solid_sphere:'force-table',charged_plane:'force-table',
  large_pendulum:'pendulum-bench',physical_pendulum:'pendulum-bench',torsion_pendulum:'pendulum-bench',
  photoelasticity:'field-optical-measurements',em_plane_wave:'field-optical-measurements',poynting_energy:'field-optical-measurements',
  emf_compensation:'precision-circuit',kelvin_four_wire:'precision-circuit',star_delta:'precision-circuit',
  damped:'force-table',resonance:'force-table',spring_period:'spring-lab',oscillator_energy:'force-table',
  phase_difference:'force-table',resonance_power:'force-table',
  rl_response:'coil-response',lc_oscillator:'coil-response',rlc_free:'coil-response',inductor_energy:'coil-response',
  potential_point:'force-table',potential_pair:'force-table',equipotential_map:'force-table',
  three_charge_energy:'force-table',electric_work_paths:'force-table',
  elliptic_orbit:'orbital-survey',binary_orbit:'orbital-survey',hohmann:'orbital-survey',tidal_gradient:'orbital-survey',
  reflection_wave:'propagation',dispersive_packet:'propagation',transmission_reflection:'propagation',
  elastic_modulus:'force-table',resistivity:'force-table',wire_stretch:'force-table',
  half_rectifier:'diode-bench',bridge_rectifier:'diode-bench',rectifier_filter:'diode-bench',zener_regulator:'diode-bench',
  work:'force-rail',impulse:'force-rail',table_hanging:'force-rail',contact_carts:'force-rail',
  standing_phase:'wave-phenomena',wave_packet:'wave-phenomena',mach_cone:'wave-phenomena',
  kinetic:'force-table',maxwell_distribution:'force-table',two_level_boltzmann:'force-table',brownian_motion:'force-table',
  flyback_diode:'electric-measurement',diode_model:'electric-measurement',diode_clipper:'electric-measurement',power_factor:'electric-measurement',
  wave:'travel-lab',gas:'ideal-gas',boyle:'boyle-lab',isobaric:'charles-lab',series:'resistors',parallel:'resistors',refraction:'snell',tir:'snell',
  solenoid:'precision',young:'precision',diffraction:'slit-optics',flux_angle:'flux-angle',
  polarization:'optical-instruments',mirror_rotation:'optical-instruments',doppler_source:'doppler-lab',doppler_observer:'doppler-lab',
  thermalexpansion:'thermal-bars',heattransfer:'thermal-bars',
  uniform:'rail',acceleration:'rail',newton:'newton-dynamics',incline:'incline-lab',sound_level:'sound-level',
  freefall:'newton-tube',horizontal:'horizontal',projectile:'hoops',calorimetry:'heat-lab',phasechange:'heat-lab',vaporization:'heat-lab',newton_cooling:'temperature-process',
  mirror:'image-optics',prism:'precision',hydraulic_press:'pascal',
  voltmeter_design:'galvanometer',ammeter_shunt:'galvanometer',
  inverse_square_light:'point-source',intensity_distance:'point-source',unbalanced_bridge:'bridge',firstlaw:'first-law',
  communicating:'communicating-vessels',voltage_divider:'divider',potentiometer:'divider',
  energy:'energy-skate',collision:'collision',ray_slab:'refraction-rail',apparent_depth:'refraction-rail',
  venturi:'precision',poiseuille:'pipe-flow',internalresistance:'real-source',capillary_rise:'capillary-rise',
  ballistic_pendulum:'pendulum-catcher'
};
const directEntryLabel = locale => locale === 'en-US' ? 'Adjust the model' : 'Tự điều chỉnh';
function focusDirectControl(){
 const range=$('#directRange');
 if(!range)return;
 range.scrollIntoView({behavior:prefs.motion?'smooth':'auto',block:'center'});
 (range.disabled?$('#dragKey'):range)?.focus({preventScroll:true});
}
function addDirectControlShortcut() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button primary';
  button.dataset.action = 'direct-setup';
  button.textContent = directEntryLabel(getLocale());
  $('.lab-header-actions')?.prepend(button);
}
function mountInvestigation(e){addDirectControlShortcut();inquiry=mountInquiry($('#inquiryWorkbook'),e,{locale:getLocale(),storage:visualStorage(),getParameters:()=>({...state}),getRows:()=>structuredClone(rows),onRecord:()=>record(),onShowData:()=>{$('[data-panel="data"]')?.click();}});}
function renderLab(e){inquiry?.destroy();inquiry=null;stopBanner();if(viewFailed&&active?.id!==e.id){viewFailed=false;viewer?.dispose();viewer=null;}selectedRow=-1;hoverInfo=null;mobileControls=false;touchInteraction=false;active=e;running=false;panel=mode==='measure'?'data':'discover';const stored=saved[e.id]||{};state={...initialState(e),...stored.state,t:stored.state?.t||0};clampState(e,state);config={...structuredClone(defaults),capMode:stored.mode==='discharge'?'discharge':'charge',...stored.config,switches:{...defaults.switches,...stored.config?.switches}};config.viewMode='3d';config.viewPlane=['front','top'].includes(stored.config?.viewPlane)?stored.config.viewPlane:coordinateProfile(e.id,state)?.plane||'front';config.paramWindows=revealParameterWindows(e,state,config.paramWindows);config.dragKey=config.dragKey||coreParams(e)[0]?.key;config.process=cleanProcess(e,state,config,config.process);pinned=null;rows=(Array.isArray(stored.rows)?stored.rows:[]).filter(r=>r&&Array.isArray(r.values)).map(r=>({...r,values:[...r.values,...Array(Math.max(0,e.headers.length-r.values.length)).fill(null)]}));prefs.recent=[e.id,...prefs.recent.filter(id=>id!==e.id)].slice(0,12);speed=1;document.title=e.shortTitle+' · Quanh Lab';$('#main').innerHTML=labMarkup(e,{prefs:{...prefs,visual:visualSettings},state,config,controls:renderControls(),panel,mode,experiments,staticMode:staticIds.has(e.id)},icon);if(e.id==='electric')$('#electricModeBar').innerHTML=electricModes.map((t,i)=>`<button data-electric-mode="${i}" class="${config.mode===i?'selected':''}" aria-pressed="${config.mode===i}">${t}</button>`).join('');mountInvestigation(e);renderPanel();refresh();applyLayout();if(visualSettings.mode==='classroom'&&mode!=='present')setLayout('present');updateSpeech(narrator.status());viewer?.view('iso');save();window.scrollTo(0,0);$('#lessonTitle')?.focus?.({preventScroll:true});enterSurface($('#main').firstElementChild);prepareLesson(e);}
function syncControls(){
 config.paramWindows=revealParameterWindows(active,state,config.paramWindows);
 if($('#dragKey'))$('#dragKey').value=config.dragKey||coreParams(active)[0]?.key;
 for(const p of active.params){const range=$(`[data-param="${p.key}"]`),num=$(`[data-number="${p.key}"]`),w=parameterWindow(active,p,state,config.paramWindows),hard=parameterLimits(active,p,state);
  if(range){range.setAttribute('min',w.min);range.setAttribute('max',w.max);range.min=w.min;range.max=w.max;range.value=state[p.key];range.setAttribute('aria-valuetext',parameterText(state[p.key],p.unit));}
  if(num){num.min=hard.min;num.max=hard.max;num.setAttribute('min',hard.min);num.setAttribute('max',hard.max);num.value=Number(state[p.key].toPrecision(12));}
  const bounds=$('#bounds-'+p.key);if(bounds)writeMarkup(bounds,`<span>${parameterText(w.min,p.unit)}</span><span>${parameterText(w.max,p.unit)}</span>`);
  for(const [attr,value]of [['min',w.min],['max',w.max]]){const input=$(`[data-window-${attr}="${p.key}"]`);if(input){input.value=value;input.min=hard.min;input.max=hard.max;}}
  $(`[data-parameter="${p.key}"]`)?.classList.toggle('is-selected',p.key===config.dragKey);
 }
}
function syncSpatialControls(){if(!active)return;const linked=linkedOscillator(),shell=$('.stage-shell'),linkButton=$('[data-shm-linked]');if(shell)shell.dataset.shmView=active.id==='oscillation'?(linked?'linked':'model'):'none';const visual=$('#visual'),circle=$('#shmCirclePanel');if(visual)visual.hidden=linked;if(circle)circle.hidden=!linked;for(const node of document.querySelectorAll('.stage-shell>.space-controls,.stage-viewport>.touch-interaction,.teaching-tools>[data-action=reset-camera]'))node.hidden=linked;if(linkButton){linkButton.setAttribute('aria-pressed',String(linked));linkButton.classList.toggle('selected',linked);}const profile=coordinateProfile(active.id,state);document.querySelectorAll('button[data-projection]').forEach(b=>{const on=!linkedOscillator()&&b.dataset.projection==='3d';b.setAttribute('aria-pressed',on);b.classList.toggle('selected',on);});const axes=$('[data-action=toggle-axes]');if(axes){axes.hidden=!profile;axes.setAttribute('aria-pressed',config.switches.axes!==false);axes.classList.toggle('selected',config.switches.axes!==false);axes.title=profile?.note||'';}const axisInput=$('[data-switch=axes]');if(axisInput)axisInput.checked=config.switches.axes!==false;const grid=$('[data-action=toggle-grid]');if(grid){grid.hidden=!hasCoordinateGrid(profile);grid.disabled=config.switches.axes===false;grid.setAttribute('aria-pressed',config.switches.grid!==false);}const gridInput=$('[data-switch=grid]');if(gridInput)gridInput.checked=config.switches.grid!==false;const legend=$('#coordinateLegend');if(legend){legend.hidden=!profile||config.switches.axes===false;legend.classList.toggle('sr-only',!!profile?.metric);legend.textContent=profile?.metric?'Trục có vạch chia · '+profile.axes.map(a=>a.key+' ('+a.unit+')').join(' · '):'Trục định hướng · không dùng để đọc số đo';}const caption=$('.viewport-caption');if(caption)caption.textContent='Kéo nền để xoay · Kéo điểm màu để điều chỉnh';const touch=$('[data-action=touch-interaction]');if(touch)touch.textContent=touchInteraction?'Dừng tương tác':'Bật tương tác 3D';$('.stage-shell')?.setAttribute('data-spatial-mode','3d');}
function refresh({scene=true}={}){if(!active)return;applyVisualAppearance($('.stage-shell'),visualSettings);syncVisualSettings(document,visualSettings);if(active.id==='electric'&&$('#graphOptions')?.dataset.electricMode!==String(config.mode??0))renderGraphOptions();syncSpatialControls();assistant?.refreshContext?.();updateMeasurementCount();if(selectedRow>=0&&!rowMatches(active,rows[selectedRow],state,config)){selectedRow=-1;renderRows();}if(!usableParams(active,config).some(p=>p.key===config.dragKey)){config.dragKey=coreParams(active)[0]?.key;syncControls();}let d=getData();const driven=isDriven(active),max=driven?1:duration(active,state,d);if(!driven)state.t=Math.min(state.t||0,max);d=getData();const domainValid=d?.domainValid!==false;setDomainNotice(d);if(!domainValid)running=false;const linked=linkedOscillator(),stage=linked?null:ensureViewer();if(stage&&scene&&domainValid){try{stage.mount($('#visual'));stage.update(active.id,state,d,sceneConfig());stage.setInteraction?.(!matchMedia('(pointer: coarse)').matches||touchInteraction);}catch(error){recoverRenderer(error);if(!viewFailed)return refresh();}}if(!linked)rendererNotice();else if($('#rendererNotice'))$('#rendererNotice').hidden=true;if(!linked&&!LabScene){$('#visual').innerHTML=sceneLoadingMarkup();}else if(!linked&&(viewFailed||!stage)){$('#visual').innerHTML=`<div class="render-fallback"><h3>Chưa bật được 3D</h3><p>Khung 3D đang bị gián đoạn. Bạn vẫn có thể điều chỉnh, xem đồ thị và ghi số liệu.</p><button class="button secondary" data-action="retry-3d">Thử lại</button></div>`;}renderMeters(meters[active.id],d);if(active.id==='oscillation'){const host=$('#shmCirclePanel');mountCircle(host,seekCircle,getLocale());updateCircle(host,state,d,getLocale());}updateObservation($('#conceptObservation'),domainValid?stage?.model?.group:null,active.id,getLocale(),{initialOpen:false});const t=$('#time'),progress=driven?(config.process?.position||0):(state.t||0);t.max=max;t.step=max/500;t.value=progress;t.disabled=!domainValid;t.setAttribute('aria-label',getLocale()==='en-US'?(driven?'Experiment progress':'Experiment time'):(driven?'Tiến trình thực hiện thí nghiệm':'Thời điểm thí nghiệm'));
$('#timeValue').textContent=driven?Math.round(progress*100)+'%':active.visualOnly?(getLocale()==='en-US'?'Slow illustration':'Minh họa chậm'):fmt(state.t,Math.min(6,Math.max(2,Math.ceil(-Math.log10(max/200)))))+' s';t.setAttribute('aria-valuetext',$('#timeValue').textContent);
const activityLabel=$('#activityLabel');if(activityLabel){activityLabel.hidden=!driven;activityLabel.textContent=driven?'Quy trình tự động · '+(active.params.find(p=>p.key===(config.process?.key||config.dragKey))?.label||'Thực hiện khảo sát'):'';activityLabel.title='Thí nghiệm được dẫn động theo một quy trình điều khiển; thanh tiến trình không phải trục thời gian của chuyển động tự do.';}
$('#play').hidden=false;$('#play').setAttribute('aria-pressed',running);writeMarkup($('#play'),icon(running?'pause':'play')+(running?'Tạm dừng':active.visualOnly?'Phát tia':atEnd(progress,max)?'Chạy lại':'Chạy'));
document.querySelectorAll('button[data-electric-mode]').forEach(b=>{const on=+b.dataset.electricMode===config.mode;b.classList.toggle('selected',on);b.setAttribute('aria-pressed',on)});const status=$('#runStatus');if(status){const text=!domainValid?'Ngoài miền mô hình':viewFailed?'3D bị gián đoạn':running?'Đang chạy':atEnd(progress,max)?'Đã kết thúc':progress>0?'Tạm dừng':'Sẵn sàng';if(status.textContent!==text)status.textContent=text;status.dataset.running=String(running);status.parentElement.dataset.status=!domainValid?'invalid':viewFailed?'error':running?'running':atEnd(progress,max)?'finished':progress>0?'paused':'ready';}const selection=$('#selectedState');if(selection){selection.hidden=selectedRow<0;selection.textContent=selectedRow>=0?`Đang đối chiếu lần ${selectedRow+1} · mô hình, đồ thị và bảng số liệu cùng một trạng thái`:'';}if(hoverInfo)sceneHover(hoverInfo);renderDirect(d);renderComparison(d);if(panel==='data')renderGraph();if(active.id==='sound')tone.update(state.f,state.a);}
function syncDirectRange(){
 const p=usableParams(active,config).find(p=>p.key===config.dragKey);
 const range=$('#directRange');
 if(!p||!range)return;
 const bounds=parameterWindow(active,p,state,config.paramWindows);
 const value=fmt(state[p.key],p.digits)+(p.unit?' '+p.unit:'');
 const label=getLocale()==='en-US'?`Adjust directly: ${translateShort(p.label)}`:`Điều chỉnh trực tiếp: ${p.label}`;
 const hint=getLocale()==='en-US'?'Observe the model and record readings to compare setups.':'Quan sát mô hình và ghi điểm để so sánh các thiết lập.';
 for(const [attribute,setting] of Object.entries({min:bounds.min,max:bounds.max,step:p.step,'aria-valuetext':value})){
  if(range.getAttribute(attribute)!==String(setting))range.setAttribute(attribute,setting);
 }
 if(Number(range.value)!==state[p.key])range.value=state[p.key];
 range.disabled=bounds.max<=bounds.min;
 const output=$('#directValue'),name=$('#directRangeLabel'),instructions=$('#directRangeHint');
 if(output.textContent!==value)output.textContent=value;
 if(name.textContent!==label)name.textContent=label;
 if(instructions.textContent!==hint)instructions.textContent=hint;
}
function renderDirect(d){if(active.id==='electric')writeMarkup($('#dragKey'),usableParams(active,config).map(p=>`<option value="${p.key}" ${p.key===config.dragKey?'selected':''}>${p.label}</option>`).join(''));syncDirectRange();let status=d?.domainValid===false?d.domainMessage:'';if(['lens','mirror'].includes(active.id)&&d?.infinite)status='Vật ở tiêu điểm · Ảnh ở vô cực';if(['refraction','tir'].includes(active.id)&&d?.tir)status='Phản xạ toàn phần · Không có tia khúc xạ';if(active.id==='friction'&&d?.acc===0)status='Lực kéo chưa vượt ngưỡng ma sát';if(active.id==='lorentz'&&state.charge===0)status='Không tích điện · Chuyển động thẳng';if(active.id==='grating'&&d.allowed===0)status='Bậc nhiễu xạ này không tồn tại với thiết lập đã chọn';if(active.id==='lenses_contact'&&d.focal===null)status='Độ tụ hệ bằng 0 · Không có tiêu điểm hữu hạn';if(active.id==='photoelectric'&&d.emitted===0)status='Photon chưa đủ năng lượng · Không có electron phát ra';if(active.id==='vertical_circle'&&d.taut===0)status='Dây chùng · Không thể duy trì quỹ đạo tròn ở đỉnh';if(!status&&active.expanded){if(active.id==='zener_regulator'&&d.regulated===0)status=d.power>500?'Vượt công suất Zener giả định · không dùng nghiệm ổn áp':'Dòng tải vượt khả năng cấp · Zener chưa ở miền ổn áp';if(active.id==='gyroscope'&&d.ratio>.1)status='Ngoài miền tiến động chậm · không xuất nghiệm khi Ω/ω > 0,1';if(active.id==='stokes_settling'&&d.reynolds>.1)status='Ngoài miền Stokes · Reynolds thử > 0,1; giảm bán kính bi hoặc tăng độ nhớt';if(active.id==='fabry_perot'&&d.finesse===null)status='Cực tiểu truyền còn lớn hơn nửa cực đại · chưa xác định độ tinh tế theo FWHM';if(active.id==='van_der_waals'&&d.stable===0)status='Nhánh đồng nhất không bền cơ học · chưa mô phỏng cân bằng hai pha';if(active.id==='skin_depth'&&d.thin===0)status='δ chưa nhỏ so với bán kính dây · không dùng gần đúng điện trở lớp mỏng';if(active.id==='rlc_free')status=['Dao động tắt dần','Tắt dần tới hạn','Quá tắt dần'][d.regime];if(active.id==='hydrogen_lines'&&d.allowed===0)status='Không phải chuyển mức phát xạ · cần mức đầu cao hơn mức cuối';if(active.id==='electron_bragg'&&d.allowed===0)status='Bậc này không có góc Bragg thực · nλ lớn hơn 2d';if(active.id==='separated_lenses'&&d.image===null)status='Ảnh cuối ở vô cực · không có vị trí ảnh hữu hạn';if(active.id==='water_refraction'&&d.allowed===0)status='Không có góc truyền thực trong xấp xỉ nước nông này';if(active.id==='reaction_threshold'&&d.allowed===0)status='Năng lượng tới chưa đủ ngưỡng phản ứng trong mô hình';}if(!status){const missing=meters[active.id].filter(m=>{const v=meterValue(d,state,m);return v===null||!Number.isFinite(v);});if(missing.length)status=active.id==='electric'&&!d?'Điểm đo quá gần nguồn điện tích · hãy tăng khoảng cách ít nhất 1,2 cm':missing.map(m=>m.label).join(', ')+': không xác định trong thiết lập này. Xem điều kiện mô hình.';} $('#modelStatus').textContent=status;$('#modelStatus').hidden=!status;}
function meterValue(d,s,m){return d?(Object.hasOwn(d,m.key)?d[m.key]:s[m.key]):null;}
function renderComparison(d){const el=$('#comparison');if(!el)return;if(!pinned){el.innerHTML='';return}const a=evaluate(active.id,pinned.state,pinned.config);el.innerHTML=`<div class="comparison-card"><div class="comparison-heading"><b>A đã lưu ↔ B hiện tại</b><div><button data-action="restore-pin">Về A</button><button data-action="swap-pin">Đổi A/B</button><button data-action="clear-pin" aria-label="Đóng so sánh">×</button></div></div><div class="comparison-values">${meters[active.id].map(m=>{const x=meterValue(a,pinned.state,m),y=meterValue(d,state,m),delta=x===null||y===null?null:(y-x)*m.scale,unit=active.id==='electric'&&['magnitude','z'].includes(m.key)?d?.unit:m.unit;return `<div><span>${m.label}</span><strong>${fmt(x===null?NaN:x*m.scale,m.digits)} → ${fmt(y===null?NaN:y*m.scale,m.digits)} <small>${unit}</small></strong><small>Δ ${delta===null?'—':(delta>0?'+':'')+fmt(delta,m.digits)}</small></div>`}).join('')}</div></div>`;}
function numericColumns(){const plotted=rows.filter(r=>rowInGraphMode(active,r,config));return active.headers.map((h,i)=>({h:graphColumnLabel(active,i,config),i})).filter(({i})=>active.id==='electric'?[1,2,3,4,5,6,8,9,10,11,12,13,14,15,16].includes(i)&&(!plotted.length||plotted.some(r=>typeof r.values[i]==='number')):!plotted.length||plotted.some(r=>typeof r.values[i]==='number'));}
function renderPanel(){if(panel==='discover'){$('#panel').innerHTML=discoveryMarkup(active,prefs,saved[active.id]);}else if(panel==='data'){$('#panel').innerHTML=`<div class="data-layout"><details class="chart-card" id="chartPanel" ${prefs.layout.chartCollapsed?'':'open'}><summary>Đồ thị</summary><div class="chart-content"><div class="panel-heading"><h2>Quan hệ đại lượng</h2><button data-action="sweep">Quét tham số</button><button data-action="toggle-plot-grid" class="plot-grid-toggle" aria-pressed="${config.plotGrid!==false}" title="Bật hoặc tắt lưới đồ thị">▦ Lưới</button><select id="graphMode" aria-label="Loại đồ thị"><option value="model" ${config.graphMode!=='measured'?'selected':''}>Mô hình</option><option value="measured" ${config.graphMode==='measured'?'selected':''}>Trạng thái đã ghi</option></select></div><div id="graphOptions"></div><div id="graph" tabindex="0" role="group" aria-label="Đồ thị tương tác" title="Chọn một điểm trên đồ thị để khảo sát hoặc đối chiếu trạng thái đã ghi"></div><div class="resize-handle height-resizer" role="separator" tabindex="0" data-resize="chartHeight" aria-orientation="horizontal" aria-label="Chiều cao đồ thị"></div><div id="legend" class="legend"></div><div id="fitResult" class="fit-result"></div></div></details><div class="resize-handle data-resizer" role="separator" tabindex="0" data-resize="dockWidth" aria-orientation="vertical" aria-label="Độ rộng bảng số liệu"> </div><details class="table-card" id="tablePanel" ${prefs.layout.tableCollapsed?'':'open'}><summary>Bảng trạng thái <span id="rowCount">${rows.length}</span></summary><div class="panel-heading"><span>Dữ liệu mô phỏng</span><button class="quiet-button" data-action="csv">CSV ↓</button></div><div class="table-scroll" role="region" tabindex="0" aria-label="Vùng cuộn bảng số liệu"><table><caption class="sr-only">Các trạng thái đã ghi của ${esc(active.shortTitle)}</caption><thead><tr><th scope="col">Lần</th>${active.headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody id="rows"></tbody></table><div id="emptyData" class="empty-data">Nhấn Ghi điểm để lưu số liệu đang quan sát.</div></div><div class="resize-handle height-resizer" role="separator" tabindex="0" data-resize="tableHeight" aria-orientation="horizontal" aria-label="Chiều cao bảng đo"></div><div class="table-actions"><button data-action="export-session">Tải phiên ↓</button><button data-action="import-session">Mở phiên ↑</button><button data-action="undo">Bỏ dòng cuối</button><button data-action="clear">Xóa bảng</button></div></details></div>`;renderRows();renderGraphOptions();renderGraph();}else if(panel==='tasks'){$('#panel').innerHTML=`<section class="task-panel"><div><h2>Từ dữ liệu đến kết luận</h2><ol>${(active.lesson?[active.lesson.investigation,active.lesson.question,'Nêu kết luận dựa vào số liệu, điều kiện giữ cố định và giới hạn của mô hình.']:active.tasks).map(t=>`<li>${esc(t)}</li>`).join('')}</ol></div><div><label for="notes">Nhận xét của bạn</label><textarea id="notes" data-notes-for="${active.id}" placeholder="Dự đoán · Bằng chứng · Kết luận">${esc(saved[active.id]?.notes||'')}</textarea><button class="quiet-button" data-action="notes">Tải ghi chép ↓</button></div></section>`;$('#notes').value=saved[active.id]?.notes||'';}else if(panel==='theory'){$('#panel').innerHTML=`<section class="formula-panel lesson-panel">${lessonGuideMarkup(active)}<button class="quiet-button" data-action="speak-intro">${icon('voice')}Nghe thuyết minh mô hình</button></section>`;}else{$('#panel').innerHTML=`<div class="source-cards">${(active.lesson?.sources||sources[active.id]||[]).map(r=>`<a href="${r.url}" target="_blank" rel="noopener noreferrer"><span>${r.publisher}</span><h3>${r.title} ↗</h3><p>${esc(r.kind)}</p>${r.note?`<span class="source-scope">${esc(r.note)}</span>`:''}</a>`).join('')}</div><p class="source-note">Số liệu được tính từ mô hình. Các giả định nằm trong tab Mô hình.</p>`;}enterSurface($('#panel').firstElementChild);}
function renderGraphOptions(){const el=$('#graphOptions');if(!el)return;el.dataset.electricMode=String(config.mode??0);if(config.graphMode==='measured'){const cols=numericColumns();config.graphX=cols.some(q=>q.i===+config.graphX)?+config.graphX:(cols[0]?.i??0);config.graphY=cols.some(q=>q.i===+config.graphY)?+config.graphY:(cols[1]?.i??1);const select=(key,label)=>`<label>${label}<select id="${key}">${cols.map(q=>`<option value="${q.i}" ${config[key]===q.i?'selected':''}>${q.h}</option>`).join('')}</select></label>`;el.innerHTML=`<div class="axis-controls">${select('graphX','Trục x')}${select('graphY','Trục y')}<label class="check"><input id="fitLine" type="checkbox" ${config.fitLine?'checked':''}>Khớp mô hình</label><div class="fit-controls" ${config.fitLine?'':'hidden'}><label for="fitModel">Dạng quan hệ</label><select id="fitModel" aria-label="Dạng quan hệ khớp dữ liệu">${fitModels.map(m=>`<option value="${m.key}" ${(config.fitModel||'linear')===m.key?'selected':''}>${m.label}</option>`).join('')}</select></div></div>`;}else el.innerHTML=active.id==='gas'?`<select id="gasAxis" aria-label="Trục đồ thị"><option value="tK" ${config.gasAxis==='tK'?'selected':''}>p theo T</option><option value="v" ${config.gasAxis==='v'?'selected':''}>p theo V</option></select>`:'';}
function renderRows(){
 updateMeasurementCount();if(!$('#rows'))return;
 $('#rows').innerHTML=rows.map((r,i)=>{const canRestore=restorableRow(active,r);return `<tr class="${i===selectedRow?'selected-row':''}" aria-selected="${i===selectedRow}"><td class="row-index"><button data-row="${i}" ${canRestore?'':'disabled'} aria-label="${canRestore?'Xem lại lần '+(i+1):'Lần '+(i+1)+' thiếu thiết lập gốc; chỉ xem số liệu'}" title="${canRestore?'Khôi phục trạng thái đã ghi':'Không đủ thiết lập để khôi phục mô hình'}">${i+1}${canRestore?'<span aria-hidden="true">↗</span>':''}</button></td>${r.values.map(v=>`<td>${v===null?'—':typeof v==='number'?fmt(v,Math.abs(v)<.1?4:3):esc(v)}</td>`).join('')}</tr>`}).join('');
 $('#rowCount').textContent=rows.length;$('#emptyData').hidden=!!rows.length;
 $('#emptyData').innerHTML=deletedRows?.id===active.id?`Đã xóa ${deletedRows.rows.length} dòng đo. <button class="button secondary" data-action="restore-data">Khôi phục bảng vừa xóa</button>`:'<span>Chưa có số liệu.</span> Ghi một trạng thái để bắt đầu đối chiếu.<button class="button secondary" data-action="record">＋ Ghi điểm đầu tiên</button>';
 for(const action of ['csv','clear','undo'])for(const b of document.querySelectorAll('[data-action="'+action+'"]'))b.disabled=!rows.length;
}

function renderGraph(){if(!$('#graph')||!active)return;const g=config.graphMode==='measured'?tableGraph(active,rows,config.graphX??0,config.graphY??1,config.fitLine?(config.fitModel||'linear'):false,config):graphFor(active,state,getData(),config,rows);if(pinned&&config.graphMode!=='measured'){const a=graphFor(active,pinned.state,evaluate(active.id,pinned.state,pinned.config),pinned.config,[]);g.series.push(...a.series.map(q=>({...q,label:'A · '+q.label,color:'#ab6588',dashed:true})));g.ymin=Math.min(g.ymin,a.ymin);g.ymax=Math.max(g.ymax,a.ymax);g.xmin=Math.min(g.xmin,a.xmin);g.xmax=Math.max(g.xmax,a.xmax);}if($('#fitResult')){writeMarkup($('#fitResult'),config.graphMode==='measured'&&config.fitLine?auditConditions()+(g.fitBlockedReason?fitConditionsNotice(g):fitSummary(g.regression)):'');}const graphHost=$('#graph'),graphData=getData();if(renderGraphFeedback({host:graphHost,graph:getLocale()==='en-US'?{...g,xLabel:translateShort(g.xLabel),yLabel:translateShort(g.yLabel)}:g,rows,measured:config.graphMode==='measured',locale:getLocale(),selectedRow,valid:!!graphData&&graphData.domainValid!==false,format:value=>fmt(value,4)})){graphLayout=null;if($('#legend'))$('#legend').hidden=true;return;}if($('#legend'))$('#legend').hidden=false;const {w,h,m,pw,ph,xx,yy,markup:grid}=plotGrid(g,$('#graph').clientWidth||560,$('#graph').clientHeight||360,config.plotGrid!==false);graphLayout=config.graphMode==='measured'?null:{g,w,h,m,pw,ph,key:graphParameter(active,config)};const host=$('#graph'),signature=JSON.stringify([g.series,g.points,g.pointRows,g.xmin,g.xmax,g.ymin,g.ymax,g.xLabel,g.yLabel,g.excludedModes,w,h,m,selectedRow,config.plotGrid]);
if(host.quanhPlot===signature&&host.querySelector('svg')){const points=host.querySelectorAll('.current-point');if(points.length===g.current.length){g.current.forEach(([x,y],i)=>{points[i].setAttribute('cx',xx(x));points[i].setAttribute('cy',yy(y));});return;}}
host.quanhPlot=signature;
const zeroAxes=(g.xmin<0&&g.xmax>0?`<path d="M${xx(0)} ${m.t}v${ph}"/>`:'')+(g.ymin<0&&g.ymax>0?`<path d="M${m.l} ${yy(0)}h${pw}"/>`:'');$('#graph').innerHTML=`<svg viewBox="0 0 ${w} ${h}" aria-label="${g.yLabel} theo ${g.xLabel}"><defs><clipPath id="plotClip"><rect x="${m.l}" y="${m.t}" width="${pw}" height="${ph}"/></clipPath></defs>${grid}<g class="plot-zero-axes" stroke="#516980" stroke-width="1.4" stroke-dasharray="5 3" fill="none">${zeroAxes}</g><path d="M${m.l} ${m.t}v${ph}h${pw}" stroke="#8298af" fill="none"/><g clip-path="url(#plotClip)">${g.series.map(s=>s.discrete?s.data.filter(p=>p.every(Number.isFinite)).map(([x,y])=>`<circle cx="${xx(x)}" cy="${yy(y)}" r="4" fill="${s.color}"/>`).join(''):segments(s.data).map(part=>`<polyline points="${part.map(([x,y])=>xx(x)+','+yy(y)).join(' ')}" stroke="${s.color}" fill="none" stroke-width="3" ${s.dashed?'stroke-dasharray="7 5"':''}/>`).join('')).join('')}${g.points.map(([x,y],i)=>{const row=g.pointRows?.[i],selected=row===selectedRow,can=restorableRow(active,rows[row]);return `<circle data-graph-row="${row}" class="recorded-point ${selected?'selected-point':''}" role="button" tabindex="0" aria-label="Lần ${row+1}: ${fmt(x)}, ${fmt(y)}. ${can?'Xem lại trạng thái':'Thiếu thiết lập gốc'}" aria-pressed="${selected}" cx="${xx(x)}" cy="${yy(y)}" r="${selected?8:6}" fill="${selected?'#247b65':'#a5632c'}" stroke="white" stroke-width="2"><title>Lần ${row+1} · ${can?'Chọn để đối chiếu':'Chỉ có số liệu'}</title></circle>`;}).join('')}${g.current.map(([x,y])=>`<circle cx="${xx(x)}" cy="${yy(y)}" class="current-point" pointer-events="none" r="4" fill="#3577dd" stroke="white" stroke-width="2"/>`).join('')}</g></svg>`;writeMarkup($('#legend'),g.series.map(s=>`<span><i style="background:${s.color}"></i>${s.label}</span>`).join('')+'<span><i style="background:#ef9956"></i>Trạng thái đã ghi</span>'+(g.excludedModes?`<span>${g.excludedModes} dòng khác chế độ hoặc chưa rõ đơn vị không đưa vào đồ thị; bảng gốc được giữ.</span>`:''));}
function download(content,name,type){const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1200);}
function record(){const d=getData();if(d?.domainValid===false){toast(d.domainMessage);return;}if(!d){toast('Đưa điểm đo ra xa nguồn ít nhất 1,2 cm.');return}if(rows.length>=500){toast('Đã có 500 dòng. Tải phiên hoặc CSV rồi tạo bảng mới.');return}rows.push({recordedAt:new Date().toISOString(),values:tableValues(active.id,state,d,config),s:{...state},d:structuredClone(d),c:structuredClone(config)});save();updateMeasurementCount();if(panel==='data'){renderRows();renderGraph();}toast(`Đã ghi lần ${rows.length}`);if(mode==='explore'){prefs.layout.dockCollapsed=false;mode='measure';panel='data';document.querySelectorAll('[data-mode]').forEach(v=>{const on=v.dataset.mode===mode;v.classList.toggle('selected',on);v.setAttribute('aria-pressed',on)});document.querySelectorAll('[data-panel]').forEach(v=>{const on=v.dataset.panel===panel;v.classList.toggle('selected',on);v.setAttribute('aria-pressed',on)});renderPanel();applyLayout();}}
function fitConditionsNotice(g){const en=getLocale()==='en-US';if(g.fitBlockedReason==='empty')return '<p class="analysis-notice">'+(en?'Record measurements before fitting a relationship.':'Ghi số liệu trước khi khớp quan hệ.')+'</p>';return '<p class="analysis-notice" role="status">'+(g.fitBlockedReason==='mixed-conditions'?(en?'Recorded points have different controlled conditions ('+g.conditionGroups+' groups). No combined regression is calculated. Start a new table or export these data before a new investigation.':'Các điểm có điều kiện kiểm soát khác nhau ('+g.conditionGroups+' nhóm). Không tính hồi quy chung. Tạo bảng mới hoặc xuất dữ liệu này trước lượt khảo sát mới.'):(en?'Original controlled conditions are missing from these rows. Points remain visible, but a combined regression cannot be verified.':'Một số dòng thiếu điều kiện gốc. Các điểm vẫn hiển thị; chưa đủ dữ kiện để xác minh hồi quy chung.'))+'</p>';}
function auditConditions(){const plotted=rows.filter(r=>rowInGraphMode(active,r,config));if(plotted.length<2)return '';const changing=active.params.filter(p=>tableColumnFor(active,p.key)!==config.graphX&&plotted.some(r=>r.s&&r.s[p.key]!==plotted[0].s?.[p.key])).map(p=>p.label);if(plotted.some(r=>r.c&&['mode','capMode'].some(k=>r.c[k]!==plotted[0].c?.[k])))changing.push('Chế độ mô hình');return changing.length?`<p class="analysis-notice">Tập số liệu đổi thêm: ${changing.map(esc).join(', ')}. Hãy cân nhắc các biến này khi diễn giải phép khớp.</p>`:'';}
function exportReport(){save();const priorPanel=panel;if(panel!=='data'){panel='data';renderPanel();}const audit=$('.analysis-notice')?.textContent||'';const fit=config.graphMode==='measured'&&config.fitLine?tableGraph(active,rows,config.graphX??0,config.graphY??1,config.fitModel||'linear',config).regression:null;const graph=$('#graph svg')?.outerHTML||'';const html=reportMarkup({experiment:active,state,rows,config,fit,audit,notes:saved[active.id]?.notes||'',graph,sources:sources[active.id]||[],date:new Date().toLocaleString('vi-VN')});if(priorPanel!=='data'){panel=priorPanel;renderPanel();}download(html,active.id+'-bao-cao.html','text/html;charset=utf-8');toast('Đã tạo báo cáo. Mở tệp đã lưu để xem, in hoặc lưu PDF.');}
function exportCSV(){if(!rows.length){toast('Ghi ít nhất một dòng số liệu.');return}const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const csv=[['Lần',...active.headers],...rows.map((r,i)=>[i+1,...r.values])].map(r=>r.map(cell).join(',')).join('\r\n');download('\ufeff'+csv,active.id+'-so-lieu.csv','text/csv;charset=utf-8');}
function stopTone(){tone.stop();const b=$('#toneButton');if(b)b.textContent='♪ Nghe âm';}
function speak(text,clips=[]){stopTone();if(getLocale()==='en-US'){const original=String(text);if(original.startsWith('Xin chào.'))text='Welcome to Quanh Lab. Change the parameters, observe the simulation, and explain the results using measurements. A voltage of six volts across ten ohms produces a current of zero point six amperes.';else if(active&&meters[active.id]?.some(m=>original.startsWith(m.label+':')))text=englishReadouts(getData());else if(active?.tasks?.some(task=>original.startsWith(task)))text='For '+englishTitle(active.id)+', make a prediction, change one variable, record the readings, and explain your conclusion with evidence.';else text=englishIntroduction();clips=[];}const result=narrator.speak(text,clips);if(!result.ok)toast(result.reason);}
function englishIntroduction(){return active?englishIntro(active):'Choose an interactive experiment. Change the parameters, observe the simulation, and record your results.';}
function englishReadouts(d){return meters[active.id].map((m,i)=>{const value=meterValue(d,state,m);const unit=active.id==='electric'&&['magnitude','z'].includes(m.key)?d.unit:m.unit;const label=translateShort(m.label);return (label===m.label?'Reading '+(i+1):label)+': '+(value===null?'undefined':Number((value*m.scale).toFixed(Math.min(6,m.digits||2))).toLocaleString('en-US'))+' '+unit+'.';}).join(' ');}
function openDialog(title,content){const dialog=$('#dialog');if(!dialog.open)dialogReturn=document.activeElement;$('#dialogTitle').textContent=title;$('#dialogBody').innerHTML=content;if(!dialog.open)dialog.showModal();}
function restoreDialogFocus(){const target=dialogReturn?.isConnected?dialogReturn:$('#lessonTitle')||$('#search')||$('#main');target?.focus?.({preventScroll:true});dialogReturn=null;}
function settings(voiceOnly=false){narrator.refresh();openDialog(voiceOnly?'Giọng đọc tiếng Việt':'Cài đặt',`${voiceOnly?'':`<label class="setting">Hiệu ứng giao diện<input type="checkbox" id="motion" ${prefs.motion?'checked':''}></label><label class="setting">Chất lượng 3D<select id="quality"><option value="high" ${prefs.quality==='high'?'selected':''}>Cao · bóng đổ mịn</option><option value="low" ${prefs.quality==='low'?'selected':''}>Nhẹ · tiết kiệm máy</option></select></label><label class="setting">Cỡ chữ<select id="textSize"><option value="1" ${+prefs.textSize===1?'selected':''}>Lớn</option><option value="1.15" ${+prefs.textSize===1.15?'selected':''}>Rất lớn</option></select></label>`}<label class="setting">Giọng tiếng Việt<select id="voiceName"></select></label><label class="setting">Tốc độ đọc<select id="voiceRate">${[.8,.9,.95,1,1.1,1.2].map(v=>`<option value="${v}" ${+prefs.rate===v?'selected':''}>${String(v).replace('.',',')}×</option>`).join('')}</select></label><p class="setting-note" id="voiceAvailability"></p><div class="voice-test"><button class="button secondary" data-action="voice-preview">▶ Nghe thử</button><button data-action="refresh-voices">↻ Làm mới giọng</button><button data-action="speech-stop">Dừng đọc</button></div><button class="button primary" data-action="close-dialog">Xong</button>`);updateVoiceChoices(narrator.status());}
let level3Workspace=null,level3Generation=0,level3PendingActivity=null,practicePendingId=null,refreshInteractiveHeading=null;
const practiceSheets = new Map();
// Only the classroom benches share this layout. Other lessons keep their own notebook tools.
const classroomBenches = new Set(['laser_time','spectrometer','rutherford','surface_tension','reynolds','photoelectric','planck_led','torricelli','pressure','wire_field','bridge','induction','solenoid','young','prism','banked_turn','hydraulic_press','lever','torque_angle','vector_sum','vector_components','circular','pulley','incline','spring_period','pendulum','newton_cradle','collision','gas','capacitor','closed_pipe','doppler_source','doppler_observer','wave','ohm','hooke','energy','oscillation','standing','uniform','acceleration',
  'venturi','interference','electric','projectile','horizontal','freefall','newton','calorimetry','phasechange','vaporization','boyle','isobaric','vertical_circle','gravitational_force']);
function installPracticeStyle(name) {
  const id = 'practice-style-' + name;
  if (practiceSheets.has(id)) return practiceSheets.get(id);
  const sheet = document.createElement('link');
  sheet.id = id;
  sheet.rel = 'stylesheet';
  sheet.href = 'l3/' + name + '.css?v=' + (name==='precision-practice' ? 194 : name==='hooke-practice' ? 192 : name==='gravity-balance-practice' ? 187 : name==='kepler-flight-practice' ? 189 : name==='pascal-practice' ? 181 : name==='balance-beam-practice' ? 180 : name==='moment-practice' ? 179 : name==='vector-sum-practice' ? 178 : name==='vector-components-practice' ? 176 : name==='circular-practice' ? 175 : name==='pulley-lab-practice' ? 171 : name==='incline-lab-practice' ? 170 : name==='spring-lab-practice' ? 169 : name==='pendulum-lab-practice' ? 167 : ['collision-practice','cradle-practice'].includes(name) ? 166 : name==='ideal-gas-practice' ? 161 : name==='capacitor-practice' ? 159 : name==='air-column-practice' ? 156 : name==='doppler-lab-practice' ? 155 : name==='travel-lab-practice' ? 153 : name==='charles-lab-practice' ? 152 : name==='boyle-lab-practice' ? 151 : name==='heat-lab-practice' ? 150 : name==='newton-dynamics-practice' ? 148 : name==='newton-tube-practice' ? 146 : ['bench-layout','orbit-mechanics-practice'].includes(name) ? 184 : ['rail-practice','standing-practice','ohm-practice','precision-circuit-practice'].includes(name) ? 136 : name==='horizontal-practice' ? 144 : name==='hoops-practice' ? 143 : name==='electric-projector' ? 140 : name==='electric-practice' ? 139 : name==='wave-field-practice' ? 137 : ['oscillation-practice','energy-skate-practice'].includes(name) ? 133 : 124);
  // Load both sheets before measuring a bench or rasterising any labels.
  // A failed stylesheet must not prevent access to the saved worksheet.
  const ready = new Promise(resolve => {
    sheet.onload = () => resolve();
    sheet.onerror = () => {practiceSheets.delete(id);sheet.remove();resolve();};
  });
  practiceSheets.set(id,ready);
  document.head.append(sheet);
  return ready;
}
function legacyLabSession(id) {
  const previous = saved[id];
  if (!previous?.state) return null;
  return {schema:'thpt.session.v1',id,state:previous.state,config:previous.config,rows:previous.rows||[],
    notes:previous.notes||'',prediction:previous.prediction||'',progress:prefs.progress?.[id]||[false,false,false]};
}
function legacyLinkedLabSession(experiment, encodedSetup) {
  if (!encodedSetup || encodedSetup.length >= 10000) return null;
  try {
    const shared = JSON.parse(encodedSetup);
    if (!shared?.state || typeof shared.state !== 'object' || Array.isArray(shared.state)) return null;
    const initial = initialState(experiment);
    for (const {key} of experiment.params) {
      const value = Object.hasOwn(shared.state,key) ? shared.state[key] : undefined;
      if (typeof value === 'number' && Number.isFinite(value)) initial[key] = value;
    }
    const legacyConfig = structuredClone(defaults);
    if ([0,1,2,3].includes(shared.mode)) legacyConfig.mode = shared.mode;
    if (shared.capMode === 'discharge') legacyConfig.capMode = 'discharge';
    return {schema:'thpt.session.v1',id:experiment.id,state:clampState(experiment,initial),config:legacyConfig,
      rows:[],notes:'',prediction:'',progress:[false,false,false]};
  } catch {
    return null;
  }
}
function rememberPractice(id) {
  prefs.recent = [id, ...prefs.recent.filter(recent => recent !== id)].slice(0, 12);
  save();
}
function openPractice(id, generation, encodedSetup, measurement) {
  practicePendingId = id;
  const main = $('#main');
  const experiment = experiments.find(item => item.id === id);
  const theme = themeFor(experiment);
  let model;
  // Preserve earlier investigations and their own notebook keys.
  const doppler=id==='doppler_source'||id==='doppler_observer';
  const related = id==='closed_pipe' && measurement==='modes' ? 'force-table' :
    doppler && measurement==='pulses' ? 'doppler' :
    id === 'wave' && measurement === 'crests' ? 'wave' :
    id === 'isobaric' && measurement === 'weights' ? 'isobaric' :
    id === 'boyle' && measurement === 'litre' ? 'gas' :
    id === 'calorimetry' && measurement === 'balance' ? 'calorimetry' :
    id === 'phasechange' && measurement === 'curve' ? 'temperature-process' : null;
  const hasEntry = Object.hasOwn(heatEntries,id);
  const sheets = [installPracticeStyle('practice'),
    installPracticeStyle(id === 'electric' ? 'electric-projector' : (related || practiceStyles[id] || id) + '-practice')];
  main.innerHTML = '<article class="lab lab-interactive practice-lab" data-experiment="' + esc(id) +
    '" data-practice-id="' + esc(id) + '" style="--accent:' + theme.color + ';--soft:' + theme.soft +
    '"><div id="interactiveLabHeading"></div><div id="interactiveLabBody" aria-busy="true">' +
    '<p class="l3-loading" data-apparatus-loading role="status"></p></div></article>';
  const page = main.firstElementChild;
  const classroom = !related && classroomBenches.has(id);
  if (classroom) {
    page.classList.add('bench-lab');
    sheets.push(installPracticeStyle('bench-layout'));
  }
  const heading = page.querySelector('#interactiveLabHeading');
  const body = page.querySelector('#interactiveLabBody');
  const focusTitle = () => heading.querySelector('#lessonTitle')?.focus({preventScroll:true});
  const title = () => (hasEntry || doppler) && model ? model.name[getLocale()==='en-US'?1:0] : getLocale() === 'en-US' ? englishTitle(id) : experiment.shortTitle;
  refreshInteractiveHeading = () => {
    const locale = getLocale(), en = locale === 'en-US';
    const focused = heading.contains(document.activeElement) ? document.activeElement : null;
    const selected = focused?.id ? '#' + focused.id : focused?.hasAttribute('data-favorite') ? '[data-favorite]' : '';
    page.lang = en ? 'en' : 'vi';
    heading.innerHTML = labPageHeader(experiment,{prefs,experiments,locale,displayTitle:(hasEntry||doppler)&&model?title():undefined,description:model?.prompt?.[en ? 1 : 0]},icon);
    if (selected) heading.querySelector(selected)?.focus({preventScroll:true});
    const loading = body.querySelector('[data-apparatus-loading]');
    if (loading) loading.textContent = en ? 'Loading equipment…' : 'Đang tải dụng cụ…';
    document.title = title() + ' · Quanh Lab';
  };
  refreshInteractiveHeading();
  const equipment = related === 'force-table' ? import('./l3/acoustic-resonance-practice.js?v=108') :
    related === 'doppler' ? import('./l3/doppler-practice.js?v=123') :
    related === 'wave' ? import('./l3/wave-practice.js?v=123') :
    related === 'isobaric' ? import('./l3/isobaric-practice.js?v=123') :
    related === 'gas' ? import('./l3/boyle-practice.js?v=97') :
    related === 'calorimetry' ? import('./l3/calorimetry-practice.js?v=104') :
    related ? import('./l3/temperature-process-practice.js?v=123') : practiceLoaders[id]();
  Promise.all([import('./l3/practice-runner.js?v=198'), equipment,
    classroom ? import('./l3/bench-layout.js?v=191') : null, ...sheets]).then(([runner, module, layout]) => {
    if (generation !== level3Generation) return;
    const separateSpeed = measurement === 'instant' && (id === 'uniform' || id === 'acceleration');
    model = separateSpeed ? module[id + 'InstantPractice'] : module.practice ?? module[id + 'Practice'];
    refreshInteractiveHeading();
    level3Workspace = runner.mountPractice(body, model, {
      arrangeBench: layout?.arrangeBench,
      storage: visualStorage(),
      lessonTopic: experiment.topic,
      legacySession: legacyLabSession(id),
      legacyLinkedSession: legacyLinkedLabSession(experiment,encodedSetup),
      focusTitle,
      title,
      loadStudy: async () => {
        if (id==='vaporization') {
          const i=getLocale()==='en-US'?1:0;
          return '<h3>'+esc(title())+'</h3><p>'+esc(model.task[i])+'</p><p>'+esc(model.limitations[i])+'</p>'+
            '<a class="button secondary" href="#lab/phasechange">'+(i?'Ice fusion':'Nhiệt nóng chảy riêng của nước đá')+' ↗</a>';
        }
        if(!experiment.standalone)await loadTeaching(experiment);
        if (model.tabletop) {
          const entry=precisionEntries[id], i=getLocale()==='en-US'?1:0;
          const example=precisionPreview(experiment,i);
          const text=pair=>esc(pair[i]);
          const related=i?'Additional reading':'Đọc thêm';
          const old=id==='induction'?i?' · rotating coil':' · trường hợp khung dây quay':'';
          return '<article class="lesson-content"><h2>'+text(['Mục tiêu học tập','Learning objective'])+'</h2><p>'+
            text(entry.goal)+'</p><h2>'+text(['Cơ sở vật lí','Physical principle'])+'</h2><p>'+text(entry.theory)+
            '</p>'+formulaMarkup(example)+'<h2>'+text(['Các bước thực hiện','Procedure'])+'</h2><ol>'+
            entry.steps.map(step=>'<li>'+text(step)+'</li>').join('')+'</ol><p>'+text(entry.limit)+'</p></article>'+
            (experiment.standalone?'':'<details><summary>'+related+old+'</summary>'+practiceReferenceMarkup(experiment)+'</details>');
        }
        if (doppler) {
          const en=getLocale()==='en-US',link='#lab/'+id+(related?'':'?measure=pulses');
          const caption=related?(en?'Motorised cart':'Bàn xe chạy trên ray'):
            (en?'Earlier six-pulse experiment and notebook':'Bài đo sáu xung và sổ tay phiên bản cũ');
          return '<a class="button secondary" href="'+link+'">'+caption+' ↗</a>'+practiceReferenceMarkup(experiment);
        }
        if (id==='wave') {
          const en = getLocale()==='en-US';
          const link = related ? '#lab/wave' : '#lab/wave?measure=crests';
          const caption = related ? (en?'Two-probe bench':'Bàn đo hai đầu dò') :
            (en?'Earlier two-crest experiment and notebook':'Bài đo hai đỉnh sóng và sổ tay phiên bản cũ');
          return '<a class="button secondary" href="'+link+'">'+caption+' ↗</a>'+practiceReferenceMarkup(experiment);
        }
        if (id==='boyle') {
          const english=getLocale()==='en-US';
          const link=related?'#lab/boyle':'#lab/boyle?measure=litre';
          const label=related?(english?'65 mL apparatus':'Bộ dụng cụ 65 mL'):
            (english?'Earlier 2–10 L cylinder and notebook':'Xi lanh 2–10 L và sổ tay phiên bản cũ');
          return '<a class="button secondary" href="'+link+'">'+label+' ↗</a>'+practiceReferenceMarkup(experiment);
        }
        if (id==='closed_pipe'&&!related) {
          const i=getLocale()==='en-US'?1:0;
          return '<h3>'+esc(model.name[i])+'</h3><p>'+esc(model.task[i])+'</p><p>'+esc(model.limitations[i])+'</p>'+
            '<a class="button secondary" href="#lab/closed_pipe?measure=modes">'+esc(heatEntries[id].related[i])+' ↗</a>';
        }
        if (!hasEntry) return practiceReferenceMarkup(experiment);
        const entry=heatEntries[id], language=getLocale()==='en-US'?1:0;
        const link='#lab/'+id+(related?'':'?measure='+entry.route);
        return '<a class="button secondary" href="'+link+'">'+esc((related?entry.name:entry.related)[language])+' ↗</a>'+practiceReferenceMarkup(experiment);
      },
      studyAudio: {
        play() {
          const english = getLocale() === 'en-US';
          const text = english ? englishIntro(experiment) : (experiment.shortTitle + '. ' + experiment.description);
          const audio = (model.tabletop || hasEntry || id==='boyle') && !related ? narrator.speak(title()+'. '+model.prompt[english?1:0],[]) :
            narrator.speak(text, english ? [] : guideClips(id,'heading'));
          if (!audio.ok) toast(audio.reason);
        },
        stop: () => narrator.stop()
      },
      updateContext: () => assistant?.refreshContext?.()
    });
    body.removeAttribute('aria-busy');
    practicePendingId = null;
    rememberPractice(id);
    window.scrollTo(0, 0);
    assistant?.refreshContext?.();
  }).catch(error => {
    if (generation !== level3Generation) return;
    console.error('Experiment equipment load failed', error);
    const en = getLocale() === 'en-US';
    body.removeAttribute('aria-busy');
    body.innerHTML = '<section class="l3-loading"><p role="alert">' +
      (en ? 'Could not load the equipment.' : 'Chưa tải được dụng cụ thí nghiệm.') +
      '</p><button type="button">' + (en ? 'Try again' : 'Thử lại') + '</button></section>';
    body.querySelector('button').addEventListener('click', () => openPractice(id, generation, encodedSetup, measurement));
  });
  assistant?.refreshContext?.();
}
function pendingLevel3Context(){const ice=level3PendingActivity==='ice',en=getLocale()==='en-US';return {id:'calorimetry-l3-'+level3PendingActivity,catalogId:'calorimetry',title:ice?(en?'Thermal balance: water and ice':'Cân bằng nhiệt: nước và đá'):(en?'Specific heat capacity of a solid':'Nhiệt dung riêng của vật rắn'),conditions:'The experiment bench is loading. No measurements are available yet.',parameters:[],columns:[],measurements:[]};}
function routeLevel3(){
 if(location.hash==='#main'&&(level3Workspace||practicePendingId||level3PendingActivity))return true;
 const [,labId,query='']=location.hash.match(/^#lab\/([a-z][a-z0-9_-]*)(?:\?([^#]*))?(?:#.*)?$/)||[];
 if(labId==='charles'){
  history.replaceState(history.state,'',location.href.replace('#lab/charles','#lab/isobaric'));
  return routeLevel3();
 }
 const params=new URLSearchParams(query);
 const thermal=params.get('l3');
 const activity=labId==='specific-heat'?'solid':labId==='calorimetry'&&['ice','solid'].includes(thermal)?thermal:null;
 const practiceId=!activity&&Object.hasOwn(practiceLoaders,labId)?labId:null;
 const previousPractice=params.get('practice')==='1';
 const previousModel=params.get('view')==='model';
 if((previousPractice||previousModel)&&(activity||practiceId||experiments.some(experiment=>experiment.id===labId))){
  if(previousPractice)params.delete('practice');
  if(previousModel)params.delete('view');
  const url=new URL(location.href);
  const remainingQuery=params.toString();
  url.hash='#lab/'+labId+(remainingQuery?'?'+remainingQuery:'');
  history.replaceState(history.state,'',url);
 }
 const generation=++level3Generation;level3Workspace?.destroy();level3Workspace=null;level3PendingActivity=null;practicePendingId=null;refreshInteractiveHeading=null;
 if(!practiceId&&!['ice','solid'].includes(activity))return false;level3PendingActivity=activity;
 save();running=false;stopTone();narrator.stop();stopThumbnails();stopBanner();viewer?.dispose();viewer=null;inquiry?.destroy();inquiry=null;heroState=null;setModelFullscreen(false);document.documentElement.classList.remove('teacher-mode');active=null;
 const dialog=$('#dialog');
 if(dialog?.open)dialog.close();
 if(practiceId){
  openPractice(practiceId,generation,params.get('s'),params.get('measure'));
  return true;
 }
 document.title=(activity==='ice'?'Nước và đá':'Nhiệt dung riêng vật rắn')+' · Quanh Lab';
 $('#main').innerHTML='<section class="l3-loading" role="status">'+(getLocale()==='en-US'?'Opening the calorimetry bench…':'Đang mở bàn thực nghiệm nhiệt lượng kế…')+'</section>';assistant?.refreshContext?.();
 if(!document.querySelector('#level3ThermalStyle')){const style=document.createElement('link');style.id='level3ThermalStyle';style.rel='stylesheet';style.href='l3/thermal.css?v=93';document.head.append(style);}
 import('./l3/thermal-pilot.js?v=148').then(module=>{
  if(generation!==level3Generation)return;
  level3Workspace=module.mountThermalPilot($('#main'),{activity,storage:visualStorage(),legacySession:legacyLabSession('calorimetry')});
  level3PendingActivity=null;
  rememberPractice('calorimetry');
  window.scrollTo(0,0);assistant?.refreshContext?.();
 }).catch(error=>{
  if(generation!==level3Generation)return;
  console.error('Thermal bench load failed',error);
  const en=getLocale()==='en-US';
  $('#main').innerHTML='<section class="l3-loading" role="alert"><p>'+
   (en?'Could not open this bench. Your previous sessions are retained.':'Chưa mở được bàn thực nghiệm. Các phiên trước vẫn được giữ.')+
   '</p><a href="#library">'+(en?'Return to the library':'Về thư viện')+'</a></section>';
 });
 return true;
}
function route(){if(routeLevel3())return;pendingClearId=null;pendingSession=null;document.documentElement.classList.remove('teacher-mode');setModelFullscreen(false);graphTouch=null;if(location.hash==='#main'&&document.querySelector('.home-screen,.lab,.source-page'))return;if(location.hash==='#library'&&!active&&$('#cards')){$('#library').scrollIntoView({behavior:prefs.motion?'smooth':'auto'});return}save();running=false;stopTone();narrator.stop();stopThumbnails();if(location.hash==='#sources')stopBanner();const [id,query='']=location.hash.replace(/^#lab\//,'').split('?');const e=experiments.find(e=>e.id===id);if(e){renderLab(e);const input=new URLSearchParams(query).get('s');if(input&&input.length<10000){try{const q=JSON.parse(input);state=clampState(e,{...initialState(e),...q.state});config.mode=[0,1,2,3].includes(q.mode)?q.mode:0;config.capMode=q.capMode==='discharge'?'discharge':'charge';$('.controls').innerHTML=renderControls();syncControls();refresh();save();toast('Đã mở thiết lập từ đường dẫn.');}catch{toast('Thiết lập trong đường dẫn không hợp lệ.');}}}else if(location.hash==='#sources'){viewer?.dispose();viewer=null;heroState=null;active=null;document.title='Nguồn học liệu · Quanh Lab';$('#main').innerHTML=`<div class="source-page"><a class="back" href="#">← Thư viện</a><h1>Nguồn học liệu</h1><p><a href="audio/vi13/NOTICE.txt" target="_blank" rel="noopener">Nguồn giọng đọc tiếng Việt ↗</a></p><p>Số liệu được tính từ mô hình. Xem điều kiện áp dụng trong từng bài.</p><section class="international-sources"><h2>Giáo trình & tài liệu quốc tế</h2><p>Nguồn nền tảng, tài liệu thực hành và cơ sở dữ liệu được phân biệt theo mục đích sử dụng. Các tài liệu bổ sung được tra cứu ngày ${internationalChecked}.</p><ul>${internationalReferences.map(r=>`<li><a href="${r.url}" target="_blank" rel="noopener noreferrer">${esc(r.publisher)} · ${esc(r.title)} ↗</a><span class="source-kind">${esc(r.kind)}</span><span class="source-scope">${esc(r.note)}</span></li>`).join('')}</ul></section><h2>Nguồn theo thí nghiệm</h2>${publishedExperiments.map(e=>`<details><summary>${e.shortTitle}</summary>${(sources[e.id]||[]).map(r=>`<a href="${r.url}" target="_blank" rel="noopener noreferrer">${esc(r.publisher)} · ${esc(r.title)} ↗</a><span class="source-scope">${esc(r.kind)}${r.note?' · '+esc(r.note):''}</span>`).join('')}</details>`).join('')}</div>`;window.scrollTo(0,0);enterSurface($('#main').firstElementChild);}else{renderHome();if(location.hash!=='#library'){window.scrollTo(0,0);$('#bannerTitle')?.focus?.({preventScroll:true});}}assistant?.refreshContext?.();if(location.hash==='#library')$('#library')?.scrollIntoView({behavior:prefs.motion?'smooth':'auto'});if($('#dialog').open)$('#dialog').close();}
function importedConfig(raw={}){const out=structuredClone(defaults);out.viewPlane=['front','top'].includes(raw.viewPlane)?raw.viewPlane:coordinateProfile(active.id,state)?.plane||'front';out.mode=[0,1,2,3].includes(raw.mode)?raw.mode:0;out.capMode=raw.capMode==='discharge'?'discharge':'charge';out.gasAxis=raw.gasAxis==='v'?'v':'tK';for(const key of Object.keys(out.switches))if(typeof raw.switches?.[key]==='boolean')out.switches[key]=raw.switches[key];if(active.params.some(p=>p.key===raw.dragKey&&p.key!=='t'))out.dragKey=raw.dragKey;if(usableParams(active,out).some(p=>p.key===raw.processKey&&p.key!=='t'))out.processKey=raw.processKey;out.graphMode=raw.graphMode==='measured'?'measured':'model';for(const key of ['graphX','graphY'])if(Number.isInteger(raw[key])&&raw[key]>=0&&raw[key]<active.headers.length)out[key]=raw[key];out.process=cleanProcess(active,state,out,raw.process);out.plotGrid=raw.plotGrid!==false;out.fitLine=!!raw.fitLine;out.fitModel=fitModels.some(m=>m.key===raw.fitModel)?raw.fitModel:'linear';out.paramWindows=revealParameterWindows(active,state,raw.paramWindows);out.loop=!!raw.loop;out.guideStep=[0,1,2].includes(raw.guideStep)?raw.guideStep:0;return out;}
function sweepParameters(){const list=active.params.filter(p=>p.key!=='t');if(!staticIds.has(active.id)&&!active.visualOnly)list.push({key:'t',label:'Thời gian',unit:'s',min:0,max:duration(active,state,getData()),step:.001});return list;}
function sweepFixed(key){return active.params.filter(p=>p.key!==key&&p.key!=='t').map(p=>`${esc(p.label)} = <b>${fmt(state[p.key],p.digits)} ${esc(p.unit)}</b>`).join(' · ')+(key!=='t'?` · t = <b>${fmt(state.t||0)} s</b>`:'');}
function sweepDialog(){const key=config.dragKey||coreParams(active)[0]?.key,p=sweepParameters().find(p=>p.key===key);openDialog('Giao thức khảo sát',`<label class="setting">Biến quét<select id="sweepKey">${sweepParameters().map(p=>`<option value="${p.key}" ${p.key===key?'selected':''}>${p.label} (${p.unit||'không đơn vị'})</option>`).join('')}</select></label><div class="sweep-range"><label>Từ<input id="sweepStart" type="number" value="${p.min}" step="any"></label><label>Đến<input id="sweepEnd" type="number" value="${p.max}" step="any"></label></div><label class="setting">Số trạng thái<select id="sweepCount">${[5,10,15,20,25].map(n=>`<option ${n===10?'selected':''}>${n}</option>`).join('')}</select></label><p class="sweep-fixed" id="sweepFixed">Giữ cố định: ${sweepFixed(key)}</p><p class="setting-note">Quét một biến, lưu thiết lập của từng trạng thái. Số liệu tính từ mô hình lý tưởng.</p><button data-action="run-sweep" class="button primary">Thu số liệu</button>`);}
function runSweep(){try{const count=+$('#sweepCount').value;if(rows.length+count>500){toast('Bảng đo tối đa 500 dòng. Tải CSV rồi tạo bảng mới.');return}const states=sweepStates({...active,params:sweepParameters()},state,$('#sweepKey').value,+$('#sweepStart').value,+$('#sweepEnd').value,count);running=false;let added=0,excluded=0;for(const ss of states){clampState(active,ss);const d=evaluate(active.id,ss,config);if(!d||d.domainValid===false){excluded++;continue;}rows.push({recordedAt:new Date().toISOString(),values:tableValues(active.id,ss,d,config),s:{...ss},d:structuredClone(d),c:structuredClone(config)});added++;}state=states.at(-1);const x=tableColumnFor(active,$('#sweepKey').value),y=tableColumnFor(active,meters[active.id][0].key);if(x!==null){config.graphMode='measured';config.graphX=x;config.graphY=y!==null&&y!==x?y:(x===0?1:0);}save();$('#dialog').close();mode='measure';panel='data';syncControls();renderPanel();refresh();applyLayout();document.querySelectorAll('[data-mode]').forEach(v=>{const on=v.dataset.mode===mode;v.classList.toggle('selected',on);v.setAttribute('aria-pressed',on)});document.querySelectorAll('[data-panel]').forEach(v=>{const on=v.dataset.panel===panel;v.classList.toggle('selected',on);v.setAttribute('aria-pressed',on)});toast(`Đã thu ${added} điểm đo.${excluded?' Bỏ qua '+excluded+' thiết lập ngoài miền áp dụng.':''}`);}catch{toast('Chọn khoảng quét nằm trong giới hạn thông số.');}}
function moveLab(direction){
 save();
 const list=publishedExperiments,index=list.findIndex(e=>e.id===active.id);
 const next=index<0?(direction>0?0:list.length-1):(index+direction+list.length)%list.length;
 location.hash='#lab/'+list[next].id;
}
function progressDialog(){const progress=prefs.progress||{},done=publishedExperiments.filter(e=>progress[e.id]?.every(Boolean)),started=publishedExperiments.filter(e=>progress[e.id]?.some(Boolean));openDialog('Hành trình khám phá',`<div class="progress-total"><strong>${done.length}<small> / ${publishedExperiments.length}</small></strong><span>thí nghiệm đã tự đánh dấu hoàn thành</span></div><p>${started.length} thí nghiệm có bước đã đánh dấu. Tiến độ lưu trên thiết bị này.</p><div class="progress-list">${started.length?started.map(e=>`<a href="#lab/${e.id}"><span>${e.shortTitle}</span><b>${progress[e.id].filter(Boolean).length}/3 →</b></a>`).join(''):'<a href="#lab/uniform">Bắt đầu với chuyển động thẳng đều →</a>'}</div>`);}
// Native disclosures retain keyboard semantics and return focus on Escape.
document.addEventListener('click',event=>{for(const menu of document.querySelectorAll('.session-menu[open],.layout-menu[open],.playback-options[open],.study-mode-menu[open]'))if(canDismissWorkspaceMenu(menu)&&!menu.contains(event.target))menu.open=false;});
document.addEventListener('keydown',event=>{if(event.key!=='Escape')return;const menu=event.target.closest?.('.session-menu[open],.layout-menu[open],.playback-options[open],.study-mode-menu[open]');if(menu&&canDismissWorkspaceMenu(menu)){menu.open=false;menu.querySelector('summary')?.focus?.({preventScroll:true});event.preventDefault();event.stopImmediatePropagation();}});
document.addEventListener('click',async e=>{const openView=$('.view-menu[open]');if(openView&&!e.target.closest('.view-menu'))openView.open=false;const point=e.target.closest('[data-graph-row]');if(point){selectRow(+point.dataset.graphRow);return;}const fav=e.target.closest('[data-favorite]');if(fav){const id=fav.dataset.favorite;prefs.favorites=prefs.favorites.includes(id)?prefs.favorites.filter(q=>q!==id):[...prefs.favorites,id];save();fav.classList.toggle('on',prefs.favorites.includes(id));fav.setAttribute('aria-pressed',prefs.favorites.includes(id));if(!active&&filter==='favorites')renderCards();return}const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.windowApply||b.dataset.windowReset){const key=b.dataset.windowApply||b.dataset.windowReset,p=active.params.find(p=>p.key===key);if(!p)return;config.paramWindows=cleanParameterWindows(active,config.paramWindows,state);if(b.dataset.windowReset){delete config.paramWindows[key];syncControls();save();toast('Đã mở toàn miền thanh trượt.');return;}const a=$(`[data-window-min="${key}"]`),z=$(`[data-window-max="${key}"]`),min=Number(a.value),max=Number(z.value),clean=cleanParameterWindows(active,{[key]:{min,max}},state)[key];if(!a.value.trim()||!z.value.trim()||!clean){toast('Chọn khoảng tăng dần trong giới hạn mô hình.');return;}if(state[key]<clean.min||state[key]>clean.max){toast('Khoảng cần chứa giá trị hiện tại; nhập giá trị trước rồi thu hẹp thanh trượt.');return;}config.paramWindows[key]=clean;syncControls();save();toast('Đã đổi khoảng thanh trượt; bảng đo được giữ.');return;}if(b.dataset.coach!==undefined){config.guideStep=+b.dataset.coach;renderCoach();save();return;}if(b.dataset.removeFilter){clearCatalogFilter(b.dataset.removeFilter);$('#search')?.focus?.({preventScroll:true});return;}if(b.dataset.page!==undefined){goToCatalogPage(b.dataset.page);return;}if(b.dataset.hero){selectHero(b.dataset.hero);return}if(b.dataset.topic){catalogPage=1;topic=b.dataset.topic;curriculumFilter='all';document.querySelectorAll('[data-topic]').forEach(v=>{const on=v.dataset.topic===topic;v.classList.toggle('selected',on);v.setAttribute('aria-pressed',on)});renderCards();return}if(b.dataset.preview){quickPreview(b.dataset.preview);return;}if(b.dataset.mode){b.closest('.study-mode-menu')?.removeAttribute('open');setLayout(b.dataset.mode);return}if(b.dataset.row!==undefined){selectRow(+b.dataset.row);return}if(b.dataset.panel){save();prefs.layout.dockCollapsed=false;if(mode==='explore')prefs.layout.exploreDock=true;panel=b.dataset.panel;document.querySelectorAll('[data-panel]').forEach(v=>{const on=v.dataset.panel===panel;v.classList.toggle('selected',on);v.setAttribute('aria-pressed',on)});renderPanel();applyLayout();if(!b.closest('.research-dock'))$('#researchPanel')?.scrollIntoView({behavior:prefs.motion?'smooth':'auto',block:'start'});return}if(b.hasAttribute('data-shm-linked')&&active?.id==='oscillation'){chooseOscillatorView('linked');refresh();return;}if(b.dataset.projection){if(active?.id==='oscillation')chooseOscillatorView('model');config.viewMode='3d';refresh();save();return;}if(b.dataset.camera){viewer?.view(b.dataset.camera);const menu=b.closest('.view-menu');if(menu){menu.open=false;menu.querySelector('summary')?.focus?.({preventScroll:true});}document.querySelectorAll('[data-camera]').forEach(v=>v.setAttribute('aria-pressed',v===b));return}if(b.dataset.electricMode!==undefined){config.mode=+b.dataset.electricMode;delete config.process;pinned=null;document.querySelectorAll('button[data-electric-mode]').forEach(v=>{const on=+v.dataset.electricMode===config.mode;v.classList.toggle('selected',on);v.setAttribute('aria-pressed',on)});$('.controls').innerHTML=renderControls();refresh();save();return}if(b.dataset.capMode){running=false;state.t=0;config.capMode=b.dataset.capMode;$('.controls').innerHTML=renderControls();refresh();save();return}switch(b.dataset.action){case 'toggle-plot-grid':config.plotGrid=config.plotGrid===false;b.setAttribute('aria-pressed',config.plotGrid);renderGraph();save();break;case 'toggle-grid':config.switches.grid=config.switches.grid===false;refresh();save();break;case 'toggle-axes':config.switches.axes=config.switches.axes===false;refresh();save();break;case 'expand-data':prefs.layout.dataExpanded=!prefs.layout.dataExpanded;applyLayout();save();break;case 'banner-fullscreen':try{if(document.fullscreenElement)await document.exitFullscreen();else if($('.main-banner')?.requestFullscreen)await $('.main-banner').requestFullscreen();else toast('Trình duyệt này chưa hỗ trợ toàn cảnh.');}catch{toast('Không mở được chế độ toàn cảnh.');}break;case 'locate-parameter':locateParameter();break;case 'direct-setup':focusDirectControl();break;case 'open-parameters':openParameters();break;case 'clear-search':clearCatalogFilter('search');$('#search')?.focus?.({preventScroll:true});break;case 'workspace-model':focusWorkspace($('.stage-top'));break;case 'toggle-controls':if(matchMedia('(max-width: 620px)').matches){openParameters();break;}prefs.layout.controlsCollapsed=exitFocus()?false:!prefs.layout.controlsCollapsed;mobileControls=false;applyLayout();save();break;case 'close-controls':prefs.layout.controlsCollapsed=true;mobileControls=false;applyLayout();$('[data-action="toggle-controls"]')?.focus();save();break;case 'toggle-dock':if(matchMedia('(max-width: 620px)').matches){openWorkspaceData();break;}if(exitFocus()){prefs.layout.dockCollapsed=false;prefs.layout.exploreDock=true;applyLayout();save();break;}if(mode==='explore'){prefs.layout.exploreDock=!prefs.layout.exploreDock;prefs.layout.dockCollapsed=false;}else prefs.layout.dockCollapsed=!prefs.layout.dockCollapsed;applyLayout();save();break;case 'toggle-guidance':{const presenting=mode==='present';if(presenting)setLayout(priorLayout?.mode||'explore');prefs.layout.guidance=presenting?true:!prefs.layout.guidance;}applyLayout();if(prefs.layout.guidance){$('#guidePanel')?.scrollIntoView({behavior:prefs.motion?'smooth':'auto',block:'nearest'});$('#guidePanel summary')?.focus?.({preventScroll:true});}save();break;case 'restore-layout':exitFocus();prefs.layout={...layoutDefaults};mobileControls=false;for(const d of document.querySelectorAll('#chartPanel,#tablePanel'))d.open=true;applyLayout();save();break;case 'exit-present':setLayout(priorLayout?.mode||'explore');break;case 'touch-interaction':touchInteraction=!touchInteraction;applyLayout();break;case 'retry-lesson':save();location.reload();break;case 'lesson-control':{const lesson=active?.lesson;if(!lesson)break;running=false;stopTone();if(lesson.controlKey==='t'){const timeline=$('#time');timeline?.scrollIntoView?.({block:'center',behavior:'auto'});timeline?.focus?.();toast('Dùng thanh thời điểm; giữ các điều kiện đầu của từng lượt.');}else if(usableParams(active,config).some(p=>p.key===lesson.controlKey)){config.dragKey=lesson.controlKey;config.processKey=lesson.controlKey;delete config.process;syncControls();locateParameter();toast('Biến khảo sát: '+lesson.controlLabel+'. Chỉ đổi một điều kiện trong mỗi lượt.');}else{toast('Chọn chế độ mô hình phù hợp với quy trình trước khi đổi '+lesson.controlLabel+'.');}save();break;}case 'coach-try':{const p=usableParams(active,config)[0];running=false;state[p.key]=p.min+(p.max-p.min)*.75;clampState(active,state);if(!staticIds.has(active.id)&&!active.visualOnly)state.t=duration(active,state,getData())*.2;config.guideStep=1;syncControls();refresh();renderCoach();save();break;}case 'coach-record':record();config.guideStep=2;renderCoach();save();break;case 'speak-coach':speak($('#coach p')?.textContent||active.description,guideClips(active.id,'coach',config.guideStep||0));break;case 'loop':config.loop=!config.loop;b.setAttribute('aria-pressed',config.loop);b.classList.toggle('on',config.loop);save();break;case 'show-all-experiments':case 'clear-filters':
 clearCatalogFilter();$('#search')?.focus?.({preventScroll:true});break;case 'progress':progressDialog();break;case 'focus':$('.lab').classList.toggle('focus');b.setAttribute('aria-pressed',$('.lab').classList.contains('focus'));placeReadouts();break;case 'pin':pinned={state:{...state},config:structuredClone(config)};refresh();save();toast('Đã lưu A. Thay thông số để so sánh với B.');break;case 'clear-pin':pinned=null;refresh();save();break;case 'restore-pin':if(pinned){running=false;state={...pinned.state};config=structuredClone(pinned.config);$('.controls').innerHTML=renderControls();syncControls();refresh();save();}break;case 'swap-pin':if(pinned){running=false;const previous={state:{...state},config:structuredClone(config)};state={...pinned.state};config=structuredClone(pinned.config);pinned=previous;$('.controls').innerHTML=renderControls();syncControls();refresh();save();}break;case 'sweep':sweepDialog();break;case 'run-sweep':runSweep();break;case 'param-minus':adjustSelected(-1);break;case 'param-plus':adjustSelected(1);break;case 'space-view':viewer?.spaceView?.();break;case 'fit-view':viewer?.fitView?.();{const menu=$('.view-menu');if(menu){menu.open=false;menu.querySelector('summary')?.focus?.({preventScroll:true});}}break;case 'zoom-in':viewer?.zoom('in');break;case 'zoom-out':viewer?.zoom('out');break;case 'reset-camera':viewer?.view('iso');viewer?.fitView?.();toast('Đã đặt lại góc nhìn. Thông số và bảng đo được giữ.');break;case 'teacher-mode':setLayout(mode==='present'?(priorLayout?.mode||'explore'):'present');$('[data-action=teacher-mode]')?.focus?.({preventScroll:true});break;case 'restart-view':viewer?.view('iso');break;case 'previous-lab':moveLab(-1);break;case 'next-lab':moveLab(1);break;case 'speak-task':speak(active.tasks[0]+' '+active.tasks[1],guideClips(active.id,'tasks'));break;case 'share':{const q=new URL(location.href);q.hash='lab/'+active.id+'?'+new URLSearchParams({s:JSON.stringify({state,mode:config.mode,capMode:config.capMode,viewMode:config.viewMode,viewPlane:config.viewPlane})});try{await navigator.clipboard.writeText(q.href);toast('Đã sao chép đường dẫn thiết lập.');}catch{openDialog('Đường dẫn thiết lập',`<label class="copy-field">Sao chép đường dẫn<input readonly value="${esc(q.href)}"></label>`);}break;}case 'close-dialog':$('#dialog').close();break;case 'settings':settings();break;case 'voice-settings':settings(true);break;case 'voice-preview':speak('Xin chào. Hãy thay đổi thông số, quan sát mô hình và dùng số liệu để giải thích hiện tượng. Điện áp sáu vôn, dòng điện không phẩy sáu ampe.',previewClips());break;case 'refresh-voices':narrator.refresh();break;case 'favorites-home':filter=filter==='favorites'?'all':'favorites';catalogPage=1;if(active||!$('#cards'))location.hash='#library';else{renderCards();$('#library')?.scrollIntoView({behavior:prefs.motion?'smooth':'auto'});}break;case 'recent-home':filter=filter==='recent'?'all':'recent';catalogPage=1;renderCards();break;case 'guide':openDialog('Bắt đầu khám phá','<ol class="guide"><li>Chọn thí nghiệm.</li><li>Kéo mô hình để xoay; kéo các điểm màu để điều chỉnh.</li><li>Đổi thông số, nhấn Chạy hoặc tiến từng bước.</li><li>Ghi số liệu và xem đồ thị.</li><li>Nghe mô tả, lưu ghi chép hoặc tải phiên.</li></ol><p class="keyboard-hint">Bàn phím: <kbd>/</kbd> tìm thí nghiệm · <kbd>Esc</kbd> thoát trình chiếu hoặc tập trung. Dùng Tab để chuyển công cụ và phím mũi tên để chỉnh thanh trượt.</p>');break;case 'info':openDialog(active.shortTitle,`<p>${active.limit}</p>${formulaMarkup(active)}`);break;case 'play':{if(isDriven(active)){try{config.process=processFor(active,state,config);if(config.process.position>=1)seekProcess(active,state,config,0);running=!running;}catch(error){running=false;toast(error.message);break;}}else{const max=duration(active,state,getData());if(atEnd(state.t,max))state.t=0;running=!running;}if(!running){stopTone();save();}syncControls();refresh();}break;case 'step':running=false;if(isDriven(active)){try{const p=processFor(active,state,config);config.process=p;seekProcess(active,state,config,p.position+1/200);}catch(error){toast(error.message);break;}}else{const max=duration(active,state,getData());state.t=Math.min(max,state.t+max/200);}syncControls();refresh();save();break;case 'reset':running=false;stopTone();delete config.process;state=initialState(active);$('.controls').innerHTML=renderControls();refresh();save();toast('Đã đặt lại. Bảng đo vẫn được giữ.');break;case 'record':{const recovery=!!b.closest('.graph-empty-state');record();if(recovery){const host=$('#graph');(host?.querySelector('[data-graph-row="'+(rows.length-1)+'"]')||host?.querySelector('.graph-empty-state button')||host)?.focus?.({preventScroll:true});}break;}case 'report':exportReport();break;case 'csv':exportCSV();break;case 'clear':if(rows.length){pendingClearId=active.id;const en=getLocale()==='en-US';openDialog(en?'Delete recorded measurements?':'Xóa số liệu đã ghi?',`<p>${en?'This will remove all '+rows.length+' recorded rows from this experiment. Parameters and notes are kept.':'Thao tác này xóa toàn bộ '+rows.length+' dòng đo của thí nghiệm này. Thông số và ghi chép được giữ.'}</p><p>${en?'You can restore this table until you record new data or leave this session. Download a session backup to keep a copy.':'Bạn có thể khôi phục bảng này trước khi ghi số liệu mới hoặc rời phiên. Tải bản sao phiên nếu cần lưu lâu dài.'}</p><div class="dialog-actions"><button class="button secondary" data-action="close-dialog" autofocus>${en?'Keep measurements':'Giữ số liệu'}</button><button class="button secondary" data-action="save-session">${en?'Download session backup':'Tải bản sao phiên'}</button><button class="button primary" data-action="confirm-clear-data">${en?'Delete all '+rows.length+' rows':'Xóa toàn bộ '+rows.length+' dòng đo'}</button></div>`);}break;case 'confirm-clear-data':if(pendingClearId===active?.id&&rows.length){pendingClearId=null;$('#dialog').close();deletedRows={id:active.id,rows:structuredClone(rows)};selectedRow=-1;rows=[];save();renderRows();refresh();toast('Đã xóa bảng đo. Có thể khôi phục ngay trong bảng.');}break;case 'restore-data':if(!rows.length&&deletedRows?.id===active.id){rows=deletedRows.rows;deletedRows=null;save();renderRows();refresh();toast('Đã khôi phục bảng đo.');}break;case 'undo':if(selectedRow===rows.length-1)selectedRow=-1;rows.pop();save();renderRows();refresh();break;case 'save-session':case 'export-session':save();download(JSON.stringify({schema:'thpt.session.v1',id:active.id,state,config,rows,notes:saved[active.id]?.notes||'',prediction:saved[active.id]?.prediction||'',progress:prefs.progress?.[active.id]||[false,false,false]},null,2),active.id+'-phien.json','application/json');break;case 'confirm-import-session':if(pendingSession&&pendingSession.id===active?.id){const q=pendingSession;pendingSession=null;$('#dialog').close();running=false;state=clampState(active,{...initialState(active),...q.state});rows=q.rows;config=importedConfig(q.config||{});pinned=null;saved[active.id]={state,rows,config,notes:String(q.notes||'').slice(0,20000),prediction:String(q.prediction||'').slice(0,2000)};if(Array.isArray(q.progress)&&q.progress.length===3){prefs.progress=prefs.progress||{};prefs.progress[active.id]=q.progress.map(Boolean);}if($('#notes'))$('#notes').value=saved[active.id].notes;if($('#prediction'))$('#prediction').value=saved[active.id].prediction;save();renderLab(active);toast('Đã mở phiên thí nghiệm.');}break;case 'import-session':$('#sessionFile').value='';$('#sessionFile').click();break;case 'notes':download($('#notes').value,active.id+'-ghi-chep.txt','text/plain;charset=utf-8');break;case 'speak-intro':speak(active?[active.shortTitle,active.description,...Object.values(active.learning||{})].join('. '):'Chọn một thí nghiệm. Điều chỉnh thông số, quan sát mô hình và tự thu thập số liệu.',active?guideClips(active.id):previewClips());break;case 'speak-values':{const d=getData();if(!d){toast('Chưa có số đọc tại điểm này.');return}const text=meters[active.id].map(m=>`${m.label}: ${meterValue(d,state,m)===null?'chưa xác định':fmt(meterValue(d,state,m)*m.scale,m.digits)} ${active.id==='electric'&&['magnitude','z'].includes(m.key)?d.unit:m.unit}.`).join(' ');speak(text,readoutClips(active.id,meters[active.id].map(m=>({key:m.key,display:fmt(meterValue(d,state,m)===null?NaN:meterValue(d,state,m)*m.scale,m.digits),unit:active.id==='electric'&&['magnitude','z'].includes(m.key)?d.unit:m.unit}))));}break;case 'speech-pause':narrator.togglePause();break;case 'speech-stop':narrator.stop();break;case 'tone':if(tone.playing){stopTone();$('#toneButton').textContent='♪ Nghe âm';}else{narrator.stop();const ok=await tone.start(state.f,state.a);$('#toneButton').textContent=ok?'♪ Tắt âm':'♪ Nghe âm';if(!ok)toast('Trình duyệt không phát được âm.');}break;case 'png':if(linkedOscillator()){try{download(await linkedImage($('.shm-circle-svg')),active.id+'-linked.png','image/png');}catch{toast(getLocale()==='en-US'?'Could not export the diagram. Try again.':'Chưa xuất được hình. Hãy thử lại.');}}else if(viewer&&!viewFailed){const a=document.createElement('a');a.href=viewer.capture();a.download=active.id+'-3d.png';a.click();}else toast('Chưa có hình 3D để tải.');break;case 'fullscreen':await toggleModelFullscreen();break;case 'toggle-renderer':prefs.renderer=viewer?.isSoftware?'auto':'diagram';webglUnavailable=false;viewFailed=false;viewer?.dispose();viewer=null;refresh();save();break;case 'retry-3d':if(sceneError){save();location.reload();break;}sceneError='';sceneProgress=0;prefs.renderer='auto';webglUnavailable=false;viewFailed=false;viewer?.dispose();viewer=null;refresh();save();break;case 'diagnostics':openDialog('Tình trạng hiển thị',`<p>${linkedOscillator()?'Đang dùng sơ đồ liên hệ vòng tròn và dao động.':viewer?.isSoftware?'Đang dùng sơ đồ được dựng bằng Canvas 2D.':'Đang dùng 3D.'}</p><p>${esc(lastRenderIssue||'Chưa ghi nhận lỗi dựng hình.')}</p><p>Bài động dùng thời gian vật lí; bài định luật tĩnh thực hiện quy trình tác động tự động lên mô hình.</p><button class="button secondary" data-action="download-diagnostics">Tải thông tin lỗi</button>`);break;case 'download-diagnostics':download(JSON.stringify({version:14,experiment:active?.id,renderer:viewer?.isSoftware?'diagram':'webgl',errors:renderErrors.slice(-20),state,quality:prefs.quality,userAgent:navigator.userAgent||''},null,2),'vat-li-lab-chan-doan.json','application/json');break;}});
function seekGraph(target,clientX,clientY){const graph=target.closest('#graph');if(!graph||!graphLayout?.key||!active||panel!=='data')return;const svg=graph.querySelector('svg');if(!svg)return;const rect=svg.getBoundingClientRect(),p=svg.createSVGPoint();p.x=clientX;p.y=clientY;const matrix=svg.getScreenCTM();if(!matrix)return;const point=p.matrixTransform(matrix.inverse()),{g,m,pw,key}=graphLayout,f=(point.x-m.l)/pw;if(f<0||f>1)return;let value=g.xmin+f*(g.xmax-g.xmin);if(active.id==='sound')value/=1000;if(key==='t'){running=false;state.t=Math.max(0,Math.min(duration(active,state,getData()),value));refresh();save();}else changeState(key,value);}
document.addEventListener('pointerdown',e=>{const handle=e.target.closest('[data-resize]');if(handle){const key=handle.dataset.resize;resizeDrag={key,start:key.endsWith('Height')?e.clientY:e.clientX,value:prefs.layout[key],pointerId:e.pointerId};handle.setPointerCapture?.(e.pointerId);e.preventDefault();return;}if(e.target.closest('[data-graph-row]'))return;if(!e.target.closest('#graph'))return;if(e.pointerType==='touch'){graphTouch={target:e.target,x:e.clientX,y:e.clientY,pointerId:e.pointerId};return;}seekGraph(e.target,e.clientX,e.clientY);});
document.addEventListener('pointermove',e=>{if(graphTouch&&e.pointerId===graphTouch.pointerId&&Math.hypot(e.clientX-graphTouch.x,e.clientY-graphTouch.y)>8)graphTouch=null;if(!resizeDrag||e.pointerId!==resizeDrag.pointerId)return;const {key,start,value}=resizeDrag,position=key.endsWith('Height')?e.clientY:e.clientX;resizeValue(key,value+(position-start)*(key.endsWith('Width')?-1:1));});
document.addEventListener('pointerup',e=>{if(graphTouch&&e.pointerId===graphTouch.pointerId){const tap=graphTouch;graphTouch=null;if(Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=8)seekGraph(tap.target,e.clientX,e.clientY);}if(resizeDrag&&e.pointerId===resizeDrag.pointerId){resizeDrag=null;save();}});
document.addEventListener('pointercancel',()=>{resizeDrag=null;graphTouch=null;});
// Explicit horizontal preview navigation keeps Home/End at formula boundaries
// instead of moving the whole page. It also supports a keyboard-only workflow.
document.addEventListener('keydown',event=>{
 const preview=event.target.closest?.('#library .card-image[role="region"]');
 if(!preview||event.ctrlKey||event.metaKey||event.altKey||!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
 const max=preview.scrollWidth-preview.clientWidth;if(max<=1)return;
 event.preventDefault();
 preview.scrollLeft=event.key==='Home'?0:event.key==='End'?max:Math.max(0,Math.min(max,preview.scrollLeft+(event.key==='ArrowRight'?48:-48)));
});

document.addEventListener('keydown',e=>{if(e.key==='Escape'){const menu=e.target.closest('.playback-options[open],.study-mode-menu[open]');if(menu&&canDismissWorkspaceMenu(menu)){menu.open=false;menu.querySelector('summary')?.focus?.();e.preventDefault();return;}const guide=$('.teaching-guide[open]');if(guide){guide.open=false;guide.querySelector('summary')?.focus?.();e.preventDefault();return;}}const fullscreen=$('.stage-shell.is-fullscreen');if(e.key==='Tab'&&fullscreen&&!document.querySelector('dialog[open]')&&!e.target.closest('#aiAssistant')){const items=fullscreenFocusables(fullscreen),index=items.indexOf(document.activeElement);if(items.length&&(e.shiftKey&&index<=0||!e.shiftKey&&(index<0||index===items.length-1))){e.preventDefault();items[e.shiftKey?items.length-1:0].focus?.({preventScroll:true});return;}}const point=e.target.closest('[data-graph-row]');if(point&&['Enter',' '].includes(e.key)){e.preventDefault();const index=+point.dataset.graphRow;selectRow(index);$(`[data-graph-row="${index}"]`)?.focus?.({preventScroll:true});return;}const handle=e.target.closest('[data-resize]');if(handle&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();const key=handle.dataset.resize,[min,max]=resizeBounds(key),delta=(key.endsWith('Height')?['ArrowLeft','ArrowUp']:['ArrowLeft','ArrowDown']).includes(e.key)?-10:10;resizeValue(key,e.key==='Home'?min:e.key==='End'?max:prefs.layout[key]+delta);save();}const typing=e.target.closest?.('input,select,textarea,[contenteditable="true"]');if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!typing&&!$('#dialog').open&&$('#search')){e.preventDefault();$('#search').focus?.();$('#library')?.scrollIntoView({behavior:prefs.motion?'smooth':'auto'});return;}if(e.key==='Escape'&&$('.stage-shell.is-fullscreen')){setModelFullscreen(false);return;}if(e.key==='Escape'&&!$('#dialog').open){const menu=$('.view-menu[open]');if(menu){menu.open=false;menu.querySelector('summary')?.focus?.({preventScroll:true});}else if(mode==='present'){setLayout(priorLayout?.mode||'explore');$('[data-action=teacher-mode]')?.focus?.({preventScroll:true});}else if($('.lab')?.classList.contains('focus')){exitFocus();}}if(e.key==='Escape'&&mobileControls){mobileControls=false;applyLayout();$('[data-action="toggle-controls"]')?.focus();}});
document.addEventListener('toggle',e=>{if(e.target.id==='tryExperiment'&&e.target.open){if(!heroState)selectHero('ohm');else viewer?.resize?.();}if(e.target.id==='guidePanel'){prefs.layout.guidance=e.target.open;applyLayout();save();}if(e.target.id==='chartPanel'||e.target.id==='tablePanel'){prefs.layout[e.target.id==='chartPanel'?'chartCollapsed':'tableCollapsed']=!e.target.open;if(e.target.id==='chartPanel'&&e.target.open)renderGraph();save();}},true);
document.addEventListener('focusin',e=>{if(active&&isDriven(active)&&running&&e.target.matches?.('.controls input,.controls select,#dragKey,#directRange')){running=false;refresh();save();}});
document.addEventListener('input',e=>{const el=e.target;if(el.id==='heroVoltage'){updateHeroDemo();return;}if(el.id==='search'){if(e.isComposing||searchComposing)return;catalogPage=1;search=el.value;renderCards(catalogSearchEditing?'replace':'push');catalogSearchEditing=true;return}if(el.id==='directRange'||el.dataset.param){finishParameterChange(el.dataset.param||config.dragKey,Number(el.value));return}if(el.id==='time'){running=false;if(isDriven(active)){try{seekProcess(active,state,config,+el.value);}catch(error){toast(error.message);}}else state.t=+el.value;syncControls();refresh();save();return}if(el.id==='notes'||el.id==='prediction')save();});
document.addEventListener('change',async e=>{const el=e.target;if(el.id==='heroResistance'){updateHeroDemo();return;}if(el.dataset.number){const def=active.params.find(p=>p.key===el.dataset.number),value=String(el.value).trim(),n=Number(value);if(!value||!Number.isFinite(n)){syncControls();toast('Nhập một số cho '+def.label.toLowerCase()+'. Giá trị trước được giữ.');return;}pauseForParameterChange();running=false;delete config.process;config.dragKey=def.key;state[def.key]=Math.max(def.min,Math.min(def.max,n));clampState(active,state);syncControls();refresh();save();if(n<def.min||n>def.max)toast('Giới hạn '+def.label.toLowerCase()+': '+fmt(def.min,3)+'–'+fmt(def.max,3)+(def.unit?' '+def.unit:'')+'. Đã điều chỉnh về giới hạn.');}if(el.dataset.switch){config.switches[el.dataset.switch]=el.checked;refresh();save();}if(el.id==='catalogPageSelect'){goToCatalogPage(el.value);}if(el.id==='subjectFilter'){subjectFilter=el.value;catalogPage=1;renderCards();}if(el.id==='bookSeriesFilter'){bookSeriesFilter=el.value;catalogPage=1;renderCards();}if(el.id==='curriculumTopicFilter'){catalogPage=1;curriculumFilter=el.value;topic='all';renderCards();}if(el.id==='gradeFilter'){catalogPage=1;grade=el.value;curriculumFilter='all';renderCards();}if(el.id==='catalogSort'){catalogPage=1;catalogSort=el.value;renderCards();}if(el.id==='topic'){topic=el.value;renderCards();}if(el.id==='dragKey'){running=false;delete config.process;config.dragKey=el.value;if(config.processKey)config.processKey=el.value;syncControls();refresh();save();}if(el.dataset.progress!==undefined){prefs.progress=prefs.progress||{};prefs.progress[active.id]=prefs.progress[active.id]||[false,false,false];prefs.progress[active.id][+el.dataset.progress]=el.checked;save();}if(el.id==='sweepKey'){const p=sweepParameters().find(p=>p.key===el.value);$('#sweepStart').value=p.min;$('#sweepEnd').value=p.max;$('#sweepFixed').innerHTML='Giữ cố định: '+sweepFixed(el.value);}if(el.id==='graphMode'){config.graphMode=el.value;renderGraphOptions();renderGraph();save();}if(el.id==='graphX'||el.id==='graphY'){config[el.id]=+el.value;renderGraph();save();}if(el.id==='fitLine'){config.fitLine=el.checked;renderGraphOptions();renderGraph();save();}if(el.id==='fitModel'){config.fitModel=el.value;renderGraph();save();}if(el.id==='labSelect'){location.hash='#lab/'+el.value;}if(el.id==='motion'){prefs.motion=el.checked;if(active)refresh();else if(heroState)selectHero(heroState.id);save();}if(el.id==='speed')speed=+el.value;if(el.id==='gasAxis'){config.gasAxis=el.value;renderGraph();}if(el.id==='preset'&&el.value!==''){pauseForParameterChange();running=false;delete config.process;state={...initialState(active),...active.presets[+el.value].values};clampState(active,state);syncControls();refresh();save();}if(el.id==='quality'){prefs.quality=el.value;viewer?.quality(prefs.quality);save();}if(el.id==='textSize'){prefs.textSize=+el.value;document.documentElement.style.setProperty('--text-scale',prefs.textSize);save();}if(el.id==='voiceName'){prefs.voice=el.value;narrator.voiceName=el.value;save();}if(el.id==='voiceRate'){prefs.rate=+el.value;narrator.rate=+el.value;save();}if(el.id==='sessionFile'){const file=el.files[0];if(!file)return;try{if(file.size>2*1024*1024)throw Error();const q=JSON.parse(await file.text());if(q.schema!=='thpt.session.v1'||q.id!==active.id||!Array.isArray(q.rows)||q.rows.length>500)throw Error();for(const r of q.rows){if(!Array.isArray(r.values)||r.values.length!==active.headers.length||r.values.some(v=>v!==null&&typeof v!=='number'&&typeof v!=='string')||r.values.some(v=>typeof v==='number'&&!Number.isFinite(v)))throw Error();}pendingSession=q;const en=getLocale()==='en-US';openDialog(en?'Replace the current session?':'Thay thế phiên hiện tại?',`<p>${en?'Opening this file replaces the current parameters, '+rows.length+' recorded rows and notes with '+q.rows.length+' imported rows and the notes in the file.':'Mở tệp sẽ thay thông số, '+rows.length+' dòng đo và ghi chép hiện tại bằng '+q.rows.length+' dòng đo và ghi chép trong tệp.'}</p><p>${en?'Download a backup first if you want to keep your current work.':'Tải bản sao phiên trước nếu bạn muốn giữ công việc hiện tại.'}</p><div class="dialog-actions"><button class="button secondary" data-action="close-dialog" autofocus>${en?'Keep current session':'Giữ phiên hiện tại'}</button><button class="button secondary" data-action="save-session">${en?'Download current session':'Tải phiên hiện tại'}</button><button class="button primary" data-action="confirm-import-session">${en?'Replace with imported session':'Thay bằng phiên từ tệp'}</button></div>`);}catch{toast('Tệp phiên không hợp lệ hoặc thuộc thí nghiệm khác.');}}});
$('#main').addEventListener('lab-render-error',e=>{recoverRenderer(e.detail?.message);if(active)refresh();});
$('#main').addEventListener('lab-context-lost',()=>{recoverRenderer('Thiết bị mất ngữ cảnh WebGL');if(active)refresh();});
window.addEventListener('hashchange',()=>{try{route();}catch(error){renderErrors.push(String(error));running=false;toast('Không mở được thí nghiệm này. Hãy thử quay về thư viện.');}});window.addEventListener('resize',()=>{applyLayout();});window.addEventListener('pageshow',()=>{if($('#bannerCanvas')&&!banner)mountBanner();});window.addEventListener('pagehide',()=>{stopBanner();save();narrator.stop();stopTone();});document.addEventListener('visibilitychange',()=>{if(document.hidden){const wasRunning=running;running=false;save();stopTone();narrator.stop();if(active&&wasRunning){refresh();toast('Đã tạm dừng khi chuyển tab. Nhấn Chạy để tiếp tục.');}}});
function animate(now){requestAnimationFrame(animate);const dt=last?Math.min(.07,(now-last)/1000):0;last=now;if(document.hidden)return;sceneAccumulator+=dt;uiAccumulator+=dt;const sceneInterval=prefs.quality==='low'?1/30:1/60;let sceneUpdated=false;try{if(!active&&heroState&&$('#tryExperiment')?.open&&$('#heroCanvas')&&viewer&&prefs.motion){heroState.s.t+=dt*.3;if(sceneAccumulator+1e-6>=sceneInterval){viewer.update(heroState.id,heroState.s,evaluate(heroState.id,heroState.s),{hero:true,motion:prefs.motion,switches:defaults.switches});sceneAccumulator=Math.max(0,sceneAccumulator-sceneInterval*Math.floor((sceneAccumulator+1e-6)/sceneInterval));sceneUpdated=true;}}if(running&&active){if(isDriven(active)){const complete=advanceProcess(active,state,config,dt*speed);if(getData()?.domainValid===false){running=false;refresh({scene:false});save();return;}if(complete&&!config.loop){running=false;save();}if(sceneAccumulator+1e-6>=sceneInterval&&viewer&&!viewFailed){viewer.update(active.id,state,getData(),sceneConfig());sceneAccumulator=Math.max(0,sceneAccumulator-sceneInterval*Math.floor((sceneAccumulator+1e-6)/sceneInterval));sceneUpdated=true;}if(uiAccumulator>=.1||!running){syncControls();refresh({scene:!sceneUpdated});uiAccumulator=0;}}else{state.t=(state.t||0)+dt*speed*(active.playSeconds?duration(active,state,getData())/active.playSeconds:(active.timeScale||1));let d=getData();const max=duration(active,state,d);if(state.t>=max){if(config.loop||active.visualOnly){state.t=state.t%max;}else{state.t=max;running=false;save();}d=getData();}if(active.id==='oscillation')updateCircle($('#shmCirclePanel'),state,d,getLocale());if(sceneAccumulator+1e-6>=sceneInterval){if(viewer&&!viewFailed&&!linkedOscillator()){viewer.update(active.id,state,d,sceneConfig());sceneUpdated=true;}sceneAccumulator=Math.max(0,sceneAccumulator-sceneInterval*Math.floor((sceneAccumulator+1e-6)/sceneInterval));}if(uiAccumulator>=.10||!running){refresh({scene:!sceneUpdated});uiAccumulator=0;}}}}catch(error){renderErrors.push(String(error));recoverRenderer(error);if(active)refresh();toast('Đã chuyển sang chế độ sơ đồ.');}}
$('#dialog').addEventListener('close',()=>{pendingClearId=null;pendingSession=null;restoreDialogFocus();});
if(!Array.isArray(prefs.favorites))prefs.favorites=[];if(!Array.isArray(prefs.recent))prefs.recent=[];prefs.progress=prefs.progress||{};document.documentElement.style.setProperty('--text-scale',prefs.textSize);installMathObserver(document);route();requestAnimationFrame(animate);

const assistantLibrary=libraryContext(publishedExperiments);
const assistantContext=()=>level3Workspace?level3Workspace.getContext():level3PendingActivity?pendingLevel3Context():practicePendingId?{id:practicePendingId,catalogId:practicePendingId,title:experiments.find(e=>e.id===practicePendingId).shortTitle,conditions:'Experiment equipment is loading',columns:[],measurements:[]}:active?{id:active.id,title:active.title,catalog:assistantLibrary,formula:active.formula,conditions:active.limit,configuration:{electricMode:active.id==='electric'?electricModes[config.mode]:undefined,capacitorMode:active.id==='capacitor'?config.capMode:undefined},parameters:active.params.map(p=>({key:p.key,label:p.label,value:state[p.key],unit:p.unit})),columns:active.headers,measurements:rows.slice(-12).map(r=>r.values)}:assistantLibrary;
assistant=new LabAssistant({getContext:assistantContext});
installConversationNavigation({assistant,document,window});
installLanguageUI();
document.addEventListener('quanh-locale-change', ({detail: {locale}}) => {
  refreshInteractiveHeading?.();
  const directEntry = $('[data-action=direct-setup]');
  if (directEntry) directEntry.textContent = directEntryLabel(locale);
  if (active) syncDirectRange();
});

// Update presentation only: keep the scene, camera, clock, controls and measurements.
document.addEventListener('change',event=>{
 const input=event.target,key=input.dataset?.visualSetting;if(!key||!active)return;
 const previous=visualSettings.mode;visualSettings=updateVisualSetting(visualSettings,key,input.type==='checkbox'?input.checked:input.value);
 const persisted=saveVisualSettings(visualStorage(),visualSettings);
 if(key==='mode'&&visualSettings.mode==='classroom'&&mode!=='present')setLayout('present');
 else if(key==='mode'&&previous==='classroom'&&mode==='present')setLayout(priorLayout?.mode||'explore');
 else refresh();
 const status=document.querySelector('.visual-settings-status');if(status)status.textContent=persisted?'Đã lưu hiển thị. Thông số và số liệu được giữ.':'Đã áp dụng cho phiên này; trình duyệt chưa lưu được tùy chọn.';
});

window.addEventListener('resize',()=>{if(active)updateObservation($('#conceptObservation'),linkedOscillator()?null:viewer?.model?.group,active.id,getLocale(),{initialOpen:false});});

// Keep native playback disclosure expanded on desktop and compact on phones.
const playbackViewport=globalThis.matchMedia?.('(max-width: 620px)');
playbackViewport?.addEventListener?.('change',event=>{const options=$('.playback-options');if(options)options.open=!event.matches;});
