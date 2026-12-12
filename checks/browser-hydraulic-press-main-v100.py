#!/usr/bin/env python3
"""Exercise the hydraulic press through the canonical lab URL in native Chrome."""
import argparse
import csv
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def drag_press(page, context, handle, amount, touch):
    handle.scroll_into_view_if_needed()
    bounds = handle.bounding_box()
    start = {'x': bounds['x'] + bounds['width'] / 2, 'y': bounds['y'] + bounds['height'] / 2}
    if not touch:
        page.mouse.move(start['x'], start['y'])
        page.mouse.down()
        page.mouse.move(start['x'], start['y'] + amount, steps=10)
        page.mouse.up()
        return
    cdp = context.new_cdp_session(page)
    try:
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [start]})
        for step in range(1, 11):
            point = {'x': start['x'], 'y': start['y'] + amount * step / 10}
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [point]})
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    finally:
        cdp.detach()


def check(browser, base, width):
    touch = width < 600
    context = browser.new_context(viewport={'width': width, 'height': 920}, has_touch=touch,
                                  is_mobile=touch, locale='vi-VN', accept_downloads=True)
    try:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base.rstrip('/') + '/index.html#lab/hydraulic_press', wait_until='domcontentloaded')
        shell = page.locator('#main > .lab-interactive[data-experiment=hydraulic_press]')
        shell.locator('[data-practice-view="2d"]').press('Enter', timeout=22000)
        expect(shell.locator('[data-press-stage]')).to_be_visible(timeout=22000)
        expect(shell.locator('#labSelect')).to_have_value('hydraulic_press')
        assert shell.locator('[data-practice-entry]').count() == 0
        record = shell.locator('[data-practice-action=record]')
        status = shell.locator('#practiceStatus')
        handle = shell.locator('[data-press-stroke]')

        def action(key):
            button = shell.locator(f'[data-press-action={key}]')
            if touch:
                button.press('Enter')
            else:
                button.click()

        def stored():
            return page.evaluate('JSON.parse(localStorage.getItem("quanh-practice-hydraulic_press-v1"))')

        def save(count):
            action('read')
            expect(record).to_be_enabled()
            record.press('Enter')
            expect(shell.locator('#practiceRows tr')).to_have_count(count)
            return stored()['runs'][0]['readings'][-1]['values']

        action('read')
        expect(status).to_contain_text('Lắp cả hai')
        expect(record).to_be_disabled()
        for key in ('input', 'output', 'fill'):
            action(key)
        handle.press('ArrowDown')
        expect(status).to_contain_text('Mở van')
        expect(handle).to_have_attribute('aria-valuenow', '0')
        action('valve')

        drag_press(page, context, handle, 45, touch)
        expect(handle).to_have_attribute('aria-valuenow', '45')
        action('read')
        expect(status).to_contain_text('Lắp cảm biến')
        expect(record).to_be_disabled()
        action('gauge')
        first = save(1)
        assert first == {'inputForceN': 10, 'outputForceN': 150, 'pressureKPa': 50, 'smallAreaCm2': 2,
                         'largeAreaCm2': 30, 'ratio': 15, 'inputStrokeMm': 45, 'outputStrokeMm': 3}, first

        action('valve')
        expect(status).to_contain_text('vạch 0')
        action('release')
        expect(record).to_be_disabled()
        area = shell.locator('[data-press-setting=large]')
        area.fill('60')
        area.press('Tab')
        handle.press('End')
        expect(handle).to_have_attribute('aria-valuenow', '90')
        second = save(2)
        assert (second['outputForceN'], second['pressureKPa'], second['outputStrokeMm']) == (300, 50, 3), second

        session = stored()
        page.reload(wait_until='domcontentloaded')
        expect(shell.locator('#practiceRows tr')).to_have_count(2, timeout=22000)
        assert stored() == session and not errors, errors
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8')) == session
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig', newline='') as stream:
            rows = list(csv.reader(stream))
        assert 'outputForceN (N)' in rows[0] and len(rows) == 3, rows
        print(f'PASS hydraulic press {width}px: direct route, handle, valve and gauge gates, 150/300 N, exports and reload', flush=True)
    finally:
        context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for width in (1280, 390, 320):
                check(browser, args.url, width)
        finally:
            browser.close()
