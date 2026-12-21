import {measurementEntries} from './measurement-entries.js?v=196';
import {heatEntries} from './heat-entries.js?v=156';
import {collectionEntries} from './library-selection-v77.js?v=196';
import {visualSettingsMarkup} from './visual-settings.js?v=54';
import {lessonGuideMarkup,lessonSummaryMarkup} from './lesson-view.js?v=56';
import {getLocale} from './i18n.js?v=54';
import {englishStudy,englishTitle,englishTopic} from './english-study.js?v=56';
import {formulaMarkup} from './workspace.js?v=54';
import {subjects,subjectOf,availableCatalogFilters} from './catalog-filters.js?v=51';
import {coordinateProfile,hasCoordinateGrid} from './coordinate-profile.js?v=74';
import {themeFor,coreParams,usableParams} from './learning.js?v=17';
import {curriculumMeta,interactionTags} from './curriculum.js?v=39';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function homeMarkup(experiments,prefs,{search,grade,topic,filter},icon){
 experiments=collectionEntries(experiments,'all');
 const topics=[...new Set(experiments.map(e=>e.topic))];
 const available=availableCatalogFilters(experiments);
 const catalogSelect=(options,id,label,all)=>options.length>1?`<label><span>${label}</span><select id="${id}" aria-label="Lọc theo ${label.toLocaleLowerCase('vi-VN')}"><option value="all">${all}</option>${options.map(([value,text])=>`<option value="${esc(value)}">${esc(text)}</option>`).join('')}</select></label>`:'';
 const done=experiments.filter(e=>prefs.progress?.[e.id]?.every(Boolean)).length;
 const recent=(prefs.recent||[]).map(id=>experiments.find(e=>e.id===id)).find(Boolean);
 const resume=recent||experiments.find(e=>e.id==='uniform');
 return `<div class="home-screen">
 <section class="main-banner orbital-banner cinematic-banner" aria-labelledby="bannerTitle">
  <div class="banner-art"><img class="cinematic-poster" src="video/black-hole.webp" width="1920" height="1080" alt="" aria-hidden="true" fetchpriority="high"><div id="bannerCanvas" class="banner-viewport"><span class="banner-loading" role="status">Đang mở không gian…</span></div></div>
  <div class="banner-copy"><h1 tabindex="-1" id="bannerTitle" class="primary-heading"><span class="banner-title-row banner-title-row--main">HỆ THỐNG THÍ NGHIỆM</span><em class="banner-title-row banner-title-row--sub">VẬT LÍ ẢO</em></h1><div class="banner-actions"><a class="button primary" href="#library">Chọn thí nghiệm ${icon('arrow-up-right')}</a><a class="banner-resume" href="#lab/${resume.id}">${recent?'Tiếp tục bài gần nhất':'Bắt đầu khảo sát'} ${icon('arrow-right')}</a></div></div>
  <button data-action="banner-fullscreen" class="banner-expand" aria-label="Xem banner toàn màn hình" title="Toàn màn hình">${icon('expand')}</button>
 </section>
 <div class="home">
 <section class="entry-grid" aria-label="Lựa chọn nhanh">
  <div class="continue-entry">
   <div class="entry-heading"><h2 class="home-section-title">${recent?'Bài gần nhất':'Bài gợi ý'}</h2><button data-action="progress" aria-label="Xem sổ tiến độ${done?`, ${done} bài đã khảo sát`:''}">Tiến độ ↗</button></div>
   <a class="recent-entry" href="#lab/${resume.id}">
    <img src="previews/${previewFolder(resume.id)}/${resume.id}.webp" width="128" height="80" alt="" loading="lazy">
    <div><b>${esc(heatEntries[resume.id]?.name[0]??resume.shortTitle)}</b><small>Lớp ${resume.grade} · ${esc(resume.topic)}</small></div><b aria-hidden="true">↗</b>
   </a>
  </div>
  <section class="books-entry" aria-labelledby="homeBooksTitle">
   <div class="entry-heading"><h2 class="home-section-title" id="homeBooksTitle">Sách giáo khoa</h2><a href="books.html">Xem tất cả ↗</a></div>
   <div class="home-books">
    <div class="home-book-list">${[10,11,12].map(g=>`<a href="books.html?grade=${g}" class="home-book" aria-label="Vật lí ${g}"><img src="books/${g}/cover.webp" alt="Bìa Vật lí ${g}" width="85" height="120" loading="lazy"></a>`).join('')}</div>
    <a href="books.html" class="book-link"><span><b>Vật lí THPT</b><small>Kết nối tri thức</small></span><b aria-hidden="true">↗</b></a>
   </div>
  </section>
 </section>
 <section id="library" aria-labelledby="libraryTitle">
 <div class="library-heading"><h2 id="libraryTitle" class="primary-heading home-section-title">Thư viện thí nghiệm <span id="collectionCount" hidden>${experiments.length}</span></h2><div class="search">${icon('search')}<label class="sr-only" for="search">Tìm thí nghiệm</label><input id="search" type="search" placeholder="Tìm tên bài, dụng cụ…" value="${esc(search)}" aria-describedby="searchHint"><button data-action="clear-search" class="search-clear" aria-label="Xóa từ khóa" hidden>×</button><span id="searchHint" class="sr-only">Tìm theo tên bài, hiện tượng hoặc dụng cụ.</span><kbd aria-hidden="true" title="Phím tắt tìm kiếm">/</kbd></div></div>
 <div class="banner-model-links" aria-label="Mở nhanh thí nghiệm"><span>Thí nghiệm gợi ý</span><a href="#lab/pendulum">Con lắc <span aria-hidden="true">↗</span></a><a href="#lab/ohm">Mạch điện <span aria-hidden="true">↗</span></a><a href="#lab/wave">Sóng <span aria-hidden="true">↗</span></a></div>
 <div class="topic-chips" role="group" aria-label="Chủ đề" tabindex="0"><button data-topic="all" class="${topic==='all'?'selected':''}" aria-pressed="${topic==='all'}">Tất cả chủ đề</button>${topics.map(t=>{const c=themeFor({topic:t});return `<button data-topic="${t}" style="--accent:${c.color};--soft:${c.soft}" class="${t===topic?'selected':''}" aria-pressed="${t===topic}"><i aria-hidden="true"></i>${t}</button>`}).join('')}</div>
 <div class="catalog-toolbar"><div class="filters"><select id="gradeFilter" aria-label="Lọc theo lớp">${['all',10,11,12].map(g=>`<option value="${g}" ${String(g)===String(grade)?'selected':''}>${g==='all'?'Mọi lớp':`Lớp ${g}`}</option>`).join('')}</select><button class="favorite-filter ${filter==='favorites'?'selected':''}" data-action="favorites-home">${icon('star')}Đã lưu</button><button data-action="recent-home" class="${filter==='recent'?'selected':''}">Gần đây</button></div><details class="catalog-refine"><summary>${icon('sliders')}<span>Thêm bộ lọc</span></summary><div class="catalog-options">${catalogSelect(available.subjects,'subjectFilter','Môn học','Tất cả môn học')}${catalogSelect(available.bookSeries,'bookSeriesFilter','Bộ sách','Tất cả bộ sách')}<label class="curriculum-picker"><span>Chủ đề SGK</span><select id="curriculumTopicFilter" aria-label="Lọc theo mạch kiến thức SGK"><option value="all">Tất cả mạch kiến thức</option></select></label><label><span>Sắp xếp</span><select id="catalogSort" aria-label="Sắp xếp"><option value="default">Theo lộ trình</option><option value="name">Tên A → Z</option><option value="grade">Theo lớp</option></select></label></div></details></div>
 <div id="activeFilters" class="active-filters" aria-label="Bộ lọc đang dùng" hidden></div><div class="catalog-results"><span id="resultCount" role="status" aria-live="polite" aria-atomic="true"></span><button data-action="clear-filters" class="quiet-button" hidden>Bỏ lọc</button></div><div id="cards" class="cards"></div><nav id="pagination" class="pagination" aria-label="Trang thí nghiệm"></nav></section>
 </div></div>`;
}
const benchPreviews=new Set(["ohm","energy","oscillation","standing","uniform","acceleration","interference","electric","projectile","horizontal","freefall","newton","calorimetry","phasechange","isobaric"]);
const precisionPreviewIds=new Set(['photoelectric','planck_led','torricelli','pressure','wire_field']);
function previewFolder(id){
 if(id==='venturi')return 'v197';
 if(precisionPreviewIds.has(id))return 'v196';
 if(Object.hasOwn(measurementEntries,id))return 'v194';
 if(['bridge','induction','solenoid','young','prism'].includes(id))return 'v193';
 if(id==='gravitational_force')return 'v187';
 if(id==='vertical_circle')return 'v186';
 if(id==='orbit')return 'v188';
 if(id==='drag_fall')return 'v185';
 if(id==='banked_turn')return 'v184';
 if(id==='hydraulic_press')return 'v181';
 if(id==='lever')return 'v180';
 if(id==='torque_angle')return 'v179';
 if(id==='vector_sum')return 'v178';
 if(id==='vector_components')return 'v176';
 if(id==='circular')return 'v175';
 if(id==='pulley')return 'v171';
 if(id==='incline')return 'v170';
 if(id==='spring_period')return 'v168';
 if(id==='pendulum')return 'v167';
 if(id==='newton_cradle')return 'v166';
 if(id==='collision')return 'v165';
 if(id==='gas')return 'v161';
 if(id==='capacitor')return 'v159';
 if(id==='closed_pipe')return 'v156';
 if(id==='doppler_source'||id==='doppler_observer')return 'v155';
 if(id==='wave')return 'v153';
 return benchPreviews.has(id)?'v152':id==='boyle'?'v151':id==='vaporization'?'v150':'v74';
}
export function cardsMarkup(list,prefs,icon){return list.length?list.map(e=>{
 const c=themeFor(e),meta=curriculumMeta(e.extra?{...e,extra:false}:e),tags=interactionTags(e),done=prefs.progress?.[e.id]?.every(Boolean);
 return `<article class="experiment-card" style="--accent:${c.color};--soft:${c.soft}">
 <div class="card-image" data-thumb="${e.id}" data-static-preview>
  <div class="preview-link"><img src="previews/${previewFolder(e.id)}/${e.id}.webp" alt="${esc(heatEntries[e.id]?.name[0]??e.shortTitle)}" width="640" height="400" loading="lazy" decoding="async"></div>
  <div class="preview-fallback" role="status" hidden><p>Không tải được ảnh mô hình.</p><button class="button secondary" data-preview-retry="${e.id}">Thử lại ảnh</button></div>
 </div>
 <button class="favorite-button ${prefs.favorites.includes(e.id)?'on':''}" data-favorite="${e.id}" aria-pressed="${prefs.favorites.includes(e.id)}" aria-labelledby="card-save-${e.id} card-title-${e.id}"><span class="sr-only" id="card-save-${e.id}">Lưu</span>${icon('star')}</button>
 <div class="card-body">
  <span class="card-topic">${esc(e.topic)}</span><span class="card-badges"><span>${esc(subjects.find(([key])=>key===subjectOf(e))?.[1]||'Vật lí')}</span><span>Lớp ${e.grade}</span><span>3D · Tương tác</span></span>
  <h3 id="card-title-${e.id}">${esc(heatEntries[e.id]?.name[0]??e.shortTitle)}</h3>
  <p class="card-purpose">${esc(heatEntries[e.id]?.intro[0]??e.description.split(/(?<=[.!?])\s/)[0])}</p>
  <span class="card-syllabus" title="Phân loại theo mạch kiến thức của Chương trình GDPT 2018; chưa phải số bài cụ thể trong SGK">${esc(meta.label)} <small>· ${esc(meta.scope)}</small></span>
  <span class="card-interactions" aria-label="Hình thức tương tác">${tags.map(t=>`<span class="interaction-tag">${esc(t)}</span>`).join('')}</span>
  ${done?'<span class="card-complete">✓ Đã khảo sát</span>':''}
 </div>
 <div class="card-actions"><a class="card-open" href="#lab/${e.id}" aria-labelledby="card-open-${e.id} card-title-${e.id}"><span id="card-open-${e.id}">Mở thí nghiệm</span> ${icon('arrow-up-right')}</a><button class="preview-button" data-preview="${e.id}" aria-labelledby="card-preview-${e.id} card-title-${e.id}"><span id="card-preview-${e.id}">Xem trước</span></button></div>
 </article>`}).join(''):'<div class="empty"><b>Chưa tìm thấy thí nghiệm phù hợp.</b><button class="button secondary" data-action="clear-filters">Xem tất cả</button></div>';}
