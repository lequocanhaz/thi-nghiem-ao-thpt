#!/usr/bin/env python3
"""Operate gas, population and Brownian cells on their original lesson routes."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
PARTS={'kinetic':['gas','heater','velocity'],'maxwell_distribution':['gas','heater','spectrum'],
       'two_level_boltzmann':['cell','heater','spectrum'],'brownian_motion':['sample','microscope','tracker']}


def run(b,screenshots):
    lab=b.name
    status=b.page.locator('#practiceStatus')
    record=b.page.locator('[data-practice-action=record]')
    def act(action):
        b.click('molecule-'+action)
    def set_value(key,value):
        node=b.apparatus.locator(f'[data-molecule-setting={key}]')
        node.fill(str(value))
        node.press('Tab')
    def acquisition():
        act('start')
        assert b.state()['mode']=='running',b.state()
        expect(record).to_be_disabled()
        b.page.wait_for_function("""id => JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))
            .runs[0].state.mode==='complete'""",arg=lab,timeout=10000)
    def sample(n):
        act('read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(n)
        return b.stored()['runs'][0]['readings'][-1]['values']
    act('start')
    expect(status).to_contain_text('Gắn đủ mẫu')
    expect(record).to_be_disabled()
    for part in PARTS[lab]:
        b.drag('molecule-part-'+part,b.projected('molecule-slot-'+part))
        assert b.state()['parts'][part],(part,b.state())
    if lab=='brownian_motion':
        act('start')
        expect(status).to_contain_text('Chỉnh nét')
        act('focus')
    acquisition()
    first=sample(1)
    knob=b.projected('molecule-adjust')
    field={'kinetic':'temp','maxwell_distribution':'speed','two_level_boltzmann':'temperature','brownian_motion':'t'}[lab]
    prior=b.state()[field]
    b.drag('molecule-adjust',{'x':knob['x']+b.canvas.bounding_box()['width']*.1,'y':knob['y']})
    assert b.state()[field]>prior,b.state()
    expect(record).to_be_disabled()
    if lab=='kinetic':
        assert first['energyZJ']==6.2129205 and math.isclose(first['rms'],516.962846,rel_tol=1e-7)
        set_value('temp',600)
        acquisition()
        second=sample(2)
        assert math.isclose(second['energyZJ'],2*first['energyZJ'],rel_tol=1e-7),second
        set_value('temp',900)
        acquisition()
        third=sample(3)
        assert math.isclose(third['energyZJ'],3*first['energyZJ'],rel_tol=1e-7),third
    elif lab=='maxwell_distribution':
        assert math.isclose(first['density'],.001844130806,rel_tol=1e-7)
        set_value('speed',0)
        second=sample(2)
        assert second['density']==0,second
        set_value('speed',420)
        third=sample(3)
        assert third['density']>first['density'] and third['mostProbable']<third['rms'],third
    elif lab=='two_level_boltzmann':
        assert math.isclose(first['upper'],.2385851982,rel_tol=1e-7)
        set_value('temperature',10)
        acquisition()
        second=sample(2)
        assert second['upper']<1e-12,second
        set_value('temperature',1000)
        acquisition()
        third=sample(3)
        assert third['upper']>first['upper'],third
    else:
        assert first['msd']==12 and first['sample']>0,first
        set_value('t',0)
        second=sample(2)
        assert second['sample']==second['msd']==0,second
        set_value('t',2)
        set_value('seed',8)
        acquisition()
        third=sample(3)
        assert third['msd']==first['msd'] and third['sample']!=first['sample'],third
    if b.touch:
        text={'kinetic':'zJ','maxwell_distribution':'s/m','two_level_boltzmann':'Mức trên','brownian_motion':'µm²'}[lab]
        label=b.apparatus.locator('.practice-screen-label:visible').filter(has_text=text).first
        expect(label).to_be_visible()
        assert label.locator('.practice-screen-value').evaluate('node=>node.offsetWidth>0&&parseFloat(getComputedStyle(node).fontSize)>=13')
        if screenshots:
            screenshots.mkdir(exist_ok=True,parents=True)
            b.apparatus.locator('.practice-three-stage').screenshot(path=screenshots/f'{lab}-{b.page.viewport_size["width"]}.png')
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4189')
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
                        print(f'PASS {lab} {width}px direct fit, acquisition, guards, bounds, repeat and reload/exports',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
