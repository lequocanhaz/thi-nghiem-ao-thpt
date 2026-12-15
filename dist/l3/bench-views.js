// One WebGL surface per lesson. Old presentation preferences must never
// replace the equipment, restart the timer or change the saved notebook.
export function bindCanvasViews(host, life, {load, activate, failed}) {
  const {signal} = life;
  const canvas = host.querySelector('[data-practice-canvas]');
  const status = canvas.parentElement.querySelector('[role="status"]');
  let view;
  signal.addEventListener('abort', () => {
    view?.destroy();
    delete host.dataset.practiceShown;
  }, {once:true});
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    if (!status) return;
    status.textContent = document.documentElement.lang.startsWith('en')
      ? 'Restoring 3D… If this continues, reload the page.'
      : 'Đang khôi phục hình ảnh 3D… Nếu phải chờ lâu, hãy tải lại trang.';
    status.hidden = false;
  }, {signal});
  canvas.addEventListener('webglcontextrestored', () => {
    if (view && status) status.hidden = true;
  }, {signal});

  async function open() {
    try {
      const create = await load();
      if (signal.aborted) return;
      const next = await create(canvas);
      if (signal.aborted) { next.destroy(); return; }
      view = next;
      host.dataset.practiceShown = '3d';
      activate(view, true);
    } catch (error) {
      if (!signal.aborted) {
        delete host.dataset.practiceShown;
        failed(error);
      }
    }
  }
  open();
}