export function labPageHeader(e,{prefs,experiments=[],locale='vi-VN',displayTitle,description=e.description.split(/(?<=[.!?])\s/)[0],actions='',introActions=''},icon){
 const en=locale==='en-US';
 const titleFor=entry=>(entry.id===e.id&&displayTitle)||measurementEntries[entry.id]?.name[en?1:0]||heatEntries[entry.id]?.name[en?1:0]||(en?englishTitle(entry.id):entry.shortTitle);
 const option=entry=>`<option value="${esc(entry.id)}" ${entry.id===e.id?'selected':''}>${esc(titleFor(entry))}</option>`;
 const published=collectionEntries(experiments,'all');
 const choices=(published.some(item=>item.id===e.id)?published:[e,...published]).map(option).join('');
 const topic=en?englishTopic(e.topic):e.topic;
 const grade=`${en?'Grade':'Lớp'} ${e.grade}`;
 const favorite=prefs.favorites.includes(e.id);
 const theme=themeFor(e);
 return `<div class="lab-breadcrumb"><a class="back" href="#library">${en?'← Library':'← Thư viện'}</a><span class="lab-topic">${esc(topic)}</span><label class="lab-selector">${en?'Change experiment':'Đổi thí nghiệm'}<select id="labSelect" aria-label="${en?'Choose an experiment':'Chọn thí nghiệm'}">${choices}</select></label></div>
 <div class="lab-heading"><div><span class="eyebrow">${grade}</span><h1 tabindex="-1" id="lessonTitle" class="primary-heading">${esc(titleFor(e))}<span class="lesson-icon">${theme.icon}</span></h1></div><div class="lab-header-actions"><button class="icon-button ${favorite?'on':''}" data-favorite="${esc(e.id)}" aria-label="${en?'Save experiment':'Lưu thí nghiệm'}" aria-pressed="${favorite}">${icon('star')}</button>${actions}</div></div>
 <div class="lab-intro"><p>${esc(description)}</p>${introActions}</div>`;
}

