#!/usr/bin/env python3
"""Use the canonical sound-arrival and reverberation experiments."""
import argparse
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
CASES=('sound_tdoa','room_reverberation')


def exercise(b):
    room=b.name=='room_reverberation'
    record=b.page.locator('[data-practice-action=record]')
    status=b.page.locator('#practiceStatus')
    b.click('flight-pulse')
    expect(status).to_contain_text('Gắn loa')
    expect(record).to_be_disabled()
    for part in ('source','first','second'):
        b.click('flight-'+part)
    assert all(b.state()[part] for part in ('source','first','second')),b.state()
    b.click('flight-pulse')
    expect(status).to_contain_text('Đặt mốc')
    b.click('flight-zero')

    def setting(key,value):
        field=b.apparatus.locator(f'[data-flight-field={key}]')
        field.fill(str(value))
        field.press('Tab')

    def save(index):
        b.click('flight-pulse')
        expect(record).to_be_disabled()
        expect(b.apparatus.locator('[data-flight-action=read]')).to_be_enabled(timeout=6000)
        b.click('flight-read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(index)
        return b.stored()['runs'][0]['readings'][-1]['values']

    first=save(1)
    width=b.canvas.bounding_box()['width']
    if room:
        assert first['reverbS']==.53667 and first['equivalentM2']==30,first
        point=b.projected('flight-absorption')
        b.drag('flight-absorption',{'x':point['x']+width*.08,'y':point['y']})
        assert b.state()['absorption']>20,b.state()
        setting('absorption',.4)
        second=save(2)
        assert second['reverbS']==.26833 and second['equivalentM2']==60,second
        setting('absorption',.05)
        setting('surface',50)
        setting('volume',300)
        third=save(3)
        assert third['reverbS']==19.32,third
    else:
        assert first['delayMS']==2.41524 and first['rightMS']==5.8309,first
        point=b.projected('flight-source')
        b.drag('flight-source',{'x':point['x']-width*.14,'y':point['y']})
        assert b.state()['x']<10,b.state()
        setting('x',-1)
        setting('y',2)
        second=save(2)
        assert second['delayMS']==-first['delayMS'] and second['leftMS']==first['rightMS'],second
        setting('x',0)
        setting('y',.5)
        setting('baseline',.5)
        third=save(3)
        assert third['delayMS']==0 and third['leftMS']==third['rightMS'],third
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=CASES)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else CASES:
                    b=Bench(browser,args.url,lab,width)
                    try:
                        exercise(b)
                        print(f'PASS {lab} {width}px setup, direct displacement, time capture and notebook',flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()
