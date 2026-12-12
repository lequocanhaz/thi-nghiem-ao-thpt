#!/usr/bin/env python3
"""Verify the four force-rail lessons through their original browser routes."""
import argparse
import json
import math
import re
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion = runpy.run_path(str(Path(__file__).with_name('browser-motion-benches-three-v104.py')))['Motion']
PARTS = ('cart','drive','sensor')
DEFAULTS = {
    'work': {'force':10,'angle':30,'distance':3,'seconds':3},
    'impulse': {'force':8,'contact':.8,'m':1,'v0':0,'t':0},
    'table_hanging': {'hanging':1,'mass':1,'friction':.15},
    'contact_carts': {'force':10,'mass':1,'second':2},
}
ARM = {'work':'Căn cảm biến lực','impulse':'Đồng bộ cổng',
       'table_hanging':'Mắc dây qua ròng rọc','contact_carts':'Khép khe hở'}
METER = {'work':'Công','impulse':'Xung lượng','table_hanging':'Gia tốc','contact_carts':'Lực tiếp xúc'}


class Rail(Motion):
    navigation_wait = "commit"

    def ready(self):
        expect(self.canvas).to_be_visible(timeout=50000)
        expect(self.shell.locator('[data-practice-fit]')).to_be_visible()


def close(actual,expected,tol=5.04e-9):
    assert abs(actual-expected)<tol,(actual,expected)


def tap(b,name):
    b.tap('forcerail-'+name)


def action(b,name):
    b.key('[data-force-rail-action='+name+']')


def trial(b,index,keyboard=False,arm=True):
    control=action if keyboard else tap
    if arm:
        control(b,'arm')
    control(b,'start')
    return b.measure(index)


def setup(b,legacy):
    with b.page.expect_download() as file:
        b.key('[data-practice-action=legacy]')
    prior=json.loads(Path(file.value.path()).read_text(encoding='utf-8'))
    assert prior['schema']=='thpt.session.v1' and prior['id']==b.lab
    assert all(prior[key]==value for key,value in legacy.items())
    tap(b,'start')
    b.check_gate('Đặt xe')
    b.drag('forcerail-cart','forcerail-start')
    b.check_gate('Đặt dụng cụ vào đúng khớp lắp')
    assert not b.state()['fitted']['cart']
    for name in PARTS:
        if name=='drive':
            b.drag('forcerail-drive','forcerail-drive-slot')
        else:
            tap(b,name)
        assert b.state()['fitted'][name],(b.lab,name,b.state())
    tap(b,'start')
    b.check_gate(ARM[b.lab])


def work(b):
    start=b.project('forcerail-cart')['world'][0]
    first=trial(b,1)
    close(first['work'],15*math.sqrt(3))
    close(first['power'],5*math.sqrt(3))
    assert b.project('forcerail-cart')['world'][0]>start+2
    b.drag('forcerail-drive','forcerail-angle-max')
    assert b.state()['params']['angle']>=110 and not b.state()['armed']
    second=trial(b,2)
    assert second['work']<0 and second['power']<0
    assert b.project('forcerail-cart')['world'][0]>start+2
    assert trial(b,3,True,False)==second
    return {'angle':90,'force':150,'distance':25,'seconds':.05},lambda row: (row['work'],row['power'],row['fx'])==(0,0,0)


def impulse(b):
    start=b.project('forcerail-cart')['world'][0]
    first=trial(b,1)
    assert first['impulse']==first['change']==first['momentum']==6.4
    assert first['x']==2.56 and first['before']==0
    assert b.project('forcerail-cart')['world'][0]>start+1.3
    b.drag('forcerail-adjust','forcerail-adjust-max')
    assert b.state()['params']['force']>=95
    second=trial(b,2)
    assert second['impulse']>first['impulse'] and second['v']>first['v']
    assert trial(b,3,True,False)==second
    return {'force':-100,'contact':10,'m':15,'v0':10},lambda row: row['impulse']==-1000 and row['momentum']==-850 and row['before']==150 and row['x']<0


