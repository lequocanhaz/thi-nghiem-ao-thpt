#!/usr/bin/env python3
"""Wire and heat water in the main Joule experiment."""
import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def check(browser,base,width):
    touch = width < 600
    context = browser.new_context(viewport={'width':width,'height':900},has_touch=touch,
                                  is_mobile=touch,locale='vi-VN',accept_downloads=True)
    try:
        page = context.new_page()
        errors = []
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(base.rstrip('/')+'/index.html#lab/joule',wait_until='domcontentloaded')
        shell = page.locator('#main > .lab-interactive[data-experiment=joule]')
        expect(shell.locator('.joule-bench')).to_be_visible(timeout=22000)
        shell.locator('[data-practice-view=2d]').press('Enter')
        expect(shell.locator('#labSelect')).to_have_value('joule')
        record = shell.locator('[data-practice-action=record]')
        status = shell.locator('#practiceStatus')

        def activate(selector):
            button = shell.locator(selector)
            if touch:
                button.press('Enter')
            else:
                button.click()

        def action(name):
            activate(f'[data-joule-action={name}]')

        def wire(clip,post):
            activate(f'[data-joule-lead={clip}]')
            activate(f'[data-joule-post={post}]')

        def stored():
            return page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-joule-v1'))")

        def read(count):
            action('read')
            expect(record).to_be_enabled()
            record.press('Enter')
            expect(shell.locator('#practiceRows tr')).to_have_count(count)
            return stored()['runs'][0]['readings'][-1]['values']

        action('read')
        expect(status).to_contain_text('Rót nước')
        action('water')
        action('heater')
        action('power')
        expect(status).to_contain_text('Mạch đang hở')
        wire('plus','A')
        wire('minus','A')
        action('power')
        expect(status).to_contain_text('cùng cọc')
        wire('minus','B')
        action('read')
        expect(status).to_contain_text('Hạ đầu nhiệt kế')
        expect(record).to_be_disabled()

        probe = shell.locator('[data-joule-probe]')
        probe.evaluate("element=>element.scrollIntoView({block:'center',behavior:'instant'})")
        box = probe.bounding_box()
        start = {'x':box['x']+box['width']-10,'y':box['y']+box['height']/2}
        end = {'x':box['x']+box['width']*.10,'y':start['y']}
        if touch:
            cdp = context.new_cdp_session(page)
            try:
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
                for step in range(1,11):
                    p = {axis:start[axis]+(end[axis]-start[axis])*step/10 for axis in ('x','y')}
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[p]})
                cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            finally:
                cdp.detach()
        else:
            page.mouse.move(start['x'],start['y'])
            page.mouse.down()
            page.mouse.move(end['x'],end['y'],steps=10)
            page.mouse.up()
        assert 2<=int(probe.input_value())<20,probe.input_value()
        baseline = read(1)
        assert (baseline['temperatureC'],baseline['heatJ'],baseline['currentA'],baseline['powerW'])==(20,0,0,0),baseline
        action('power')
        activate('[data-joule-time-step="10"]')
        first = read(2)
        assert (first['seconds'],first['temperatureC'],first['heatJ'],first['currentA'])==(10,20.0861,36,.6),first
        activate('[data-joule-time-step="10"]')
        second = read(3)
        assert (second['seconds'],second['temperatureC'],second['heatJ'])==(20,20.1722,72),second
        activate('[data-joule-time-step="0.5"]')
        action('power')
        switched_off = read(4)
        assert (switched_off['seconds'],switched_off['heatJ'],switched_off['currentA'],switched_off['powerW'])==(20.5,73.8,0,0),switched_off
        probe.press('End')
        action('read')
        expect(status).to_contain_text('Hạ đầu nhiệt kế')
        expect(record).to_be_disabled()
        setting = shell.locator('[data-joule-setting=voltageHalf]')
        setting.fill('9')
        setting.press('Tab')
        expect(status).to_contain_text('Thay nước')
        expect(setting).to_have_value('6')

        before = stored()
        page.reload(wait_until='domcontentloaded')
        expect(shell.locator('#practiceRows tr')).to_have_count(4,timeout=22000)
        assert before==stored() and not errors, errors
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8'))==before
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            data=list(csv.reader(stream))
        assert len(data)==5 and 'temperatureC (°C)' in data[0]
        print(f'PASS joule {width}px: wires, immersion, 10/20 s heating, dry probe, data exports and reload',flush=True)
    finally:
        context.close()


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    args=parser.parse_args()
    with sync_playwright() as tool:
        browser=tool.chromium.launch(executable_path=args.chromium)
        try:
            for width in (1280,390,320):
                check(browser,args.url,width)
        finally:
            browser.close()
