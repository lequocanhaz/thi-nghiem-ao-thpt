#!/usr/bin/env python3
"""Use the loaded divider and sliding potentiometer on their primary pages."""
import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Bench:
    def __init__(self, browser, base, lab, width):
        self.lab = lab
        self.touch = width < 600
        self.context = browser.new_context(viewport={'width':width,'height':900},has_touch=self.touch,
                                          is_mobile=self.touch,locale='vi-VN',accept_downloads=True)
        self.page = self.context.new_page()
        self.errors = []
        self.page.on('pageerror',lambda problem:self.errors.append(str(problem)))
        self.page.goto(base.rstrip('/')+'/index.html#lab/'+lab,wait_until='domcontentloaded')
        self.shell = self.page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
        expect(self.shell.locator('.divider-bench')).to_be_visible(timeout=22000)
        self.shell.locator('[data-practice-view=2d]').press('Enter')
        expect(self.shell.locator('#labSelect')).to_have_value(lab)
        assert self.shell.locator("[data-practice-entry], a[href*='practice=1'], a[href*='view=model']").count() == 0
        self.status = self.shell.locator('#practiceStatus')
        self.record = self.shell.locator('[data-practice-action=record]')

    def button(self, css):
        locator = self.shell.locator(css)
        if self.touch:
            locator.press('Enter')
        else:
            locator.click()

    def action(self, action):
        self.button(f'[data-divider-action={action}]')

    def connect(self, clip, post):
        self.button(f'[data-divider-clip={clip}]')
        self.button(f'[data-divider-post={post}]')

    def gear(self):
        self.action('read')
        expect(self.status).to_contain_text('Lắp nguồn')
        expect(self.record).to_be_disabled()
        self.action('panel')
        self.action('supply')
        self.action('power')
        self.action('read')
        expect(self.status).to_contain_text('cả hai que')
        expect(self.record).to_be_disabled()

    def connect_to_output(self):
        source = self.shell.locator('[data-divider-clip=red]')
        target = self.shell.locator('[data-divider-post=tap]')
        source.evaluate("element => element.scrollIntoView({block:'center', behavior:'instant'})")
        sb, tb = source.bounding_box(), target.bounding_box()
        start = {'x':sb['x']+sb['width']/2,'y':sb['y']+sb['height']/2}
        end = {'x':tb['x']+tb['width']/2,'y':tb['y']+tb['height']/2}
        self.drag(start,end)
        expect(target).to_have_attribute('data-attached','red')

    def drag(self,start,end):
        if self.touch:
            cdp = self.context.new_cdp_session(self.page)
            try:
                cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
                for index in range(1,11):
                    point = {axis:start[axis]+(end[axis]-start[axis])*index/10 for axis in ('x','y')}
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
                cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            finally:
                cdp.detach()
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'],end['y'],steps=10)
            self.page.mouse.up()

    def stored(self):
        return self.page.evaluate("(id) => JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))",self.lab)

    def read(self,count):
        self.action('read')
        expect(self.record).to_be_enabled()
        self.record.press('Enter')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        return self.stored()['runs'][0]['readings'][-1]['values']

    def setting(self,key,value):
        inp = self.shell.locator(f'[data-divider-setting={key}]')
        inp.fill(str(value))
        inp.press('Tab')

    def persist(self,count):
        before = self.stored()
        self.page.reload(wait_until='domcontentloaded')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count,timeout=22000)
        assert self.stored() == before and not self.errors,self.errors
        assert self.page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with self.page.expect_download() as exported:
            self.shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8')) == before
        with self.page.expect_download() as exported:
            self.shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            rows = list(csv.reader(stream))
        assert 'outputV (V)' in rows[0] and len(rows) == count+1


def voltage_divider(bench):
    bench.gear()
    bench.connect_to_output()
    bench.connect('black','tap')
    bench.action('read')
    expect(bench.status).to_contain_text('cùng một cọc')
    expect(bench.record).to_be_disabled()
    bench.connect('black','return')
    first = bench.read(1)
    assert first['outputV']==8 and first['withLoad']==0 and first['supplyMa']==40 and first['loadMa']==0,first
    bench.action('load')
    expect(bench.status).to_contain_text('Tắt nguồn')
    bench.action('power')
    bench.action('load')
    bench.action('power')
    second = bench.read(2)
    assert abs(second['outputV']-7.0588235294117645)<1e-6 and second['withLoad']==1,second
    assert abs(second['loadMa']-14.117647058823529)<1e-6,second
    bench.connect('red','return')
    expect(bench.record).to_be_disabled()
    bench.connect('black','tap')
    reversed_probes = bench.read(3)
    assert reversed_probes['outputV']==-second['outputV'],reversed_probes
    bench.setting('supplyV',0)
    zero = bench.read(4)
    assert zero['outputV']==0 and zero['supplyMa']==0,zero
    bench.persist(4)


def potentiometer(bench):
    bench.gear()
    bench.connect_to_output()
    bench.connect('black','source')
    bench.action('read')
    expect(bench.status).to_contain_text('giữa điểm ra và cực nguồn âm')
    expect(bench.record).to_be_disabled()
    bench.connect('black','return')
    first = bench.read(1)
    assert first['wiperPercent']==50 and first['outputV']==6 and first['lowerOhm']==10,first
    wiper = bench.shell.locator('[data-divider-wiper]')
    wiper.evaluate("element => element.scrollIntoView({block:'center', behavior:'instant'})")
    box = wiper.bounding_box()
    start = {'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}
    end = {'x':box['x']+box['width']*.76,'y':start['y']}
    bench.drag(start,end)
    expect(bench.record).to_be_disabled()
    value=int(wiper.input_value())
    assert 33<=value<=42,value
    second = bench.read(2)
    assert second['wiperPercent']==value*2 and abs(second['outputV']-.24*value)<.00001,second
    wiper.press('Home')
    expect(bench.record).to_be_disabled()
    assert bench.read(3)['outputV']==0
    wiper.press('End')
    assert bench.read(4)['outputV']==12
    bench.persist(4)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for scenario in (voltage_divider,potentiometer):
                for width in (1280,390,320):
                    bench = Bench(browser,args.url,scenario.__name__,width)
                    try:
                        scenario(bench)
                    finally:
                        bench.context.close()
                    print(f'PASS {scenario.__name__} {width}px: primary bench, physical drag, wrong probes, result, reload and exports',flush=True)
        finally:
            browser.close()
