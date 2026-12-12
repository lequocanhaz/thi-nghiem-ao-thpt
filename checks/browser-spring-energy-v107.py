#!/usr/bin/env python3
"""Operate the spring energy rail from its canonical lesson page."""
import argparse
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Base=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']


def run(b):
    record=b.page.locator('[data-practice-action=record]')
    status=b.page.locator('#practiceStatus')
    b.click('spring-energy-read')
    expect(status).to_contain_text('Móc lò xo')
    expect(record).to_be_disabled()
    b.click('spring-energy-spring')
    b.click('spring-energy-gauge')
    x=b.projected('spring-energy-pull')
    b.drag('spring-energy-pull',{'x':x['x']+b.canvas.bounding_box()['width']*.16,'y':x['y']})
    assert b.state()['extensionCm']>0,b.state()
    b.click('spring-energy-zero')
    expect(status).to_contain_text('mốc thư giãn')
    expect(record).to_be_disabled()

    def set_value(name,value):
        field=b.apparatus.locator(f'[data-spring-energy-setting={name}]')
        field.fill(str(value))
        field.press('Tab')

    def save(index):
        b.click('spring-energy-read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(index)
        return b.stored()['runs'][0]['readings'][-1]['values']

    set_value('pull',0)
    b.click('spring-energy-zero')
    set_value('pull',10)
    row=save(1)
    assert (row['forceN'],row['workJ'],row['meanForceN'])==(5,.25,2.5),row
    set_value('pull',20)
    row=save(2)
    assert (row['forceN'],row['workJ'],row['meanForceN'])==(10,1,5),row
    set_value('pull',0)
    set_value('stiffness',200)
    b.apparatus.locator('[data-spring-energy-action=zero]').press('Enter')
    set_value('pull',50)
    row=save(3)
    assert (row['forceN'],row['workJ'],row['meanForceN'])==(100,25,50),row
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
                bench=Base(browser,args.url,'spring_energy',width)
                try:
                    run(bench)
                    print(f'PASS spring energy {width}px direct pull, zero guard, repeats and notebook',flush=True)
                finally:
                    bench.context.close()
        finally:
            browser.close()
