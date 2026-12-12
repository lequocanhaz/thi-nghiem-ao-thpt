#!/usr/bin/env python3
"""Operate the five string benches through canonical lab routes."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
LABS=('string_speed','string_resonance','string_boundary','bead_scattering','string_power')


def exercise(b):
    record=b.page.locator('[data-practice-action=record]')
    status=b.page.locator('#practiceStatus')
    def numeric(selector,value):
        field=b.apparatus.locator(selector)
        field.fill(str(value))
        field.press('Tab')
    def setfield(key,value):
        numeric(f'[data-string-field={key}]',value)
    def rejected(reason):
        b.click('string-launch')
        expect(status).to_contain_text(reason)
        expect(record).to_be_disabled()
    def save(index):
        b.click('string-launch')
        expect(b.apparatus.locator('[data-string-action=read]')).to_be_disabled()
        expect(b.apparatus.locator('[data-string-action=read]')).to_be_enabled(timeout=8000)
        b.click('string-read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(index)
        return b.stored()['runs'][0]['readings'][-1]['values']

    rejected('bộ rung')
    for part in ('driver','strand','terminal','detector'):
        b.click(f'string-{part}')
    assert all(b.state()[part] for part in ('driver','strand','terminal','detector')),b.state()
    numeric('[data-string-position]',0)
    rejected('giữa hai mốc')
    start=b.projected('string-detector')
    target=b.projected('string-midmark')
    b.drag('string-detector',{'x':target['x'],'y':start['y']})
    assert b.state()['probe']>10,b.state()
    numeric('[data-string-position]',25)
    first=save(1)
    if b.name=='string_speed':
        assert first['distanceM']==1 and first['speedMS']==70.711,first
        setfield('tension',100)
        second=save(2)
        assert second['speedMS']==141.421 and abs(first['timeMS']/second['timeMS']-2)<.001,second
        setfield('linear',1)
        third=save(3)
        assert third['speedMS']==316.228,third
    elif b.name=='string_resonance':
        assert first['frequencyHz']==70.711 and first['wavelengthM']==1,first
        setfield('length',2)
        rejected('chưa đúng')
        setfield('drive',35.4)
        second=save(2)
        assert second['frequencyHz']==35.355 and second['wavelengthM']==2,second
        setfield('length',.2)
        setfield('mode',6)
        setfield('tension',100)
        setfield('drive',2121.3)
        third=save(3)
        assert abs(third['frequencyHz']-2121.320)<=.001 and third['wavelengthM']==.0667,third
    elif b.name=='string_boundary':
        assert first['reflectionAmplitude']==-.33333 and first['reflectedPercent']==11.1111,first
        setfield('density2',2)
        second=save(2)
        assert (second['reflectedPercent'],second['transmittedPercent'])==(0,100),second
        setfield('density1',20)
        setfield('density2',1)
        third=save(3)
        assert third['reflectionAmplitude']>0 and abs(third['reflectedPercent']+third['transmittedPercent']-100)<=.00011,third
    elif b.name=='bead_scattering':
        assert first['reflectedPercent']==38.1514 and first['phaseDegrees']==128.146,first
        setfield('frequency',10)
        second=save(2)
        assert second['reflectedPercent']>first['reflectedPercent'] and second['phaseDegrees']>first['phaseDegrees'],second
        setfield('frequency',20)
        setfield('mass',.2)
        setfield('impedance',.1)
        third=save(3)
        assert third['reflectedPercent']>99.99 and abs(third['reflectedPercent']+third['transmittedPercent']-100)<.00011,third
    else:
        assert first['powerMW']==17.86589,first
        setfield('amplitude',8)
        second=save(2)
        assert abs(second['powerMW']/first['powerMW']-4)<.000001,second
        setfield('amplitude',10)
        setfield('frequency',50)
        third=save(3)
        expected=.5*.002*(2*math.pi*50)**2*.01**2*math.sqrt(10/.002)*1000
        assert abs(third['powerMW']-expected)<.00000501,third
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
                    b=Bench(browser,args.url,lab,width)
                    try:
                        exercise(b)
                        print(f'PASS {lab} {width}px direct mounting and probe, gate, repeat and saved readings',flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()
