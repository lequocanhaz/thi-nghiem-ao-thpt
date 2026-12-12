#!/usr/bin/env python3
"""Exercise four electrical measurement benches via physical targets on #lab/<id>."""
import argparse
from pathlib import Path
from runpy import run_path
from math import hypot, pi, log

from playwright.sync_api import expect, sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
PARTS={
    'flyback_diode':('source','coil','diode','scope'),
    'diode_model':('source','resistor','diode','meter'),
    'diode_clipper':('source','resistor','up','down','scope'),
    'power_factor':('source','load','capacitor','clamp','meter'),
}


def near(actual,expected):
    assert abs(actual-expected)<max(1,abs(expected))*2e-6,(actual,expected)


class Instrument(Bench):
    prefix='em'

    def tap(self,part):
        self.click(self.prefix+'-'+part)

    def wire(self,lead,port):
        self.drag('lead-'+lead,self.projected('terminal-'+port))
        assert self.state()[lead]==port,(lead,port,self.state())

    def set_field(self,key,value):
        control=self.apparatus.locator(f'[data-{self.prefix}-setting={key}]')
        control.fill(str(value))
        control.press('Tab')

    def drag_dial(self,delta):
        part=self.prefix+'-dial'
        start=self.projected(part)
        self.drag(part,{'x':start['x']+self.canvas.bounding_box()['width']*delta,'y':start['y']})

    def gate(self,reason):
        expect(self.page.locator('#practiceStatus')).to_contain_text(reason)
        expect(self.page.locator('[data-practice-action=record]')).to_be_disabled()

    def record_result(self,count):
        self.tap('read')
        button=self.page.locator('[data-practice-action=record]')
        expect(button).to_be_enabled()
        button.press('Enter')
        expect(self.page.locator('#practiceRows tr')).to_have_count(count)
        return self.stored()['runs'][0]['readings'][-1]['values']

    def capture(self,shots,caption):
        if self.touch:
            label=self.apparatus.locator('.practice-screen-label:visible').filter(has_text=caption).first
            expect(label).to_be_visible()
            assert label.evaluate('''el=>{
                const box=el.closest('.practice-three-stage').getBoundingClientRect(), label=el.getBoundingClientRect();
                return parseFloat(getComputedStyle(el.querySelector('.practice-screen-value')).fontSize)>=13
                    &&el.scrollWidth<=el.clientWidth+1&&label.left>=box.left&&label.right<=box.right;
            }'''),label.inner_text()
        if shots:
            self.apparatus.locator('.practice-three-stage').screenshot(path=shots/f'{self.name}-{self.page.viewport_size["width"]}.png')


def assemble(b):
    b.apparatus.locator('[data-em-action=read]').press('Enter')
    b.gate('Lắp đủ')
    b.tap('power')
    b.gate('Lắp đủ')
    for index,key in enumerate(PARTS[b.name]):
        b.tap('part-'+key)
        assert b.state()['mounted']==(1<<(index+1))-1,(key,b.state())
    b.tap('power')
    b.gate('chưa nối')
    b.wire('red','sense')
    b.wire('blue','sense')
    b.tap('power')
    b.gate('cùng cổng')
    b.wire('blue','COM')
    b.wire('red','power')
    b.tap('power')
    b.gate('Đặt que đỏ')
    b.wire('red','sense')
    if b.name!='power_factor':
        key='down' if b.name=='diode_clipper' else 'diode'
        b.tap('flip-'+key)
        assert b.state()['reversed']!=0,b.state()
        b.tap('power')
        b.gate('cathode')
        b.tap('flip-'+key)
        assert b.state()['reversed']==0,b.state()
    if b.name=='flyback_diode':
        b.tap('interrupt')
        b.gate('Đóng nguồn')
    b.apparatus.locator('[data-em-action=power]').press('Enter')
    if b.name=='flyback_diode':
        b.tap('read')
        b.gate('Gạt khóa ngắt')
        b.tap('interrupt')
    assert b.state()['phase']=='active',b.state()
    b.tap('part-source')
    b.gate('Đặt lại' if b.name=='flyback_diode' else 'Ngắt nguồn')


def exercise(b,shots):
    assemble(b)
    first=b.record_result(1)
    if b.name=='power_factor':
        near(first['factor'],800/hypot(800,1000-100*pi*230**2*50e-6))
        b.tap('power')
        b.tap('part-capacitor')
        b.tap('power')
        second=b.record_result(2)
        near(second['factor'],800/hypot(800,1000))
        assert second['capacity']==0
        b.tap('power')
        b.tap('part-capacitor')
        b.drag_dial(.23)
        assert b.state()['capacity']==150,b.state()
        b.tap('power')
        third=b.record_result(3)
        assert third['angle']<0 and third['lineCurrent']>second['lineCurrent'],third
        b.capture(shots,'Hệ số cos')
        return
    previous=b.state()['voltage' if b.name=='diode_model' else 'cursor']
    b.drag_dial(.06)
    assert b.state()['voltage' if b.name=='diode_model' else 'cursor']>previous,b.state()
    expect(b.page.locator('[data-practice-action=record]')).to_be_disabled()
    if b.name=='flyback_diode':
        near(first['current'],1)
        near(first['end'],.1*log(1+5/.7))
        middle=b.record_result(2)
        assert 0<middle['current']<1,middle
        b.capture(shots,'Dòng I')
        b.apparatus.locator('[data-em-cursor]').press('End')
        third=b.record_result(3)
        near(third['current'],0)
        near(third['copperHeat']+third['diodeEnergy'],250)
    elif b.name=='diode_model':
        assert (first['current'],first['power'])==(65,84.5),first
        b.set_field('voltage',.7)
        second=b.record_result(2)
        assert second['current']==0 and second['diode']==.7,second
        b.set_field('voltage',5)
        near(b.record_result(3)['current'],215)
        b.capture(shots,'Dòng I')
    else:
        assert (first['branches'],first['output'])==(3,.7),first
        b.apparatus.locator('[data-em-cursor]').press('Home')
        assert b.record_result(2)['output']==0
        b.tap('power')
        b.tap('part-down')
        b.tap('power')
        b.drag_dial(.14)
        third=b.record_result(3)
        assert third['branches']==1 and third['input']==third['output']<-.7,third
        b.capture(shots,'U ra')


def browser_suite(cases,handler,bench=Instrument,*,notebook_verified=False):
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4190')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--angle',default='d3d11')
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=cases,action='append')
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,
            args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for name in args.lab or cases:
                    b=bench(browser,args.url,name,width,warm_catalog=True)
                    try:
                        handler(b,args.screenshots)
                        if not notebook_verified:
                            b.verify_notebook(3)
                        print(f'PASS {name} {width}px controls, guards, edge, repeat, reload and exports',flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()


if __name__=='__main__':
    browser_suite(PARTS,exercise)
