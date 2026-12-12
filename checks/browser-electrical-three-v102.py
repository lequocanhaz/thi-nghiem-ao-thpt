#!/usr/bin/env python3
"""Operate electrical instruments directly on each primary WebGL workbench."""
import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Bench:
    def __init__(self,browser,url,name,width,*,warm_catalog=False):
        self.name=name
        self.touch=width<600
        self.context=browser.new_context(viewport={'width':width,'height':900},has_touch=self.touch,
                                         is_mobile=self.touch,accept_downloads=True)
        self.page=self.context.new_page()
        self.cdp=self.context.new_cdp_session(self.page) if self.touch else None
        self.errors=[]
        self.page.on('pageerror',lambda problem:self.errors.append(str(problem)))
        base=url.rstrip('/')+'/index.html'
        if warm_catalog:
            self.page.goto(base+'#library',wait_until='commit')
            expect(self.page.locator('#cards a[href^="#lab/"]').first).to_be_visible(timeout=30000)
            self.page.evaluate("(id)=>location.hash='#lab/'+id",name)
        else:
            self.page.goto(base+'#lab/'+name,wait_until='commit')
        self.apparatus=self.page.locator(f'#main > .lab-interactive[data-experiment={name}] #practiceApparatus')
        self.canvas=self.apparatus.locator('[data-practice-canvas]')
        expect(self.canvas).to_be_visible(timeout=26000)
        expect(self.apparatus).to_have_attribute('data-practice-shown','3d')
        assert self.canvas.evaluate("el=>Boolean(el.getContext('webgl2'))")
        self.canvas.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        self.canvas.evaluate("""async () => {
            const resource=performance.getEntriesByType('resource').find(e=>new URL(e.name).pathname.endsWith('/l3/practice-three.js'));
            window.readBenchProjection=(await import(resource.name)).projectPracticeInstrument;
        }""")

    def projected(self,part):
        self.canvas.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        point=self.canvas.evaluate("(el, id)=>window.readBenchProjection(el,id)",part)
        assert point and 0<point['x']<self.page.viewport_size['width'],(part,point)
        return {'x':point['x'],'y':point['y']}

    def click(self,part):
        point=self.projected(part)
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[point]})
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.click(point['x'],point['y'])

    def drag(self,part,end):
        start=self.projected(part)
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for step in range(1,11):
                pos={key:start[key]+(end[key]-start[key])*step/10 for key in ('x','y')}
                self.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[pos]})
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'],end['y'],steps=10)
            self.page.mouse.up()

    def stored(self):
        return self.page.evaluate("(id)=>JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))",self.name)

    def state(self):
        return self.stored()['runs'][0]['state']

    def record(self,index):
        self.click('read')
        button=self.page.locator('[data-practice-action=record]')
        expect(button).to_be_enabled()
        button.press('Enter')
        expect(self.page.locator('#practiceRows tr')).to_have_count(index)
        return self.stored()['runs'][0]['readings'][-1]['values']

    def verify_notebook(self,count):
        whole=self.stored()
        with self.page.expect_download() as output:
            self.page.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(output.value.path()).read_text(encoding='utf-8'))==whole
        with self.page.expect_download() as output:
            self.page.locator('[data-practice-action=csv]').press('Enter')
        with Path(output.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            columns,*rows=csv.reader(stream)
        assert len(rows)==count and all(len(row)==len(columns) for row in rows)
        self.apparatus.locator('[data-practice-view="2d"]').press('Enter')
        expect(self.apparatus).to_have_attribute('data-practice-shown','2d')
        expect(self.page.locator('#practiceRows tr')).to_have_count(count)
        self.apparatus.locator('[data-practice-view="3d"]').press('Enter')
        expect(self.canvas).to_be_visible(timeout=26000)
        assert whole==self.stored()
        self.page.reload(wait_until='commit')
        expect(self.canvas).to_be_visible(timeout=26000)
        expect(self.page.locator('#practiceRows tr')).to_have_count(count)
        assert whole==self.stored() and not self.errors,self.errors
        assert self.page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')

    def invalid_record(self):
        self.click('read')
        expect(self.page.locator('[data-practice-action=record]')).to_be_disabled()


def voltage_divider(b):
    b.invalid_record()
    b.click('supply')
    b.click('panel')
    b.click('power')
    b.drag('lead-red',b.projected('terminal-tap'))
    b.drag('lead-black',b.projected('terminal-return'))
    s=b.state()
    assert s['powered'] and s['panel'] and (s['red'],s['black'])==('tap','return'),s
    assert b.record(1)['outputV']==8
    b.click('power')
    b.click('load')
    b.click('power')
    row=b.record(2)
    assert abs(row['outputV']-7.0588235294)<.000001,row
    voltage=b.apparatus.locator('[data-divider-setting=supplyV]')
    voltage.fill('0')
    voltage.press('Tab')
    assert b.record(3)['outputV']==0
    b.verify_notebook(3)


def potentiometer(b):
    b.invalid_record()
    b.click('supply')
    b.click('panel')
    b.click('power')
    b.drag('lead-red',b.projected('terminal-tap'))
    b.drag('lead-black',b.projected('terminal-return'))
    assert b.record(1)['outputV']==6
    point=b.projected('wiper')
    b.drag('wiper',{'x':point['x']+b.canvas.bounding_box()['width']*.10,'y':point['y']})
    s=b.state()
    assert s['wiper']>25,s
    row=b.record(2)
    assert abs(row['outputV']-12*s['wiper']/50)<.000001,row
    b.apparatus.locator('[data-divider-wiper]').press('Home')
    assert b.record(3)['outputV']==0
    b.verify_notebook(3)


def internalresistance(b):
    b.invalid_record()
    b.click('supply')
    b.drag('lead-positive',b.projected('terminal-pos'))
    b.drag('lead-negative',b.projected('terminal-neg'))
    assert b.record(1)['terminalV']==6
    b.click('load')
    b.click('switch')
    row=b.record(2)
    assert row['terminalV']==5 and row['currentA']==1,row
    assert b.apparatus.locator('[data-real-source-post=pos]').is_visible()
    b.click('switch')
    load=b.apparatus.locator('[data-real-source-knob=loadOhm]')
    load.fill('0.02')
    load.press('Tab')
    b.click('switch')
    row=b.record(3)
    assert abs(row['currentA']-6/1.02)<.00001 and abs(row['terminalV']-.02*6/1.02)<.00001,row
    b.verify_notebook(3)


def joule(b):
    b.invalid_record()
    b.click('water')
    b.click('heater')
    b.drag('lead-plus',b.projected('terminal-A'))
    b.drag('lead-minus',b.projected('terminal-B'))
    s=b.state()
    assert s['water'] and s['heater'] and (s['plus'],s['minus'])==('A','B'),s
    point=b.projected('probe')
    b.drag('probe',{'x':point['x'],'y':point['y']+b.canvas.bounding_box()['height']*.19})
    assert b.state()['probeMm']<110,b.state()
    # Align the physically moved probe with the water using the available keyboard instrument.
    gauge=b.apparatus.locator('[data-joule-probe]')
    gauge.press('Home')
    b.invalid_record()
    gauge.press('ArrowRight')
    gauge.press('ArrowRight')
    assert b.state()['probeMm']==2,b.state()
    assert b.record(1)['temperatureC']==20
    b.click('power')
    b.click('heat')
    row=b.record(2)
    assert (row['seconds'],row['heatJ'],row['temperatureC'])==(10,36,20.0861),row
    b.click('heat')
    row=b.record(3)
    assert (row['seconds'],row['heatJ'],row['temperatureC'])==(20,72,20.1722),row
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--only',choices=('voltage_divider','potentiometer','internalresistance','joule'))
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    args=parser.parse_args()
    with sync_playwright() as tool:
        browser=tool.chromium.launch(executable_path=args.chromium,
                                    args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        try:
            for scenario in (voltage_divider,potentiometer,internalresistance,joule):
                if args.only and args.only!=scenario.__name__:
                    continue
                for width in (args.width,) if args.width else (1280,390,320):
                    bench=Bench(browser,args.url,scenario.__name__,width)
                    try:
                        scenario(bench)
                    finally:
                        bench.context.close()
                    print(f'PASS {scenario.__name__} 3D {width}px controls, numbers and reload',flush=True)
        finally:
            browser.close()
