const glyph = path => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor"
  stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
const fitIcon = glyph('M9 4H4v5m0-5 6 6m5-6h5v5m0-5-6 6M9 20H4v-5m0 5 6-6m5 6h5v-5m0 5-6-6');
const expandIcon = glyph('M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5');
const shrinkIcon = glyph('M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5');
const settingsIcon = glyph('M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M7 4v4m10 2v4M7 16v4');

function element(name, className) {
  const el = document.createElement(name);
  el.className = className;
  return el;
}

function viewTools(host, t, bar) {
  const q = selector => host.querySelector(selector);
  const tools = element('div','bench-views');
  tools.setAttribute('role','group');
  tools.setAttribute('aria-label', t(['Góc nhìn dụng cụ','Equipment view']));
  for (const mode of ['3d','2d']) {
    const button = q('[data-practice-view="'+mode+'"]') || document.createElement('button');
    button.type = 'button';
    button.dataset.practiceView = mode;
    button.textContent = mode.toUpperCase();
    button.setAttribute('aria-pressed', String((host.dataset.practiceShown || '3d') === mode));
    tools.append(button);
  }
  const fit = q('[data-practice-fit],#rail-home');
  const full = q('[data-expand],#rail-full') || document.createElement('button');
  fit.dataset.practiceFit = '';
  full.dataset.expand = '';
  const describe = (button, title, markup) => {
    button.type = 'button';
    button.title = title;
    button.setAttribute('aria-label', title);
    button.innerHTML = markup;
  };
  describe(fit, t(['Vừa bàn','Fit view']), fitIcon);
  tools.append(fit,full);
  bar.append(tools);

  // Keep the configuration panel accessible even in fullscreen and in 2D.
  const listeners = new AbortController();
  const on = (target, key, fn) => target.addEventListener(key, fn, {signal:listeners.signal});
  const readings = host.parentElement.querySelector('.practice-side');
  const active = () => document.fullscreenElement === host || host.classList.contains('bench-expanded');
  function update() {
    const open = active();
    // Keep a single record button, including in native fullscreen.
    if (open && readings.parentElement !== host) host.append(readings);
    else if (!open && readings.parentElement === host) host.after(readings);
    full.setAttribute('aria-pressed',String(open));
    describe(full, open ? t(['Thu gọn','Exit full screen']) : t(['Toàn màn hình','Full screen']),
      open ? shrinkIcon : expandIcon);
  }
  on(document,'fullscreenchange',update);
  on(document,'keydown',e=>{
    if (e.key==='Escape' && host.classList.contains('bench-expanded')) {
      host.classList.remove('bench-expanded');
      update();
      full.focus({preventScroll:true});
    }
  });
  on(full,'click',async()=>{
    if (document.fullscreenElement === host) await document.exitFullscreen().catch(()=>{});
    else if (host.classList.contains('bench-expanded')) {
      host.classList.remove('bench-expanded');
      full.focus({preventScroll:true});
    } else {
      try { await host.requestFullscreen(); }
      catch { if (!listeners.signal.aborted) host.classList.add('bench-expanded'); }
    }
    update();
  });
  on(fit,'click',()=>{
    if (host.dataset.practiceShown !== '2d') return;
    // Flat diagrams have no camera. Restore the sheet origin and center the view.
    for (const box of host.querySelectorAll('.osc-window,.sw-diagram,.ohm-bench')) box.scrollLeft=0;
    tools.scrollIntoView({block:'nearest',inline:'nearest'});
  });
  update();
  return () => {
    listeners.abort();
    if (readings.parentElement === host) host.after(readings);
    host.classList.remove('bench-expanded');
  };
}

// Use the live controls rather than copies so keyboard bindings, guides,
// the recorder and the simulator always refer to the same DOM nodes.
export function arrangeBench(body,t) {
  const host=body.querySelector('#practiceApparatus');
  const q=selector=>host.querySelector(selector);
  let panel, bar=q('.practice-view-toolbar,.hz-bar,.nt-bar,.nd-bar,.hp-toolbar,.ep-toolbar');
  if(q('.rail-shell')){
    bar=element('div','bench-rail-bar');
    q('#rail-stage').before(bar);
    bar.append(q('.rail-selector'));
    panel=q('#rail-desk');
  }else if(q('.practice-ohm,.skate-lab')){
    const container=q('.practice-ohm,.skate-lab');
    panel=element('section','bench-panel');
    for(const child of container.querySelectorAll('.ohm-settings,.ohm-branches,.ohm-scale,.ohm-leads,.skate-fields,.skate-hint')) panel.append(child);
    const scene=element('div','bench-scene');
    scene.append(...container.children);
    container.append(scene,panel);
    container.classList.add('bench-split');
  }else{
    panel=q('.sw-kit,.osc-console,.rp-settings,.ep-panel,.hp-controls,.hz-settings,.nt-settings,.nd-settings');
    if(q('.rp-observe')) q('.rp-observe').prepend(bar);
    if(panel.matches('.sw-kit,.osc-console')) {
      // These controls move in front of .practice-auxiliary on each 3D switch.
      const shell=q('.practice-view');
      const scene=element('div','bench-scene');
      for(const child of [...shell.children]) {
        if(child!==panel && !child.matches('.practice-auxiliary')) scene.append(child);
      }
      shell.prepend(scene);
    }
  }
  panel.classList.add('bench-panel');
  bar.classList.add('bench-bar');
  const title=panel.querySelector(':scope > h2') || document.createElement('h2');
  title.className='bench-title';
  title.innerHTML=settingsIcon;
  title.append(t(['Thiết lập thí nghiệm','Experiment setup']));
  panel.prepend(title);
  const quality=q('[data-practice-quality]');
  if (quality) {
    const row=element('label','bench-quality');
    row.append(t(['Độ nét','Quality']),quality);
    panel.append(row);
    q('.practice-quality,.ep-camera label')?.remove();
  }
  const modes=q('.practice-view-modes');
  if (modes) {
    const camera=q('.practice-camera-tools');
    q('.practice-render-tools').prepend(camera);
  }
  const dispose=viewTools(host,t,bar);
  modes?.remove();
  q('.rail-tools')?.remove();

  const side=body.querySelector('.practice-side');
  const header=element('div','bench-meter-head');
  header.append(side.querySelector('h2'),side.querySelector('#practiceRun'),body.querySelector('[data-practice-action=record]'));
  side.prepend(header);
  for (const [key, path] of [
    ['practiceApparatus','M9 3h6M10 3v7l-6 9a1.3 1.3 0 0 0 1 2h14a1.3 1.3 0 0 0 1-2l-6-9V3m-6 12h8'],
    ['practiceNotebook','M5 3h14v18H5zM3 7h4m-4 5h4m-4 5h4m3-10h6m-6 4h5']
  ]) body.querySelector('[data-practice-jump="'+key+'"]').insertAdjacentHTML('afterbegin',glyph(path));
  return dispose;
}
