#!/usr/bin/env python3
"""Operate the shallow-water, interference and standing-wave apparatus in Chrome."""
import argparse
import math
import runpy
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright

Base = runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']
LABS = ('water_refraction', 'interference', 'standing')


class Bench(Base):
    def wait_for_3d(self):
        if not hasattr(self, 'warnings'):
            self.warnings = []
            self.page.on('console',lambda message:self.warnings.append(message.text)
                         if message.type=='warning' and 'experiment in 3D' in message.text else None)
        try:
            expect(self.canvas).to_be_visible(timeout=42000)
            super().wait_for_3d()
        except AssertionError as problem:
            raise AssertionError(f'{problem}\n{self.errors}\n{self.warnings}') from problem


def field(b,name,value):
    b.field(f'[data-wave-field-setting={name}]',value)


def keyboard(b,count,**fields):
    b.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(b.canvas).to_have_count(0)
    for name,value in fields.items():
        field(b,name,value)
    b.shell.locator('[data-wave-field-action=read]').press('Enter')
    row=b.save(count)
    b.shell.locator('[data-practice-view="3d"]').press('Enter')
    b.wait_for_3d()
    return row


def exercise(b):
    b.blocked('fw-power')
    for part in ('driver','part','probe'):
        b.tool('fw-fit-'+part)
        assert b.state()[part],(part,b.state())
    b.blocked('fw-read')
    b.tool('fw-power')
    expect(b.record).to_be_disabled()
    assert b.state()['running'],b.state()
    if b.lab=='water_refraction':
        b.drag('fw-angle','fw-angle-560')
        assert abs(b.state()['angle']-560)<=45,b.state()
        field(b,'angle',30)
        a=b.click_read('fw-read',1)
        assert abs(a['angle2']-20.7048111)<1e-7
        field(b,'depth1',1)
        field(b,'depth2',10)
        field(b,'angle',70)
        b.blocked('fw-read')
        field(b,'angle',0)
        b0=b.click_read('fw-read',2)
        assert b0['angle2']==0 and abs(b0['speed2']-.9904544)<1e-7,b0
        c=keyboard(b,3,depth1=4,depth2=4,angle=45)
        assert c['angle2']==45 and c['lambda1']==c['lambda2'],c
        return 'angle2 (°)','Transmitted'
    if b.lab=='interference':
        b.drag('fw-probe-motion','fw-probe-88')
        assert abs(b.state()['x']-88)<=27,b.state()
        field(b,'x',0)
        a=b.click_read('fw-read',1)
        assert a['amplitude']==1 and a['delta']==0,a
        field(b,'phase',180)
        b0=b.click_read('fw-read',2)
        assert b0['amplitude']==0,b0
        c=keyboard(b,3,x=2.5,z=.35,phase=60)
        d=math.hypot(c['x']-.6,c['z'])-math.hypot(c['x']+.6,c['z'])
        expected=abs(math.cos(math.pi*(-d/.6+1/6)))
        assert abs(c['amplitude']-expected)<1e-7,c
        return 'amplitude (cm)','Amplitude'
    raise ValueError(b.lab)


def exercise_standing(browser, args, width):
    # Keep this entry point's viewport and locale while exercising both v126 media.
    suite = runpy.run_path(str(Path(__file__).with_name('browser-standing-v126.py')))
    suite['SIZES'][width] = (940, 'en-US' if width < 600 else 'vi-VN')
    with TemporaryDirectory() as tmp:
        options = argparse.Namespace(url=args.url, out=args.screenshots or Path(tmp))
        bench = suite['Bench'](browser, options, width)
        try:
            bench.check()
        finally:
            bench.page.context.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--lab',choices=LABS)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in ((args.width,) if args.width else (1280,390,320)):
                for lab in ((args.lab,) if args.lab else LABS):
                    if lab == 'standing':
                        exercise_standing(browser, args, width)
                        continue
                    bench=Bench(browser,args.url,lab,width)
                    try:
                        key,label=exercise(bench)
                        if bench.touch and lab == 'interference':
                            expect(bench.shell.locator('.rp-data div').filter(has_text=label).locator('[data-ripple-amplitude]')).to_be_visible()
                        elif bench.touch:
                            expect(bench.shell.locator('.practice-screen-label').filter(has_text=label)).to_be_visible()
                        evidence=args.screenshots/f'{lab}-{width}.png' if args.screenshots else None
                        bench.finish(3,key,evidence)
                        print(f'PASS {lab} {width}px physical fitting and motion, invalid and boundary cases, shared view and archive',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
