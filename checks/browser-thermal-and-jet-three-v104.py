#!/usr/bin/env python3
"""Exercise nine canonical thermal and Torricelli WebGL benches through Chrome."""
import argparse
import importlib.util
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def shared_browser_fixture():
    file = Path(__file__).with_name('browser-hydrostatics-three-v103.py')
    spec = importlib.util.spec_from_file_location('hydrostatics_browser_fixture', file)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    module.DIAGRAMS.update({
        'isochoric':'.iso-stage','isobaric':'.isobaric-machine','firstlaw':'.first-law-stage',
        'calorimetry':'.calorimetry-stage','thermalexpansion':'.tb-stage','heattransfer':'.tb-stage',
        'phasechange':'.tp-stage','newton_cooling':'.tp-stage','torricelli':'[data-jet-stage]',
    })
    return module.Bench


class Bench(shared_browser_fixture()):
    def blocked(self,tap,reason):
        self.tap(tap)
        expect(self.status).to_contain_text(reason,ignore_case=True)
        expect(self.record).to_be_disabled()

    def setting(self,selector,value):
        field=self.control(selector)
        field.fill(str(value))
        field.press('Tab')
        expect(field).to_have_value(str(value))

    def drag_pixels(self,item,dx,dy):
        start=self.point(item)
        end={'x':start['x']+dx,'y':start['y']+dy}
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for step in range(1,13):
                point={key:start[key]+(end[key]-start[key])*step/12 for key in ('x','y')}
                self.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'],end['y'],steps=12)
            self.page.mouse.up()

    def save(self,count,action=None):
        if action:
            self.tap(action)
        expect(self.record).to_be_enabled()
        self.record.press('Enter')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        return [reading for run in self.session()['runs'] for reading in run['readings']][-1]['values']


def isochoric(b):
    b.blocked('iso:sample','van đang mở')
    b.tap('iso:valve')
    b.tap('iso:seal')
    b.tap('iso:thermometer')
    b.control('[data-iso-instrument=pressureGauge]').press('Enter')
    b.tap('iso:bath:293')
    first=b.save(1,'iso:sample')
    assert first['temperatureK']==293 and first['volumeL']==4 and first['expansionWorkJ']==0,first
    assert first['pressureKPa']==round(.1*8.314462618*293/4,1),first
    b.tap('iso:bath:353')
    expect(b.shell.locator('[data-iso-feedback]')).to_contain_text('Đã cân bằng nhiệt',timeout=9000)
    second=b.save(2,'iso:sample')
    assert second['temperatureK']==353 and second['pressureKPa']==round(.1*8.314462618*353/4,1),second
    b.verify(2,'pressureKPa (kPa)')


def isobaric(b):
    b.blocked('isobaric:charge','pít-tông')
    b.tap('isobaric:piston')
    b.tap('isobaric:charge')
    b.tap('isobaric:thermometer')
    b.control('[data-isobaric-weight="4"]').press('Enter')
    b.tap('isobaric:weight')
    b.tap('isobaric:jacket')
    first=b.save(1,'isobaric:sample')
    assert first['temperatureK']==300 and first['pressureKPa']==100 and first['loadN']==200,first
    assert first['volumeL']==round(.1*8.314462618*300/100,2),first
    b.tap('isobaric:latch')
    b.control('[data-isobaric-setpoint]').select_option('600')
    b.tap('isobaric:jacket')
    b.blocked('isobaric:sample','đang bị khóa')
    b.tap('isobaric:latch')
    expect(b.shell.locator('.isobaric-feedback')).to_have_attribute('data-isobaric-state','ready',timeout=9000)
    second=b.save(2,'isobaric:sample')
    assert second['temperatureK']==600 and second['volumeL']==round(.1*8.314462618*600/100,2),second
    b.verify(2,'volumeL (L)')


