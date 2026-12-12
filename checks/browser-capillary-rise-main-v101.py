#!/usr/bin/env python3
"""Measure a rising and depressed meniscus on the primary capillary lesson URL."""
import argparse
import csv
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def move_by_ticks(page, context, stage, handle, ticks, touch):
    stage.scroll_into_view_if_needed()
    box = handle.bounding_box()
    x = box['x'] + box['width']/2
    y = box['y'] + box['height']/2
    dy = -ticks*stage.bounding_box()['height']*.0075
    assert handle.evaluate('(node,{x,y}) => node.contains(document.elementFromPoint(x,y))',{'x':x,'y':y})
    if not touch:
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x,y+dy,steps=12)
        page.mouse.up()
        return
    cdp = context.new_cdp_session(page)
    try:
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        for step in range(1,13):
            cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':x,'y':y+dy*step/12}]})
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    finally:
        cdp.detach()


def check(browser, base, width):
    touch = width < 600
    context = browser.new_context(viewport={'width':width,'height':920},has_touch=touch,is_mobile=touch,
                                  locale='vi-VN',accept_downloads=True)
    try:
        page = context.new_page()
        errors = []
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(base.rstrip('/')+'/index.html#lab/capillary_rise',wait_until='domcontentloaded')
        shell = page.locator('#main > .lab-interactive[data-experiment=capillary_rise]')
        stage = shell.locator('[data-rise-stage]')
        expect(stage).to_be_attached(timeout=22000)
        plan_view = shell.locator('[data-practice-view="2d"]')
        if plan_view.count():
            plan_view.press('Enter')
        expect(stage).to_be_visible(timeout=22000)
        expect(shell.locator('#labSelect')).to_have_value('capillary_rise')
        assert shell.locator("[data-practice-entry], a[href*='practice=1'], a[href*='view=model']").count()==0
        record = shell.locator('[data-practice-action=record]')
        status = shell.locator('#practiceStatus')
        phase = shell.locator('[data-rise-status]')
        zero = shell.locator('[data-rise-handle=zero]')
        cursor = shell.locator('[data-rise-handle=cursor]')

        def stored():
            return page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-capillary_rise-v1'))")

        def action(name):
            control = shell.locator(f'[data-rise-action={name}]')
            if touch:
                control.press('Enter')
            else:
                control.click()

        def setting(name,value):
            field = shell.locator(f'[data-rise-setting={name}]')
            field.fill(value)
            field.press('Tab')

        def save(count):
            action('read')
            expect(record).to_be_enabled()
            record.press('Enter')
            expect(shell.locator('#practiceRows tr')).to_have_count(count)
            return stored()['runs'][0]['readings'][-1]['values']

        action('read')
        expect(status).to_contain_text('Lắp ống')
        expect(record).to_be_disabled()
        action('fit')
        action('dip')
        expect(status).to_contain_text('Rót chất lỏng')
        action('fill')
        action('ruler')
        action('dip')
        expect(phase).to_have_attribute('data-condition','wait')
        expect(record).to_be_disabled()
        expect(phase).to_have_attribute('data-condition','zero',timeout=2700)
        action('read')
        expect(status).to_contain_text('Đưa vạch 0')
        move_by_ticks(page,context,stage,zero,-8,touch)
        expect(zero).to_have_attribute('aria-valuenow','0')
        action('read')
        expect(status).to_contain_text('Dịch con trỏ')
        move_by_ticks(page,context,stage,cursor,25,touch)
        expect(cursor).to_have_attribute('aria-valuenow','25')
        first = save(1)
        expected = 2*.072*math.cos(math.pi/6)/(1000*9.81*.0005)*1000
        assert first['measuredHeightMm']==25 and math.isclose(first['predictedHeightMm'],expected,abs_tol=5.1e-6),first

        setting('angle','120')
        expect(status).to_contain_text('Nhấc ống')
        assert stored()['runs'][0]['state']['angle']==30
        action('dip')
        setting('angle','120')
        expect(record).to_be_disabled()
        action('dip')
        expect(phase).to_have_attribute('data-condition','cursor',timeout=2700)
        for _ in range(8):
            cursor.press('PageDown')
        expect(cursor).to_have_attribute('aria-valuenow','-15')
        second = save(2)
        assert second['measuredHeightMm']==-15 and math.isclose(second['laplacePa'],-144,abs_tol=5.1e-6),second

        action('dip')
        setting('radius','0.10')
        setting('angle','0')
        setting('tension','0.4')
        action('fill')
        action('dip')
        expect(phase).to_have_attribute('data-condition','range',timeout=2700)
        action('read')
        expect(status).to_contain_text('ngoài tầm')
        expect(record).to_be_disabled()
        shell.locator('[data-rise-range]').select_option('2')
        zero.press('Home')
        zero.press('PageUp')
        zero.press('PageUp')
        cursor.press('End')
        cursor.press('ArrowDown')
        cursor.press('ArrowDown')
        expect(cursor).to_have_attribute('aria-valuenow','816')
        third = save(3)
        assert third['measuredHeightMm']==816 and third['scaleDivisionMm']==17,third
        session = stored()
        page.reload(wait_until='domcontentloaded')
        expect(shell.locator('#practiceRows tr')).to_have_count(3,timeout=22000)
        assert session==stored() and not errors,errors
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8'))==session
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            rows = list(csv.reader(stream))
        assert len(rows)==4 and 'measuredHeightMm (mm)' in rows[0],rows
        print(f'PASS capillary_rise {width}px: primary route, settling, zero, sighting, signed and out-of-range readings, export and reload',flush=True)
    finally:
        context.close()


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                check(browser,args.url,width)
        finally:
            browser.close()