export function labMarkup(e,{prefs,state,config,controls,panel,mode,staticMode,experiments=[]},icon){
 const c=themeFor(e),param=coreParams(e)[0];
 const actions=`<details class="session-menu"><summary aria-label="Công cụ và bản sao phiên">${icon('more')}<span>Phiên</span></summary><div class="session-menu-options"><p class="session-storage" role="status" aria-live="polite">Lưu tự động trên thiết bị</p><button data-action="save-session">Tải bản sao phiên</button><button data-action="import-session">Mở phiên từ tệp</button><button data-action="reset" aria-label="Đặt lại mô hình; giữ bảng đo">${icon('reset')}Đặt lại mô hình</button><button data-action="focus" aria-label="Bật hoặc tắt chế độ tập trung">${icon('expand')}Chế độ tập trung</button></div></details>`;
 const introActions=`<details class="study-mode-menu"><summary>Chế độ học</summary><div class="mode-switch"><button data-mode="explore" class="${mode==='explore'?'selected':''}" aria-pressed="${mode==='explore'}">Khám phá</button><button data-mode="measure" class="${mode==='measure'?'selected':''}" aria-pressed="${mode==='measure'}">Phân tích</button><button data-mode="present" class="${mode==='present'?'selected':''}" aria-pressed="${mode==='present'}">Trình chiếu</button></div></details>`;
 return `<div class="lab" data-experiment="${e.id}" data-layout="${mode}" style="--accent:${c.color};--soft:${c.soft}">${labPageHeader(e,{prefs,experiments,actions,introActions},icon)}<div class="workspace-toolbar"><div><button class="workspace-model-jump" data-action="workspace-model">${icon('axes')}<span>Mô hình</span></button><button data-action="toggle-controls" aria-controls="controlsPanel" aria-expanded="true">${icon('sliders')}Thông số</button><button data-action="toggle-dock" aria-controls="researchPanel" aria-expanded="true">${icon('table')}<span class="workspace-label-full">Dữ liệu & ghi chép</span><span class="workspace-label-short">Dữ liệu</span> <span data-measurement-count class="measurement-count" aria-hidden="true">0</span></button></div><div><details class="layout-menu"><summary aria-label="Tùy chọn bố cục">${icon('sliders')}<span>Tùy chọn bố cục</span></summary><div><button data-action="toggle-guidance" aria-controls="guidePanel" aria-pressed="true">Hướng dẫn & giọng đọc</button><button data-action="restore-layout">Khôi phục bố cục</button></div></details><button data-action="speak-intro" class="present-narration">Nghe hướng dẫn</button><button data-action="exit-present" class="exit-present">← Thoát trình chiếu</button></div></div>${e.id==='electric'?'<div id="electricModeBar" class="electric-modes"></div>':''}
 <div class="workspace"><div class="experiment-work"><div class="instrument-zone"><section class="stage-shell"><div class="stage-top"><span class="live-tag"><i></i><span id="runStatus" role="status">Sẵn sàng</span></span><div class="stage-tools"><div class="projection-switch" role="group" aria-label="Cách biểu diễn mô hình">${e.id==='oscillation'?'<button type="button" data-shm-linked aria-pressed="true">'+(getLocale()==='en-US'?'Linked view':'Liên hệ')+'</button>':''}<button data-projection="3d" aria-pressed="true" class="selected">3D</button></div>${visualSettingsMarkup(prefs.visual)}<details class="view-menu"><summary>Công cụ</summary><div class="view-menu-options"><button data-action="toggle-axes" class="axis-toggle" aria-describedby="coordinateLegend" aria-pressed="${config.switches.axes!==false}" ${coordinateProfile(e.id,state)?'':'hidden'} title="${esc(coordinateProfile(e.id,state)?.note||'')}">${icon('axes')} Trục</button><button data-action="toggle-grid" class="grid-toggle" aria-pressed="${config.switches.grid!==false}" ${hasCoordinateGrid(coordinateProfile(e.id,state))?'':'hidden'} title="Bật hoặc tắt lưới của hệ trục">${icon('grid')} Lưới</button><button data-action="toggle-renderer" title="Đổi chất lượng đồ họa và giữ nguyên góc nhìn">Đồ họa nhẹ</button><button class="icon-button" data-action="png" aria-label="Tải ảnh mô hình">${icon('camera')}</button><button class="icon-button" data-action="fullscreen" aria-label="Toàn màn hình">${icon('expand')}</button></div></details></div></div><div id="rendererNotice" class="renderer-notice" hidden></div><div class="transport"><button id="play" data-action="play" class="button primary" >${icon('play')}${e.visualOnly?'Phát tia':'Chạy'}</button><button class="button accent" data-action="record">${icon('plus')}Ghi điểm</button><details class="playback-options" ${globalThis.matchMedia?.('(max-width: 620px)')?.matches?'':'open'}><summary>Thời gian & tùy chọn</summary><div class="playback-options-body"><button class="icon-button" data-action="step"  aria-label="Tiến một bước">${icon('step')}</button><span id="activityLabel" class="activity-caption" hidden></span><div class="time-slider" ><input type="range" id="time" min="0" max="10" step=".01" value="${state.t||0}"  aria-label="Thời điểm thí nghiệm"><output id="timeValue"></output></div><select id="speed" aria-label="Tốc độ chạy" ><option value=".25">0,25×</option><option value=".5">0,5×</option><option value="1" selected>1×</option><option value="2">2×</option></select><button class="icon-button loop-toggle" data-action="loop" aria-pressed="${!!config.loop}" aria-label="Bật hoặc tắt lặp lại thí nghiệm" >${icon('loop')}</button><button class="button secondary parameters-shortcut" data-action="open-parameters">${icon('sliders')}Thông số</button><button class="icon-button" data-action="reset" aria-label="Đặt lại mô hình" title="Đặt lại mô hình; giữ bảng đo">${icon('reset')}</button><button class="icon-button" data-action="toggle-guidance" aria-label="Bật hoặc tắt hướng dẫn" aria-pressed="true">${icon('info')}</button></div></details></div><div class="stage-viewport"><div id="visual" class="visual"><div class="render-fallback" role="status">Đang dựng mô hình…</div></div>${e.id==='oscillation'?'<section id="shmCirclePanel" aria-label="Vòng tròn lượng giác biểu diễn dao động điều hòa"></section>':''}<div class="teaching-tools" role="group" aria-label="Công cụ sư phạm"><button data-action="reset-camera" aria-label="Đặt lại góc nhìn về vị trí ban đầu">${icon('reset')}<span>Đặt lại góc nhìn</span></button><button data-action="teacher-mode" aria-label="Bật hoặc thoát chế độ trình chiếu" aria-pressed="${mode==='present'}">${icon('expand')}<span>${mode==='present'?'Thoát trình chiếu':'Chế độ trình chiếu'}</span></button><details class="teaching-guide"><summary><span class="guide-label-full">Hướng dẫn thí nghiệm</span><span class="guide-label-short">Bài học</span></summary><div class="teaching-guide-content">${lessonGuideMarkup(e)}</div></details></div><div id="sceneTooltip" class="scene-tooltip" hidden></div><button class="touch-interaction" data-action="touch-interaction" aria-pressed="false">Bật tương tác 3D</button><span class="viewport-caption sr-only">Kéo nền để xoay · Kéo điểm màu để điều chỉnh</span></div><div class="space-controls" role="group" aria-label="Không gian mô phỏng"><button data-action="space-view" title="Xem miền làm việc rộng gấp 10 lần">Không gian ×10</button><button data-action="fit-view">Vừa mô hình</button><button data-action="zoom-out" aria-label="Thu nhỏ mô hình">−</button><button data-action="zoom-in" aria-label="Phóng to mô hình">+</button></div><div id="coordinateLegend" class="coordinate-legend" hidden></div><div id="modelStatus" class="model-status" role="status" aria-live="polite"></div><div id="readouts" class="readouts"></div><section id="conceptObservation" aria-label="Quan sát quan hệ lý thuyết" hidden></section><div class="direct-tools"><span class="direct-mark">↔</span><label for="dragKey">Biến tương tác</label><select id="dragKey" aria-label="Thông số điều chỉnh trực tiếp">${usableParams(e,config).map(p=>`<option value="${p.key}" ${(config.dragKey||param?.key)===p.key?'selected':''}>${p.label}</option>`).join('')}</select><button data-action="param-minus" aria-label="Giảm thông số đã chọn">${icon('minus')}</button><output id="directValue" for="directRange"></output><button data-action="param-plus" aria-label="Tăng thông số đã chọn">${icon('plus')}</button><button data-action="locate-parameter" class="locate-parameter" aria-label="Mở ô nhập số của biến tương tác">Nhập số ↗</button><div class="direct-range-row"><label for="directRange" id="directRangeLabel">Điều chỉnh trực tiếp</label><input id="directRange" type="range" aria-describedby="directRangeHint"><span id="directRangeHint" class="sr-only">Quan sát mô hình và ghi điểm để so sánh các thiết lập.</span></div></div></section><div class="experiment-tools"><button data-action="speak-intro" class="listen-quick">${icon('voice')}Nghe hướng dẫn</button><button data-action="share">↗ Thiết lập</button></div><div class="speech-mini" id="speechMini" hidden><output id="speechMiniStatus" role="status" aria-live="polite"></output><button data-action="speech-pause">Tạm dừng</button><button data-action="speech-stop">Dừng đọc</button></div><details class="guide-disclosure" id="guidePanel"><summary>Hướng dẫn & giọng đọc </summary><div class="guide-content"><div class="voice-bar"><button class="listen-guide" data-action="speak-intro">Nghe hướng dẫn</button><button data-action="speak-values">${icon('voice')}Đọc số đo</button><button data-action="speech-pause">Tạm dừng</button><button data-action="speech-stop">Dừng đọc</button>${e.id==='sound'?'<button data-action="tone" id="toneButton">♪ Nghe âm</button>':''}<button data-action="voice-settings" class="voice-settings">Giọng đọc ⚙</button></div><output id="voiceState" class="voice-state" role="status">Hoài My · Tiếng Việt tích hợp</output><div id="coach">${coachMarkup(e,config.guideStep||0)}</div></div></details><div id="selectedState" class="selected-state" hidden></div><div class="model-footnote"><button data-action="info">Điều kiện mô hình ↗</button></div><div id="inquiryWorkbook"></div></div>
 <aside class="research-dock" id="researchPanel" aria-label="Phân tích và ghi chép"><div class="dock-title"><h2>Dữ liệu & ghi chép</h2><button data-action="expand-data" aria-pressed="${!!prefs.layout.dataExpanded}">${prefs.layout.dataExpanded?'Thu chiều rộng':'Mở rộng số liệu'}</button><button data-action="toggle-dock" aria-label="Thu gọn bảng khảo sát">×</button></div><div class="work-tabs">${[['data','Dữ liệu'],['discover','Đề bài'],['tasks','Sổ tay'],['theory','Mô hình'],['sources','Nguồn']].map(([p,t])=>`<button data-panel="${p}" class="${p===panel?'selected':''}" aria-pressed="${p===panel}">${t}</button>`).join('')}</div><div id="panel"></div></aside></div><div class="resize-handle controls-resizer" role="separator" tabindex="0" data-resize="controlsWidth" aria-orientation="vertical" aria-label="Độ rộng bảng thông số"></div><div class="controls-rail"><aside class="controls" id="controlsPanel" aria-label="Thiết lập thí nghiệm">${controls}</aside></div></div><div class="lab-navigation"><button data-action="previous-lab">← Thí nghiệm trước</button><button data-action="next-lab">Thí nghiệm tiếp theo →</button></div></div>`;
}
export function discoveryMarkup(e,prefs,stored){
 if(getLocale()==='en-US'){
  const l=englishStudy(e),steps=['Make a prediction','Measure and compare','Explain with evidence'],notes=['Write a testable prediction.',l.investigation,l.misconception],p=prefs.progress?.[e.id]||[false,false,false];
  return '<section class="discovery-panel" lang="en-US"><div class="lesson-summary-host">'+lessonSummaryMarkup(e)+'</div>'+
   '<div class="discovery-prompt"><span class="eyebrow">INVESTIGATION QUESTION</span><h2>'+esc(l.question)+'</h2>'+
   '<label for="prediction">Your hypothesis</label><input id="prediction" data-notes-for="'+esc(e.id)+'" placeholder="A testable prediction…" value="'+esc(stored?.prediction||'')+'">'+
   '<button class="button secondary" data-action="speak-task">▶ Listen to a hint</button></div>'+
   '<div class="investigation-steps">'+steps.map((label,i)=>'<label><input type="checkbox" data-progress="'+i+'" '+(p[i]?'checked':'')+'><span class="step-number">0'+(i+1)+'</span><span><b>'+label+'</b><small>'+esc(notes[i])+'</small></span></label>').join('')+
   '<p class="progress-note">Mark completed steps · saved on this device</p></div></section>';
 }
 const p=prefs.progress?.[e.id]||[false,false,false];return `<section class="discovery-panel"><div class="lesson-summary-host">${lessonSummaryMarkup(e)}</div><div class="discovery-prompt"><span class="eyebrow">CÂU HỎI KHẢO SÁT</span><h2>${e.tasks[0]}</h2><label for="prediction">Giả thuyết của bạn</label><input id="prediction" data-notes-for="${e.id}" placeholder="Một dự đoán có thể kiểm tra…" value="${esc(stored?.prediction||'')}"><button class="button secondary" data-action="speak-task">▶ Nghe gợi ý</button></div><div class="investigation-steps">${['Dự đoán','Thao tác & đo','Giải thích'].map((v,i)=>`<label><input type="checkbox" data-progress="${i}" ${p[i]?'checked':''}><span class="step-number">0${i+1}</span><span><b>${v}</b><small>${i===0?'Nêu điều bạn nghĩ sẽ xảy ra':e.tasks[i]}</small></span></label>`).join('')}<p class="progress-note">Tự đánh dấu bước đã làm · lưu trên thiết bị này</p></div></section>`;}

