#!/usr/bin/env python3
"""Run with Python Playwright: browser-rail-v135.py BASE_URL CHROME_PATH"""
import csv
import json
import math
import re
import sys

from playwright.sync_api import expect, sync_playwright


def reference(degrees, instant):
    # Solid sphere rolling without slipping. Solve x = v0*t + a*t²/2
    # independently at both edges of each 32 mm photogate interruption.
    theta = math.radians(degrees)
    drop = .050 * math.cos(theta) + .165 * math.sin(theta)
    v0 = math.sqrt(2 * 9.81 * drop / 1.4)
    a = 9.81 * math.sin(theta) / 1.4

    def time(x):
        return (math.sqrt(v0**2 + 2*a*x) - v0) / a if a else x / v0

    setup = dict(angleDeg=degrees, heightCm=5, gateACm=25, gateBCm=75)
    if not instant:
        # The same edge starts and stops the timer.
        dt = time(.75 - .016) - time(.25 - .016)
        return dict(setup, distanceM=.5, timeS=dt, meanMs=.5/dt)
    ta, tb = (time(x + .016) - time(x - .016) for x in (.25, .75))
    return dict(setup, diameterMm=32, blockAS=ta, blockBS=tb, speedAMs=.032/ta,
                speedBMs=.032/tb, accelerationMs2=a)


