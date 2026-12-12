#!/usr/bin/env python3
"""Assemble, acquire, adjust, repeat and restore the eight mechanics rigs."""
import argparse
import math
import re
import runpy
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

Motion=runpy.run_path(str(Path(__file__).with_name('browser-motion-benches-three-v104.py')))['Motion']
# Physical expectations use force balance, moment balance and the measured geometry.
CASES={
    'double_incline':('Đặt vật trái','Mắc dây qua đỉnh','Gia tốc','right','acc',9.81*(math.sqrt(.5)-.5)/2,
                      {'right':5,'left':5},0),
    'free_wedge':('Gắn đối trọng nêm','Mở đệm khí','Gia tốc nêm','wedge','wedgeAcc',9.81*math.sqrt(3)/13,
                  {'wedge':.5,'angle':30},9.81/math.sqrt(3)),
    'ladder_balance':('Đặt đế ma sát','Ép sát tường','μ tối thiểu','position','minimumMu',35.5/(51*math.sqrt(3)),
                      {'position':0,'person':100},.5/(101*math.sqrt(3))),
    'beam_supports':('Lắp gối trái','Căn hai gối','Gối phải','position','rightReaction',44,
                     {'position':0,'beamWeight':0},0),
    'three_strings':('Móc lực kế trái','Buộc nút ba dây','Dây trái','left','tension1',9.81*math.cos(math.radians(50)),
                     {'left':10,'right':10,'mass':5,'capacity':150},49.05/(2*math.sin(math.radians(10)))),
    'slide_tip':('Đặt tấm ma sát','Chạm đầu đẩy','Ngưỡng','height','threshold',9.81/4,
                 {'height':.1,'width':.1,'friction':.5},9.81/2),
    'accelerating_pendulum':('Gắn thước góc','Căn phương đứng','Góc lệch','acc','tilt',math.degrees(math.atan(3/9.81)),
                             {'acc':-8},-math.degrees(math.atan(8/9.81))),
    'atwood_inertia':('Treo vật trái','Căng dây','Gia tốc','pulleyMass','acc',9.81/3.5,
                      {'pulleyMass':0,'m1':3,'m2':3},0),
}


class Rig(Motion):
    navigation_wait='commit'

    def ready(self):
        expect(self.canvas).to_be_visible(timeout=40000)
        expect(self.shell.locator('[data-practice-fit]')).to_be_visible()

    def control(self,key):
        self.key('[data-rig-action='+key+']')

    def set(self,key,value):
        self.field('[data-rig-field='+key+']',value)

    def capture(self,index):
        self.tap('rig-arm')
        self.tap('rig-start')
        return self.measure(index)


def close(v,target):
    assert abs(v-target)<5.1e-9,(v,target)


def exercise(b,screenshots,cases=CASES):
    missing,arm,meter,primary,metric,expected,boundary,limit=cases[b.lab]
    b.tap('rig-start')
    b.check_gate(missing)
    b.drag('rig-first','rig-start')
    b.check_gate('Sai vị trí lắp')
    assert not b.state()['fitted']['first']
    b.tap('rig-first')
    b.drag('rig-second','rig-second-slot')
    b.control('probe')
    assert all(b.state()['fitted'].values()),b.state()
    b.tap('rig-start')
    b.check_gate(arm)
    first=b.capture(1)
    close(first[metric],expected)
    if screenshots:
        screenshots.mkdir(exist_ok=True,parents=True)
        b.shell.locator('.practice-three-stage').screenshot(path=screenshots/f'{b.lab}-{b.page.viewport_size["width"]}.png')
    b.drag('rig-adjust','rig-adjust-max')
    assert b.state()['params'][primary]>first[primary],b.state()
    assert not b.state()['armed']
    expect(b.record).to_be_disabled()
    second=b.capture(2)
    assert first[metric]!=second[metric],(first,second)
    b.control('start')
    assert b.measure(3)==second
    b.key('[data-practice-view="2d"]')
    if b.lab=='ladder_balance':
        b.set('grip',0)
        b.control('arm')
        b.control('start')
        b.check_gate('Chân thang trượt')
        b.set('grip',.8)
    if b.lab=='three_strings':
        for k,v in {'mass':5,'left':10,'right':10,'capacity':10}.items():
            b.set(k,v)
        b.control('arm')
        b.control('start')
        b.check_gate('Lực kế quá tải')
    if b.lab=='u_tube_oscillation':
        b.set('liquidLength',.2)
        b.set('amplitude',.05)
        b.control('arm')
        b.control('start')
        b.check_gate('Mặt nước chạm đoạn cong')
        b.set('amplitude',.02)
    for name,value in boundary.items():
        b.set(name,value)
    b.control('arm')
    b.control('start')
    last=b.measure(4)
    close(last[metric],limit)
    if b.lab=='slide_tip':
        assert last['mode']==2
        expect(b.shell.locator('[data-rig-status]')).to_contain_text('Hai ngưỡng trùng nhau')
    b.key('[data-practice-view="3d"]')
    b.ready()
    if b.touch:
        label=b.shell.locator('.practice-screen-label:visible').filter(has_text=meter).first
        value=label.locator('.practice-screen-value')
        expect(value).to_have_text(re.compile(r'\d+,\d{3}'))
        assert value.evaluate('node=>parseFloat(getComputedStyle(node).fontSize)>=13&&node.scrollWidth<=node.clientWidth+1')
    notes={'prediction':'Dự đoán trước khi ghép dụng cụ','conclusion':'Đối chiếu các giá trị ở hai biên'}
    for selector in ['practicePrediction','practiceConclusion']:
        b.shell.locator('details:has(#'+selector+') > summary').click()
    for key,copy in notes.items():
        b.shell.locator('[data-practice-note='+key+']').fill(copy)
    b.shell.locator('#practiceGraph > summary').click()
    expect(b.shell.locator('#practicePlot circle')).to_have_count(4)
    b.page.wait_for_function("""({lab,notes})=>{
      const {runs}=JSON.parse(localStorage.getItem('quanh-practice-'+lab+'-v1'));
      return Object.entries(notes).every(([key,text])=>runs[0].notes[key]===text);
    }""",arg={'lab':b.lab,'notes':notes})
    b.roundtrip(4,['rig-first','rig-second','rig-probe'])
    for key,copy in notes.items():
        expect(b.shell.locator('[data-practice-note='+key+']')).to_have_value(copy)


def main(cases=CASES,description=__doc__):
    parser=argparse.ArgumentParser(description=description)
    parser.add_argument('--url',default='http://127.0.0.1:4191')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--angle',default='d3d11')
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=cases,action='append')
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in args.lab or cases:
                    print(f'RUN {lab} {width}px',flush=True)
                    rig=Rig(browser,args.url,lab,width)
                    try:
                        exercise(rig,args.screenshots,cases)
                        print(f'PASS {lab} {width}px fit, guards, formula, repeat, boundary, 2D, 3D, notes, reload, CSV, JSON',flush=True)
                    finally:
                        rig.context.close()
        finally:
            browser.close()


if __name__=='__main__':
    main()
