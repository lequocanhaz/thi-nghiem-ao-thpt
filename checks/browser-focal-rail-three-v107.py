#!/usr/bin/env python3
"""Measure positive, negative, and afocal systems on the primary WebGL rail."""
import argparse
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Bench=runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']


def set_value(b,name,value):
    b.field(f'[data-focal-setting={name}]',value)


def drag_screen(b,distance):
    before=b.state()['screenTenth']
    b.drag('focal-carriage',f'focal-marker-{distance}')
    actual=b.state()['screenTenth']
    assert actual!=before and abs(actual-distance*10)<=5,(before,actual,distance)


def single(b):
    b.blocked('focal-read')
    for item in ('source','first','screen','power'):
        b.tool('focal-'+item)
    b.blocked('focal-read')
    drag_screen(b,25)
    set_value(b,'screenTenth',25)
    first=b.click_read('focal-read',1)
    assert first=={'labelFocusCm':25,'powerD':4,'focusCm':25},first

    set_value(b,'focalCm',5)
    set_value(b,'screenTenth',5)
    second=b.click_read('focal-read',2)
    assert second=={'labelFocusCm':5,'powerD':20,'focusCm':5},second

    set_value(b,'focalCm',-25)
    b.blocked('focal-read')
    set_value(b,'screenTenth',10)
    b.tool('focal-read')
    expect(b.record).to_be_disabled()
    drag_screen(b,30)
    set_value(b,'screenTenth',30)
    third=b.click_read('focal-read',3)
    assert third=={'labelFocusCm':-25,'powerD':-4,'focusCm':-25},third


def pair(b):
    for item in ('source','first','screen','power'):
        b.tool('focal-'+item)
    b.blocked('focal-clamped')
    b.tool('focal-second')
    b.blocked('focal-read')
    b.tool('focal-clamped')
    set_value(b,'powerSecond',1)
    drag_screen(b,20)
    set_value(b,'screenTenth',20)
    first=b.click_read('focal-read',1)
    assert first=={'firstD':4,'secondD':1,'powerD':5,'focusSide':1},first

    b.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(b.canvas).to_have_count(0)
    set_value(b,'powerSecond',-4)
    read=b.shell.locator('[data-focal-action=read]')
    set_value(b,'screenTenth',10)
    read.press('Enter')
    expect(b.record).to_be_disabled()
    set_value(b,'screenTenth',30)
    read.press('Enter')
    second=b.save(2)
    assert second=={'firstD':4,'secondD':-4,'powerD':0,'focusSide':0},second
    expect(b.shell.locator('[data-focal-result]')).to_have_text('0 D · '+('Afocal' if b.touch else 'Vô tiêu'))
    b.shell.locator('[data-practice-view="3d"]').press('Enter')
    b.wait_for_3d()
    assert b.state()['far']['gap']==b.state()['near']['gap']==40

    set_value(b,'powerSecond',-8)
    b.tool('focal-read')
    expect(b.record).to_be_disabled()
    drag_screen(b,10)
    set_value(b,'screenTenth',10)
    third=b.click_read('focal-read',3)
    assert third=={'firstD':4,'secondD':-8,'powerD':-4,'focusSide':-1},third


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=('lens_power','lenses_contact'))
    parser.add_argument('--evidence',type=Path)
    args=parser.parse_args()
    if args.evidence:
        args.evidence.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            cases={'lens_power':single,'lenses_contact':pair}
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else cases:
                    bench=Bench(browser,args.url,lab,width)
                    try:
                        cases[lab](bench)
                        bench.finish(3,'powerD (D)',args.evidence / f'{lab}-{width}.png' if args.evidence else None)
                        print(f'PASS {lab} {width}px: mounting, drag, sign, same 2D state, reload and CSV/JSON',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
