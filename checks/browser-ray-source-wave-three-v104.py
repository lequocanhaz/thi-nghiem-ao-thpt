#!/usr/bin/env python3
"""Exercise eight primary optical and wave WebGL labs in Chrome."""

import argparse
import csv
import json
import math
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Bench(runpy.run_path(str(Path(__file__).with_name('browser-wave-optics-three-v103.py')))['Bench']):
    navigation_wait='commit'

    def click_read(self,tool,count):
        self.tool(tool)
        return self.save(count)

    def setting(self,name,value):
        self.shell.locator('[data-image-setting='+name+']').select_option(str(value))

    def image_step(self,key,wanted):
        self.field('[data-image-readout='+key+']',wanted/10)
        assert self.state()[key]==wanted

    def image_aim(self,key,wanted,source=None,target=None):
        if source:
            before=self.state()[key]
            self.drag(source,target)
            moved=self.state()[key]
            assert before!=moved and abs(moved-wanted)<100,(key,before,moved,wanted)
        self.image_step(key,wanted)

    def finish(self,count,key,evidence):
        before=self.stored()
        if evidence:
            self.prepare()
            self.shell.locator('.practice-three-stage').screenshot(path=str(evidence))
        self.page.reload(wait_until=self.navigation_wait)
        self.wait_for_3d()
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        assert before==self.stored()
        self.shell.locator('[data-practice-view="2d"]').press('Enter')
        expect(self.canvas).to_have_count(0)
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        self.shell.locator('[data-practice-view="3d"]').press('Enter')
        self.wait_for_3d()
        assert before==self.stored()
        with self.page.expect_download() as event:
            self.shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(event.value.path()).read_text(encoding='utf-8'))==before
        with self.page.expect_download() as event:
            self.shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(event.value.path()).open(encoding='utf-8-sig',newline='') as file:
            header,*rows=csv.reader(file)
        assert key in header and len(rows)==count
        assert not self.errors,self.errors
        assert self.page.evaluate('document.documentElement.scrollWidth<=visualViewport.width+1')


def reflection(b):
    for tool in ('reflection-fit-mirror','reflection-fit-detector','reflection-light'):
        b.tool(tool)
    expect(b.record).to_be_disabled()
    b.drag('reflection-detector','reflection-detector-30')
    assert abs(b.state()['detectorDeg']-30)<=3,b.state()
    for count,angle in enumerate((15,30,-30),1):
        if count==2:
            b.drag('reflection-mirror','reflection-mirror-30')
            assert abs(b.state()['mirrorDeg']-30)<=3,b.state()
        b.field('[data-reflection-angle=mirror]',angle)
        b.field('[data-reflection-angle=detector]',angle*2)
        assert b.save(count)=={'incidenceDeg':abs(angle),'reflectionDeg':abs(angle)}
    return 3,'reflectionDeg (°)'


def refraction(b):
    tir=b.lab=='tir'
    b.blocked('snell-power')
    for tool in ('snell-fit-source','snell-fit-detector',*(['snell-fit-collector'] if tir else []),'snell-power'):
        b.tool(tool)
    expect(b.record).to_be_disabled()
    b.drag('snell-source','snell-source-60')
    assert abs(b.state()['sourceDeg']-60)<=3,b.state()
    b.drag('snell-detector','snell-detector-50')
    key='reflectedDeg' if tir else 'transmittedDeg'
    assert abs(b.state()[key]-50)<=3,b.state()
    for count,angle in enumerate((41,42,60) if tir else (30,0,60),1):
        result=math.degrees(math.asin(math.sin(math.radians(angle))/1.33)) if not tir else angle
        b.field('[data-snell-angle=sourceDeg]',angle)
        b.field('[data-snell-angle='+key+']',round(result))
        row=b.save(count)
        if tir:
            expected=100
            if angle==41:
                a=math.radians(angle)
                r=math.asin(1.5*math.sin(a))
                expected=round(50*((1.5*math.cos(a)-math.cos(r))/(1.5*math.cos(a)+math.cos(r)))**2+
                               50*((math.cos(a)-1.5*math.cos(r))/(math.cos(a)+1.5*math.cos(r)))**2,1)
            assert (row['incidenceDeg'],row['reflectedPct'])==(angle,expected),row
        else:
            assert (row['incidenceDeg'],row['refractionDeg'])==(angle,round(result)),row
    return 3,'reflectedPct (%)' if tir else 'refractionDeg (°)'


def image_setup(b):
    b.blocked('image-read')
    for tool in ('image-source','image-optic','image-detector','image-power'):
        b.tool(tool)
    b.blocked('image-read')


def mirror(b):
    image_setup(b)
    b.image_aim('positionTenth',400,'spherical-screen','spherical-screen-40')
    row=b.click_read('image-read',1)
    assert (row['imageCm'],row['magnification'])==(40,-1)
    b.image_aim('objectTenth',200,'spherical-object','spherical-object-20')
    b.blocked('image-read')
    b.image_aim('objectTenth',100,'spherical-object','spherical-object-10')
    b.tool('spherical-pin')
    b.image_aim('positionTenth',-200,'spherical-screen','spherical-screen--20')
    row=b.click_read('image-read',2)
    assert (row['imageCm'],row['magnification'])==(-20,2)
    b.setting('focalCm',-20)
    b.image_aim('objectTenth',200,'spherical-object','spherical-object-20')
    b.image_aim('positionTenth',-100,'spherical-screen','spherical-screen--10')
    row=b.click_read('image-read',3)
    assert (row['imageCm'],row['magnification'])==(-10,.5)
    return 3,'imageCm (cm)'


