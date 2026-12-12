#!/usr/bin/env python3
"""Operate each diffraction aperture bench and optical fiber on the main route."""
import argparse
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Base = runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']
CASES = ('finite_double_slit', 'resolving_power', 'fiber_acceptance')


class Bench(Base):
    def __init__(self,browser,url,lab,width):
        self.warnings=[]
        def collect(message):
            if 'Could not open the experiment in 3D' in message.text:
                self.warnings.append([arg.evaluate('value => value instanceof Error ? value.stack : value')
                                      for arg in message.args])
        self.collect=collect
        super().__init__(browser,url,lab,width)

    def wait_for_3d(self):
        if not hasattr(self, 'bad_assets'):
            self.bad_assets = []
            self.page.on('console',self.collect)
            self.page.on('requestfailed', lambda request: self.bad_assets.append((request.url,request.failure))
                         if '/l3/' in request.url and request.failure != 'net::ERR_ABORTED' else None)
        try:
            expect(self.canvas).to_be_visible(timeout=55000)
        except AssertionError as problem:
            raise AssertionError(f'{problem}\n{self.bad_assets}\n{self.errors}\n{self.warnings}') from problem
        super().wait_for_3d()


def setting(b,key,value):
    b.field(f'[data-aperture-setting={key}]',value)


def read_2d(b,count,**settings):
    b.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(b.canvas).to_have_count(0)
    for key,value in settings.items():
        setting(b,key,value)
    b.shell.locator('[data-aperture-action=read]').press('Enter')
    row=b.save(count)
    b.shell.locator('[data-practice-view="3d"]').press('Enter')
    b.wait_for_3d()
    return row


def exercise(b):
    b.blocked('apt-read')
    for key in ('source','optic','detector'):
        b.tool('apt-fit-'+key)
        assert b.state()[key],(key,b.state())
    b.tool('apt-power')
    b.blocked('apt-read')
    b.tool('apt-align')
    assert b.state()['aligned'] and b.state()['lit'],b.state()
    key,target,tolerance={
        'finite_double_slit':('position',340,85),
        'resolving_power':('spacing',350,120),
        'fiber_acceptance':('incidence',500,95),
    }[b.lab]
    previous=b.state()[key]
    b.drag('apt-'+key,f'apt-{key}-{target}')
    value=b.state()[key]
    assert value!=previous and abs(value-target)<=tolerance,(key,previous,value,target)
    if b.lab=='finite_double_slit':
        setting(b,'position',0)
        p=b.click_read('apt-read',1)
        assert (p['intensity'],p['envelope'],p['order'])==(1,1,0),p
        setting(b,'position',1)
        p=b.click_read('apt-read',2)
        assert abs(p['intensity']-.8958658)<1e-7,p
        p=read_2d(b,3,position=5,width=.11,separation=.55)
        assert p['intensity']==p['envelope']==0 and abs(p['order']-5)<.0001,p
        return 'positionMM (mm)','Intensity'
    if b.lab=='resolving_power':
        setting(b,'spacing',20)
        p=b.click_read('apt-read',1)
        assert p['thresholdURad']==33.55 and p['resolved']==0,p
        setting(b,'diameter',40)
        p=b.click_read('apt-read',2)
        assert p['thresholdURad']==16.775 and p['resolved']==1,p
        p=read_2d(b,3,diameter=1,wavelength=750,spacing=1500)
        assert p['thresholdURad']==915 and p['resolved']==1,p
        return 'thresholdURad (µrad)','Rayleigh limit'
    setting(b,'incidence',25)
    p=b.click_read('apt-read',1)
    assert p['coupled']==1 and abs(p['aperture']-.5385165)<1e-7,p
    setting(b,'incidence',50)
    p=b.click_read('apt-read',2)
    assert p['coupled']==0,p
    p=read_2d(b,3,core=1.6,cladding=1.3,incidence=50)
    assert p['coupled']==1 and abs(p['aperture']-.9327379)<1e-7,p
    return 'incidenceDeg (°)','Guided'


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=CASES)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in ((args.width,) if args.width else (1280,390,320)):
                for lab in ((args.lab,) if args.lab else CASES):
                    b=Bench(browser,args.url,lab,width)
                    try:
                        csv_key, label=exercise(b)
                        if b.touch:
                            expect(b.shell.locator('.practice-screen-label').filter(has_text=label)).to_be_visible()
                        evidence=args.screenshots/f'{lab}-{width}.png' if args.screenshots else None
                        b.finish(3,csv_key,evidence)
                        assert not b.bad_assets,b.bad_assets
                        print(f'PASS {lab} {width}px direct fitting, probe motion, guards, repeated measurement, shared 2D and archive',flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()
