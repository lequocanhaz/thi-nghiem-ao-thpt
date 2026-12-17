"""Run python -B checks/browser-vector-components-v176.py local|BASE_URL CHROME [WIDTH ...].

For a 4K PNG, Full HD PNG and the catalogue image, set LAB_SCREENSHOTS and pass --preview instead of widths.
"""
import base64
import json
import math
import os
import runpy
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
out = os.environ.get('LAB_SCREENSHOTS')


def preview(canvas):
    # Centre-crop the 16:9 drawing buffer to the catalogue's 16:10 thumbnail.
    data = canvas.evaluate("""c=>{
        const thumb=document.createElement('canvas');
        thumb.width=640;thumb.height=400;
        const ctx=thumb.getContext('2d'),w=c.height*1.6;
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(c,(c.width-w)/2,0,w,c.height,0,0,640,400);
        const pixels=ctx.getImageData(0,0,640,400).data;
        if(!pixels.some((n,i)=>i%4===0&&n>128))throw Error('Empty preview');
        return [c.toDataURL(),thumb.toDataURL('image/webp',.95)];
    }""")
    for name, image in zip(('vector_components-4k.png', 'vector_components.webp'), data):
        path = Path(out) / name
        path.write_bytes(base64.b64decode(image.split(',', 1)[1]))
        print('Saved', path, flush=True)


