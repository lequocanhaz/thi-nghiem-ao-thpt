"""Run python -B checks/browser-vector-sum-v177.py local|BASE_URL CHROME [WIDTH ...].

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
    for name, image in zip(('vector_sum-4k.png', 'vector_sum.webp'), data):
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

    def drag_handle(handle, key):
        initial = float(field(key).input_value())
        x, y = point(handle)
        rect = canvas.bounding_box()
        x, y = rect['x']+x, rect['y']+y
        amount = min(rect['width'], rect['height']) * .095
        dx, dy = (0, -amount) if handle.startswith('load') else (amount, 0)
        before = canvas.get_attribute('data-view')
        if touch:
            session = page.context.new_cdp_session(page)
            try:
                for i in range(10):
                    event = 'touchStart' if i == 0 else 'touchMove' if i < 9 else 'touchEnd'
                    xy = [dict(x=x+dx*i/8, y=y+dy*i/8)] if i < 9 else []
                    session.send('Input.dispatchTouchEvent', dict(type=event, touchPoints=xy))
            finally:
                session.detach()
        else:
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x+dx, y+dy, steps=8)
            page.mouse.up()
        assert float(field(key).input_value()) != initial, (handle, key, initial)
        expect(canvas).to_have_attribute('data-view', before)
        expect(record).to_be_disabled()

    def rows():
        raw = page.evaluate("localStorage.getItem('quanh-practice-vector_sum-v1')")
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

    def unbalanced():
        phase('unbalanced')
        expect(run).to_be_disabled()
        expect(record).to_be_disabled()
        expect(host.locator('[data-cm-align]')).to_be_visible()

    def align():
        unbalanced()
        tap(host.locator('[data-cm-align]'))
        phase('ready')
        expect(run).to_be_enabled()
        expect(record).to_be_disabled()

    def read():
        count = len(rows())
        tap(run)
        phase('sampled')
        expect(record).to_be_enabled()
        assert len(rows()) == count

    def save(a, b, angle):
        count = len(rows())
        tap(record)
        expect(record).to_be_disabled()
        phase('ready')
        saved = rows()
        assert len(saved) == count + 1
        expect(q('#practiceRows tr')).to_have_count(count + 1)
        row = saved[-1]['values']
        # Cosine rule and the residual of all three pulls, independent of the UI.
        alpha = math.radians(angle)
        magnitude = math.sqrt(max(0, a*a+b*b+2*a*b*math.cos(alpha)))
        fx, fy = a+b*math.cos(alpha), b*math.sin(alpha)
        expected = dict(forceA=a, forceB=b, angle=angle, result=magnitude, fx=fx, fy=fy)
        assert row.keys() == expected.keys()
        for key, value in expected.items():
            assert math.isclose(row[key], value, abs_tol=.000500001), (key, value, row)
        state = saved[-1]['state']
        assert state['a'] == a and state['b'] == b and state['angle'] == angle
        beta = math.radians(state['beta'])
        c = state['c']
        residual = math.hypot(fx+c*math.cos(beta), fy+c*math.sin(beta))
        assert residual <= .060000001, (row, state, residual)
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
    page.goto(base+'/index.html#lab/vector_sum', wait_until='domcontentloaded')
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
    for i in range(4):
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
    for key, value in [('a', 3), ('b', 4), ('angle', 90), ('c', 4.5), ('beta', 220)]:
        assert float(field(key).input_value()) == value, key
    for key, mass in [('a', 300), ('b', 400)]:
        expect(host.locator(f'[data-mass="{key}"]')).to_have_text(f'{mass} g')
    unbalanced()
    snap('unbalanced')
    align()
    assert float(field('c').input_value()) == 5
    assert float(field('beta').input_value()) == 233.1
    read()
    for name, value in [('result', '5,000'), ('direction', '53,1')]:
        expect(host.locator(f'[data-force-readout="{name}"]')).to_contain_text(value)
    page.wait_for_timeout(450)
    snap('captured')
    if not touch:
        resolution('4k', [3840, 2160])
        if capture:
            preview(canvas)
            resolution('fhd', [1920, 1080])
            png = canvas.evaluate("c=>c.toDataURL()")
            (Path(out) / 'vector_sum-full-hd.png').write_bytes(base64.b64decode(png.split(',', 1)[1]))
            return
        resolution('fhd', [1920, 1080])
        quality.select_option('auto')
    first = save(3, 4, 90)
    drag_handle('loada', 'a')
    unbalanced()
    change(field('a'), 3)
    view('top')
    snap('top')
    view('meter')
    snap('meter')
    view('top')
    for name in ('parallelogram', 'vectors'):
        box = host.locator(f'[data-force-vector="{name}"]')
        initial = box.is_checked()
        tap(box)
        assert initial != box.is_checked()
        tap(box)
        assert initial == box.is_checked()
    read()
    drag_handle('sensorC', 'beta')
    unbalanced()
    drag_handle('pulleyB', 'angle')
    assert len(rows()) == 1

    # Equal 4 N inputs at 120° require exactly 4 N at 240°. Adjust manually.
    preset(120)
    change(field('a'), 4)
    change(field('beta'), 240)
    change(field('c'), 4.07)
    unbalanced()
    change(field('c'), 4.06)
    phase('ready')
    change(field('c'), 4)
    phase('ready')
    read()
    assert save(4, 4, 120)['result'] == 4
    snap('manual')
    if not touch:
        field('a').fill('30.1')
        field('a').blur()
        assert float(field('a').input_value()) == 4
        host.locator('[data-setting="angle"]').press('ArrowRight')
        assert float(field('angle').input_value()) == 121

    # At the upper limit both parallel pulls add; for reversed pulls the sign matters.
    preset(0)
    change(field('a'), 30)
    change(field('b'), 30)
    align()
    read()
    assert save(30, 30, 0)['result'] == 60
    snap('parallel')
    preset(180)
    change(field('a'), 3)
    change(field('b'), 4)
    align()
    read()
    assert save(3, 4, 180)['fx'] == -1
    change(field('a'), 4)
    align()
    assert float(field('c').input_value()) == 0
    read()
    zero = save(4, 4, 180)
    assert zero['result'] == 0
    expect(host.locator('[data-force-readout=direction]')).to_have_text('—')
    snap('opposed')
    read()
    assert save(4, 4, 180) == zero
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
    expect(q('#practiceAxisY')).to_have_value('result')
    expect(q('#practicePlot svg circle')).to_have_count(6)
    page.reload(wait_until='domcontentloaded')
    ready()
    step(4)
    assert before == rows()
    expect(record).to_be_disabled()
    expect(q('#practicePlot svg circle')).to_have_count(6)
    assert float(field('a').input_value()) == float(field('b').input_value()) == 4
    assert float(field('angle').input_value()) == 180
    fits()
    tap(host.locator('[data-cm-clear]'))
    step(0)
    assert before == rows()
    if not touch:
        canvas.press('Space')
        step(1)
        host.locator('[data-assembly-animation]').uncheck()
        for i in (2, 3, 4):
            canvas.press('Enter')
            step(i)
        assert before == rows()
        tap(q('#headerUtilities summary'))
        tap(q('#headerUtilities [data-locale="en-US"]'))
        expect(host.locator('[data-cm-view=desk]')).to_have_text('Bench')
        ready()
        step(4)
        fits()
        snap('en')
        assert before == rows()
        if not q('#headerUtilities [data-locale="vi-VN"]').is_visible():
            tap(q('#headerUtilities summary'))
        tap(q('#headerUtilities [data-locale="vi-VN"]'))
        expect(host.locator('[data-cm-view=desk]')).to_have_text('Toàn bàn')

    page.goto(base+'/index.html?q=tong%20hop%20hai%20luc#main', wait_until='domcontentloaded')
    q('#search').fill('tong hop hai luc')
    for selector in ('[data-thumb=vector_sum] img', '#dialog .preview-image img'):
        if selector.startswith('#dialog'):
            tap(q('[data-preview=vector_sum]'))
        photo = q(selector)
        expect(photo).to_have_attribute('src', 'previews/v177/vector_sum.webp')
        photo.scroll_into_view_if_needed()
        photo.evaluate('p=>p.decode()')
        assert photo.evaluate('p=>[p.naturalWidth,p.naturalHeight]') == [640, 400]
    for value in ('3 N', '4 N', '90°', '5,000'):
        expect(q('#dialog')).to_contain_text(value)
    print('PASS vector_sum', width, first,
          'angle, manual balance, sensor, pulley, limits, repeat, notebook, reload, preview', flush=True)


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
