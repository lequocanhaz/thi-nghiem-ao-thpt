"""Run python -B checks/browser-pascal-v181.py local|BASE_URL CHROME [WIDTH ...].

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
    # Render at the exact 16:10 catalogue aspect instead of cutting off the edges.
    canvas.evaluate("""c=>{
        c.style.setProperty('width','800px','important');
        c.style.setProperty('height','500px','important');
    }""")
    expect(canvas).to_have_attribute('height', '1200')
    data = canvas.evaluate("""c=>{
        const thumb=document.createElement('canvas');
        thumb.width=640;thumb.height=400;
        const ctx=thumb.getContext('2d');
        ctx.imageSmoothingQuality='high';
        ctx.drawImage(c,0,0,640,400);
        const pixels=ctx.getImageData(0,0,640,400).data;
        if(!pixels.some((n,i)=>i%4===0&&n>128))throw Error('Empty preview');
        return thumb.toDataURL('image/webp',.95);
    }""")
    (Path(out) / 'hydraulic_press.webp').write_bytes(base64.b64decode(data.split(',', 1)[1]))


def lab(page, base, width, capture):
    q = page.locator
    host = q('#practiceApparatus')
    canvas = host.locator('canvas[data-practice-canvas]')
    record = q('[data-practice-action=record]')
    stroke = host.locator('input[data-press-stroke]')
    quality = q('[data-practice-quality]')
    touch = width < 600

    assembly = ['input', 'output', 'hose', 'gauge', 'fill', 'valve']

    def action(name):
        return host.locator(f'[data-press-action="{name}"]')

    def setting(key):
        return host.locator(f'[data-press-setting="{key}"]')

    def configure(key, value):
        field = setting(key)
        field.fill(str(value))
        field.blur()
        assert float(field.input_value()) == value, (key, field.input_value())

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

    def phase(name, step=None):
        if step:
            expect(host).to_have_attribute('data-press-next', step)
        expect(host).to_have_attribute('data-cm-phase', name)
        expect(canvas).not_to_have_attribute('data-moving', 'true')
        if name == 'sampled':
            expect(record).to_be_enabled()
        else:
            expect(record).to_be_disabled()
        if name == 'assembly' or name == 'ready':
            expect(action('read')).to_be_disabled()
            expect(stroke).to_have_value('0')

    def point(name):
        canvas.scroll_into_view_if_needed()
        page.wait_for_timeout(140)
        p = json.loads(canvas.get_attribute('data-points'))[name]
        rect = canvas.bounding_box()
        assert 0 <= p[0] < rect['width'] and 0 <= p[1] < rect['height'], (width, name, p, rect)
        return p

    def hit(name):
        x, y = point(name)
        tap(canvas, position=dict(x=x, y=y))

    def view(name):
        tap(host.locator(f'[data-cm-view="{name}"]'))
        expect(canvas).to_have_attribute('data-view', name)
        page.wait_for_timeout(450)

    def drag(source, target):
        x, y = point(source)
        to_x, to_y = point(target)
        dx, dy = to_x-x, to_y-y
        assert dy > 5, ('handle must travel downward', dx, dy)
        rect = canvas.bounding_box()
        x, y = rect['x']+x, rect['y']+y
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
        expect(canvas).to_have_attribute('data-view', before)

    def rows():
        raw = page.evaluate("localStorage.getItem('quanh-practice-hydraulic_press-v1')")
        return json.loads(raw)['runs'][-1]['readings'] if raw else []

    def observe_flight():
        # Sample rendered positions. A jump from the tray to the socket must not pass.
        canvas.evaluate("""c=>{
            const path=new Set(), record=document.querySelector('[data-practice-action=record]');
            const read=document.querySelector('[data-press-action=read]');
            let unsafe=false;
            const observer=new MutationObserver(()=>{
                if(c.dataset.moving==='true'&&(!record.matches(':disabled')||!read.matches(':disabled')))unsafe=true;
                const p=JSON.parse(c.dataset.points).flying;
                if(p)path.add(p.map(Math.round).join(','));
            });
            observer.observe(c,{attributes:true,attributeFilter:['data-points','data-moving']});
            c.finishSampling=()=>{observer.disconnect();return [path.size,unsafe]};
        }""")

    def readout(key):
        text = host.locator(f'[data-press-display="{key}"]').inner_text().strip()
        # All measurements are in the Vietnamese locale (group '.', decimal ',').
        return float(''.join(text.split()).replace('.', '').replace(',', '.'))

    def save(mm, small=4, large=12, force=20):
        phase('sampled')
        count = len(rows())
        tap(record)
        expect(q('#practiceRows tr')).to_have_count(count+1)
        saved = rows()
        assert len(saved) == count+1
        state = saved[-1]['state']
        assert state['v'] == 181 and state['sampled'] and state['stroke'] == mm
        assert all(state[k] for k in ('input', 'output', 'hose', 'gauge', 'filled', 'open'))
        assert (state['small'], state['large'], state['force']) == (20*small, 10*large, 20*force)

        # Derive the independent reference in SI using pressure and conserved volume.
        area_in, area_out = small*1e-4, large*1e-4
        pascals = force / area_in
        displaced = area_in*mm/1000
        expected = dict(inputForceN=force, outputForceN=pascals*area_out,
                        pressureKPa=pascals/1000, smallAreaCm2=small, largeAreaCm2=large,
                        ratio=area_out/area_in, inputStrokeMm=mm, outputStrokeMm=1000*displaced/area_out)
        row = saved[-1]['values']
        assert row.keys() == expected.keys()
        for key, value in expected.items():
            assert math.isclose(row[key], value, abs_tol=.0005001), (key, value, row)
            if key in ('pressureKPa', 'outputForceN', 'inputStrokeMm', 'outputStrokeMm'):
                assert math.isclose(readout(key), value, abs_tol=.0005001), (key, value, readout(key))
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
    page.goto(base+'/index.html#lab/hydraulic_press', wait_until='domcontentloaded')
    ready()
    phase('assembly', 'input')
    fits()
    snap('initial')
    assert rows() == []
    expect(q('#labSelect')).to_have_value('hydraulic_press')
    expect(host.locator('[data-practice-view="2d"]')).to_have_count(0)
    expect(stroke).to_be_disabled()
    for key, default in (('small', 4), ('large', 12), ('force', 20)):
        assert float(setting(key).input_value()) == default
    # The hose has no sockets yet. Explain the first missing component
    # without advancing the step, even on a narrow screen.
    tap(action('hose'))
    expect(host.locator('[data-cm-note].cm-error')).to_be_visible()
    phase('assembly', 'input')
    flights = []
    for i, name in enumerate(assembly):
        if name == 'valve':
            # The circuit is filled, but the valve is not yet open.
            hit('handle')
            phase('assembly', 'valve')
            assert rows() == []
            expect(stroke).to_be_disabled()
        if i < 4:
            observe_flight()
        hit(name)
        if i < len(assembly)-1:
            phase('assembly', assembly[i+1])
        else:
            phase('ready')
        if i < 4:
            n, unsafe = canvas.evaluate('c=>c.finishSampling()')
            assert n >= 3 and not unsafe, ('flight frames, unlocked while moving', width, name, n, unsafe)
            flights.append(n)
    print('Assembly', width, flights, flush=True)
    expect(stroke).to_be_enabled()
    assert readout('pressureKPa') == readout('outputForceN') == 0
    snap('ready')
    if not touch:
        # Chrome may omit "change" if a drag ends at the initial value.
        stroke.scroll_into_view_if_needed()
        box = stroke.bounding_box()
        x, y = box['x']+5, box['y']+box['height']*.5
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x+box['width']*.43, y, steps=5)
        expect(host).to_have_attribute('data-cm-phase', 'moving')
        expect(record).to_be_disabled()
        page.mouse.move(x, y, steps=5)
        page.mouse.up()
        phase('ready')
        assert not rows()
    handle, platen = point('handle'), point('platen')
    hit('handle')
    phase('pressed')
    expect(stroke).to_have_value('60')
    assert point('handle')[1] > handle[1] + 1
    assert point('platen')[1] < platen[1] - 1
    for key in ('small', 'large', 'force'):
        expect(setting(key)).to_be_disabled()
    hit('read')
    phase('sampled')
    assert rows() == []
    assert readout('outputForceN') == 60 and readout('pressureKPa') == 50
    assert readout('inputStrokeMm') == 60 and readout('outputStrokeMm') == 20
    fits()
    snap('pressed')
    if not touch:
        resolution('4k', [3840, 2160])
        if capture:
            png = canvas.evaluate("c=>c.toDataURL()")
            (Path(out) / 'hydraulic_press-4k.png').write_bytes(base64.b64decode(png.split(',', 1)[1]))
            resolution('fhd', [1920, 1080])
            png = canvas.evaluate("c=>c.toDataURL()")
            (Path(out) / 'hydraulic_press-full-hd.png').write_bytes(base64.b64decode(png.split(',', 1)[1]))
            preview(canvas)
            return
        resolution('fhd', [1920, 1080])
        quality.select_option('auto')
    first = save(60)
    assert save(60) == first
    view('meter')
    snap('meter')
    view('front')
    tap(action('release'))
    phase('ready')
    snap('front')

    drag('handle', 'end')
    phase('pressed')
    travel = int(stroke.input_value())
    assert 88 <= travel <= 90, (width, 'unexpected drag travel', travel)
    tap(action('read'))
    save(travel)
    tap(action('release'))
    phase('ready')
    view('desk')
    setting('small').fill('0.09')
    setting('small').blur()
    expect(host.locator('[data-cm-note].cm-error')).to_be_visible()
    assert float(setting('small').input_value()) == 4
    configure('force', 0)
    expect(action('press')).to_be_disabled()
    expect(stroke).to_be_disabled()
    hit('handle')
    phase('ready')
    assert len(rows()) == 3

    # Double only the output area. Pascal's law doubles the lifting force
    # and halves the distance raised for the same input volume.
    configure('force', 20)
    configure('large', 24)
    tap(action('press'))
    phase('pressed')
    tap(action('read'))
    second = save(60, large=24)
    assert second['outputForceN'] == 2*first['outputForceN']
    assert second['outputStrokeMm'] == first['outputStrokeMm']/2
    assert second['pressureKPa'] == first['pressureKPa']
    tap(action('release'))
    phase('ready')

    # Equal areas give equal force and travel, even at full input force.
    configure('force', 150)
    configure('small', 10)
    configure('large', 10)
    tap(action('press'))
    phase('pressed')
    tap(action('read'))
    save(60, small=10, large=10, force=150)
    snap('equal')
    tap(action('release'))
    phase('ready')
    # The largest area ratio stresses small travel and long force readouts.
    configure('small', .1)
    configure('large', 500)
    tap(action('press'))
    phase('pressed')
    tap(action('read'))
    save(60, small=.1, large=500, force=150)
    fits()
    snap('limit')
    if not touch:
        canvas.scroll_into_view_if_needed()
        bounds = canvas.bounding_box()
        x = bounds['x'] + bounds['width']*.09
        y = bounds['y'] + bounds['height']*.05
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x+bounds['width']*.36, y, steps=12)
        page.mouse.up()
        expect(canvas).to_have_attribute('data-view', 'free')
        snap('orbit')
        view('desk')
    before = rows()
    assert len(before) == 6
    expect(q('#practiceAxisX')).to_have_value('inputForceN')
    expect(q('#practiceAxisY')).to_have_value('outputForceN')
    expect(q('#practicePlot svg circle')).to_have_count(6)
    page.reload(wait_until='domcontentloaded')
    ready()
    phase('sampled')
    assert before == rows()
    expect(q('#practicePlot svg circle')).to_have_count(6)
    assert readout('outputForceN') == 750000
    fits()
    tap(action('release'))
    phase('ready')
    tap(action('clear'))
    phase('assembly', 'input')
    assert before == rows()
    if not touch:
        host.locator('[data-assembly-animation]').uncheck()
        for i, step in enumerate(assembly):
            action(step).press('Enter' if i % 2 else 'Space')
            if i < len(assembly)-1:
                phase('assembly', assembly[i+1])
        phase('ready')
        stroke.press('End')
        expect(stroke).to_have_value('90')
        phase('pressed')
        stroke.press('Home')
        phase('ready')
        tap(q('#headerUtilities summary'))
        tap(q('#headerUtilities [data-locale="en-US"]'))
        expect(host.locator('[data-cm-view=desk]')).to_have_text('Bench')
        ready()
        phase('ready')
        fits()
        snap('en')
        assert before == rows()
        if not q('#headerUtilities [data-locale="vi-VN"]').is_visible():
            tap(q('#headerUtilities summary'))
        tap(q('#headerUtilities [data-locale="vi-VN"]'))
        expect(host.locator('[data-cm-view=desk]')).to_have_text('Toàn bàn')

    page.goto(base+'/index.html?q=may%20ep%20thuy%20luc#main', wait_until='domcontentloaded')
    q('#search').fill('may ep thuy luc')
    for selector in ('[data-thumb=hydraulic_press] img', '#dialog .preview-image img'):
        if selector.startswith('#dialog'):
            tap(q('[data-preview=hydraulic_press]'))
        photo = q(selector)
        expect(photo).to_have_attribute('src', 'previews/v181/hydraulic_press.webp')
        photo.scroll_into_view_if_needed()
        photo.evaluate('p=>p.decode()')
        assert photo.evaluate('p=>[p.naturalWidth,p.naturalHeight]') == [640, 400]
    for value in ('20', '60', '50', 'kPa'):
        expect(q('#dialog')).to_contain_text(value)
    print('PASS hydraulic_press', width, first,
          'assembly, gates, stroke, pressure, area limits, repeat, notebook, reload, preview', flush=True)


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
                    try:
                        page.screenshot(path=str(Path(out) / f'{width}fail.png'), timeout=6000)
                    except Exception as error:
                        print('No failure image:', error, flush=True)
                raise
            finally:
                page.context.close()
        browser.close()
