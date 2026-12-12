#!/usr/bin/env python3
"""Exercise four heat transport benches in their canonical 3D lessons."""
import argparse
from importlib.util import module_from_spec, spec_from_file_location
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


GEAR = {
    'layered_wall': ('layer1','layer2','hot','cold','probe','flux'),
    'transient_heat_bar': ('bar','leftBath','rightBath','probe'),
    'convection_radiation': ('sample','coating','airGuard','probe'),
    'radiative_balance': ('sample','lamp','shield','probe')
}


def fixture():
    path = Path(__file__).with_name('browser-hydrostatics-three-v103.py')
    spec = spec_from_file_location('practice_browser_fixture',path)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    module.DIAGRAMS.update(dict.fromkeys(GEAR,'[data-heat-transport-stage]'))
    return module.Bench


class Bench(fixture()):
    def move_probe(self, destination):
        start = self.point('ht:probe')
        end = {'x':destination,'y':start['y']}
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

    def key_action(self, action):
        self.control(f'[data-heat-transport-action={action}]').press('Enter')

    def setting(self, key, value):
        control = self.control(f'[data-heat-transport-setting={key}]')
        control.fill(str(value))
        control.press('Tab')
        expect(control).to_have_value(str(value))


def assert_wall(row):
    hot = row['thickness1']/row['conductivity1']
    cold = row['thickness2']/row['conductivity2']
    flux = 20/(hot+cold)
    assert abs(row['temperature']-(30-hot*flux)) <= .00501, row
    assert abs(row['heatFlux']-flux) <= .000501, row
    assert abs(row['resistance']-hot-cold) <= .00000501, row


def assert_bar(row):
    diffusivity = row['diffusivity']/100_000
    tau = row['length']**2/(math.pi**2*diffusivity)
    amplitude = 80*math.exp(-row['timeS']/tau)
    phi = math.pi*row['probe']
    heat = -3.5e6*diffusivity*amplitude*math.pi/row['length']*math.cos(phi)
    assert abs(row['temperature']-(20+amplitude*math.sin(phi))) <= .0055, row
    assert abs(row['heatFlux']-heat) <= .041, row
    assert abs(row['tau']-tau) <= .000501, row


def assert_exposure(row, balance):
    sigma = 5.670374419e-8
    if balance:
        power = row['absorptivity']*row['intensity']
        expected = (power/(row['emissivity']*sigma)+300**4)**.25
        assert abs(row['temperature']-expected) <= .00501, row
        assert abs(row['absorbed']-power) <= .000501 and abs(row['emitted']-power) <= .000501, row
        return
    def powers(temperature):
        return (.8*(temperature-300),row['emissivity']*.1*sigma*(temperature**4-300**4))
    def derivative(temperature):
        return -sum(powers(temperature))/(400*row['mass'])
    delta=.025
    temperature=row['initial']
    for _ in range(round(row['timeS']/delta)):
        temperature+=delta*derivative(temperature+delta/2*derivative(temperature))
    convective,radiative=powers(temperature)
    assert abs(row['temperature']-temperature) <= .00503, row
    assert abs(row['convection']-convective) <= .00054 and abs(row['radiation']-radiative) <= .00054, row


def check(bench,screenshots):
    wall=bench.lab=='layered_wall'
    bar=bench.lab=='transient_heat_bar'
    balance=bench.lab=='radiative_balance'
    steady=wall or balance
    bench.tap('ht:start')
    expect(bench.status).to_contain_text('Lắp đủ dụng cụ')
    expect(bench.record).to_be_disabled()
    for gear in GEAR[bench.lab]:
        bench.tap('ht:'+gear)
        assert bench.state()['installed'][gear], (gear,bench.state())
    if balance:
        bench.tap('ht:start')
        expect(bench.status).to_contain_text('Hướng đèn')
        bench.tap('ht:lamp')
        assert bench.state()['aimed'], bench.state()
    bench.tap('ht:start')
    assert bench.state()['running'], bench.state()
    if wall:
        bench.tap('ht:read')
        expect(bench.status).to_contain_text('mặt tiếp giáp')
        bench.move_probe(bench.point('ht:join')['x'])
        assert bench.state()['probePosition']=='interface', bench.state()
    if steady:
        bench.tap('ht:read')
        expect(bench.status).to_contain_text('Chờ số đọc ổn định')
        expect(bench.record).to_be_disabled()
        for _ in range(3):
            bench.tap('ht:wait')
            assert bench.state()['clock']>0, bench.state()
    else:
        if bar:
            first=bench.save(1,'ht:read')
            assert first['temperature']==100 and first['heatFlux']==0, first
            start=bench.point('ht:probe')
            bench.move_probe(start['x']+bench.canvas.bounding_box()['width']*.105)
            assert bench.state()['probePosition']>50, bench.state()
        bench.tap('ht:wait')
        assert bench.state()['clock']==10, bench.state()
    count=2 if bar else 1
    reading=bench.save(count,'ht:read')
    if wall:
        assert_wall(reading)
    elif bar:
        assert_bar(reading)
        assert reading['heatFlux']>0, reading
    else:
        assert_exposure(reading,balance)
    if bench.touch:
        unit='°C' if wall or bar else 'K'
        numeral=bench.page.evaluate("(value)=>value.toLocaleString('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2})",reading['temperature'])
        label=bench.shell.locator('.practice-screen-label:visible').filter(has_text=f'{numeral} {unit}')
        expect(label).to_be_visible()
    if screenshots:
        bench.shell.locator('.practice-three-stage').screenshot(path=screenshots/f'{bench.lab}-{bench.width}.png')

    bench.tap('ht:reset')
    expect(bench.record).to_be_disabled()
    bench.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(bench.diagram).to_be_visible()
    changes={
        'layered_wall':[('thickness1',.2),('thickness2',.4),('conductivity1',.05),('conductivity2',.1)],
        'transient_heat_bar':[('diffusivity',5),('length',.1)],
        'convection_radiation':[('initial',500),('emissivity',1),('mass',.2)],
        'radiative_balance':[('absorptivity',1),('emissivity',.1),('intensity',1500)]
    }
    for key,value in changes[bench.lab]:
        bench.setting(key,value)
    bench.key_action('start')
    if steady:
        for _ in range(3):
            bench.key_action('wait')
    else:
        if bar:
            bench.control('[data-heat-transport-probe]').press('Home')
        bench.control('[data-heat-transport-clock]').press('End')
    bench.key_action('sample')
    repeated=bench.save(count+1)
    if wall:
        assert_wall(repeated)
        assert repeated['heatFlux']==2.5 and repeated['temperature']==20, repeated
    elif bar:
        assert_bar(repeated)
        assert repeated['probe']==.1 and repeated['heatFlux']<0, repeated
    else:
        assert_exposure(repeated,balance)
    bench.shell.locator('[data-practice-view="3d"]').press('Enter')
    bench.wait_3d()
    bench.verify(count+1,'temperature (°C)' if wall or bar else 'temperature (K)')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=tuple(GEAR))
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as tool:
        browser=tool.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            for lab in (args.lab,) if args.lab else GEAR:
                for width in (args.width,) if args.width else (1280,390,320):
                    bench=Bench(browser,args.url,lab,width)
                    try:
                        check(bench,args.screenshots)
                        print(f'PASS {lab} {width}px setup, physical operations, boundary, repeat, persistence and exports',flush=True)
                    finally:
                        bench.close()
        finally:
            browser.close()
