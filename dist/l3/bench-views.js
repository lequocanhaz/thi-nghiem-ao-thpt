// A canvas cannot change from WebGL to 2D. Reuse one drawing surface per
// view so switching back never rebuilds the room, textures or GPU context.
// The owning lesson keeps the clock, interactions and notebook.
export function bindCanvasViews(host, life, {load, activate, failed}) {
  const {signal} = life;
  const key = 'quanh-practice-view-' + host.closest('[data-practice-id]')?.dataset.practiceId + '-v2';
  const cache = new Map();
  let canvas = host.querySelector('[data-practice-canvas]');
  const template = canvas.cloneNode(false);
  let active, pending, requested, remember = false;

  function mark(mode) {
    host.dataset.practiceShown = mode;
    for (const button of host.querySelectorAll('[data-practice-view]')) {
      button.setAttribute('aria-pressed', String(button.dataset.practiceView === mode));
    }
    if (remember && mode === requested) {
      try { localStorage.setItem(key, mode); } catch { /* Per-page choice. */ }
    }
  }

  async function open(mode) {
    requested = mode;
    if (pending || signal.aborted) return;
    if (mode === active) return mark(mode);
    pending = mode;
    const previous = canvas;
    try {
      let entry = cache.get(mode);
      if (!entry) {
        const create = await load(mode);
        if (signal.aborted || requested !== mode) return;
        if (active) canvas = template.cloneNode(false);
        if (canvas !== previous) previous.replaceWith(canvas);
        const view = await create(canvas);
        if (signal.aborted) { view.destroy(); return; }
        // WebGL can fall back to the plan even when 3D was requested.
        const actual = view.spatial ? '3d' : '2d';
        if (cache.has(actual)) {
          view.destroy();
          canvas.replaceWith(previous);
          canvas = previous;
          return;
        }
        entry = {view,canvas};
        cache.set(actual,entry);
      } else {
        previous.replaceWith(entry.canvas);
        canvas = entry.canvas;
        entry.view.resize?.();
      }
      if (active) cache.get(active).view.spin?.(false);
      const first = !active;
      active = entry.view.spatial ? '3d' : '2d';
      mark(active);
      activate(entry.view,first);
    } catch (error) {
      if (signal.aborted) return;
      if (active && previous !== canvas) {
        canvas.replaceWith(previous);
        canvas = previous;
      }
      if (!active && mode === '3d') {
        const clean = template.cloneNode(false);
        canvas.replaceWith(clean);
        canvas = clean;
        requested = '2d';
      } else if (!active) failed(error);
      else console.error(error);
    } finally {
      pending = null;
      if (requested !== mode && !signal.aborted) open(requested);
    }
  }

  signal.addEventListener('abort',()=>{
    for (const {view} of cache.values()) view.destroy();
    cache.clear();
  },{once:true});
  host.addEventListener('click', event => {
    const mode = event.target.closest('[data-practice-view]')?.dataset.practiceView;
    if (mode) { remember = true; open(mode); }
  }, {signal});
  let preferred = '3d';
  try { if (localStorage.getItem(key) === '2d') preferred = '2d'; } catch { /* No storage. */ }
  open(preferred);
}
