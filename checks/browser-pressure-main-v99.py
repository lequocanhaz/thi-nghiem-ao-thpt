#!/usr/bin/env python3
"""Use the depth pressure apparatus on its primary experiment page."""
import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def check(browser, base, width):
    touch = width < 600
    context = browser.new_context(viewport={'width': width, 'height': 920}, has_touch=touch,
                                  is_mobile=touch, locale='vi-VN', accept_downloads=True)
    try:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base.rstrip('/') + '/#lab/pressure', wait_until='domcontentloaded')
        shell = page.locator('#main > .lab-interactive[data-experiment=pressure]')
        shell.locator('[data-practice-view="2d"]').press('Enter', timeout=22000)
        stage = shell.locator('[data-pressure-stage]')
        expect(stage).to_be_visible(timeout=22000)
        expect(shell.locator('#labSelect')).to_have_value('pressure')
        record = shell.locator('[data-practice-action=record]')
        status = shell.locator('#practiceStatus')
        probe = shell.locator('[data-pressure-probe]')

        def action(name):
            button = shell.locator(f'[data-pressure-action={name}]')
            if touch:
                button.press('Enter')
            else:
                button.click()

        def stored():
            return page.evaluate('JSON.parse(localStorage.getItem("quanh-practice-pressure-v1"))')

        def save(count):
            action('read')
            expect(record).to_be_enabled()
            record.press('Enter')
            expect(shell.locator('#practiceRows tr')).to_have_count(count)
            return stored()['runs'][0]['readings'][-1]['values']

        action('read')
        expect(status).to_contain_text('Đặt bể')
        expect(record).to_be_disabled()
        for name in ('vessel','probe','fill'):
            action(name)
        action('zero')
        expect(status).to_contain_text('đúng mặt thoáng')
        expect(record).to_be_disabled()
        probe.press('PageDown')
        expect(probe).to_have_attribute('aria-valuenow','0')
        action('zero')
        at_surface = save(1)
        assert at_surface['gaugeKPa'] == 0 and at_surface['pressureKPa'] == 101.3, at_surface

        probe.scroll_into_view_if_needed()
        start_box = probe.bounding_box()
        rail = shell.locator('[data-pressure-rail]').bounding_box()
        start = {'x': start_box['x'] + start_box['width']/2, 'y': start_box['y'] + start_box['height']/2}
        end = {'x': start['x'], 'y': rail['y'] + rail['height']/2}
        if touch:
            cdp = context.new_cdp_session(page)
            try:
                cdp.send('Input.dispatchTouchEvent', {'type':'touchStart', 'touchPoints':[start]})
                for i in range(1,10):
                    point = {axis:start[axis] + (end[axis] - start[axis])*i/9 for axis in ('x','y')}
                    cdp.send('Input.dispatchTouchEvent', {'type':'touchMove', 'touchPoints':[point]})
                cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]})
            finally:
                cdp.detach()
        else:
            page.mouse.move(start['x'],start['y'])
            page.mouse.down()
            page.mouse.move(end['x'],end['y'],steps=10)
            page.mouse.up()
        expect(probe).to_have_attribute('aria-valuenow','2')
        middle = save(2)
        assert (middle['gaugeKPa'],middle['pressureKPa']) == (19.62,120.92), middle

        probe.press('End')
        deepest = save(3)
        assert (deepest['depthM'],deepest['gaugeKPa'],deepest['pressureKPa']) == (5,49.05,150.35), deepest
        probe.press('Home')
        action('read')
        expect(status).to_contain_text('trên mặt thoáng')
        expect(record).to_be_disabled()
        shell.locator('[data-pressure-setting=density]').select_option('1200')
        action('read')
        expect(status).to_contain_text('Đổ chất lỏng')
        action('fill')
        probe.press('PageDown')
        action('zero')
        probe.press('PageDown')
        probe.press('PageDown')
        brine = save(4)
        assert (brine['densityKgM3'],brine['depthM'],brine['gaugeKPa']) == (1200,2,23.54), brine

        session = stored()
        page.reload(wait_until='domcontentloaded')
        expect(shell.locator('#practiceRows tr')).to_have_count(4, timeout=22000)
        assert stored() == session and not errors, errors
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8')) == session
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            rows = list(csv.reader(stream))
        assert 'gaugeKPa (kPa)' in rows[0] and len(rows)==5, rows
        print(f'PASS pressure {width}px: probe drag, dry and zero gates, different liquids, exports and reload',flush=True)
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
            for width in (1280,390,320):
                check(browser,args.url,width)
        finally:
            browser.close()
