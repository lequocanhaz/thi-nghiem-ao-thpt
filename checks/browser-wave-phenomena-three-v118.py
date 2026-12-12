#!/usr/bin/env python3
"""Check three new wave labs on their main WebGL pages in Chrome."""

import argparse
import math
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


Bench=runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']


def close(actual,expected):
    assert math.isclose(actual,expected,rel_tol=8e-7,abs_tol=1e-7),(actual,expected)


def wait(b,tool):
    b.tool(tool)
    expect(b.record).to_be_disabled()
    expect(b.shell.locator('[data-wave-phenomenon-progress]')).to_have_js_property('value',1,timeout=10000)
    assert b.state()['phase']=='ready',b.state()


def dial(b,field,value):
    b.field('[data-wave-phenomenon-field='+field+']',value)


def standing(b):
    b.blocked('standing-launch')
    for tool in ['standing-fit-left','standing-fit-right','standing-fit-probe']:
        b.tool(tool)
    b.blocked('standing-read')
    wait(b,'standing-launch')
    for count,x,source,strobe in [(1,.5,0,0),(2,2,0,0),(3,2,180,90),(4,.5,180,90),(5,.5,180,90)]:
        if count in (2,4):
            b.drag('standing-phase-probe','standing-phase-probe-'+str(round(x*50)))
            assert abs(b.state()['position50']-round(x*50))<=4,b.state()
        if count==3:
            b.drag('standing-phase-shifter','standing-phase-setting-180')
            assert abs(b.state()['sourcePhase']-180)<=12,b.state()
            dial(b,'sourcePhase',source)
            b.blocked('standing-read')
            wait(b,'standing-launch')
        dial(b,'position50',x)
        dial(b,'strobePhase',strobe)
        reading=b.click_read('standing-read',count)
        signed_envelope=2*math.cos(math.pi*x+math.radians(source)/2)
        close(reading['amplitudeCm'],abs(signed_envelope))
        close(reading['instantCm'],signed_envelope*math.cos(math.radians(strobe)+math.radians(source)/2))
    return 5,'amplitudeCm (cm)'


def packet(b):
    b.blocked('packet-run')
    for tool in ['packet-fit-a','packet-fit-b','packet-fit-eye']:
        b.tool(tool)
    b.blocked('packet-observe')
    for count,x,spacing,strobe in [(1,0,.5,3.4),(2,-3,.5,3.4),(3,3,2,3.4),(4,1.5,2,3.4),(5,1.5,2,3.4)]:
        if count in (2,3,4):
            b.drag('packet-x','packet-x-'+str(round(x*10)))
            assert abs(b.state()['position10']-round(x*10))<=3,b.state()
        if count==3:
            b.drag('packet-delta','packet-delta-20')
            assert b.state()['separation10']>=18,b.state()
        dial(b,'position10',x)
        dial(b,'separation10',spacing)
        dial(b,'strobe10',strobe)
        wait(b,'packet-run')
        row=b.click_read('packet-observe',count)
        relative=x-strobe+3.4
        close(row['arrivalS'],x+3.4)
        close(row['groupMps'],1)
        close(row['envelope'],2*abs(math.cos(spacing*relative/2)))
        close(row['instant'],math.cos((4+spacing/2)*relative)+math.cos((4-spacing/2)*relative))
    return 5,'arrivalS (s)'


def mach(b):
    b.blocked('mach-trigger')
    b.tool('mach-fit-source')
    b.tool('mach-fit-receiver')
    b.blocked('mach-read')
    for count,value,speed,anchor in [(1,1.5,343,42),(2,1.1,343,65),(3,3,343,20),(4,3,360,20),(5,3,360,20)]:
        dial(b,'mach10',value)
        dial(b,'soundMps',speed)
        wait(b,'mach-trigger')
        if count<=3:
            b.blocked('mach-read')
            b.drag('mach-angle','mach-angle-'+str(anchor))
            assert abs(b.state()['bearing10']-anchor*10)<=30,b.state()
        measured=round(math.degrees(math.asin(1/value)),1)
        dial(b,'bearing10',measured)
        reading=b.click_read('mach-read',count)
        close(reading['halfAngleDeg'],measured)
        close(reading['sinAngle'],math.sin(math.radians(measured)))
        close(reading['sourceMps'],value*speed)
        close(reading['inferredMps'],speed/math.sin(math.radians(measured)))
    return 5,'halfAngleDeg (°)'


LABS={'standing_phase':standing,'wave_packet':packet,'mach_cone':mach}


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4179')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=LABS)
    parser.add_argument('--angle',default='swiftshader')
    parser.add_argument('--evidence',type=Path)
    args=parser.parse_args()
    if args.evidence:
        args.evidence.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            for lab in (args.lab,) if args.lab else LABS:
                for width in (args.width,) if args.width else (1280,390,320):
                    b=Bench(browser,args.url,lab,width)
                    try:
                        count,column=LABS[lab](b)
                        image=args.evidence / f'{lab}-{width}.png' if args.evidence else None
                        b.finish(count,column,image)
                        print(f'PASS {lab} {width}px: sources, physical drag, timed launch, observations, 2D/3D, reload and exports',flush=True)
                    except Exception as failure:
                        print(f'{lab} {width}px failed: {failure}',flush=True)
                        raise
                    finally:
                        b.context.close()
        finally:
            browser.close()