def lab(page, base, width, capture):
    q = page.locator
    host = q('#practiceApparatus')
    canvas = host.locator('canvas[data-practice-canvas]')
    record = q('[data-practice-action=record]')
    run = host.locator('[data-cm-run]')
    quality = q('[data-practice-quality]')
    touch = width < 600

    def field(name):
        return host.locator(f'[data-force-setting="{name}"]')

    def tap(el, **kw):
        (el.tap if touch else el.click)(**kw)

    def snap(name):
        if out and not capture:
            host.screenshot(path=str(Path(out) / f'{width}{name}.png'))

    def ready():
        expect(host).to_have_attribute('data-practice-shown', '3d', timeout=45000)
        expect(canvas).to_be_visible()
        page.wait_for_timeout(420)

    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert host.evaluate('h=>h.scrollWidth<=h.clientWidth+1')

    def step(i):
        expect(host).to_have_attribute('data-cm-step', str(i))
        expect(host).not_to_have_attribute('data-assembling', '')

    def phase(name):
        expect(host).to_have_attribute('data-cm-phase', name)

    def point(name):
        canvas.scroll_into_view_if_needed()
        page.wait_for_timeout(140)
        return json.loads(canvas.get_attribute('data-points'))[name]

    def hit(name):
        x, y = point(name)
        tap(canvas, position=dict(x=x, y=y))

    def view(name):
        tap(host.locator(f'[data-cm-view="{name}"]'))
        expect(canvas).to_have_attribute('data-view', name)
        page.wait_for_timeout(450)

    def drag_grip():
        x, y = point('grip')
        rect = canvas.bounding_box()
        x, y = rect['x']+x, rect['y']+y
        dx = -rect['width'] * .04
        if touch:
            session = page.context.new_cdp_session(page)
            try:
                for i in range(10):
                    event = 'touchStart' if i == 0 else 'touchMove' if i < 9 else 'touchEnd'
                    xy = [dict(x=x+dx*i/8, y=y+dx*i/8)] if i < 9 else []
                    session.send('Input.dispatchTouchEvent', dict(type=event, touchPoints=xy))
            finally:
                session.detach()
        else:
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x+dx, y+dx, steps=8)
            page.mouse.up()
        assert 30 < float(field('angle').input_value()) <= 90
        expect(canvas).to_have_attribute('data-view', 'front')
        expect(record).to_be_disabled()

    def rows():
        raw = page.evaluate("localStorage.getItem('quanh-practice-vector_components-v1')")
        return json.loads(raw)['runs'][-1]['readings'] if raw else []

    def change(el, value):
        el.fill(str(value))
        el.blur()
        assert math.isclose(float(el.input_value()), value)
        expect(record).to_be_disabled()

    def preset(angle):
        tap(host.locator(f'[data-force-angle="{angle}"]'))
        assert float(field('angle').input_value()) == angle
        expect(record).to_be_disabled()

    def read():
        count = len(rows())
        tap(run)
        phase('sampled')
        expect(record).to_be_enabled()
        assert len(rows()) == count

    def save(force, angle):
        count = len(rows())
        tap(record)
        expect(record).to_be_disabled()
        phase('ready')
        saved = rows()
        assert len(saved) == count + 1
        expect(q('#practiceRows tr')).to_have_count(count + 1)
        row = saved[-1]['values']
        expected = dict(forceA=force, angle=angle, result=force,
                        fx=force*math.cos(math.radians(angle)), fy=force*math.sin(math.radians(angle)))
        for key, value in expected.items():
            assert math.isclose(row[key], value, abs_tol=.000500001), (key, value, row)
        assert math.isclose(math.hypot(row['fx'], row['fy']), force, abs_tol=.00071)
        return row

    def resolution(mode, dims):
        quality.select_option(mode)
        page.wait_for_timeout(480)
        actual = canvas.evaluate("""c=>{
            const gl=c.getContext('webgl2');
            return [gl.drawingBufferWidth,gl.drawingBufferHeight]
        }""")
        assert actual == dims, (mode, dims, actual)

    # Preserve the WebGL pixels only in the optional offline capture pass.
    if capture:
        page.add_init_script("""{
            const get=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(type,options){
                if(type==='webgl2'&&this.hasAttribute('data-practice-canvas'))
                    return get.call(this,type,{...options,preserveDrawingBuffer:true});
                return get.apply(this,arguments);
            };
        }""")
    page.emulate_media(reduced_motion='no-preference')
    page.goto(base+'/index.html#lab/vector_components', wait_until='domcontentloaded')
    ready()
    step(0)
    fits()
    snap('initial')
    expect(record).to_be_disabled()
    if not capture:
        tap(host.locator('[data-cm-part="1"]'))
        step(0)
        expect(host.locator('.cm-error')).to_be_visible()
    flights = []
    for i in range(3):
        canvas.evaluate("""c=>{
            const path=new Set(), observer=new MutationObserver(()=>{
                const p=JSON.parse(c.dataset.points).flying;
                if(p)path.add(p.map(Math.round).join(','));
            });
            observer.observe(c,{attributes:true,attributeFilter:['data-points']});
            c.finishSampling=()=>{observer.disconnect();return path.size};
        }""")
        hit('drop' if i == 1 and width == 390 else 'part')
        step(i+1)
        n = canvas.evaluate('c=>c.finishSampling()')
        assert n >= 3, ('missing flight', width, i+1, n)
        flights.append(n)
        expect(record).to_be_disabled()
    print('Assembly', width, flights, flush=True)
    page.wait_for_timeout(450)
    fits()
    phase('ready')
    assert float(field('forceA').input_value()) == 10
    assert float(field('angle').input_value()) == 30
    read()
    for name, value in [('fx', '8,660'), ('fy', '5,000')]:
        expect(host.locator(f'[data-force-readout="{name}"]')).to_contain_text(value)
    snap('captured')
    if not touch:
        resolution('4k', [3840, 2160])
        if capture:
            preview(canvas)
            resolution('fhd', [1920, 1080])
            png = canvas.evaluate("c=>c.toDataURL()")
            (Path(out) / 'vector_components-full-hd.png').write_bytes(base64.b64decode(png.split(',', 1)[1]))
            return
        resolution('fhd', [1920, 1080])
        quality.select_option('auto')
    first = save(10, 30)
    view('front')
    snap('front')
    view('meter')
    snap('meter')
    view('front')
    for name in ('projection', 'reactions'):
        box = host.locator(f'[data-force-vector="{name}"]')
        initial = box.is_checked()
        tap(box)
        assert initial != box.is_checked()
        if not touch and name == "reactions":
            snap("reactions")
        tap(box)
        assert initial == box.is_checked()
    read()
    drag_grip()
    strength = float(field('forceA').input_value())
    hit('angle60')
    assert abs(float(field('angle').input_value())-60) <= (2 if touch else 1)
    assert float(field('forceA').input_value()) == strength
    expect(record).to_be_disabled()
    assert len(rows()) == 1
    preset(45)
    change(field('forceA'), 12.5)
    read()
    diagonal = save(12.5, 45)
    assert diagonal['fx'] == diagonal['fy']
    snap("diagonal")
    if not touch:
        field('forceA').fill('30.5')
        field('forceA').blur()
        expect(host.locator('.cm-error')).to_be_visible()
        assert float(field('forceA').input_value()) == 12.5
        host.locator('[data-setting="angle"]').press('ArrowRight')
        assert float(field('angle').input_value()) == 46
    change(field('angle'), 60)
    read()
    preset(0)
    assert len(rows()) == 2
    change(field('forceA'), 30)
    read()
    assert save(30, 0)['fy'] == 0
    preset(90)
    read()
    limit = save(30, 90)
    assert limit['fx'] == 0
    snap('vertical')
    read()
    assert save(30, 90) == limit
    change(field('forceA'), 0)
    read()
    assert save(0, 90)['result'] == 0
    view('desk')
    if not touch:
        canvas.scroll_into_view_if_needed()
        bounds = canvas.bounding_box()
        x = bounds['x'] + bounds['width']*.47
        y = bounds['y'] + bounds['height']*.13
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x+bounds['width']*.36, y, steps=12)
        page.mouse.up()
        expect(canvas).to_have_attribute('data-view', 'free')
        snap('orbit')
        view('desk')
    before = rows()
    assert len(before) == 6
    expect(q('#practiceAxisX')).to_have_value('angle')
    expect(q('#practiceAxisY')).to_have_value('fy')
    expect(q('#practicePlot svg circle')).to_have_count(6)
    page.reload(wait_until='domcontentloaded')
    ready()
    step(3)
    assert before == rows()
    expect(record).to_be_disabled()
    expect(q('#practicePlot svg circle')).to_have_count(6)
    assert float(field('forceA').input_value()) == 0
    assert float(field('angle').input_value()) == 90
    fits()
    tap(host.locator('[data-cm-clear]'))
    step(0)
    assert before == rows()
    if not touch:
        canvas.press('Space')
        step(1)
        host.locator('[data-assembly-animation]').uncheck()
        for i in (2, 3):
            canvas.press('Enter')
            step(i)
        assert before == rows()
        tap(q('#headerUtilities summary'))
        tap(q('#headerUtilities [data-locale="en-US"]'))
        expect(host.locator('[data-cm-view=desk]')).to_have_text('Bench')
        ready()
        step(3)
        fits()
        snap('en')
        assert before == rows()
        if not q('#headerUtilities [data-locale="vi-VN"]').is_visible():
            tap(q('#headerUtilities summary'))
        tap(q('#headerUtilities [data-locale="vi-VN"]'))
        expect(host.locator('[data-cm-view=desk]')).to_have_text('Toàn bàn')

    page.goto(base+'/index.html?q=phan%20tich%20vecto%20luc#main', wait_until='domcontentloaded')
    q('#search').fill('phan tich vecto luc')
    for selector in ('[data-thumb=vector_components] img', '#dialog .preview-image img'):
        if selector.startswith('#dialog'):
            tap(q('[data-preview=vector_components]'))
        photo = q(selector)
        expect(photo).to_have_attribute('src', 'previews/v176/vector_components.webp')
        photo.scroll_into_view_if_needed()
        photo.evaluate('p=>p.decode()')
        assert photo.evaluate('p=>[p.naturalWidth,p.naturalHeight]') == [640, 400]
    for value in ('10 N', '30°', '8,660', '5,000'):
        expect(q('#dialog')).to_contain_text(value)
    print('PASS vector_components', width, first,
          'angle, force, drag, limits, repeat, notebook, reload, preview', flush=True)


if __name__ == '__main__':
    where, chrome, *sizes = sys.argv[1:]
    capture = sizes == ['--preview']
    if capture and not out:
        raise SystemExit('Set LAB_SCREENSHOTS to an output directory.')
    if out:
        Path(out).mkdir(parents=True, exist_ok=True)
    expect.set_options(timeout=15000)
    with serve(where) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11', '--mute-audio'])
        for width in ([1366] if capture else map(int, sizes or [1366, 390, 320])):
            page = browser.new_page(viewport=dict(width=width, height=900),
                                    is_mobile=width<600, has_touch=width<600, locale='vi-VN')
            page.set_default_timeout(15000)
            page.set_default_navigation_timeout(45000)
            errors = []
            page.on('pageerror', lambda e: (errors.append(str(e)), print('PAGEERROR', e, flush=True)))
            page.on('console', lambda m: print(m.text[:170], flush=True) if m.type == 'error' else None)
            try:
                lab(page, base, width, capture)
                assert not errors, errors
            except Exception:
                if out:
                    page.screenshot(path=str(Path(out) / f'{width}fail.png'))
                raise
            finally:
                page.context.close()
        browser.close()
