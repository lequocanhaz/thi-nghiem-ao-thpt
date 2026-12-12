#!/usr/bin/env python3
"""Run real WebGL optics procedures through their five canonical lessons."""
import argparse
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Bench=runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']


def set_value(b,name,value):
    b.field('[data-imaging-setting='+name+']',value)


def install(b,two=False):
    b.blocked('imaging-read')
    for key in ('source','first',*(['second'] if two else []),'detector','power'):
        b.tool('imaging-'+key)
    b.blocked('imaging-read')


def drag_to(b,field,distance,tolerance):
    before=b.state()[field]
    b.drag('imaging-'+field,'imaging-'+field+'-'+str(distance))
    actual=b.state()[field]
    assert actual!=before,(field,before,distance)
    assert abs(actual-tolerance[0])<=tolerance[1],(field,actual,distance)


def separated_lenses(b):
    install(b,True)
    b.tool('imaging-probe')
    drag_to(b,'screen',-30,(-300,30))
    set_value(b,'screen',-30)
    first=b.click_read('imaging-read',1)
    assert (first['intermediateCm'],first['imageVergenceD'],first['imageSide'])==(15,-3.333,-1),first

    drag_to(b,'gap',45,(450,18))
    set_value(b,'gap',45)
    b.tool('imaging-probe')
    b.tool('imaging-probe')
    set_value(b,'screen',30)
    second=b.click_read('imaging-read',2)
    assert (second['gapCm'],second['imageVergenceD'],second['imageSide'])==(45,3.333,1),second

    set_value(b,'gap',31)
    b.blocked('imaging-read')
    b.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(b.canvas).to_have_count(0)
    set_value(b,'gap',30)
    b.shell.locator('[data-imaging-setting=probe]').select_option('2')
    b.shell.locator('[data-imaging-action=read]').press('Enter')
    third=b.save(3)
    assert (third['gapCm'],third['imageVergenceD'],third['imageSide'])==(30,0,0),third
    b.shell.locator('[data-practice-view="3d"]').press('Enter')
    b.wait_for_3d()
    return 3,'imageVergenceD (m⁻¹)'


def magnifier(b):
    install(b)
    drag_to(b,'object',5,(50,4))
    set_value(b,'object',5)
    first=b.click_read('imaging-read',1)
    assert first=={'focalCm':5,'objectCm':5,'angular':5,'powerD':20},first
    set_value(b,'focal',2)
    b.blocked('imaging-read')
    set_value(b,'object',2)
    second=b.click_read('imaging-read',2)
    assert second=={'focalCm':2,'objectCm':2,'angular':12.5,'powerD':50},second
    return 2,'angular ()'


def telescope(b):
    install(b,True)
    drag_to(b,'gap',65,(650,19))
    set_value(b,'gap',65)
    first=b.click_read('imaging-read',1)
    assert first=={'objectiveCm':60,'eyepieceCm':5,'lengthCm':65,'angular':-12},first
    set_value(b,'objective',100)
    set_value(b,'eyepiece',2)
    b.blocked('imaging-read')
    set_value(b,'gap',102)
    second=b.click_read('imaging-read',2)
    assert second=={'objectiveCm':100,'eyepieceCm':2,'lengthCm':102,'angular':-50},second
    return 2,'angular ()'


def microscope(b):
    install(b,True)
    drag_to(b,'object',2,(20000,600))
    set_value(b,'object',1.0555)
    b.drag('imaging-fine-focus','imaging-fine-focus-right')
    assert 10585<=b.state()['object']<=10645,b.state()
    set_value(b,'object',1.0625)
    first=b.click_read('imaging-read',1)
    assert first=={'objectiveCm':1,'eyepieceCm':5,'objectCm':1.0625,'intervalCm':16,'linear':16,'angular':80},first
    set_value(b,'objective',.5)
    set_value(b,'eyepiece',2)
    set_value(b,'gap',22.5)
    b.blocked('imaging-read')
    set_value(b,'object',.5125)
    second=b.click_read('imaging-read',2)
    assert second=={'objectiveCm':.5,'eyepieceCm':2,'objectCm':.5125,'intervalCm':20,'linear':40,'angular':500},second
    return 2,'angular ()'


def pinhole(b):
    install(b)
    set_value(b,'marker',0)
    b.drag('imaging-pointer','imaging-pointer-15')
    assert abs(b.state()['marker']-150)<=16,b.state()
    set_value(b,'marker',15)
    first=b.click_read('imaging-read',1)
    assert first=={'objectM':2,'screenM':.3,'heightM':1,'imageCm':-15,'magnification':-.15},first
    drag_to(b,'screen',.6,(60,3))
    set_value(b,'screen',.6)
    b.blocked('imaging-read')
    set_value(b,'marker',30)
    second=b.click_read('imaging-read',2)
    assert second=={'objectM':2,'screenM':.6,'heightM':1,'imageCm':-30,'magnification':-.3},second
    set_value(b,'object',.5)
    set_value(b,'height',2)
    set_value(b,'screen',1)
    b.blocked('imaging-read')
    b.shell.locator('[data-imaging-setting=ruler]').select_option('400')
    set_value(b,'marker',400)
    third=b.click_read('imaging-read',3)
    assert third=={'objectM':.5,'screenM':1,'heightM':2,'imageCm':-400,'magnification':-2},third
    return 3,'imageCm (cm)'


CASES={case.__name__:case for case in [separated_lenses,magnifier,telescope,microscope,pinhole]}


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
                    b=Bench(browser,args.url,item,width)
                    try:
                        n,key=CASES[item](b)
                        b.finish(n,key,args.evidence / f'{item}-{width}.png' if args.evidence else None)
                        print(f'PASS {item} {width}px: assembled, direct movement, measured boundary, shared 2D and notebook',flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()
