#!/usr/bin/env python3
"""Run: python checks/browser-horizontal-v144.py local|BASE_URL CHROME_PATH [WIDTH ...]."""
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


# A captured reading from the old sensor tray should remain downloadable unchanged.
OLD_KEY = 'quanh-practice-horizontal-v1'
NEW_KEY = 'quanh-practice-horizontal-pair-v1'
old_state = dict(venue=1, source=True, loaded=False, tray=40, phase='caught', speedMs=4, heightM=5)
old_values = dict(speedMs=4, rangeM=4.04, timeS=1.01, heightM=5, vxMs=4, vyMs=-9.9, trayM=4)
old_row = dict(recordedAt='2026-10-21T00:00:00.000Z', state=old_state, values=old_values)
old_run = dict(state=old_state, notes=dict(prediction='4 m', analysis='', conclusion=''),
               readings=[old_row], events=[])
OLD = json.dumps(dict(schema='quanh.practice.v1', labId='horizontal', runs=[old_run]))
PREDICTION = 'Hai bi chạm mặt đo cùng lúc.'
CONCLUSION = 'Khi giữ nguyên độ cao, tăng tốc độ đầu làm tăng tầm xa.'


def reference(height_cm, speed, target_cm):
    """Closed-form result from energy and average vertical speed, in SI."""
    height, target = height_cm / 100, target_cm / 100
    down = math.sqrt(2 * 9.81 * height)
    duration = 2 * height / down
    distance = speed * duration
    delta = distance - target
    assert distance <= 1.5
    return dict(speedMs=speed, rangeM=round(distance, 3), timeS=round(duration, 3),
                heightM=height, vxMs=speed, vyMs=round(-down, 3), trayM=target,
                offsetM=round(delta, 3), freeFallS=round(duration, 3), hit=int(abs(delta) <= .04))


