#!/usr/bin/env python3
"""Observe terminal voltage with an open and loaded real DC source."""
import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def check(browser,base,width):
    touch=width<600
    context=browser.new_context(viewport={'width':width,'height':900},has_touch=touch,
                                is_mobile=touch,locale='vi-VN',accept_downloads=True)
    try:
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda problem: errors.append(str(problem)))
        page.goto(base.rstrip('/')+'/index.html#lab/internalresistance',wait_until='domcontentloaded')
        shell=page.locator('#main > .lab-interactive[data-experiment=internalresistance]')
        expect(shell.locator('.real-source-bench')).to_be_visible(timeout=22000)
        shell.locator('[data-practice-view=2d]').press('Enter')
        expect(shell.locator('#labSelect')).to_have_value('internalresistance')
        record=shell.locator('[data-practice-action=record]')
        status=shell.locator('#practiceStatus')

        def press(name,key):
            button=shell.locator(f'[data-real-source-{name}={key}]')
            if touch:
                button.tap()
            else:
                button.click()

        def action(key):
            press('action',key)

        def clip(probe,post):
            press('probe',probe)
            press('post',post)

        def stored():
            return page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-internalresistance-v1'))")

        def read(count):
            action('read')
            expect(record).to_be_enabled()
            record.press('Enter')
            expect(shell.locator('#practiceRows tr')).to_have_count(count)
            return stored()['runs'][0]['readings'][-1]['values']

        action('read')
        expect(status).to_contain_text('Lắp bộ nguồn')
        action('source')
        action('switch')
        expect(status).to_contain_text('Lắp tải ngoài')
        clip('positive','pos')
        clip('negative','pos')
        action('read')
        expect(status).to_contain_text('cùng một cọc')
        expect(record).to_be_disabled()
        clip('negative','neg')
        open_circuit=read(1)
        assert (open_circuit['currentA'],open_circuit['terminalV'],open_circuit['closed'])==(0,6,0),open_circuit
        action('load')
        action('switch')
        closed=read(2)
        assert (closed['currentA'],closed['terminalV'],closed['loadW'],closed['lostW'])==(1,5,5,1),closed
        clip('negative','r1')
        action('read')
        expect(status).to_contain_text('hai cực nguồn')
        expect(record).to_be_disabled()
        clip('negative','neg')
        load=shell.locator('[data-real-source-knob=loadOhm]')
        load.fill('2')
        load.press('Tab')
        high_current=read(3)
        assert (high_current['currentA'],high_current['terminalV'],high_current['loadW'],high_current['lostW'])==(2,4,8,4),high_current
        assert (open_circuit['terminalV']-high_current['terminalV'])/high_current['currentA']==1
        load.fill('0.02')
        load.press('Tab')
        boundary=read(4)
        assert boundary['loadOhm']==.02 and abs(boundary['currentA']-6/1.02)<.000001,boundary

        before=stored()
        page.reload(wait_until='domcontentloaded')
        expect(shell.locator('#practiceRows tr')).to_have_count(4,timeout=22000)
        assert before==stored() and not errors,errors
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8'))==before
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            rows=list(csv.reader(stream))
        assert len(rows)==5 and 'terminalV (V)' in rows[0],rows
        print(f'PASS internal resistance {width}px: opened and loaded, wrong probes, voltage sag, boundary, reload and exports',flush=True)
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
