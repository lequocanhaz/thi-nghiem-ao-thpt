#!/usr/bin/env python3
"""Operate all five electrostatic specimens with mouse/touch, then verify the shared notebook."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
LABS=('charged_ring','charged_rod','charged_disk','charged_solid_sphere','charged_plane')


def run(b,screenshots):
    status=b.page.locator('#practiceStatus')
    record=b.page.locator('[data-practice-action=record]')
    key='position' if b.name=='charged_plane' else 'distance'
    state=b.state
    def act(name):
        b.click('scan-'+name)
    def place(value):
        coordinate=b.apparatus.locator(f'[data-field-scan-input={key}]')
        coordinate.fill(str(value))
        coordinate.press('Tab')
    def capture(expected_count):
        act('read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(expected_count)
        return b.stored()['runs'][0]['readings'][-1]['values']
    act('charge')
    expect(status).to_contain_text('Đặt vật')
    expect(record).to_be_disabled()
    b.drag('scan-specimen',b.projected('scan-slot'))
    assert state()['mounted'],state()
    act('charge')
    expect(status).to_contain_text('Đặt mốc')
    act('zero')
    act('charge')
    assert state()['zeroed'] and state()['energized'],state()
    act('read')
    expect(status).to_contain_text('Đặt đầu dò')
    expect(record).to_be_disabled()
    b.drag('scan-probe',b.projected('scan-start'))
    assert state()['position'] is not None,state()
    first=capture(1)
    z=first[key]
    K=8.9875517923
    if b.name=='charged_ring':
        assert math.isclose(first['field'],K*2*z/(z*z+.2**2)**1.5,rel_tol=1e-7),first
        place(-z)
        second=capture(2)
        assert second['field']==-first['field'] and second['potential']==first['potential'],(first,second)
        place(0)
        third=capture(3)
        assert third['field']==0<third['potential'],third
    elif b.name=='charged_rod':
        assert math.isclose(first['field'],K*2/(z*math.hypot(z,.5)),rel_tol=1e-7),first
        place(.05)
        second=capture(2)
        assert second['field']>first['field'],(first,second)
        place(1)
        third=capture(3)
        assert third['field']/third['pointApprox']>first['field']/first['pointApprox'],(first,third)
    elif b.name=='charged_disk':
        assert math.isclose(first['field'],.05e-6/(2*8.8541878128e-12)*(1-z/math.hypot(z,.4)),rel_tol=1e-7),first
        place(.01)
        second=capture(2)
        assert second['field']>.97*second['planeApprox'],second
        place(1)
        third=capture(3)
        assert third['field']<first['field'],third
    elif b.name=='charged_solid_sphere':
        assert math.isclose(first['field'],K*2*z/.5**3,rel_tol=1e-7),first
        place(.5)
        second=capture(2)
        assert second['enclosed']==2 and second['field']>first['field'],second
        place(0)
        third=capture(3)
        assert third['field']==third['enclosed']==0 and third['potential']>second['potential'],third
    else:
        assert math.isclose(first['field'],.03e-6/(2*8.8541878128e-12),rel_tol=1e-7),first
        place(0)
        act('read')
        expect(status).to_contain_text('không có giá trị duy nhất')
        expect(record).to_be_disabled()
        place(-1)
        second=capture(2)
        assert second['field']==-first['field'] and second['jump']==first['jump'],second
        place(1)
        third=capture(3)
        assert third['field']==first['field'],third
    if b.touch:
        value=b.apparatus.locator('.practice-screen-label:visible .practice-screen-value').filter(has_text='N/C').first
        expect(value).to_be_visible()
        assert value.evaluate('node=>node.offsetWidth>0&&parseFloat(getComputedStyle(node).fontSize)>=13')
        if screenshots:
            screenshots.mkdir(exist_ok=True,parents=True)
            b.canvas.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
            b.apparatus.locator('.practice-three-stage').screenshot(path=screenshots/f'{b.name}-{b.page.viewport_size["width"]}.png')
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=LABS)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else LABS:
                    bench=Bench(browser,args.url,lab,width)
                    try:
                        run(bench,args.screenshots)
                        print(f'PASS {lab} {width}px drag, guards, bounds, repeated measurement and shared notebook',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
