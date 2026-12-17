"""Run python -B checks/browser-circular-lab-v175.py local|BASE_URL CHROME [WIDTH ...].

For the catalogue image only, set LAB_SCREENSHOTS and pass --preview instead of widths.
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
    for name, image in zip(('circular-4k.png', 'circular.webp'), data):
        path = Path(out) / name
        path.write_bytes(base64.b64decode(image.split(',', 1)[1]))
        print('Saved', path, flush=True)


def lab(page, base, width, capture):
    q = page.locator
    host = q('#practiceApparatus')
    canvas = host.locator('canvas[data-practice-canvas]')
    record = q('[data-practice-action=record]')
    run = host.locator('[data-cm-run]')
    gate = host.locator('[data-circular-gate-field]')
    quality = q('[data-practice-quality]')
    touch = width < 600

    def field(name):
        return host.locator(f'[data-circular-setting="{name}"]')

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

    def pulses(n):
        expect(host).to_have_attribute('data-cm-pulses', str(n))
        assert host.locator('[data-circular-readout=pulse]').inner_text().replace(' ', '') == f'{n}/2'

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

    def drag_radius():
        x, y = point('radius')
        rect = canvas.bounding_box()
        x, y = rect['x']+x, rect['y']+y
        dx = rect['width'] * .065
        if touch:
            session = page.context.new_cdp_session(page)
            try:
                for i in range(10):
                    event = 'touchStart' if i == 0 else 'touchMove' if i < 9 else 'touchEnd'
                    xy = [dict(x=x+dx*i/8, y=y)] if i < 9 else []
                    session.send('Input.dispatchTouchEvent', dict(type=event, touchPoints=xy))
            finally:
                session.detach()
        else:
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x+dx, y, steps=8)
            page.mouse.up()
        assert .30 < float(field('radius').input_value()) <= .50
        expect(canvas).to_have_attribute('data-view', 'top')

    def rows():
        raw = page.evaluate("localStorage.getItem('quanh-practice-circular-v1')")
        return json.loads(raw)['runs'][-1]['readings'] if raw else []

    def change(el, value):
        el.fill(str(value))
        el.blur()
        assert math.isclose(float(el.input_value()), value)
        expect(record).to_be_disabled()

    def complete():
        phase('captured')
        pulses(2)
        expect(record).to_be_enabled()

    def save(r, v, m):
        count = len(rows())
        tap(record)
        expect(record).to_be_disabled()
        saved = rows()
        assert len(saved) == count+1
        row = saved[-1]['values']
        # Infer angular speed from one full circuit and reconstruct force independently.
        period = math.tau*r/v
        acc = r*(math.tau/period)**2
        expected = dict(speedSquared=v*v, forceN=m*acc, radiusM=r, speedMs=v, massKg=m,
                        accelerationMs2=acc, periodS=period, sampleTimeS=2*period)
        for key, value in expected.items():
            tolerance = .000500001 if key in ('periodS', 'sampleTimeS') else .000050001
            assert math.isclose(row[key], value, abs_tol=tolerance), (key, value, row)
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
    page.goto(base+'/index.html#lab/circular', wait_until='domcontentloaded')
    ready()
    step(0)
    fits()
    snap('initial')
    expect(record).to_be_disabled()
    if not capture:
        tap(host.locator('[data-circular-fit=mass]'))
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
    print('Assembly', width, flights, flush=True)
    page.wait_for_timeout(450)
    fits()
    pulses(0)
    expect(record).to_be_disabled()
    expect(host.locator('[data-circular-span]')).to_have_value('0.5')
    for name, value in [('radius', .3), ('m', .2), ('v', 1.2)]:
        assert float(field(name).input_value()) == value
    assert float(gate.input_value()) == .3
    hit('start')
    phase('running')
    expect(record).to_be_disabled()
    expect(field('radius')).to_be_disabled()
    if not capture:
        pulses(1)
        expect(record).to_be_disabled()
        tap(run)
        phase('paused')
        clock = host.locator('[data-circular-readout=time]')
        paused = clock.inner_text()
        page.wait_for_timeout(240)
        expect(clock).to_have_text(paused)
        tap(run)
    complete()
    assert not rows()
    snap('captured')
    if not touch:
        resolution('4k', [3840, 2160])
        if capture:
            preview(canvas)
            resolution('fhd', [1920, 1080])
            png = canvas.evaluate("c=>c.toDataURL()")
            (Path(out) / 'circular-full-hd.png').write_bytes(base64.b64decode(png.split(',', 1)[1]))
            return
        resolution('fhd', [1920, 1080])
        quality.select_option('auto')
    if not touch:
        # A preview cycle must not save or replace the student's reading.
        loop = host.locator('[data-cm-loop]')
        loop.check()
        phase('running')
        expect(record).to_be_disabled()
        pulses(1)
        loop.uncheck()
        complete()
        assert not rows()
        field('m').fill('12')
        field('m').blur()
        expect(host.locator('.cm-error')).to_be_visible()
        assert float(field('m').input_value()) == .2
    first = save(.30, 1.2, .20)
    change(field('v'), 2.4)
    tap(run)
    complete()
    faster = save(.30, 2.4, .20)
    assert faster['forceN'] == 4*first['forceN'] == 3.84
    change(gate, .32)  # The 2 cm offset exceeds the 1.5 cm tolerance.
    tap(run)
    phase('missed')
    pulses(0)
    expect(record).to_be_disabled()
    assert len(rows()) == 2
    snap('missed')
    view('top')
    if not touch:
        snap('top')
        for name in ('v', 'force'):
            box = host.locator('[data-circular-vector="'+name+'"]')
            box.uncheck()
            expect(box).not_to_be_checked()
            box.check()
    drag_radius()
    change(field('radius'), .5)
    change(field('m'), .4)
    tap(host.locator('[data-circular-align]'))
    assert float(gate.input_value()) == .5
    view('meter')
    snap('meter')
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
    tap(run)
    complete()
    limit = save(.5, 2.4, .4)
    tap(run)
    complete()
    assert save(.5, 2.4, .4) == limit
    before = rows()
    assert len(before) == 4
    expect(q('#practiceAxisX')).to_have_value('speedSquared')
    expect(q('#practiceAxisY')).to_have_value('forceN')
    expect(q('#practicePlot svg circle')).to_have_count(4)
    page.reload(wait_until='domcontentloaded')
    ready()
    step(3)
    assert before == rows()
    expect(record).to_be_disabled()
    expect(q('#practicePlot svg circle')).to_have_count(4)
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
        expect(host.locator('[data-cm-view=top]')).to_have_text('Top')
        ready()
        step(3)
        fits()
        snap('en')
        assert before == rows()
        if not q('#headerUtilities [data-locale="vi-VN"]').is_visible():
            tap(q('#headerUtilities summary'))
        tap(q('#headerUtilities [data-locale="vi-VN"]'))
        expect(host.locator('[data-cm-view=top]')).to_have_text('Từ trên')

    page.goto(base+'/index.html?q=chuyen%20dong%20tron#main', wait_until='domcontentloaded')
    q('#search').fill('chuyen dong tron')
    for selector in ('[data-thumb=circular] img', '#dialog .preview-image img'):
        if selector.startswith('#dialog'):
            tap(q('[data-preview=circular]'))
        photo = q(selector)
        expect(photo).to_have_attribute('src', 'previews/v175/circular.webp')
        photo.scroll_into_view_if_needed()
        photo.evaluate('p=>p.decode()')
        assert photo.evaluate('p=>[p.naturalWidth,p.naturalHeight]') == [640, 400]
    expect(q('#dialog .preview-state-label')).to_contain_text('bán kính 0,30 m')
    expect(q('#dialog')).to_contain_text('1,571')
    expect(q('#dialog')).to_contain_text('0,96')
    print('PASS circular', width, first, 'force at 2v', faster['forceN'],
          'gate, radius, limit, repeat, notebook, reload, preview', flush=True)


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
