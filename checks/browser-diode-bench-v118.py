#!/usr/bin/env python3
"""Assemble rectifiers and a Zener regulator on their primary WebGL routes."""
import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect, sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
CASES=('half_rectifier','bridge_rectifier','rectifier_filter','zener_regulator')
PARTS={
    'half_rectifier':('source','D1','load','scope'),
    'bridge_rectifier':('source','D1','D2','D3','D4','load','scope'),
    'rectifier_filter':('source','bridge','load','scope'),
    'zener_regulator':('source','series','zener','load','meter'),
}


def close(actual,expected):
    assert abs(actual-expected)<max(1,abs(expected))*2e-6,(actual,expected)


class Diode(Bench):
    def tap(self,key):
        self.click('diode-'+key)

    def wire(self,lead,port):
        self.drag('lead-'+lead,self.projected('terminal-'+port))
        assert self.state()[lead]==port,(lead,port,self.state())

    def field(self,key,value):
        control=self.apparatus.locator(f'[data-diode-field={key}]')
        control.fill(str(value))
        control.press('Tab')

    def cursor(self,target):
        control=self.apparatus.locator('[data-diode-cursor]')
        control.press('Home')
        at=self.state()['cursor']
        while at<target-35:
            control.press('PageUp')
            read=self.state()['cursor']
            assert read>at,(at,read)
            at=read
        for _ in range(abs(target-at)//5):
            control.press('ArrowRight' if at<target else 'ArrowLeft')
        assert self.state()['cursor']==target,(target,self.state())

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

    def capture(self,shots):
        if self.touch:
            caption='Độ gợn' if self.name=='rectifier_filter' else 'U tải'
            meter=self.apparatus.locator('.practice-screen-label:visible').filter(has_text=caption)
            expect(meter).to_be_visible()
            assert meter.evaluate('''el=>{
                const box=el.closest('.practice-three-stage').getBoundingClientRect(), label=el.getBoundingClientRect();
                return parseFloat(getComputedStyle(el).fontSize)>=12&&el.scrollWidth<=el.clientWidth+1
                    &&label.left>=box.left&&label.right<=box.right;
            }''')
        if shots:
            self.apparatus.locator('.practice-three-stage').screenshot(path=shots/f'{self.name}-{self.page.viewport_size["width"]}.png')


def assemble(b):
    b.tap('power')
    b.gate('Lắp đủ')
    initial_required=PARTS[b.name]
    for index,key in enumerate(initial_required):
        b.tap('part-'+key)
        expected=(1<<(index+1))-1 if b.name!='rectifier_filter' or key!='scope' else 23
        assert b.state()['fitted']==expected,(key,b.state())
    b.tap('power')
    b.gate('chưa cắm')
    b.wire('red','output')
    b.wire('blue','output')
    b.tap('power')
    b.gate('cùng một cổng')
    b.wire('blue','COM')
    b.wire('red','input')
    b.tap('power')
    b.gate('Nối đầu đỏ')
    b.wire('red','output')
    if b.name!='rectifier_filter':
        key='zener' if b.name=='zener_regulator' else 'D1'
        b.tap('flip-'+key)
        assert b.state()['reversed']!=0,b.state()
        b.tap('power')
        b.gate('đang lắp ngược')
        b.tap('flip-'+key)
        assert b.state()['reversed']==0,b.state()
    b.tap('power')
    assert b.state()['powered'],b.state()
    b.tap('part-source')
    b.gate('Ngắt nguồn')


def exercise(b,shots):
    assemble(b)
    first=b.record_result(1)
    previous=b.state()['input' if b.name=='zener_regulator' else 'cursor']
    pos=b.projected('diode-adjust')
    b.drag('diode-adjust',{'x':pos['x']+b.canvas.bounding_box()['width']*.07,'y':pos['y']})
    assert b.state()['input' if b.name=='zener_regulator' else 'cursor']>previous,b.state()
    expect(b.page.locator('[data-practice-action=record]')).to_be_disabled()
    if b.name=='half_rectifier':
        close(first['output'],11.3)
        close(first['current'],226)
        b.cursor(270)
        assert b.record_result(2)['output']==0
        b.tap('power')
        b.field('peak',1)
        b.cursor(90)
        b.tap('power')
        close(b.record_result(3)['output'],.3)
        b.capture(shots)
        return 3
    if b.name=='bridge_rectifier':
        assert (first['output'],first['path'])==(10.6,1),first
        b.cursor(270)
        second=b.record_result(2)
        assert (second['output'],second['path'])==(10.6,2),second
        b.capture(shots)
        b.cursor(0)
        third=b.record_result(3)
        assert (third['output'],third['path'])==(0,0),third
        return 3
    if b.name=='rectifier_filter':
        assert (first['ripple'],first['capacity'])==(10.6,0),first
        b.tap('power')
        b.tap('part-capacitor')
        b.tap('flip-capacitor')
        b.tap('power')
        b.gate('đang lắp ngược')
        b.tap('flip-capacitor')
        b.tap('power')
        b.cursor(90)
        second=b.record_result(2)
        close(second['mean'],10.6/(1+.01))
        close(second['ripple'],second['mean']/50)
        b.capture(shots)
        b.tap('power')
        b.field('capacity',2000)
        b.tap('power')
        third=b.record_result(3)
        assert third['ripple']<second['ripple'] and third['capacity']==2000,third
        return 3
    assert (first['output'],first['regulated'])==(5.1,1),first
    b.field('input',5)
    second=b.record_result(2)
    close(second['output'],5*2000/2330)
    assert second['regulated']==0,second
    b.tap('power')
    b.field('series',100)
    b.field('load',10000)
    b.field('input',20)
    b.tap('power')
    b.tap('read')
    b.gate('vượt 0,5 W')
    b.field('input',12)
    third=b.record_result(3)
    assert (third['output'],third['regulated'])==(5.1,1),third
    close(third['power'],5.1*(6.9/.1-.51))
    b.capture(shots)
    return 3


def archive(b):
    legacy={'state':{'peak':12,'frequency':50,'resistance':75,'t':.02},'config':{'mode':1},
            'rows':[{'values':[.02,8.0]}],'notes':'Ghi chú cũ','prediction':'Tải lớn hơn'}
    encoded=json.dumps(json.dumps({b.name:legacy},ensure_ascii=False))
    b.context.add_init_script(f'localStorage.setItem("thpt-lab-v1",{encoded});')
    b.page.reload(wait_until='domcontentloaded')
    control=b.page.locator('[data-practice-action=legacy]')
    expect(control).to_be_visible(timeout=20000)
    with b.page.expect_download() as result:
        control.press('Enter')
    content=json.loads(Path(result.value.path()).read_text(encoding='utf-8'))
    assert content=={'schema':'thpt.session.v1','id':b.name,**legacy,'progress':[False]*3},content


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4189')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=CASES,action='append')
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for name in args.lab or CASES:
                    b=Diode(browser,args.url,name,width)
                    try:
                        b.verify_notebook(exercise(b,args.screenshots))
                        if width==1280:
                            archive(b)
                        print(f'PASS {name} {width}px sockets, polarity, probes, valid/boundary readings, repeat, reload/exports'
                              +(', previous-session archive' if width==1280 else ', meter label'),flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()
