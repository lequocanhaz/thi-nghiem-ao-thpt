"""Run python -B checks/browser-balance-beam-v180.py local|BASE_URL CHROME [WIDTH ...].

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
    # Fit the full bench into the catalogue frame, including the monitor at right.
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
    (Path(out) / 'lever.webp').write_bytes(base64.b64decode(data.split(',', 1)[1]))


def lab(page, base, width, capture):
    q = page.locator
    host = q('#practiceApparatus')
    canvas = host.locator('canvas[data-practice-canvas]')
    record = q('[data-practice-action=record]')
    custom = host.locator('[data-beam-custom]')
    quality = q('[data-practice-quality]')
    touch = width < 600

    def mass(index):
        return host.locator(f'[data-beam-mass="{index}"]')

    def hook(peg):
        return host.locator(f'[data-beam-hook="{peg}"]')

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

    def phase(name, count):
        expect(host.locator('[data-beam-count]')).to_have_text(f'{count} / 12')
        canvas.scroll_into_view_if_needed()
        expect(host).to_have_attribute('data-cm-phase', name)
        expect(canvas).not_to_have_attribute('data-moving', 'true')
        if count:
            expect(record).to_be_enabled()
        else:
            expect(record).to_be_disabled()

    def choose(index):
        tap(mass(index))
        expect(mass(index)).to_have_attribute('aria-pressed', 'true')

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
        raw = page.evaluate("localStorage.getItem('quanh-practice-lever-v1')")
        return json.loads(raw)['runs'][-1]['readings'] if raw else []

    def observe_flight():
        # Sample rendered positions. A single jump to the final hook must not pass.
        canvas.evaluate("""c=>{
            const path=new Set(), record=document.querySelector('[data-practice-action=record]');
            let unsafe=false;
            const observer=new MutationObserver(()=>{
                if(c.dataset.moving==='true'&&!record.matches(':disabled'))unsafe=true;
                const p=JSON.parse(c.dataset.points).flying;
                if(p)path.add(p.map(Math.round).join(','));
            });
            observer.observe(c,{attributes:true,attributeFilter:['data-points','data-moving']});
            c.finishSampling=()=>{observer.disconnect();return [path.size,unsafe]};
        }""")

    def readout(key):
        s = host.locator(f'[data-beam-readout="{key}"]').inner_text().strip()
        return float(s.replace('−', '-').replace(',', '.').replace('°', '').split()[0])

    def save(loads):
        count = len(rows())
        tap(record)
        expect(q('#practiceRows tr')).to_have_count(count + 1)
        saved = rows()
        assert len(saved) == count + 1
        state = saved[-1]['state']
        assert state['v'] == 180
        assert [(w['hook'], w['massKg']) for w in state['loads']] == loads
        # A vertical force uses the horizontal projection of the distance to O.
        net = -sum(h*m for h, m in loads)
        angle = math.copysign(12, net) if abs(net) > 1e-7 else 0
        assert readout('angle') == angle
        pitch = .30 * math.cos(math.radians(angle))
        torques = [-9.81*m*h*pitch for h, m in loads]
        expected = dict(leftNm=sum(t for t in torques if t > 0),
                        rightNm=sum(t for t in torques if t < 0), netNm=sum(torques))
        for i, key in enumerate(('armAM', 'armBM', 'armCM')):
            expected[key] = abs(loads[i][0])*pitch if i < len(loads) else 0
        row = saved[-1]['values']
        assert row.keys() == expected.keys()
        for key, value in expected.items():
            assert math.isclose(row[key], value, abs_tol=1e-8), (key, value, row)
            if key.endswith('Nm'):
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
    page.goto(base+'/index.html#lab/lever', wait_until='domcontentloaded')
    ready()
    phase('empty', 0)
    fits()
    snap('initial')
    expect(mass(1)).to_have_attribute('aria-pressed', 'true')
    assert float(custom.input_value()) == 2
    assert rows() == []
    level = point('hook-4')[1]-point('hook4')[1]
    # Two smaller loads balance one large load at a shorter lever arm.
    flights = []
    for i, (peg, selected) in enumerate([(-4, 1), (-2, 2), (2, 3)]):
        if i:
            choose(selected)
        observe_flight()
        hit(f'hook{peg}')
        phase('tilted' if i < 2 else 'balanced', i+1)
        n, unsafe = canvas.evaluate('c=>c.finishSampling()')
        assert n >= 3 and not unsafe, ('flight frames, unlocked while moving', width, peg, n, unsafe)
        flights.append(n)
        delta = point('hook-4')[1]-point('hook4')[1]-level
        assert (delta > 5 if i < 2 else abs(delta) < 1), ('unexpected beam tilt', delta, i)
    print('Assembly', width, flights, flush=True)
    assert rows() == []
    assert readout('leftNm') == 11.772 and readout('rightNm') == -11.772
    assert readout('netNm') == 0 and readout('angle') == 0
    fits()
    snap('balanced')
    if not touch:
        resolution('4k', [3840, 2160])
        if capture:
            png = canvas.evaluate("c=>c.toDataURL()")
            (Path(out) / 'lever-4k.png').write_bytes(base64.b64decode(png.split(',', 1)[1]))
            resolution('fhd', [1920, 1080])
            png = canvas.evaluate("c=>c.toDataURL()")
            (Path(out) / 'lever-full-hd.png').write_bytes(base64.b64decode(png.split(',', 1)[1]))
            preview(canvas)
            return
        resolution('fhd', [1920, 1080])
        quality.select_option('auto')
    balanced = [(-4, .5), (-2, 1), (2, 2)]
    first = save(balanced)
    assert save(balanced) == first
    view('meter')
    snap('meter')
    view('front')
    snap('front')
    drag('load2', 'hook4')
    phase('tilted', 3)
    assert point('hook4')[1] > point('hook-4')[1]
    assert save([(-4, .5), (-2, 1), (4, 2)])['netNm'] < 0
    snap('right')
    hit('load2')
    phase('tilted', 2)
    assert save([(-4, .5), (-2, 1)])['netNm'] > 0
    view('desk')
    drag('tray0', 'hook3')
    phase('tilted', 3)
    save([(-4, .5), (-2, 1), (3, .2)])
    assert len(rows()) == 5

    # A custom 3 kg mass at the outermost peg and a stack at its limit.
    tap(host.locator('[data-cm-clear]'))
    phase('empty', 0)
    choose(3)
    custom.fill('3.1')
    custom.blur()
    expect(host.locator('.cm-error')).to_be_visible()
    assert float(custom.input_value()) == 2
    custom.fill('3')
    custom.blur()
    assert float(custom.input_value()) == 3
    for count in range(1, 4):
        tap(hook(4))
        phase('tilted', count)
        expect(hook(4)).to_have_attribute('data-beam-occupancy', str(count))
    snap('stack')
    save([(4, 3)]*3)
    tap(hook(4))
    expect(host.locator('.cm-error')).to_be_visible()
    phase('tilted', 3)
    expect(hook(4)).to_have_attribute('data-beam-occupancy', '3')
    fits()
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
    expect(q('#practiceAxisX')).to_have_value('leftNm')
    expect(q('#practiceAxisY')).to_have_value('rightNm')
    expect(q('#practicePlot svg circle')).to_have_count(6)
    page.reload(wait_until='domcontentloaded')
    ready()
    phase('tilted', 3)
    assert before == rows()
    expect(q('#practicePlot svg circle')).to_have_count(6)
    assert readout('netNm') < 0
    fits()
    tap(host.locator('[data-cm-clear]'))
    phase('empty', 0)
    assert before == rows()

    # Repeated taps without waiting between placements. The first load at
    # 120 cm must balance two identical ones on a single 60 cm hook.
    choose(1)
    for peg in (-4, 2, 2):
        tap(hook(peg))
    expect(host).to_have_attribute('data-cm-phase', 'balanced')
    phase('balanced', 3)
    assert readout('leftNm') == 5.886 and readout('rightNm') == -5.886
    tap(host.locator('[data-beam-remove="1"]'))
    phase('tilted', 2)
    assert readout('netNm') > 0
    tap(hook(2))
    phase('balanced', 3)
    assert before == rows()
    tap(host.locator('[data-cm-clear]'))
    phase('empty', 0)
    if not touch:
        host.locator('[data-assembly-animation]').uncheck()
        choose(1)
        hook(-3).press('Space')
        phase('tilted', 1)
        hook(3).press('Enter')
        phase('balanced', 2)
        for peg in (-3, 3, -3, 3, -1, 1, -1, 1, -1, 1):
            hook(peg).press('Enter')
        phase('balanced', 12)
        tap(hook(2))
        expect(host.locator('.cm-error')).to_be_visible()
        phase('balanced', 12)
        expect(hook(2)).to_have_attribute('data-beam-occupancy', '0')
        tap(host.locator('[data-cm-undo]'))
        phase('tilted', 11)
        tap(host.locator('[data-beam-remove="10"]'))
        phase('balanced', 10)
        tap(q('#headerUtilities summary'))
        tap(q('#headerUtilities [data-locale="en-US"]'))
        expect(host.locator('[data-cm-view=desk]')).to_have_text('Bench')
        ready()
        phase('balanced', 10)
        fits()
        snap('en')
        assert before == rows()
        if not q('#headerUtilities [data-locale="vi-VN"]').is_visible():
            tap(q('#headerUtilities summary'))
        tap(q('#headerUtilities [data-locale="vi-VN"]'))
        expect(host.locator('[data-cm-view=desk]')).to_have_text('Toàn bàn')

    page.goto(base+'/index.html?q=can%20bang%20don%20bay#main', wait_until='domcontentloaded')
    q('#search').fill('can bang don bay')
    for selector in ('[data-thumb=lever] img', '#dialog .preview-image img'):
        if selector.startswith('#dialog'):
            tap(q('[data-preview=lever]'))
        photo = q(selector)
        expect(photo).to_have_attribute('src', 'previews/v180/lever.webp')
        photo.scroll_into_view_if_needed()
        photo.evaluate('p=>p.decode()')
        assert photo.evaluate('p=>[p.naturalWidth,p.naturalHeight]') == [640, 400]
    for value in ('11,772', '-11,772', 'N·m'):
        expect(q('#dialog')).to_contain_text(value)
    print('PASS lever', width, first,
          'tap, drag, balance, tilt, stack limit, repeat, notebook, reload, preview', flush=True)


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
