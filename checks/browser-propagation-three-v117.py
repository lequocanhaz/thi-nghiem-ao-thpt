#!/usr/bin/env python3
"""Exercise timed propagation, measuring tools and notebook on three primary WebGL routes."""

import argparse
import math
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


Bench=runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']


def close(a,b,epsilon=1e-7):
    assert math.isclose(a,b,rel_tol=9e-7,abs_tol=epsilon),(a,b)


def wait_for_arrival(b,tool):
    b.tool(tool)
    expect(b.record).to_be_disabled()
    expect(b.shell.locator('[data-prop-progress]')).to_have_js_property('value',1,timeout=9000)
    assert b.state()['stage']=='ready',b.state()


def fixed(b):
    b.blocked('fixed-lever')
    b.tool('fixed-lock')
    b.tool('fixed-probe')
    b.blocked('fixed-read')
    b.drag('fixed-clamp','fixed-clamp-90')
    assert b.state()['clamp20']>=87,b.state()
    b.field('[data-prop-setting=clamp20]',4.50)
    wait_for_arrival(b,'fixed-lever')
    for count,distance,phase in [(1,0,90),(2,.5,90),(3,3,180),(4,3,180)]:
        if count in (1,2,3):
            b.drag('fixed-distance','fixed-distance-'+str(round(20*distance)))
            assert abs(b.state()['distance20']-round(20*distance))<=2,b.state()
        b.field('[data-prop-setting=distance20]',distance)
        b.field('[data-prop-setting=phaseDeg]',phase)
        row=b.click_read('fixed-read',count)
        incident=math.cos(math.radians(phase)+math.pi*distance)
        reflected=-math.cos(math.radians(phase)-math.pi*distance)
        close(row['incidentCm'],incident)
        close(row['reflectedCm'],reflected)
        close(row['totalCm'],incident+reflected)
    return 4,'totalCm (cm)'


def water(b):
    b.blocked('packet-trigger')
    for tool in ('packet-fill','packet-fit-a','packet-fit-b'):
        b.tool(tool)
    b.drag('packet-gate-b','packet-gate-b-12')
    assert abs(b.state()['gateB20']-12)<=3,b.state()
    b.blocked('packet-trigger')
    b.drag('packet-gate-b','packet-gate-b-56')
    assert b.state()['gateB20']>=53,b.state()
    b.field('[data-prop-setting=gateB20]',2.8)
    for count,depth in enumerate((.02,.2,2,2),1):
        if count==3:
            b.drag('packet-depth','packet-depth-100')
            assert b.state()['depth50']>=96,b.state()
        b.field('[data-prop-setting=depth50]',depth)
        wait_for_arrival(b,'packet-trigger')
        row=b.click_read('packet-read',count)
        k=2*math.pi
        omega=lambda q:math.sqrt(9.81*q*math.tanh(q*depth))
        phase=omega(k)/k
        group=(omega(k+.0005)-omega(k-.0005))/.001
        close(row['arrivalAS'],.6/group,.000051)
        close(row['arrivalBS'],2.8/group,.000051)
        close(row['carrierPeriodS'],1/phase,.000051)
        close(row['groupMps'],2.2/(row['arrivalBS']-row['arrivalAS']))
    return 4,'groupMps (m/s)'


def cable(b):
    b.blocked('line-trigger')
    for tool in ('line-load','line-fit-coupler','line-fit-load-probe'):
        b.tool(tool)
    b.blocked('line-read')
    b.drag('line-coupler','line-coupler-40')
    assert b.state()['coupler10']>=38,b.state()
    b.field('[data-prop-setting=coupler10]',4)
    for count,load,position in [(1,25,4),(2,50,0),(3,100,0),(4,100,0)]:
        if count==2:
            b.drag('line-coupler','line-coupler-0')
            assert b.state()['coupler10']<=2,b.state()
        b.field('[data-prop-setting=coupler10]',position)
        b.field('[data-prop-setting=loadOhm]',load)
        wait_for_arrival(b,'line-trigger')
        row=b.click_read('line-read',count)
        reflection=(load-50)/(load+50)
        close(row['reflection'],reflection)
        close(row['reflectedV'],5*reflection)
        close(row['loadV'],5*(1+reflection))
        close(row['powerFraction'],1-reflection**2)
        close(row['returnDelayNs'],(8-2*position)/.2)
    return 4,'reflectedV (V)'


LABS={'reflection_wave':fixed,'dispersive_packet':water,'transmission_reflection':cable}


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
                        evidence=args.evidence / f'{lab}-{width}.png' if args.evidence else None
                        b.finish(count,column,evidence)
                        print(f'PASS {lab} {width}px: actual timed launch, drag, blocked states, numeric readings and notebook exports',flush=True)
                    except Exception as err:
                        print(f'{lab} {width}px failed: {err}',flush=True)
                        raise
                    finally:
                        b.context.close()
        finally:
            browser.close()
