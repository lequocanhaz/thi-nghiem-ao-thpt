#!/usr/bin/env python3
"""Wire and measure resistor and galvanometer circuits on their primary WebGL benches."""
import argparse
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect, sync_playwright


BaseBench = run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']


class Bench(BaseBench):
    @property
    def record_button(self):
        return self.page.locator('[data-practice-action=record]')

    @property
    def status(self):
        return self.page.locator('#practiceStatus')

    def wire(self, first, second):
        self.drag('post-'+first,self.projected('post-'+second))
        assert sorted((first,second)) in [sorted(wire) for wire in self.state()['wires']],self.state()

    def assembly(self, edges, label):
        self.click('power')
        expect(self.record_button).to_be_disabled()
        self.wire('P','N')
        self.click('power')
        expect(self.status).to_contain_text('nối tắt')
        expect(self.record_button).to_be_disabled()
        self.click('wire-N:P')
        assert self.state()['wires']==[]
        for index,(first,second) in enumerate(edges):
            if index==1:
                self.click('post-'+first)
                self.click('post-'+second)
            elif index==len(edges)-1:
                self.apparatus.locator(f'[data-{label}-post="{first}"]').press('Enter')
                self.apparatus.locator(f'[data-{label}-post="{second}"]').press('Enter')
            else:
                self.wire(first,second)
        assert len(self.state()['wires'])==len(edges),self.state()

    def reading(self, index):
        expect(self.record_button).to_be_enabled()
        self.record_button.press('Enter')
        expect(self.page.locator('#practiceRows tr')).to_have_count(index)
        return self.stored()['runs'][0]['readings'][-1]['values']

    def set_galvanometer(self,key,value):
        field=self.apparatus.locator(f'[data-galv-setting={key}]')
        field.fill(str(value))
        field.press('Tab')


def resistors(bench):
    series=bench.name=='series'
    edges=[('P','R1A'),('R1B','R2A'),('R2B','N')] if series else [('P','R1A'),('R1B','N'),('P','R2A'),('R2B','N')]
    bench.assembly(edges,'resistor')
    for index,(voltage,r1) in enumerate(((6,10),(6,20),(3,20)),1):
        if index>1:
            bench.click('power')
        if index==2:
            bench.click('resistor-1')
            assert bench.state()['r1Ohm']==20
        if index==3:
            field=bench.apparatus.locator('[data-resistor-selector=supplyV]')
            field.press('Home')
            assert bench.state()['supplyV']==3
        bench.click('power')
        row=bench.reading(index)
        expected_current=voltage/(r1+20) if series else voltage/r1+voltage/20
        expected_v1=expected_current*r1 if series else voltage
        assert abs(row['totalA']-expected_current)<.00051, row
        assert abs(row['v1V']-expected_v1)<.0051, row
        assert row['i1A']==row['i2A'] if series else row['v1V']==row['v2V']
    bench.verify_notebook(3)


def calibrate(bench):
    voltmeter=bench.name=='voltmeter_design'
    edges=[('P','RA'),('RB','G+'),('G−','N')] if voltmeter else [('P','G+'),('N','G−'),('P','RA'),('N','RB')]
    bench.assembly(edges,'galv')
    bench.click('power')
    bench.click('verify')
    expect(bench.status).to_contain_text('100%')
    expect(bench.record_button).to_be_disabled()
    center=bench.projected('reference-level')
    bench.drag('reference-level',{'x':center['x']+bench.canvas.bounding_box()['width']*.054,'y':center['y']})
    assert 0<bench.state()['level']<100,bench.state()
    level=bench.apparatus.locator('[data-galv-level]')
    level.press('End')
    bench.click('verify')
    expect(bench.status).to_contain_text('Kim vượt thang')
    expect(bench.record_button).to_be_disabled()
    bench.click('power')

    targets=(10,15,.1) if voltmeter else (.5,.25,.01)
    for index,target in enumerate(targets,1):
        if index>1:
            bench.click('power')
        bench.set_galvanometer('target',target)
        resistor=target/.001-100 if voltmeter else 100*.001/(target-.001)
        bench.set_galvanometer('resistorOhm',resistor)
        bench.click('power')
        level.press('End')
        expect(bench.record_button).to_be_disabled()
        bench.click('verify')
        row=bench.reading(index)
        assert row['coilMa']==1,row
        if voltmeter:
            assert row['appliedV']==target and abs(row['inputOhm']-target/.001)<1e-8,row
        else:
            assert row['appliedA']==target and abs(row['shuntA']-(target-.001))<1e-8,row
    bench.verify_notebook(3)


def bridge(bench):
    finite=bench.name=='unbalanced_bridge'
    bench.click('power')
    expect(bench.status).to_contain_text('Lắp đủ bốn điện trở')
    expect(bench.record_button).to_be_disabled()
    bench.drag('cartridge-r1',bench.projected('socket-r1'))
    for key in ('r2','r3','r4'):
        bench.click('cartridge-'+key)
    assert all(bench.state()['slots']),bench.state()
    bench.click('power')
    bench.drag('lead-red',bench.projected('terminal-A'))
    bench.drag('lead-black',bench.projected('terminal-A'))
    bench.click('read')
    expect(bench.status).to_contain_text('cùng một nút')
    expect(bench.record_button).to_be_disabled()
    bench.drag('lead-black',bench.projected('terminal-B'))
    first=bench.record(1)
    if finite:
        initial_difference=12*(40/70-60/110)
        expected_current=1000*initial_difference/(100+30*40/70+50*60/110)
        assert abs(first['meterMa']-expected_current)<.00051,first
    else:
        assert first['differenceV']==.4,first

    def set_value(key,value):
        control=bench.apparatus.locator(f'[data-bridge-setting={key}]')
        control.fill(str(value))
        control.press('Tab')

    if finite:
        set_value('r1',25)
        set_value('r4',80)
    else:
        set_value('r4',60)
    column='meterMa' if finite else 'differenceV'
    assert bench.record(2)[column]==0
    set_value('r4',500)
    assert bench.record(3)[column]<0
    bench.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    labs={'series':resistors,'parallel':resistors,'voltmeter_design':calibrate,'ammeter_shunt':calibrate,
          'bridge':bridge,'unbalanced_bridge':bridge}
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--only',choices=labs)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as tool:
        browser=tool.chromium.launch(executable_path=args.chromium,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        try:
            for name,test in labs.items():
                if args.only and args.only!=name:
                    continue
                for width in (args.width,) if args.width else (1280,390,320):
                    bench=Bench(browser,args.url,name,width)
                    try:
                        test(bench)
                        if args.screenshots:
                            bench.canvas.screenshot(path=args.screenshots/f'{name}-main-3d-v103-{width}.png')
                    finally:
                        bench.context.close()
                    print(f'PASS {name} 3D {width}px controls, invalid circuits, limits, repeat and reload',flush=True)
        finally:
            browser.close()
