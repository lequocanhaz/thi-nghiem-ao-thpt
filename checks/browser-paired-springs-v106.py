#!/usr/bin/env python3
"""Exercise both paired-spring stands on the original URLs."""
import argparse
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Base=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']


def run(b):
    series=b.name=='spring_series'
    record=b.page.locator('[data-practice-action=record]')
    status=b.page.locator('#practiceStatus')
    b.click('pair-read')
    expect(status).to_contain_text('đủ hai')
    expect(record).to_be_disabled()
    for part in ('pair-spring-a','pair-spring-b','pair-connector'):
        b.click(part)
    assert b.state()['pair'],b.state()
    b.click('pair-zero')
    b.drag('pair-load',b.projected('pair-hook'))
    assert b.state()['load'],b.state()
    if series:
        b.click('pair-read')
        expect(status).to_contain_text('vượt thang ngắn')
        expect(record).to_be_disabled()
        b.click('pair-range')

    def get_row(index):
        b.click('pair-read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(index)
        return b.stored()['runs'][0]['readings'][-1]['values']

    def set_field(key,value):
        field=b.apparatus.locator(f'[data-pair-setting={key}]')
        field.fill(str(value))
        field.press('Tab')

    row=get_row(1)
    assert (row['loadN'],row['extensionM'])==(9.81,.523 if series else .123),row
    set_field('mass',2)
    row=get_row(2)
    assert (row['loadN'],row['extensionM'])==(19.62,1.046 if series else .245),row

    b.apparatus.locator('[data-pair-action=load]').press('Enter')
    set_field('k1',10)
    set_field('k2',10)
    set_field('mass',5)
    b.click('pair-zero')
    b.apparatus.locator('[data-pair-action=load]').press('Enter')
    if not series:
        b.apparatus.locator('[data-pair-action=range]').press('Enter')
    row=get_row(3)
    assert row['loadN']==49.05 and abs(row['extensionM']-(9.81 if series else 2.4525))<=.000501,row
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int)
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in ([args.width] if args.width else (1280,390,320)):
                for name in ('spring_series','spring_parallel'):
                    bench=Base(browser,args.url,name,width)
                    try:
                        run(bench)
                        print(f'PASS {name} {width}px assembly, loaded range, limits, repeat and notebook',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
