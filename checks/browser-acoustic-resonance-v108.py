#!/usr/bin/env python3
"""Operate the three acoustic resonators on their primary routes."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
LABS=('open_pipe','closed_pipe','helmholtz')


def exercise(b):
    bottle=b.name=='helmholtz'
    closed=b.name=='closed_pipe'
    status=b.page.locator('#practiceStatus')
    record=b.page.locator('[data-practice-action=record]')
    field=lambda key:b.apparatus.locator(f'[data-resonance-field={key}]')
    band=b.apparatus.locator('[data-resonance-band]')
    pickup=b.apparatus.locator('[data-resonance-pickup]')
    cap=b.apparatus.locator('[data-resonance-cap-choice]')

    def change(locator,value):
        locator.fill(str(value))
        locator.press('Tab')

    def blocked(reason):
        b.click('resonance-scan')
        expect(record).to_be_disabled()
        expect(status).to_contain_text(reason)

    def save(count):
        b.click('resonance-scan')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(count)
        return b.stored()['runs'][0]['readings'][-1]['values']

    blocked('cổ bình' if bottle else 'gối đỡ')
    for name in ('resonance-body','resonance-speaker','resonance-probe'):
        b.click(name)
    assert all(b.state()[part] for part in ('body','speaker','microphone')),b.state()
    if bottle:
        blocked('cổng lấy áp suất')
        b.drag('resonance-probe',b.projected('resonance-port'))
        assert abs(b.state()['pickup']-50)<=12,b.state()
        first=save(1)
        assert (first['volumeL'],first['frequencyHz'],first['effectiveCm'])==(1,141.14,4.7),first
        change(field('volume'),4)
        blocked('dải này')
        b.click('resonance-band-0')
        second=save(2)
        assert second['frequencyHz']==70.57,second
        change(field('volume'),.2)
        change(field('radius'),2)
        change(field('neck'),1)
        band.select_option('1')
        third=save(3)
        expected=343/(2*math.pi)*math.sqrt(math.pi*.02**2/(.0002*.044))
        assert abs(third['frequencyHz']-expected)<=.00501,third
    else:
        if closed:
            blocked('đầu trái')
            b.click('resonance-cap')
            assert b.state()['cap']=='left',b.state()
        else:
            b.click('resonance-cap')
            blocked('cả hai đầu')
            cap.select_option('off')
        change(pickup,100)
        blocked('nút áp suất')
        start=b.projected('resonance-probe')
        b.drag('resonance-probe',{'x':start['x']-b.canvas.bounding_box()['width']*.105,'y':start['y']})
        assert b.state()['pickup']<99,b.state()
        change(pickup,20)
        first=save(1)
        assert first['frequencyHz']==(257.25 if closed else 343),first
        change(field('length'),2)
        second=save(2)
        assert abs(second['frequencyHz']-(128.625 if closed else 171.5))<=.00501,second
        change(field('length'),.2)
        change(field('mode'),5 if closed else 6)
        blocked('dải này')
        b.click('resonance-high')
        third=save(3)
        assert third['frequencyHz']==(3858.75 if closed else 5145),third
    if b.touch:
        expect(b.apparatus.locator('.practice-screen-label:visible').filter(has_text='Hz').first).to_be_visible()
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=LABS)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else LABS:
                    bench=Bench(browser,args.url,lab,width)
                    try:
                        exercise(bench)
                        print(f'PASS {lab} {width}px mounting, direct probe drag, rejected capture, range and notebook',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
