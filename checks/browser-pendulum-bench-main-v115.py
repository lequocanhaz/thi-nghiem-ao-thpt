#!/usr/bin/env python3
"""Exercise the large, physical and torsion pendulums on their main routes."""
import argparse
import json
import math
import re
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion = runpy.run_path(str(Path(__file__).with_name('browser-motion-benches-three-v104.py')))['Motion']
DEFAULTS = {
    'large_pendulum': {'amplitude': 60, 'length': 1, 't': 0},
    'physical_pendulum': {'pivot': .25, 'length': 1},
    'torsion_pendulum': {'torsion': .2, 'inertia': .05, 't': 0},
}
INSTALL = {'large_pendulum': 'Móc quả nặng', 'physical_pendulum': 'Gắn thanh đồng chất',
           'torsion_pendulum': 'Đặt đĩa quán tính'}
ARM = {'large_pendulum': 'Đồng bộ cổng', 'physical_pendulum': 'Gài thanh ở 8°',
       'torsion_pendulum': 'Xoắn đĩa 0,3 rad'}
PARTS = ('body','accessory','gate')


class Pendulum(Motion):
    navigation_wait = "commit"

    def ready(self):
        expect(self.canvas).to_be_visible(timeout=50000)
        expect(self.shell.locator('[data-practice-fit]')).to_be_visible()


def close(actual, expected, tol=5.02e-9):
    assert abs(actual-expected)<tol,(actual,expected)


def tap(b,name):
    b.tap('pendbench-'+name)


def action(b,name):
    b.key('[data-pendulum-bench-action='+name+']')


def trial(b,index,keyboard=False):
    for name in ('arm','start'):
        if keyboard:
            action(b,name)
        else:
            tap(b,name)
    row=b.measure(index)
    close(row['period'],row['second']-row['first'],1.501e-8)
    return row


def setup(b,legacy):
    with b.page.expect_download() as old:
        b.key('[data-practice-action=legacy]')
    vintage=json.loads(Path(old.value.path()).read_text(encoding='utf-8'))
    assert vintage['schema']=='thpt.session.v1' and vintage['id']==b.lab
    assert all(vintage[key]==val for key,val in legacy.items())
    tap(b,'start')
    b.check_gate(INSTALL[b.lab])
    b.drag('pendbench-body','pendbench-start')
    b.check_gate('Sai khớp lắp')
    assert not b.state()['fitted']['body']
    for key in PARTS:
        if key=='accessory':
            b.drag('pendbench-accessory','pendbench-accessory-slot')
        else:
            tap(b,key)
        assert b.state()['fitted'][key], (b.lab, key, b.state())
    tap(b,'start')
    b.check_gate(ARM[b.lab])


def nonlinear_period(a,length):
    x,y=1,math.cos(math.radians(a)/2)
    for _ in range(10):
        x,y=(x+y)/2,math.sqrt(x*y)
    return 2*math.pi*math.sqrt(length/9.81)/x


def large(b):
    rest=b.project('pendbench-body')['world'][0]
    first=trial(b,1)
    close(first['period'],nonlinear_period(60,1))
    close(first['smallPeriod'],2*math.pi/math.sqrt(9.81))
    assert b.project('pendbench-body')['world'][0]<rest-.5
    tap(b,'arm')
    b.drag('pendbench-body','pendbench-pull-max')
    assert b.state()['params']['amplitude']>=110 and not b.state()['armed']
    second=trial(b,2)
    assert second['period']>first['period'] and second['deviation']>first['deviation']
    return {'amplitude':5,'length':.2},lambda row: close(row['period'],nonlinear_period(5,.2))


def physical_period(p,L):
    return 2*math.pi*math.sqrt((L*L/12+p*p)/(9.81*p))


def physical(b):
    tap(b,'arm')
    displaced=b.project('pendbench-body')['world'][0]
    tap(b,'start')
    first=b.measure(1)
    close(first['period'],physical_period(.25,1))
    close(first['equivalent'],(.25**2+1/12)/.25)
    assert b.project('pendbench-body')['world'][0]<displaced-.02
    b.drag('pendbench-setting','pendbench-setting-max')
    assert b.state()['params']['pivot']>=.55
    second=trial(b,2)
    assert second['period']>first['period']
    return {'pivot':.05,'length':3},lambda row: close(row['period'],physical_period(.05,3))


def torsion(b):
    first=trial(b,1)
    close(first['period'],math.pi)
    assert first['energy']==.009 and first['torque']==.06
    b.drag('pendbench-setting','pendbench-setting-max')
    assert b.state()['params']['torsion']>=.94
    second=trial(b,2)
    assert second['period']<first['period'] and second['torque']>first['torque']
    def boundary(row):
        close(row['period'],2*math.pi*math.sqrt(10))
        assert row['energy']==.0009 and row['torque']==.006
    return {'torsion':.02,'inertia':.2},boundary


def exercise(b,legacy):
    setup(b,legacy)
    fields,boundary={'large_pendulum':large,'physical_pendulum':physical,'torsion_pendulum':torsion}[b.lab](b)
    action(b,'start')
    repeated=b.measure(3)
    assert b.saved()['runs'][0]['readings'][-2]['values']==repeated
    b.key('[data-practice-view="2d"]')
    for key,value in fields.items():
        b.field('[data-pendulum-bench-field='+key+']',value)
    boundary(trial(b,4,True))
    b.key('[data-practice-view="3d"]')
    b.ready()
    if b.touch:
        reading=b.shell.locator('.practice-screen-label:visible').filter(has_text='Chu kì').locator('.practice-screen-value')
        expect(reading).to_have_text(re.compile(r'\d+,\d{3} s'))
        assert reading.evaluate('element=>element.scrollWidth<=element.clientWidth+1')
    notes={'prediction':'Dự đoán về chu kì','conclusion':'Đối chiếu bốn phép đo'}
    b.shell.locator('details:has(#practicePrediction) > summary').click()
    b.shell.locator('details:has(#practiceConclusion) > summary').click()
    for field,value in notes.items():
        b.shell.locator('[data-practice-note='+field+']').fill(value)
    b.shell.locator('#practiceGraph > summary').click()
    expect(b.shell.locator('#practicePlot circle')).to_have_count(4)
    b.page.wait_for_function("""({lab,notes})=>{
        const run=JSON.parse(localStorage.getItem('quanh-practice-'+lab+'-v1')).runs[0];
        return Object.entries(notes).every(([key,value])=>run.notes[key]===value);
    }""",arg={'lab':b.lab,'notes':notes})
    b.roundtrip(4,['pendbench-'+part for part in PARTS])
    for field,value in notes.items():
        expect(b.shell.locator('[data-practice-note='+field+']')).to_have_value(value)
    assert b.page.evaluate("(id)=>JSON.parse(localStorage.getItem('thpt-lab-v1'))[id]",b.lab)==legacy


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--lab',choices=DEFAULTS)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else DEFAULTS:
                    legacy={'state':DEFAULTS[lab],'config':{'viewMode':'3d'},'rows':[{'values':list(DEFAULTS[lab].values())}],
                            'notes':'Sổ tay cũ','prediction':'Dự đoán cũ'}
                    b=Pendulum(browser,args.url,lab,width,{'thpt-lab-v1':{lab:legacy}})
                    try:
                        exercise(b,legacy)
                        if args.screenshots:
                            args.screenshots.mkdir(parents=True,exist_ok=True)
                            b.canvas.screenshot(path=args.screenshots/f'{lab}-{width}.png')
                        print(f'PASS {lab} {width}px physical fit, two crossings, adjustment, boundary, repeat, notebook and reload',flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()