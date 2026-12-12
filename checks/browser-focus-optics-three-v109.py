#!/usr/bin/env python3
"""Experiment with aperture, spectacle power and two kinds of aberration."""
import argparse
import math
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Bench=runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']


def put(b,key,value):
    b.field(f'[data-focus-setting={key}]',value)


def drag(b,key,target,expected,tolerance):
    before=b.state()[key]
    b.drag('focus-'+key,'focus-'+key+'-'+str(target))
    actual=b.state()[key]
    assert expected-tolerance<=actual<=expected+tolerance and actual!=before,(key,before,actual,expected)


def fit(b,extra=True):
    b.blocked('focus-read')
    for part in ('source','optic','detector','power',*(['extra'] if extra else [])):
        b.tool('focus-'+part)


def camera_defocus(b):
    fit(b,False)
    b.blocked('focus-read')
    b.tool('focus-extra')
    first=b.click_read('focus-read',1)
    assert (first['fNumber'],first['apertureMm'],first['blurMm'])==(4,12.5,.1068),first
    drag(b,'fNumber',80,80,5)
    put(b,'fNumber',8)
    second=b.click_read('focus-read',2)
    assert (second['fNumber'],second['apertureMm'],second['blurMm'])==(8,6.25,.0534),second
    drag(b,'focus',100,100,9)
    put(b,'focus',3)
    put(b,'fNumber',16)
    last=b.click_read('focus-read',3)
    assert (last['objectM'],last['focusM'],last['blurMm'])==(3,3,0),last
    return 3,'blurMm (mm)'


def eye_correction(b):
    fit(b,False)
    b.blocked('focus-read')
    drag(b,'accommodation',100,100,25)
    put(b,'accommodation',1)
    first=b.click_read('focus-read',1)
    assert (first['objectInverseM'],first['glassesD'],first['accommodationD'],first['blurMm'])==(2,0,1,0),first
    b.tool('focus-infinity')
    put(b,'accommodation',0)
    b.blocked('focus-read')
    b.tool('focus-extra')
    second=b.click_read('focus-read',2)
    assert (second['objectInverseM'],second['glassesD'],second['blurMm'])==(0,-1,0),second
    put(b,'farPoint',.2)
    b.blocked('focus-read')
    b.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(b.canvas).to_have_count(0)
    put(b,'glasses',-5)
    b.shell.locator('[data-focus-action=read]').press('Enter')
    last=b.save(3)
    assert (last['farPointM'],last['glassesD'],last['blurMm'])==(.2,-5,0),last
    b.shell.locator('[data-practice-view="3d"]').press('Enter')
    b.wait_for_3d()
    return 3,'glassesD (D)'


def spherical_focus(height,radius,index):
    vertex=radius*(1-math.sqrt(1-height**2))
    slope=math.tan(math.asin(height/index)-math.asin(height))
    return round(vertex-radius*height/slope,2)


def spherical_aberration(b):
    fit(b,False)
    b.blocked('focus-read')
    b.tool('focus-extra')
    b.blocked('focus-read')
    drag(b,'screen',30,3000,90)
    put(b,'screen',14.45)
    first=b.click_read('focus-read',1)
    assert (first['heightRatio'],first['focusCm'],first['shiftCm'])==(.4,14.45,-.55),first
    drag(b,'heightRatio',80,80,8)
    put(b,'heightRatio',.8)
    b.blocked('focus-read')
    focus=spherical_focus(.8,5,1.5)
    put(b,'screen',focus)
    second=b.click_read('focus-read',2)
    assert (second['heightRatio'],second['focusCm'])==(.8,focus) and second['shiftCm']<first['shiftCm'],second
    put(b,'heightRatio',.05)
    put(b,'radius',10)
    put(b,'index',1.2)
    far=spherical_focus(.05,10,1.2)
    put(b,'screen',far)
    last=b.click_read('focus-read',3)
    assert (last['focusCm'],last['paraxialCm'])==(far,60),last
    return 3,'shiftCm (cm)'


def chromatic_lens(b):
    fit(b,False)
    b.blocked('focus-read')
    b.tool('focus-extra')
    b.blocked('focus-read')
    drag(b,'screen',30,3000,90)
    put(b,'screen',19.48)
    first=b.click_read('focus-read',1)
    assert (first['wavelengthNm'],first['focusCm'],first['shiftMm'])==(550,19.48,0),first
    drag(b,'wavelength',400,400,12)
    put(b,'wavelength',400)
    b.blocked('focus-read')
    put(b,'screen',19.05)
    second=b.click_read('focus-read',2)
    assert (second['wavelengthNm'],second['focusCm'],second['shiftMm'])==(400,19.05,-4.3),second
    drag(b,'wavelength',700,700,12)
    put(b,'wavelength',700)
    put(b,'screen',19.68)
    last=b.click_read('focus-read',3)
    assert (last['wavelengthNm'],last['focusCm'],last['shiftMm'])==(700,19.68,2.0),last
    return 3,'shiftMm (mm)'


CASES={case.__name__:case for case in [camera_defocus,eye_correction,spherical_aberration,chromatic_lens]}


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=tuple(CASES))
    parser.add_argument('--evidence',type=Path)
    args=parser.parse_args()
    if args.evidence:
        args.evidence.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for item in (args.lab,) if args.lab else CASES:
                    bench=Bench(browser,args.url,item,width)
                    try:
                        n,key=CASES[item](bench)
                        bench.finish(n,key,args.evidence / f'{item}-{width}.png' if args.evidence else None)
                        print(f'PASS {item} {width}px: assembled, moved 3D optics, wrong setup, boundary, reload and CSV/JSON',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
