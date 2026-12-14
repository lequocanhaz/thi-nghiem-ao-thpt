#!/usr/bin/env python3
"""Run with Python Playwright: browser-rail-v135.py BASE_URL CHROME_PATH"""
import csv
import json
import math
import re
import sys

from playwright.sync_api import expect, sync_playwright


def reference(degrees):
    # Solid sphere rolling without slipping. Solve x = v0*t + a*t²/2
    # independently at both edges of each 32 mm photogate interruption.
    theta = math.radians(degrees)
    drop = .050 * math.cos(theta) + .165 * math.sin(theta)
    v0 = math.sqrt(2 * 9.81 * drop / 1.4)
    a = 9.81 * math.sin(theta) / 1.4

    def time(x):
        return (math.sqrt(v0**2 + 2*a*x) - v0) / a if a else x / v0

    return [.032 / (time(x + .016) - time(x - .016)) for x in (.25, .75)]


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
    key = f'quanh-practice-{lab}-rail-v1'
    degrees = 0 if lab == 'uniform' else 10

    def press(control):
        control.tap() if touch else control.click()

    def saved():
        return page.evaluate('key => JSON.parse(localStorage.getItem(key)).runs.at(-1)', key)

    def check_width():
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (lab, width)

    try:
        page.goto(f"{base.rstrip('/')}/index.html#lab/{lab}", wait_until='domcontentloaded')
        expect(rig.locator('#rail-assemble')).to_be_visible(timeout=30000)
        webgl = page.evaluate("!!document.createElement('canvas').getContext('webgl2')")
        mode = '2d' if touch and not webgl else view
        if mode == '2d' and webgl:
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
            assert saved()['state']['built'].get('wa') != 1, 'wrong socket accepted'
            port_a = rig.locator('#rail-portA')
            if not port_a.is_visible() or not port_a.is_enabled():
                part('wa')
            press(port_a)
            part('wb')
            press(rig.locator('#rail-portB'))
            assert saved()['state']['built']['wa'] == 1
            assert saved()['state']['built']['wb'] == 2
            part('ball')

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
        press(rig.locator('#rail-play'))
        expect(record).to_be_enabled(timeout=30000)
        speeds = reference(degrees)
        for gate, expected in zip('AB', speeds):
            text = rig.locator('#rail-v' + gate).inner_text()
            value = re.search(r'\d+[.,]\d+', text)
            assert value, (gate, text)
            shown = value.group().replace(',', '.')
            precision = len(shown.split('.')[1])
            assert abs(float(shown) - expected) <= .5 * 10**-precision + 1e-9, (gate, text, expected)
        if screenshots:
            rig.screenshot(path=screenshots / f'{lab}-{width}.png')
        press(record)
        rows = page.locator('#practiceRows tr')
        expect(rows).to_have_count(1)
        readings = saved()['readings']
        assert len(readings) == 1
        values = readings[0]['values']
        for gate, expected in zip('AB', speeds):
            assert math.isclose(values[f'speed{gate}Ms'], expected, abs_tol=1e-8), values
        assert [values[k] for k in ('angleDeg', 'gateACm', 'gateBCm', 'diameterMm')] == [degrees, 25, 75, 32]
        for kind in ('csv','json'):
            with page.expect_download() as event:
                press(page.locator(f'[data-practice-action="{kind}"]'))
            raw = event.value.path().read_text(encoding='utf-8-sig')
            if kind == 'csv':
                table = list(csv.DictReader(raw.splitlines()))
                assert len(table) == 1 and float(table[0]['diameterMm (mm)']) == 32
                assert float(table[0]['speedAMs (m/s)']) == values['speedAMs']
            else:
                assert json.loads(raw)['runs'][-1]['readings'] == readings
        page.reload(wait_until='domcontentloaded')
        expect(rows).to_have_count(1, timeout=30000)
        expect(page.locator('[data-practice-action=backup]')).to_be_hidden()
        assert saved()['readings'] == readings
        check_width()
        assert not errors, errors
        print(f'PASS {lab} {width}px {mode} vA={speeds[0]:.4f} vB={speeds[1]:.4f} m/s + reload', flush=True)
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
