#!/usr/bin/env python3
"""Operate the primary refrigerator bench with mouse, emulated touch and keyboard."""
import argparse
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def shared_fixture():
    source = Path(__file__).with_name('browser-hydrostatics-three-v103.py')
    spec = spec_from_file_location('practice_browser_fixture', source)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    module.DIAGRAMS['refrigerator'] = '[data-refrigerator-stage]'
    return module.Bench


class Bench(shared_fixture()):
    def move_tool(self, identifier, end):
        start = self.point(identifier)
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for step in range(1,13):
                point = {axis:start[axis]+(end[axis]-start[axis])*step/12 for axis in ('x','y')}
                self.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'],end['y'],steps=12)
            self.page.mouse.up()

    def fit_hose(self, part, port):
        self.move_tool('refrigerator:hose:'+part, self.point('refrigerator:port:'+port))

    def wait_finished(self):
        expect(self.control('[data-refrigerator-guide]')).to_contain_text('Đã lấy đủ nhiệt')

    def setting(self, key, value):
        control = self.control(f'[data-refrigerator-setting={key}]')
        control.fill(str(value))
        control.press('Tab')
        expect(control).to_have_value(str(value))


def check(bench, screenshots):
    bench.tap('refrigerator:start')
    expect(bench.status).to_contain_text('Lắp bộ đo')
    expect(bench.record).to_be_disabled()
    bench.tap('refrigerator:meter')
    assert bench.state()['meter']
    bench.fit_hose('evaporator','hot')
    bench.fit_hose('condenser','cold')
    state = bench.state()
    assert (state['evaporator'],state['condenser']) == ('hot','cold'), state
    bench.tap('refrigerator:start')
    expect(bench.status).to_contain_text('Nối dàn bay hơi vào ngăn lạnh')
    expect(bench.record).to_be_disabled()
    for part in ('evaporator','condenser'):
        bench.tap('refrigerator:hose:'+part)
        assert bench.state()[part] is None, bench.state()
    bench.fit_hose('evaporator','cold')
    bench.fit_hose('condenser','hot')
    state = bench.state()
    assert (state['evaporator'],state['condenser']) == ('cold','hot'), state

    bench.tap('refrigerator:start')
    expect(bench.record).to_be_disabled()
    bench.wait_finished()
    first = bench.save(1,'refrigerator:read')
    assert (first['cop'],first['coldHeatJ'],first['workJ'],first['rejectedJ'],first['timeS']) == (
        3.375,500,148.15,648.15,5), first
    if bench.touch:
        expect(bench.shell.locator('.practice-screen-label:visible').filter(has_text='648,15 J')).to_be_visible()
    if screenshots:
        bench.shell.locator('.practice-three-stage').screenshot(path=screenshots/f'refrigerator-{bench.width}.png')

    bench.tap('refrigerator:reset')
    expect(bench.record).to_be_disabled()
    slider = bench.point('refrigerator:performance')
    shifted = {'x':slider['x']+bench.canvas.bounding_box()['width']*.06,'y':slider['y']}
    bench.move_tool('refrigerator:performance',shifted)
    assert bench.state()['performance'] > 50, bench.state()
    bench.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(bench.diagram).to_be_visible()
    for key,value in [('coldK',290),('hotK',300),('performance',100),('targetJ',1000)]:
        bench.setting(key,value)
    bench.control('[data-refrigerator-action=start]').press('Enter')
    bench.wait_finished()
    bench.control('[data-refrigerator-action=sample]').press('Enter')
    second = bench.save(2)
    assert (second['cop'],second['coldHeatJ'],second['workJ'],second['rejectedJ'],second['timeS']) == (
        29,1000,34.48,1034.48,10), second
    bench.shell.locator('[data-practice-view="3d"]').press('Enter')
    bench.wait_3d()
    bench.verify(2,'rejectedJ (J)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--screenshots',type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as tool:
        browser = tool.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                bench = Bench(browser,args.url,'refrigerator',width)
                try:
                    check(bench,args.screenshots)
                    print(f'PASS refrigerator {width}px hose assembly, cross-connect guard, energy measurement, repeat, reload and export',flush=True)
                finally:
                    bench.close()
        finally:
            browser.close()
