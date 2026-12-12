#!/usr/bin/env python3
"""Take six-channel polarimeter readings in the main WebGL lesson."""

import argparse
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Bench=runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']


def run(b):
    b.blocked('wave-read')
    b.tool('wave-fit-plate')
    b.tool('wave-fit-meter')
    b.tool('wave-source')
    b.blocked('wave-zero')
    b.tool('wave-source')
    b.tool('wave-zero')
    b.tool('wave-source')
    b.tool('wave-channel-4')
    b.blocked('wave-read')
    assert b.state()['samples']==0
    b.tool('wave-fit-quarter')
    b.drag('wave-retarder-angle','wave-angle-45')
    assert abs(b.state()['angleDeg']-45)<=4,b.state()
    b.field('[data-wave-plate-field=angleDeg]',45)
    for i in range(6):
        b.tool('wave-channel-'+str(i))
        b.tool('wave-read')
        assert b.state()['samples']==(1<<(i+1))-1,(i,b.state())
    first=b.save(1)
    assert first['angleDeg']==45 and first['phaseDeg']==90 and first['stokes3']==1
    assert (first['right'],first['left'],first['ellipticityDeg'])==(1,0,45)
    expect(b.shell.locator('[data-wave-plate-axis]')).to_contain_text(
        'major axis is undefined' if b.touch else 'Không có trục lớn duy nhất')
    b.drag('wave-phase','wave-phase-270')
    assert abs(b.state()['phaseDeg']-270)<=10,b.state()
    expect(b.record).to_be_disabled()
    b.field('[data-wave-plate-field=phaseDeg]',270)
    for i in range(6):
        b.tool('wave-channel-'+str(i))
        b.tool('wave-read')
    second=b.save(2)
    assert second['phaseDeg']==270 and second['stokes3']==-1
    assert (second['right'],second['left'],second['ellipticityDeg'])==(0,1,-45)
    b.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(b.canvas).to_have_count(0)
    b.field('[data-wave-plate-field=angleDeg]',0)
    b.field('[data-wave-plate-field=phaseDeg]',360)
    channel=b.shell.locator('[data-wave-plate-field=channel]')
    sample=b.shell.locator('[data-wave-plate-action=sample]')
    for i in range(6):
        channel.press('Home')
        for _ in range(i):
            channel.press('ArrowDown')
        sample.press('Enter')
    third=b.save(3)
    assert third['angleDeg']==0 and third['phaseDeg']==360 and third['stokes3']==0
    assert (third['horizontal'],third['vertical'],third['ellipticityDeg'])==(1,0,0)
    b.shell.locator('[data-practice-view="3d"]').press('Enter')
    b.wait_for_3d()
    assert b.state()['samples']==63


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
                bench=Bench(browser,args.url,'wave_plate',width)
                try:
                    run(bench)
                    bench.finish(3,'right (I₀)',args.evidence / f'wave-plate-{width}.png' if args.evidence else None)
                    print(f'PASS wave plate {width}px: rotation, retardance, six channels, circular handedness, 2D, reload and CSV/JSON',flush=True)
                finally:
                    bench.context.close()
        finally:
            browser.close()
