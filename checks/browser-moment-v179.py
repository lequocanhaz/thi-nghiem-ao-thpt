"""Run python -B checks/browser-moment-v179.py local|BASE_URL CHROME [WIDTH ...].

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
    for name, image in zip(('torque_angle-4k.png', 'torque_angle.webp'), data):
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
        return host.locator(f'[data-moment-setting="{name}"]')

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
        dx, dy = (0, -amount) if handle == 'gauge' else (amount, 0)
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
        raw = page.evaluate("localStorage.getItem('quanh-practice-torque_angle-v1')")
        return json.loads(raw)['runs'][-1]['readings'] if raw else []

    def change(el, value):
        el.fill(str(value))
        el.blur()
        assert math.isclose(float(el.input_value()), value)
        expect(record).to_be_disabled()

    def preset(angle):
        tap(host.locator(f'[data-moment-angle="{angle}"]'))
        assert float(field('angle').input_value()) == angle
        expect(record).to_be_disabled()

    def read():
        count = len(rows())
        tap(run)
        phase('sampled')
        expect(record).to_be_enabled()
        assert len(rows()) == count

    def save(distance, force, angle):
        count = len(rows())
        tap(record)
        expect(record).to_be_disabled()
        phase('ready')
        saved = rows()
        assert len(saved) == count + 1
        expect(q('#practiceRows tr')).to_have_count(count + 1)
        row = saved[-1]['values']
        # The perpendicular component and perpendicular distance give the same moment.
        sine = math.sin(math.radians(angle))
        expected = dict(lengthM=distance, forceN=force, angle=angle, torqueNm=distance*force*sine,
                        armM=distance*sine, perpendicularN=force*sine)
        assert row.keys() == expected.keys()
        for key, value in expected.items():
            assert math.isclose(row[key], value, abs_tol=.000500001), (key, value, row)
        state = saved[-1]['state']
        assert state['arm'] and state['tether'] and state['meter']
        assert state['distance'] == round(distance*100) and state['angle'] == angle
        assert state['force'] == force*2 and not state['sampled'] and state['recorded']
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
    page.goto(base+'/index.html#lab/torque_angle', wait_until='domcontentloaded')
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
    for key, value in [('distance', 1), ('force', 10), ('angle', 30)]:
        assert float(field(key).input_value()) == value, key
    read()
    for name, value in [('arm', '0,500'), ('perpendicular', '5,000'), ('moment', '5,000')]:
        expect(host.locator(f'[data-moment-readout="{name}"]')).to_contain_text(value)
    page.wait_for_timeout(450)
    snap('captured')
    if not touch:
        resolution('4k', [3840, 2160])
        if capture:
            preview(canvas)
            resolution('fhd', [1920, 1080])
            png = canvas.evaluate("c=>c.toDataURL()")
            (Path(out) / 'torque_angle-full-hd.png').write_bytes(base64.b64decode(png.split(',', 1)[1]))
            return
        resolution('fhd', [1920, 1080])
        quality.select_option('auto')
    first = save(1, 10, 30)
    view('front')
    snap('front')
    view('meter')
    snap('meter')
    view('front')
    for name in ('line', 'vectors'):
        box = host.locator(f'[data-moment-vector="{name}"]')
        initial = box.is_checked()
        tap(box)
        assert initial != box.is_checked()
        tap(box)
        assert initial == box.is_checked()
    read()
    drag_handle('ring', 'distance')
    assert 1 < float(field('distance').input_value()) <= 3
    assert float(field('angle').input_value()) == 30
    read()
    drag_handle('gauge', 'angle')
    assert 30 < float(field('angle').input_value()) <= 90
    assert len(rows()) == 1

    # Non-integral length and half-newton load test both stored conversion factors.
    change(field('distance'), 1.35)
    change(field('force'), 12.5)
    preset(45)
    read()
    save(1.35, 12.5, 45)
    snap('diagonal')
    if not touch:
        for key, invalid, previous in [('distance', .19, 1.35), ('force', 30.5, 12.5), ('angle', 91, 45)]:
            field(key).fill(str(invalid))
            field(key).blur()
            expect(host.locator('.cm-error')).to_be_visible()
            assert float(field(key).input_value()) == previous
        host.locator('[data-setting="angle"]').press('ArrowRight')
        assert float(field('angle').input_value()) == 46

    # A parallel pull gives zero even at maximum load. At right angles M = F r.
    preset(0)
    change(field('distance'), 3)
    change(field('force'), 30)
    read()
    assert save(3, 30, 0)['torqueNm'] == 0
    snap('parallel')
    preset(90)
    read()
    maximum = save(3, 30, 90)
    assert maximum['torqueNm'] == 90
    snap('perpendicular')
    read()
    assert save(3, 30, 90) == maximum
    change(field('distance'), .2)
    change(field('force'), 0)
    read()
    assert save(.2, 0, 90)['torqueNm'] == 0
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
    expect(q('#practiceAxisY')).to_have_value('torqueNm')
    expect(q('#practicePlot svg circle')).to_have_count(6)
    page.reload(wait_until='domcontentloaded')
    ready()
    step(3)
    assert before == rows()
    expect(record).to_be_disabled()
    expect(q('#practicePlot svg circle')).to_have_count(6)
    for key, value in [('distance', .2), ('force', 0), ('angle', 90)]:
        assert float(field(key).input_value()) == value, key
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

    page.goto(base+'/index.html?q=moment%20luc#main', wait_until='domcontentloaded')
    q('#search').fill('moment luc')
    for selector in ('[data-thumb=torque_angle] img', '#dialog .preview-image img'):
        if selector.startswith('#dialog'):
            tap(q('[data-preview=torque_angle]'))
        photo = q(selector)
        expect(photo).to_have_attribute('src', 'previews/v179/torque_angle.webp')
        photo.scroll_into_view_if_needed()
        photo.evaluate('p=>p.decode()')
        assert photo.evaluate('p=>[p.naturalWidth,p.naturalHeight]') == [640, 400]
    for value in ('1 m', '10 N', '30°', '5,000', 'N·m'):
        expect(q('#dialog')).to_contain_text(value)
    print('PASS torque_angle', width, first,
          'lever, ring, gauge, moment arm, limits, repeat, notebook, reload, preview', flush=True)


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
