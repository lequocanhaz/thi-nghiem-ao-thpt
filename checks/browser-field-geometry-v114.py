#!/usr/bin/env python3
"""Fit magnetic apparatus and operate the probe on the five principal bench routes."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
PARTS={'loop_axis':['loop'],'helmholtz_coils':['left','right'],'finite_solenoid':['solenoid'],
       'toroid':['toroid'],'compass_coil':['compassCoil','compass']}


def run(b,screenshots):
    states=b.state
    status=b.page.locator('#practiceStatus')
    record=b.page.locator('[data-practice-action=record]')
    compass=b.name=='compass_coil'
    primary='angle' if compass else 'field'
    mouse=lambda action:b.click('field-'+action)
    def change(key,value):
        control=b.apparatus.locator(f'[data-field-key={key}]')
        control.fill(str(value))
        control.press('Tab')
    def capture(index):
        mouse('read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(index)
        return b.stored()['runs'][0]['readings'][-1]['values']
    mouse('power')
    expect(status).to_contain_text('Gắn đủ dụng cụ')
    expect(record).to_be_disabled()
    for part in PARTS[b.name]:
        b.drag('field-part-'+part,b.projected('field-mount-'+part))
        assert states()['fitted'][part],(part,states())
    mouse('power')
    if compass:
        expect(status).to_contain_text('Đặt hướng Bắc')
        mouse('align')
        mouse('power')
        assert states()['powered']
    else:
        mouse('read')
        expect(status).to_contain_text('Đưa đầu dò')
        b.drag('field-probe',b.projected('field-probe-mark'))
        assert states()['distance'] is not None,states()
        mouse('read')
        expect(status).to_contain_text('Xoay đầu dò')
        mouse('align')
        assert states()['aligned']
    first=capture(1)
    if b.name=='loop_axis':
        a=.15
        expected=.4*math.pi*100*2/(2*a)*(1+(first['distance']/a)**2)**-1.5
        assert abs(first[primary]-expected)<.00003,first
        change('distance',0)
        second=capture(2)
        assert second['field']==second['center']
        change('distance',.50)
    elif b.name=='helmholtz_coils':
        def ring(z):
            return .4*math.pi*100*2*.2**2/(2*(.2**2+z**2)**1.5)
        assert abs(first[primary]-(ring(first['distance']-.1)+ring(first['distance']+.1)))<.00005,first
        change('distance',0)
        second=capture(2)
        assert second['deviation']==0
        change('distance',.30)
    elif b.name=='finite_solenoid':
        assert 0<first['field']<first['longApprox']
        change('distance',.20)
        second=capture(2)
        assert abs(second['ratio']-.5*.4/math.hypot(.4,.05))<.000001,second
        change('distance',.8)
    elif b.name=='toroid':
        change('distance',.20)
        second=capture(2)
        assert abs(second['field']-600)<.000001 and second['inside']==1,second
        change('distance',.40)
    else:
        expected=math.degrees(math.atan(.4*math.pi*100*.2/30))
        assert abs(first['angle']-expected)<.000005,first
        change('current',-.2)
        second=capture(2)
        assert first['angle']==-second['angle']
        change('current',0)
    third=capture(3)
    assert third[primary]<second[primary] or compass,(third,second)
    if b.name in ('compass_coil','toroid'):
        assert third[primary]==0,third
    mobile=bool(b.cdp)
    if mobile:
        tag=b.apparatus.locator('.practice-screen-label:visible .practice-screen-value').filter(
            has_text='°' if compass else 'µT').first
        expect(tag).to_be_visible()
        assert tag.evaluate('node=>node.offsetWidth>0&&parseFloat(getComputedStyle(node).fontSize)>=13')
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
    parser.add_argument('--lab',choices=PARTS)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else PARTS:
                    bench=Bench(browser,args.url,lab,width)
                    try:
                        run(bench,args.screenshots)
                        print(f'PASS {lab} {width}px mounted apparatus, guards, readings, keyboard and notebook',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
