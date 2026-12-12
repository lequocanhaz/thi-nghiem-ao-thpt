#!/usr/bin/env python3
"""Exercise the primary photoelastic, plane-wave and Poynting benches in WebGL."""

import argparse
import math
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


Bench=runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']
C=299792458
EPS=8.8541878128e-12


def close(a,b):
    assert math.isclose(a,b,rel_tol=9e-8,abs_tol=1e-8),(a,b)


def film(b):
    b.blocked('photo-read')
    b.tool('photo-analyser')
    b.tool('photo-light')
    b.blocked('photo-zero')
    b.drag('photo-angle','photo-angle-90')
    assert abs(b.state()['analyserDeg']-90)<6,b.state()
    b.field('[data-fom-setting=analyserDeg]',90)
    b.tool('photo-zero')
    b.tool('photo-sample')
    b.blocked('photo-read')
    b.tool('photo-clamp')
    for count,stress in enumerate((0,20,30,30),1):
        if count in (2,3):
            b.drag('photo-stress','photo-stress-'+str(stress))
            assert abs(b.state()['stressMPa']-stress)<3,b.state()
        b.field('[data-fom-setting=stressMPa]',stress)
        reading=b.click_read('photo-read',count)
        phase=2*math.pi*(3e-6*stress)*.005/550e-9
        close(reading['phaseRad'],phase)
        close(reading['transmission'],math.sin(phase/2)**2)
    return 4,'stressMPa (MPa)'


def fields(b):
    b.blocked('em-read')
    for tool in ('em-fit-E','em-fit-B','em-power'):
        b.tool(tool)
    b.blocked('em-read')
    b.tool('em-orient-E')
    assert b.state()['electricOnY']
    b.blocked('em-read')
    b.tool('em-orient-B')
    assert b.state()['magneticOnZ']
    for count,position in enumerate((.5,0,3,3),1):
        if count in (2,3):
            b.drag('em-position','em-position-'+str(round(20*position)))
            assert abs(b.state()['position20']-round(20*position))<=2,b.state()
        b.field('[data-fom-setting=position20]',position)
        row=b.click_read('em-read',count)
        electric=30*math.cos(2*math.pi*300e6*position/C)
        close(row['electricVm'],electric)
        close(row['magneticNt'],electric*1e9/C)
        close(row['wavelengthM'],C/300e6)
    return 4,'electricVm (V/m)'


def energy(b):
    b.blocked('energy-read')
    for tool in ('energy-fit','energy-power'):
        b.tool(tool)
    b.blocked('energy-scan')
    b.tool('energy-orient')
    assert b.state()['aligned']
    b.tool('energy-read')
    expect(b.record).to_be_disabled()

    def scan():
        b.tool('energy-scan')
        expect(b.record).to_be_disabled()
        expect(b.shell.locator('[data-fom-progress]')).to_have_js_property('value',1,timeout=7000)
        assert b.state()['scan']=='done'

    scan()
    for count,phase,amplitude in [(1,0,100),(2,90,100),(3,180,100),(4,180,200)]:
        if count in (1,3):
            b.drag('energy-phase','energy-phase-'+str(phase))
            assert abs(b.state()['phaseDeg']-phase)<=10,b.state()
        b.field('[data-fom-setting=phaseDeg]',phase)
        b.field('[data-fom-setting=amplitudeVm]',amplitude)
        b.tool('energy-read')
        if count==4:
            expect(b.record).to_be_disabled()
            scan()
        row=b.save(count)
        mean=EPS*C*amplitude**2/2
        close(row['averageWm2'],mean)
        close(row['instantWm2'],2*mean*math.cos(math.radians(phase))**2)
        close(row['densityMicroJm3'],mean/C*1e6)
    return 4,'averageWm2 (W/m²)'


LABS={'photoelasticity':film,'em_plane_wave':fields,'poynting_energy':energy}


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=LABS)
    parser.add_argument('--evidence',type=Path)
    parser.add_argument('--angle',default='d3d11')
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
                        b.finish(count,column,args.evidence / f'{lab}-{width}.png' if args.evidence else None)
                        print(f'PASS {lab} {width}px: 3D mounting, drag, rejection, numeric results, 2D/3D, reload and exports',flush=True)
                    except Exception as failure:
                        print(f'{lab} {width}px failed: {failure}',flush=True)
                        raise
                    finally:
                        b.context.close()
        finally:
            browser.close()
