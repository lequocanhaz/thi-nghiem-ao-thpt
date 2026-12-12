#!/usr/bin/env python3
"""Use the cart and falling-mass experiments on the original routes."""
import argparse
import json
import math
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Bench = runpy.run_path(str(Path(__file__).with_name('browser-motion-benches-three-v104.py')))['Motion']
PARTS = {
    'relative_motion': ('cart', 'frame', 'receiver'),
    'average_speed': ('cart', 'lineA', 'lineB', 'lineC'),
    'drag_fall': ('cart', 'brake', 'receiver'),
}
LEGACY = {
    'relative_motion': {'speed': 4, 'frame': 2, 't': 2},
    'average_speed': {'v1': 5, 'v2': 10, 'distance': 30},
    'drag_fall': {'mass': 1, 'drag': .6, 't': 2},
}
LEGACY = {key: {'state': state, 'config': {'viewMode': '3d'}, 'rows': [{'values': list(state.values())}],
                'notes': 'Giữ số đo trước đây', 'prediction': 'Dữ liệu đo'}
          for key, state in LEGACY.items()}


class Observatory(Bench):
    def ready(self):
        expect(self.canvas).to_be_visible(timeout=50000)
        expect(self.shell.locator('[data-practice-fit]')).to_be_visible()


def close(actual, expected, tol=5.01e-8):
    assert abs(actual-expected) < tol, (actual, expected)


def tap(b, name):
    b.tap('observatory-'+name)


def setting(b, key, value):
    b.field('[data-observatory-field='+key+']', value)


def sample(b, idx, two_d=False):
    if two_d:
        b.key('[data-observatory-action=start]')
    else:
        tap(b, 'start')
    return b.measure(idx)


def prepare(b):
    with b.page.expect_download() as download:
        b.key('[data-practice-action=legacy]')
    old = json.loads(Path(download.value.path()).read_text(encoding='utf-8'))
    assert old['schema']=='thpt.session.v1' and old['id']==b.lab
    assert all(old[key]==val for key,val in LEGACY[b.lab].items())
    tap(b, 'start')
    b.check_gate('Đặt quả rơi' if b.lab=='drag_fall' else 'Đặt xe')
    b.drag('observatory-cart', 'observatory-start')
    b.check_gate('Dụng cụ chưa đúng vị trí')
    assert not b.state()['fitted']['cart']
    for index, part in enumerate(PARTS[b.lab]):
        key='observatory-'+part
        if index==(2 if b.lab=='average_speed' else 1):
            b.drag(key, key+'-slot')
        else:
            b.tap(key)
        assert b.state()['fitted'][part], (b.lab, part, b.state())
    tap(b, 'start')
    b.check_gate('Đặt mốc')
    tap(b,'zero')
    assert b.state()['zero']


def relative(b):
    initial=b.project('observatory-cart')['world'][0]
    first=sample(b,1)
    assert first['relative']==2 and first['offset']==4 and first['x']==8
    assert b.project('observatory-cart')['world'][0]>initial+1
    b.drag('observatory-slider','observatory-slider-max')
    assert b.state()['params']['frame']>=4.4
    second=sample(b,2)
    assert second['relative']<0 and second['offset']<0
    assert b.project('observatory-cart')['world'][0]<b.project('observatory-frame')['world'][0]
    b.key('[data-practice-view="2d"]')
    setting(b,'speed',-5)
    setting(b,'frame',-5)
    setting(b,'t',10)
    third=sample(b,3,True)
    assert third['x']==third['frameX']==-50 and third['relative']==third['offset']==0


def average(b):
    origin=b.project('observatory-cart')['world'][0]
    first=sample(b,1)
    assert first['t1']==6 and first['t2']==3 and first['seconds']==9 and first['total']==60
    close(first['average'],60/9)
    assert b.project('observatory-cart')['world'][0]>origin+4
    b.drag('observatory-slider','observatory-slider-max')
    assert b.state()['params']['v2']>=18
    second=sample(b,2)
    assert second['average']>first['average'] and second['t2']<first['t2']
    b.key('[data-practice-view="2d"]')
    setting(b,'v1',1)
    setting(b,'v2',20)
    setting(b,'distance',100)
    third=sample(b,3,True)
    assert third['total']==200 and third['t1']==100 and third['t2']==5
    close(third['average'],200/105)


def drag_fall(b):
    before=b.project('observatory-cart')['world'][1]
    first=sample(b,1)
    close(first['v'],9.81/.6*(1-math.exp(-1.2)))
    close(first['terminal'],9.81/.6)
    assert b.project('observatory-cart')['world'][1]<before-1.6
    b.drag('observatory-slider','observatory-slider-max')
    assert b.state()['params']['drag']>=2.7
    second=sample(b,2)
    assert second['v']<first['v'] and second['terminal']<first['terminal']
    b.key('[data-practice-view="2d"]')
    setting(b,'mass',.2)
    setting(b,'drag',3)
    setting(b,'t',10)
    third=sample(b,3,True)
    close(third['v'],.2*9.81/3)
    assert third['net']==0


def exercise(b):
    prepare(b)
    {'relative_motion': relative, 'average_speed': average, 'drag_fall': drag_fall}[b.lab](b)
    b.key('[data-practice-view="3d"]')
    b.ready()
    if b.touch:
        value=b.shell.locator('.practice-screen-label:visible .practice-screen-value').filter(has_text='m/s')
        expect(value.first).to_be_visible()
        assert value.first.evaluate('element=>element.scrollWidth<=element.clientWidth+1')
    b.shell.locator('details:has(#practicePrediction) > summary').click()
    b.shell.locator('details:has(#practiceConclusion) > summary').click()
    notes = {'prediction': 'Dự đoán trước lượt thử', 'conclusion': 'So sánh ba lượt đo'}
    for field, text in notes.items():
        b.shell.locator(f'[data-practice-note={field}]').fill(text)
    b.shell.locator('#practiceGraph > summary').click()
    expect(b.shell.locator('#practicePlot svg[role=img]')).to_be_visible()
    expect(b.shell.locator('#practicePlot circle')).to_have_count(3)
    b.page.wait_for_function("""({lab,notes})=>{
        const run=JSON.parse(localStorage.getItem('quanh-practice-'+lab+'-v1')).runs[0];
        return Object.entries(notes).every(([field,value])=>run.notes[field]===value);
    }""",arg={'lab': b.lab, 'notes': notes})
    b.roundtrip(3,['observatory-'+part for part in PARTS[b.lab]])
    for field, text in notes.items():
        expect(b.shell.locator(f'[data-practice-note={field}]')).to_have_value(text)
    assert b.page.evaluate("(id)=>JSON.parse(localStorage.getItem('thpt-lab-v1'))[id]",b.lab)==LEGACY[b.lab]


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--lab',choices=PARTS)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else PARTS:
                    b=Observatory(browser,args.url,lab,width,{'thpt-lab-v1':{lab:LEGACY[lab]}})
                    try:
                        exercise(b)
                        if args.screenshots:
                            args.screenshots.mkdir(parents=True,exist_ok=True)
                            b.canvas.screenshot(path=args.screenshots/f'{lab}-{width}.png')
                        print(f'PASS {lab} {width}px physical fit, 3D run and adjustment, keyboard repeat and exports',flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()
