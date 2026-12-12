#!/usr/bin/env python3
"""Operate the field, RC and sound benches by pointing at the primary 3D instruments."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect, sync_playwright


BaseBench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']


class Bench(BaseBench):
    def ready(self):
        return self.page.locator('[data-practice-action=record]')

    def blocked(self,tool):
        self.click(tool)
        expect(self.ready()).to_be_disabled()

    def sample(self,index,tool=None):
        if tool:
            self.click(tool)
        expect(self.ready()).to_be_enabled(timeout=16000)
        self.ready().press('Enter')
        expect(self.page.locator('#practiceRows tr')).to_have_count(index)
        return self.stored()['runs'][0]['readings'][-1]['values']

    def move(self,tool,dx=0,dy=0):
        start=self.projected(tool)
        span=self.canvas.bounding_box()
        self.drag(tool,{'x':start['x']+dx*span['width'],'y':start['y']+dy*span['height']})

    def labels(self):
        labels=self.apparatus.locator('.practice-screen-label:visible')
        if self.touch:
            expect(labels.first).to_be_visible()
            assert self.apparatus.locator('.practice-screen-labels').evaluate("el=>getComputedStyle(el).pointerEvents")== 'none'
            assert labels.first.evaluate("el=>parseFloat(getComputedStyle(el).fontSize)")>=13
            assert self.canvas.evaluate("el=>el.getBoundingClientRect().width")>=250
        else:
            expect(labels).to_have_count(0)


def electric(b):
    b.blocked('field-read')
    center=b.projected('field-grid')
    b.drag('field-sourceA',center)
    assert b.state()['sourceA']=={'xM':0,'yM':0},b.state()
    b.drag('field-probe',{'x':center['x']+b.canvas.bounding_box()['width']*.125,'y':center['y']})
    first=b.sample(1,'field-read')
    probe=b.state()['probe']
    assert abs(first['fieldNPerC']-8.9875517923e9*2e-9/(probe['xM']**2+probe['yM']**2))<=1,first
    tray=b.apparatus.locator('.electric-tray [data-field-piece=probe]')
    tray.press('Enter')
    x=b.apparatus.locator('[data-field-coordinate=x]')
    y=b.apparatus.locator('[data-field-coordinate=y]')
    x.fill('0'); y.fill('0')
    place=b.apparatus.locator('[data-field-place]')
    place.press('Enter')
    b.blocked('field-read')
    x.fill('10'); y.fill('0'); place.press('Enter')
    assert b.sample(2,'field-read')['fieldNPerC']==1798
    b.verify_notebook(2)


def magnet(b):
    coil=b.name=='solenoid'
    b.blocked('magnetic-power')
    for clip,post in [('positive','A'),('negative','B')]:
        b.drag('lead-'+clip,b.projected('terminal-'+post))
    b.click('magnetic-power')
    row=b.sample(1,'magnetic-read')
    expected=math.pi*4e-7*500*2/.5*1e6 if coil else 4e-7*math.pi*2/(2*math.pi*.08)*1e6
    assert abs(row['fieldMicroT']-expected)<.051,row
    position=b.state()['positionCm']
    b.move('hall-probe',dx=.09)
    assert b.state()['positionCm']!=position
    control=b.apparatus.locator('[data-magnetic-probe]')
    control.press('Home')
    b.blocked('magnetic-read')
    if coil:
        for _ in range(30):control.press('ArrowRight')
    else:
        control.press('ArrowRight'); control.press('ArrowRight')
    b.click('hall-probe')
    assert b.sample(2,'magnetic-read')['fieldMicroT']==0
    b.verify_notebook(2)


def rc(b):
    b.blocked('rc-charge')
    for clip,post in [('orange','common'),('blue','positive'),('probe','positive')]:
        b.drag('lead-'+clip,b.projected('terminal-'+post))
    b.click('rc-charge')
    b.click('rc-quarter')
    first=b.sample(1,'rc-sample')
    assert abs(first['voltageV']-6*(1-math.exp(-.25)))<.001,first
    b.click('rc-tau')
    second=b.sample(2,'rc-sample')
    assert abs(second['voltageV']-6*(1-math.exp(-1.25)))<.001,second
    b.click('rc-discharge')
    b.click('rc-tau')
    third=b.sample(3,'rc-sample')
    assert abs(third['voltageV']-6*(1-math.exp(-1.25))*math.exp(-1))<.001,third
    b.verify_notebook(3)


def flux(b):
    b.blocked('flux-read')
    b.click('flux-north')
    b.click('flux-loop')
    assert b.sample(1,'flux-read')['fluxMicroWb']==3536
    b.move('flux-angle',dx=.11)
    assert b.state()['orientationDeg']>45
    slider=b.apparatus.locator('[data-flux-tool]')
    slider.press('Home')
    assert b.sample(2,'flux-read')['fluxMicroWb']==5000
    b.click('flux-reverse')
    assert b.sample(3,'flux-read')['fluxMicroWb']==-5000
    b.verify_notebook(3)


def doppler(b):
    source=b.name=='doppler_source'
    b.blocked('doppler-start')
    b.click('doppler-speaker'); b.click('doppler-mic')
    b.move('doppler-mic',dx=.08)
    assert b.state()['gapM']!=30,b.state()
    b.click('doppler-start')
    observed=b.sample(1)['receivedHz']
    expected=440*343/(343-30) if source else 440*(343+30)/343
    assert abs(observed-expected)<.051
    b.click('doppler-reset')
    b.apparatus.locator('[data-doppler-mic]').press('End')
    assert b.state()['gapM']==48
    speed=b.apparatus.locator('[data-doppler-setting=speed]')
    speed.fill('0'); speed.press('Tab')
    b.click('doppler-start')
    assert b.sample(2)['receivedHz']==440
    b.verify_notebook(2)


def sound(b):
    b.blocked('spl-read')
    b.click('spl-source'); b.click('spl-microphone')
    b.click('spl-source')
    b.blocked('spl-calibrate')
    b.move('spl-microphone',dy=-.075)
    assert b.state()['micCm']!=12,b.state()
    mic=b.apparatus.locator('[data-spl-mic]')
    mic.press('End')
    b.blocked('spl-calibrate')
    mic.press('Home')
    assert b.state()['micCm']==0,b.state()
    b.click('spl-calibrate'); b.click('spl-source')
    assert b.sample(1,'spl-read')['decibels']==60
    strength=b.apparatus.locator('[data-spl-level]')
    strength.fill('-12'); strength.press('Tab')
    assert b.sample(2,'spl-read')['decibels']==0
    b.verify_notebook(2)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    labs={'electric':electric,'wire_field':magnet,'solenoid':magnet,'capacitor':rc,'flux_angle':flux,
          'doppler_source':doppler,'doppler_observer':doppler,'sound_level':sound}
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--only',choices=labs)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--screenshots',type=Path)
    parser.add_argument('--angle',default='d3d11')
    args=parser.parse_args()
    with sync_playwright() as tool:
        browser=tool.chromium.launch(executable_path=args.chromium,args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            for name,test in labs.items():
                if args.only and args.only!=name:
                    continue
                for width in (args.width,) if args.width else (1280,390,320):
                    bench=Bench(browser,args.url,name,width)
                    try:
                        bench.labels()
                        test(bench)
                        bench.labels()
                        if args.screenshots:
                            bench.apparatus.locator('.practice-three-stage').screenshot(path=args.screenshots/f'{name}-main-3d-v104-{width}.png')
                    finally:
                        bench.context.close()
                    print(f'PASS {name} {width}px actual WebGL instruments, guards, readings and notebook',flush=True)
        finally:
            browser.close()
