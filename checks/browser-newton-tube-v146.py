"""python checks/browser-newton-tube-v146.py local|URL CHROME [--plan] [WIDTH ...]"""
import json
import math
from pathlib import Path
import re
import runpy
import sys

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
OLD_KEY = 'quanh-practice-freefall-v1'
KEY = 'quanh-practice-freefall-tube-v1'
OLD_STATE = dict(heightCm=100, phase='landed')
OLD_ROW = dict(recordedAt='2026-10-21T00:00:00.000Z', state=OLD_STATE,
               values=dict(heightM=1, timeS=.452, timeSquaredS2=.204304))
OLD = json.dumps(dict(schema='quanh.practice.v1', labId='freefall', runs=[
    dict(state=OLD_STATE, notes=dict(prediction='', analysis='', conclusion=''), readings=[OLD_ROW], events=[])]))
PARTS = ('tube', 'heavy', 'light', 'lid', 'hose')


def exercise(page, url, width, plan):
    touch = width < 600
    q = page.locator
    host = q('#practiceApparatus')
    canvas = host.locator('[data-practice-canvas]')
    record = q('[data-practice-action=record]')
    rows = q('#practiceRows tr')
    speed = q('[data-nt-speed]')

    def run():
        return json.loads(page.evaluate('k=>localStorage.getItem(k)', KEY))['runs'][-1]

    def press(selector):
        q(selector).tap() if touch else q(selector).click()

    def view(mode):
        expect(host).to_have_attribute('data-practice-shown', mode, timeout=30000)
        expect(canvas).to_be_visible()
        expect(q(f'[data-practice-view="{mode}"]')).to_have_attribute('aria-pressed', 'true')
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        assert host.evaluate('el=>el.scrollWidth <= el.clientWidth + 1')
        if mode == '3d':
            assert canvas.evaluate("c => c.getContext('webgl2')?.isContextLost() === false")

    def pick(key):
        canvas.scroll_into_view_if_needed()
        expect(canvas).to_have_attribute('data-targets', re.compile(f'"{key}"'))
        x, y = json.loads(canvas.get_attribute('data-targets'))[key]
        box = canvas.bounding_box()
        assert 0 < x < box['width'] and 0 < y < box['height'], (key, x, y, box)
        action = canvas.tap if touch else canvas.click
        action(position=dict(x=x, y=y))

    def assemble(start):
        for i, part in enumerate(PARTS[start:], start=start):
            expect(record).to_be_disabled()
            pick(part)
            expect(host).to_have_attribute('data-nt-step', str(i + 1))
            if i < 4:
                expect(q('[data-nt-release]')).to_be_hidden()
        expect(q('[data-nt-release]')).to_be_enabled()

    def drop(vacuum, feather=False, pause=False):
        count = rows.count()
        expect(record).to_be_disabled()
        speed.select_option('0.125' if pause else '1')
        pick('release')
        if pause:
            expect(host).to_have_attribute('data-nt-phase', 'falling')
            expect(record).to_be_disabled()
            expect(q('#nt-height')).to_be_disabled()
            q('[data-nt-scrub]').fill('950')
            expect(q('[data-practice-pause]')).to_have_attribute('aria-pressed', 'true')
            # At 95% of the air trial only the steel ball has landed.
            expect(q('[data-nt-time=heavy]')).to_have_text('0,452 s')
            expect(q('[data-nt-delta]')).to_have_text('—')
            expect(record).to_be_disabled()
            frozen = q('.nt-meters').inner_text()
            if not plan:
                for mode in ('2d', '3d'):
                    press(f'[data-practice-view="{mode}"]')
                    view(mode)
                    assert frozen == q('.nt-meters').inner_text()
            speed.select_option('1')
            press('[data-practice-pause]')
        expect(host).to_have_attribute('data-nt-phase', 'done', timeout=12000)
        expect(rows).to_have_count(count)
        expect(record).to_be_enabled()
        press('[data-practice-action=record]')
        expect(rows).to_have_count(count + 1)
        trial = run()
        row = trial['readings'][-1]
        state = dict(heightCm=100, stage=5, vacuum=vacuum, phase='done', pair='feather' if feather else 'balls')
        assert row['state'] == trial['state'] == state
        steel = round(math.sqrt(2 / 9.81), 3)
        light = steel if vacuum else (1.270 if feather else .518)
        delta = round(light - steel, 3)
        assert row['values'] == dict(heightM=1, pressureKPa=0 if vacuum else 101.3,
                                     massHeavyG=111, massLightG=.1 if feather else .3,
                                     timeS=steel, timeSquaredS2=round(steel**2, 6), lightTimeS=light, deltaS=delta), row
        for attr, value in [('time=heavy', steel), ('time=light', light), ('delta', delta)]:
            expect(q(f'[data-nt-{attr}]')).to_have_text(f'{value:.3f} s'.replace('.', ','))

    # Seed once, not on reload. An erased legacy session must fail the test.
    page.add_init_script(f"""if(location.protocol.startsWith('http') && !sessionStorage.getItem('seeded')) {{
        sessionStorage.setItem('seeded', '1');
        localStorage.setItem('{OLD_KEY}', {json.dumps(OLD)});
        if ({json.dumps(plan)}) localStorage.setItem('quanh-practice-view-freefall-v2','2d');
    }}""")
    page.goto(url+'/index.html#lab/freefall', wait_until='domcontentloaded')
    initial = '2d' if plan else '3d'
    view(initial)
    expect(host.locator('.bench-views button')).to_have_count(4)
    expect(q('[data-practice-action=csv],[data-practice-action=json],[data-practice-action=import]')).to_have_count(0)
    if not plan and width >= 1200:
        quality = q('[data-practice-quality]')
        for mode, size in [('4k', [3840, 2160]), ('fhd', [1920, 1080])]:
            quality.select_option(mode)
            assert canvas.evaluate('c => [c.width, c.height]') == size
        quality.select_option('auto')
    press('[data-nt-part=hose]')
    expect(host).to_have_attribute('data-nt-step', '0')
    expect(q('.nt-message')).to_contain_text('Bước 1')
    assemble(0)
    drop(False, pause=True)
    pick('pump')
    expect(q('[data-nt-pressure]')).to_contain_text('0 kPa')
    drop(True)
    if not plan:
        press('[data-practice-view="2d"]')
        view('2d')
    press('[data-nt-pair=feather]')
    expect(host).to_have_attribute('data-nt-step', '2')
    expect(q('[data-nt-pressure]')).to_contain_text('101,3 kPa')
    assemble(2)
    drop(False, feather=True)
    pick('pump')
    drop(True, feather=True)
    press('#practiceGraph > summary')
    expect(q('#practicePlot circle')).to_have_count(4)
    before = run()
    page.reload(wait_until='domcontentloaded')
    view('2d')
    expect(rows).to_have_count(4)
    assert run() == before
    assert page.evaluate('key=>localStorage.getItem(key)', OLD_KEY) == OLD
    with page.expect_download() as download:
        press('[data-practice-action=previous-practice]')
    assert download.value.path().read_text(encoding='utf-8-sig') == OLD
    press('[data-nt-disassemble]')
    expect(record).to_be_disabled()
    expect(host).to_have_attribute('data-nt-step', '0')
    expect(rows).to_have_count(4)
    print('PASS Newton tube', width, initial, 'assembly, air/vacuum, pause, feather, four readings, reload, legacy', flush=True)


if __name__ == '__main__':
    address, chrome, *args = sys.argv[1:]
    sizes = [int(item) for item in args if item != '--plan']
    with serve(address) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11'])
        for size in sizes or (1366, 390, 320):
            page = browser.new_page(viewport=dict(width=size, height=768 if size >= 600 else 700),
                                    has_touch=size < 600, is_mobile=size < 600, locale='vi-VN')
            errors = []
            page.on('pageerror', lambda e: errors.append(str(e)))
            try:
                exercise(page, base, size, '--plan' in args)
                assert not errors, errors
            except Exception:
                print(size, errors, page.locator('#practiceStatus, .nt-message, .nt-meters').all_inner_texts())
                raise
            finally:
                page.context.close()
        browser.close()
