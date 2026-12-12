#!/usr/bin/env python3
"""Calibrate and use the sound intensity meter on the main experiment page."""

import argparse
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def check(browser,url,width):
    touch = width<600
    context = browser.new_context(viewport={'width':width,'height':900},has_touch=touch,is_mobile=touch,
                                  locale='vi-VN',accept_downloads=True)
    try:
        p = context.new_page()
        errors = []
        p.on('pageerror',lambda error: errors.append(str(error)))
        p.goto(url.rstrip('/')+'/#lab/sound_level',wait_until='domcontentloaded')
        shell = p.locator('#main > .lab-interactive[data-experiment=sound_level]')
        expect(shell.locator('#practiceApparatus')).to_be_visible(timeout=22000)
        shell.locator('[data-practice-view="2d"]').press('Enter')
        expect(shell.locator('#labSelect')).to_have_value('sound_level')
        mic = shell.locator('[data-spl-mic]')
        signal = shell.locator('[data-spl-signal]')
        status = shell.locator('#practiceStatus')
        record = shell.locator('[data-practice-action=record]')

        def press(action):
            shell.locator(f'[data-spl-action={action}]').press('Enter')

        def stored():
            return p.evaluate('JSON.parse(localStorage.getItem("quanh-practice-sound_level-v1"))')

        press('read')
        expect(status).to_contain_text('Lắp bộ phát')
        expect(record).to_be_disabled()
        press('mount-source')
        press('mount-mic')
        signal.select_option('reference')
        press('calibrate')
        expect(status).to_contain_text('Đưa micrô vào vùng đo')
        expect(record).to_be_disabled()

        mic.scroll_into_view_if_needed()
        box = mic.bounding_box()
        stage = shell.locator('.meter-stage').bounding_box()
        start = {'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}
        end = {'x':start['x'],'y':stage['y']+stage['height']/2}
        if touch:
            cdp = context.new_cdp_session(p)
            try:
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
                for step in range(1,10):
                    point = {k:start[k]+(end[k]-start[k])*step/9 for k in ('x','y')}
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
                cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            finally:
                cdp.detach()
        else:
            p.mouse.move(start['x'],start['y'])
            p.mouse.down()
            p.mouse.move(end['x'],end['y'],steps=10)
            p.mouse.up()
        expect(mic).to_have_attribute('aria-valuenow','0')
        mic.press('ArrowUp')
        expect(mic).to_have_attribute('aria-valuenow','-1')
        press('calibrate')
        signal.select_option('sample')
        expect(record).to_be_disabled()
        for turn,exponent,level in [(1,-12,0),(2,-6,60),(3,-5,70)]:
            dial = shell.locator('[data-spl-level]')
            dial.fill(str(exponent))
            dial.press('Tab')
            press('read')
            expect(record).to_be_enabled()
            record.press('Enter')
            expect(shell.locator('#practiceRows tr')).to_have_count(turn)
            row = stored()['runs'][0]['readings'][-1]['values']
            assert row['decibels']==level and row['micCm']==-1 and row['exponent']==exponent,row
        mic.press('End')
        expect(record).to_be_disabled()
        press('read')
        expect(status).to_contain_text('Đưa micrô vào vùng đo')
        session = stored()
        with p.expect_download() as downloaded:
            shell.locator('[data-practice-action=json]').click()
        assert json.loads(Path(downloaded.value.path()).read_text(encoding='utf-8'))==session
        with p.expect_download() as downloaded:
            shell.locator('[data-practice-action=csv]').click()
        assert 'decibels (dB)' in Path(downloaded.value.path()).read_text(encoding='utf-8-sig')
        p.reload(wait_until='domcontentloaded')
        expect(shell.locator('#practiceRows tr')).to_have_count(3)
        assert stored()==session and not errors, errors
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        print(f'PASS sound level {width}px: 0, 60 and 70 dB; alignment, CSV/JSON and reload',flush=True)
    finally:
        context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium)
        try:
            for width in (1280,390,320):
                check(browser,args.url,width)
        finally:
            browser.close()
