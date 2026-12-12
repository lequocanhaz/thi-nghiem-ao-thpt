#!/usr/bin/env python3
"""Check the 3D main route and shared notebook for reversible adiabatic compression."""
import argparse
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def shared_fixture():
    source = Path(__file__).with_name('browser-hydrostatics-three-v103.py')
    spec = spec_from_file_location('practice_browser_fixture', source)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    module.DIAGRAMS['adiabatic'] = '[data-adiabatic-stage]'
    return module.Bench


class Bench(shared_fixture()):
    def drag_piston(self, endpoint=None):
        start = self.point('adiabatic:piston')
        length = self.canvas.bounding_box()['width'] * .15
        end = {'x': endpoint if endpoint is not None else start['x']-length,'y':start['y']}
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for step in range(1,13):
                point = {key:start[key]+(end[key]-start[key])*step/12 for key in ('x','y')}
                self.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'],end['y'],steps=12)
            self.page.mouse.up()


def assert_readings(values, initial_k, ratio):
    final_k = initial_k*ratio**.4
    assert values['initialK'] == initial_k, values
    assert values['ratio'] == ratio, values
    assert values['finalK'] == round(final_k,1), values
    assert abs(values['pressureRatio']-ratio**1.4) <= .00005001, values
    assert abs(values['pressureKPa']-8.314462618*initial_k*ratio**1.4/30) <= .005001, values
    assert abs(values['workOnJ']-8.314462618*(final_k-initial_k)/4) <= .005001, values
    assert values['finalVolumeL'] == round(3/ratio,3), values
    assert values['heatJ'] == 0, values


def check(bench, screenshots):
    bench.tap('adiabatic:read')
    expect(bench.status).to_contain_text('Lắp pít-tông')
    expect(bench.record).to_be_disabled()
    bench.tap('adiabatic:piston')
    bench.tap('adiabatic:charge')
    bench.drag_piston()
    expect(bench.status).to_contain_text('Khóa van')
    assert bench.state()['ratioTenths'] == 10
    bench.tap('adiabatic:valve')
    bench.drag_piston()
    expect(bench.status).to_contain_text('Lắp áo cách nhiệt')
    assert bench.state()['ratioTenths'] == 10
    bench.tap('adiabatic:jacket')
    bench.drag_piston()
    ratio = bench.state()['ratioTenths']/10
    assert 1.1 <= ratio < 4, bench.state()
    bench.tap('adiabatic:read')
    expect(bench.status).to_contain_text('Đặt cảm biến')
    expect(bench.record).to_be_disabled()
    bench.tap('adiabatic:probe')
    first = bench.save(1,'adiabatic:read')
    assert_readings(first,300,ratio)
    endpoint = bench.point('adiabatic:limit')['x']-5
    bench.drag_piston(endpoint)
    assert bench.state()['ratioTenths'] == 40, bench.state()
    second = bench.save(2,'adiabatic:read')
    assert_readings(second,300,4)
    if bench.touch:
        visible = bench.shell.locator('.practice-screen-label:visible')
        expect(visible.filter(has_text='522,3 K')).to_be_visible()
        expect(visible.filter(has_text='579,05 kPa')).to_be_visible()
        expect(visible.filter(has_text='0,750 L')).to_be_visible()
    if screenshots:
        bench.shell.locator('.practice-three-stage').screenshot(path=screenshots/f'adiabatic-{bench.width}.png')
    bench.tap('adiabatic:reset')
    expect(bench.record).to_be_disabled()
    bench.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(bench.diagram).to_be_visible()
    temperature = bench.control('[data-adiabatic-temperature]')
    temperature.fill('600')
    temperature.press('Tab')
    for action in ('charge','seal'):
        bench.control(f'[data-adiabatic-action={action}]').press('Enter')
    bench.control('[data-adiabatic-ratio]').press('End')
    bench.control('[data-adiabatic-action=sample]').press('Enter')
    third = bench.save(3)
    assert_readings(third,600,4)
    bench.shell.locator('[data-practice-view="3d"]').press('Enter')
    bench.wait_3d()
    expect(bench.shell.locator('[data-adiabatic-display=temperature]')).to_contain_text('1.044,7 K')
    bench.verify(3,'workOnJ (J)')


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
                bench = Bench(browser,args.url,'adiabatic',width)
                try:
                    check(bench,args.screenshots)
                    print(f'PASS adiabatic {width}px assembly, open-valve guard, compression stop, phone readouts, repeated measure, reload and export',flush=True)
                finally:
                    bench.close()
        finally:
            browser.close()
