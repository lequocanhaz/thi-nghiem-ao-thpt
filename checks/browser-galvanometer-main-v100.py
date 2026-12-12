#!/usr/bin/env python3
"""Wire and calibrate both galvanometer lessons on their primary routes."""
import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Bench:
    def __init__(self, browser, base, lab, width):
        self.lab = lab
        self.touch = width < 600
        self.context = browser.new_context(viewport={'width': width, 'height': 920},
                                           has_touch=self.touch, is_mobile=self.touch,
                                           locale='vi-VN', accept_downloads=True)
        self.page = self.context.new_page()
        self.cdp = self.context.new_cdp_session(self.page) if self.touch else None
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.goto(base.rstrip('/') + '/#lab/' + lab, wait_until='domcontentloaded')
        self.shell = self.page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
        self.status = self.shell.locator('#practiceStatus')
        self.record = self.shell.locator('[data-practice-action=record]')
        self.power = self.shell.locator('[data-galv-action=power]')
        self.verify = self.shell.locator('[data-galv-action=verify]')
        self.level = self.shell.locator('[data-galv-level]')
        self.shell.locator('[data-practice-view="2d"]').click()
        expect(self.shell.locator('.galv-board')).to_be_visible(timeout=22000)
        expect(self.shell.locator('#labSelect')).to_have_value(lab)
        assert self.shell.locator('[data-practice-entry], a[href*="practice=1"]').count() == 0

    def native(self, selector):
        button = self.shell.locator(selector)
        if self.touch:
            button.press('Enter')
        else:
            button.click()

    def wire(self, first, second):
        self.native(f'[data-galv-post="{first}"]')
        self.native(f'[data-galv-post="{second}"]')

    def drag(self, first, second):
        a = self.shell.locator(f'[data-galv-post="{first}"]')
        b = self.shell.locator(f'[data-galv-post="{second}"]')
        a.scroll_into_view_if_needed()
        box_a = a.bounding_box()
        box_b = b.bounding_box()
        start = {'x':box_a['x']+box_a['width']/2,'y':box_a['y']+box_a['height']/2}
        end = {'x':box_b['x']+box_b['width']/2,'y':box_b['y']+box_b['height']/2}
        if self.touch:
            self.cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[start]})
            for index in range(1,10):
                point = {axis:start[axis]+(end[axis]-start[axis])*index/9 for axis in ('x','y')}
                self.cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[point]})
            self.cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'],end['y'],steps=9)
            self.page.mouse.up()

    def set(self, key, value):
        control = self.shell.locator(f'[data-galv-setting={key}]')
        control.fill(str(value))
        control.press('Tab')

    def store(self):
        return self.page.evaluate("(id) => JSON.parse(localStorage.getItem('quanh-practice-' + id + '-v1'))",
                                  self.lab)

    def toggle(self):
        self.power.press('Enter')

    def remove_short_and_assemble(self, wires):
        self.toggle()
        expect(self.status).to_contain_text('Mạch chưa kín')
        expect(self.record).to_be_disabled()
        self.drag('P','N')
        expect(self.shell.locator('[data-galv-remove="P:N"]')).to_be_visible()
        self.toggle()
        expect(self.status).to_contain_text('nối tắt')
        expect(self.record).to_be_disabled()
        self.native('[data-galv-remove="P:N"]')
        for first, second in wires:
            self.wire(first,second)
        expect(self.shell.locator('.galv-leads li')).to_have_count(len(wires))

    def blocked_calibration(self):
        self.toggle()
        expect(self.power).to_have_attribute('aria-pressed','true')
        self.verify.press('Enter')
        expect(self.status).to_contain_text('100%')
        self.level.press('End')
        self.verify.press('Enter')
        expect(self.status).to_contain_text('Kim vượt thang')
        expect(self.record).to_be_disabled()
        self.toggle()

    def read(self, count):
        self.toggle()
        self.level.press('End')
        expect(self.record).to_be_disabled()
        self.verify.press('Enter')
        expect(self.record).to_be_enabled()
        self.record.press('Enter')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        return self.store()['runs'][0]['readings'][-1]['values']

    def persist(self, count):
        old = self.store()
        self.page.reload(wait_until='domcontentloaded')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count,timeout=22000)
        assert self.store() == old and not self.errors,self.errors
        assert self.page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with self.page.expect_download() as exported:
            self.shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8')) == old
        with self.page.expect_download() as exported:
            self.shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            rows = list(csv.reader(stream))
        assert 'resistorOhm (Ω)' in rows[0] and len(rows) == count+1,rows


def voltmeter(bench):
    bench.remove_short_and_assemble([('P','RA'),('RB','G+'),('G−','N')])
    bench.blocked_calibration()
    bench.set('resistorOhm',9900)
    first = bench.read(1)
    assert (first['appliedV'],first['coilMa'],first['inputOhm'],first['powerMw']) == (10,1,10000,10),first
    bench.toggle()
    bench.set('target',15)
    bench.set('resistorOhm',14900)
    second = bench.read(2)
    assert (second['appliedV'],second['coilMa'],second['inputOhm']) == (15,1,15000),second
    bench.toggle()
    bench.set('target',.1)
    bench.set('coilMa',10)
    bench.set('coilOhm',1000)
    bench.toggle()
    expect(bench.status).to_contain_text('thấp hơn điện áp toàn thang')
    expect(bench.record).to_be_disabled()
    bench.set('target',10)
    bench.set('resistorOhm',0)
    boundary = bench.read(3)
    assert (boundary['resistorOhm'],boundary['coilMa'],boundary['inputOhm']) == (0,10,1000),boundary
    bench.persist(3)


def ammeter(bench):
    bench.remove_short_and_assemble([('P','G+'),('N','G−'),('P','RA'),('N','RB')])
    bench.blocked_calibration()
    bench.set('resistorOhm',0)
    bench.toggle()
    expect(bench.status).to_contain_text('Shunt 0 Ω')
    expect(bench.record).to_be_disabled()
    for count, target in enumerate((.5,.25),1):
        bench.set('target',target)
        bench.set('resistorOhm',.1/(target-.001))
        row = bench.read(count)
        assert (row['appliedA'],row['coilMa'],row['burdenV']) == (target,1,.1),row
        assert abs(row['shuntA'] - (target-.001)) < 1e-8,row
        bench.toggle()
    bench.persist(2)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--only',choices=('voltmeter_design','ammeter_shunt'))
    parser.add_argument('--width',choices=(1280,390,320),type=int)
    args = parser.parse_args()
    with sync_playwright() as api:
        browser = api.chromium.launch(executable_path=args.chromium)
        try:
            for lab, scenario in (('voltmeter_design',voltmeter),('ammeter_shunt',ammeter)):
                if args.only and args.only != lab:
                    continue
                for width in (args.width,) if args.width else (1280,390,320):
                    bench = Bench(browser,args.url,lab,width)
                    try:
                        scenario(bench)
                    finally:
                        bench.context.close()
                    print(f'PASS {lab} {width}px: direct wiring, gating, calibration, CSV/JSON and reload',flush=True)
        finally:
            browser.close()
