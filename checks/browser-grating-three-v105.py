#!/usr/bin/env python3
"""Exercise diffraction-grating mounting, angular readings and notebook in WebGL."""

import argparse
import math
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


Bench=runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']


def run(b):
    b.blocked('diffraction-read')
    for tool in ('diffraction-fit','diffraction-detector'):
        b.tool(tool)
    b.blocked('diffraction-read')
    b.tool('diffraction-power')
    b.blocked('diffraction-read')
    b.drag('grating-bearing','diffraction-bearing-16')
    assert abs(b.state()['bearingTenth']-160)<20,b.state()
    b.field('[data-grating-setting=bearingTenth]',16)
    first=b.click_read('diffraction-read',1)
    assert first['angleDeg']==16 and first['measuredWavelengthNm']==round(2000*math.sin(math.radians(16)),1),first

    b.shell.locator('[data-grating-setting=order]').select_option('2')
    b.blocked('diffraction-read')
    angle=round(math.degrees(math.asin(2*550/2000)),1)
    b.field('[data-grating-setting=bearingTenth]',angle)
    second=b.click_read('diffraction-read',2)
    assert second['angleDeg']==angle and abs(second['measuredWavelengthNm']-550)<1,second

    b.field('[data-grating-setting=lines]',1000)
    b.field('[data-grating-setting=wavelengthNm]',500)
    b.shell.locator('[data-grating-setting=order]').select_option('3')
    b.blocked('diffraction-read')
    expect(b.shell.locator('[data-grating-feedback]')).to_contain_text('absent' if b.touch else 'không tồn tại')
    b.shell.locator('[data-grating-setting=order]').select_option('2')
    b.drag('grating-bearing','diffraction-bearing-90')
    assert b.state()['bearingTenth']>=886,b.state()
    b.field('[data-grating-setting=bearingTenth]',90)
    third=b.click_read('diffraction-read',3)
    assert third['angleDeg']==90 and third['measuredWavelengthNm']==500 and third['spacingUm']==1,third

    b.shell.locator('[data-practice-view="2d"]').press('Enter')
    receiver=b.shell.locator('[data-grating-receiver]')
    expect(receiver).to_have_attribute('aria-valuenow','90')
    receiver.press('ArrowLeft')
    assert b.state()['bearingTenth']==899
    expect(b.record).to_be_disabled()
    b.shell.locator('[data-practice-view="3d"]').press('Enter')
    b.wait_for_3d()
    fourth=b.click_read('diffraction-read',4)
    assert fourth['angleDeg']==89.9 and fourth['measuredWavelengthNm']==500,fourth


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--evidence',type=Path)
    args=parser.parse_args()
    if args.evidence:
        args.evidence.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                bench=Bench(browser,args.url,'grating',width)
                try:
                    run(bench)
                    bench.finish(4,'measuredWavelengthNm (nm)',args.evidence / f'grating-{width}.png' if args.evidence else None)
                    print(f'PASS grating {width}px: two diffraction orders, grazing boundary, impossible order, shared state, reload and CSV/JSON',flush=True)
                finally:
                    bench.context.close()
        finally:
            browser.close()
