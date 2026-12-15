"""python -B checks/browser-doppler-lab-v155.py local|BASE_URL CHROME_PATH [WIDTH ...]"""
import json
import runpy
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
PARTS = 'rail cart speaker mic gate red teal signal'.split()


def reference(s):
    f = s['frequency']
    u = s['speed'] * (1 if s['approach'] else -1) / 100
    seen = round(f*343/(343-u) if s['mode']=='source' else f*(343+u)/343, 2)
    ms = round(5000/s['speed'], 2)
    return dict(frequencyHz=f, receivedHz=seen, shiftHz=round(seen-f,2),
                gateMs=ms, speedMps=round(50/ms, 4), approach=int(s['approach']))


def test(page, base, width, mode):
    lab = 'doppler_'+mode
    KEY = 'quanh-practice-'+lab+'-lab-v1'
    OLD_KEY = 'quanh-practice-'+lab+'-v1'
    old_state = dict(speaker=False,receiver=False,gapM=30,frequencyHz=440,speedMps=30,phase='idle')
    old_run = dict(state=old_state, notes=dict(prediction='440 Hz', analysis='', conclusion=''), readings=[], events=[])
    OLD = json.dumps(dict(schema='quanh.practice.v1', labId=lab, runs=[old_run]))
    q = page.locator
    mobile, english = width < 600, width == 390
    if english:
        page.add_init_script("localStorage.setItem('quanh.locale.v1','en-US')")
    touch = page.context.new_cdp_session(page) if mobile else None
    root, canvas = q('#practiceApparatus'), q('.tw-stage canvas')
    rows, record = q('#practiceRows tr'), q('[data-practice-action=record]')
    play, rate = q('[data-tw-play]'), q('select[data-tw-rate]')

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
        for field, key, digits in [('velocity','speedMps',4), ('shift','shiftHz',2),
                              ('interval','gateMs',2), ('received','receivedHz',2)]:
            number = f'{expected[key]:.{digits}f}'.replace('.', '.' if english else ',')
            if key=='shiftHz' and expected[key]>0:
                number = '+' + number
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
    query = 'doppler' if mobile else 'hiệu ứng doppler'
    q('#search').fill(query)
    link = q(f'.card-open[href="#lab/{lab}"]')
    expect(link).to_be_visible(timeout=20000)
    press(link)
    expect(root).to_have_attribute('data-practice-shown', '3d', timeout=60000)
    expect(canvas).to_be_visible()
    expect(q('#lessonTitle')).to_contain_text('Doppler')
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
        q('#practicePrediction').fill('Δf > 0')

    before = points()['rail']
    rect = canvas.bounding_box()
    drag((35, 25), (rect['width']*.63, 25))
    assert points()['rail'] != before
    press(q('[data-practice-fit]'))
    assert all(abs(a-b) < 2 for a, b in zip(points()['rail'], before))

    press(q('[data-tw-part=signal]'))
    expect(q('[data-tw-note].tw-warning')).to_be_visible()
    expect(root).to_have_attribute('data-tw-step', '0')
    for i, key in enumerate(PARTS):
        expect(record).to_be_disabled()
        if key == 'cart':
            press(q('[data-tw-pin]'))
        elif key == 'speaker' and not mobile:
            canvas.press('Space')
        elif key in ('mic', 'red', 'signal'):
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
    for locator in (record, q('[data-tw-frequency]'), q('button[data-tw-setting="0"]')):
        expect(locator).to_be_disabled()
    focus = q('[data-dp-focus]')
    press(focus)
    expect(focus).to_have_attribute('aria-pressed','true')
    rate.select_option('1')
    press(play)
    expect(q('[data-dp-signal]')).to_have_attribute('data-status','passed',timeout=15000)
    first = collect(1)
    press(focus)
    expect(focus).to_have_attribute('aria-pressed','false')
    assert first['receivedHz'] == 6005.25 and first['gateMs'] == 166.67
    if not mobile:
        press(q('[data-tw-listen]'))
        expect(q('[data-tw-tone]')).to_contain_text('6000 Hz')
        press(q('[data-tw-listen]'))
    press(play)
    assert collect(2)==first
    press(q('[data-tw-setting="0"]'))
    phase('ready')
    expect(record).to_be_disabled()
    q('[data-tw-frequency]').press('End')
    q('[data-tw-speed]').press('End')
    press(play)
    second = collect(3)
    assert second['receivedHz']==(9982.54 if mode=='source' else 9982.51),second
    count=3
    expect(q('#practiceAxisX')).to_have_value('speedMps')
    expect(q('#practiceAxisY')).to_have_value('shiftHz')
    expect(q('#practicePlot circle')).to_have_count(count)
    if not mobile:
        press(q('details:has(#practiceConclusion) > summary'))
        q('#practiceConclusion').fill('Δf < 0')
        page.wait_for_function('key=>JSON.parse(localStorage.getItem(key)).runs.at(-1).notes.conclusion === "Δf < 0"', arg=KEY)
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
        assert download.value.suggested_filename == lab+'-previous.json'
        assert download.value.path().read_text(encoding='utf8') == OLD
        assert page.evaluate('key=>localStorage.getItem(key)', OLD_KEY) == OLD
        expect(q('#practicePrediction')).to_have_value('Δf > 0')
        expect(q('#practiceConclusion')).to_have_value('Δf < 0')
        press(q('#practiceStudy > summary'))
        press(q(f'#practiceStudy a[href="#lab/{lab}?measure=pulses"]'))
        expect(q('.doppler-instruments').first).to_be_visible()
        expect(q('#practicePrediction')).to_have_value('440 Hz')
        press(q('#practiceStudy > summary'))
        press(q(f'#practiceStudy a[href="#lab/{lab}"]'))
        expect(root).to_have_attribute('data-practice-shown', '3d', timeout=60000)
        expect(rows).to_have_count(count)
        assert run()['readings'] == previous['readings']

    page.goto(base+'/index.html?qa=v155&q=doppler#main', wait_until='domcontentloaded')
    q('#search').fill(query)
    for selector in (f'[data-thumb={lab}] img', '#dialog .preview-image img'):
        if selector.startswith('#dialog'):
            press(q(f'button[data-preview={lab}]'))
        picture = q(selector)
        expect(picture).to_have_attribute('src', f'previews/v155/{lab}.webp')
        picture.scroll_into_view_if_needed()
        expect(picture).to_have_js_property('naturalWidth', 640, timeout=30000)
        assert picture.evaluate('img=>img.naturalHeight') == 400
    print('PASS', width, lab, 'assembly, orbit, pause, direction, limits, repeat, plot, reload and preview', flush=True)


if __name__ == '__main__':
    address, chrome, *sizes = sys.argv[1:]
    with serve(address) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11'])
        for width,mode in [(int(w),m) for w in sizes or [1366,320,390] for m in ("source","observer")]:
            errors = []
            page = browser.new_page(viewport=dict(width=width, height=820),
                                    has_touch=width<600, is_mobile=width<600, locale='vi-VN')
            page.set_default_timeout(20000)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            try:
                test(page, base, width, mode)
                assert not errors, errors
            except Exception:
                print('FAILED', width, mode, errors, page.locator('[data-tw-note],#practiceStatus').all_inner_texts(), flush=True)
                raise
            finally:
                page.context.close()
        browser.close()
