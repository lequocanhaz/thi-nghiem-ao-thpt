#!/usr/bin/env python3
"""Operate the canonical Carnot apparatus using mouse or CDP touch."""
import argparse
import importlib.util
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def shared_fixture():
    source=Path(__file__).with_name('browser-hydrostatics-three-v103.py')
    spec=importlib.util.spec_from_file_location('practice_browser_fixture',source)
    module=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.DIAGRAMS['carnot']='[data-carnot-stage]'
    return module.Bench


class Bench(shared_fixture()):
    def drag_stroke(self,expand):
        start=self.point('carnot:piston')
        direction=1 if expand else -1
        length=self.canvas.bounding_box()['width']*.075*direction
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for step in range(1,13):
                point={'x':start['x']+length*step/12,'y':start['y']}
                self.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(start['x']+length,start['y'],steps=12)
            self.page.mouse.up()

    def run_cycle(self,keyboard=False):
        for couple,expand in [('hot',True),('insulation',True),('cold',False),('insulation',False)]:
            if keyboard:
                link='insulated' if couple=='insulation' else couple
                self.control(f'[data-carnot-action=link][data-value={link}]').press('Enter')
                direction='expand' if expand else 'compress'
                self.control(f'[data-carnot-action=stroke][data-value={direction}]').press('Enter')
            else:
                self.tap('carnot:'+couple)
                self.drag_stroke(expand)
        expect(self.shell.locator('[data-carnot-progress]')).to_contain_text('4/4')
        expect(self.shell.locator('.carnot-corners li')).to_have_count(5)


def check(bench):
    bench.tap('carnot:read')
    expect(bench.status).to_contain_text('Hoàn thành cả bốn')
    expect(bench.record).to_be_disabled()
    bench.tap('carnot:piston')
    bench.tap('carnot:gauges')
    bench.drag_stroke(True)
    expect(bench.status).to_contain_text('tiếp xúc nguồn nóng')
    bench.tap('carnot:hot')
    bench.drag_stroke(False)
    expect(bench.status).to_contain_text('Kéo pít-tông')
    assert bench.state()['step']==0
    bench.tap('carnot:hot')
    bench.run_cycle()
    first=bench.save(1,'carnot:read')
    assert first['hotK']==600 and first['coldK']==300 and first['efficiencyPercent']==50,first
    assert first['workJ']==250 and first['heatOutJ']==250 and first['finalVolumeL']==1,first
    bench.tap('carnot:reset')
    expect(bench.record).to_be_disabled()
    bench.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(bench.diagram).to_be_visible()
    for key,value in [('hotK','1000'),('coldK','200'),('heatInJ','1000')]:
        field=bench.control(f'[data-carnot-field={key}]')
        field.fill(value)
        field.press('Tab')
        expect(field).to_have_value(value)
    bench.run_cycle(keyboard=True)
    bench.control('[data-carnot-action=sample]').press('Enter')
    second=bench.save(2)
    assert second['efficiencyPercent']==80 and second['heatOutJ']==200 and second['workJ']==800,second
    assert second['thermalRatio']==.2 and second['finalVolumeL']==1,second
    bench.shell.locator('[data-practice-view="3d"]').press('Enter')
    bench.wait_3d()
    bench.verify(2,'workJ (J)')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    args=parser.parse_args()
    with sync_playwright() as tool:
        browser=tool.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                bench=Bench(browser,args.url,'carnot',width)
                try:
                    check(bench)
                    print(f'PASS carnot {width}px four strokes, contact/direction errors, limit, reload, CSV/JSON',flush=True)
                finally:
                    bench.close()
        finally:
            browser.close()