def prism(b):
    image_setup(b)
    b.drag('prism-angle','prism-angle-60')
    assert abs(b.state()['incidenceTenth']-600)<50,b.state()
    b.drag('prism-detector','prism-detector-55')
    assert abs(b.state()['detectorTenth']-550)<30,b.state()
    for count,dispersion in enumerate((.04,0),1):
        if count==2:
            b.setting('dispersionMils',0)
        targets=[]
        for color,sign in [('red',-1),('violet',1)]:
            b.tool('prism-'+color)
            inc=math.degrees(math.asin((1.5+sign*dispersion/2)*math.sin(math.radians(25))))
            deviation=2*inc-50
            targets.append(deviation)
            for key,target,anchor in [('incidenceTenth',round(10*inc),'prism-angle-39'),
                                      ('detectorTenth',round(10*deviation),'prism-detector-28')]:
                if abs(b.state()[key]-target)>50:
                    b.drag('prism-angle' if key.startswith('incidence') else 'prism-detector',anchor)
                b.image_step(key,target)
            b.tool('image-read')
        row=b.save(count)
        assert abs(row['redDeg']-targets[0])<.051 and abs(row['violetDeg']-targets[1])<.051,row
    b.setting('apexDeg',70)
    b.drag('prism-angle','prism-angle-0')
    b.blocked('image-read')
    return 2,'spreadDeg (°)'


def points(b):
    optical=b.lab=='inverse_square_light'
    b.blocked('source-read')
    for tool in ('source-fit','source-fit-detector','source-power'):
        b.tool(tool)
    b.blocked('source-zero')
    for tool in ('source-power','source-zero','source-power'):
        b.tool(tool)
    b.blocked('source-read')
    b.tool('receiver-latch')
    key='illuminanceLx' if optical else 'intensityMicroWm2'
    initial=2 if optical else 5
    distance=(initial,initial*2,.05 if optical else .10)
    for count,d in enumerate(distance,1):
        if count==2:
            before=b.state()['distanceTicks']
            b.drag('source-distance','source-far')
            assert b.state()['distanceTicks']>before,b.state()
        b.field('[data-point-source-position]',d)
        row=b.click_read('source-read',count)
        result=(100 if optical else .01*1e6/(4*math.pi))/d**2
        assert row['distanceM']==d and math.isclose(row[key],result,rel_tol=5e-7),row
    return 3,'distanceM (m)'


def wave(b):
    b.blocked('wave-emit')
    b.drag('wave-detector','wave-position-1.5')
    assert abs(b.state()['detectorMm']-1500)<=50,b.state()
    for count,distance,tension in [(1,1.5,90),(2,.3,160),(3,2.8,40)]:
        b.field('[data-wave-position]',distance)
        b.shell.locator('[data-wave-tension]').select_option(str(tension))
        b.tool('wave-emit')
        expect(b.record).to_be_disabled()
        expect(b.shell.locator('[data-wave-count]')).to_have_text('2 / 2',timeout=8000)
        row=b.save(count)
        speed=(tension/40)**.5
        assert row['distanceM']==distance and row['travelTimeS']==round(distance/speed,3),row
    return 3,'travelTimeS (s)'


def grating(b):
    b.blocked('grating-read')
    for tool in ('grating-fit','grating-fit-receiver','grating-light'):
        b.tool(tool)
    b.blocked('grating-read')
    b.drag('grating-detector','grating-detector-16')
    assert abs(b.state()['angleTenth']-160)<20,b.state()
    b.field('[data-grating-field=angleTenth]',16)
    first=b.click_read('grating-read',1)
    assert (first['minimumNm'],first['resolved'])==(1.1,0),first
    b.drag('grating-mask','grating-mask-1000')
    assert abs(b.state()['slits']-1000)<=200,b.state()
    b.field('[data-grating-field=slits]',1100)
    b.field('[data-grating-field=differenceTicks]',.5)
    exact=b.click_read('grating-read',2)
    assert (exact['minimumNm'],exact['resolved'])==(.5,1),exact
    b.shell.locator('[data-grating-field=order]').select_option('3')
    b.blocked('grating-read')
    b.drag('grating-detector','grating-detector-56')
    assert abs(b.state()['angleTenth']-560)<20,b.state()
    angle=round(math.degrees(math.asin(3*550/2000)),1)
    b.field('[data-grating-field=angleTenth]',angle)
    b.field('[data-grating-field=slits]',2000)
    fourth=b.click_read('grating-read',3)
    assert fourth['resolution']==6000 and abs(fourth['minimumNm']-550/6000)<.00005,fourth
    return 3,'minimumNm (nm)'


LABS={'reflection':reflection,'refraction':refraction,'tir':refraction,'mirror':mirror,'prism':prism,
      'inverse_square_light':points,'intensity_distance':points,'wave':wave,'grating_resolution':grating}


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=LABS)
    parser.add_argument('--evidence',type=Path)
    args=parser.parse_args()
    if args.evidence:
        args.evidence.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            for lab in (args.lab,) if args.lab else LABS:
                for width in (args.width,) if args.width else (1280,390,320):
                    bench=Bench(browser,args.url,lab,width)
                    try:
                        count,key=LABS[lab](bench)
                        bench.finish(count,key,args.evidence / f'{lab}-{width}.png' if args.evidence else None)
                        print(f'PASS {lab} {width}px: WebGL, {count} readings and measured inputs, invalid, reload, 2D/3D and exports',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
