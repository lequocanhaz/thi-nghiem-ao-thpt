#!/usr/bin/env python3
"""Operate the Atwood machine on its canonical lesson page."""
import argparse
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect, sync_playwright

Base=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']


def check(b):
    record=b.page.locator('[data-practice-action=record]')
    state=b.page.locator('#practiceStatus')
    b.click('atwood-release')
    expect(state).to_contain_text('hai quả cân')
    expect(record).to_be_disabled()
    b.drag('atwood-mass-left',b.projected('atwood-hook-left'))
    b.click('atwood-mass-right')
    assert b.state()['left'] and b.state()['right'],b.state()
    b.click('atwood-release')
    expect(state).to_contain_text('đi xuống')
    start=b.projected('atwood-gate')
    b.drag('atwood-gate',{'x':start['x']+b.canvas.bounding_box()['width']*.19,'y':start['y']})
    assert b.state()['gate']=='right',b.state()
    b.click('atwood-release')
    expect(state).to_contain_text('Đặt lại mốc')

    def set_field(key,value):
        field=b.apparatus.locator(key)
        field.fill(str(value)); field.press('Tab')

    def save(count):
        b.click('atwood-timer')
        b.click('atwood-release')
        expect(record).to_be_enabled(timeout=9000)
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(count)
        return b.stored()['runs'][0]['readings'][-1]['values']

    set_field('[data-atwood-distance]',40)
    first=save(1)
    assert (first['acceleration'],first['timeS'],first['tensionN'])==(1.962,.6386,11.772), first
    set_field('[data-atwood-mass=m2]',1)
    b.click('atwood-release')
    expect(state).to_contain_text('cân bằng')
    expect(record).to_be_disabled()
    set_field('[data-atwood-mass=m1]',1.5)
    b.apparatus.locator('[data-atwood-side]').press('Home')
    set_field('[data-atwood-distance]',10)
    second=save(2)
    assert (second['acceleration'],second['distanceM'],second['timeS'])==(-1.962,.1,.3193), second
    b.verify_notebook(2)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            for width in (1280,390,320):
                b=Base(browser,args.url,'atwood',width)
                try:
                    check(b)
                    if args.screenshots:
                        b.apparatus.locator('.practice-three-stage').screenshot(path=args.screenshots/f'atwood-main-3d-v104-{width}.png')
                    print(f'PASS Atwood {width}px release, wrong side, balance, boundary, repeat and notebook',flush=True)
                finally:
                    b.context.close()
        finally:
            browser.close()