def trial(browser, base, lab, width, height, *, view="3d", screenshots=None):
    touch = width < 600
    context = browser.new_context(viewport=dict(width=width, height=height),
                                  has_touch=touch, is_mobile=touch, locale='vi-VN')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.set_default_timeout(20000)
    rig = page.locator('#practiceApparatus')
    record = page.locator('[data-practice-action=record]')
    rows = page.locator('#practiceRows tr')
    url = f"{base.rstrip('/')}/index.html#lab/{lab}"
    degrees = 0 if lab == 'uniform' else 10

    def press(control):
        control.tap() if touch else control.click()

    def saved(measurement):
        suffix = 'mean' if measurement == 'average' else 'instant'
        key = f'quanh-practice-{lab}-rail-{suffix}-v1'
        return page.evaluate('key => JSON.parse(localStorage.getItem(key)).runs.at(-1)', key)

    def check_width():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (lab, width)

    def check_mode(measurement):
        instant = measurement == 'instant'
        expect(rig.locator('#rail-vA')).to_have_count(int(instant), timeout=30000)
        expect(rig.locator('#rail-vB')).to_have_count(int(instant))
        expect(rig.locator('#rail-mean')).to_have_count(int(not instant), timeout=30000)
        expect(rig.locator('#rail-dt')).to_have_count(int(not instant))
        if not instant:
            expect(rig.locator('#rail-gap')).to_have_count(0)

    def run(measurement):
        instant = measurement == 'instant'
        page.goto(url + ('?measure=instant' if instant else ''), wait_until='domcontentloaded')
        expect(rig.locator('#rail-assemble')).to_be_visible(timeout=30000)
        check_mode(measurement)
        expect(rows).to_have_count(0)
        webgl = page.evaluate("!!document.createElement('canvas').getContext('webgl2')")
        mode = '2d' if touch and not webgl else view
        if mode == '2d' and webgl and rig.get_attribute('data-practice-shown') != '2d':
            press(rig.locator('[data-practice-view="2d"]'))
        expect(rig).to_have_attribute('data-practice-shown', mode, timeout=30000)
        if mode == '3d':
            canvas = rig.locator('canvas[data-practice-canvas]')
            expect(canvas).to_be_visible(timeout=30000)
            assert canvas.evaluate("c => !!c.getContext('webgl2') && !c.getContext('webgl2').isContextLost()")
        else:
            print(f'{lab} {width}px: checking 2D rail', flush=True)
        check_width()
        expect(record).to_be_disabled()
        if touch:
            press(rig.locator('#rail-assemble'))
        else:
            def part(name):
                press(rig.locator(f'[data-part="{name}"]'))

            for name in ('stand', 'rail', 'a', 'b', 'timer', 'wa'):
                part(name)
            press(rig.locator('#rail-portB'))
            expect(rig.locator('#rail-play')).to_be_disabled()
            assert saved(measurement)['state']['built'].get('wa') != 1, 'wrong socket accepted'
            port_a = rig.locator('#rail-portA')
            if not port_a.is_visible() or not port_a.is_enabled():
                part('wa')
            press(port_a)
            part('wb')
            press(rig.locator('#rail-portB'))
            assert saved(measurement)['state']['built']['wa'] == 1
            assert saved(measurement)['state']['built']['wb'] == 2
            part('ball')

        if instant:
            gap, confirm = rig.locator('#rail-gap'), rig.locator('#rail-confirm')
            expect(gap).to_be_visible()
            expect(confirm).to_be_disabled()
            if touch or mode == '2d':
                gap.press('Home')
            else:
                canvas.scroll_into_view_if_needed()
                box = canvas.bounding_box()
                x, y = box['x'] + box['width'] * .58, box['y'] + box['height'] * .335
                page.mouse.move(x, y)
                page.mouse.down()
                page.mouse.move(x - box['width'] * .16, y, steps=10)
                page.mouse.up()
            expect(gap).to_have_value('32')
            expect(confirm).to_be_enabled()
            press(confirm)
        else:
            assert saved(measurement)['state']['built']['ball'] == 1
            expect(rig.locator('#rail-gap')).to_have_count(0)
        expect(rig.locator('#rail-play')).to_be_enabled()
        press(rig.locator('#rail-play'))
        expect(record).to_be_enabled(timeout=30000)
        expected_values = reference(degrees, instant)
        outputs = {'vA': 'speedAMs', 'vB': 'speedBMs'} if instant else {'dt': 'timeS', 'mean': 'meanMs'}
        for field, key in outputs.items():
            text = rig.locator('#rail-' + field).inner_text()
            expected = expected_values[key]
            value = re.search(r'\d+[.,]\d+', text)
            assert value, (field, text)
            shown = value.group().replace(',', '.')
            precision = len(shown.split('.')[1])
            assert abs(float(shown) - expected) <= .5 * 10**-precision + 1e-9, (field, text, expected)
        if screenshots:
            rig.screenshot(path=screenshots / f'{lab}-{measurement}-{width}.png')
        press(record)
        expect(rows).to_have_count(1)
        readings = saved(measurement)['readings']
        assert len(readings) == 1
        values = readings[0]['values']
        assert values.keys() == expected_values.keys(), values
        for key, expected in expected_values.items():
            assert math.isclose(values[key], expected, abs_tol=1e-8), (key, values[key], expected)
        for kind in ('csv','json'):
            with page.expect_download() as event:
                press(page.locator(f'[data-practice-action="{kind}"]'))
            raw = event.value.path().read_text(encoding='utf-8-sig')
            if kind == 'csv':
                table = list(csv.DictReader(raw.splitlines()))
                assert len(table) == 1 and table[0]['lab_id'] == lab
                exported = {label.split(' (')[0]: float(val) for label, val in table[0].items()
                            if label not in ('lab_id', 'run', 'recorded_at')}
                assert exported == values, exported
            else:
                assert json.loads(raw)['runs'][-1]['readings'] == readings
        page.reload(wait_until='domcontentloaded')
        expect(rows).to_have_count(1, timeout=30000)
        check_mode(measurement)
        expect(page.locator('[data-practice-action=backup]')).to_be_hidden()
        assert saved(measurement)['readings'] == readings
        check_width()
        summary = ' '.join(f'{field}={values[key]:.4f}' for field, key in outputs.items())
        print(f'PASS {lab} {measurement} {width}px {mode} {summary} + CSV/JSON + reload', flush=True)
        return readings

    try:
        journals = {'average': run('average')}
        page.goto('about:blank')
        journals['instant'] = run('instant')
        for target in ('average', 'instant'):
            press(rig.locator(f'[data-rail-mode="{target}"]'))
            check_mode(target)
            expect(rows).to_have_count(1)
            expect(rows.locator('td')).to_have_count(len(journals[target][0]['values']) + 2)
            check_width()
            assert saved(target)['readings'] == journals[target]
        assert not errors, errors
        print(f'PASS {lab} {width}px independent notebooks after round trip', flush=True)
    finally:
        context.close()


if __name__ == '__main__':
    base_url, chrome = sys.argv[1:]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11'])
        for lesson, w, h in [('uniform', 1366, 768), ('acceleration', 1366, 768),
                             ('uniform', 390, 844), ('acceleration', 320, 640)]:
            trial(browser, base_url, lesson, w, h)
        browser.close()
