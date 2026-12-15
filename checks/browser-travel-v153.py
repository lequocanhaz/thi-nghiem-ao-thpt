"""python -B checks/browser-travel-v153.py local|BASE_URL CHROME_PATH [WIDTH ...]"""
import json
import runpy
import sys
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
KEY = 'quanh-practice-travel-v1'
OLD_KEY = 'quanh-practice-wave-v1'
PARTS = 'rail driver absorber medium cable a b'.split()
# A previous two-crest session must remain available and unchanged.
old_state = dict(detectorMm=1500, tensionMilliN=90, frequencyHz=3, phase='captured')
old_values = dict(distanceM=1.5, travelTimeS=1, speedMPerS=1.5, periodS=.333, wavelengthM=.5, tensionN=.09)
old_row = dict(state=old_state, values=old_values, recordedAt='2026-12-01T00:00:00.000Z')
old_run = dict(state=old_state, notes=dict(prediction='0,5 m', analysis='', conclusion=''), readings=[old_row], events=[])
OLD = json.dumps(dict(schema='quanh.practice.v1', labId='wave', runs=[old_run]))


def reference(s):
    """Independent SI calculation. Round measured intervals before deriving v and lambda."""
    def reading(value):
        return value.quantize(Decimal('.001'), rounding=ROUND_HALF_UP)

    d = Decimal(s['b'] - s['a']) / 100
    longitudinal = s['mode'] == 'spring'
    index = s['setting']
    if longitudinal:
        # Effective k for a uniform spring of length 3 m and mass 0.12 kg.
        k = Decimal([4, 9, 16][index]) / 300
        speed = 3 * (k / Decimal('.12')).sqrt()
    else:
        tension = Decimal([40, 90, 160][index]) / 1000
        speed = (tension / Decimal('.04')).sqrt()
    delay = reading(d / speed)
    period = reading(1 / Decimal(str(s['frequency'])))
    return dict(distanceM=float(d), travelTimeS=float(delay), periodS=float(period),
                speedMPerS=float(reading(d / delay)), wavelengthM=float(reading(d * period / delay)),
                frequencyHz=s['frequency'], amplitudeMm=s['amplitude'], longitudinal=int(longitudinal))


