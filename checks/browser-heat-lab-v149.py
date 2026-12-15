"""python checks/browser-heat-lab-v149.py local|BASE_URL CHROME_PATH [WIDTH ...]"""
import json
from pathlib import Path
import runpy
import sys

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
PARTS = {
    'water': 'vessel tare water heater probe stir red black outRed outBlack',
    'ice': 'cups tare funnels ice heater red black outRed outBlack align',
    'melt': 'vessel tare ice water heater probe stir red black outRed outBlack'
}


def test(page, base, width, lab):
    q, mobile = page.locator, width < 600
    host, canvas = q('#practiceApparatus'), q('.hl-stage canvas')
    record, rows = q('[data-practice-action=record]'), q('#practiceRows tr')
    run, checkpoint = q('[data-hl-run]'), q('[data-hl-checkpoint]')
    old, key = f'quanh-practice-{lab}-v1', f'quanh-practice-{lab}-heat-v1'
    legacy = json.dumps({'schema': 'quanh.practice.v1', 'labId': lab, 'old': 'original'})
    page.add_init_script(f"""if(location.protocol.startsWith('http')&&!sessionStorage.getItem('{old}')){{
      sessionStorage.setItem('{old}','seeded');
      localStorage.setItem('{old}',{json.dumps(legacy)});
      if({json.dumps(width==390)})localStorage.setItem('quanh.locale.v1','en-US');
    }}""")
    page.goto(base+'/index.html?qa='+lab+'#lab/'+lab, wait_until='domcontentloaded')

    def press(btn):
        btn.tap() if mobile else btn.click()

    def saved():
        return json.loads(page.evaluate('k=>localStorage.getItem(k)', key))['runs'][-1]

    def view():
        expect(host).to_have_attribute('data-practice-shown', '3d', timeout=45000)
        expect(q('[data-practice-view],[data-projection]')).to_have_count(0)
        expect(canvas).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert host.evaluate('h=>h.scrollWidth<=h.clientWidth+1')
        assert canvas.evaluate("c=>c.getContext('webgl2')?.isContextLost()===false")

    def step(i):
        expect(host).to_have_attribute('data-hl-step', str(i))

    def phase(name):
        expect(host).to_have_attribute('data-hl-phase', name)

    def touch_part(name, drag=False, miss=False):
        canvas.scroll_into_view_if_needed()
        canvas.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>r(1)))')
        rect = canvas.bounding_box()
        x, y = json.loads(canvas.get_attribute('data-points'))[name]
        assert 0 < x < rect['width'] and 0 < y < rect['height'], (name, x, y, rect)
        if drag:
            dx, dy = (40, 30) if miss else json.loads(canvas.get_attribute('data-drop'))
            page.mouse.move(rect['x']+x, rect['y']+y)
            page.mouse.down()
            page.mouse.move(rect['x']+dx, rect['y']+dy, steps=3)
            page.mouse.up()
        else:
            (canvas.tap if mobile else canvas.click)(position=dict(x=x, y=y))

    def assemble(mode):
        expect(host).to_have_attribute('data-hl-mode', mode)
        press(q('[data-hl-part=outBlack]'))
        step(0)
        expect(q('[data-hl-note]')).to_have_class('hl-warning')
        for i, name in enumerate(PARTS[mode].split()):
            expect(record).to_be_disabled()
            if name == 'red' and not mobile:
                touch_part(name, drag=True, miss=True)
                step(i)
            if mode == 'melt' and i == 0:
                press(q('[data-hl-pin]'))
            elif mode == 'melt':
                canvas.press('Space')
            else:
                touch_part(name, drag=not mobile and name in ['red','black','outRed','outBlack'])
            step(i+1)
        phase('ready')
        view()

    def collect(n, seconds, mode):
        expect(rows).to_have_count(n-1)
        expect(record).to_be_enabled()
        press(record)
        expect(record).to_be_disabled()
        expect(rows).to_have_count(n)
        v = saved()['readings'][-1]['values']
        assert v['timeS'] == seconds and v['powerW'] == 48, v
        assert v['energyJ'] == round(seconds * 48, 1), v
        if mode == 'water':
            temp = round(25 + 48 * seconds / (0.2 * 4180), 2)
            assert v['massG'] == 200 and v['initialC'] == 25 and v['tempC'] == temp, v
            assert v['specificHeat'] == round(48*seconds/(0.2*(temp-25))), v
        else:
            if mode == 'ice':
                a, b = round(54.68*seconds/334, 1), round(6.68*seconds/334, 1)
                assert v['aG'] == a and v['bG'] == b and v['method'] == 2, v
                assert v['netMassG'] == round(a-b, 1), v
            else:
                assert v['method'] == 1 and v['massG'] == v['netMassG'] == 50, v
            assert v['latentHeat'] == round(v['energyJ'] * 1000 / v['netMassG']), v

    view()
    if not mobile:
        quality = q('[data-practice-quality]')
        for code, resolution in [('4k', [3840, 2160]), ('fhd', [1920, 1080])]:
            quality.select_option(code)
            assert canvas.evaluate('c=>[c.width,c.height]') == resolution
        quality.select_option('auto')
    mode = 'water' if lab == 'calorimetry' else 'ice'
    mass = q('[data-hl-set=mass]')
    mass.fill('190')
    canvas.scroll_into_view_if_needed()
    expect(q('[data-hl-pin]')).to_be_visible()
    mass.fill('200')
    assemble(mode)
    q('[data-hl-speed]').select_option('1')
    touch_part('run')
    phase('running')
    expect(record).to_be_disabled()
    expect(q('[data-hl-set=power]')).to_be_disabled()
    # CSP on Pages disables eval, so read the native progress property directly.
    for _ in range(100):
        if q('[data-hl-progress]').evaluate('node=>node.value') > .1:
            break
        page.wait_for_timeout(50)
    else:
        raise AssertionError('The measurement clock did not advance')
    press(run)
    phase('paused')
    press(checkpoint)
    phase('paused')
    collect(1, 120, mode)
    press(checkpoint)
    collect(2, 240, mode)
    press(q('[data-hl-reset]'))
    phase('ready')
    press(checkpoint)
    collect(3, 120, mode)
    assert saved()['readings'][0]['values'] == saved()['readings'][2]['values']
    n = 3
    if mode == 'ice':
        press(q('button[data-hl-mode=melt]'))
        assemble('melt')
        for t in [120, 240]:
            press(checkpoint)
            phase('paused')
            expect(record).to_be_disabled()
            expect(q('[data-hl-first]')).to_have_text('0.00' if width == 390 else '0,00')
            expect(q('[data-hl-time]')).to_have_text(str(t)+('.0' if width == 390 else ',0'))
        press(checkpoint)
        phase('done')
        n += 1
        collect(n, round(0.05*334000/48, 1), 'melt')
    press(q('#practiceGraph > summary'))
    expect(q('#practicePlot circle')).to_have_count(n)
    before = saved()
    page.reload(wait_until='domcontentloaded')
    view()
    expect(record).to_be_disabled()
    expect(rows).to_have_count(n)
    assert saved() == before
    assert page.evaluate('k=>localStorage.getItem(k)', old) == legacy
    if not mobile:
        with page.expect_download() as download:
            press(q('[data-practice-action=previous-practice]'))
        assert download.value.path().read_text(encoding='utf-8-sig') == legacy
        assert download.value.suggested_filename == f'{lab}-previous.json'
    print('PASS', width, lab, '3D assembly, pause, thermal readings, repeat, plot, reload, legacy', flush=True)


if __name__ == '__main__':
    url, chrome, *sizes = sys.argv[1:]
    with serve(url) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11'])
        for w in map(int, sizes or [1366, 320, 390]):
            page = browser.new_page(viewport=dict(width=w, height=820), has_touch=w<600, is_mobile=w<600, locale='vi-VN')
            page.set_default_timeout(22000)
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda msg: errors.append(msg.text) if msg.type == 'error' else None)
            try:
                for lesson in ('calorimetry', 'phasechange'):
                    test(page, base, w, lesson)
                    assert not errors, errors
            except Exception:
                print('FAILED', w, errors, page.locator('[data-hl-note],#practiceStatus').all_inner_texts(), flush=True)
                raise
            finally:
                page.context.close()
        browser.close()