def exercise(page, width):
    touch = width < 600
    q = page.locator
    host = q('#practiceApparatus')
    canvas = host.locator('[data-practice-canvas]')
    release = q('[data-hz-release]')
    pause = q('[data-practice-pause]')
    rate = q('[data-hz-rate]')
    record = q('[data-practice-action=record]')
    rows = q('#practiceRows tr')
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
        expect(release).to_be_enabled()
        assert canvas.evaluate("c=>!!c.getContext('webgl2') && !c.getContext('webgl2').isContextLost()")
        expect(rows).to_have_count(len(readings))
        expect(q('[data-practice-action=previous-practice]')).to_be_visible()
        assert stored(OLD_KEY) == OLD
        verify_width()

    def note(name, value):
        field = q('#' + name)
        if not field.is_visible():
            press(f'details:has(> #{name}) > summary')
        field.fill(value)
        page.wait_for_function("""([key, note, text]) => {
          const s=JSON.parse(localStorage.getItem(key));
          return s?.runs.at(-1).notes[note] === text;
        }""", arg=[NEW_KEY, field.get_attribute('data-practice-note'), value])

    def fill(key, value):
        field = q(f'[data-hz-value={key}]')
        field.fill(str(value))
        field.press('Enter')
        assert state()[key] == value

    def drag(key, dx, dy):
        before = state()
        canvas.evaluate("""c => {
          c.scrollIntoView({block:'center', behavior:'instant'});
          return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
        }""")
        page.wait_for_function("""key => {
          const el=document.querySelector('[data-practice-canvas]');
          return el.dataset.targets && JSON.parse(el.dataset.targets)[key];
        }""", arg=key)
        box = canvas.bounding_box()
        u, v = json.loads(canvas.get_attribute('data-targets'))[key]
        assert 0 < u < box['width'] and 0 < v < box['height']
        x, y = box['x'] + u, box['y'] + v
        assert page.evaluate('([x,y]) => document.elementFromPoint(x,y)?.tagName', [x, y]) == 'CANVAS'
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
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(x+dx, y+dy, steps=8)
            page.mouse.up()
        after = state()
        assert after[key] < before[key], (key, before, after)
        assert after == {**before, key:after[key], 'phase':'ready'}
        expect(record).to_be_disabled()

    def metric(key):
        return float(q(f'[data-hz-{key}]').inner_text().split()[0].replace(',', '.'))

    def check_live(height, speed):
        sec = metric('time')
        assert 0 < sec < math.sqrt(2 * height / 981)
        # Allow half a clock tick (0.5 ms) and one tenth of a centimetre on the display.
        assert abs(metric('x') - 100 * speed * sec) < .3
        assert abs(metric('y') - (height - 490.5 * sec**2)) < .34

    def drop(height, speed, target, hit, pause_test=False):
        expected = reference(height, speed, target)
        assert expected['hit'] == hit
        expect(record).to_be_disabled()
        assert state() == dict(heightCm=height, speedMs=speed, targetCm=target, phase='ready')
        rate.select_option('0.125' if pause_test else '0.25')
        press('[data-hz-release]')
        expect(release).to_be_disabled()
        expect(record).to_be_disabled()
        expect(q('[data-hz-value=heightCm]')).to_be_disabled()
        if pause_test:
            page.wait_for_function("""() => parseFloat(document.querySelector('[data-hz-time]')
                                   .textContent.replace(',','.')) > .06""")
            press('[data-practice-pause]')
            expect(pause).to_have_text('Tiếp tục')
            frozen = [metric(k) for k in ('time', 'x', 'y')]
            page.wait_for_timeout(250)
            assert frozen == [metric(k) for k in ('time', 'x', 'y')]
            check_live(height, speed)
            q('[data-hz-scrub]').fill('500')
            assert abs(metric('time') - expected['timeS']/2) <= .001
            check_live(height, speed)
            expect(record).to_be_disabled()
            rate.select_option('1')
            press('[data-practice-pause]')
        expect(record).to_be_enabled(timeout=10000)
        expect(q('.hz-note')).to_have_attribute('data-result', 'hit' if hit else 'miss')
        assert metric('time') == expected['timeS']
        assert abs(metric('x') - expected['rangeM']*100) < .11
        assert metric('y') == 0
        assert state() == dict(heightCm=height, speedMs=speed, targetCm=target, phase='done')
        expect(rows).to_have_count(len(readings))
        press('[data-practice-action=record]')
        readings.append(expected)
        expect(rows).to_have_count(len(readings))
        last = session()['runs'][-1]['readings'][-1]
        assert last['state'] == state()
        assert last['values'] == expected, (last, expected)
        verify_width()

    def replay():
        before = session()
        rate.select_option('0.25')
        press('[data-hz-loop]')
        expect(release).to_be_disabled(timeout=4000)
        expect(record).to_be_disabled()
        assert session() == before
        expect(release).to_be_enabled(timeout=6000)
        press('[data-hz-loop]')
        expect(q('[data-hz-loop]')).not_to_be_checked()
        expect(record).to_be_enabled()
        expect(rows).to_have_count(len(readings))
        assert session() == before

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
    press('[data-hz-guide]')
    expect(q('[data-hz-guide]')).not_to_be_checked()
    press('[data-hz-guide]')
    press('[data-hz-compare]')
    expect(q('[data-hz-compare]')).not_to_be_checked()
    press('[data-hz-compare]')
    note('practicePrediction', PREDICTION)
    drop(80, 3, 121, True, pause_test=True)
    replay()
    press('[data-hz-again]')
    drop(80, 3, 121, True)
    assert readings[0] == readings[1]
    fill('speedMs', 2)
    drop(80, 2, 121, False)
    assert readings[2]['timeS'] == readings[0]['timeS']
    assert readings[2]['rangeM'] < readings[0]['rangeM']
    drag('targetCm', -max(26, width*.045), 0)
    drag('heightCm', 0, max(20, width*.024))
    before = state()
    canvas.press('ArrowUp')
    canvas.press('ArrowRight')
    assert state()['heightCm'] == before['heightCm']+1
    assert state()['targetCm'] == before['targetCm']+1
    fill('heightCm', 20)
    fill('speedMs', .5)
    fill('targetCm', 10)
    drop(20, .5, 10, True)
    fill('heightCm', 100)
    fill('speedMs', 3.25)
    fill('targetCm', 148)
    drop(100, 3.25, 148, True)
    note('practiceConclusion', CONCLUSION)
    press('#practiceGraph > summary')
    expect(q('#practicePlot svg')).to_be_visible()
    expect(q('#practicePlot circle')).to_have_count(len(readings))
    expect(q('#practiceAxisX')).to_have_value('speedMs')
    expect(q('#practiceAxisY')).to_have_value('rangeM')
    before = session()
    assert stored(OLD_KEY) == OLD
    page.reload(wait_until='domcontentloaded')
    ready()
    assert session() == before
    expect(q('#practicePrediction')).to_have_value(PREDICTION)
    expect(q('#practiceConclusion')).to_have_value(CONCLUSION)
    replay()
    expect(q('[data-practice-action=backup]')).to_be_hidden()
    for kind in ('json', 'csv', 'previous-practice'):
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
            for row, expected in zip(table, readings):
                assert row['lab_id'] == 'horizontal'
                fields = {k.split(' (')[0]: v for k,v in row.items()}
                for key, value in expected.items():
                    assert float(fields[key]) == value, (key, value, fields)
    print(f'PASS horizontal {width}px: 2 drags, live coordinates, pause, scrub, repeat, 4 hits/5 drops, '
          'both limits, chart, notes, reload, replay, CSV/JSON and legacy session', flush=True)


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
        page.goto(address+'/index.html#lab/horizontal', wait_until='domcontentloaded')
        exercise(page, width)
        assert not errors, errors
    except Exception:
        print(width, errors, page.locator('#practiceStatus, [data-hz-time], [data-hz-x], [data-hz-y]').all_inner_texts())
        raise
    finally:
        page.context.close()


if __name__ == '__main__':
    address, chrome, *sizes = sys.argv[1:]
    with serve(address) as base_url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11'])
        for size in sizes or (1366, 390, 320):
            trial(browser, base_url, int(size))
        browser.close()
