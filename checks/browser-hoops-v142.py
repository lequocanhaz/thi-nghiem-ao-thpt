#!/usr/bin/env python3
"""Run: python checks/browser-hoops-v142.py local|BASE_URL CHROME_PATH [WIDTH ...]."""
import csv
import json
import math
import sys
import threading
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


@contextmanager
def serve(address):
    if address != 'local':
        yield address.rstrip('/')
        return

    class Handler(SimpleHTTPRequestHandler):
        def log_message(self, *_):
            pass

    class Server(ThreadingHTTPServer):
        request_queue_size = 128

    root = Path(__file__).resolve().parents[1] / 'dist'
    with Server(('127.0.0.1', 0), partial(Handler, directory=str(root))) as server:
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f'http://127.0.0.1:{server.server_port}'
        finally:
            server.shutdown()
            thread.join()


# A previously recorded sensor-tray experiment must remain downloadable verbatim.
OLD_KEY = 'quanh-practice-projectile-v1'
NEW_KEY = 'quanh-practice-projectile-hoops-v1'
old_state = dict(venue=1, source=True, loaded=False, tray=65, phase='caught', speedMs=8, angleDeg=45)
old_values = dict(angleDeg=45, rangeM=6.52, speedMs=8, timeS=1.153, peakM=1.63, trayM=6.5)
old_reading = dict(recordedAt='2026-10-21T00:00:00.000Z', state=old_state, values=old_values)
old_run = dict(state=old_state, notes=dict(prediction='45°', analysis='', conclusion=''),
               readings=[old_reading], events=[])
OLD = json.dumps(dict(schema='quanh.practice.v1', labId='projectile', runs=[old_run]))


def reference(angle, distance, speed, made):
    """Closed-form check for swishes and short shots with no board or rim contacts."""
    # The ball and hoop use a common 1.15 scale. Release and rim heights stay fixed.
    ball, opening, tube = .138, .26289, .0115
    vx = speed * math.cos(math.radians(angle))
    vy = speed * math.sin(math.radians(angle))
    peak = 2 + vy**2 / (2 * 9.81)
    if made:
        down = math.sqrt(2 * 9.81 * (peak - 3.048))
        crossing = (vy + down) / 9.81
        assert abs(crossing * vx - distance) < opening - ball
        # The net retains 72% of downward speed at entry. Vertical acceleration
        # is then constant through the net and from its exit to the floor.
        fall = math.sqrt((.72 * down)**2 + 2 * 9.81 * (3.048 - ball))
        duration = crossing + (fall - .72 * down) / 9.81
    else:
        duration = (vy + math.sqrt(vy**2 + 2 * 9.81 * (2 - ball))) / 9.81
        assert vx * duration < distance - opening - 2*tube - ball
    return dict(angleDeg=angle, distanceM=distance, speedMs=speed, peakM=round(peak, 2),
                timeS=round(duration, 3), hitBoard=0, hitRim=0, basket=int(made))


