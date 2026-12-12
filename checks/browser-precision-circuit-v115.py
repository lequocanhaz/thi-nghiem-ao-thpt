#!/usr/bin/env python3
"""Operate the compensation, Kelvin, and star–delta primary 3D workbenches."""
import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect, sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
CASES=('emf_compensation','kelvin_four_wire','star_delta')
PARTS={'emf_compensation':('rail','reference','test'),'kelvin_four_wire':('supply','specimen'),'star_delta':('R1','R2','R3')}
METERS={'emf_compensation':'Điện kế','kelvin_four_wire':'Vôn kế','star_delta':'Ôm kế'}


class Precision(Bench):
    def tap(self,key):
        self.click('precision-'+key)

    def wire(self,lead,port):
        self.drag('lead-'+lead,self.projected('terminal-'+port))
        assert self.state()[lead]==port,(lead,port,self.state())

    def field(self,key,value):
        control=self.apparatus.locator(f'[data-precision-field={key}]')
        control.fill(str(value))
        control.press('Tab')

    def gate(self,text):
        expect(self.page.locator('#practiceStatus')).to_contain_text(text)
        expect(self.page.locator('[data-practice-action=record]')).to_be_disabled()

    def setup(self,bit_name='mounted'):
        for index,key in enumerate(PARTS[self.name]):
            self.tap('part-'+key)
            assert self.state()[bit_name]==(1<<(index+1))-1,(key,self.state())

    def save(self,index):
        self.tap('read')
        button=self.page.locator('[data-practice-action=record]')
        expect(button).to_be_enabled()
        button.press('Enter')
        expect(self.page.locator('#practiceRows tr')).to_have_count(index)
        return self.stored()['runs'][0]['readings'][-1]['values']

    def capture(self,screenshots):
        if self.touch:
            label=self.apparatus.locator('.practice-screen-label:visible').filter(has_text=METERS[self.name]).first
            expect(label).to_be_visible()
            assert label.evaluate('''el=>parseFloat(getComputedStyle(el).fontSize)>=12
                && el.scrollWidth<=el.clientWidth+1
                && el.getBoundingClientRect().right<=el.closest('.practice-three-stage').getBoundingClientRect().right''')
        if screenshots:
            self.apparatus.locator('.practice-three-stage').screenshot(
                path=screenshots/f'{self.name}-{self.page.viewport_size["width"]}.png')


def close(actual,expected):
    assert abs(actual-expected)<1e-6,(actual,expected)


def compensation(b,screenshots):
    def slide(length):
        zero=b.projected('precision-rail-zero')
        end=b.projected('precision-rail-end')
        target={key:zero[key]+(end[key]-zero[key])*length/100 for key in ('x','y')}
        if b.touch and length==40:
            start=b.projected('precision-wiper')
            b.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for step in range(1,11):
                point={key:start[key]+(target[key]-start[key])*step/10 for key in ('x','y')}
                b.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
            expect(b.apparatus.locator('.practice-screen-label:visible').filter(has_text='Điện kế')).to_contain_text('· 0 mV')
            assert b.state()['contact']==0,b.state()
            b.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            b.drag('precision-wiper',target)
        assert b.state()['contact']==length,b.state()
    b.wire('red','X')
    b.wire('blue','COM')
    b.tap('power')
    b.gate('đúng cổng')
    b.wire('red','G')
    b.tap('power')
    b.tap('read')
    b.gate('về 0')
    slide(40)
    b.tap('read')
    assert b.state()['referenceMark']==40,b.state()
    b.gate('Đã lưu điểm bù chuẩn')
    b.tap('power')
    b.tap('model')
    assert b.state()['source']=='test',b.state()
    b.tap('power')
    slide(48)
    first=b.save(1)
    close(first['emf'],1.2216)
    close(first['gradient'],25.45)
    b.capture(screenshots)
    close(b.save(2)['emf'],first['emf'])
    b.tap('power')
    b.field('railSetting',3)
    b.field('sampleSetting',3)
    assert b.state()['referenceMark'] is None,b.state()
    b.tap('model')
    b.tap('power')
    slide(70)
    b.tap('read')
    b.tap('power')
    b.tap('model')
    b.tap('power')
    slide(98)
    third=b.save(3)
    assert third['referenceLength']==70 and third['unknownLength']==98,third
    close(third['emf'],1.4252)
    return 3


