import {mountThermalComparison} from './thermal-comparison.js?v=92';
import {calculateThermalProperty,renderThermalCalculation,showThermalCalculation,thermalCalculationMessage} from './thermal-analysis.js?v=92';
import {readSessionArchives,archiveAndReplaceSession} from './session-archive.js?v=91';
import {planThermalPlacement,planAssistedStir} from './thermal-assist.js?v=93';
import {resolveTranslation,resolveRotation} from './thermal-motion.js?v=89';
import {icePortionSummary} from './thermal-ice-portions.js?v=89';
import {validateCupPose,sweepCupPose,validateToolPose,sweepToolPose,benchRestPose} from './thermal-spatial.js?v=89';
import {cupPourCapacity,waterLevel,sampleDimensions,vesselGeometry} from './thermal-geometry.js?v=87';
import {createState as createThermalState,defaultConfig,applyAction,step,observe,validateState,cupRefillCapacityKg,MODEL_VERSION} from './thermal-physics.js?v=93';
import {renderPilotShell,refreshThermalStage,installThermalHitTargets,pickThermalTool,refreshThermalReadouts} from './thermal-view.js?v=97';
import {getThermalProtocol,evaluateEvidence} from './thermal-protocol.js?v=84';
import {initialPositions,safePositions,targetAt,probePlacementAt,waterSurfaceY,pourTargetAt,cupSpoutAt,sampleFitsAt,GEOMETRY_VERSION} from './thermal-apparatus.js?v=89';
import {installInteractionCore,makeEvent} from './interaction-core.js?v=89';
import {readingFromObservation} from './measurement-engine.js?v=93';
import {newSession,newTrial,currentTrial,parseSession,serializeSession,exportCSV,renderNotebook,refreshNotebook,SESSION_MAX_CHARS,SESSION_WARNING_CHARS,SESSION_FILE_MAX_BYTES} from './data-notebook.js?v=93';
import {getLocale,onLocaleChange} from '../i18n.js?v=54';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone=value=>structuredClone(value);
const createState=(...args)=>({...createThermalState(...args),apparatusGeometryVersion:GEOMETRY_VERSION});
const calibrateState=s=>s.apparatusGeometryVersion||!waterLevel(s).valid?s:{...s,apparatusGeometryVersion:GEOMETRY_VERSION};
export function mountThermalPilot(host,{activity='ice',storage,legacySession,onContext=()=>{}}={}){
 if(!['ice','solid'].includes(activity))throw new RangeError('Unknown thermal activity');
 const legacyJSON=legacySession?.schema==='thpt.session.v1'
  &&legacySession.id==='calorimetry'&&Array.isArray(legacySession.rows)
  ?JSON.stringify(legacySession,null,2):null;
 let locale=getLocale(),state=createState(activity,activity==='ice'?{iceMassKg:.1}:{} ),session=newSession(activity),positions=initialPositions(state,activity==='ice'?.01:.02),angle=0,selected='calorimeter',running=false,speed=1,zoom=800/950,core,hitCleanup,frame,last=0,accumulator=0,lastTrace=-1,disposed=false,status='',history=[],future=[],saveTimer,storageError=false,originalExported=false,originalRawText='',geometryBackupId=null,legacyGeometry=false,pieceMassKg=activity==='ice'?.01:.02,lastSaveReal=0,refreshFrame=0,interacting=false,dirty=true;
 let comparison=null,comparisonTimer=0;
 let assistFrame=0,assisting=false,assistedPour=false,pourDose=null,sessionNearFull=false,capacitySnapshotJSON='';
 let threeView=null,threeGeneration=0,requestedView='3d',actualView='2d',threeCamera=null,viewNotice='';
 let committedPositions=clone(positions),committedAngle=0,cameraBox=null,flowing=false,flowEnd={x:410,y:426};
 const key='quanh-l3-calorimetry-'+activity+'-v1',e=()=>/^en/i.test(locale),t=(vi,en)=>e()?en:vi,q=s=>host.querySelector(s),trial=()=>currentTrial(session);
 try{if(storage?.getItem('quanh-l3-view-v1')==='2d')requestedView='2d';const savedCamera=storage?.getItem('quanh-l3-camera-'+activity+'-v1');if(savedCamera&&savedCamera.length<3000)threeCamera=JSON.parse(savedCamera);}catch{}
 const initialConditions=s=>({waterMassKg:0,waterTempK:s.config.waterTempC+273.15,iceMassKg:0,iceTempK:273.15,solidMassKg:s.solid.massKg,solidTempK:s.solid.tempC+273.15,calorimeterHeatCapacityJPerK:s.config.calorimeterHeatCapacityJPerK,mixingIntensity:0});
 newTrial(session,activity,initialConditions(state));
 try{const stored=storage?.getItem(key);if(stored){originalRawText=stored;const parsed=parseSession(stored,{activity,validateState:s=>validateState(s).valid});session=parsed.session;sessionNearFull=stored.length>=SESSION_WARNING_CHARS;capacitySnapshotJSON=sessionNearFull?stored:'';state=clone(session.physicalState);pieceMassKg=session.apparatusState.icePieceMassKg??.02;geometryBackupId=session.apparatusState.geometryBackupId??null;if(session.apparatusState.geometryVersion!==GEOMETRY_VERSION||!state.apparatusGeometryVersion&&!geometryBackupId)preserveGeometryBackup(originalRawText);else if(geometryBackupId)originalRawText=storage?.getItem(geometryBackupKey())||'';else originalRawText='';state=calibrateState(state);positions=safePositions(session.apparatusState?.positions);angle=Number.isFinite(session.apparatusState?.cupAngleRad)?session.apparatusState.cupAngleRad:0;cameraBox=session.apparatusState?.camera||null;if(cameraBox)zoom=800/cameraBox.width;lastTrace=Math.floor(state.timeS);status=legacyGeometry&&storageError?t('Chưa sao lưu được bản trước hiệu chuẩn; tải bản gốc trước khi thay phiên.','Could not save the pre-calibration copy; download the original before replacing it.'):legacyGeometry?t('Đã giữ bản trước hiệu chuẩn. Dùng Đưa dụng cụ về giá nếu vị trí cũ không còn phù hợp.','Pre-calibration backup retained. Use Return tool to its rest if an old position no longer fits.'):t('Đã mở lại phiên trên thiết bị.','Restored this device’s session.');}}catch{storageError=true;status=t('Phiên lưu chưa đọc được. Bản lưu cũ vẫn được giữ; hãy tải bản sao trước khi lưu phiên mới.','Saved session could not be read. It is retained; export a backup before saving a new session.');}
 function geometryBackupKey(){return key+'-pre-calibration-'+encodeURIComponent(session.sessionId)+'-'+geometryBackupId;}
 function preserveGeometryBackup(raw){legacyGeometry=true;originalRawText=raw;geometryBackupId=Date.now();try{while(storage?.getItem(geometryBackupKey())!==null&&storage?.getItem(geometryBackupKey())!==undefined)geometryBackupId++;storage?.setItem(geometryBackupKey(),raw);if(!storage||storage.getItem(geometryBackupKey())!==raw)throw Error('backup');}catch{geometryBackupId=null;storageError=true;}}
 const icePieceKg=()=>pieceMassKg;
 const reasonCopy={
  'vessel-not-placed':['Hãy đặt nhiệt lượng kế vào bàn trước.','Place the calorimeter first.'],
  'outside-vessel':['Vật chưa ở trong miệng bình; khối lượng trong bình không đổi.','The object is outside the vessel; its contents did not change.'],
  'probe-not-in-water':['Đầu dò chưa nhúng vào nước; không đọc được nhiệt độ nước.','The probe is not immersed in water.'],
  'no-liquid-to-stir':['Chưa có chất lỏng trong bình để khuấy.','There is no liquid to stir.'],
  'use-tongs':['Dùng kẹp gắp vật trước khi chuyển vào bể hoặc nước.','Pick up the sample with tongs before transferring it.'],
  'no-water':['Chưa có nước trong nhiệt lượng kế.','The calorimeter has no water.'],
  'vessel-full':['Bình không đủ chỗ cho vật; thao tác chưa được thực hiện.','The sample does not fit; the action was not applied.'],
  'water-spilled':['Có nước tràn; khối lượng và nhiệt lượng tràn đã được ghi lại.','Water spilled; its mass and energy are accounted for.'],
  'cup-empty':['Cốc đã hết nước.','The beaker is empty.'],
  'balance-occupied':['Cân đang có dụng cụ. Hãy lấy dụng cụ ra trước khi cân mẫu khác.','Remove the item on the balance before weighing another.'],
  'upright-first':['Dựng thẳng cốc trước khi di chuyển.','Set the beaker upright before moving it.'],
  'ice-stock-exceeded':['Khay không còn đủ khối lượng đá đã chọn.','The tray has insufficient ice.'],
  'invalid-payload':['Giá trị thao tác không hợp lệ.','Invalid action value.']
 };
 function message(text){status=text;const node=q('#l3Status');if(node&&node.textContent!==text)node.textContent=text;}
 function physicalConditions(type,p,before){const c=trial().conditionsSI;if(type==='pour'&&trial().conditionsSI.waterMassKg>0&&trial().events.some(x=>x.accepted&&!x.undone&&(x.actionType==='add-ice'||x.actionType==='move-solid'&&x.payloadSI?.target==='water'))){c.setupChangedDuringExchange=true;}if(type==='add-ice'&&p.target==='vessel'){if(!c.iceMassKg){c.waterMassKg=before.waterMassKg;c.waterTempK=before.waterTempC+273.15;}c.iceMassKg+=p.massKg;}if(type==='move-solid'&&p.target==='water'){c.waterMassKg=before.waterMassKg;c.waterTempK=before.waterTempC+273.15;c.solidMassKg=before.solid.massKg;c.solidTempK=before.solid.tempC+273.15;}if(type==='stir')c.mixingIntensity=Math.max(c.mixingIntensity||0,state.mixingIntensity);const lost=state.spillMassKg-before.spillMassKg;if(lost>1e-10&&(type==='add-ice'||type==='move-solid'&&p.target==='water'||c.iceMassKg>0)){c.spillMassKg=(c.spillMassKg||0)+lost;c.setupChangedDuringExchange=true;}}
 function appendEvent(type,p,result){const event=makeEvent({sessionId:session.sessionId,simTimeS:state.timeS,actionType:type,targetId:p.target||p.placement||selected,payloadSI:p,accepted:result.ok,reason:result.reason});const events=trial().events,lastEvent=events.at(-1);if(type==='pour'&&result.ok&&lastEvent?.actionType==='pour'&&lastEvent.accepted&&lastEvent.targetId===event.targetId&&Math.floor(lastEvent.simTimeS)===Math.floor(event.simTimeS)){lastEvent.payloadSI.massKg+=p.massKg;}else if(events.length<5000)events.push(event);else{running=false;message(t('Nhật ký đã đầy. Xuất phiên rồi tạo lượt mới.','The event log is full. Export the session and start a new trial.'));return false;}return true;}
 function act(type,p={},quiet=false){if(sessionNearFull){capacityMessage();return false;}if(trial().events.length>=5000){running=false;message(t('Nhật ký đã đầy. Xuất phiên rồi tạo lượt mới.','The event log is full. Export the session and start a new trial.'));return false;}if(type==='place-vessel'&&p.placed&&!validateToolPose('calorimeter',initialPositions(state,pieceMassKg).calorimeter,{...state,vesselPlaced:true},icePieceKg()).valid){appendEvent(type,p,{ok:false,reason:'vessel-does-not-fit'});message(t('Bình không vừa vị trí bố trí hiện tại. Chọn dung tích phù hợp với bàn dụng cụ.','The vessel does not fit this arrangement. Choose a capacity suitable for the bench.'));saveSoon();return false;}if((type==='pour'||type==='place-vessel'&&p.placed)&&!validateCupPose(positions.cup,angle,type==='place-vessel'?{...state,vesselPlaced:true}:state).valid){appendEvent(type,p,{ok:false,reason:'cup-collision'});collisionMessage();saveSoon();return false;}if(session.mode==='assessment'&&['pour','add-ice','move-solid'].includes(type)&&!trial().hypothesis.trim()){message(t('Viết dự đoán trước khi tác động vào mẫu.','Write a prediction before intervening.'));return false;}if(trial().events.length>=5000){running=false;message(t('Nhật ký đã đầy. Xuất phiên rồi tạo lượt mới.','The event log is full. Export the session and start a new trial.'));return false;}if((type==='add-ice'&&p.target==='vessel'&&!sampleFitsAt(positions.ice,state,'ice',p.massKg))||(type==='move-solid'&&p.target==='water'&&!sampleFitsAt({x:positions.tongs.x,y:positions.tongs.y+25},state,'solid'))){appendEvent(type,p,{ok:false,reason:'sample-does-not-fit'});message(t('Mẫu chưa lọt miệng bình. Đưa về giữa miệng bình hoặc chọn viên đá nhỏ hơn.','The sample does not fit the opening. Center it over the mouth or choose a smaller ice piece.'));saveSoon();return false;}const before=state,result=applyAction(state,{actionType:type,payloadSI:p});if(result.ok){if(state.timeS===0){history.push({state:clone(before),eventIndex:trial().events.length,conditionsSI:clone(trial().conditionsSI),positions:clone(committedPositions),angle:committedAngle});if(history.length>32)history.shift();future=[];}state=calibrateState(result.state);if(type==='add-ice'&&Number.isFinite(result.effects?.transferredMassKg))p={...p,massKg:result.effects.transferredMassKg};physicalConditions(type,p,before);committedPositions=clone(positions);committedAngle=angle;}appendEvent(type,p,result);if(!quiet||!result.ok||result.reason!=='ok'){const label=reasonCopy[result.reason];message(label?t(...label):result.ok?t('Thao tác đã được ghi.','Action recorded.'):t('Thao tác chưa phù hợp với dụng cụ hoặc vị trí hiện tại.','This action does not fit the current apparatus or position.'));}saveSoon();if(type!=='pour'||!quiet)refresh();return result.ok;}
 function backup(){session.modelVersion=MODEL_VERSION;session.physicalState=clone(state);session.apparatusState={positions:clone(positions),cupAngleRad:angle,camera:cameraBox,geometryVersion:GEOMETRY_VERSION,icePieceMassKg:pieceMassKg,...(geometryBackupId?{geometryBackupId}:{})};session.locale=locale;return session;}
 function capacityMessage(){running=false;flowing=false;message(t('Phiên đã lớn và đang chỉ đọc để bảo vệ dữ liệu. Chọn Lưu phiên và bắt đầu phiên mới để tiếp tục; số đo và ghi chú cũ được giữ nguyên.','This large session is read-only to protect your data. Choose Archive and start a new session to continue; existing readings and notes are retained.'));}
 function saveNow(){if(storageError||interacting||!dirty)return;if(sessionNearFull&&capacitySnapshotJSON){capacityMessage();dirty=false;return;}try{const text=serializeSession(backup());if(text.length>=SESSION_WARNING_CHARS){sessionNearFull=true;capacitySnapshotJSON=text;capacityMessage();refresh();}storage?.setItem(key,text);dirty=false;}catch{message(t('Chưa lưu được trên thiết bị; hãy xuất JSON để giữ phiên.','Device storage is unavailable; export JSON to keep this session.'));}}
 function saveSoon(){dirty=true;if(interacting||saveTimer)return;saveTimer=setTimeout(()=>{saveTimer=0;saveNow();},running?1000:250);}
 function flushRefresh(){if(refreshFrame){cancelAnimationFrame(refreshFrame);refreshFrame=0;}refreshNow();}
 function refresh(){if(!disposed&&!refreshFrame)refreshFrame=requestAnimationFrame(()=>{refreshFrame=0;refreshNow();});}
 function interactionState(active){if(active&&assistedPour)stopAssist();interacting=active;if(active){clearTimeout(saveTimer);saveTimer=0;}else if(!disposed){flushRefresh();saveSoon();}}

 function viewState(){return {...state,config:{...state.config,icePieceMassKg:icePieceKg(),cupCapacityKg:Math.max(.001,state.config.waterMassKg)}};}
 function syncProbeContact(){if(state.activity==='solid'&&state.solid.location==='water')positions.solid={x:410,y:348-waterLevel(state).objectCenterM*1000};const placement=probePlacementAt(positions.probe,state,positions);if(placement===state.probe.placement)return;const result=applyAction(state,{actionType:'place-probe',payloadSI:{placement}});if(result.ok){state=result.state;if(trial().events.length<5000)appendEvent('place-probe',{placement,derivedFromGeometry:true},result);}}
 function refreshNow(){if(disposed)return;refreshSimpleControls();let original=q('[data-l3-action=export-original]');if(!original){original=document.createElement('button');original.dataset.l3Action='export-original';q('.l3-data-actions')?.append(original);}original.textContent=t('Sao lưu bản gốc','Back up original');original.hidden=!storageError&&!originalRawText;original.textContent=storageError?t('Sao lưu bản gốc','Back up original'):t('Bản trước hiệu chuẩn','Pre-calibration backup');let recover=q('[data-l3-action=recover-cup]');if(!recover){recover=document.createElement('button');recover.dataset.l3Action='recover-cup';q('#l3Context .l3-context-actions')?.append(recover);}recover.textContent=t('Đưa cốc về khay','Return cup to tray');recover.hidden=selected!=='cup'||validateCupPose(positions.cup,angle,state).valid;let toolRecovery=q('[data-l3-action=recover-tool]');if(!toolRecovery){toolRecovery=document.createElement('button');toolRecovery.dataset.l3Action='recover-tool';q('#l3Context .l3-context-actions')?.append(toolRecovery);}toolRecovery.textContent=t('Đưa dụng cụ về giá','Return tool to its rest');toolRecovery.hidden=selected==='cup'||selected==='calorimeter'||selected==='scale'||selected==='solid'&&['bath','water','tongs'].includes(state.solid.location)||!legacyGeometry&&validateToolPose(selected,positions[selected],state,icePieceKg()).valid&&Math.hypot(positions[selected].x-initialPositions(state,pieceMassKg)[selected].x,positions[selected].y-initialPositions(state,pieceMassKg)[selected].y)<1;const portion=q('[data-l3-field=ice-piece]');if(portion&&portion!==document.activeElement)portion.value=String(pieceMassKg*1000);if(portion){portion.max=String(Math.max(0,Math.min(100,state.iceTrayMassKg*1000+1e-9)));portion.disabled=sessionNearFull||state.iceTrayMassKg<.001-1e-12;}portion?.closest('label')?.toggleAttribute('hidden',selected!=='ice');const stock=q('#l3IceStock');if(stock){stock.hidden=selected!=='ice';const summary=icePortionSummary(state),fmt=x=>(x*1000).toLocaleString(locale,{maximumFractionDigits:1});stock.textContent=t('Trong khay: ','Tray: ')+fmt(state.iceTrayMassKg)+' g · '+(summary.hasLedger?t('Đã thả: ','Added: ')+summary.addedCount+t(' viên',' pieces')+(summary.legacyAggregateCount?t(' + phần đá phiên cũ',' + legacy ice'):''):state.iceMassKg>0?t('Có phần đá từ phiên cũ','Contains legacy ice'):t('Chưa thả đá','No ice added'))+t(' · Đá còn trong bình: ',' · Ice remaining: ')+fmt(state.iceMassKg)+' g';}for(const chip of host.querySelectorAll('[data-l3-ice-size]')){chip.disabled=sessionNearFull||Number(chip.dataset.l3IceSize)/1000>state.iceTrayMassKg+1e-12;chip.setAttribute('aria-pressed',String(Math.abs(Number(chip.dataset.l3IceSize)/1000-pieceMassKg)<1e-12));}q('.l3-ice-sizes')?.toggleAttribute('hidden',selected!=='ice');syncProbeContact();const obs=observe(state);threeView?.update({state:viewState(),positions,angle,selected,flowing,flowEnd,running,locale,observation:obs,paintNow:true});(actualView==='2d'?refreshThermalStage:refreshThermalReadouts)(host,viewState(),{positions,cupAngleDeg:angle*180/Math.PI,selectedTool:selected,locale,observation:obs,scaleReadingKg:obs.scaleReadingKg,pouring:flowing,pourTarget:flowEnd});q('[data-l3-action=pause]').textContent=running?t('Tạm dừng','Pause'):t('Tiếp tục','Resume');q('[data-l3-action=undo]').disabled=!history.length||running;q('[data-l3-action=redo]').disabled=!future.length||running;q('.l3-tilt').hidden=selected!=='cup';q('.l3-precise').hidden=selected==='scale';for(const button of host.querySelectorAll('.l3-context-actions [data-l3-action]')){const a=button.dataset.l3Action;button.hidden=a==='recover-tool'?toolRecovery.hidden:a==='recover-cup'?selected!=='cup'||validateCupPose(positions.cup,angle,state).valid:a==='prepare-ice-tray'?selected!=='ice':a==='place-vessel'?selected!=='calorimeter':a==='heat'?!['tongs','solid'].includes(selected):a==='stir'?selected!=='stirrer':a==='immerse-probe'||a==='withdraw-probe'?selected!=='probe':a==='tare'||a==='empty-pan'?!['scale','ice','cup','solid'].includes(selected):a==='drop'?!['ice','solid','tongs','cup','probe'].includes(selected):false;}const s=q('#l3Status');if(s&&status)s.textContent=status;if(obs.valid&&!obs.representative&&s&&!status)s.textContent=t('Nước chưa đồng đều; số đo tại đầu dò có thể chưa đại diện cả bình.','The liquid is not uniform; this local reading may not represent the whole vessel.');}
 function saveThreeCamera(camera){threeCamera=camera;try{if(camera)storage?.setItem('quanh-l3-camera-'+activity+'-v1',JSON.stringify(camera));}catch{}}
 function disposeThree(){threeGeneration++;if(threeView){saveThreeCamera(threeView.getCamera?.());threeView.destroy();threeView=null;}}
 function rendererControls(){q('.l3-camera-focus')?.toggleAttribute('hidden',actualView!=='3d');const root=q('.l3-pilot');if(root)root.dataset.renderer=actualView;for(const b of host.querySelectorAll('[data-l3-view]'))b.setAttribute('aria-pressed',String(b.dataset.l3View===(actualView==='loading'?requestedView:actualView)));for(const b of host.querySelectorAll('[data-l3-camera-mode]'))b.hidden=actualView!=='3d';const label=q('#l3ViewStatus');if(label)label.hidden=!(viewNotice||actualView==='loading');label.textContent=viewNotice||(actualView==='loading'?t('Đang mở bàn 3D…','Opening the 3D bench…'):'');}
 function setRenderer(mode,{persist=true}={}){stopAssist();
  disposeThree();requestedView=mode;viewNotice='';if(persist)try{storage?.setItem('quanh-l3-view-v1',mode);}catch{}
  const canvasHost=q('#l3ThreeHost'),svg=q('#l3Stage');if(!canvasHost||!svg)return;
  canvasHost.replaceChildren();svg.toggleAttribute('hidden',mode==='3d');canvasHost.hidden=mode!=='3d';actualView=mode==='3d'?'loading':'2d';rendererControls();
  if(mode==='2d'){hitCleanup?.();hitCleanup=installThermalHitTargets(svg);refresh();return;}
  if(!document.querySelector('#level3ThermalThreeStyle')){const sheet=document.createElement('link');sheet.id='level3ThermalThreeStyle';sheet.rel='stylesheet';sheet.href='l3/thermal-three.css?v=93';document.head.append(sheet);}
  const generation=threeGeneration;
  const unavailable=()=>queueMicrotask(()=>{if(disposed||generation!==threeGeneration)return;setRenderer('2d',{persist:false});viewNotice=t('Không mở được không gian 3D trên thiết bị này. Sơ đồ 2D vẫn giữ nguyên phiên và số đo; bạn có thể chọn 3D để thử lại.','The 3D view is unavailable on this device. The 2D diagram retains your session and readings; select 3D to retry.');rendererControls();});
  import('./thermal-three.js?v=93').then(({mountThermalThree})=>{if(disposed||generation!==threeGeneration||!canvasHost.isConnected)return;threeView=mountThermalThree(canvasHost,{activity,locale,positions,initialCamera:threeCamera,getState:()=>viewState(),getAngle:()=>angle,getSelected:()=>selected,onMove:move,onDrop:drop,onRotate:rotate,onStir:stir,canStart:id=>!assisting&&canMove(id),onSelect:id=>{selected=id;refresh();},onCancel:()=>{running=false;flowing=false;message(t('Đã dừng thao tác; giữ những thay đổi đã xảy ra.','Interaction stopped; previous physical changes are retained.'));refresh();},onCamera:saveThreeCamera,onInteractionState:interactionState,onUnavailable:unavailable});actualView='3d';for(const b of host.querySelectorAll('[data-l3-camera-mode]'))b.setAttribute('aria-pressed',String(b.dataset.l3CameraMode==='apparatus'));rendererControls();refresh();}).catch(unavailable);
 }
 function canStopPour(){return assistedPour||running&&state.cupWaterMassKg>0&&cupPourCapacity(state,angle).canPour&&validateCupPose(positions.cup,angle,state).valid;}
 function haltPour(){running=false;flowing=false;stopAssist();running=false;clearTimeout(saveTimer);saveTimer=0;dirty=true;saveNow();refresh();}
 function cancelOperation(){haltPour();message(t('Đã dừng thao tác. Các thay đổi đã thực hiện được giữ lại.','Action stopped. Changes already made are retained.'));}
 function escapeAssistance(event){if(event.key==='Escape'&&assisting&&!document.querySelector('dialog[open]')){event.preventDefault();event.stopPropagation();cancelOperation();}}
 function stopAssist(){pourDose=null;if(assistFrame)cancelAnimationFrame(assistFrame);assistFrame=0;assisting=false;q('#l3SimpleActions')?.setAttribute('aria-busy','false');if(assistedPour){running=false;flowing=false;assistedPour=false;rotate('cup',0);running=false;}interacting=false;}
 function assistError(reason){if(reason==='event-limit'){message(t('Nhật ký đã đầy. Xuất phiên rồi tạo lượt mới.','The event log is full. Export the session and start a new trial.'));return;}message((reasonCopy[reason]?t(...reasonCopy[reason]):['water-too-shallow','stirrer-not-immersed'].includes(reason)?t('Nước quá cạn để nhúng dụng cụ. Rót thêm nước trước.','The water is too shallow. Pour more water first.'):t('Đường đưa dụng cụ đang bị chắn. Bạn có thể kéo thủ công hoặc đưa dụng cụ về giá trong Điều chỉnh.','The path is blocked. Drag manually or return the tool to its rest under Adjustments.')));refresh();}
 function remainingDoseKg(){
  return Math.max(0,pourDose.targetKg-(pourDose.sourceStartKg-state.cupWaterMassKg));
 }
 function completeDose(){
  const movedG=(pourDose.sourceStartKg-state.cupWaterMassKg)*1000;
  const spilledG=Math.max(0,state.spillMassKg-pourDose.spillStartKg)*1000;
  haltPour();
  const grams=value=>value.toLocaleString(locale,{maximumFractionDigits:3})+' g';
  const spill=spilledG>1e-6?t(' Lượng tràn trong lúc rót là ',' Mass spilled while pouring was ')+grams(spilledG)+'.':'';
  message(t('Đã rót từ cốc ','Transferred from the beaker ')+grams(movedG)+'.'+spill);
 }
 function pourStep(seconds){
  flowing=false;
  if(angle<=0)return true;
  const available=cupPourCapacity(state,angle);
  if(!available.canPour||!validateCupPose(positions.cup,angle,state).valid){
   if(!pourDose)return true;
   haltPour();
   message(t('Đã dừng rót vì cốc không thể chuyển đủ lượng nước đã chọn.','Pouring stopped before the requested mass because the beaker cannot transfer more water.'));
   return false;
  }
  const spout=cupSpoutAt(positions.cup,angle,state),target=pourTargetAt(spout,state);
  if(pourDose&&target!=='vessel'){
   haltPour();
   message(t('Đã dừng rót vì miệng cốc lệch khỏi bình.','Pouring stopped because the spout is outside the vessel.'));
   return false;
  }
  flowEnd={x:spout.x,y:target==='vessel'?Math.max(spout.y,waterSurfaceY(state)):426};
  const requestedKg=pourDose?remainingDoseKg():Infinity;
  const massKg=Math.min(requestedKg,state.cupWaterMassKg,available.pourableMassKg,.035*Math.max(0,Math.sin(angle))*seconds);
  if(massKg<=0)return true;
  flowing=act('pour',{massKg,target},true);
  if(pourDose&&!flowing){haltPour();return false;}
  return true;
 }
 function operateBalance(action){
  if(canStopPour())return;
  if(action==='zero-balance'){
   selected='scale';
   if(activity==='ice'&&state.scale.load==='none'&&!act('load-scale',{item:'pan'}))return;
   if(act('tare'))message(t('Đã đặt cân về 0 với vật đang trên đĩa cân.','The balance is zeroed with its current load.'));
   return;
  }
  const clearing=action==='clear-balance';
  const id=clearing?state.scale.load:action==='weigh-cup'?'cup':action==='weigh-ice'?'ice':'tongs';
  if(clearing&&id==='solid'){
   simpleAction('grip');
   return;
  }
  if(!['ice','tongs','cup'].includes(id)||!canMove(id))return;
  const plan=planThermalPlacement(id,clearing?'rest':'scale',{state,positions,angle,pieceMassKg});
  followPlan(plan,()=>{
   if(!clearing){drop(id,positions[id]);return;}
   message(t('Đã lấy dụng cụ ra khỏi cân. Giá trị trừ bì được giữ.','The item is off the balance. The tare is retained.'));
  });
 }
 function followPlan(plan,done=()=>{}){
  if(!plan.valid){assistError(plan.reason);return;}
  stopAssist();core?.cancel();threeView?.cancel?.();running=false;assisting=true;q('#l3SimpleActions')?.setAttribute('aria-busy','true');interacting=true;selected=plan.id;
  const points=[clone(positions[plan.id]),...plan.path],lengths=points.slice(1).map((p,i)=>Math.hypot(p.x-points[i].x,p.y-points[i].y)),total=lengths.reduce((a,b)=>a+b,0)||1,start=performance.now(),duration=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches?0:plan.target==='stir'?900:500;
  let previousSegment=0;
  function frame(now){if(disposed)return;const u=duration===0?1:Math.min(1,(now-start)/duration),distance=u*total;let walked=0,index=0;while(index<lengths.length-1&&walked+lengths[index]<distance){walked+=lengths[index++];}
   // Process every skipped corner before the interpolated point, even on a slow frame.
   for(;previousSegment<index;previousSegment++)move(plan.id,points[previousSegment+1]);
   const ratio=Math.min(1,Math.max(0,(distance-walked)/(lengths[index]||1))),a=points[index],b=points[index+1],wanted={x:a.x+(b.x-a.x)*ratio,y:a.y+(b.y-a.y)*ratio};move(plan.id,wanted);
   if(Math.hypot(positions[plan.id].x-wanted.x,positions[plan.id].y-wanted.y)>.1){stopAssist();assistError('path-blocked');saveSoon();return;}
   if(u<1)assistFrame=requestAnimationFrame(frame);else{assistFrame=0;assisting=false;q('#l3SimpleActions')?.setAttribute('aria-busy','false');interacting=false;appendEvent('assisted-placement',{target:plan.id,destination:plan.target,method:'named-target',pathM:plan.path.map(p=>({x:(p.x-400)/1000,y:(348-p.y)/1000}))},{ok:true,reason:'validated-path'});done();if(plan.target==='vessel'||plan.target==='stir')threeView?.focusTool?.('calorimeter');else if(plan.target==='scale')threeView?.focusTool?.('scale');committedPositions=clone(positions);saveSoon();refresh();}
  }assistFrame=requestAnimationFrame(frame);refresh();
 }
 function simpleAction(action){
  if(action==='cancel'&&assisting){cancelOperation();return;}
  if(action==='bath'&&state.solid.location==='bath'&&running){running=false;message(t('Đã tạm dừng gia nhiệt.','Heating paused.'));refresh();return;}
  if(action==='pour'&&canStopPour()){haltPour();return;}
  if(assisting)return;
  if(action==='restart'){nextTrial();return;}
  if(action==='configure'){const details=q('.l3-trial-settings');if(details)details.open=true;const input=q('[data-l3-config=waterMassKg]');input?.scrollIntoView({block:'center',behavior:'auto'});input?.focus({preventScroll:true});message(t('Chọn lượng nước rồi áp dụng cho lượt mới. Lượt hiện tại vẫn được giữ.','Choose a water quantity and apply it to a new trial. The current trial is retained.'));return;}
  if(sessionNearFull){capacityMessage();return;}
  if(trial().events.length>=4998){assistError('event-limit');return;}
  if(action==='refill'){
   if(canStopPour())return;
   const massKg=cupRefillCapacityKg(state);
   if(massKg<=1e-10)return;
   if(angle!==0)rotate('cup',0);
   if(angle!==0||!validateCupPose(positions.cup,0,state).valid){assistError('upright-first');return;}
   selected='cup';
   if(act('refill-cup',{massKg})){
    const format=(value,digits)=>value.toLocaleString(locale,{maximumFractionDigits:digits});
    message(t('Đã châm ','Added ')+format(massKg*1000,3)+t(' g nước ở ',' g of water at ')+format(state.config.waterTempC,1)+t(' °C vào cốc.',' °C to the beaker.'));
    saveNow();refresh();
   }
   return;
  }
  if(['add-ice','vessel'].includes(action)&&session.mode==='assessment'&&!trial().hypothesis.trim()){message(t('Viết dự đoán trước khi thêm mẫu.','Write your prediction before adding a sample.'));return;}
  if(action==='place'){positions.calorimeter=initialPositions().calorimeter;if(act('place-vessel',{placed:true}))selected='cup';refresh();return;}
  if(action==='pour'||action==='dose'){
   if(assistedPour){stopAssist();saveSoon();refresh();return;}
   if(!state.vesselPlaced||pourTargetAt(cupSpoutAt(positions.cup,100*Math.PI/180,state),state)!=='vessel'||!sweepCupPose(positions.cup,positions.cup,{from:angle,to:100*Math.PI/180},state).valid){assistError('pour-path-blocked');return;}
   if(session.mode==='assessment'&&!trial().hypothesis.trim()){message(t('Viết dự đoán trước khi rót nước.','Write your prediction before pouring.'));return;}
   if(action==='dose'){
    const field=q('#l3PourDose'),massKg=Number(field.value)/1000;
    if(!field.value||!field.validity.valid||!Number.isFinite(massKg)||massKg<=0||massKg>state.cupWaterMassKg+1e-12){message(t('Nhập khối lượng dương và không vượt lượng nước còn trong cốc.','Enter a positive mass within the water remaining in the beaker.'));field.focus();return;}
    const angleToPour=100*Math.PI/180,available=cupPourCapacity(state,angleToPour).pourableMassKg;
    if(massKg>available+1e-12){message(t('Góc rót hiện tại không chuyển được đủ lượng đã chọn. Giảm khối lượng cần rót.','This tilt cannot transfer the requested amount. Reduce the pour mass.'));return;}
    pourDose={sourceStartKg:state.cupWaterMassKg,targetKg:Math.min(massKg,available,state.cupWaterMassKg),spillStartKg:state.spillMassKg};
   }
   selected='cup';rotate('cup',100*Math.PI/180);assistedPour=true;running=true;message(pourDose?t('Đang rót lượng nước đã chọn. Bạn có thể dừng bất cứ lúc nào.','Pouring the selected amount. You can stop any time.'):t('Đang rót. Nhấn Dừng rót khi đủ nước.','Pouring. Press Stop pouring when enough water has transferred.'));refresh();return;
  }
  if(action.startsWith('weigh-')||action==='clear-balance'||action==='zero-balance'){operateBalance(action);return;}
  if(action==='bath'&&state.solid.location==='bath'){running=!running;message(running?t('Mẫu đang được gia nhiệt trong bể. Dùng nhiệt kế để theo dõi trước khi gắp ra.','The sample is heating in the bath. Use the thermometer before lifting it out.'):t('Đã tạm dừng gia nhiệt.','Heating paused.'));refresh();return;}
  if(action==='stir'){
   if(canStopPour())return;
   followPlan(planAssistedStir({state,positions,pieceMassKg}),()=>{stir(1);message(t('Đã khuấy một vòng. Theo dõi đầu dò khi nước trộn đều dần.','One turn complete. Watch the probe as the water mixes.'));});
   return;
  }
  if(assistedPour){stopAssist();saveSoon();}
  let id=action==='align'?'cup':action==='add-ice'?'ice':['probe','withdraw','probe-sample'].includes(action)?'probe':'tongs';
  if(!canMove(id))return;
  const target=action==='align'?'pour':action==='withdraw'?'rest':action==='probe-sample'?'held-sample':action==='grip'?'sample':action==='bath'||action==='probe'&&activity==='solid'&&state.solid.location==='bath'?'bath':'vessel';
  followPlan(planThermalPlacement(id,target,{state,positions,angle,pieceMassKg}),()=>{if(id!=='cup')drop(id,positions[id]);else message(t('Cốc đã sẵn sàng. Nhấn Rót nước; nhấn lần nữa để dừng.','Beaker ready. Press Pour water; press again to stop.'));});
 }
 function refreshSimpleControls(){const main=q('#l3MainAction');if(!main)return;
  if(assistedPour&&state.cupWaterMassKg<=0){stopAssist();saveSoon();}
  const pouring=canStopPour(),empty=state.cupWaterMassKg<=1e-10;
  const aimed=state.vesselPlaced&&pourTargetAt(cupSpoutAt(positions.cup,100*Math.PI/180,state),state)==='vessel'&&sweepCupPose(positions.cup,positions.cup,{from:angle,to:100*Math.PI/180},state).valid;
  const action=pouring?'pour':!state.vesselPlaced?'place':empty?(state.config.waterMassKg>0?'refill':'configure'):!aimed?'align':'pour';
  const labels={place:t('Đặt bình lên bàn','Place the calorimeter'),align:t('Đưa cốc đến bình','Position beaker to pour'),pour:pouring?t('Dừng rót','Stop pouring'):t('Rót nước','Pour water'),refill:t('Châm nước vào cốc','Refill the beaker'),configure:t('Chọn lượng nước cho lượt mới','Set water for a new trial')};
  main.dataset.l3Assist=assisting?'cancel':action;main.textContent=assisting?t('Dừng di chuyển','Stop moving'):labels[action];main.disabled=false;
  const refill=q('#l3RefillCup');
  refill.hidden=empty||cupRefillCapacityKg(state)<=1e-10;
  refill.disabled=sessionNearFull||assisting||pouring;
  refreshInvestigationControls(action);
  const water=q('#l3WaterInventory'),fmt=x=>(x*1000).toLocaleString(locale,{maximumFractionDigits:1}),copy=t('Nước trong cốc: ','Water in beaker: ')+fmt(state.cupWaterMassKg)+t(' g · Trong bình: ',' g · In vessel: ')+fmt(state.waterMassKg)+' g';if(water.textContent!==copy)water.textContent=copy;
  const refillTotal=q('#l3RefillTotal');refillTotal.hidden=!(state.massInKg>0);if(!refillTotal.hidden){const added=t('Đã châm trong lượt: ','Added this trial: ')+fmt(state.massInKg)+' g';if(refillTotal.textContent!==added)refillTotal.textContent=added;}
  const hint=q('#l3NextStep'),next=action==='refill'?t('Châm nước để tiếp tục lượt này và giữ các số đo đã ghi.','Refill to continue this trial with its readings intact.'):state.waterMassKg<=0?t('Rót nước vào bình trước khi thêm mẫu hoặc khuấy.','Pour water into the vessel before adding a sample or stirring.'):t('Nhấn Khuấy nước để nhúng que và khuấy một vòng.','Select Stir water to immerse the rod and stir one turn.');if(hint.textContent!==next)hint.textContent=next;
  const tilt=q('[data-l3-field=cup-angle]');if(tilt)tilt.disabled=sessionNearFull;
  const modeSelect=q('[data-l3-field=mode]');if(modeSelect)modeSelect.disabled=sessionNearFull;
  for(const field of host.querySelectorAll('[data-l3-note],#l3StudentTemperature,[data-l3-mass],[data-l3-calc]'))field.readOnly=sessionNearFull;for(const b of host.querySelectorAll('[data-l3-action=place-vessel],.l3-precise button,[data-l3-action=record],[data-l3-action=calculate],[data-l3-exclude],[data-l3-action=recover-cup],[data-l3-action=recover-tool],[data-l3-action=step],[data-l3-action=drop],[data-l3-action=tare],[data-l3-action=empty-pan],[data-l3-action=heat],[data-l3-action=stir],[data-l3-action=immerse-probe],[data-l3-action=withdraw-probe]'))b.disabled=sessionNearFull;
  if(sessionNearFull){main.dataset.l3Assist='restart';main.textContent=t('Lưu phiên và bắt đầu phiên mới','Archive and start a new session');main.disabled=false;capacityMessage();}
  for(const b of host.querySelectorAll('#l3SimpleActions .l3-sample-operations [data-l3-assist]')){const a=b.dataset.l3Assist;b.disabled=sessionNearFull||assisting||pouring||!state.vesselPlaced||a==='add-ice'&&(state.waterMassKg<=0||state.iceTrayMassKg+1e-12<pieceMassKg)||(a==='stir'||a==='probe'&&!(activity==='solid'&&state.solid.location==='bath'))&&state.waterMassKg<=0;}
  const select=q('#l3QuickPiece');if(select){if(![...select.options].some(o=>Number(o.value)/1000===pieceMassKg)){const option=document.createElement('option');option.value=String(pieceMassKg*1000);option.textContent=option.value+' g';select.append(option);}select.value=String(pieceMassKg*1000);for(const option of select.options)option.disabled=Number(option.value)/1000>state.iceTrayMassKg+1e-12;select.disabled=sessionNearFull||assisting||assistedPour||state.iceTrayMassKg<.001-1e-12;}
  const ice=q('[data-l3-assist=add-ice]');if(ice)ice.textContent=t('Thả ','Add ')+fmt(pieceMassKg)+t(' g đá',' g ice');
  const bath=q('[data-l3-assist=bath]');if(bath)bath.textContent=state.solid.location==='bath'?(running?t('Tạm dừng gia nhiệt','Pause heating'):t('Gia nhiệt mẫu','Heat sample')):t('Đặt vào bể nóng','Place in heating bath');const probe=q('[data-l3-assist=probe]');if(probe)probe.textContent=activity==='solid'&&state.solid.location==='bath'?t('Đo nhiệt độ bể','Measure bath temperature'):t('Nhúng nhiệt kế','Immerse thermometer');
 }
 function refreshInvestigationControls(mainAction){
  const field=q('#l3PourDose');
  if(!field)return;
  const readingLocked=sessionNearFull||assisting||canStopPour();
  const meltConfirmation=q('[data-l3-calc-all-melted]');if(meltConfirmation)meltConfirmation.disabled=sessionNearFull;
  const iceStatus=q('#l3IcePhase');
  if(iceStatus){
   const fmt=value=>value.toLocaleString(locale,{maximumFractionDigits:3});
   const remaining=state.iceMassKg>1e-10
    ? t(' · Trong bình còn ',' · In the vessel ')+fmt(state.iceMassKg*1000)+t(' g đá',' g of ice')
    : trial().conditionsSI.iceMassKg>0?t(' · Đá đã tan hết',' · All added ice has melted'):'';
   const text=t('Đá trong khay ','Ice on the tray ')+fmt(state.iceTrayMassKg*1000)+' g'+remaining;
   if(iceStatus.textContent!==text)iceStatus.textContent=text;
  }
  field.max=String(state.cupWaterMassKg*1000);
  field.disabled=readingLocked||state.cupWaterMassKg<=0;
  q('[data-l3-assist=dose]').disabled=field.disabled||mainAction!=='pour';
  const statusText=mainAction==='pour'?t('Lượng sẽ rời khỏi cốc. Nước tràn được ghi riêng.','This mass leaves the beaker. Spilled water is tracked separately.'):t('Đặt bình và đưa cốc vào vị trí rót trước.','Place the vessel and position the beaker first.');
  const doseHint=q('#l3DoseHint');
  if(doseHint.textContent!==statusText)doseHint.textContent=statusText;
  const balance=q('#l3BalanceTools');
  const occupied=!['none','pan'].includes(state.scale.load);
  for(const button of balance.querySelectorAll('button')){
   const action=button.dataset.l3Assist;
   button.disabled=readingLocked||(action==='clear-balance'?!occupied:action!=='zero-balance'&&occupied);
   if(action==='weigh-solid'&&state.solid.location!=='tongs')button.disabled=true;
   if(action==='probe-sample')button.disabled=readingLocked||state.solid.location!=='tongs';
   if(action==='weigh-ice'&&state.iceTrayMassKg<pieceMassKg)button.disabled=true;
  }
 }
 function buildInvestigationControls(strip){
  const controls=document.createElement('div');
  controls.className='l3-investigation-controls';
  controls.innerHTML=`<details class="l3-dose-tools"><summary>${t('Rót theo khối lượng','Pour a measured amount')}</summary><div class="l3-inline-fields"><label for="l3PourDose">${t('Nước cần rót (g)','Water to pour (g)')}</label><input id="l3PourDose" type="number" min="0.001" step="any" inputmode="decimal" aria-describedby="l3DoseHint"><button type="button" data-l3-assist="dose">${t('Rót lượng đã chọn','Pour selected amount')}</button></div><p class="l3-hint" id="l3DoseHint"></p></details>
  <details id="l3BalanceTools"><summary>${t('Cân dụng cụ và mẫu','Weigh instruments and sample')}</summary><div class="l3-inline-fields"><button type="button" data-l3-assist="weigh-cup">${t('Đặt cốc lên cân','Weigh beaker')}</button><button type="button" data-l3-assist="${activity==='ice'?'weigh-ice':'weigh-solid'}">${activity==='ice'?t('Đặt viên đá lên cân','Weigh ice piece'):t('Đặt mẫu đang kẹp lên cân','Weigh held sample')}</button><button type="button" data-l3-assist="zero-balance">${t('Trừ bì','Tare balance')}</button><button type="button" data-l3-assist="clear-balance">${t('Lấy vật khỏi cân','Clear balance')}</button>${activity==='solid'?`<button type="button" data-l3-assist="probe-sample">${t('Đo nhiệt độ mẫu đang kẹp','Measure held sample temperature')}</button>`:''}</div><p class="l3-hint">${activity==='ice'?t('Trừ bì đĩa rỗng trước khi cân đá. Số chỉ bằng khối lượng trên cân trừ giá trị bì đã lưu.','Tare the empty pan before weighing ice. The reading is the load minus the stored tare.'):t('Gắp mẫu trước khi đặt lên cân. Đọc số chỉ cân bên dưới bàn và tự ghi số đo.','Grip the sample before placing it on the balance. Read the balance below the bench and record the value yourself.')}</p></details>`;
  strip.append(controls);
  if(activity==='ice'){
   const phase=document.createElement('p');phase.id='l3IcePhase';
   q('#l3NextStep').before(phase);
  }
  const repeat=document.createElement('button');
  repeat.type='button';
  repeat.dataset.l3Action='repeat-trial';
  repeat.textContent=t('Lặp lại cấu hình','Repeat setup');
  q('.l3-data-actions').prepend(repeat);
 }
 function simplifyLayout(){
  const strip=document.createElement('section');strip.id='l3SimpleActions';strip.className='l3-simple-actions';strip.setAttribute('aria-busy','false');strip.setAttribute('aria-label',t('Thao tác thí nghiệm','Experiment actions'));
  strip.innerHTML=`<h2 class="l3-actions-heading">${t('Thao tác','Bench controls')}</h2><div class="l3-water-inventory"><strong id="l3WaterInventory"></strong><p id="l3RefillTotal" hidden></p><p id="l3NextStep"></p></div><div class="l3-main-operation"><button type="button" id="l3MainAction" data-l3-assist="place"></button><button type="button" id="l3RefillCup" data-l3-assist="refill" hidden>${t('Châm đầy cốc','Top up the beaker')}</button></div><div class="l3-sample-operations">${activity==='ice'?`<label class="l3-piece-choice">${t('Mỗi viên','Each piece')}<select id="l3QuickPiece">${[1,5,10,20].map(m=>`<option value="${m}">${m} g</option>`).join('')}</select></label><button type="button" data-l3-assist="add-ice"></button>`:`<button type="button" data-l3-assist="grip">${t('Gắp mẫu','Grip sample')}</button><button type="button" data-l3-assist="bath">${t('Đặt vào bể nóng','Place in heating bath')}</button><button type="button" data-l3-assist="vessel">${t('Thả mẫu vào nước','Release sample into water')}</button>`}<button type="button" data-l3-assist="probe">${t('Nhúng nhiệt kế','Immerse thermometer')}</button><button type="button" data-l3-assist="stir"><span aria-hidden="true">⟳</span> ${t('Khuấy nước','Stir water')}</button></div>`;
  q('.l3-tool-column').prepend(strip);buildInvestigationControls(strip);
  const settings=document.createElement('details');settings.id='l3Adjustments';settings.className='l3-adjustments';const summary=document.createElement('summary');summary.textContent=t('Dụng cụ & điều chỉnh','Apparatus & adjustments');settings.append(summary);
  settings.append(q('#l3Tools'),q('#l3Context'),q('#l3Protocol'));q('.l3-tool-column').append(settings);
  const readings=document.createElement('section');readings.className='l3-measurement-column';readings.setAttribute('aria-label',t('Đo và ghi số liệu','Measurements and recording'));
  readings.append(q('#l3Readings'),q('.l3-quick-reading'),q('.l3-time-tools'));q('.l3-workspace').append(readings);
  const view=document.createElement('details');view.className='l3-display-options';const heading=document.createElement('summary');heading.textContent=t('Góc nhìn','View');view.append(heading);
  const toolbar=q('.l3-stage-toolbar'),fit=q('[data-l3-action=fit]');fit.remove();toolbar.append(fit);for(const node of [...toolbar.children]){if(node===fit)continue;if(node.querySelector('[data-l3-action=pause]')){for(const button of [...node.children])if(button.dataset.l3Action!=='pause')view.append(button);}else view.append(node);}toolbar.append(view);
  q('#l3Guided').open=false;
  const gestureHint=q('#l3GestureHint');gestureHint.textContent=t('Kéo trực tiếp dụng cụ trên bàn hoặc dùng các nút di chuyển chính xác bên dưới.','Drag instruments on the bench or use the precision controls below.');summary.after(gestureHint);
  const advancedSetup=q('#l3Notebook>.l3-setup');if(advancedSetup){const details=document.createElement('details');details.className='l3-trial-settings';details.innerHTML=`<summary>${t('Tham số cho lượt mới','New trial parameters')}</summary>`;advancedSetup.before(details);details.append(advancedSetup);}
 }
 function canMove(id){if(sessionNearFull){capacityMessage();return false;}if(id==='ice'&&state.iceTrayMassKg+1e-12<icePieceKg()){message(t('Khay không còn đủ khối lượng đã chọn. Chọn viên nhỏ hơn hoặc bắt đầu lượt mới.','The tray has insufficient ice for this piece. Choose a smaller piece or start a new trial.'));return false;}if(id==='scale'){selected='scale';q('#l3Scale')?.focus({preventScroll:true});refresh();return false;}if(id==='solid'&&(['bath','water','tongs'].includes(state.solid.location)||state.solid.tempC>45)){message(t('Dùng kẹp để cầm và chuyển mẫu.','Use tongs to hold and transfer the sample.'));return false;}if(id==='calorimeter'&&state.vesselPlaced){message(t('Bình đang được giữ cố định ở vị trí làm việc. Tạo lượt mới để bố trí lại.','The calorimeter stays fixed at its working position. Start a new trial to rearrange it.'));return false;}return true;}
 function drop(id,p){if(!canMove(id)){positions[id]=clone(committedPositions[id]);refresh();return;}selected=id;const target=targetAt(p,id==='calorimeter'?{...state,vesselPlaced:true}:state);if(id==='calorimeter'){const placed=target==='calorimeter';act('place-vessel',{placed});if(placed)positions.calorimeter=initialPositions().calorimeter;if(!placed)message(t('Bình ở ngoài vị trí làm việc; chưa thể nhận nước.','The calorimeter is outside its working position.'));}
  else if(id==='ice'){if(target==='scale'){if(act('load-scale',{item:'ice',massKg:icePieceKg()}))positions.ice={x:675,y:154.5-Math.cbrt(icePieceKg()/917)*500};}else{if(act('add-ice',{massKg:icePieceKg(),target:target==='calorimeter'?'vessel':'table'}))positions.ice=initialPositions(state,pieceMassKg).ice;}}
  else if(id==='probe'){const placement=probePlacementAt(p,state,positions);act('place-probe',{placement});}
  else if(id==='stirrer'){if(target!=='calorimeter')act('stop-stir',{});else message(t('Giữ que và vẽ vòng tròn trong nước để khuấy.','Hold the rod and trace circles in the liquid.'));}
  else if(id==='cup'){if(target==='scale'){if(Math.abs(angle)>1e-6){message(t('Dựng thẳng cốc trước khi đặt lên cân.','Set the beaker upright before placing it on the balance.'));}else if(act('load-scale',{item:'cup'}))positions.cup={x:675,y:100.5};}else if(state.scale.load==='cup')act('load-scale',{item:'none'},true);}
  else if(id==='scale'){act('load-scale',{item:'pan'});}
  else if(id==='tongs'||id==='solid'){
   if(id==='tongs'&&state.solid.location!=='tongs'&&Math.hypot(p.x-positions.solid.x,p.y+25-positions.solid.y)<45){if(act('move-solid',{target:'tongs'})){if(state.scale.load==='solid')act('load-scale',{item:'none'},true);positions.tongs={x:positions.solid.x,y:positions.solid.y-25};}}
   else if(id==='tongs'&&state.solid.location!=='tongs'){message(t('Kẹp chưa giữ mẫu. Đưa đầu kẹp đến mẫu rồi gắp trước khi chuyển hoặc cân.','The tongs are empty. Grip the sample before moving or weighing it.'));}
   else if(target==='scale'){if(state.solid.location==='tongs')act('move-solid',{target:'table'});act('load-scale',{item:'solid'});positions.solid={x:675,y:154.5-sampleDimensions(state,'solid').heightM*500};}
   else{const samplePoint=id==='tongs'?{x:p.x,y:p.y+25}:p,actualTarget=targetAt(samplePoint,state),overMouth=state.vesselPlaced&&Math.abs(samplePoint.x-410)<=vesselGeometry(state).outerRadiusM*1000+sampleDimensions(state,'solid').widthM*500&&samplePoint.y<=348,dest=overMouth?'water':actualTarget==='calorimeter'?'water':actualTarget==='bath'?'bath':'table';const rest=dest==='table'?benchRestPose(samplePoint,state):null;if(dest==='table'&&!rest){appendEvent('move-solid',{target:'table'},{ok:false,reason:'blocked-bench-placement'});message(t('Chọn một vùng bàn trống để đặt mẫu; không thả xuyên qua dụng cụ.','Choose a clear bench area; do not release the sample through apparatus.'));saveSoon();refresh();return;}const applied=act('move-solid',{target:dest});if(applied&&dest==='table')positions.solid=rest;if(!applied)positions.solid=clone(committedPositions.solid);if(state.solid.location==='bath')positions.solid={x:280,y:348-bathSampleCenterY()*1000};if(state.solid.location==='water')positions.solid={x:410,y:348-waterLevel(state).objectCenterM*1000};}
  }
  committedPositions=clone(positions);saveSoon();refresh();}
 function bathSampleCenterY(){const d=sampleDimensions(state,'solid'),fraction=Math.min(1,d.densityKgM3/1000);return d.densityKgM3<1000&&fraction*d.heightM<=.074?.086+d.heightM*(.5-fraction):.012+d.heightM/2;}
 function stir(turns){if(probePlacementAt({x:positions.stirrer.x,y:positions.stirrer.y+10},state,positions)!=='water'){message(t('Đưa đầu que vào trong bình trước khi khuấy.','Put the rod tip inside the calorimeter first.'));return;}if(act('stir',{turns},true)){running=true;status='';}}
 function collisionMessage(){message(t('Cốc chạm thành bình hoặc mặt bàn. Hãy nhấc cao rồi di chuyển; nếu vị trí cũ không hợp lệ, chọn Đưa cốc về khay.','The cup touches the vessel or bench. Lift it before moving; for an invalid saved position, choose Return cup to tray.'));}
 function rotate(id,radians){if(id!=='cup')return;selected='cup';const wanted=Math.max(0,Math.min(100*Math.PI/180,radians)),motion=resolveRotation(angle,wanted,(from,to)=>sweepCupPose(positions.cup,positions.cup,{from,to},state));angle=motion.angle;if(motion.contact)collisionMessage();if(!cupPourCapacity(state,angle).canPour)flowing=false;if(cupPourCapacity(state,angle).canPour)running=true;saveSoon();refresh();}
 function move(id,p){if(!canMove(id))return;const wanted={...(threeView?.constrainPosition?.(id,p)||p)},motion=resolveTranslation(positions[id],wanted,(from,to)=>id==='cup'?sweepCupPose(from,to,angle,state):sweepToolPose(id,from,to,state,icePieceKg()));positions[id]=motion.position;selected=id;if(motion.contact){if(id==='cup')collisionMessage();else if((id==='ice'||id==='solid'||id==='tongs'&&state.solid.location==='tongs')&&!sampleFitsAt({x:410},state,id==='ice'?'ice':'solid',icePieceKg()))message(t('Mẫu lớn hơn miệng bình. Chọn viên nhỏ hơn hoặc mẫu phù hợp.','The sample is larger than the opening. Choose a smaller piece or sample.'));else message(t('Dụng cụ chạm thành bình hoặc giá đỡ. Nhấc qua miệng bình để đưa vào.','The tool touches the vessel or support. Lift it above the opening to insert it.'));}if(id==='cup'&&state.scale.load==='cup'||id==='ice'&&state.scale.load==='ice'||id==='solid'&&state.scale.load==='solid')act('load-scale',{item:'none'},true);if(id==='tongs'&&state.solid.location==='tongs')positions.solid={x:positions[id].x,y:positions[id].y+25};saveSoon();refresh();}

 function mountComparison(view){
  if(!document.querySelector('#l3ComparisonStyle')){
   const sheet=document.createElement('link');
   sheet.id='l3ComparisonStyle';sheet.rel='stylesheet';sheet.href='l3/thermal-comparison.css?v=92';
   document.head.append(sheet);
  }
  const panel=document.createElement('div');
  panel.id='l3Comparison';
  q('#l3Graph').after(panel);
  comparison=mountThermalComparison(panel,{session,locale,view});
 }
 function queueComparisonUpdate(){
  if(comparisonTimer||!comparison?.getView().open)return;
  comparisonTimer=setTimeout(()=>{
   comparisonTimer=0;
   comparison?.update(session,{traceOnly:true});
  },250);
 }
 function destroyComparison(){
  clearTimeout(comparisonTimer);comparisonTimer=0;
  comparison?.destroy();comparison=null;
 }
 function drawNotebook(){refreshNotebook(q('#l3Notebook'),session,locale);comparison?.update(session);const evidence=evaluateEvidence(activity,session),protocol=getThermalProtocol(activity,locale);q('#l3Evidence').innerHTML=protocol.evidenceCriteria.map(c=>`<li>${evidence.conditions.find(x=>x.id===c.id)?.met?'✓':'○'} ${esc(c.label)}</li>`).join('');}
 function stepTime(dt){if(sessionNearFull){capacityMessage();return;}if(dt<=0)return;history=[];future=[];const n=Math.ceil(dt/.05),h=dt/n;for(let i=0;i<n;i++){
   if(pourStep(h)===false)break;
   syncProbeContact();const spillBefore=state.spillMassKg;state=step(state,h);const meltSpill=state.spillMassKg-spillBefore;if(meltSpill>1e-12){const c=trial().conditionsSI;if(!c.meltingSpillMassKg)message(t('Nước tràn khi đá tan; lượng nước và nhiệt lượng mất đã được ghi.','Melting caused overflow; discharged water and energy are recorded.'));c.meltingSpillMassKg=(c.meltingSpillMassKg||0)+meltSpill;c.spillMassKg=(c.spillMassKg||0)+meltSpill;c.setupChangedDuringExchange=true;}if(Math.floor(state.timeS)>lastTrace){lastTrace=Math.floor(state.timeS);if(trial().trace.length<10000){const obs=observe(state);trial().trace.push({...obs,simTimeS:state.timeS,conditionsSI:clone(trial().conditionsSI)});queueComparisonUpdate();}else{running=false;message(t('Đã đủ dữ liệu thời gian cho lượt này; xuất phiên trước khi tiếp tục.','This trial’s time trace is full; export before continuing.'));}}
   if(pourDose&&remainingDoseKg()<=1e-12){completeDose();break;}
  }if(!cupPourCapacity(state,angle).canPour||state.cupWaterMassKg<=0||!validateCupPose(positions.cup,angle,state).valid)flowing=false;saveSoon();refresh();}
 function nextTrial(config=state.config){
  stopAssist();const rollover=session.trials.length>=20||sessionNearFull,hasWork=trial().events.length||trial().readings.length||trial().hypothesis||trial().analysis||trial().conclusion;
  if((rollover||hasWork)&&!confirm(rollover?t('Phiên đã đầy. Bắt đầu phiên mới? Toàn bộ phiên này sẽ được lưu thành bản sao trên thiết bị trước khi chuyển.','This session is full. Start a new session? A complete local archive is saved before switching.'):t('Bắt đầu lượt mới? Lượt hiện tại vẫn được giữ trong sổ tay.','Start a new trial? This trial remains in the notebook.')))return;
  try{
   core?.cancel();threeView?.cancel?.();interacting=false;const next=createState(activity,config),nextPositions=initialPositions(next,pieceMassKg);
   if(rollover){
    if(storageError)throw Error(t('Hãy sao lưu và xử lý bản lưu chưa đọc được trước khi mở phiên mới.','Back up and resolve the unread saved session before starting another.'));
    const archived=clone(backup());currentTrial(archived).finalPhysicalState=clone(state);const archiveJSON=sessionNearFull&&capacitySnapshotJSON?capacitySnapshotJSON:serializeSession(archived);
    const candidate=newSession(activity);candidate.mode=session.mode;candidate.locale=locale;newTrial(candidate,activity,initialConditions(next));candidate.physicalState=clone(next);candidate.apparatusState={positions:clone(nextPositions),cupAngleRad:0,camera:null,geometryVersion:GEOMETRY_VERSION,icePieceMassKg:pieceMassKg};
    archiveAndReplaceSession(storage,key,{previousJSON:archiveJSON,nextJSON:serializeSession(candidate),trials:archived.trials.length});
    session=candidate;sessionNearFull=false;capacitySnapshotJSON='';originalRawText='';geometryBackupId=null;legacyGeometry=false;
   }else{trial().finalPhysicalState=clone(state);newTrial(session,activity,initialConditions(next));session.drafts={};}
   state=next;selected='calorimeter';positions=nextPositions;committedPositions=clone(positions);angle=0;committedAngle=0;cameraBox=null;zoom=800/950;running=false;history=[];future=[];lastTrace=-1;build(false);saveSoon();message(rollover?t('Phiên mới đã sẵn sàng. Phiên trước nằm trong Phiên đã lưu trên thiết bị.','New session ready. The previous session is under Archived sessions on this device.'):t('Lượt mới đã sẵn sàng; dữ liệu trước vẫn được giữ.','New trial ready; previous data is retained.'));
  }catch(error){message(t('Chưa mở lượt mới; dữ liệu hiện tại được giữ. Kiểm tra bộ nhớ thiết bị hoặc xuất JSON. Chi tiết: ','Could not start a new trial; current data is retained. Check device storage or exportJSON. Details: ')+error.message);}
 }
 function renderArchivedSessions(){
  let archives;try{archives=readSessionArchives(storage,key);}catch{message(t('Chưa đọc được danh sách phiên đã lưu; các bản lưu vẫn được giữ.','Could not read the archive list; stored copies are retained.'));return;}if(!archives.length)return;
  const details=document.createElement('details');details.className='l3-session-archives';const summary=document.createElement('summary');summary.textContent=t('Phiên đã lưu trên thiết bị','Archived sessions on this device')+' ('+archives.length+')';details.append(summary);
  const label=document.createElement('label');label.textContent=t('Chọn phiên','Choose a session');const select=document.createElement('select');select.id='l3ArchiveChoice';
  for(const item of [...archives].reverse()){const option=document.createElement('option');option.value=item.key;option.textContent=new Date(item.createdAt).toLocaleString(locale)+' · '+item.trials+t(' lượt',' trials');select.append(option);}label.append(select);details.append(label);
  const button=document.createElement('button');button.type='button';button.dataset.l3Action='export-archive';button.textContent=t('Tải JSON phiên đã chọn','Download selected session JSON');details.append(button);q('#l3Notebook').append(details);
 }
 function download(body,name,type){const blob=new Blob([body],{type}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
 function exportOriginal(){try{const original=originalRawText||storage?.getItem(key);if(!original)throw Error('missing');download(original,'calorimetry-'+activity+'-unread-original.json','application/json');originalExported=true;message(t('Đã yêu cầu tải bản gốc. Nút JSON xuất phiên đang mở; bản lưu trên thiết bị vẫn được giữ.','Original backup download requested. JSON exports the open session; the device copy is retained.'));}catch{message(t('Chưa đọc được bản gốc để sao lưu. Dữ liệu đang mở vẫn xuất được bằng nút JSON.','Could not read the original backup. You can still export the open session with JSON.'));}}
 function exportJSON(){download(sessionNearFull&&capacitySnapshotJSON?capacitySnapshotJSON:serializeSession(backup()),'calorimetry-'+activity+'-L3.json','application/json');}
 function calculate(){
  if(sessionNearFull){capacityMessage();return;}
  const fields=[...host.querySelectorAll('[data-l3-calc]')];
  const values=Object.fromEntries(fields.map(field=>[field.dataset.l3Calc,field.value.trim()===''?'':Number(field.value)]));
  values.allMelted=q('[data-l3-calc-all-melted]')?.checked===true;
  try{
   const {calculation}=calculateThermalProperty(activity,values);
   if(activity==='ice'&&state.iceMassKg>1e-10){
    q('#l3CalculationStatus').textContent=t('Trong bình vẫn còn đá. Hãy chờ đá tan hết và nhiệt độ ổn định trước khi tính cho lượt này.','Ice remains in the vessel. Wait for it to melt and the temperature to stabilize before calculating for this trial.');
    return;
   }
   trial().calculation=calculation;
   showThermalCalculation(host,activity,locale,calculation);
   saveSoon();
  }catch(error){
   q('#l3CalculationStatus').textContent=thermalCalculationMessage(error.code,locale);
  }
 }
 async function importFile(file){if(!file)return;try{if(file.size>SESSION_FILE_MAX_BYTES)throw Error(t('Tệp quá lớn.','File too large.'));const importedText=await file.text(),parsed=parseSession(importedText,{activity,validateState:s=>validateState(s).valid});if(storageError&&!originalExported){message(t('Chọn Sao lưu bản gốc trước khi thay phiên lưu chưa đọc được.','Choose Back up original before replacing the unread saved session.'));return;}if(!confirm(t('Nhập phiên này? Phiên đang mở sẽ được tải xuống trước khi thay.','Import this session? The current session will download before replacement.')))return;stopAssist();core?.cancel();threeView?.cancel?.();interacting=false;exportJSON();if(parsed.legacy){session.legacySessions=session.legacySessions||[];if(session.legacySessions.length>=5)throw Error(t('Đã giữ đủ 5 phiên cũ.','Five classic sessions are already retained.'));session.legacySessions.push(...parsed.session.legacySessions);message(t('Đã giữ nguyên số đo hai lượng nước trong mục phiên cũ; không coi là số đo nước–đá.','Classic two-water data is preserved separately, not reclassified as ice measurements.'));}else{if(importedText.length>=SESSION_WARNING_CHARS){storage?.setItem(key,importedText);if(storage&&storage.getItem(key)!==importedText)throw Error('Imported session write not verified');}session=parsed.session;sessionNearFull=importedText.length>=SESSION_WARNING_CHARS;capacitySnapshotJSON=sessionNearFull?importedText:'';state=clone(session.physicalState);storageError=false;legacyGeometry=false;originalRawText='';pieceMassKg=session.apparatusState.icePieceMassKg??.02;geometryBackupId=session.apparatusState.geometryBackupId??null;if(session.apparatusState.geometryVersion!==GEOMETRY_VERSION||!state.apparatusGeometryVersion&&!geometryBackupId)preserveGeometryBackup(importedText);else if(geometryBackupId)originalRawText=storage?.getItem(geometryBackupKey())||'';state=calibrateState(state);positions=safePositions(session.apparatusState?.positions);angle=Number.isFinite(session.apparatusState?.cupAngleRad)?session.apparatusState.cupAngleRad:0;cameraBox=session.apparatusState?.camera||null;if(cameraBox)zoom=800/cameraBox.width;lastTrace=Math.floor(state.timeS);}running=false;history=[];future=[];if(!legacyGeometry||geometryBackupId)storageError=false;dirty=true;build(false);saveNow();}catch(error){message(t('Không nhập phiên: tệp hoặc giá trị không phù hợp với hoạt động đang mở.','Session not imported: the file or its values do not match this activity.'));}}
 function click(event){
  if(event.target.closest('[data-l3-action="export-legacy-session"]')){
   event.stopPropagation();
   if(legacyJSON)download(legacyJSON,'calorimetry-classic.json','application/json');
   return;
  }
  if(event.target.closest('#l3Comparison'))return;const assist=event.target.closest('[data-l3-assist]');if(assist){simpleAction(assist.dataset.l3Assist);return;}if(assisting)stopAssist();const iceSize=event.target.closest('[data-l3-ice-size]');if(iceSize){const field=q('[data-l3-field=ice-piece]');field.value=iceSize.dataset.l3IceSize;input({target:field});return;}const focusButton=event.target.closest('[data-l3-focus]');if(focusButton){threeView?.focusTool?.(focusButton.dataset.l3Focus);return;}const cameraButton=event.target.closest('[data-l3-camera-mode]');if(cameraButton){threeView?.setCameraMode(cameraButton.dataset.l3CameraMode);for(const b of host.querySelectorAll('[data-l3-camera-mode]'))b.setAttribute('aria-pressed',String(b===cameraButton));return;}const viewButton=event.target.closest('[data-l3-view]');if(viewButton){setRenderer(viewButton.dataset.l3View);return;}const tool=event.target.closest('.l3-tool-list [data-l3-tool]');if(tool){selected=tool.dataset.l3Tool;refresh();}const exclude=event.target.closest('[data-l3-exclude]');if(exclude){if(sessionNearFull){capacityMessage();return;}const [ti,ri]=exclude.dataset.l3Exclude.split(':').map(Number),row=session.trials[ti]?.readings[ri];if(row){if(row.excludedReason)delete row.excludedReason;else{const reason=prompt(t('Lí do loại điểm (dữ liệu gốc vẫn được giữ):','Reason for excluding this point (original data is retained):'));if(!reason?.trim())return;row.excludedReason=reason.trim().slice(0,500);}drawNotebook();saveSoon();}return;}const legacy=event.target.closest('[data-l3-legacy]');if(legacy){download(JSON.stringify(session.legacySessions[+legacy.dataset.l3Legacy],null,2),'calorimetry-classic.json','application/json');return;}const button=event.target.closest('[data-l3-action]');if(!button)return;event.stopPropagation();const action=button.dataset.l3Action;if(sessionNearFull&&['place-vessel','recover-cup','recover-tool','undo','redo','drop','tare','empty-pan','heat','stir','immerse-probe','withdraw-probe','step','record','calculate'].includes(action)){capacityMessage();return;}
  if(action==='prepare-ice-tray'){nextTrial({...state.config,iceMassKg:.1});return;}if(action==='pause'){if(sessionNearFull){capacityMessage();return;}if(assistedPour){stopAssist();saveSoon();refresh();return;}running=!running;if(!running)flowing=false;status='';refresh();}
  else if(action==='recover-cup'){if(trial().events.length>=5000){running=false;message(t('Nhật ký đã đầy. Xuất phiên rồi tạo lượt mới.','The event log is full. Export the session and start a new trial.'));return;}const home=initialPositions().cup;if(!validateCupPose(home,0,state).valid)return;positions.cup=clone(home);angle=0;running=false;flowing=false;committedPositions=clone(positions);committedAngle=0;appendEvent('recover-cup',{target:'cup',positionM:{x:(home.x-400)/1000,y:(348-home.y)/1000,z:0},angleRad:0},{ok:true,reason:'explicit-recovery'});message(t('Đã đưa cốc về khay theo yêu cầu; số liệu và lượng chất được giữ.','Cup returned to its tray on request; measurements and material quantities are retained.'));saveSoon();refresh();}
  else if(action==='recover-tool'){if(trial().events.length>=5000||selected==='solid'&&['bath','water','tongs'].includes(state.solid.location))return;const home=initialPositions(state,pieceMassKg)[selected];if(!home||!validateToolPose(selected,home,state,icePieceKg()).valid)return;positions[selected]=clone(home);if(selected==='tongs'&&state.solid.location==='tongs')positions.solid={x:home.x,y:home.y+25};running=false;flowing=false;appendEvent('recover-tool',{target:selected,positionM:{x:(home.x-400)/1000,y:(348-home.y)/1000,z:0}},{ok:true,reason:'explicit-recovery'});message(t('Đã đưa dụng cụ về giá; số liệu đã ghi vẫn được giữ.','Tool returned to its rest; recorded readings are retained.'));saveSoon();refresh();}
  else if(action==='step'){running=false;stepTime(1);flowing=false;refresh();}
  else if(action==='undo'&&history.length&&!running){const undo=history.pop();future.push({state:clone(state),eventIndex:undo.eventIndex,conditionsSI:clone(trial().conditionsSI),positions:clone(committedPositions),angle:committedAngle});state=undo.state;trial().conditionsSI=clone(undo.conditionsSI);Object.assign(positions,clone(undo.positions));committedPositions=clone(positions);angle=undo.angle;committedAngle=angle;if(trial().events[undo.eventIndex])trial().events[undo.eventIndex].undone=true;appendEvent('undo',{eventIndex:undo.eventIndex},{ok:true,reason:'checkpoint-restored'});message(t('Đã hoàn tác thao tác chuẩn bị.','Setup action undone.'));refresh();saveSoon();}
  else if(action==='redo'&&future.length&&!running){const redo=future.pop();history.push({state:clone(state),eventIndex:redo.eventIndex,conditionsSI:clone(trial().conditionsSI),positions:clone(committedPositions),angle:committedAngle});state=redo.state;trial().conditionsSI=clone(redo.conditionsSI);Object.assign(positions,clone(redo.positions));committedPositions=clone(positions);angle=redo.angle;committedAngle=angle;if(trial().events[redo.eventIndex])trial().events[redo.eventIndex].undone=false;appendEvent('redo',{eventIndex:redo.eventIndex},{ok:true,reason:'checkpoint-restored'});message(t('Đã làm lại thao tác chuẩn bị.','Setup action redone.'));refresh();saveSoon();}
  else if(action==='place-vessel'){positions.calorimeter=initialPositions().calorimeter;act('place-vessel',{placed:true});}
  else if(action==='export-archive'){try{const id=q('#l3ArchiveChoice')?.value;if(!readSessionArchives(storage,key).some(a=>a.key===id))throw Error('Unknown archive');const raw=storage?.getItem(id);if(!raw)throw Error('Missing archive');download(raw,'calorimetry-'+activity+'-archived-session.json','application/json');}catch{message(t('Chưa đọc được phiên đã chọn; các dữ liệu khác vẫn được giữ.','Could not read this archive; other data is retained.'));}}
  else if(action==='drop')drop(selected,positions[selected]||positions.ice);
  else if(action==='tare')act('tare');
  else if(action==='empty-pan')act('load-scale',{item:'pan'});
  else if(action==='heat'){if(state.solid.location==='bath'){running=true;message(t('Đang gia nhiệt mẫu trong bể.','Heating the sample in the bath.'));}else message(t('Dùng kẹp đặt mẫu vào bể trước khi gia nhiệt.','Use tongs to place the sample in the bath before heating.'));}
  else if(action==='stir')stir(1);
  else if(action==='immerse-probe')drop('probe',positions.probe);
  else if(action==='withdraw-probe'){positions.probe={x:600,y:180};act('place-probe',{placement:'air'});}
  else if(action.startsWith('move-')){const p={...positions[selected]},d=10;p.x+=action==='move-left'?-d:action==='move-right'?d:0;p.y+=action==='move-up'?-d:action==='move-down'?d:0;move(selected,{x:Math.max(16,Math.min(784,p.x)),y:Math.max(16,Math.min(464,p.y))});}
  else if(['zoom-in','zoom-out','fit'].includes(action)){if(threeView){if(action==='fit')threeView.fit();else threeView.zoom(action==='zoom-in'?1.2:1/1.2);return;}zoom=action==='fit'?800/950:Math.max(.75,Math.min(2,zoom*(action==='zoom-in'?1.2:1/1.2)));const w=800/zoom,h=480/zoom,cx=action==='fit'?400:(cameraBox?cameraBox.x+cameraBox.width/2:400),cy=action==='fit'?195:(cameraBox?cameraBox.y+cameraBox.height/2:240);cameraBox={x:cx-w/2,y:cy-h/2,width:w,height:h};q('#l3Stage').setAttribute('viewBox',`${cameraBox.x} ${cameraBox.y} ${w} ${h}`);saveSoon();}
  else if(action==='reset'||action==='repeat-trial')nextTrial();
  else if(action==='new-trial'){try{const c={...state.config};for(const input of host.querySelectorAll('[data-l3-config]')){if(!input.value.trim()||!input.validity.valid)throw Error(t('Giá trị ngoài miền cho phép.','A value is outside its domain.'));const name=input.dataset.l3Config,value=Number(input.value);if(name==='sampleMassKg')c[activity==='ice'?'iceMassKg':'solidMassKg']=value;else c[name]=value;}c.calorimeterInitialTempC=c.waterTempC;nextTrial(c);}catch(error){message(error.message);}}
  else if(action==='record'){if(sessionNearFull){capacityMessage();return;}try{if(trial().readings.length>=500)throw Error(t('Đã đủ 500 số đo.','500 readings already stored.'));const reading=readingFromObservation(observe(state),q('#l3StudentTemperature').value,trial().conditionsSI);reading.studentMassesKg={};for(const field of host.querySelectorAll('[data-l3-mass]')){if(field.value.trim()){if(!field.validity.valid)throw Error(t('Kiểm tra khối lượng em nhập.','Check the mass entry.'));reading.studentMassesKg[field.dataset.l3Mass]=Number(field.value)/1000;}}reading.apparatusGeometryVersion=GEOMETRY_VERSION;trial().readings.push(reading);history=[];future=[];drawNotebook();saveSoon();message(t('Đã giữ số em nhập cùng trạng thái dụng cụ.','Your entry and instrument conditions were recorded.'));}catch(error){message(error instanceof RangeError?t('Hãy nhập số chỉ nhiệt kế trong khoảng −50 đến 150 °C.','Enter a thermometer reading between −50 and 150 °C.'):error.message);}}
  else if(action==='export-csv')download(exportCSV(session),'calorimetry-'+activity+'.csv','text/csv;charset=utf-8');
  else if(action==='export-json')exportJSON();
  else if(action==='export-original')exportOriginal();
  else if(action==='import')q('#l3Import').click();
  else if(action==='calculate')calculate();
 }
 function input(event){if(event.target.closest('#l3Comparison'))return;if(sessionNearFull&&['ice-piece','cup-angle'].includes(event.target.dataset.l3Field)){capacityMessage();refresh();return;}if(assisting)stopAssist();if(event.target.id==='l3QuickPiece'){const field=q('[data-l3-field=ice-piece]');field.value=event.target.value;input({target:field});return;}const node=event.target;if(node.id==='l3StudentTemperature'||node.id==='l3PourDose'||node.hasAttribute('data-l3-calc-all-melted')||node.dataset.l3Calc||node.dataset.l3Config||node.dataset.l3Mass){captureDrafts();saveSoon();}if(node.dataset.l3Field==='ice-piece'){if(node.value.trim()&&node.validity.valid){const amount=Number(node.value)/1000;if(Number.isFinite(amount)&&amount>=.001&&amount<=.1){const previous=initialPositions(state,pieceMassKg).ice,atRest=Math.hypot(positions.ice.x-previous.x,positions.ice.y-previous.y)<1;if(state.scale.load==='ice'){act('load-scale',{item:'none'},true);positions.ice=initialPositions(state,amount).ice;}pieceMassKg=amount;if(atRest)positions.ice=initialPositions(state,pieceMassKg).ice;saveSoon();refresh();}}}if(node.dataset.l3Field==='cup-angle')rotate('cup',Number(node.value)*Math.PI/180);if(node.dataset.l3Note&&!sessionNearFull){trial()[node.dataset.l3Note]=node.value;drawNotebook();saveSoon();}if(node.dataset.l3Field==='speed')speed=Number(node.value);if(node.dataset.l3Field==='mode'){session.mode=node.value;const hints=q('#l3Guided');hints.open=node.value==='guided';saveSoon();}}
 function change(event){if(event.target.id==='l3Import')importFile(event.target.files[0]);}
 function captureDrafts(){const temperature=q('#l3StudentTemperature');if(!temperature)return;session.drafts={temperature:temperature.value,masses:Object.fromEntries([...host.querySelectorAll('[data-l3-mass]')].map(n=>[n.dataset.l3Mass,n.value])),calculation:{...Object.fromEntries([...host.querySelectorAll('[data-l3-calc]')].map(n=>[n.dataset.l3Calc,n.value])),...(activity==='ice'?{allMelted:String(q('[data-l3-calc-all-melted]')?.checked===true)}:{})},config:{...Object.fromEntries([...host.querySelectorAll('[data-l3-config]')].map(n=>[n.dataset.l3Config,n.value])),pourDoseG:q('#l3PourDose')?.value??''}};}
 function build(preserve=true){const comparisonView=comparison?.getView();destroyComparison();stopAssist();if(preserve)captureDrafts();disposeThree();hitCleanup?.();core?.destroy();const proto=getThermalProtocol(activity,locale);host.innerHTML=renderPilotShell({activity,locale,state});const modes=document.createElement('div');modes.className='l3-view-modes';modes.setAttribute('role','group');modes.setAttribute('aria-label',t('Góc nhìn bàn thí nghiệm','Bench view'));modes.innerHTML=`<button type="button" data-l3-view="3d">${t('Không gian 3D','3D bench')}</button><button type="button" data-l3-view="2d">${t('Sơ đồ 2D','2D diagram')}</button>`;q('.l3-stage-toolbar').prepend(modes);const cameras=document.createElement('div');cameras.className='l3-camera-modes';cameras.innerHTML=`<button type="button" data-l3-camera-mode="apparatus" aria-pressed="true">${t('Cầm dụng cụ','Use instruments')}</button><button type="button" data-l3-camera-mode="orbit" aria-pressed="false">${t('Xoay góc nhìn','Orbit view')}</button>`;q('.l3-stage-toolbar').append(cameras);const threeHost=document.createElement('div');threeHost.id='l3ThreeHost';threeHost.hidden=true;q('.l3-stage-wrap').prepend(threeHost);const viewStatus=document.createElement('p');viewStatus.id='l3ViewStatus';viewStatus.className='l3-hint';viewStatus.setAttribute('role','status');q('.l3-stage-wrap').after(viewStatus);q('#l3Notebook').innerHTML=renderNotebook(session,locale);
  if(legacyJSON){
   const legacyButton=document.createElement('button');
   legacyButton.type='button';
   legacyButton.dataset.l3Action='export-legacy-session';
   legacyButton.textContent=t('Tải phiên mô phỏng trước đây','Download previous simulation session');
   q('#l3Notebook .l3-data-actions').append(legacyButton);
  }
  mountComparison(comparisonView);q('.l3-calculation')?.remove();q('#l3Legacy').insertAdjacentHTML('beforebegin',renderThermalCalculation(activity,locale));showThermalCalculation(host,activity,locale,trial().calculation);const quick=document.createElement('section');quick.className='l3-quick-reading';const writing=q('#l3Notebook .l3-writing');while(writing.firstChild)quick.append(writing.firstChild);writing.remove();q('#l3Readings').after(quick);const masses=document.createElement('div');masses.className='l3-setup';masses.innerHTML=`<label>${t('Khối lượng nước em cân (g)','Your weighed water mass (g)')}<input type="number" min="0" max="2000" step=".1" data-l3-mass="water" autocomplete="off"></label><label>${t(activity==='ice'?'Khối lượng đá em cân (g)':'Khối lượng vật em cân (g)',activity==='ice'?'Your weighed ice mass (g)':'Your weighed solid mass (g)')}<input type="number" min="0" max="2000" step=".1" data-l3-mass="sample" autocomplete="off"></label>`;quick.append(masses);q('#l3Protocol').innerHTML=`<label>${t('Chế độ học','Investigation mode')}<select data-l3-field="mode">${proto.modes.map(m=>`<option value="${m.id}" ${session.mode===m.id?'selected':''}>${esc(m.label)}</option>`).join('')}</select></label><details id="l3Guided" ${session.mode==='guided'?'open':''}><summary>${t('Gợi ý điều tra','Investigation prompts')}</summary><ol>${proto.guidedPrompts.map(p=>`<li>${esc(p.prompt)}</li>`).join('')}</ol></details><details><summary>${t('Bằng chứng đã ghi','Recorded evidence')}</summary><ul id="l3Evidence"></ul><p>${esc(proto.teacherReview)}</p></details>`;
  const closeup=document.createElement('details');closeup.className='l3-camera-focus';closeup.innerHTML=`<summary>${t('Cận cảnh','Close-up')}</summary><div class="l3-context-actions"><button data-l3-focus="calorimeter">${t('Bình','Vessel')}</button><button data-l3-focus="scale">${t('Cân','Balance')}</button><button data-l3-focus="probe">${t('Nhiệt kế','Thermometer')}</button></div>`;q('.l3-stage-toolbar').append(closeup);if(activity==='ice'){const label=document.createElement('label');label.textContent=t('Khối lượng mỗi viên đá / g','Mass of each ice piece / g');label.innerHTML+=`<input type="number" min="1" max="100" step="1" value="${pieceMassKg*1000}" data-l3-field="ice-piece">`;q('.l3-context').append(label);const stock=document.createElement('p');stock.id='l3IceStock';stock.className='l3-hint';stock.setAttribute('role','status');q('.l3-context').append(stock);const sizes=document.createElement('div');sizes.className='l3-ice-sizes l3-context-actions';sizes.setAttribute('role','group');sizes.setAttribute('aria-label',t('Chọn khối lượng viên đá','Choose an ice piece mass'));sizes.innerHTML=[1,5,10,20].map(m=>`<button type="button" data-l3-ice-size="${m}">${m} g</button>`).join('');q('.l3-context').append(sizes);const fresh=document.createElement('button');fresh.dataset.l3Action='prepare-ice-tray';fresh.textContent=t('Lượt mới với 100 g đá','New trial with 100 g of ice');q('#l3Context .l3-context-actions').append(fresh);}
  const time=document.createElement('div');time.className='l3-time-tools';time.innerHTML=`<button data-l3-action="step">${t('Tiến 1 s','Step 1 s')}</button><label>${t('Tốc độ thời gian','Time rate')}<select data-l3-field="speed"><option value="1">1×</option><option value="5">5×</option><option value="20">20×</option></select></label>`;q('.l3-stage-column').append(time);const pan=document.createElement('button');pan.dataset.l3Action='empty-pan';pan.textContent=t('Đặt đĩa cân rỗng','Load empty weighing pan');q('#l3Context .l3-context-actions').append(pan);
  for(const input of host.querySelectorAll('[data-l3-config]')){const name=input.dataset.l3Config;input.value=String(name==='sampleMassKg'?state.config[activity==='ice'?'iceMassKg':'solidMassKg']:state.config[name]);}
  for(const n of host.querySelectorAll('[data-l3-mass]'))if(session.drafts?.masses?.[n.dataset.l3Mass]!==undefined)n.value=session.drafts.masses[n.dataset.l3Mass];if(session.drafts?.temperature!==undefined)q('#l3StudentTemperature').value=session.drafts.temperature;for(const n of host.querySelectorAll('[data-l3-calc]'))if(session.drafts?.calculation?.[n.dataset.l3Calc]!==undefined)n.value=session.drafts.calculation[n.dataset.l3Calc];const melted=q('[data-l3-calc-all-melted]');if(melted)melted.checked=session.drafts?.calculation?.allMelted==='true';for(const n of host.querySelectorAll('[data-l3-config]'))if(session.drafts?.config?.[n.dataset.l3Config]!==undefined)n.value=session.drafts.config[n.dataset.l3Config];
  core=installInteractionCore(q('#l3Stage'),{positions,onMove:move,onDrop:drop,onInteractionState:interactionState,onActivate:drop,onRotate:rotate,onStir:stir,onCamera:box=>{cameraBox=box;zoom=800/box.width;saveSoon();},getRotation:()=>angle,getSelected:()=>selected,pickTarget:event=>pickThermalTool(q('#l3Stage'),event,selected),getStirCenter:()=>({x:410,y:(waterSurfaceY(state)+342)/2}),canStart:id=>!assisting&&canMove(id),onCancel:()=>{running=false;message(t('Đã dừng thao tác; giữ những thay đổi đã xảy ra.','Interaction stopped; previous physical changes are retained.'));refresh();}});if(cameraBox)q('#l3Stage').setAttribute('viewBox',`${cameraBox.x} ${cameraBox.y} ${cameraBox.width} ${cameraBox.height}`);hitCleanup=installThermalHitTargets(q('#l3Stage'));simplifyLayout();if(session.drafts?.config?.pourDoseG!==undefined)q('#l3PourDose').value=session.drafts.config.pourDoseG;renderArchivedSessions();drawNotebook();refresh();setRenderer(requestedView,{persist:false});q('h1')?.focus({preventScroll:true});
 }
 function animate(now){if(disposed)return;frame=requestAnimationFrame(animate);const dt=last?Math.max(0,(now-last)/1000):0;last=now;if(running&&!document.hidden){accumulator+=dt*speed;if(accumulator>=.05){const elapsed=Math.min(2,accumulator);accumulator-=elapsed;try{stepTime(elapsed);}catch(error){running=false;message(t('Mô hình đã tạm dừng: ','Model paused: ')+error.message);}}}else accumulator=0;if(now-lastSaveReal>1000){lastSaveReal=now;saveNow();}}
 function hidden(){if(document.hidden){stopAssist();running=false;flowing=false;core?.cancel();threeView?.cancel?.();refresh();saveNow();}}
 function pageHide(){stopAssist();running=false;flowing=false;core?.cancel();threeView?.cancel?.();saveNow();}
 window.addEventListener('pagehide',pageHide);document.addEventListener('keydown',escapeAssistance,true);host.addEventListener('click',click);host.addEventListener('input',input);host.addEventListener('change',change);host.addEventListener('keydown',stopKeys);function stopKeys(event){event.stopPropagation();if(event.key==='Escape'&&(assisting||canStopPour()||running)){event.preventDefault();cancelOperation();return;}if(event.defaultPrevented||!event.target.closest?.('#l3ThreeHost canvas'))return;const k=event.key;if(k==='Escape'){threeView?.cancel?.();return;}if(event.altKey||event.ctrlKey||event.metaKey)return;if(k.startsWith('Arrow')){event.preventDefault();const step=event.shiftKey?2:20,p={...positions[selected]};if(!p||!canMove(selected))return;p.x+=k==='ArrowLeft'?-step:k==='ArrowRight'?step:0;p.y+=k==='ArrowUp'?-step:k==='ArrowDown'?step:0;move(selected,{x:Math.max(16,Math.min(784,p.x)),y:Math.max(16,Math.min(464,p.y))});}else if(k==='Enter'){event.preventDefault();drop(selected,positions[selected]);}else if((k==='r'||k==='R')&&selected==='cup'){event.preventDefault();rotate('cup',Math.PI/3);}else if(k===' '&&selected==='stirrer'){event.preventDefault();stir(1);}}document.addEventListener('visibilitychange',hidden);
 committedPositions=clone(positions);committedAngle=angle;
 const offLocale=onLocaleChange(()=>queueMicrotask(()=>{if(disposed)return;locale=getLocale();build();}));build();frame=requestAnimationFrame(animate);
 return {destroy(){if(disposed)return;destroyComparison();stopAssist();running=false;core?.cancel();threeView?.cancel?.();interacting=false;saveNow();disposed=true;if(refreshFrame)cancelAnimationFrame(refreshFrame);disposeThree();clearTimeout(saveTimer);cancelAnimationFrame(frame);hitCleanup?.();core?.destroy();offLocale();host.removeEventListener('click',click);host.removeEventListener('input',input);host.removeEventListener('change',change);host.removeEventListener('keydown',stopKeys);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',pageHide);document.removeEventListener('keydown',escapeAssistance,true);},getContext(){const result={id:'calorimetry-l3-'+activity,catalogId:'calorimetry',title:getThermalProtocol(activity,getLocale()).title,conditions:'Two-node insulated calorimeter; manual readings, finite instrument response. No automatic equilibrium answer or teacher sign-off.',parameters:[],columns:['trial','t (s)','student T (K)','valid'],measurements:session.trials.flatMap(t=>t.readings.map(r=>[t.trialId,r.simTimeS,r.studentValue,r.valid])).slice(-12)};return result;},getSession:()=>clone(backup())};
}