def exercise(page, width):
    touch = width < 600
    q = page.locator
    host = q('#practiceApparatus')
    canvas = host.locator('[data-practice-canvas]')
    record = q('[data-practice-action=record]')
    shoot = q('[data-hp-shoot]')
    pause = q('[data-practice-pause]')
    rate = q('[data-hp-rate]')
    readings = []

    def press(selector):
        item = q(selector)
        item.tap() if touch else item.click()

    def stored(key):
        return page.evaluate('k => localStorage.getItem(k)', key)

    def session():
        return json.loads(stored(NEW_KEY))

    def state():
        return session()['runs'][-1]['state']

    def verify_width():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        assert host.evaluate('h => h.scrollWidth <= h.clientWidth + 1')

    def ready():
        expect(host).to_have_attribute('data-practice-shown', '3d', timeout=30000)
        expect(canvas).to_be_visible()
        expect(shoot).to_be_enabled()
        assert canvas.evaluate("c=>!!c.getContext('webgl2') && !c.getContext('webgl2').isContextLost()")
        expect(q('#practiceRows tr')).to_have_count(len(readings))
        expect(q('[data-practice-action=previous-practice]')).to_be_visible()
        assert stored(OLD_KEY) == OLD
        verify_width()

    def fill(key, value):
        field = q('[data-hp-value='+key+']')
        field.fill(str(value))
        field.press('Enter')
        assert float(q('[data-hp-range='+key+']').input_value()) == value

    def drag(target, dx, dy):
        before = state()
        canvas.evaluate("""c => {
          c.scrollIntoView({block:'center', behavior:'instant'});
          return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        }""")
        page.wait_for_function("""key => {
          const el=document.querySelector('[data-practice-canvas]');
          return el.dataset.targets && JSON.parse(el.dataset.targets)[key];
        }""", arg=target)
        box = canvas.bounding_box()
        u, v = json.loads(canvas.get_attribute('data-targets'))[target]
        assert 0 < u < box['width'] and 0 < v < box['height']
        x, y = box['x']+u, box['y']+v
        assert page.evaluate('([x,y]) => document.elementFromPoint(x,y)?.tagName', [x,y]) == 'CANVAS'
        if touch:
            cdp = page.context.new_cdp_session(page)
            for i in range(9):
                point = dict(id=1, x=x+i*dx/8, y=y+i*dy/8)
                cdp.send('Input.dispatchTouchEvent',
                         dict(type='touchMove' if i else 'touchStart', touchPoints=[point]))
            cdp.send('Input.dispatchTouchEvent', dict(type='touchEnd', touchPoints=[]))
            cdp.detach()
            page.wait_for_timeout(350)  # Chrome suppresses immediate taps after a swipe.
        else:
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(x+dx, y+dy, steps=8)
            page.mouse.up()
        after = state()
        key = 'distanceM' if target == 'player' else 'angleDeg'
        if target == 'player':
            assert after[key] > before[key], (target,before,after)
        else:
            assert after[key] < before[key], (target,before,after)
        assert after == {**before, key:after[key], 'phase':'ready'}

    def shot(angle, distance, speed, made, check_pause=False, repeat=False):
        expected = reference(angle, distance, speed, made)
        if repeat:
            expect(record).to_be_enabled()
            assert readings[-1] == expected
        else:
            expect(record).to_be_disabled()
        if check_pause:
            rate.select_option('0.125')
        press('[data-hp-shoot]')
        expect(shoot).to_be_disabled()
        expect(record).to_be_disabled()
        expect(q('[data-hp-value=angleDeg]')).to_be_disabled()
        if check_pause:
            page.wait_for_function("""() => parseFloat(document.querySelector('[data-hp-time]')
                                   .textContent.replace(',','.')) > .1""")
            press('[data-practice-pause]')
            expect(pause).to_have_text('Tiếp tục')
            frozen = q('.hp-metrics b').all_text_contents()
            page.wait_for_timeout(250)
            assert frozen == q('.hp-metrics b').all_text_contents()
            sec, height, x, v = [float(n.split()[0].replace(',','.')) for n in frozen]
            assert 0.1 <= sec < 1
            vx, vy = speed * math.cos(math.radians(angle)), speed * math.sin(math.radians(angle))
            assert abs(height - (2 + vy*sec - 4.905*sec**2)) < .011
            assert abs(x - vx*sec) < .011
            assert abs(v - math.hypot(vx,vy - 9.81*sec)) < .011
            rate.select_option('1')
            press('[data-practice-pause]')
        expect(record).to_be_enabled(timeout=12000)
        expect(q('.hp-feedback')).to_have_attribute('data-result', 'made' if made else 'missed')
        snapshot = state()
        readings.append(expected)
        count = len(readings)
        baskets = sum(r['basket'] for r in readings)
        expect(q('[data-hp-score]')).to_have_text(f'{baskets} / {count}')
        assert snapshot['attempts'] == count and snapshot['baskets'] == baskets
        assert snapshot['phase'] == 'done'
        expect(q('#practiceRows tr')).to_have_count(count-1)
        press('[data-practice-action=record]')
        expect(q('#practiceRows tr')).to_have_count(count)
        row = session()['runs'][-1]['readings'][-1]
        assert row['state'] == snapshot and row['values'] == expected, (row,expected)
        verify_width()

    ready()
    if not touch:
        quality = q('[data-practice-quality]')
        quality.select_option('4k')
        page.wait_for_function("""() => {
          const c=document.querySelector('[data-practice-canvas]');
          return c.width===3840 && c.height===2160;
        }""")
        print(width, '4K 3840×2160', flush=True)
        quality.select_option('auto')
    press('[data-hp-wide]')
    expect(q('[data-hp-wide]')).to_have_attribute('aria-pressed','true')
    press('[data-hp-wide]')
    press('[data-practice-fit]')
    press('[data-hp-path]')
    expect(q('[data-hp-path]')).not_to_be_checked()
    press('[data-hp-path]')
    if not q('#practicePrediction').is_visible():
        press('details:has(> #practicePrediction) > summary')
    q('#practicePrediction').fill('55°')
    shot(55, 4.19, 7.29, True, check_pause=True)
    # A video-style loop must not append shots or measurements, even if
    # interrupted during a second pass. Shooting again is a genuine trial.
    baseline = session()
    press('[data-hp-loop]')
    for cycle in (1,2):
        expect(shoot).to_be_disabled(timeout=4000)
        expect(record).to_be_disabled()
        assert session() == baseline
        if cycle == 2:
            press('[data-hp-loop]')
        expect(shoot).to_be_enabled(timeout=6000)
        assert session() == baseline
    expect(record).to_be_enabled()
    expect(q('[data-hp-score]')).to_have_text('1 / 1')
    shot(55, 4.19, 7.29, True, repeat=True)
    fill('speedMs', 5)
    shot(55, 4.19, 5, False)
    press('[data-hp-spot="3"]')
    drag('player', -max(24, width*.035), 0)
    drag('angle', 6, 24)
    press('[data-hp-spot="7.24"]')
    slider = q('[data-hp-range=angleDeg]')
    for key, angle in [('Home',15),('End',80)]:
        slider.press(key)
        assert state()['angleDeg'] == angle
    fill('angleDeg', 50)
    press('[data-hp-hints] summary')
    press('[data-hp-use]')
    assert state()['speedMs'] == 9.06
    shot(50, 7.24, 9.06, True)
    before = session()
    page.reload(wait_until='domcontentloaded')
    ready()
    assert session() == before
    expect(q('#practicePrediction')).to_have_value('55°')
    expect(q('[data-hp-score]')).to_have_text('3 / 4')
    # Rebuild the last flight from the saved shot after a cold reload.
    rate.select_option('1')
    press('[data-hp-loop]')
    expect(shoot).to_be_disabled(timeout=4000)
    expect(record).to_be_disabled()
    expect(q('.hp-feedback')).to_have_attribute('data-result', 'flying')
    assert session() == before
    expect(shoot).to_be_enabled(timeout=6000)
    press('[data-hp-loop]')
    expect(q('[data-hp-loop]')).not_to_be_checked()
    expect(record).to_be_enabled()
    expect(q('[data-hp-score]')).to_have_text('3 / 4')
    expect(q('#practiceRows tr')).to_have_count(len(readings))
    assert session() == before
    expect(q('[data-practice-action=backup]')).to_be_hidden()
    for kind in ('json','csv','previous-practice'):
        with page.expect_download() as download:
            press(f'[data-practice-action={kind}]')
        raw = download.value.path().read_text(encoding='utf-8-sig')
        if kind == 'previous-practice':
            assert raw == OLD
        elif kind == 'json':
            assert json.loads(raw) == before
        else:
            table = list(csv.DictReader(raw.splitlines()))
            assert len(table) == len(readings)
            for row, expected in zip(table,readings):
                assert row['lab_id'] == 'projectile'
                fields = {k.split(' (')[0]: v for k,v in row.items()}
                for key, value in expected.items():
                    assert float(fields[key]) == value, (key,value,fields)
    print(f'PASS basketball {width}px: pause, replay, repeat, live physics, 3 baskets/4 shots, drags, boundaries, '
          'hint, notebook, replay after reload, CSV/JSON and legacy session', flush=True)


def trial(browser, address, width):
    touch = width < 600
    page = browser.new_page(viewport=dict(width=width, height=844 if width==390 else 680 if touch else 768),
                            is_mobile=touch, has_touch=touch, locale='vi-VN')
    errors = []
    page.set_default_timeout(20000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    try:
        page.add_init_script(f"if (location.protocol.startsWith('http') && !localStorage.getItem('{OLD_KEY}'))"
                             f"localStorage.setItem('{OLD_KEY}', {json.dumps(OLD)})")
        page.goto(address+'/index.html#lab/projectile',wait_until='domcontentloaded')
        exercise(page,width)
        assert not errors, errors
    except Exception:
        print(width, errors, page.locator('#practiceStatus, [data-hp-loader], .hp-feedback').all_inner_texts())
        raise
    finally:
        page.context.close()


if __name__ == '__main__':
    address, chrome, *sizes = sys.argv[1:]
    with serve(address) as base_url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11'])
        for size in sizes or (1366,390,320):
            trial(browser,base_url,int(size))
        browser.close()
