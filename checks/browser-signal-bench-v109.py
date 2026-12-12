#!/usr/bin/env python3
"""Check sound, beats, and harmonic synthesis through their canonical pages."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
CASES=('sound','beat','harmonic_timbre')


def exercise(b):
    beat=b.name=='beat'
    timbre=b.name=='harmonic_timbre'
    sound=b.name=='sound'
    record=b.page.locator('[data-practice-action=record]')
    status=b.page.locator('#practiceStatus')
    b.click('signal-power')
    expect(status).to_contain_text('nguồn tín hiệu A')
    expect(record).to_be_disabled()
    b.click('signal-source-a')
    if beat:
        b.click('signal-power')
        expect(status).to_contain_text('nguồn B')
        b.click('signal-source-b')
    b.click('signal-scope')
    b.click('signal-power')
    expect(status).to_contain_text('Đặt mốc')
    b.click('signal-zero')
    b.click('signal-power')
    assert b.state()['on'],b.state()
    b.click('signal-zero')
    expect(status).to_contain_text('Tắt nguồn')

    def save(amount):
        b.click('signal-read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(amount)
        return b.stored()['runs'][0]['readings'][-1]['values']

    def setting(key,value):
        field=b.apparatus.locator(f'[data-signal-adjust={key}]')
        field.fill(str(value))
        field.press('Tab')

    first=save(1)
    key='f' if sound else 'difference' if beat else 'second'
    before=b.state()['adjust_'+key]
    start=b.projected('signal-knob-'+key)
    b.drag('signal-knob-'+key,{'x':start['x']+b.canvas.bounding_box()['width']*.05,'y':start['y']})
    assert b.state()['adjust_'+key]>before,b.state()
    expect(record).to_be_disabled()
    if not beat:
        b.click('signal-listen')
        expect(b.apparatus.locator('[data-signal-listen]')).to_have_attribute('aria-pressed','true')
    if sound:
        assert first['frequencyHz']==440 and abs(first['cycleMS']-1000/440)<.000006,first
        setting('f',880)
        second=save(2)
        assert abs(second['cycleMS']-1000/880)<.000006 and second['pressurePa']==.5,second
        setting('f',120)
        setting('a',1)
        third=save(3)
        assert third['frequencyHz']==120 and third['pressurePa']==1,third
    elif beat:
        assert (first['beatHz'],first['leftHz'],first['rightHz'],first['cycleS'])==(.3,3,3.3,3.3333),first
        setting('difference',.6)
        second=save(2)
        assert second['cycleS']==1.6667,second
        setting('f1',5)
        setting('difference',.1)
        third=save(3)
        assert (third['leftHz'],third['rightHz'],third['cycleS'])==(5,5.1,10),third
    else:
        assert first['second']==first['third']==0 and abs(first['rms']-math.sqrt(.5))<.00000051,first
        b.click('signal-power')
        expect(b.apparatus.locator('[data-signal-listen]')).to_have_attribute('aria-pressed','false')
        b.click('signal-source-b')
        setting('second',.4)
        b.click('signal-power')
        second=save(2)
        assert second['rms']==.774597 and second['fundamentalHz']==220,second
        setting('second',1)
        setting('third',1)
        setting('phase',90)
        third=save(3)
        assert third['instant']==0 and abs(third['rms']-math.sqrt(1.5))<.00000051,third
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=CASES)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--mute-audio'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else CASES:
                    b=Bench(browser,args.url,lab,width)
                    try:
                        exercise(b)
                        print(f'PASS {lab} {width}px fitting, zeroing, direct knob, capture and replay',flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()