def kelvin(b,screenshots):
    b.wire('forceRed','FP')
    b.wire('forceBlue','FN')
    b.wire('senseRed','FP')
    b.wire('senseBlue','SN')
    b.tap('power')
    b.gate('Hai dây U')
    b.wire('senseBlue','FN')
    b.tap('power')
    first=b.save(1)
    assert (first['method'],first['resistance'],first['voltage'])==(2,.5,500),first
    b.tap('power')
    b.wire('senseRed','SP')
    b.wire('senseBlue','SN')
    b.tap('power')
    second=b.save(2)
    assert (second['method'],second['resistance'],second['voltage'])==(4,.1,100),second
    b.capture(screenshots)
    b.field('current',2)
    third=b.save(3)
    assert (third['method'],third['resistance'],third['voltage'])==(4,.1,200),third
    return 3


def star_delta(b,screenshots):
    b.wire('red','A')
    b.wire('blue','A')
    b.tap('power')
    b.gate('cùng cổng')
    b.wire('blue','B')
    b.tap('power')
    assert b.save(1)['resistance']==70
    b.tap('power')
    b.wire('red','C')
    b.tap('power')
    assert b.save(2)['resistance']==90
    b.tap('power')
    b.wire('blue','A')
    b.tap('power')
    assert b.save(3)['resistance']==80
    b.tap('power')
    b.tap('model')
    assert b.state()['model']=='delta',b.state()
    b.tap('power')
    b.gate('Lắp đủ')
    b.setup('delta')
    b.tap('power')
    row=b.save(4)
    assert (row['model'],row['pair'],row['resistance'])==(2,3,80),row
    b.capture(screenshots)
    b.tap('power')
    b.wire('red','B')
    b.tap('power')
    assert b.save(5)['resistance']==70
    b.tap('power')
    b.wire('blue','C')
    b.tap('power')
    assert b.save(6)['resistance']==90
    b.tap('power')
    b.field('r2',100)
    b.tap('power')
    assert b.save(7)['resistance']==150
    return 7


def archive(b):
    previous={'state':{'t':0,'source2':1,'r1':30,'sample':.1,'referenceLength':40},'config':{'mode':2},
              'rows':[{'values':[.1,40,50]}],'notes':'Số đo cũ','prediction':'Đo lại'}
    encoded=json.dumps(json.dumps({b.name:previous},ensure_ascii=False))
    b.context.add_init_script(f'localStorage.setItem("thpt-lab-v1",{encoded});')
    b.page.reload(wait_until='domcontentloaded')
    control=b.page.locator('[data-practice-action=legacy]')
    expect(control).to_be_visible(timeout=20000)
    with b.page.expect_download() as result:
        control.press('Enter')
    data=json.loads(Path(result.value.path()).read_text(encoding='utf-8'))
    assert data=={'schema':'thpt.session.v1','id':b.name,**previous,'progress':[False]*3},data


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=CASES)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    exercises=dict(zip(CASES,(compensation,kelvin,star_delta)))
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for name in (args.lab,) if args.lab else CASES:
                    b=Precision(browser,args.url,name,width)
                    try:
                        b.tap('power')
                        b.gate('Lắp đủ')
                        b.setup()
                        b.tap('power')
                        b.gate('Còn dây')
                        count=exercises[name](b,args.screenshots)
                        b.verify_notebook(count)
                        if width==1280:
                            archive(b)
                        print(f'PASS {name} {width}px physical wiring, invalid controls, repeat and bounds, notebook'
                              +(', previous archive' if width==1280 else ', compact meter label'),flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()
