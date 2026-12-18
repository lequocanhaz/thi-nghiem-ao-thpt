#!/usr/bin/env python3
"""Check the redesigned banked-turn bench in 3D at desktop and touch widths."""
import argparse
import csv
import json
import math
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

def point(canvas, name):
    canvas.scroll_into_view_if_needed()
    return canvas.evaluate("""async (canvas, name) => {
      const asset = performance.getEntriesByType('resource').find(entry =>
        new URL(entry.name).pathname.endsWith('/l3/practice-three.js'));
      const {projectPracticeInstrument} = await import(asset.name);
      const tool = projectPracticeInstrument(canvas, name);
      return tool && {x: tool.x, y: tool.y};
    }""", name)

def tap(page, canvas, name, touch):
    p = point(canvas, name)
    assert p, name
    (page.touchscreen.tap if touch else page.mouse.click)(p['x'], p['y'])

def check(browser, base, width):
    touch = width < 600
    context = browser.new_context(viewport={'width': width, 'height': 920}, has_touch=touch,
                                  is_mobile=touch, locale='vi-VN', accept_downloads=True,
                                  reduced_motion='reduce')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    try:
        page.goto(base.rstrip('/') + '/index.html#lab/banked_turn', wait_until='commit', timeout=60000)
        shell = page.locator('#main > .lab-interactive[data-experiment=banked_turn]')
        canvas = shell.locator('[data-practice-canvas]')
        expect(canvas).to_be_visible(timeout=60000)
        assert page.evaluate('document.documentElement.scrollWidth') <= width + 1
        # The 3D bench must enforce track -> car -> accelerometer order.
        tap(page, canvas, 'orbit-track', touch)
        expect(shell.locator('[data-bank-step]')).to_have_text('Bước 2/5')
        tap(page, canvas, 'orbit-probe', touch)
        expect(shell.locator('[data-bank-step]')).to_have_text('Bước 2/5')
        tap(page, canvas, 'orbit-car', touch)
        tap(page, canvas, 'orbit-probe', touch)
        expect(shell.locator('[data-orbit-action=zero]')).to_be_visible()
        tap(page, canvas, 'orbit-zero', touch)
        expect(shell.locator('[data-bank-step]')).to_have_text('Bước 5/5')
        for factor, edge in [('.8','mép thấp'), ('1.2','mép cao')]:
            shell.locator(f'[data-bank-factor="{factor}"]').click()
            tap(page, canvas, 'orbit-start', touch)
            expect(shell.locator('[data-bank-hint]')).to_contain_text(edge, timeout=11000)
            expect(shell.locator('[data-practice-action=record]')).to_be_disabled()
        shell.locator('[data-bank-factor="1"]').click()
        assert float(shell.locator('[data-orbit-setting=trial]').input_value()) == 13.035
        for key, value in [('radius', 30), ('angle', 30), ('trial', 13.035)]:
            field = shell.locator(f'[data-orbit-setting={key}]')
            field.fill(str(value)); field.press('Tab')
            assert abs(float(field.input_value()) - value) < 1e-9
        tap(page, canvas, 'orbit-start', touch)
        record = shell.locator('[data-practice-action=record]')
        expect(record).to_be_enabled(timeout=8000)
        record.press('Enter')
        expect(shell.locator('#practiceRows tr')).to_have_count(1)
        values = page.evaluate("lab => JSON.parse(localStorage.getItem('quanh-practice-' + lab + '-v1')).runs[0].readings[0].values", 'banked_turn')
        expected = math.sqrt(30 * 9.81 * math.tan(math.radians(30)))
        assert abs(values['speed'] - expected) < 1e-6 and abs(values['latAccel']) < .001, values
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=json]').press('Enter')
        payload = json.loads(Path(exported.value.path()).read_text(encoding='utf-8'))
        assert payload['runs'][0]['readings'][0]['values'] == values
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            header, data = list(csv.reader(stream))
        assert data[0] == 'banked_turn'
        assert {key.split(' ')[0]:float(n) for key,n in zip(header[3:],data[3:])} == values
        page.reload(wait_until='commit', timeout=60000)
        expect(page.locator('#practiceRows tr')).to_have_count(1, timeout=60000)
        assert not errors, errors
        print(f'PASS banked_turn 3D {width}px: ordered assembly, angle readout, no-slip measurement, export and reload', flush=True)
    finally:
        context.close()

if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium,
                                             args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            for viewport in (1366, 390, 320):
                check(browser, args.url, viewport)
        finally:
            browser.close()
