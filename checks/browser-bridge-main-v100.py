#!/usr/bin/env python3
"""Assemble both Wheatstone bridge variants on their main lesson pages."""
import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Bridge:
    def __init__(self, browser, base, lab, width):
        self.id = lab
        self.touch = width < 600
        self.context = browser.new_context(viewport={'width':width,'height':900},
                                           has_touch=self.touch,is_mobile=self.touch,
                                           locale='vi-VN',accept_downloads=True)
        self.page = self.context.new_page()
        self.cdp = self.context.new_cdp_session(self.page) if self.touch else None
        self.errors=[]
        self.page.on('pageerror',lambda error:self.errors.append(str(error)))
        self.page.goto(base.rstrip('/')+'/#lab/'+lab,wait_until='domcontentloaded')
        self.shell=self.page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
        self.shell.locator('[data-practice-view="2d"]').click()
        expect(self.shell.locator('.bridge-board')).to_be_visible(timeout=22000)
        expect(self.shell.locator('#labSelect')).to_have_value(lab)
        assert self.shell.locator('a[href*="practice=1"],[data-practice-entry]').count()==0
        self.status=self.shell.locator('#practiceStatus')
        self.record=self.shell.locator('[data-practice-action=record]')
        self.screen=self.shell.locator('[data-bridge-screen]')

    def activate(self,selector):
        locator=self.shell.locator(selector)
        if self.touch:
            locator.press('Enter')
        else:
            locator.click()

    def action(self,name):
        self.activate(f'[data-bridge-action={name}]')

    def set(self,key,value):
        field=self.shell.locator(f'[data-bridge-setting={key}]')
        field.fill(str(value))
        field.press('Tab')

    def place(self,color,node):
        self.activate(f'[data-bridge-probe={color}]')
        self.activate(f'[data-bridge-node={node}]')

    def drag(self,color,node):
        origin=self.shell.locator(f'[data-bridge-probe={color}]')
        target=self.shell.locator(f'[data-bridge-node={node}]')
        origin.scroll_into_view_if_needed()
        a,b=origin.bounding_box(),target.bounding_box()
        midpoint=(a['y']+a['height']/2+b['y']+b['height']/2)/2
        self.page.evaluate("(y) => window.scrollBy({top:y-innerHeight/2,behavior:'instant'})",midpoint)
        a,b=origin.bounding_box(),target.bounding_box()
        start={'x':a['x']+a['width']/2,'y':a['y']+a['height']/2}
        end={'x':b['x']+b['width']/2,'y':b['y']+b['height']/2}
        assert origin.evaluate("(el,p) => el.contains(document.elementFromPoint(p.x,p.y))",start),start
        assert target.evaluate("(el,p) => el.contains(document.elementFromPoint(p.x,p.y))",end),end
        if self.touch:
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for step in range(1,10):
                point={axis:start[axis]+(end[axis]-start[axis])*step/9 for axis in ('x','y')}
                self.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'],end['y'],steps=10)
            self.page.mouse.up()
        expect(target).to_have_attribute('data-probe',color)

    def setup(self):
        self.action('power')
        expect(self.status).to_contain_text('Lắp đủ bốn điện trở')
        expect(self.record).to_be_disabled()
        for key in ('r1','r2','r3','r4'):
            self.activate(f'[data-bridge-fit={key}]')
            expect(self.shell.locator(f'[data-bridge-fit={key}]')).to_have_attribute('aria-pressed','true')
        self.action('power')
        self.action('read')
        expect(self.status).to_contain_text('cả hai que đo')
        self.drag('red','A')
        self.place('black','A')
        self.action('read')
        expect(self.status).to_contain_text('cùng một nút')
        expect(self.record).to_be_disabled()
        self.place('red','B')
        self.action('read')
        expect(self.status).to_contain_text('đảo chiều')
        self.place('black','B')
        self.place('red','P')
        self.action('read')
        expect(self.status).to_contain_text('Đo giữa hai nút A và B')
        self.place('red','A')
        expect(self.record).to_be_disabled()

    def stored(self):
        return self.page.evaluate("(id) => JSON.parse(localStorage.getItem('quanh-practice-' + id + '-v1'))",self.id)

    def record_at(self,count):
        self.action('read')
        expect(self.record).to_be_enabled()
        self.record.press('Enter')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        return self.stored()['runs'][0]['readings'][-1]['values']

    def persist(self,count,column):
        before=self.stored()
        self.page.reload(wait_until='domcontentloaded')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count,timeout=22000)
        assert self.stored()==before and not self.errors,self.errors
        assert self.page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with self.page.expect_download() as exported:
            self.shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf8'))==before
        with self.page.expect_download() as exported:
            self.shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig',newline='') as csv_file:
            rows=list(csv.reader(csv_file))
        assert column in rows[0] and len(rows)==count+1,rows


def ideal(bench):
    bench.setup()
    first=bench.record_at(1)
    assert (first['sourceV'],first['aV'],first['bV'],first['differenceV'])==(6,4,3.6,.4),first
    bench.set('r4',60)
    expect(bench.screen).to_have_attribute('data-zero','true')
    expect(bench.record).to_be_disabled()
    second=bench.record_at(2)
    assert (second['r4'],second['aV'],second['bV'],second['differenceV'])==(60,4,4,0),second
    bench.set('r4',90)
    third=bench.record_at(3)
    assert (third['r4'],third['aV'],third['bV'],third['differenceV'])==(90,4,4.5,-.5),third
    bench.action('clear')
    expect(bench.record).to_be_disabled()
    bench.persist(3,'differenceV (V)')


def loaded(bench):
    bench.setup()
    for count,meter in enumerate((100,200),1):
        if count>1:
            bench.set('meterOhm',meter)
        data=bench.record_at(count)
        a=1/30+1/40+1/meter
        d=1/50+1/60+1/meter
        coupling=-1/meter
        denominator=a*d-coupling**2
        va=(12/30*d-coupling*12/50)/denominator
        vb=(a*12/50-coupling*12/30)/denominator
        assert abs(data['meterMa']-(va-vb)/meter*1000)<.00051,data
        assert abs(data['aV']-va)<.00051 and abs(data['bV']-vb)<.00051,data
    bench.set('r1',25)
    bench.set('r4',80)
    expect(bench.screen).to_have_attribute('data-zero','true')
    zero=bench.record_at(3)
    assert (zero['r4'],zero['meterMa'],zero['openDifferenceV'])==(80,0,0),zero
    bench.set('r4',100)
    reversed_current=bench.record_at(4)
    assert reversed_current['meterMa'] < 0,reversed_current
    bench.action('clear')
    expect(bench.record).to_be_disabled()
    bench.persist(4,'meterMa (mA)')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--only',choices=('bridge','unbalanced_bridge'))
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium)
        try:
            for lesson,scenario in (('bridge',ideal),('unbalanced_bridge',loaded)):
                if args.only and lesson!=args.only:
                    continue
                for width in (1280,390,320):
                    bench=Bridge(browser,args.url,lesson,width)
                    try:
                        scenario(bench)
                    finally:
                        bench.context.close()
                    print(f'PASS {lesson} {width}px: fit, drag, probe mistakes, signed readings, CSV/JSON and reload',flush=True)
        finally:
            browser.close()