def firstlaw(b):
    b.blocked('firstlaw:heat','pít-tông')
    b.tap('firstlaw:piston')
    b.tap('firstlaw:charge')
    b.tap('firstlaw:probe')
    b.tap('firstlaw:hot')
    b.blocked('firstlaw:heat','khóa pít-tông')
    b.tap('firstlaw:latch')
    b.control('[data-first-law-setting=pulse]').select_option('100')
    for _ in range(3):
        b.tap('firstlaw:heat')
    b.tap('firstlaw:heat')
    expect(b.status).to_contain_text('đến giới hạn')
    first=b.save(1,'firstlaw:sample')
    assert first['heatJ']==300 and first['deltaUJ']==300 and first['workOnJ']==0,first
    assert first['temperatureK']==round(300+300/(1.5*first['amountMol']*8.314462618),1),first
    b.tap('firstlaw:hot')
    b.tap('firstlaw:latch')
    b.control('[data-first-law-setting=pulse]').select_option('50')
    b.drag_pixels('firstlaw:piston',0,27)
    second=b.save(2,'firstlaw:sample')
    assert second['workOnJ']==50 and second['deltaUJ']==350 and second['volumeL']<4,second
    b.verify(2,'deltaUJ (J)')


def calorimetry(b):
    expect(b.record).to_be_disabled()
    b.tap('mix:cool')
    b.tap('mix:warm')
    b.drag_pixels('mix:probe',0,round(b.canvas.bounding_box()['width']*.095))
    assert b.state()['depthMm']>0,b.state()
    expect(b.record).to_be_disabled()
    probe=b.control('.practice-spatial-controls [data-calorimetry-probe]')
    probe.press('End')
    for _ in range(3):
        b.tap('mix:stir')
    first=b.save(1)
    assert first['predictedC']==(100*20+100*60)/200 and abs(first['observedC']-40)<=.1,first
    probe.press('Home')
    expect(b.record).to_be_disabled()
    probe.press('End')
    b.tap('mix:wait')
    second=b.save(2)
    assert second['elapsedS']==40 and abs(second['observedC']-first['observedC'])<=.1,second
    b.verify(2,'observedC (°C)')


def thermalexpansion(b):
    b.blocked('expansion:power','lắp đủ')
    for part in ('bar','jacket','thermometer','gauge'):
        b.tap('expansion:'+part)
    b.blocked('expansion:power','chỉnh đồng hồ')
    b.tap('expansion:zero')
    b.tap('expansion:power')
    expect(b.shell.locator('[data-tb-status]')).to_contain_text('Có thể lấy mẫu',timeout=9000)
    first=b.save(1,'expansion:sample')
    assert first['temperatureC']==100 and first['extensionMm']==.96,first
    b.setting('[data-tb-setting=targetC]',200)
    expect(b.shell.locator('[data-tb-status]')).to_contain_text('Có thể lấy mẫu',timeout=9000)
    second=b.save(2,'expansion:sample')
    assert second['temperatureC']==200 and second['extensionMm']==round(12e-6*(200-20)*1000,3),second
    b.verify(2,'extensionMm (mm)')


def heattransfer(b):
    b.blocked('conduction:power','lắp đủ')
    for part in ('bar','hotPlate','coldPlate','hotProbe','coldProbe','heatMeter'):
        b.tap('conduction:'+part)
    b.tap('conduction:power')
    expect(b.shell.locator('[data-tb-status]')).to_contain_text('Bấm giờ',timeout=9000)
    b.blocked('conduction:sample','ít nhất 5 giây')
    b.tap('conduction:timer')
    b.page.wait_for_function("Number(document.querySelector('[data-tb-clock]').textContent.split(' ')[0]) >= 5")
    first=b.save(1,'conduction:sample')
    assert first['powerW']==12.8 and first['energyJ']==round(12.8*first['timeS'],1),first
    b.setting('[data-tb-setting=hotC]',150)
    expect(b.shell.locator('[data-tb-status]')).to_contain_text('Bấm giờ',timeout=9000)
    b.tap('conduction:timer')
    b.page.wait_for_function("Number(document.querySelector('[data-tb-clock]').textContent.split(' ')[0]) >= 5")
    second=b.save(2,'conduction:sample')
    expected=200*4e-4*(150-20)/.5
    assert second['powerW']==round(expected,2) and second['energyJ']==round(expected*second['timeS'],1),second
    b.verify(2,'powerW (W)')


