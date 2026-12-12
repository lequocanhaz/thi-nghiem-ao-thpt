#!/usr/bin/env python3
"""Operate four coil benches on their primary 3D lesson routes."""
import argparse
import json
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect, sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
CASES=('rl_response','lc_oscillator','rlc_free','inductor_energy')
PARTS={
    'rl_response':('source','resistor','coil','scope'),
    'lc_oscillator':('source','capacitor','coil','scope'),
    'rlc_free':('source','capacitor','coil','resistor','scope'),
    'inductor_energy':('source','coil','flux'),
}
LABEL={
    'rl_response':'Dòng I','lc_oscillator':'W điện','rlc_free':'Điện áp tụ','inductor_energy':'W từ',
}


def close(actual,expected):
    assert abs(actual-expected)<max(1,abs(expected))*2e-6,(actual,expected)


class Coil(Bench):
    def tap(self,key):
        self.click('coil-'+key)

    def wire(self,lead,port):
        self.drag('lead-'+lead,self.projected('terminal-'+port))
        assert self.state()[lead]==port,(lead,port,self.state())

    def set_number(self,key,value):
        control=self.apparatus.locator(f'[data-coil-field={key}]')
        control.fill(str(value))
        control.press('Tab')

    def cursor(self,value):
        control=self.apparatus.locator('[data-coil-cursor]')
        control.press('Home')
        for _ in range(value//10):
            control.press('PageUp')
        for _ in range(value%10):
            control.press('ArrowRight')
        assert self.state()['cursor']==value,(value,self.state())

    def gate(self,text):
        expect(self.page.locator('#practiceStatus')).to_contain_text(text)
        expect(self.page.locator('[data-practice-action=record]')).to_be_disabled()

    def charge_release(self,first=False):
        if self.name in ('lc_oscillator','rlc_free'):
            if first:
                self.tap('trigger')
                self.gate('Nạp tụ trước')
            self.tap('charge')
            assert self.state()['phase']=='charged',self.state()
            if first:
                self.tap('read')
                self.gate('Tụ đã nạp')
        self.tap('trigger')
        assert self.state()['phase']=='active',self.state()

    def save(self,index):
        self.tap('read')
        record=self.page.locator('[data-practice-action=record]')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(self.page.locator('#practiceRows tr')).to_have_count(index)
        return self.stored()['runs'][0]['readings'][-1]['values']

    def capture(self,screenshots):
        if self.touch:
            meter=self.apparatus.locator('.practice-screen-label:visible').filter(has_text=LABEL[self.name])
            value=meter.locator('.practice-screen-value')
            expect(value).to_be_visible()
            assert value.evaluate('''el=>{
                const label=el.parentElement, stage=label.closest('.practice-three-stage');
                const text=el.getBoundingClientRect(), box=stage.getBoundingClientRect();
                return parseFloat(getComputedStyle(label).fontSize)>=12 &&
                    text.left>=box.left && text.right<=box.right && label.scrollWidth<=label.clientWidth+1;
            }''')
        if screenshots:
            self.apparatus.locator('.practice-three-stage').screenshot(
                path=screenshots/f'{self.name}-{self.page.viewport_size["width"]}.png')


def exercise(b,screenshots):
    b.tap('trigger')
    b.gate('Lắp đủ')
    for index,key in enumerate(PARTS[b.name]):
        b.tap('part-'+key)
        assert b.state()['parts']==(1<<(index+1))-1,(key,b.state())
    b.tap('trigger')
    b.gate('chưa nối')
    b.wire('red','sense')
    b.wire('blue','sense')
    b.tap('trigger')
    b.gate('cùng cổng')
    b.wire('blue','COM')
    b.wire('red','X')
    b.tap('trigger')
    b.gate('đúng cổng')
    b.wire('red','sense')
    b.charge_release(first=True)
    b.tap('part-source')
    b.gate('Đặt lại mạch')
    first=b.save(1)
    if b.name!='inductor_energy':
        start=b.projected('coil-cursor')
        b.drag('coil-cursor',{'x':start['x']+b.canvas.bounding_box()['width']*.092,'y':start['y']})
        assert 0<b.state()['cursor']<100,b.state()
        expect(b.page.locator('[data-practice-action=record]')).to_be_disabled()
    if b.name=='rl_response':
        assert first['current']==0 and first['timeConstant']==.05,first
        b.cursor(20)
        second=b.save(2)
        close(second['time'],.05)
        close(second['current'],.6*(1-math.exp(-1)))
        b.capture(screenshots)
        b.apparatus.locator('[data-coil-cursor]').press('End')
        third=b.save(3)
        close(third['current'],.6*(1-math.exp(-5)))
        return 3
    if b.name=='lc_oscillator':
        assert (first['electric'],first['magnetic'])==(7.2,0),first
        b.cursor(25)
        second=b.save(2)
        assert (second['electric'],second['magnetic'])==(0,7.2),second
        close(second['current'],-.12)
        b.cursor(50)
        third=b.save(3)
        close(third['capV'],-12)
        b.capture(screenshots)
        b.apparatus.locator('[data-coil-cursor]').press('End')
        close(b.save(4)['capV'],12)
        return 4
    if b.name=='rlc_free':
        assert (first['regime'],first['capV'],first['energy'])==(0,6,9000),first
        b.tap('reset')
        b.set_number('inductance',.2)
        b.set_number('resistance',40)
        b.charge_release()
        b.cursor(25)
        second=b.save(2)
        close(second['capV'],6*(1+1.25)*math.exp(-1.25))
        assert second['regime']==1 and second['critical']==40,second
        b.capture(screenshots)
        b.tap('reset')
        b.set_number('resistance',200)
        b.charge_release()
        b.apparatus.locator('[data-coil-cursor]').press('End')
        last=b.save(3)
        assert last['regime']==2 and 0<last['energy']<second['energy'],last
        return 3
    assert (first['current'],first['energy'],first['fluxLink'])==(2,200,200),first
    start=b.projected('coil-current')
    b.drag('coil-current',{'x':start['x']+b.canvas.bounding_box()['width']*.058,'y':start['y']})
    assert 20<b.state()['current']<=50,b.state()
    expect(b.page.locator('[data-practice-action=record]')).to_be_disabled()
    b.set_number('current',1)
    second=b.save(2)
    assert (second['current'],second['energy'],second['fluxLink'])==(1,50,100),second
    b.capture(screenshots)
    b.set_number('current',5)
    third=b.save(3)
    assert (third['current'],third['energy'],third['fluxLink'])==(5,1250,500),third
    return 3


def archive(b):
    original={'state':{'t':.05,'inductance':1,'resistance':20,'capacity':100},'config':{'mode':0},
              'rows':[{'values':[.06,.31]}],'notes':'Số đo trước đây','prediction':'Dòng tăng dần'}
    encoded=json.dumps(json.dumps({b.name:original},ensure_ascii=False))
    b.context.add_init_script(f'localStorage.setItem("thpt-lab-v1",{encoded});')
    b.page.reload(wait_until='domcontentloaded')
    control=b.page.locator('[data-practice-action=legacy]')
    expect(control).to_be_visible(timeout=20000)
    with b.page.expect_download() as downloaded:
        control.press('Enter')
    saved=json.loads(Path(downloaded.value.path()).read_text(encoding='utf-8'))
    assert saved=={'schema':'thpt.session.v1','id':b.name,**original,'progress':[False]*3},saved


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4179')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=CASES)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for name in (args.lab,) if args.lab else CASES:
                    b=Coil(browser,args.url,name,width)
                    try:
                        b.verify_notebook(exercise(b,args.screenshots))
                        if width==1280:
                            archive(b)
                        print(f'PASS {name} {width}px assembly, cables, trigger and trace, repeat, bounds and notebook'
                              +(', archive' if width==1280 else ', readable label'),flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()
