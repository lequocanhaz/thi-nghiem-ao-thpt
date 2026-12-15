"""Check classroom workbenches. Usage: python checks/browser-bench-v145.py local|URL CHROME [WIDTH ...]"""
from pathlib import Path
import runpy
import sys
from playwright.sync_api import sync_playwright, expect

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
LABS = 'ohm oscillation standing energy uniform acceleration interference electric projectile horizontal'.split()
LABS += ['uniform?measure=instant', 'acceleration?measure=instant']


def exercise(page, base, route, width):
    slug = route.split('?')[0]
    page.goto(base + '/index.html#lab/' + route, wait_until='domcontentloaded')
    bench = page.locator(f'.bench-lab[data-practice-id="{slug}"] #practiceApparatus')
    group = bench.locator('.bench-views')
    controls = group.locator('button')
    expect(controls).to_have_count(4, timeout=20000)
    expect(controls.nth(0)).to_have_text('3D')
    expect(controls.nth(1)).to_have_text('2D')
    expect(controls.nth(2)).to_have_attribute('data-practice-fit','')
    expect(controls.nth(3)).to_have_attribute('data-expand','')
    expect(bench.locator('.bench-title')).to_have_count(1)
    expect(page.locator('[data-practice-action=record]')).to_have_count(1)
    expect(page.locator('[data-practice-action=csv],[data-practice-action=json],'
                        '[data-practice-action=import],#practiceImport')).to_have_count(0)
    expect(page.locator('[data-practice-action=new]')).to_be_visible()
    expect(page.locator('#practiceNotebook')).to_be_visible()
    if slug in ('uniform','acceleration'):
        expect(bench.locator('[data-rail-mode][aria-current=page]')).to_have_attribute(
            'data-rail-mode','instant' if '?' in route else 'average')

    def check_mode(mode):
        expect(bench).to_have_attribute('data-practice-shown', mode, timeout=16000)
        if mode == '3d':
            expect(bench.locator('[data-practice-canvas]').first).to_be_visible(timeout=16000)
        expect(group.locator('[aria-pressed=true][data-practice-view]')).to_have_attribute('data-practice-view', mode)
        for k in range(4):
            box = controls.nth(k).bounding_box()
            assert box and box['width'] >= 43 and box['height'] >= 43, (route, mode, k, box)
        overflow = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
        assert overflow <= 1, (route, mode, 'overflow', overflow)

    def press(idx):
        button = controls.nth(idx)
        if width <= 500:
            button.tap()
        else:
            button.click()

    check_mode('3d')
    press(2)
    press(3)
    expect(controls.nth(3)).to_have_attribute('aria-pressed','true')
    expect(page.locator('#practiceApparatus:fullscreen,#practiceApparatus.bench-expanded')).to_be_visible()
    expect(bench.locator('[data-practice-action=record]')).to_have_count(1)
    press(1)
    check_mode('2d')
    press(2)
    expect(controls.nth(3)).to_have_attribute('aria-pressed','true')
    if width == 1366 and slug in ('horizontal','projectile'):
        prefix = 'hz' if slug=='horizontal' else 'hp'
        rate = bench.locator(f'[data-{prefix}-rate]')
        status = bench.locator(f'[data-{prefix}-time]')
        pause = bench.locator('[data-practice-pause]')
        rate.select_option('0.125')
        bench.locator('[data-hz-release],[data-hp-shoot]').click()
        expect(status).not_to_have_text('0,000 s')
        pause.click()
        snapshot = status.inner_text()
        expect(bench.locator('[data-practice-action=record]')).to_be_disabled()
        for _ in range(2):
            press(1)
            check_mode('2d')
            expect(status).to_have_text(snapshot)
            press(0)
            check_mode('3d')
            expect(status).to_have_text(snapshot)
        rate.select_option('1')
        pause.click()
        record = bench.locator('[data-practice-action=record]')
        expect(record).to_be_enabled(timeout=15000)
        record.click()
        press(3)
        expect(page.locator('#practiceRows tr')).to_have_count(1)
        page.reload(wait_until='domcontentloaded')
        expect(page.locator('#practiceRows tr')).to_have_count(1,timeout=20000)
        print('PASS pause, view changes, full-screen record, reload',slug,flush=True)
    else:
        press(3)
    expect(controls.nth(3)).to_have_attribute('aria-pressed','false')
    press(0)
    check_mode('3d')
    expect(page.locator('.practice-side [data-practice-action=record]')).to_have_count(1)
    if slug == 'ohm' and width == 1366:
        record = page.locator('[data-practice-action=record]')
        expect(record).to_be_disabled()
        bench.locator('[data-ohm-assemble]').click()
        expect(record).to_be_disabled()
        bench.locator('[data-ohm-switch]').click()
        record.click()
        press(1)
        check_mode('2d')
        supply = bench.locator('[data-ohm-setting=supplyV]')
        supply.fill('9')
        supply.press('Tab')
        record.click()
        press(0)
        check_mode('3d')
        page.locator('#practicePrediction').evaluate("el=>el.closest('details').open=true")
        page.locator('#practicePrediction').fill('So sánh hai dòng điện')
        page.wait_for_function("() => localStorage.getItem('quanh-practice-ohm-v1')?.includes('So sánh hai dòng điện')")
        page.reload(wait_until='domcontentloaded')
        expect(page.locator('#practiceRows tr')).to_have_count(2,timeout=20000)
        expect(page.locator('#practicePrediction')).to_have_value('So sánh hai dòng điện')
        values = page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-ohm-v1')).runs[0].readings")
        assert [row['values']['current'] for row in values] == [.6,.9], values
        page.locator('[data-practice-action=new]').click()
        expect(bench.locator('.bench-views button')).to_have_count(4)
        expect(page.locator('#practiceRows tr')).to_have_count(2)
        print('PASS Ohm 6 V, 9 V, notes, reload and new trial',flush=True)
    if slug in ('uniform','acceleration'):
        bench.locator('#rail-assemble').click()
        page.wait_for_timeout(180)
        check_mode('3d')
        assert bench.locator('#rail-desk').evaluate('el=>el.scrollWidth<=el.clientWidth+2'), 'rail desk overflow'
    print('PASS',width,route,flush=True)


if __name__ == '__main__':
    address, chrome, *sizes = sys.argv[1:]
    with serve(address) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11'])
        failures = []
        for size in sizes or [1366,390,320]:
            width = int(size)
            page = browser.new_page(viewport=dict(width=width,height=800),is_mobile=width<600,
                                    has_touch=width<600,locale='en-US' if width==390 else 'vi-VN')
            if width==390:
                page.add_init_script("localStorage.setItem('quanh.locale.v1','en-US')")
            page.set_default_timeout(22000)
            errors = []
            page.on('pageerror',lambda e:errors.append(str(e)))
            for lab in LABS:
                errors.clear()
                try:
                    exercise(page,base,lab,width)
                    assert not errors,errors
                except Exception as e:
                    print('FAIL',width,lab,str(e)[:380],errors,flush=True)
                    failures.append((width,lab))
                    page.goto("about:blank",wait_until="commit")
            page.close()
        browser.close()
        assert not failures,failures
