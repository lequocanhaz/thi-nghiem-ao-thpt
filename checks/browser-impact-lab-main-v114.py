#!/usr/bin/env python3
"""Verify the four original impact URLs through real 3D apparatus gestures."""
import argparse
import json
import math
import re
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion = runpy.run_path(str(Path(__file__).with_name('browser-motion-benches-three-v104.py')))['Motion']
PARTS = ('input','target','sensor')
DEFAULTS = {
    'collision_2d': {'angle': 30, 'speed': 6, 'mass': 1},
    'newton_cradle': {'input': 1, 'speed': 1, 'ballMass': .05},
    'moving_wall': {'wall': 1, 'speed': 6, 'mass': 1},
    'collision_spring': {'stiffness': 50, 'speed': 2, 'mass': 1, 'second': 1},
}
ARM = {'collision_2d': 'Căn camera', 'newton_cradle': 'Nâng nhóm bi',
       'moving_wall': 'Đồng bộ cổng', 'collision_spring': 'Căn thước'}
METERS = {'collision_2d': 'Tốc độ quả cam', 'newton_cradle': 'Số bi bật lên',
          'moving_wall': 'Vận tốc vật bật lại', 'collision_spring': 'Độ nén cực đại'}


class Impact(Motion):
    def ready(self):
        expect(self.canvas).to_be_visible(timeout=50000)
        expect(self.shell.locator('[data-practice-fit]')).to_be_visible()


def nearly(actual, expected, tol=5.001e-8):
    assert abs(actual-expected)<tol, (actual,expected)


def tap(b, name):
    b.tap('impact-'+name)


def record(b, index, two_d=False):
    if two_d:
        for action in ('arm', 'start'):
            b.key('[data-impact-action='+action+']')
    else:
        tap(b,'arm')
        tap(b,'start')
    return b.measure(index)


def prepare(b,legacy):
    with b.page.expect_download() as download:
        b.key('[data-practice-action=legacy]')
    vintage=json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
    assert vintage['schema']=='thpt.session.v1' and vintage['id']==b.lab
    assert all(vintage[key]==value for key,value in legacy.items())
    tap(b,'start')
    b.check_gate('Treo cụm năm bi' if b.lab=='newton_cradle' else 'Đặt')
    b.drag('impact-input','impact-start')
    b.check_gate('Dụng cụ chưa ở đúng vị trí')
    assert not b.state()['fitted']['input']
    for part in PARTS:
        if part=='target':
            b.drag('impact-'+part,'impact-'+part+'-slot')
        else:
            tap(b,part)
        assert b.state()['fitted'][part], (b.lab,part,b.state())
    tap(b,'start')
    b.check_gate(ARM[b.lab])


def oblique(b):
    x0=b.project('impact-input')['world'][0]
    first=record(b,1)
    nearly(first['speed1'],3*math.sqrt(3))
    nearly(first['speed2'],3)
    nearly(first['energy'],18)
    assert b.project('impact-input')['world'][0]>x0+2.6
    b.drag('impact-setting','impact-setting-max')
    assert b.state()['params']['angle']>=76
    second=record(b,2)
    assert second['speed1']<first['speed1'] and second['speed2']>first['speed2']
    return {'angle':0,'speed':12,'mass':5}, lambda row: row['speed1']==12 and row['speed2']==0 and row['energy']==360


def cradle(b):
    tap(b,'arm')
    initial=b.project('impact-input')['world'][0]
    tap(b,'start')
    first=b.measure(1)
    assert first['output']==1 and first['momentum']==.05 and first['energy']==.025
    assert b.project('impact-input')['world'][0]>initial+.005
    b.drag('impact-setting','impact-setting-max')
    assert b.state()['params']['input']==3
    second=record(b,2)
    assert second['output']==3 and second['momentum']==.15 and second['energy']==.075
    return {'input':3,'speed':3,'ballMass':.2}, lambda row: row['output']==3 and row['momentum']==1.8 and row['energy']==2.7


def wall(b):
    prior=b.project('impact-target')['world'][0]
    first=record(b,1)
    assert first['out']==-4 and first['deltaEnergy']==-10 and first['impulse']==-10
    nearly(first['delay'],.16)
    assert b.project('impact-target')['world'][0]>prior+.1
    b.drag('impact-setting','impact-setting-max')
    assert b.state()['params']['wall']>=2.7
    second=record(b,2)
    assert second['out']>first['out']
    return {'wall':3,'speed':4,'mass':5}, lambda row: row['out']==2 and row['delay']==.8 and row['impulse']==-10


def spring(b):
    prior=b.project('impact-target')['world'][0]
    first=record(b,1)
    assert first['compression']==.2 and first['common']==1 and first['lost']==1 and first['elastic']==1
    assert b.project('impact-target')['world'][0]>prior+.2
    b.drag('impact-setting','impact-setting-max')
    assert b.state()['params']['stiffness']>=190
    second=record(b,2)
    assert second['compression']<first['compression'] and second['elastic']==first['elastic']
    return {'stiffness':10,'speed':5,'mass':5,'second':.2}, lambda row: abs(row['compression']-25/math.sqrt(52))<5.001e-8


def exercise(b,legacy):
    prepare(b,legacy)
    inputs,boundary={'collision_2d':oblique,'newton_cradle':cradle,'moving_wall':wall,'collision_spring':spring}[b.lab](b)
    tap(b,'start')
    assert b.state()['phase']=='running'
    expect(b.record).to_be_disabled()
    b.measure(3)
    b.key('[data-practice-view="2d"]')
    for key,value in inputs.items():
        b.field('[data-impact-field='+key+']',value)
    assert boundary(record(b,4,True)), b.saved()['runs'][0]['readings'][-1]
    b.key('[data-practice-view="3d"]')
    b.ready()
    if b.touch:
        tag=b.shell.locator('.practice-screen-label:visible').filter(has_text=METERS[b.lab])
        reading=tag.locator('.practice-screen-value')
        expect(reading).to_have_text(re.compile(r'\d'))
        assert reading.evaluate('element=>element.scrollWidth<=element.clientWidth+1')
    b.shell.locator('details:has(#practicePrediction) > summary').click()
    b.shell.locator('details:has(#practiceConclusion) > summary').click()
    notes={'prediction':'Dự đoán va chạm', 'conclusion':'So sánh số đo bốn lượt'}
    for field,value in notes.items():
        b.shell.locator('[data-practice-note='+field+']').fill(value)
    b.shell.locator('#practiceGraph > summary').click()
    expect(b.shell.locator('#practicePlot circle')).to_have_count(4)
    b.page.wait_for_function("""({lab,notes})=>{
        const run=JSON.parse(localStorage.getItem('quanh-practice-'+lab+'-v1')).runs[0];
        return Object.entries(notes).every(([key,value])=>run.notes[key]===value);
    }""",arg={'lab':b.lab,'notes':notes})
    b.roundtrip(4,['impact-'+part for part in PARTS])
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
                            'notes':'Số đo cũ','prediction':'Dự đoán cũ'}
                    bench=Impact(browser,args.url,lab,width,{'thpt-lab-v1':{lab:legacy}})
                    try:
                        exercise(bench,legacy)
                        if args.screenshots:
                            args.screenshots.mkdir(parents=True,exist_ok=True)
                            bench.canvas.screenshot(path=args.screenshots/f'{lab}-{width}.png')
                        print(f'PASS {lab} {width}px direct fit, run, adjust, repeat, notebook, reload and exports',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()