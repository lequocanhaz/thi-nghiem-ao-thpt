#!/usr/bin/env python3
"""Operate both pressure benches in their main 3D lessons."""
import argparse
from importlib.util import module_from_spec,spec_from_file_location
import json
import math
from pathlib import Path

from playwright.sync_api import expect,sync_playwright


GEAR={
    'vapor_pressure':('cell','liquid','bath','probe'),
    'van_der_waals':('cell','piston','bath','probe'),
}
R=8.314462618


def fixture():
    path=Path(__file__).with_name('browser-hydrostatics-three-v103.py')
    spec=spec_from_file_location('pressure_cell_fixture',path)
    module=module_from_spec(spec)
    spec.loader.exec_module(module)
    module.DIAGRAMS.update(dict.fromkeys(GEAR,'[data-pressure-cell-stage]'))
    return module.Bench


class Bench(fixture()):
    def slide(self,tool,fraction):
        start=self.point(tool)
        end={'x':start['x']+self.canvas.bounding_box()['width']*fraction,'y':start['y']}
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for i in range(1,15):
                point={axis:start[axis]+(end[axis]-start[axis])*i/14 for axis in ('x','y')}
                self.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'],end['y'],steps=14)
            self.page.mouse.up()

    def setting(self,key,value):
        control=self.control(f'[data-cell-setting={key}]')
        control.fill(str(value))
        control.press('Tab')
        assert float(control.input_value())==value
        assert self.state()[key]==value

    def key_action(self,key):
        self.control(f'[data-cell-action={key}]').press('Enter')

    def settle(self,button):
        for settled in range(1,4):
            button()
            assert self.state()['settled']==settled,self.state()


def assert_vapor(row):
    inv=1/row['temperatureK']
    ln=row['latentKJMol']*1000/R*(1/373.15-inv)
    pressure=101.325*math.exp(ln)
    assert abs(row['pressure']-pressure)<.000501,row
    assert abs(row['inverseT']-inv)<.00000000501,row
    assert abs(row['logRatio']-ln)<.00000501,row


def assert_vdw(row):
    volume=row['volume']/1000
    ideal=R*row['temperatureK']/volume/1e5
    pressure=(R*row['temperatureK']/(volume-.00004267)-.364/volume**2)/1e5
    assert abs(row['ideal']-ideal)<.000501,row
    assert abs(row['pressure']-pressure)<.000501,row
    assert abs(row['compressibility']-pressure/ideal)<.00000501,row


def verify_legacy(bench,vapor):
    old_setup={'temperature':330,'latent':40.7} if vapor else {'temperature':300,'volume':.3}
    previous={'state':old_setup,'config':{'viewMode':'3d'},'rows':[{'values':list(old_setup.values())}],
              'notes':'Số liệu trước đây','prediction':'Đổi thiết lập để so sánh'}
    latest=bench.session()
    fixture=json.dumps({bench.lab:previous})
    bench.page.add_init_script(f"localStorage.setItem('thpt-lab-v1', {json.dumps(fixture)});")
    bench.page.reload(wait_until='commit',timeout=60000)
    bench.wait_3d()
    with bench.page.expect_download() as export:
        bench.shell.locator('[data-practice-action=legacy]').press('Enter',timeout=8000)
    exported=json.loads(Path(export.value.path()).read_text(encoding='utf-8'))
    assert exported['schema']=='thpt.session.v1' and exported['id']==bench.lab
    assert all(exported[key]==value for key,value in previous.items())
    assert bench.page.evaluate("(id)=>JSON.parse(localStorage.getItem('thpt-lab-v1'))[id]",bench.lab)==previous
    assert bench.session()==latest
    assert not bench.errors,bench.errors


def check(bench,screenshots):
    vapor=bench.lab=='vapor_pressure'
    unit='kPa' if vapor else 'bar'
    assert_model=assert_vapor if vapor else assert_vdw
    bench.tap('cell:start')
    expect(bench.status).to_contain_text('Lắp đủ dụng cụ')
    expect(bench.record).to_be_disabled()
    for gear in GEAR[bench.lab]:
        bench.tap('cell:'+gear)
        assert bench.state()['installed'][gear],(gear,bench.state())

    if vapor:
        bench.tap('cell:start')
        expect(bench.status).to_contain_text('Hút khí ngoài')
        bench.tap('cell:valve')
        bench.tap('cell:purge')
        expect(bench.status).to_contain_text('Mở van')
        bench.tap('cell:valve')
        bench.tap('cell:purge')
        assert bench.state()['purged'],bench.state()
        bench.tap('cell:start')
        expect(bench.status).to_contain_text('Khóa van')
        bench.tap('cell:valve')
    bench.tap('cell:start')
    assert bench.state()['running'],bench.state()
    bench.tap('cell:read')
    expect(bench.status).to_contain_text('Chờ đến khi số đọc ổn định')
    expect(bench.record).to_be_disabled()
    bench.settle(lambda:bench.tap('cell:wait'))
    first=bench.save(1,'cell:read')
    assert_model(first)
    assert first['pressure']==(18.229 if vapor else 56.487),first
    if bench.touch:
        numeral=bench.page.evaluate("(v)=>v.toLocaleString('vi-VN',{minimumFractionDigits:3,maximumFractionDigits:3})",first['pressure'])
        expect(bench.shell.locator('.practice-screen-label:visible').filter(has_text=f'{numeral} {unit}')).to_be_visible()
    if screenshots:
        bench.shell.locator('.practice-three-stage').screenshot(path=screenshots/f'{bench.lab}-{bench.width}.png')

    if vapor:
        bench.slide('cell:temperature',.065)
        assert 330<bench.state()['temperature']<=400,bench.state()
    else:
        bench.slide('cell:piston',.165)
        assert .3<bench.state()['volume']<2,bench.state()
    assert bench.state()['settled']==0,bench.state()
    expect(bench.record).to_be_disabled()
    bench.settle(lambda:bench.tap('cell:wait'))
    second=bench.save(2,'cell:read')
    assert_model(second)
    assert (second['pressure']>first['pressure'])==vapor,(first,second)

    bench.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(bench.diagram).to_be_visible()
    if vapor:
        bench.setting('temperature',280)
    else:
        bench.setting('temperature',250)
        bench.setting('volume',.15)
        bench.settle(lambda:bench.key_action('wait'))
        bench.key_action('sample')
        expect(bench.status).to_contain_text('Pha đồng nhất mất ổn định')
        expect(bench.record).to_be_disabled()
        bench.setting('temperature',500)
        bench.setting('volume',2)
    bench.settle(lambda:bench.key_action('wait'))
    bench.key_action('sample')
    final=bench.save(3)
    assert_model(final)
    assert final['pressure']==(1.289 if vapor else 20.329),final
    bench.shell.locator('[data-practice-view="3d"]').press('Enter')
    bench.wait_3d()
    bench.verify(3,f'pressure ({unit})')
    verify_legacy(bench,vapor)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--lab',choices=tuple(GEAR))
    parser.add_argument('--width',type=int,choices=(1280,390,320))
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
                        print(f'PASS {lab} {width}px physical controls, stability, measurements and notebook',flush=True)
                    finally:
                        bench.close()
        finally:
            browser.close()
