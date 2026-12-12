#!/usr/bin/env python3
"""Operate the six spring and oscillator apparatuses with real Chrome input."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
PARTS={'damped':['spring','mass','damper','sensor'],
       'resonance':['spring','mass','damper','driver','sensor'],
       'spring_period':['spring','mass','gate'],
       'oscillator_energy':['spring','mass','sensor'],
       'phase_difference':['mass','second','driver','sensor'],
       'resonance_power':['spring','mass','damper','driver','power']}


def run(b,screenshots):
    lab=b.name
    release=lab in ('damped','spring_period','oscillator_energy')
    record=b.page.locator('[data-practice-action=record]')
    status=b.page.locator('#practiceStatus')
    def act(action):
        b.click('station-'+action)
    def field(key,value):
        item=b.apparatus.locator(f'[data-oscillator-setting={key}]')
        item.fill(str(value))
        item.press('Tab')
    def run_trial():
        act('start')
        assert b.state()['mode']=='running',b.state()
        expect(record).to_be_disabled()
        b.page.wait_for_function("""id=>JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))
            .runs[0].state.mode==='complete'""",arg=lab,timeout=7500)
    def capture(i):
        act('read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(i)
        return b.stored()['runs'][0]['readings'][-1]['values']
    act('start')
    expect(status).to_contain_text('Gắn đủ dụng cụ')
    for part in PARTS[lab]:
        b.drag('station-part-'+part,b.projected('station-slot-'+part))
        assert b.state()['fitted'][part],(lab,part,b.state())
    if release:
        act('start')
        expect(status).to_contain_text('Kéo xe')
        point=b.projected('station-part-mass')
        b.drag('station-part-mass',{'x':point['x']+b.canvas.bounding_box()['width']*.12,'y':point['y']})
        assert b.state()['pull']>0
        if lab=='spring_period':
            b.click('station-part-gate')
            act('start')
            expect(status).to_contain_text('cổng quang')
            b.click('station-part-gate')
    run_trial()
    first=capture(1)
    if lab=='damped':
        assert first['time']==0 and first['energy']>0
        dial=b.projected('station-dial')
        b.drag('station-dial',{'x':dial['x']+b.canvas.bounding_box()['width']*.13,'y':dial['y']})
        assert b.state()['cursor']>0
        second=capture(2)
        assert 0<second['energy']<first['energy']
        field('beta',0)
        run_trial()
        field('cursor',100)
        third=capture(3)
        assert third['time']==6 and abs(third['energy']-first['energy'])<1e-8
    elif lab=='resonance':
        assert abs(first['amplitude']-.067704039)<1e-9
        field('f',1)
        run_trial()
        second=capture(2)
        assert second['amplitude']>first['amplitude'] and second['phase']==90
        field('f',3)
        run_trial()
        third=capture(3)
        assert third['amplitude']<first['amplitude'] and third['phase']>90
    elif lab=='spring_period':
        assert math.isclose(first['period'],2*math.pi/math.sqrt(40),rel_tol=1e-7)
        field('mass',4)
        run_trial()
        second=capture(2)
        assert abs(second['period']-2*first['period'])<1e-7
        field('cycles',1)
        run_trial()
        third=capture(3)
        assert third['elapsed']==second['period']
    elif lab=='oscillator_energy':
        assert first['total']==first['potential']>0 and first['kinetic']==0
        field('cursor',25)
        second=capture(2)
        assert second['kinetic']==first['total'] and second['potential']==0
        field('cursor',100)
        third=capture(3)
        assert third['potential']==first['potential'] and third['kinetic']==0
    elif lab=='phase_difference':
        assert first['sum']==.5
        field('phase',180)
        run_trial()
        second=capture(2)
        assert second['sum']==0
        field('phase',360)
        run_trial()
        third=capture(3)
        assert third['sum']==1
    else:
        assert math.isclose(first['power'],.4965780502,rel_tol=1e-7)
        field('frequency',.2)
        run_trial()
        second=capture(2)
        field('frequency',3)
        run_trial()
        third=capture(3)
        assert max(second['power'],third['power'])<first['power']
    if b.touch:
        value=b.apparatus.locator('.practice-screen-label:visible .practice-screen-value').filter(
            has_text={'damped':'cm','resonance':'m','spring_period':'s','oscillator_energy':'J','phase_difference':'cm','resonance_power':'W'}[lab]).last
        expect(value).to_be_visible()
        assert value.evaluate('node=>node.offsetWidth>0&&parseFloat(getComputedStyle(node).fontSize)>=13')
        if screenshots:
            screenshots.mkdir(exist_ok=True,parents=True)
            b.canvas.evaluate("node=>node.scrollIntoView({block:'center',behavior:'instant'})")
            b.apparatus.locator('.practice-three-stage').screenshot(path=screenshots/f'{lab}-{b.page.viewport_size["width"]}.png')
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--angle',default='d3d11')
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=PARTS)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,
            args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else PARTS:
                    bench=Bench(browser,args.url,lab,width,warm_catalog=True)
                    try:
                        run(bench,args.screenshots)
                        print(f'PASS {lab} {width}px direct mounting and cycle motion, invalid setup, repeated readings and archive',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
