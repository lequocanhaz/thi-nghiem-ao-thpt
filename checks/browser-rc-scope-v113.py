#!/usr/bin/env python3
"""Connect RC probes and measure five circuits from the original lab pages."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
CASES=('rc_lowpass','rc_highpass','rc_square','two_stage_rc','rc_meter_loading')


def run(b):
    name=b.name
    sine=name in ('rc_lowpass','rc_highpass')
    step=name=='two_stage_rc'
    terminal='res' if name=='rc_highpass' else 'second' if step else 'cap'
    status=b.page.locator('#practiceStatus')
    record=b.page.locator('[data-practice-action=record]')
    def click(key):
        b.click('rc-scope-'+key)
    def set_value(locator,value):
        locator.fill(str(value))
        locator.press('Tab')
    def set_field(key,value):
        set_value(b.apparatus.locator(f'[data-rc-scope-field={key}]'),value)
    def cursor(value):
        set_value(b.apparatus.locator('[data-rc-scope-cursor]'),value)
    def lead(name,port):
        b.drag('lead-'+name,b.projected('terminal-'+port))
        assert b.state()[name]==port,(name,port,b.state())
    def save(i):
        click('read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(i)
        return b.stored()['runs'][0]['readings'][-1]['values']
    click('power')
    expect(status).to_contain_text('Lắp nguồn')
    expect(record).to_be_disabled()
    for part in ('source','filter','scope',*(['buffer'] if step else [])):
        click(part)
        assert b.state()[part],(part,b.state())
    click('zero')
    expect(status).to_contain_text('que mốc')
    lead('return','gnd')
    lead('sense','in')
    click('power')
    expect(record).to_be_disabled()
    assert not b.state()['powered']
    lead('sense',terminal)
    click('zero')
    click('power')
    first=save(1)
    key='frequency' if sine else 'cursor'
    before=b.state()[key]
    point=b.projected('rc-scope-adjust')
    b.drag('rc-scope-adjust',{'x':point['x']+b.canvas.bounding_box()['width']*.03,'y':point['y']})
    assert b.state()[key]>before,b.state()
    expect(record).to_be_disabled()
    if sine:
        assert first['gain']==(.846733 if name=='rc_lowpass' else .532018),first
        set_field('frequency',1592)
        second=save(2)
        assert abs(second['gain']-math.sqrt(.5))<.00012,second
        assert abs(second['phaseDegrees'])>44.98,second
        set_field('frequency',10000 if name=='rc_highpass' else 10)
        third=save(3)
        assert third['gain']>second['gain'],third
    elif name=='rc_square':
        assert first['rippleV']==6.655197,first
        set_field('frequency',2)
        second=save(2)
        assert second['rippleV']<first['rippleV'],second
        set_field('frequency',5)
        set_field('tau',2)
        third=save(3)
        assert abs(third['rippleV']-12*math.tanh(.025))<.00000051,third
    elif step:
        assert first['outputV']==9.385736 and first['firstV']>first['outputV'],first
        set_field('tau1',.5)
        set_field('tau2',.5)
        cursor(33)
        second=save(2)
        assert abs(second['outputV']-12*(1-math.exp(-1.98)*(1+1.98)))<.00000051,second
        cursor(0)
        third=save(3)
        assert third['outputV']==third['firstV']==0,third
    else:
        assert (first['finalV'],first['tau'])==(10.909091,.181818),first
        set_field('meter',1000)
        second=save(2)
        assert (second['finalV'],second['tau'])==(6,.1),second
        cursor(0)
        third=save(3)
        assert third['outputV']==0,third
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=CASES)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else CASES:
                    bench=Bench(browser,args.url,lab,width)
                    try:
                        run(bench)
                        print(f'PASS {lab} {width}px wires, guards, drag, readings and persistence',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