export function coachMarkup(e,step=0){
 if(getLocale()==='en-US'){
  const l=englishStudy(e),content=[l.investigation,'Record comparable states. Keep controlled variables, units and model assumptions explicit; use the graph as evidence.',l.explanation];
  return '<section class="learning-coach" lang="en-US"><div class="coach-header"><div>'+
   ['Change','Observe','Explain'].map((name,i)=>'<button data-coach="'+i+'" class="'+(step===i?'selected':'')+'" aria-pressed="'+(step===i)+'"><b>'+(i+1)+'</b>'+name+'</button>').join('')+
   '</div></div><p>'+esc(content[step]||content[0])+'</p><div class="coach-actions">'+
   (step===0?'<button data-action="lesson-control">Go to control ↗</button>':step===1?'<button data-action="coach-record">Record result ＋</button>':'<button data-panel="tasks">Write an explanation →</button>')+
   '<button data-action="speak-intro">◖ Listen to English narration</button></div></section>';
 }
 const p=coreParams(e)[0],model=e.lesson?{change:e.lesson.investigation,observe:'Khảo sát '+e.lesson.controlLabel+'. Ghi rõ các điều kiện giữ cố định ở mỗi lượt, đơn vị và miền hợp lệ; dùng bảng cùng đồ thị làm bằng chứng.',explain:e.lesson.explanation}:e.learning||{change:`Điều chỉnh ${p.label.toLowerCase()}; giữ các thông số còn lại.`,observe:`Theo dõi mô hình và ba số đọc. ${e.description}`,explain:(e.analysis||e.theory||e.formula).split(/(?<=[.!?])\s/)[0]};const content=[model.change,model.observe,model.explain];return `<section class="learning-coach"><div class="coach-header"><div>${['Thay đổi','Quan sát','Giải thích'].map((name,i)=>`<button data-coach="${i}" class="${step===i?'selected':''}" aria-pressed="${step===i}"><b>${i+1}</b>${name}</button>`).join('')}</div></div><p>${esc(content[step]||content[0])}</p><div class="coach-actions">${step===0?(e.lesson?'<button data-action="lesson-control">Đến biến khảo sát ↗</button>':'<button data-action="coach-try">Thử một thiết lập ↗</button>'):step===1?'<button data-action="coach-record">Ghi kết quả ＋</button>':'<button data-panel="tasks">Viết giải thích →</button>'}${e.lesson?'<button data-action="speak-intro">◖ Nghe thuyết minh mô hình</button>':'<button data-action="speak-coach">◖ Nghe gợi ý</button>'}</div></section>`;}
