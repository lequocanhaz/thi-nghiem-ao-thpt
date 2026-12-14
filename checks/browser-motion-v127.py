#!/usr/bin/env python3
"""Report frame submissions, not monitor refresh or a guarantee about other hardware."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright


# Count clears of the WebGL canvas, excluding shadow maps and offscreen
# passes. Multiple clears during one animation frame are one submission.
METER = """(() => {
  const proto = WebGL2RenderingContext.prototype;
  let start, prev = null, frames = [], calls = 0, pixels = 0;
  for (const key of ['clear', 'drawElements', 'drawArrays', 'drawElementsInstanced',
                     'drawArraysInstanced', 'texSubImage2D', 'texImage2D']) {
    const original = proto[key];
    proto[key] = function(...args) {
      if (start && this.canvas.dataset?.practiceCanvas != null) {
        if (key.startsWith('draw')) calls++;
        if (key.startsWith('tex')) {
          const src = args.at(-1);
          if (src instanceof HTMLCanvasElement) pixels += src.width * src.height;
        }
        if (key === 'clear' && this.getParameter(this.FRAMEBUFFER_BINDING) === null) {
          const now = document.timeline.currentTime;
          if (now !== prev) {
            if (prev != null) frames.push(now - prev);
            prev = now;
          }
        }
      }
      return original.apply(this, args);
    };
  }
  window.beginMeasurement = () => start = performance.now();
  window.measurement = () => {
    const total = performance.now() - start;
    const n = frames.length, sorted = frames.sort((a,b) => a - b);
    if (!n) throw Error('No frames rendered');
    const gl = document.querySelector('[data-practice-canvas]').getContext('webgl2');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      frames:n, ms:Math.round(total), fps:+(n*1000/total).toFixed(1),
      p95:Math.round(sorted[Math.floor(.95*n)]),
      over50ms:frames.filter(x => x > 50.1).length,
      draws:Math.round(calls/n), canvasPixelsPerFrame:Math.round(pixels/n),
      size:[gl.drawingBufferWidth,gl.drawingBufferHeight],
      gpu:ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)
    };
  };
})()"""


def measure(browser, args, name):
    size = {'width': 3840, 'height': 2160} if args.ultra else {'width': 1366, 'height': 768}
    page = browser.new_page(viewport=size,
                            device_scale_factor=1, locale='vi-VN')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
    page.add_init_script(METER)
    lab = 'oscillation' if name == 'oscillation' else 'standing'
    page.goto(args.url.rstrip('/') + '/index.html#lab/' + lab, wait_until='domcontentloaded', timeout=60000)
    canvas = page.locator('[data-practice-canvas]')
    canvas.wait_for(timeout=60000)
    if args.ultra:
        page.locator('[data-practice-options]').click()
        page.locator('[data-practice-quality]').select_option('4k')
        page.locator('[data-practice-options]').click()
        page.wait_for_function("document.querySelector('[data-practice-canvas]').width >= 3800")
    if lab == 'standing':
        if name == 'spring':
            page.locator('[data-sw-medium=spring]').click()
        for color in ('red', 'black'):
            for device in ('source', 'driver'):
                page.locator(f'[data-sw-jack={device}-{color}]').click()
        page.locator('[data-practice-loop]').click()
        page.locator('[data-practice-pause]').click()
    else:
        page.locator('[data-osc-release]').click()
    canvas.evaluate("c => c.scrollIntoView({block:'center',behavior:'instant'})")
    page.mouse.move(0, 0)
    page.wait_for_timeout(1800)
    page.evaluate('window.beginMeasurement()')
    page.wait_for_timeout(5000)
    result = page.evaluate('window.measurement()')
    print(name, result, flush=True)
    page.screenshot(path=args.out / f'{name}.png')
    page.context.close()
    assert not errors, errors
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4216')
    parser.add_argument('--chromium', required=True)
    parser.add_argument('--ultra', action='store_true', help='Use 3840x2160 and Ultra 4K')
    parser.add_argument('--out', type=Path, required=True)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium, args=['--use-angle=d3d11'])
        try:
            data = {name: measure(browser, args, name) for name in ('string', 'spring', 'oscillation')}
            (args.out / 'motion.json').write_text(json.dumps(data, indent=2), encoding='utf8')
        finally:
            browser.close()