def temperature_process(b,ice):
    prefix='melt' if ice else 'cooling'
    b.blocked(prefix+':start','lắp cốc')
    start=b.control('.practice-spatial-controls [data-tp-action=start]')
    start.press('Enter')
    expect(start).to_have_attribute('aria-pressed','false')
    for part in ('vessel','sample-stock','lid','fixture'):
        b.tap(prefix+':'+part)
    if ice:
        b.setting('[data-tp-setting=massG]',.02)
        b.setting('[data-tp-setting=powerW]',500)
    b.tap(prefix+':start')
    b.blocked(prefix+':read','ngoài cốc')
    b.control('[data-tp-probe-slot=wall]').press('Enter')
    b.blocked(prefix+':read','chạm thành')
    b.tap(prefix+':probe')
    first=b.save(1,prefix+':read')
    assert first['timeS']==0 and first['temperatureC']==(-10 if ice else 80),first
    b.tap(prefix+':step')
    second=b.save(2,prefix+':read')
    if ice:
        expected_melted=round((2500-10*.02*2100)/(.02*334000)*100,1)
        assert second['temperatureC']==0 and second['energyJ']==2500 and second['meltedPercent']==expected_melted,second
        for _ in range(5):
            b.tap(prefix+':step')
        third=b.save(3,prefix+':read')
        assert third['temperatureC']==80 and third['meltedPercent']==100,third
        b.control('[data-tp-action=reset]').press('Enter')
        start.press('Enter')
        expect(start).to_have_attribute('aria-pressed','true')
    else:
        assert second['temperatureC']==round(25+55*math.exp(-.1),2),second
        b.control('[data-tp-action=reset]').press('Enter')
        b.setting('[data-tp-setting=roomC]',35)
        start.press('Enter')
        expect(start).to_have_attribute('aria-pressed','true')
        b.tap(prefix+':step')
        third=b.save(3,prefix+':read')
        assert third['temperatureC']==round(35+45*math.exp(-.1),2),third
    b.verify(3,'temperatureC (°C)')


def torricelli(b):
    b.blocked('jet:collect','lắp đầu phun')
    for part in ('nozzle','fill','valve','cup'):
        b.tap('jet:'+part)
    b.blocked('jet:collect','dịch cốc')
    travel=b.canvas.bounding_box()['width']
    b.drag_pixels('jet:cup',-round(travel*.23),0)
    assert b.state()['position']<40,b.state()
    handle=b.control('.practice-spatial-controls [data-jet-handle]')
    handle.press('Home')
    for key in ['PageUp','PageUp',*['ArrowRight']*4]:
        handle.press(key)
    first=b.save(1,'jet:collect')
    expected=math.sqrt(2*9.81)
    assert first['speedMS']==round(expected,4) and first['collectedMl']==round(expected*50,3),first
    b.setting('[data-jet-setting=height]',4)
    b.setting('[data-jet-setting=area]',1)
    b.blocked('jet:collect','dịch cốc')
    for _ in range(3):
        handle.press('PageUp')
    second=b.save(2,'jet:collect')
    expected=math.sqrt(2*9.81*4)
    assert second['speedMS']==round(expected,4) and second['collectedMl']==round(expected*100,3),second
    b.verify(2,'speedMS (m/s)')
    if b.width==320:
        stored=b.session()
        b.page.locator('.header .header-utilities > summary').tap()
        b.page.locator('button[data-locale="en-US"]').tap()
        expect(b.record).to_have_text('Record reading')
        b.wait_3d()
        expect(b.shell.locator('[data-jet-action=fill]')).to_have_text('Drain the reservoir')
        assert b.session()==stored


TESTS={test.__name__:test for test in (
    isochoric,isobaric,firstlaw,calorimetry,thermalexpansion,heattransfer,torricelli,
)}
TESTS['phasechange']=lambda bench:temperature_process(bench,True)
TESTS['newton_cooling']=lambda bench:temperature_process(bench,False)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--lab',choices=tuple(TESTS))
    parser.add_argument('--width',type=int)
    parser.add_argument('--angle',default='d3d11',choices=('d3d11','swiftshader'))
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,
            args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            for lab in (args.lab,) if args.lab else TESTS:
                for width in (args.width,) if args.width else (1280,390,320):
                    bench=Bench(browser,args.url,lab,width)
                    try:
                        TESTS[lab](bench)
                        print(f'PASS {lab} 3D {width}px: measurements, input, notebook and exports',flush=True)
                    finally:
                        bench.close()
        finally:
            browser.close()
