#!/usr/bin/env python3
"""Fit and operate the battery packs and maximum-power bench on the primary routes."""
import argparse
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
CASES=('battery_series','battery_parallel','max_power')


def exercise(bench,screenshots=None):
    pack=bench.name!='max_power'
    series=bench.name=='battery_series'
    record=bench.page.locator('[data-practice-action=record]')
    status=bench.page.locator('#practiceStatus')

    def click(key):
        bench.click('power-'+key)

    def wire(lead,port):
        bench.drag('lead-'+lead,bench.projected('terminal-'+port))

    def setting(key,value):
        field=bench.apparatus.locator(f'[data-power-field={key}]')
        field.fill(str(value))
        field.press('Tab')

    def save(index):
        click('read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(bench.page.locator('#practiceRows tr')).to_have_count(index)
        return bench.stored()['runs'][0]['readings'][-1]['values']

    click('switch')
    expect(status).to_contain_text('Lắp ít nhất' if pack else 'Lắp nguồn')
    expect(record).to_be_disabled()
    if pack:
        for index in range(3):
            click('cell-'+str(index))
            assert bench.state()['cells']==index+1,bench.state()
        click('harness-'+('parallel' if series else 'series'))
        click('switch')
        expect(status).to_contain_text('cần tấm')
        click('harness-'+('series' if series else 'parallel'))
    else:
        click('source')
        assert bench.state()['source'],bench.state()
    click('load-fit')
    assert bench.state()['loadMounted'],bench.state()
    click('switch')
    expect(status).to_contain_text('chưa cắm')
    wire('red','P')
    wire('black','P')
    assert (bench.state()['red'],bench.state()['black'])==('P','P'),bench.state()
    click('switch')
    expect(status).to_contain_text('cùng một cực')
    expect(record).to_be_disabled()
    wire('black','N')
    assert (bench.state()['red'],bench.state()['black'])==('P','N'),bench.state()
    click('switch')
    assert bench.state()['powered'],bench.state()
    first=save(1)
    if screenshots:
        width=bench.page.viewport_size['width']
        bench.apparatus.locator('.practice-three-stage').screenshot(path=screenshots/f'{bench.name}-{width}.png')
    if pack:
        e=4.5 if series else 1.5
        r=1.5 if series else 1/6
        assert first['emfTotal']==e and abs(first['internalTotal']-r)<1e-7,first
        assert abs(first['current']-e/(20+r))<1e-7,first
        click('switch')
        click('cell-3')
        click('switch')
        second=save(2)
        assert second['cells']==4 and second['current']>first['current'],second
        expected=(6,2) if series else (1.5,.125)
        assert (second['emfTotal'],second['internalTotal'])==expected,second
        click('switch')
        for index in range(4,8):
            click('cell-'+str(index))
        setting('resistance',2)
        click('switch')
        third=save(3)
        e=12 if series else 1.5
        r=4 if series else .0625
        assert third['cells']==8 and abs(third['current']-e/(2+r))<1e-7,third
    else:
        assert first['power']==11.25 and first['current']==1.5,first
        before=bench.state()['load']
        origin=bench.projected('power-rheostat')
        bench.drag('power-rheostat',{'x':origin['x']+bench.canvas.bounding_box()['width']*.09,'y':origin['y']})
        assert bench.state()['load']>before,bench.state()
        expect(record).to_be_disabled()
        setting('load',3)
        second=save(2)
        assert (second['power'],second['efficiency'],second['current'])==(12,50,2),second
        setting('load',.5)
        third=save(3)
        assert third['power']<second['power'] and third['efficiency']<50,third
    if bench.touch:
        expect(bench.apparatus.locator('.practice-screen-label:visible').filter(has_text='Ω').first).to_be_visible()
    bench.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=CASES)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for name in (args.lab,) if args.lab else CASES:
                    bench=Bench(browser,args.url,name,width)
                    try:
                        exercise(bench,args.screenshots)
                        print(f'PASS {name} {width}px physical assembly, wiring guards, readings and notebook',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
