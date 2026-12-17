"""Run python -B checks/browser-pulley-lab-v171.py local|BASE_URL CHROME [WIDTH ...]."""
import json
import math
import os
import runpy
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
out = os.environ.get('LAB_SCREENSHOTS')


def lab(page, base, width):
    q = page.locator
    host = q('#practiceApparatus')
    canvas = host.locator('canvas[data-practice-canvas]')
    animation = host.locator('[data-assembly-animation]')
    record = q('[data-practice-action=record]')
    touch = width < 600

    def control(key):
        return host.locator(f'[data-cm-{key}]')

    def field(key):
        return host.locator(f'[data-setting="{key}"]')

    def tap(el, **kw):
        (el.tap if touch else el.click)(**kw)

    def snap(name):
        if out:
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

    def points():
        canvas.scroll_into_view_if_needed()
        page.wait_for_timeout(140)
        return json.loads(canvas.get_attribute('data-points'))

    def drag(start, end):
        rect = canvas.bounding_box()
        x, y = rect['x'] + start[0], rect['y'] + start[1]
        dx, dy = end[0] - start[0], end[1] - start[1]
        if touch:
            session = page.context.new_cdp_session(page)
            try:
                for i in range(10):
                    event = 'touchStart' if i == 0 else 'touchMove' if i < 9 else 'touchEnd'
                    xy = [dict(x=x + dx*i/8, y=y + dy*i/8)] if i < 9 else []
                    session.send('Input.dispatchTouchEvent', dict(type=event, touchPoints=xy))
            finally:
                session.detach()
        else:
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x+dx, y+dy, steps=8)
            page.mouse.up()

    def assemble(mode, animated):
        step(0)
        expect(host.locator(f'[data-pulley-mode="{mode}"]')).to_have_attribute('aria-pressed','true')
        expect(record).to_be_disabled()
        expect(animation).to_be_checked()
        if not animated:
            tap(animation)
            expect(animation).not_to_be_checked()
        flights = []
        for i in range(6):
            if animated:
                # Sample world positions projected by the renderer during each flight.
                canvas.evaluate("""c=>{
                    const path=new Set();
                    const observer=new MutationObserver(()=>{
                        const pt=JSON.parse(c.dataset.points).flying;
                        if(pt)path.add(pt.map(Math.round).join(','));
                    });
                    observer.observe(c,{attributes:true,attributeFilter:['data-points']});
                    c.finishSampling=()=>{observer.disconnect();return path.size};
                }""")
                if not touch and mode == 'movable' and i == 3:
                    canvas.press('Space')
                else:
                    x, y = points()['drop' if i == 2 else 'part']
                    tap(canvas, position=dict(x=x, y=y))
            else:
                tap(host.locator(f'[data-cm-part="{i}"]'))
            step(i+1)
            if animated:
                n = canvas.evaluate('c=>c.finishSampling()')
                assert n >= 3, ('missing flight', width, mode, i+1, n)
                flights.append(n)
        print('Assembly', width, mode, flights or 'instant', flush=True)
        page.wait_for_timeout(500)
        fits()
        expect(field('massG')).to_have_value('500')
        expect(field('ropeCm')).to_have_value('0')
        expect(field('ropeCm')).to_have_attribute('max', '30' if mode == 'fixed' else '60')
        expect(record).to_be_disabled()
        snap(mode)

    def rows():
        data = page.evaluate("localStorage.getItem('quanh-practice-pulley-v1')")
        return json.loads(data)['runs'][-1]['readings'] if data else []

    def save(n, rope_cm, mass_g=500, wheel_g=0):
        expect(record).to_be_enabled()
        count = len(rows())
        tap(record)
        expect(record).to_be_disabled()
        assert len(rows()) == count+1
        row = rows()[-1]['values']
        # Use energy gained by the raised masses to infer work and input force.
        rope_m = rope_cm/100
        height = rope_m/n
        work = (mass_g+wheel_g)*9.81*height/1000
        useful = mass_g*9.81*height/1000
        expected = dict(massKg=mass_g/1000, wheelKg=wheel_g/1000, branches=n,
                        liftM=height, ropeM=rope_m, forceN=work/rope_m, workJ=work,
                        usefulJ=useful, efficiencyPct=100*useful/work)
        for key, value in expected.items():
            assert math.isclose(row[key], value, abs_tol=1e-9), (key, value, row)
        return row

    def lower():
        tap(control('reset'))
        expect(field('ropeCm')).to_have_value('0')
        expect(record).to_be_disabled()
        expect(field('massG')).to_be_enabled()

    def lift_by_hand(name, n):
        before = points()
        x, y = before[name]
        # Fixed pulley: pull down. Single movable pulley: pull up.
        direction = 1 if n == 1 else -1
        dy = canvas.bounding_box()['height'] * .075
        drag((x, y), (x, y + (direction if name == 'handle' else -1)*dy))
        expect(record).to_be_enabled()
        expect(field('massG')).to_be_disabled()
        cm = int(field('ropeCm').input_value())
        assert 0 < cm <= 30*n, (width, n, name, cm)
        after = points()
        assert after['load'][1] < before['load'][1]-1, (width, name, before, after)
        assert (after['handle'][1]-before['handle'][1])*direction > 1, (width, name, before, after)
        lower()

    page.emulate_media(reduced_motion='no-preference')
    page.add_init_script("localStorage.setItem('quanh-guided-motion-v1','off')")
    page.goto(base+'/index.html#lab/pulley', wait_until='domcontentloaded')
    ready()
    step(0)
    fits()
    snap('initial')
    tap(host.locator('[data-cm-part="2"]'))
    step(0)
    expect(host.locator('.cm-error')).to_be_visible()
    assemble('fixed', True)
    if not touch:
        quality = q('[data-practice-quality]')
        for value, dims in [('4k', [3840, 2160]), ('fhd', [1920, 1080])]:
            quality.select_option(value)
            page.wait_for_timeout(360)
            actual = canvas.evaluate("""c=>{
                const gl=c.getContext('webgl2');
                return [gl.drawingBufferWidth,gl.drawingBufferHeight]
            }""")
            assert actual == dims, (value, dims, actual)
        quality.select_option('auto')
        for tab in ['room', 'close', 'meter', 'desk']:
            tap(host.locator(f'[data-cm-view="{tab}"]'))
            expect(canvas).to_have_attribute('data-view', tab)
        page.wait_for_timeout(400)
        canvas.scroll_into_view_if_needed()
        size = canvas.bounding_box()
        x, y = .71*size['width'], .09*size['height']
        drag((x, y), (x-.5*size['height'], y))
        expect(canvas).to_have_attribute('data-view', 'free')
        snap('rear')
        tap(host.locator('[data-cm-view=desk]'))
        page.wait_for_timeout(400)
    lift_by_hand('handle', 1)
    assert not rows()
    field('ropeCm').fill('20')
    fixed = save(1, 20)
    lower()
    if touch:
        field('ropeCm').fill('20')
    else:
        tap(control('goal'))
        expect(record).to_be_disabled()
        expect(field('ropeCm')).to_have_value('20')
    assert save(1, 20) == fixed
    lower()
    tap(host.locator('[data-pulley-mode=movable]'))
    assemble('movable', not touch)
    assert len(rows()) == 2
    expect(field('wheelG')).to_have_value('0')
    lift_by_hand('handle', 2)
    lift_by_hand('load', 2)
    field('ropeCm').fill('40')
    movable = save(2, 40)
    assert movable['liftM'] == fixed['liftM']
    assert movable['ropeM'] == 2*fixed['ropeM']
    assert 2*movable['forceN'] == fixed['forceN']
    assert math.isclose(movable['workJ'], fixed['workJ'], abs_tol=1e-9)
    print('Fixed and movable forces', width, fixed['forceN'], movable['forceN'], flush=True)
    lower()
    field('wheelG').fill('100')
    field('massG').fill('1000')
    tap(control('run'))
    expect(record).to_be_disabled()
    expect(field('ropeCm')).to_have_value('60')
    expect(field('wheelG')).to_be_disabled()
    save(2, 60, 1000, 100)
    snap('limit')
    before = rows()
    assert len(before) == 4
    expect(q('#practiceAxisX')).to_have_value('massKg')
    expect(q('#practiceAxisY')).to_have_value('forceN')
    expect(q('#practicePlot svg')).to_have_count(1)
    page.reload(wait_until='domcontentloaded')
    ready()
    step(6)
    assert before == rows()
    expect(field('ropeCm')).to_have_value('60')
    expect(record).to_be_disabled()
    fits()
    lower()
    tap(control('clear'))
    step(0)
    assert rows() == before

    page.goto(base+'/index.html?q=rong%20roc#main', wait_until='domcontentloaded')
    q('#search').fill('rong roc')
    for selector in ('[data-thumb=pulley] img', '#dialog .preview-image img'):
        if selector.startswith('#dialog'):
            tap(q('[data-preview=pulley]'))
        photo = q(selector)
        expect(photo).to_have_attribute('src', 'previews/v171/pulley.webp')
        photo.scroll_into_view_if_needed()
        photo.evaluate('p=>p.decode()')
        assert photo.evaluate('p=>p.naturalWidth') == 640
    expect(q('#dialog')).to_contain_text('2,4525')
    expect(q('#dialog .preview-state-label')).to_contain_text('tải 500 g')
    print('PASS pulley', width, 'assembly, pull directions, work, repeat, notebook, reload, preview', flush=True)


if __name__ == '__main__':
    where, chrome, *sizes = sys.argv[1:]
    expect.set_options(timeout=15000)
    with serve(where) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11', '--mute-audio'])
        for width in map(int, sizes or [1366, 390, 320]):
            page = browser.new_page(viewport=dict(width=width, height=900),
                                    is_mobile=width<600, has_touch=width<600, locale='vi-VN')
            page.set_default_timeout(15000)
            page.set_default_navigation_timeout(45000)
            errors = []
            page.on('pageerror', lambda e: (errors.append(str(e)), print('PAGEERROR', e, flush=True)))
            page.on('console', lambda m: print(m.text[:170], flush=True) if m.type == 'error' else None)
            try:
                lab(page, base, width)
                assert not errors, errors
            except Exception:
                if out:
                    try:
                        page.screenshot(path=str(Path(out) / f'{width}fail.png'))
                    except Exception as error:
                        print('Failure screenshot unavailable', error, flush=True)
                raise
            finally:
                page.context.close()
        browser.close()
