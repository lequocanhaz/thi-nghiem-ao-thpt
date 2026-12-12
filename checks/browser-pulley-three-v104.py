#!/usr/bin/env python3
"""Operate the pulley tackle and record comparable lifts on its canonical page."""
import argparse
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect, sync_playwright

Base=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']


def check(b):
    record=b.page.locator('[data-practice-action=record]')
    status=b.page.locator('#practiceStatus')
    b.click('pulley-read')
    expect(status).to_contain_text('Móc tải')
    b.click('pulley-load')
    b.click('pulley-read')
    expect(status).to_contain_text('số nhánh')
    expect(record).to_be_disabled()
    b.click('pulley-branches-2')
    start=b.projected('pulley-pull')
    b.drag('pulley-pull',{'x':start['x'],'y':start['y']+b.canvas.bounding_box()['height']*.095})
    assert b.state()['ropeCm']>0,b.state()
    b.click('pulley-branches-4')
    expect(status).to_contain_text('Hạ tải hết')
    assert b.state()['branches']==2
    field=b.apparatus.locator('[data-pulley-length]')

    def set_length(value):
        field.fill(str(value)); field.press('Tab')

    set_length(100)
    first=sample(b,record,1)
    assert (first['forceN'],first['liftM'],first['workJ'])==(4.905,.5,4.905),first
    set_length(0)
    b.click('pulley-branches-4')
    set_length(200)
    same=sample(b,record,2)
    assert (same['forceN'],same['ropeM'],same['liftM'],same['workJ'])==(2.4525,2,.5,4.905),same
    set_length(4000)
    boundary=sample(b,record,3)
    assert (boundary['ropeM'],boundary['liftM'],boundary['workJ'])==(40,10,98.1),boundary
    b.verify_notebook(3)


def sample(b,record,index):
    b.click('pulley-read')
    expect(record).to_be_enabled()
    record.press('Enter')
    expect(b.page.locator('#practiceRows tr')).to_have_count(index)
    return b.stored()['runs'][0]['readings'][-1]['values']


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            for width in (1280,390,320):
                b=Base(browser,args.url,'pulley',width)
                try:
                    check(b)
                    print(f'PASS pulley {width}px rope drag, guards, comparative force and notebook',flush=True)
                finally:
                    b.context.close()
        finally:
            browser.close()