def test(page, base, width):
    q = page.locator
    mobile, english = width < 600, width == 390
    if english:
        page.add_init_script("localStorage.setItem('quanh.locale.v1','en-US')")
    touch = page.context.new_cdp_session(page) if mobile else None
    root, canvas = q('#practiceApparatus'), q('.tw-stage canvas')
    rows, record = q('#practiceRows tr'), q('[data-practice-action=record]')
    play, rate = q('[data-tw-play]'), q('select[data-tw-speed]')

    def press(button):
        button.tap() if mobile else button.click()

    def run():
        return json.loads(page.evaluate('key=>localStorage.getItem(key)', KEY))['runs'][-1]

    def phase(name):
        expect(root).to_have_attribute('data-tw-phase', name, timeout=30000)

    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert root.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert canvas.evaluate("c=>c.getContext('webgl2')?.isContextLost()===false")

    def points():
        canvas.scroll_into_view_if_needed()
        canvas.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
        return json.loads(canvas.get_attribute('data-points'))

    def tap(key):
        x, y = points()[key]
        (canvas.tap if mobile else canvas.click)(position={'x': x, 'y': y})

    def drag(start, end):
        rect = canvas.bounding_box()
        x, y = start
        dx, dy = end
        if touch:
            for i in range(7):
                point = {'x': rect['x'] + x + i*(dx-x)/6, 'y': rect['y'] + y + i*(dy-y)/6}
                touch.send('Input.dispatchTouchEvent', {
                    'type': 'touchMove' if i else 'touchStart', 'touchPoints': [point]})
            page.wait_for_timeout(140)
            touch.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            page.wait_for_timeout(280)
        else:
            page.mouse.move(rect['x']+x, rect['y']+y)
            page.mouse.down()
            page.mouse.move(rect['x']+dx, rect['y']+dy, steps=6)
            page.mouse.up()

    def collect(n):
        phase('captured')
        expect(rows).to_have_count(n - 1)
        expect(record).to_be_enabled()
        state = run()['state']
        expected = reference(state)
        for field, key in [('v', 'speedMPerS'), ('lambda', 'wavelengthM'), ('delay', 'travelTimeS'), ('period', 'periodS')]:
            number = f'{expected[key]:.3f}'.replace('.', '.' if english else ',')
            expect(q('[data-tw-'+field+']')).to_have_text(number)
        press(record)
        phase('recorded')
        expect(rows).to_have_count(n)
        expect(record).to_be_disabled()
        row = run()['readings'][-1]
        assert row['state'] == dict(state, recorded=True)
        assert row['values'] == expected, (row, expected)
        fits()
        return row['values']

    page.goto(base+'/index.html#main', wait_until='domcontentloaded')
    page.evaluate('([key,value])=>localStorage.setItem(key,value)', [OLD_KEY, OLD])
    query = 'mechanical waves' if english else ('song co' if mobile else 'sóng cơ')
    q('#search').fill(query)
    link = q('.card-open[href="#lab/wave"]')
    expect(link).to_be_visible(timeout=20000)
    press(link)
    expect(root).to_have_attribute('data-practice-shown', '3d', timeout=60000)
    expect(canvas).to_be_visible()
    expect(q('#lessonTitle')).to_contain_text('Mechanical waves' if english else 'Sóng cơ')
    expect(q('[data-practice-action=csv],[data-practice-action=json],[data-practice-action=import]')).to_have_count(0)
    fits()
    phase('setup')
    if not mobile:
        quality = q('[data-practice-quality]')
        for value, size in [('4k', [3840, 2160]), ('fhd', [1920, 1080])]:
            quality.select_option(value)
            assert canvas.evaluate('c=>[c.width,c.height]') == size
            fits()
        quality.select_option('auto')
        press(q('details:has(#practicePrediction) > summary'))
        q('#practicePrediction').fill('v = 2 m/s')

    before = points()['rail']
    rect = canvas.bounding_box()
    drag((35, 25), (rect['width']*.63, 25))
    assert points()['rail'] != before
    press(q('[data-practice-fit]'))
    assert all(abs(a-b) < 2 for a, b in zip(points()['rail'], before))

    press(q('[data-tw-part=b]'))
    expect(q('[data-tw-note].tw-warning')).to_be_visible()
    expect(root).to_have_attribute('data-tw-step', '0')
    for i, key in enumerate(PARTS):
        expect(record).to_be_disabled()
        if key == 'driver':
            press(q('[data-tw-pin]'))
        elif key == 'absorber' and not mobile:
            canvas.press('Space')
        elif key in ('medium', 'cable'):
            position = points()[key]
            drag(position, json.loads(canvas.get_attribute('data-drop')))
        else:
            tap(key)
        expect(root).to_have_attribute('data-tw-step', str(i+1))
    phase('ready')
    expect(rate).to_have_value('0.5')
    rate.select_option('0.125')
    tap('play')
    phase('running')
    press(play)
    phase('paused')
    paused_at = q('[data-tw-time]').inner_text()
    page.wait_for_timeout(250)
    assert q('[data-tw-time]').inner_text() == paused_at
    for locator in (record, q('[data-tw-frequency]'), q('button[data-tw-mode=spring]')):
        expect(locator).to_be_disabled()
    rate.select_option('1')
    press(play)
    first = collect(1)
    assert first['speedMPerS'] == 2 and first['wavelengthM'] == 1 and first['travelTimeS'] == .75
    press(play)
    assert collect(2) == first

    # Move A on the rail. B must stay fixed and a fresh measurement must be required.
    pos = points()
    destination = [a+.21*(b-a) for a, b in zip(pos['a'], pos['b'])]
    drag(pos['a'], destination)
    phase('ready')
    state = run()['state']
    assert 50 < state['a'] < 150 and state['b'] == 200, state
    expect(record).to_be_disabled()
    press(q('button[data-tw-mode=spring]'))
    expect(root).to_have_attribute('data-tw-mode', 'spring')
    press(q('[data-tw-setting="0"]'))
    q('[data-tw-frequency]').press('End')
    q('[data-tw-amplitude]').press('End')
    q('[data-tw-a]').press('End')
    state = run()['state']
    assert state['a'] == 180 and state['frequency'] == 4 and state['amplitude'] == 25
    press(play)
    third = collect(3)
    assert third['longitudinal'] == 1 and third['distanceM'] == .2 and third['wavelengthM'] == .25

    if not mobile:
        q('[data-tw-b]').press('End')
        q('[data-tw-a]').press('Home')
        canvas.press('ArrowRight')
        canvas.press('Shift+ArrowLeft')
        q('[data-tw-frequency]').press('Home')
        canvas.press('ArrowUp')
        press(q('[data-tw-setting="1"]'))
        state = run()['state']
        assert (state['a'], state['b'], state['frequency']) == (11, 289, 1.6)
        press(play)
        collect(4)
    count = 3 if mobile else 4
    press(q('#practiceGraph > summary'))
    expect(q('#practiceAxisX')).to_have_value('distanceM')
    expect(q('#practiceAxisY')).to_have_value('travelTimeS')
    expect(q('#practicePlot circle')).to_have_count(count)
    if not mobile:
        press(q('details:has(#practiceConclusion) > summary'))
        q('#practiceConclusion').fill('v = λf')
        page.wait_for_function('key=>JSON.parse(localStorage.getItem(key)).runs.at(-1).notes.conclusion === "v = λf"', arg=KEY)
    previous = run()
    page.reload(wait_until='domcontentloaded')
    expect(root).to_have_attribute('data-practice-shown', '3d', timeout=60000)
    phase('recorded')
    expect(rows).to_have_count(count)
    assert run() == previous
    expect(record).to_be_disabled()
    if not mobile:
        # Replaying a saved run is a preview, never a new notebook entry.
        loop = q('[data-tw-loop]')
        rate.select_option('0.125')
        press(loop)
        phase('running')
        expect(record).to_be_disabled()
        press(loop)
        phase('recorded')
        assert run() == previous
    press(play)
    phase('running')
    press(q('[data-tw-stop]'))
    phase('ready')
    press(q('[data-tw-clear]'))
    phase('setup')
    expect(rows).to_have_count(count)
    fits()
    if not mobile:
        with page.expect_download() as download:
            press(q('[data-practice-action=previous-practice]'))
        assert download.value.suggested_filename == 'wave-previous.json'
        assert download.value.path().read_text(encoding='utf8') == OLD
        assert page.evaluate('key=>localStorage.getItem(key)', OLD_KEY) == OLD
        expect(q('#practicePrediction')).to_have_value('v = 2 m/s')
        expect(q('#practiceConclusion')).to_have_value('v = λf')
        press(q('#practiceStudy > summary'))
        press(q('#practiceStudy a[href="#lab/wave?measure=crests"]'))
        expect(q('.wave-practice')).to_be_visible()
        expect(rows).to_have_count(1)
        expect(q('#practicePrediction')).to_have_value('0,5 m')
        press(q('#practiceStudy > summary'))
        press(q('#practiceStudy a[href="#lab/wave"]'))
        expect(root).to_have_attribute('data-practice-shown', '3d', timeout=60000)
        expect(rows).to_have_count(count)
        assert run()['readings'] == previous['readings']

    page.goto(base+'/index.html?q=wave#main', wait_until='domcontentloaded')
    q('#search').fill(query)
    for selector in ('[data-thumb=wave] img', '#dialog .preview-image img'):
        if selector.startswith('#dialog'):
            press(q('button[data-preview=wave]'))
        picture = q(selector)
        expect(picture).to_have_attribute('src', 'previews/v153/wave.webp')
        picture.scroll_into_view_if_needed()
        expect(picture).to_have_js_property('naturalWidth', 640, timeout=30000)
        assert picture.evaluate('img=>img.naturalHeight') == 400
    print('PASS', width, 'mechanical waves, assembly, orbit, pause, probes, string, spring, limits, repeat, plot, reload and preview', flush=True)


if __name__ == '__main__':
    address, chrome, *sizes = sys.argv[1:]
    with serve(address) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11'])
        for width in map(int, sizes or [1366, 320, 390]):
            errors = []
            page = browser.new_page(viewport=dict(width=width, height=820),
                                    has_touch=width<600, is_mobile=width<600, locale='vi-VN')
            page.set_default_timeout(60000)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            try:
                test(page, base, width)
                assert not errors, errors
            except Exception:
                print('FAILED', width, errors, page.locator('[data-tw-note],#practiceStatus').all_inner_texts(), flush=True)
                raise
            finally:
                page.context.close()
        browser.close()
