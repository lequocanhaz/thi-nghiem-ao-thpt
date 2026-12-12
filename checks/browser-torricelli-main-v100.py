#!/usr/bin/env python3
"""Catch and measure the Torricelli jet on the original experiment URL."""
import argparse
import csv
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def move_cup(page, context, handle, target, touch):
    handle.scroll_into_view_if_needed()
    box = handle.bounding_box()
    stage = page.locator('[data-jet-stage]').bounding_box()
    x = box['x'] + box['width'] / 2
    y = box['y'] + box['height'] / 2
    delta = (target - float(handle.get_attribute('aria-valuenow'))) / 5.5 * stage['width'] * 400 / 540
    if not touch:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(x + delta, y, steps=10)
        page.mouse.up()
        return
    cdp = context.new_cdp_session(page)
    try:
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        for step in range(1, 11):
            point = {'x': x + delta * step / 10, 'y': y}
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
        page.goto(base.rstrip('/') + '/index.html#lab/torricelli', wait_until='domcontentloaded')
        shell = page.locator('#main > .lab-interactive[data-experiment=torricelli]')
        shell.locator('[data-practice-view="2d"]').press('Enter',timeout=22000)
        expect(shell.locator('[data-jet-stage]')).to_be_visible(timeout=22000)
        expect(shell.locator('#labSelect')).to_have_value('torricelli')
        assert shell.locator('[data-practice-entry]').count() == 0
        record = shell.locator('[data-practice-action=record]')
        status = shell.locator('#practiceStatus')
        handle = shell.locator('[data-jet-handle]')

        def action(key):
            button = shell.locator(f'[data-jet-action={key}]')
            if touch:
                button.press('Enter')
            else:
                button.click()

        def setting(key, value):
            field = shell.locator(f'[data-jet-setting={key}]')
            field.fill(value)
            field.press('Tab')

        def stored():
            return page.evaluate('JSON.parse(localStorage.getItem("quanh-practice-torricelli-v1"))')

        def save(count):
            action('collect')
            expect(record).to_be_disabled()
            expect(record).to_be_enabled(timeout=3500)
            record.press('Enter')
            expect(shell.locator('#practiceRows tr')).to_have_count(count)
            return stored()['runs'][0]['readings'][-1]['values']

        action('collect')
        expect(status).to_contain_text('Lắp đầu phun')
        expect(record).to_be_disabled()
        for key in ('nozzle', 'fill', 'valve', 'cup'):
            action(key)
        action('collect')
        expect(status).to_contain_text('Dịch cốc')
        expect(record).to_be_disabled()
        move_cup(page, context, handle, 1.4, touch)
        expect(handle).to_have_attribute('aria-valuenow', '1.4')
        first = save(1)
        assert (first['speedMS'], first['flowLS'], first['collectedMl']) == (4.4294, .221472, 221.472), first

        setting('area', '1')
        expect(record).to_be_disabled()
        second = save(2)
        assert (second['speedMS'], second['flowLS']) == (4.4294, .442945), second

        setting('height', '4')
        action('collect')
        expect(status).to_contain_text('Dịch cốc')
        expect(record).to_be_disabled()
        for _ in range(3):
            handle.press('PageUp')
        expect(handle).to_have_attribute('aria-valuenow', '2.9')
        third = save(3)
        assert (third['speedMS'], third['flowLS']) == (8.8589, .885889), third

        session = stored()
        page.reload(wait_until='domcontentloaded')
        expect(shell.locator('#practiceRows tr')).to_have_count(3, timeout=22000)
        assert stored() == session and not errors, errors
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8')) == session
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig', newline='') as stream:
            rows = list(csv.reader(stream))
        assert 'flowLS (L/s)' in rows[0] and len(rows) == 4, rows
        print(f'PASS Torricelli {width}px: direct route, cup drag and keyboard, alignment and time gates, exports and reload', flush=True)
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
