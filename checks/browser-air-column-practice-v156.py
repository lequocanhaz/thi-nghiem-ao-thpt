"""python -B checks/browser-air-column-practice-v156.py local|BASE_URL CHROME_PATH [WIDTH ...]"""
import json
import runpy
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
PARTS = 'stand tube piston pulley speaker generator red black'.split()


def test(page, base, width):
    lab = 'closed_pipe'
    KEY = 'quanh-practice-air-column-v1'
    OLD_KEY = 'quanh-practice-closed_pipe-v1'
    old_state = dict(body=False, speaker=False, microphone=False, sampled=False, band=1,
                     pickup=31, cap='off', length=100, mode=2)
    old_run = dict(state=old_state, notes=dict(prediction='Harmonics', analysis='', conclusion=''), readings=[], events=[])
    OLD = json.dumps(dict(schema='quanh.practice.v1', labId=lab, runs=[old_run]))
    q = page.locator
    mobile, english = width < 600, width == 390
    if not mobile:
        page.add_init_script("""{
          const create = AudioContext.prototype.createOscillator;
          AudioContext.prototype.createOscillator=function(){
            window.toneProbe = create.call(this);
            return window.toneProbe;
          };
        }""")
    if english:
        page.add_init_script("localStorage.setItem('quanh.locale.v1','en-US')")
    touch = page.context.new_cdp_session(page) if mobile else None
    root, canvas = q('#practiceApparatus'), q('.tw-stage canvas')
    rows, record = q('#practiceRows tr'), q('[data-practice-action=record]')
    play, mark = q('[data-tw-play]'), q('[data-tw-mark]')
    mm = q('[data-tw-mm]')

    def set_length(value):
        mm.fill(str(value))
        mm.press('Enter')
        expect(q('[data-tw-length]')).to_have_value(str(value))
        assert run()['state']['length'] == value

    def press(button):
        button.tap() if mobile else button.click()

    def run():
        return json.loads(page.evaluate('key=>localStorage.getItem(key)', KEY))['runs'][-1]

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

    page.goto(base+'/index.html#main', wait_until='domcontentloaded')
    page.evaluate('([key,value])=>localStorage.setItem(key,value)', [OLD_KEY, OLD])
    query = 'speed of sound' if english else 'do toc do truyen am' if mobile else 'đo tốc độ truyền âm'
    q('#search').fill(query)
    link = q(f'.card-open[href="#lab/{lab}"]')
    expect(link).to_be_visible(timeout=20000)
    press(link)
    expect(root).to_have_attribute('data-practice-shown', '3d', timeout=60000)
    expect(canvas).to_be_visible()
    expect(q('#lessonTitle')).to_contain_text('speed of sound' if english else 'Đo tốc độ truyền âm')
    expect(q('[data-practice-action=csv],[data-practice-action=json],[data-practice-action=import]')).to_have_count(0)
    fits()
    if not mobile:
        quality = q('[data-practice-quality]')
        for value, size in [('4k', [3840, 2160]), ('fhd', [1920, 1080])]:
            quality.select_option(value)
            assert canvas.evaluate('c=>[c.width,c.height]') == size
            fits()
        quality.select_option('auto')
        press(q('details:has(#practicePrediction) > summary'))
        q('#practicePrediction').fill('v = 340 m/s')

    before = points()['stand']
    rect = canvas.bounding_box()
    drag((35, 25), (rect['width']*.63, 25))
    assert points()['stand'] != before
    press(q('[data-practice-fit]'))
    assert all(abs(a-b) < 2 for a, b in zip(points()['stand'], before))
    press(q('[data-tw-part="black"]'))
    expect(q('[data-tw-count]')).to_have_text('0 / 8')
    drag(points()['stand'], (32, 38))
    expect(q('[data-tw-count]')).to_have_text('0 / 8')
    for i,key in enumerate(PARTS):
        if i in (0, 6, 7):
            start = points()[key]
            end = json.loads(canvas.get_attribute('data-drop'))
            assert sum(abs(x-y) for x,y in zip(start,end))>8, (key,start,end)
            if key=='red' and not mobile:
                drag(start, points()['blackOut'])
                expect(q('[data-tw-count]')).to_have_text('6 / 8')
                start = points()[key]
            drag(start, end)
        elif i==1:
            press(q('[data-tw-pin]'))
        elif i==2 and not mobile:
            canvas.press('Space')
        elif i==3:
            press(q('[data-tw-part=pulley]'))
        else:
            press(q('[data-tw-next]'))
        expect(q('[data-tw-count]')).to_have_text(f'{i+1} / 8', timeout=3000)
    page.wait_for_timeout(550)
    fits()
    assert run()['state']['step']==8
    expect(mark).to_be_disabled()
    expect(record).to_be_disabled()
    tap('power')
    assert run()['state']['powered']
    expect(mark).to_be_disabled()
    start = points()['grip']
    drag(start,(start[0],start[1]+30))
    assert run()['state']['length']>40
    set_length(160)
    expect(mark).to_be_enabled()
    press(q('[data-tw-focus]'))
    expect(q('[data-tw-focus]')).to_have_attribute('aria-pressed','true')
    page.wait_for_timeout(510)
    press(q('[data-tw-up]'))
    assert run()['state']['length']==161
    press(q('[data-tw-down]'))
    press(q('[data-practice-fit]'))
    press(mark)
    expect(mark).to_be_disabled()
    expect(record).to_be_disabled()
    set_length(503)
    press(mark)
    expect(q('[data-tw-speed]')).to_have_text('343')
    expect(q('[data-tw-wave]')).to_have_text('686')
    press(q('[data-tw-undo]'))
    expect(record).to_be_disabled()
    press(mark)
    press(record)
    expect(record).to_be_disabled()
    expect(rows).to_have_count(1)
    assert run()['readings'][0]['values'] == dict(frequencyHz=500, tempC=20, firstMm=160,
        secondMm=503, distanceMm=343, wavelengthMm=686, speedMps=343, uncertaintyMps=1.34, count=1)
    fits()
    press(q('[data-tw-reset]'))
    expect(record).to_be_disabled()
    if not mobile:
        canvas.press('Shift+ArrowUp')
        assert run()['state']['length']==50
        press(q('[data-tw-scan]'))
        expect(mark).to_be_enabled(timeout=12000)
        press(mark)
        assert len(run()['state']['marks'])==1
        press(q('[data-tw-thrice]'))
        for value in [159,160,161,502,503,504]:
            set_length(value-12)
            set_length(value)
            press(mark)
            expect(mark).to_be_disabled()
        press(record)
        assert run()['readings'][-1]['values']['count']==3
        assert run()['readings'][-1]['values']['uncertaintyMps']==2.68
        assert run()['readings'][-1]['values']['speedMps']==343
    else:
        set_length(160)
        press(mark)
        set_length(503)
        press(mark)
        press(record)
    if not mobile:
        press(q('[data-tw-reset]'))
        q('[data-tw-frequency]').press('End')
        for _ in range(12):
            q('[data-tw-temp]').press('ArrowLeft')
        assert run()['state']['frequency']==1200 and run()['state']['temp']==8
        listen = q('[data-tw-listen]')
        press(listen)
        expect(listen).to_have_attribute('aria-pressed','true')
        # Poll from the test runner. Playwright's in-page wait_for_function
        # compiles the predicate with eval, which the published CSP forbids.
        for _ in range(50):
            status, hz = page.evaluate("() => [toneProbe.context.state, toneProbe.frequency.value]")
            if status=='running' and abs(hz-1200)<.1:
                break
            page.wait_for_timeout(50)
        else:
            raise AssertionError((status,hz))
        press(q('[data-tw-scan]'))
        expect(mark).to_be_enabled(timeout=10000)
        press(mark)
        assert 57<=run()['state']['marks'][0]<=60
        press(play)
        expect(listen).to_be_disabled()
        for _ in range(50):
            if page.evaluate("() => toneProbe.context.state") == 'closed':
                break
            page.wait_for_timeout(50)
        else:
            raise AssertionError('Audio context still active')
    previous=run()
    page.reload(wait_until='domcontentloaded')
    expect(root).to_have_attribute('data-practice-shown', '3d', timeout=60000)
    expect(rows).to_have_count(2)
    assert run()['readings'] == previous['readings']
    assert run()['state']==previous['state']
    expect(record).to_be_disabled()
    fits()
    if not mobile:
        expect(q('#practicePrediction')).to_have_value('v = 340 m/s')
        assert page.evaluate('key=>localStorage.getItem(key)', OLD_KEY)==OLD
        press(q('#practiceStudy > summary'))
        press(q('#practiceStudy a[href="#lab/closed_pipe?measure=modes"]'))
        expect(q('.acoustic-resonance')).to_be_visible()
        expect(q('#practicePrediction')).to_have_value('Harmonics')
        press(q('#practiceStudy > summary'))
        press(q('#practiceStudy a[href="#lab/closed_pipe"]'))
        expect(root).to_have_attribute('data-practice-shown', '3d', timeout=60000)
        expect(rows).to_have_count(2)
        assert run()['readings']==previous['readings']

    page.goto(base+'/index.html?qa=v156&q=resonance#main', wait_until='domcontentloaded')
    q('#search').fill(query)
    for selector in (f'[data-thumb={lab}] img', '#dialog .preview-image img'):
        if selector.startswith('#dialog'):
            press(q(f'button[data-preview={lab}]'))
        picture = q(selector)
        expect(picture).to_have_attribute('src', f'previews/v156/{lab}.webp')
        picture.scroll_into_view_if_needed()
        expect(picture).to_have_js_property('naturalWidth', 640, timeout=30000)
        assert picture.evaluate('img=>img.naturalHeight') == 400
    print('PASS', lab, width, 'search, 3D assembly, drag, close-up, peaks, repeat, reload, previews', flush=True)


if __name__ == '__main__':
    address, chrome, *sizes = sys.argv[1:]
    with serve(address) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11', '--mute-audio'])
        for width in map(int, sizes or [1366,320,390]):
            errors = []
            page = browser.new_page(viewport=dict(width=width, height=820),
                                    has_touch=width<600, is_mobile=width<600, locale='vi-VN')
            page.set_default_timeout(20000)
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
