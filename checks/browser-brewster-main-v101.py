#!/usr/bin/env python3
"""Exercise the accessible 2D Brewster bench from its standard catalogue URL."""
import argparse
import csv
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def exercise(browser, url, width):
    touch = width < 600
    lang = 'en-US' if width==390 else 'vi-VN'
    ctx = browser.new_context(viewport={'width': width, 'height': 940}, has_touch=touch,
                              is_mobile=touch, locale=lang, accept_downloads=True)
    ctx.add_init_script(f"localStorage.setItem('quanh.locale.v1', '{lang}')")
    p = ctx.new_page()
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.goto(url.rstrip('/')+'/index.html#lab/brewster',wait_until='domcontentloaded')
    root = p.locator('#main > .lab-interactive[data-experiment=brewster]')
    stage = root.locator('.brewster-figure canvas')
    handle = root.locator('[data-brewster-meter]')
    hint = root.locator('[data-brewster-status]')
    report = root.locator('#practiceStatus')
    record = root.locator('[data-practice-action=record]')

    def act(tool):
        button = root.locator(f'[data-brewster-tool={tool}]')
        button.press('Enter') if touch else button.click()

    def setting(key,value):
        field = root.locator(f'[data-brewster-field={key}]')
        field.fill(str(value))
        field.press('Tab')
        assert math.isclose(float(field.input_value()),value,abs_tol=1e-10)

    def blocked(reason):
        expect(hint).to_have_attribute('data-brewster-status',reason)
        act('read')
        expect(report).to_have_attribute('data-error','true')
        expect(record).to_be_disabled()

    def stored():
        return p.evaluate("JSON.parse(localStorage.getItem('quanh-practice-brewster-v1'))")

    def save(count):
        act('read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(root.locator('#practiceRows tr')).to_have_count(count)
        return stored()['runs'][0]['readings'][-1]['values']

    def rotate(theory):
        handle.scroll_into_view_if_needed()
        face = stage.bounding_box()
        current = handle.bounding_box()
        start = {'x':current['x']+current['width']/2,'y':current['y']+current['height']/2}
        to = {'x':face['x']+face['width']*(280+125*math.sin(math.radians(theory)))/560,
              'y':face['y']+face['height']*(170-125*math.cos(math.radians(theory)))/340}
        if touch:
            session = ctx.new_cdp_session(p)
            session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for step in range(1,9):
                point = {axis:start[axis]+(to[axis]-start[axis])*step/8 for axis in ('x','y')}
                session.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
            session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            session.detach()
        else:
            p.mouse.move(start['x'],start['y'])
            p.mouse.down()
            p.mouse.move(to['x'],to['y'],steps=8)
            p.mouse.up()
        assert abs(float(handle.get_attribute('aria-valuenow'))-theory)<1.5

    try:
        root.locator('[data-practice-view="2d"]').press('Enter', timeout=22000)
        expect(stage).to_be_visible(timeout=22000)
        expect(root.locator('#labSelect')).to_have_value('brewster')
        expect(hint).to_contain_text('Mount the ray box' if lang=='en-US' else 'Gắn đèn tia')
        assert root.locator('a[href*="practice=1"], [data-practice-entry], #visual').count()==0
        blocked('laser')
        for tool in ['laser','meter','media']:
            act(tool)
        blocked('polarizer')
        act('p')
        act('power')
        act('zero')
        expect(report).to_have_attribute('data-error','true')
        act('power')
        act('zero')
        act('power')
        blocked('toward')
        rotate(45)
        setting('meter10',45)
        left=save(1)
        assert (left['incidentDeg'],left['reflectedPercent'],left['refractedDeg']) == (45,.847,28.13),left

        setting('source10',56.3)
        blocked('toward')
        setting('meter10',56)
        blocked('toward')
        handle.press('ArrowRight')
        minimum=save(2)
        assert (minimum['incidentDeg'],minimum['reflectedPercent'],minimum['refractedDeg'],minimum['sumDeg']) == (56.3,0,33.69,89.99),minimum
        act('s')
        perpendicular=save(3)
        assert (perpendicular['incidentDeg'],perpendicular['reflectedPercent'],perpendicular['pPolarized']) == (56.3,14.786,0),perpendicular

        act('p')
        setting('source10',63)
        setting('meter10',63)
        right=save(4)
        assert (right['incidentDeg'],right['reflectedPercent'],right['pPolarized']) == (63,.691,1),right
        setting('n1Hundredths',1.5)
        blocked('equal')
        setting('n2Hundredths',1)
        blocked('total')

        before=stored()
        p.reload(wait_until='domcontentloaded')
        expect(root.locator('#practiceRows tr')).to_have_count(4,timeout=22000)
        assert stored()==before and not errors,errors
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with p.expect_download() as item:
            root.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(item.value.path()).read_text(encoding='utf-8'))==before
        with p.expect_download() as item:
            root.locator('[data-practice-action=csv]').press('Enter')
        with Path(item.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            rows=list(csv.reader(stream))
        assert len(rows)==5 and 'reflectedPercent (%)' in rows[0]
        print(f'PASS Brewster at {width}px: p minima and s comparison, aligned drag, keyboard, reload and CSV/JSON',flush=True)
    finally:
        ctx.close()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,headless=True)
        try:
            for width in [1280,390,320]:
                exercise(browser,args.url,width)
        finally:
            browser.close()


if __name__=='__main__':
    main()
