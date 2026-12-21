import {inquiryStorageKey} from '../inquiry-v72.js?v=72';
import {getLocale, onLocaleChange} from '../i18n.js?v=54';
import {mountPracticeView} from './practice-view.js?v=197';
import {createPracticeClock, inMotion as inFlight} from './practice-clock.js?v=123';
import {createReplay} from './practice-replay.js?v=196';
import {createPlot} from './practice-plot.js?v=196';
import {
  createPracticeSession, createRun, dataSafe, exportPracticeCSV, maxBytes, maxEvents, maxReadings,
  maxRuns, parsePracticeSession, serializePracticeSession, validValues
} from './practice-session.js?v=196';

const escapeHtml = text => String(text).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[char]);

function download(text, filename, mime) {
  const url = URL.createObjectURL(new Blob([text], {type: mime}));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function mountPractice(host, practice, {
  arrangeBench, storage, updateContext, loadStudy, studyAudio, legacySession, legacyLinkedSession, focusTitle, title, lessonTopic
} = {}) {
  const previousKey = 'quanh-practice-' + practice.id + '-v1';
  const key = practice.sessionKey ?? previousKey;
  const exportName = practice.mode && ['uniform','acceleration'].includes(practice.id)
    ? practice.id + '-' + practice.mode : practice.id;
  const previousMeasurements = ['induction','closed_pipe','doppler_source','doppler_observer','wave','calorimetry','phasechange','boyle','isobaric','photoelectric','planck_led','torricelli','pressure','wire_field'].includes(practice.id);
  let previousPractice, combinedRail;
  if (key !== previousKey) {
    try {
      previousPractice = storage?.getItem(previousKey);
      if (practice.mode && ['uniform','acceleration'].includes(practice.id))
        combinedRail = storage?.getItem('quanh-practice-' + practice.id + '-rail-v1');
    }
    catch { /* Existing cart measurements are optional and remain untouched. */ }
  }
  let locale = getLocale();
  const t = pair => pair[locale === 'en-US' ? 1 : 0];
  const label = pair => escapeHtml(t(pair));
  let rawBackup = '';
  let storageError = false;
  let session = createPracticeSession(practice);
  try {
    const saved = storage?.getItem(key);
    if (saved) {
      try { session = parsePracticeSession(saved, practice); }
      catch { rawBackup = saved; }
    } else if (combinedRail) {
      // Each speed mode gets its own copy. Original bytes remain downloadable.
      try { session = parsePracticeSession(combinedRail, practice); }
      catch { /* A malformed old run must not lock a new notebook. */ }
    }
  } catch { storageError = true; }
  // Older worksheets lived independently of the simulation. Keep the
  // original bytes available even if that lesson has no legacy readings.
  let priorWorksheet;
  try { priorWorksheet = storage?.getItem(inquiryStorageKey(practice.id)); }
  catch { /* The main session already reports unavailable storage. */ }
  const run = () => session.runs.at(-1);
  const q = selector => host.querySelector(selector);
  let apparatus, viewport, clock, replay, livePlot;
  const getState = () => replay?.state() ?? run().state;
  const visibility = () => clock?.hide(document.hidden);
  let detachBench;
  function unmount() {
    detachBench?.();
    replay?.destroy();
    viewport?.destroy();
    apparatus?.destroy?.();
    clock?.destroy();
    replay = viewport = apparatus = livePlot = clock = null;
  }
  let draftTimer = 0;
  let alive = true;
  let message = null;
  const commonTools = practice.id !== 'ohm';
  // Keep history local to one trial. Notebook measurements remain immutable.
  const undo = [], redo = [];
  let historyRun = null, guidance = practice.defaultGuidance ?? 'free';
  const readingNotes = practice.id === 'hooke' || practice.readingNotes;

  function historyButtons() {
    if(!commonTools)return;
    const blocked=Boolean(rawBackup)||run().events.length>=maxEvents;
    q('[data-history="undo"]').disabled=blocked||!undo.length;
    q('[data-history="redo"]').disabled=blocked||!redo.length||inFlight(run().state);
  }
  function travel(back) {
    if(!commonTools||rawBackup||run().events.length>=maxEvents)return;
    const from=back?undo:redo, to=back?redo:undo;
    const previous=from.at(-1);
    if(!previous||!practice.validate(previous)||(!back && inFlight(run().state)))return;
    if(!inFlight(run().state))to.push(structuredClone(run().state));
    run().state=from.pop();
    const type=back?'undo':'redo';
    run().events.push({schemaVersion:1,type,action:{type},accepted:true,recordedAt:new Date().toISOString()});
    message={copy:back?['Đã hoàn tác.','Undone.']:['Đã làm lại.','Redone.'],error:false};
    // Unmount active timers and tentative placements before restoring controls.
    build();
    persist();
    q('[data-history="'+(back?'redo':'undo')+'"]:not(:disabled)')?.focus({preventScroll:true});
  }
  function shortcut(event) {
    if(!commonTools||!(event.ctrlKey||event.metaKey)||event.altKey||event.defaultPrevented||
       event.target.closest('input,select,textarea,[contenteditable]'))return;
    const key=event.key.toLowerCase();
    if(key!=='z'&&key!=='y')return;
    event.preventDefault();
    travel(key==='z'&&!event.shiftKey);
  }
  function showHelp() {
    if(!commonTools)return;
    apparatus?.setGuidance?.(guidance);
    const pane=q('[data-practice-hint]');
    pane.hidden=guidance==='free';
    pane.textContent=guidance==='challenge'
      ? t(['Dự đoán kết quả rồi thử hai lần. ','Predict the outcome, then take two readings. '])+t(practice.task)
      : (q('[data-practice-action="record"]').disabled ? t(practice.prompt || practice.task)
        : t(['Đã có số đo. Bấm Ghi số đo, đổi một thông số rồi so sánh hai lần đo.',
          'A reading is ready. Record it, change one setting, and compare your readings.']));
  }
  const suggestedAxes = {
    oscillation: ['massKg', 'meanPeriodS'], lever: ['leftNm', 'rightNm'], freefall: ['timeSquaredS2', 'heightM'],
    hooke: ['extensionM','forceN'], torque_angle:['angle','torqueNm'], vector_sum:['angle','result'], vector_components:['angle','fy'],
    wave_plate:['phaseDeg','stokes3'], spring_series:['extensionM','loadN'], spring_parallel:['extensionM','loadN'],
    lens_power:['labelFocusCm','powerD'], lenses_contact:['secondD','powerD'],
    separated_lenses:['gapCm','imageVergenceD'], magnifier:['focalCm','angular'],
    telescope:['eyepieceCm','angular'], microscope:['intervalCm','angular'], pinhole:['screenM','imageCm'],
    camera_defocus:['fNumber','blurMm'], eye_correction:['farPointM','glassesD'],
    spherical_aberration:['heightRatio','shiftCm'], chromatic_lens:['wavelengthNm','shiftMm'],
    thin_film:['thicknessNm','intensity'], newton_rings:['radiusSquaredMm2','order'], airy_pattern:['radiusMm','intensity']
  };
  let axes = suggestedAxes[practice.id] || [practice.columns[0].key, practice.columns[1].key];
  let customAxes = false;
  const colors = ['#087f8c', '#c06022', '#7655bc', '#2e7142'];
  let formatter = new Intl.NumberFormat(locale, {maximumSignificantDigits: 8});
  const format = number => number == null ? '—' : formatter.format(number);
  const setStatus = (copy, error = false) => {
    message = {copy, error};
    q('#practiceStatus').textContent = t(copy);
    q('#practiceStatus').dataset.error = String(error);
  };
  function showStorageStatus() {
    const rescue = q('[data-practice-action=rescue]');
    if (rescue) rescue.hidden = !storageError || Boolean(rawBackup);
    q('#practiceStorage').textContent = arrangeBench && (rawBackup || storageError)
      ? rawBackup
        ? t(['Không đọc được phiên đã lưu. Hãy tải bản gốc để giữ dữ liệu.', 'The saved session is unreadable. Download the original to preserve your data.'])
        : t(['Trình duyệt chưa lưu được số đo. Hãy lưu bản dự phòng trước khi đóng trang.', 'Your browser could not save the readings. Save a backup before leaving.'])
      : rawBackup
      ? t(['Bản lưu trên thiết bị chưa đọc được. Có thể tải bản gốc hoặc nhập phiên hợp lệ.', 'The device save could not be read. Download the original or import a valid session.'])
      : storageError
        ? t(['Thiết bị chưa lưu được phiên này. Dùng nút Xuất JSON để giữ số liệu.', 'This device could not save the session. Export JSON to keep your data.'])
        : '';
    q('[data-practice-action=backup]').hidden = !rawBackup;
  }
  function persist() {
    if (!rawBackup) {
      try {
        if (!storage) throw new Error('Unavailable storage');
        storage.setItem(key, serializePracticeSession(session));
        storageError = false;
      } catch { storageError = true; }
    }
    showStorageStatus();
  }
  function refreshState() {
    const values = practice.measure(getState());
    const readout = q('#practiceReadout');
    const ready = validValues(practice, values);
    readout.dataset.ready = String(ready);
    readout.innerHTML = ready
      ? practice.columns.filter(column => values[column.key] != null).map(column => '<div><dt>' + label(column.label) + '</dt><dd>' + format(values[column.key]) +
        (column.unit ? ' <span>' + escapeHtml(column.unit) + '</span>' : '') + '</dd></div>').join('')
      : '<div class="practice-unavailable">' + label(['Chưa có phép đo hợp lệ', 'No valid measurement yet']) + '</div>';
    if(!ready)apparatus?.previewReadout?.(readout);
    q('[data-practice-action=record]').disabled = replay?.preview || !ready || apparatus?.isBusy?.() === true || practice.canRecord?.(run().state) === false || run().readings.length >= maxReadings || Boolean(rawBackup);
  }
  function dispatch(action) {
    if (!alive || !dataSafe(action) || !action || Array.isArray(action) || typeof action !== 'object') return false;
    if (rawBackup) return false;
    const replayed = replay?.intercept(action);
    if (replayed != null) return replayed;
    // A timed acquisition can be started by event 400 (or restored at
    // that limit). Its clock may still deliver the final sample. Never drop
    // a student's existing event to make room for the derived transition.
    const fullLog=run().events.length>=maxEvents;
    const completion=practice.tabletop && clock?.delivering && inFlight(run().state) && action.type==='finish';
    if (fullLog && !completion) {
      setStatus(['Lượt đã đủ số thao tác. Mở lượt mới để tiếp tục.', 'This trial has reached its action limit. Begin a new trial to continue.'], true);
      return false;
    }
    const result = apparatus?.guard?.(run().state, action) ?? practice.apply(run().state, action);
    const accepted = result?.state !== undefined && dataSafe(result.state) && practice.validate(result.state) === true;
    const type = typeof action.type === 'string' ? action.type : typeof action.actionType === 'string' ? action.actionType : 'apparatus';
    if(!fullLog)run().events.push({schemaVersion: 1, type: type.slice(0, 64), action: structuredClone(action), accepted, recordedAt: new Date().toISOString()});
    if (accepted) {
      if(commonTools && !inFlight(run().state)) {
        undo.push(structuredClone(run().state));
        if(undo.length>40)undo.shift();
      }
      redo.length=0;
      const before = run().state;
      run().state = result.state;
      replay?.accepted(before, result.state, action);
      apparatus?.paint(run().state);
      viewport?.paint(run().state);
      livePlot?.refresh();
      refreshState();
      setStatus(result.message || ['', '']);
    } else {
      setStatus(result?.message || ['Thao tác chưa hợp lệ. Kiểm tra dụng cụ và thử lại.', 'This action is invalid. Check the setup and try again.'], true);
    }
    historyButtons();
    if(accepted)showHelp();
    persist();
    return accepted;
  }
  function plot() {
    const plotHost = q('#practicePlot');
    const points = session.runs.flatMap((item, index) => item.readings.map(row => ({x: row.values[axes[0]], y: row.values[axes[1]], index})))
      .filter(point => Number.isFinite(point.x) && Number.isFinite(point.y));
    if (!points.length) {
      plotHost.textContent = t(['Ghi số đo để xem các điểm trên đồ thị.', 'Record a reading to plot the data.']);
      return;
    }
    const xColumn = practice.columns.find(column => column.key === axes[0]);
    const yColumn = practice.columns.find(column => column.key === axes[1]);
    const minMax = key => {
      const values = points.map(point => point[key]);
      const min = Math.min(...values), max = Math.max(...values);
      const padding = (max - min || Math.abs(max) || 1) * .1;
      return [min - padding, max + padding];
    };
    const [minX, maxX] = minMax('x'), [minY, maxY] = minMax('y');
    const x = value => 80 + (value - minX) / (maxX - minX) * 440;
    const y = value => 218 - (value - minY) / (maxY - minY) * 180;
    const pointsMarkup = points.map(point => '<circle cx="' + x(point.x).toFixed(2) + '" cy="' + y(point.y).toFixed(2) +
      '" r="4" fill="' + colors[point.index % colors.length] + '"/>').join('');
    const ticks = [0, .5, 1].map(fraction => {
      const valueX = minX + fraction * (maxX - minX), valueY = minY + fraction * (maxY - minY);
      return '<path d="M' + x(valueX) + ' 38V218 M80 ' + y(valueY) + 'H520"/>' +
        '<text x="' + x(valueX) + '" y="237" text-anchor="middle">' + format(valueX) + '</text>' +
        '<text x="73" y="' + (y(valueY) + 4) + '" text-anchor="end">' + format(valueY) + '</text>';
    }).join('');
    const axisLabel = column => t(column.label) + (column.unit ? ' (' + column.unit + ')' : '');
    const plotLabel = t(['Đồ thị số đo', 'Recorded readings']) + ' · ' + axisLabel(yColumn) + ' / ' + axisLabel(xColumn);
    plotHost.innerHTML =
      '<svg viewBox="0 0 550 270" role="img" aria-label="' + escapeHtml(plotLabel) + '">' +
      '<text x="80" y="24">' + escapeHtml(axisLabel(yColumn)) + '</text>' +
      '<g class="practice-ticks">' + ticks + '</g>' + pointsMarkup +
      '<text x="300" y="259" text-anchor="middle">' + escapeHtml(axisLabel(xColumn)) + '</text></svg>' +
      '<ul class="practice-legend">' + [...new Set(points.map(point => point.index))].map(index =>
        '<li><span class="practice-dot tone-' + (index % colors.length) + '" aria-hidden="true"></span>' +
        label(['Lượt ', 'Trial ']) + (index + 1) + '</li>').join('') + '</ul>';
  }
  function refreshNotebook() {
    if(practice.id==='spring_period'&&!customAxes){
      const values=session.runs.flatMap(item=>item.readings).at(-1)?.values;
      axes=['mass',values&&values.periodSquared==null?'period':'periodSquared'];
      q('#practiceAxisX').value=axes[0];
      q('#practiceAxisY').value=axes[1];
    }
    if(practice.id==='pendulum'&&!customAxes){
      const latest=session.runs.flatMap(item=>item.readings).at(-1);
      axes=latest?.values.mode===2?['launch2Deg','speed2Max']:['lengthM','periodSquaredS2'];
      q('#practiceAxisX').value=axes[0];
      q('#practiceAxisY').value=axes[1];
    }
    const rows = q('#practiceRows');
    const fragment = document.createDocumentFragment();
    let count = 0;
    session.runs.forEach((item, index) => item.readings.forEach(row => {
      const tr = fragment.appendChild(document.createElement('tr'));
      const readingIndex = count++;
      tr.dataset.readingIndex = String(readingIndex);
      const values = [String(index + 1), String(readingIndex + 1), ...practice.columns.map(column => format(row.values[column.key]))];
      values.forEach(value => tr.insertCell().textContent = value);
      if (readingNotes) {
        const time = tr.insertCell();
        time.textContent = new Date(row.recordedAt).toLocaleTimeString(locale, {hour:'2-digit', minute:'2-digit', second:'2-digit'});
        time.title = row.recordedAt;
        const note = tr.insertCell();
        note.textContent = row.note ?? '';
        note.className = 'practice-reading-note';
        const actions = tr.insertCell();
        actions.className = 'practice-reading-actions';
        actions.innerHTML = '<button type="button" data-reading-edit aria-label="' + label(practice.readingNotes?['Sửa ghi chú','Edit note']:['Sửa số đo','Edit reading']) + '">' + label(practice.readingNotes?['Ghi chú','Note']:['Sửa','Edit']) + '</button>' +
          '<button type="button" data-reading-delete aria-label="' + label(['Xóa số đo','Delete reading']) + '">' + label(['Xóa','Delete']) + '</button>';
      }
    }));
    rows.replaceChildren(fragment);
    apparatus?.updateReadings?.(session.runs);
    q('#practiceRun').textContent = t(['Lượt ', 'Trial ']) + session.runs.length + ' · ' + run().readings.length + t([' số đo', ' readings']);
    q('[data-practice-action=new]').disabled = Boolean(rawBackup) || session.runs.length >= maxRuns;
    plot();
    livePlot?.refresh();
    viewport?.redraw?.();
  }
  function build() {
    if (practice.restoreState) run().state=practice.restoreState(run().state);
    if(historyRun!==run()) {
      historyRun=run();
      undo.length=redo.length=0;
    }
    const cameraState = viewport?.snapshot();
    const studyOpen = q('#practiceStudy')?.open;
    const speed = clock?.speed ?? (practice.id==='horizontal' ? .125 :
      ['freefall','newton','collision','projectile','braking'].includes(practice.id) ? .25 : .5);
    const showGraph = livePlot?.visible, wide = livePlot?.wide;
    unmount();
    const stableFocus = document.activeElement?.id;
    const unitText = column => column.unit ? ' (' + escapeHtml(column.unit) + ')' : '';
    const columnOptions = practice.columns.map(column =>
      '<option value="' + escapeHtml(column.key) + '">' + label(column.label) + unitText(column) + '</option>').join('');
    host.innerHTML = `
        <nav class="lab-section-nav" aria-label="${label(['Nội dung thí nghiệm', 'Experiment sections'])}">
          <button type="button" data-practice-jump="practiceApparatus" aria-controls="practiceApparatus">${label(['Dụng cụ', 'Equipment'])}</button>
          <button type="button" data-practice-jump="practiceNotebook" aria-controls="practiceNotebook">${label(['Dữ liệu & ghi chép', 'Data and notes'])}</button>
        </nav>
        <section class="practice-workspace" aria-label="${label(['Dụng cụ và số đo', 'Equipment and readings'])}">
          <div id="practiceApparatus" tabindex="-1" role="group" aria-label="${label(['Dụng cụ thí nghiệm', 'Experiment equipment'])}"></div>
          <aside class="practice-side">
            <p class="practice-run" id="practiceRun"></p>
            <h2>${label(['Số chỉ dụng cụ', 'Instrument readings'])}</h2>
            <dl id="practiceReadout"></dl>
            <button type="button" class="practice-primary" data-practice-action="record">${label(['Ghi số đo','Record reading'])}</button>
            ${commonTools ? `<div class="practice-help-controls">
              <button type="button" data-history="undo" aria-keyshortcuts="Control+z">${label(['Hoàn tác','Undo'])}</button>
              <button type="button" data-history="redo" aria-keyshortcuts="Control+y">${label(['Làm lại','Redo'])}</button>
              <label>${label(['Hỗ trợ','Help'])}
                <select data-practice-assist>
                  <option value="free">${label(['Tự thực hành','Independent'])}</option>
                  <option value="guided">${label(['Có hướng dẫn','Guided'])}</option>
                  <option value="challenge">${label(['Thử thách','Challenge'])}</option>
                </select>
              </label>
            </div><p data-practice-hint hidden></p>` : ''}
            <p class="practice-status" id="practiceStatus" role="status"></p>
            <details class="practice-guide"><summary>${label(['Nhiệm vụ khảo sát', 'Investigation task'])}</summary><p>${label(practice.task)}</p></details>
            <details class="practice-guide"><summary>${label(['Giới hạn mô hình', 'Model limits'])}</summary><p>${label(practice.limitations)}</p></details>
          </aside>
        </section>
        <section class="practice-notebook" aria-labelledby="practiceNotebook">
          <div class="practice-notebook-header">
            <h2 id="practiceNotebook" tabindex="-1">${label(['Sổ tay thực nghiệm', 'Experiment notebook'])}</h2>
            <div class="practice-actions">
              <button type="button" data-practice-action="new">${label(['Bắt đầu lượt mới', 'Begin new trial'])}</button>
              ${arrangeBench && !practice.sessionTools ? '' : `<button type="button" data-practice-action="csv">${label(['Xuất CSV', 'Export CSV'])}</button>
              <button type="button" data-practice-action="json">${label(['Xuất JSON', 'Export JSON'])}</button>
              <button type="button" data-practice-action="import">${label(['Nhập phiên', 'Import session'])}</button>
              <input type="file" id="practiceImport" accept="application/json,.json" hidden>`}
              ${legacySession ? `<button type="button" data-practice-action="legacy">${label(['Tải phiên mô phỏng trước đây', 'Download previous simulation session'])}</button>` : ''}
              ${combinedRail ? `<button type="button" data-practice-action="rail-original">${label(['Tải phiên đo kết hợp cũ', 'Download original combined session'])}</button>` : ''}
              ${previousPractice ? `<button type="button" data-practice-action="previous-practice">${label(previousMeasurements?['Tải phiên đo cũ','Download previous measurements']:practice.id==='freefall'?['Tải phiên rơi tự do cũ','Download previous free fall session']:practice.id==='horizontal'?['Tải phiên ném ngang cũ','Download previous horizontal launch session']:practice.id==='projectile'?['Tải phiên ném xiên cũ','Download previous projectile session']:['Tải phiên xe cũ', 'Download previous cart session'])}</button>` : ''}
              ${priorWorksheet ? `<button type="button" data-practice-action="legacy-inquiry">${label(['Tải phiếu khảo sát cũ', 'Download previous worksheet'])}</button>` : ''}
              ${legacyLinkedSession ? `<button type="button" data-practice-action="legacy-link">${label(['Tải thiết lập từ liên kết cũ', 'Download the setup from the old link'])}</button>` : ''}
              <button type="button" data-practice-action="backup" hidden>${label(['Tải bản lưu gốc', 'Download original save'])}</button>
              ${arrangeBench ? `<button type="button" data-practice-action="rescue" hidden>${label(['Lưu bản dự phòng','Save a backup'])}</button>` : ''}
            </div>
          </div>
          <p id="practiceStorage" class="practice-storage" role="status"></p>
          <details class="practice-guide"><summary>${label(['Ghi dự đoán', 'Write a prediction'])}</summary>
            <label for="practicePrediction">${label(['Em dự đoán điều gì trước khi đo?', 'What do you predict before measuring?'])}</label>
            <textarea id="practicePrediction" data-practice-note="prediction" maxlength="4000"></textarea>
          </details>
          <div class="practice-table" role="region" tabindex="0" aria-label="${label(['Bảng số đo theo lượt', 'Readings by trial'])}">
            <table><thead><tr><th scope="col">${label(['Lượt', 'Trial'])}</th><th scope="col">${label(['Điểm', 'Point'])}</th>
              ${practice.columns.map(column => '<th scope="col">' + label(column.label) + '<small>' + unitText(column) + '</small></th>').join('')}
              ${readingNotes ? '<th scope="col">' + label(['Thời gian','Time']) + '</th><th scope="col">' + label(['Ghi chú','Note']) + '</th><th scope="col">' + label(['Thao tác','Actions']) + '</th>' : ''}
            </tr></thead><tbody id="practiceRows"></tbody></table>
          </div>
          <details class="practice-guide" id="practiceGraph"><summary>${label(['Đồ thị số đo', 'Readings plot'])}</summary>
            <div class="practice-axis"><label>${label(['Trục ngang', 'Horizontal axis'])} <select id="practiceAxisX">${columnOptions}</select></label>
            <label>${label(['Trục dọc', 'Vertical axis'])} <select id="practiceAxisY">${columnOptions}</select></label></div>
            <div id="practicePlot" class="practice-plot"></div>
          </details>
          <details class="practice-guide"><summary>${label(['Phân tích và kết luận', 'Analysis and conclusion'])}</summary>
            <label for="practiceAnalysis">${label(['Em thấy quy luật gì trong số đo?', 'What pattern do you see in the readings?'])}</label>
            <textarea id="practiceAnalysis" data-practice-note="analysis" maxlength="4000"></textarea>
            <label for="practiceConclusion">${label(['Kết luận và nguồn sai lệch', 'Conclusion and sources of error'])}</label>
            <textarea id="practiceConclusion" data-practice-note="conclusion" maxlength="4000"></textarea>
          </details>
        </section>
        ${loadStudy ? `<details class="practice-guide practice-study" id="practiceStudy">
          <summary>${label(['Bài học và cơ sở lí thuyết', 'Study guide and theory'])}</summary>
          ${studyAudio ? `<div class="practice-actions">
            <button type="button" data-practice-action="read-study">${label(['Nghe giới thiệu','Listen to the introduction'])}</button>
            <button type="button" data-practice-action="stop-study">${label(['Dừng đọc','Stop reading'])}</button>
          </div>` : ''}
          <div class="practice-study-content"></div>
        </details>` : ''}`;
    const study = q('#practiceStudy');
    if (study) {
      const content = study.querySelector('.practice-study-content');
      let loading = false, loaded = false;
      study.addEventListener('toggle', async () => {
        if (!study.open || loading || loaded) return;
        loading = true;
        content.textContent = t(['Đang tải bài học…', 'Loading the study guide…']);
        try {
          const markup = await loadStudy();
          if (alive && q('#practiceStudy') === study) content.innerHTML = markup;
          loaded = true;
        } catch {
          content.textContent = t(['Chưa tải được bài học. Hãy tải lại trang để thử lại.', 'The study guide did not load. Reload the page to try again.']);
        } finally { loading = false; }
      });
      study.open = Boolean(studyOpen);
    }
    for (const field of host.querySelectorAll('[data-practice-note]')) {
      field.value = run().notes[field.dataset.practiceNote];
      field.readOnly = Boolean(rawBackup);
    }
    q('#practiceAxisX').value = axes[0];
    q('#practiceAxisY').value = axes[1];
    clock = createPracticeClock(window, speed);
    visibility();
    replay = createReplay({
      clock, practice, current: () => run().state, apparatus: () => apparatus,
      onCycle: () => livePlot?.reset(),
      draw(state) {
        if (apparatus.paintReplay) apparatus.paintReplay(state);
        else apparatus.paint(state);
        viewport?.paint(state);
        livePlot?.refresh();
        refreshState();
      }
    });
    apparatus = practice.mount(q('#practiceApparatus'), {
      getState, dispatch, t, labTime: clock, replay, refreshState,
      getReadings: () => run().readings.map(row => ({...row.values}))
    });
    apparatus.paint(run().state);
    if (!apparatus.attachRail) livePlot = createPlot({practice, t, axes: () => axes, getState,
      rows: () => run().readings.map(r => r.values), device: () => apparatus});
    if (livePlot && showGraph !== undefined) livePlot.setVisible(showGraph);
    else if (practice.tabletop || practice.id === 'standing' || practice.id === 'ohm' || practice.id === 'hooke') livePlot.setVisible(true);
    else if (practice.id === 'oscillation') livePlot.setVisible(false);
    if (wide) livePlot?.setWide(true);
    viewport = mountPracticeView(q('#practiceApparatus'), practice.id, {
      storage, getState, dispatch, t, apparatus, getReadings: () => run().readings.map(row => ({...row.values})), cameraState, labTime: clock, livePlot, replay,
      lessonId:practice.id, lessonTopic, lessonTitle:title?.() || t(practice.name)
    });
    detachBench = arrangeBench?.(host, t);
    refreshState();
    refreshNotebook();
    historyButtons();
    if(commonTools) {
      q('[data-practice-assist]').value=guidance;
      showHelp();
    }
    showStorageStatus();
    if (message) setStatus(message.copy, message.error);
    if (stableFocus) document.getElementById(stableFocus)?.focus({preventScroll: true});
  }
  function record() {
    if (replay?.preview || apparatus?.isBusy?.() === true || practice.canRecord?.(run().state) === false) return;
    const values = practice.measure(run().state);
    if (rawBackup || !validValues(practice, values) || run().readings.length >= maxReadings) return;
    if(practice.afterRecord)run().state=practice.afterRecord(run().state);
    run().readings.push({recordedAt: new Date().toISOString(), values, state: structuredClone(run().state)});
    refreshNotebook();
    refreshState();
    apparatus?.recorded?.();
    setStatus(['Đã ghi số đo vào sổ tay.', 'Reading recorded in the notebook.']);
    persist();
    updateContext?.();
  }
  function click(event) {
    const historyButton=event.target.closest('[data-history]');
    if(historyButton){travel(historyButton.dataset.history==='undo');return;}
    const sectionId = event.target.closest('[data-practice-jump]')?.dataset.practiceJump;
    if (sectionId) {
      const section = q('#' + sectionId);
      section?.scrollIntoView({block:'start'});
      section?.focus({preventScroll:true});
      return;
    }
    if (readingNotes) {
      const rowElement = event.target.closest('tr[data-reading-index]');
      const readingIndex = rowElement ? Number(rowElement.dataset.readingIndex) : -1;
      const readings = session.runs.flatMap(item => item.readings);
      const target = readingIndex >= 0 ? readings[readingIndex] : null;
      if (target && event.target.closest('[data-reading-delete]')) {
        if (confirm(t(['Xóa số đo này khỏi sổ tay?','Delete this reading from the notebook?']))) {
          for (const item of session.runs) { const index = item.readings.indexOf(target); if (index >= 0) { item.readings.splice(index, 1); break; } }
          refreshNotebook(); persist(); setStatus(['Đã xóa số đo.','Reading deleted.']);
        }
        return;
      }
      if (target && event.target.closest('[data-reading-edit]')) {
        // Other instruments validate every recorded value against its setup.
        // A learner can annotate that snapshot without rewriting the data.
        if (practice.readingNotes) {
          const noteValue=window.prompt(t(['Ghi chú','Note']),target.note??'');
          if(noteValue===null)return;
          if(noteValue.length>4000){setStatus(['Ghi chú tối đa 4.000 ký tự.','Notes are limited to 4,000 characters.'],true);return;}
          target.note=noteValue;
          refreshNotebook(); persist(); setStatus(['Đã lưu ghi chú.','Note saved.']);
          return;
        }
        const forceValue = Number(window.prompt(t(['Lực kéo F (N)','Pulling force F (N)']), target.values.forceN));
        const extensionValue = Number(window.prompt(t(['Độ dãn Δℓ (m)','Extension Δℓ (m)']), target.values.extensionM));
        const noteValue = window.prompt(t(['Ghi chú','Note']), target.note ?? '');
        const valid = Number.isFinite(forceValue) && Number.isFinite(extensionValue) && forceValue >= 0 && extensionValue >= 0 &&
          Math.abs(forceValue - 24 * extensionValue) <= 0.03 && typeof noteValue === 'string' && noteValue.length <= 4000;
        if (!valid) { setStatus(['Số đo không hợp lệ. Với Hooke cần F ≈ kΔℓ và giá trị không âm.','Invalid reading. Hooke requires F ≈ kΔℓ and non-negative values.'], true); return; }
        target.values = {...target.values, forceN:Number(forceValue.toFixed(4)), extensionM:Number(extensionValue.toFixed(4)), addedMassKg:Number((forceValue / 9.81).toFixed(6))};
        target.note = noteValue;
        refreshNotebook(); persist(); setStatus(['Đã sửa số đo.','Reading updated.']);
        return;
      }
    }
    const action = event.target.closest('[data-practice-action]')?.dataset.practiceAction;
    if (action === 'record') record();
    else if (action === 'read-study') studyAudio?.play();
    else if (action === 'stop-study') studyAudio?.stop();
    else if (action === 'new' && !rawBackup && session.runs.length < maxRuns) {
      session.runs.push(createRun(practice));
      message = {copy: ['Đã mở lượt mới. Số đo lượt trước vẫn có trong sổ tay.', 'New trial started. Earlier readings remain in the notebook.'], error: false};
      build();
      persist();
      updateContext?.();
      focusTitle?.();
    } else if (action === 'import') q('#practiceImport').click();
    else if (action === 'csv') download(exportPracticeCSV(session, practice), exportName + '-readings.csv', 'text/csv;charset=utf-8');
    else if (action === 'json' || (action === 'rescue' && storageError)) {
      try { download(serializePracticeSession(session), exportName + '-practice.json', 'application/json'); }
      catch { setStatus(arrangeBench ? ['Phiên quá lớn để lưu bản dự phòng.', 'Session too large to back up.'] : ['Phiên vượt dung lượng xuất JSON. Có thể xuất bảng CSV.', 'The session exceeds the JSON size limit. Export the CSV readings.'], true); }
    } else if (action === 'backup' && rawBackup) download(rawBackup, practice.id + '-original.json', 'application/json');
    else if (action === 'legacy' && legacySession) download(JSON.stringify(legacySession,null,2), practice.id + '-legacy.json', 'application/json');
    else if (action === 'rail-original' && combinedRail) download(combinedRail, practice.id + '-combined.json', 'application/json');
    else if (action === 'previous-practice' && previousPractice) download(previousPractice, practice.id + (previousMeasurements?'-previous.json':practice.id==='freefall'?'-magnet.json':['horizontal','projectile'].includes(practice.id)?'-tray.json':'-cart.json'), 'application/json');
    else if (action === 'legacy-inquiry' && priorWorksheet) download(priorWorksheet, practice.id + '-worksheet.json', 'application/json');
    else if (action === 'legacy-link' && legacyLinkedSession) download(JSON.stringify(legacyLinkedSession,null,2), practice.id + '-shared-model.json', 'application/json');
  }
  const saveDraft = () => {
    clearTimeout(draftTimer);
    draftTimer = 0;
    persist();
  };
  function input(event) {
    const field = event.target;
    if (!field.dataset.practiceNote || rawBackup) return;
    run().notes[field.dataset.practiceNote] = field.value.slice(0, 4000);
    clearTimeout(draftTimer);
    draftTimer = setTimeout(saveDraft, 250);
  }
  async function change(event) {
    if(event.target.matches('[data-practice-assist]')) {
      guidance=event.target.value;
      showHelp();
      return;
    }
    if (['practiceAxisX', 'practiceAxisY'].includes(event.target.id)) {
      customAxes = true;
      axes[event.target.id === 'practiceAxisX' ? 0 : 1] = event.target.value;
      plot();
      livePlot?.refresh();
    }
    if (event.target.id !== 'practiceImport') return;
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      if (file.size > maxBytes * 3) throw new RangeError('File size');
      const imported = parsePracticeSession(await file.text(), practice);
      if (!alive || !confirm(t(['Mở phiên từ tệp và thay phiên đang dùng? Hãy xuất JSON trước nếu muốn giữ phiên hiện tại.', 'Open the file and replace the current session? Export JSON first if you want to keep this session.']))) return;
      if (!storage) throw new Error('Unavailable storage');
      storage.setItem(key, serializePracticeSession(imported));
      session = imported;
      rawBackup = '';
      storageError = false;
      clearTimeout(draftTimer);
      draftTimer = 0;
      message = {copy: ['Đã mở phiên từ tệp.', 'Session opened from file.'], error: false};
      build();
      updateContext?.();
    } catch {
      if (alive) setStatus(['Chưa nhập được phiên. Kiểm tra tệp JSON của đúng bài và dung lượng lưu.', 'Could not import this session. Check the JSON is for this lab and storage is available.'], true);
    }
  }
  build();
  focusTitle?.();
  const unsubscribe = onLocaleChange(next => {
    const selected = next.locale;
    if (!alive || selected === locale) return;
    locale = selected;
    formatter = new Intl.NumberFormat(locale, {maximumSignificantDigits: 8});
    build();
  });
  host.addEventListener('click', click);
  host.addEventListener('keydown',shortcut);
  host.addEventListener('input', input);
  host.addEventListener('change', change);
  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', saveDraft);
  return {
    destroy() {
      alive = false;
      document.removeEventListener('visibilitychange', visibility);
      unmount();
      if (draftTimer) saveDraft();
      unsubscribe();
      host.removeEventListener('click', click);
      host.removeEventListener('keydown',shortcut);
      host.removeEventListener('input', input);
      host.removeEventListener('change', change);
      window.removeEventListener('pagehide', saveDraft);
    },
    getContext() {
      return {
        id: practice.id, catalogId: practice.id, title: title?.() ?? t(practice.name),
        conditions: t(practice.limitations), parameters: [],
        columns: practice.columns.map(column => t(column.label) + ' (' + column.unit + ')'),
        measurements: session.runs.flatMap(item => item.readings).slice(-12).map(row => practice.columns.map(column => row.values[column.key]))
      };
    }
  };
}