def hoist(b):
    init=b.project('forcerail-drive')['world'][1]
    first=trial(b,1)
    assert first['acc']==4.16925 and first['tension']==5.64075 and first['frictionForce']==1.4715
    assert b.project('forcerail-drive')['world'][1]<init-.4
    b.drag('forcerail-adjust','forcerail-adjust-max')
    assert b.state()['params']['hanging']>=14
    second=trial(b,2)
    assert second['acc']>first['acc'] and second['tension']>first['tension']
    assert trial(b,3,True,False)==second
    return {'hanging':.01,'mass':25,'friction':.5},lambda row: row['acc']==row['x']==0 and row['frictionForce']==row['tension']==.0981


def cart_pair(b):
    before=b.project('forcerail-drive')['world'][0]
    tap(b,'arm')
    assert b.project('forcerail-drive')['world'][0]<before-.2
    tap(b,'start')
    first=b.measure(1)
    close(first['contact'],20/3)
    close(first['acc'],10/3)
    assert first['x']==.3375
    b.drag('forcerail-adjust','forcerail-adjust-max')
    assert b.state()['params']['force']>=145
    second=trial(b,2)
    assert second['contact']>first['contact']
    assert trial(b,3,True,False)==second
    return {'force':0,'mass':.02,'second':25},lambda row: row['contact']==row['acc']==row['net']==0


def exercise(b,legacy):
    setup(b,legacy)
    fields,boundary={'work':work,'impulse':impulse,'table_hanging':hoist,'contact_carts':cart_pair}[b.lab](b)
    b.key('[data-practice-view="2d"]')
    for name,value in fields.items():
        b.field('[data-force-rail-field='+name+']',value)
    row=trial(b,4,True)
    assert boundary(row), row
    if b.lab=='table_hanging':
        expect(b.shell.locator('[data-force-rail-status]')).to_contain_text('Xe đứng yên')
    b.key('[data-practice-view="3d"]')
    b.ready()
    if b.touch:
        label=b.shell.locator('.practice-screen-label:visible').filter(has_text=METER[b.lab])
        meter=label.locator('.practice-screen-value')
        expect(meter).to_have_text(re.compile(r'\d+,\d{3}'))
        assert meter.evaluate('element=>element.scrollWidth<=element.clientWidth+1')
    notes={'prediction':'Dự đoán hướng lực','conclusion':'So sánh bốn số đo'}
    b.shell.locator('details:has(#practicePrediction) > summary').click()
    b.shell.locator('details:has(#practiceConclusion) > summary').click()
    for key,value in notes.items():
        b.shell.locator('[data-practice-note='+key+']').fill(value)
    b.shell.locator('#practiceGraph > summary').click()
    expect(b.shell.locator('#practicePlot circle')).to_have_count(4)
    b.page.wait_for_function("""({lab,notes})=>{
      const run=JSON.parse(localStorage.getItem('quanh-practice-'+lab+'-v1')).runs[0];
      return Object.entries(notes).every(([key,value])=>run.notes[key]===value);
    }""",arg={'lab':b.lab,'notes':notes})
    b.roundtrip(4,['forcerail-'+name for name in PARTS])
    for key,value in notes.items():
        expect(b.shell.locator('[data-practice-note='+key+']')).to_have_value(value)
    assert b.page.evaluate("(id)=>JSON.parse(localStorage.getItem('thpt-lab-v1'))[id]",b.lab)==legacy


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4188')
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
                    print(f'RUN {lab} {width}px',flush=True)
                    b=Rail(browser,args.url,lab,width,{'thpt-lab-v1':{lab:legacy}})
                    try:
                        exercise(b,legacy)
                        if args.screenshots:
                            args.screenshots.mkdir(parents=True,exist_ok=True)
                            b.canvas.screenshot(path=args.screenshots/f'{lab}-{width}.png')
                        print(f'PASS {lab} {width}px direct mount, measurement, boundary, repeat, notebook, reload and export',flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()