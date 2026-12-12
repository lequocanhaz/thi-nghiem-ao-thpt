#!/usr/bin/env python3
"""Use the optical and acoustic point-source benches on their primary URLs."""
import argparse
import csv
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def check(browser, base, lab, width):
    touch = width < 600
    context = browser.new_context(viewport={'width':width,'height':900}, has_touch=touch,
                                  is_mobile=touch, locale='vi-VN', accept_downloads=True)
    try:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(base.rstrip('/')+'/#lab/'+lab, wait_until='domcontentloaded')
        shell = page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
        expect(shell.locator('.point-source-bench')).to_be_visible(timeout=22000)
        shell.locator('[data-practice-view="2d"]').press('Enter',timeout=22000)
        expect(shell.locator('#labSelect')).to_have_value(lab)
        assert shell.locator("[data-practice-entry], a[href*='practice=1'], a[href*='view=model']").count()==0
        status = shell.locator('#practiceStatus')
        record = shell.locator('[data-practice-action=record]')
        receiver = shell.locator('[data-point-source-handle]')
        optical = lab == 'inverse_square_light'

        def action(name):
            button = shell.locator(f'[data-point-source-action={name}]')
            if touch:
                button.press('Enter')
            else:
                button.click()

        def stored():
            return page.evaluate(
                "(id) => JSON.parse(localStorage.getItem('quanh-practice-' + id + '-v1'))",lab)

        def save(count):
            action('read')
            expect(record).to_be_enabled()
            record.press('Enter')
            expect(shell.locator('#practiceRows tr')).to_have_count(count)
            return stored()['runs'][0]['readings'][-1]['values']

        action('read')
        expect(status).to_contain_text('Lắp nguồn và đầu thu')
        expect(record).to_be_disabled()
        action('source')
        action('detector')
        action('power')
        action('zero')
        expect(status).to_contain_text('Tắt nguồn')
        action('power')
        action('zero')
        action('power')
        action('read')
        expect(status).to_contain_text('quang kế' if optical else 'nắp chắn')
        expect(record).to_be_disabled()
        action('receiver')
        first = save(1)
        first_distance, step, maximum = (2,.01,5) if optical else (5,.05,20)
        key = 'illuminanceLx' if optical else 'intensityMicroWm2'
        test_value = 25 if optical else .01/(4*math.pi*25)*1e6
        assert first['distanceM']==first_distance and abs(first[key]-test_value)<.0001,first

        receiver.scroll_into_view_if_needed()
        box = receiver.bounding_box()
        track = shell.locator('[data-point-source-track]').bounding_box()
        start = {'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}
        minimum = .05 if optical else .1
        end = {'x':track['x']+track['width']*(2*first_distance-minimum)/(maximum-minimum),'y':start['y']}
        if touch:
            cdp = context.new_cdp_session(page)
            try:
                cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[start]})
                for i in range(1,10):
                    point = {axis:start[axis]+(end[axis]-start[axis])*i/9 for axis in ('x','y')}
                    cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[point]})
                cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
            finally:
                cdp.detach()
        else:
            page.mouse.move(start['x'],start['y'])
            page.mouse.down()
            page.mouse.move(end['x'],end['y'],steps=10)
            page.mouse.up()
        expect(record).to_be_disabled()
        goal = round(2*first_distance/step)
        current = round(float(receiver.get_attribute('aria-valuenow'))/step)
        offset = goal-current
        assert abs(offset)<=4, (goal,current)
        for _ in range(abs(offset)):
            receiver.press('ArrowRight' if offset>0 else 'ArrowLeft')
        second = save(2)
        assert second['distanceM']==2*first_distance and abs(second[key]-first[key]/4)<.0001,second
        if not optical:
            assert abs(first['levelDb']-second['levelDb']-10*math.log10(4))<.0001

        receiver.press('Home')
        nearest = save(3)
        assert nearest['distanceM']==minimum and nearest[key]>first[key], nearest
        action('receiver')
        expect(record).to_be_disabled()
        previous = stored()
        page.reload(wait_until='domcontentloaded')
        expect(shell.locator('#practiceRows tr')).to_have_count(3,timeout=22000)
        expect(record).to_be_disabled()
        assert previous==stored() and not errors, errors
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8'))==previous
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            rows = list(csv.reader(stream))
        assert len(rows)==4 and 'distanceM (m)' in rows[0]
        print(f'PASS {lab} {width}px: rotated/uncovered detector, inverse square, boundary, CSV/JSON and reload',flush=True)
    finally:
        context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for lab in ('inverse_square_light','intensity_distance'):
                for width in (1280,390,320):
                    check(browser,args.url,lab,width)
        finally:
            browser.close()
