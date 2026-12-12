#!/usr/bin/env python3
"""Balance both liquid columns and read at a common reference on the original route."""
import argparse
import csv
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def lower_ruler(page, context, ruler, pixels, touch):
    ruler.scroll_into_view_if_needed()
    box = ruler.bounding_box()
    x = box['x'] + box['width'] / 2
    y = box['y'] + box['height'] / 2
    if not touch:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x, y + pixels, steps=10)
        page.mouse.up()
        return
    cdp = context.new_cdp_session(page)
    try:
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        for step in range(1, 11):
            point = {'x': x, 'y': y + pixels * step / 10}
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
        page.goto(base.rstrip('/') + '/index.html#lab/communicating', wait_until='domcontentloaded')
        shell = page.locator('#main > .lab-interactive[data-experiment=communicating]')
        shell.locator('[data-practice-view="2d"]').press('Enter', timeout=22000)
        expect(shell.locator('[data-vessels-stage]')).to_be_visible(timeout=22000)
        expect(shell.locator('#labSelect')).to_have_value('communicating')
        assert shell.locator('[data-practice-entry]').count() == 0
        record = shell.locator('[data-practice-action=record]')
        status = shell.locator('#practiceStatus')
        feedback = shell.locator('.vessels-feedback')
        ruler = shell.locator('[data-vessels-ruler]')

        def action(key):
            button = shell.locator(f'[data-vessels-action={key}]')
            if touch:
                button.press('Enter')
            else:
                button.click()

        def stored():
            return page.evaluate('JSON.parse(localStorage.getItem("quanh-practice-communicating-v1"))')

        def save(count):
            action('read')
            expect(record).to_be_enabled()
            record.press('Enter')
            expect(shell.locator('#practiceRows tr')).to_have_count(count)
            return stored()['runs'][0]['readings'][-1]['values']

        action('read')
        expect(status).to_contain_text('Đặt bình')
        expect(record).to_be_disabled()
        action('fit')
        action('left')
        action('valve')
        expect(status).to_contain_text('cả hai')
        action('right')
        action('valve')
        expect(feedback).to_have_attribute('data-condition', 'wait')
        expect(record).to_be_disabled()
        expect(feedback).to_have_attribute('data-condition', 'ruler')
        action('read')
        expect(status).to_contain_text('Lắp thước')
        action('ruler')
        action('read')
        expect(status).to_contain_text('vạch 0')
        expect(record).to_be_disabled()
        lower_ruler(page, context, ruler, 32, touch)
        expect(ruler).to_have_attribute('aria-valuenow', '0')
        first = save(1)
        assert (first['leftHeightM'], first['rightHeightM'], first['gaugeLeftKPa'], first['gaugeRightKPa']) == (
            .5, .4, 3.924, 3.924), first

        action('reset')
        expect(record).to_be_disabled()
        density = shell.locator('[data-vessels-setting=density2]')
        density.fill('1600')
        density.press('Tab')
        for key in ('left', 'right', 'ruler', 'valve'):
            action(key)
        ruler.press('Home')
        ruler.press('PageUp')
        ruler.press('PageUp')
        expect(ruler).to_have_attribute('aria-valuenow', '0')
        expect(feedback).to_have_attribute('data-condition', 'ready')
        second = save(2)
        assert (second['leftHeightM'], second['rightHeightM'], second['gaugeLeftKPa'], second['gaugeRightKPa']) == (
            .6, .3, 4.7088, 4.7088), second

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
        assert 'gaugeLeftKPa (kPa)' in rows[0] and 'gaugeRightKPa (kPa)' in rows[0] and len(rows) == 3, rows
        print(f'PASS communicating {width}px: direct route, fill and settling gates, ruler drag and keyboard, CSV/JSON and reload', flush=True)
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
