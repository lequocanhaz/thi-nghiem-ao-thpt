#!/usr/bin/env python3
"""Exercise the accessible 2D ray slab and microscope on their catalogue routes."""
import argparse
import csv
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


CASES = (
    ('ray_slab', 'shiftCm (cm)'),
    ('apparent_depth', 'apparentM (m)'),
)


class Rail:
    def __init__(self, browser, base, lab, width):
        self.lab = lab
        self.touch = width < 600
        self.english = width == 390
        locale = 'en-US' if self.english else 'vi-VN'
        self.context = browser.new_context(viewport={'width': width, 'height': 940},
                                           has_touch=self.touch, is_mobile=self.touch,
                                           locale=locale, accept_downloads=True)
        self.context.add_init_script(f"localStorage.setItem('quanh.locale.v1', '{locale}')")
        self.page = self.context.new_page()
        self.cdp = self.context.new_cdp_session(self.page) if self.touch else None
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.goto(base.rstrip('/') + '/index.html#lab/' + lab, wait_until='domcontentloaded')
        self.shell = self.page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
        self.canvas = self.shell.locator('.refraction-rail-stage canvas')
        self.handle = self.shell.locator('[data-rail-handle]')
        self.status = self.shell.locator('[data-rail-status]')
        self.report = self.shell.locator('#practiceStatus')
        self.record = self.shell.locator('[data-practice-action=record]')
        self.shell.locator('[data-practice-view="2d"]').press('Enter', timeout=22000)
        expect(self.canvas).to_be_visible(timeout=22000)
        expect(self.shell.locator('#labSelect')).to_have_value(lab)
        assert self.shell.locator('a[href*="practice=1"], [data-practice-entry], #visual').count() == 0
        introductory = ('Mount the ray box' if lab == 'ray_slab' else 'Mount the travelling microscope') if self.english else (
            'Lắp đèn tia' if lab == 'ray_slab' else 'Lắp kính hiển vi dịch chuyển')
        expect(self.status).to_contain_text(introductory)

    def action(self, action):
        button = self.shell.locator(f'[data-rail-action={action}]')
        if self.touch:
            button.press('Enter')
        else:
            button.click()

    def set(self, key, value):
        field = self.shell.locator(f'[data-rail-field={key}]')
        field.fill(str(value))
        field.press('Tab')
        assert math.isclose(float(field.input_value()), value, abs_tol=1e-10)

    def check(self, name):
        expect(self.status).to_have_attribute('data-rail-status', name)

    def actual(self):
        return float(self.handle.get_attribute('aria-valuenow'))

    def drag(self, x, y):
        self.handle.scroll_into_view_if_needed()
        stage = self.canvas.bounding_box()
        handle = self.handle.bounding_box()
        source = {'x': handle['x'] + handle['width']/2, 'y': handle['y'] + handle['height']/2}
        dest = {'x': stage['x']+stage['width']*x/560, 'y': stage['y']+stage['height']*y/350}
        if self.touch:
            self.cdp.send('Input.dispatchTouchEvent', {'type':'touchStart', 'touchPoints':[source]})
            for step in range(1,9):
                point = {axis: source[axis]+(dest[axis]-source[axis])*step/8 for axis in ('x','y')}
                self.cdp.send('Input.dispatchTouchEvent', {'type':'touchMove', 'touchPoints':[point]})
            self.cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]})
        else:
            self.page.mouse.move(source['x'],source['y'])
            self.page.mouse.down()
            self.page.mouse.move(dest['x'],dest['y'],steps=10)
            self.page.mouse.up()

    def stored(self):
        return self.page.evaluate(
            "(id) => JSON.parse(localStorage.getItem('quanh-practice-' + id + '-v1'))", self.lab)

    def blocked(self):
        self.action('read')
        expect(self.report).to_have_attribute('data-error', 'true')
        expect(self.record).to_be_disabled()

    def save(self,count):
        self.action('read')
        expect(self.record).to_be_enabled()
        self.record.press('Enter')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        return self.stored()['runs'][0]['readings'][-1]['values']

    def finish(self, count, column):
        previous = self.stored()
        self.page.reload(wait_until='domcontentloaded')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count, timeout=22000)
        assert self.stored() == previous and not self.errors,self.errors
        assert self.page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with self.page.expect_download() as exported:
            self.shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8')) == previous
        with self.page.expect_download() as exported:
            self.shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            rows = list(csv.reader(stream))
        assert column in rows[0] and len(rows) == count+1,rows


def deviation(incidence,index,thickness):
    angle = math.radians(incidence)
    bent = math.asin(math.sin(angle)/index)
    return thickness*math.sin(angle-bent)/math.cos(bent), math.degrees(bent)


def slab(bench):
    bench.blocked()
    bench.action('laser')
    bench.action('detector')
    bench.action('power')
    bench.action('zero')
    expect(bench.report).to_have_attribute('data-error', 'true')
    bench.drag(224,299)
    assert abs(bench.actual()) <= .03,bench.actual()
    bench.set('trackTicks',0)
    bench.action('zero')
    bench.check('insert')
    bench.action('insert')
    bench.blocked()
    expected,bent = deviation(30,1.5,1)
    bench.set('trackTicks',round(expected,2))
    bench.handle.press('ArrowRight')
    bench.blocked()
    bench.handle.press('ArrowLeft')
    first=bench.save(1)
    assert (first['shiftCm'],first['bentDeg'],first['emergentDeg']) == (round(expected,2),round(bent,2),30),first

    bench.set('thicknessTicks',2)
    bench.check('left')
    bench.blocked()
    expected,bent = deviation(30,1.5,2)
    bench.set('trackTicks',round(expected,2))
    second=bench.save(2)
    assert (second['shiftCm'],second['bentDeg'],second['emergentDeg']) == (round(expected,2),round(bent,2),30),second

    bench.set('angleDeg',65)
    bench.check('empty')
    bench.blocked()
    bench.action('insert')
    bench.set('trackTicks',0)
    bench.action('zero')
    bench.set('indexHundredths',1)
    bench.set('thicknessTicks',15)
    bench.action('insert')
    third=bench.save(3)
    assert (third['shiftCm'],third['bentDeg'],third['emergentDeg'],third['thicknessCm']) == (0,65,65,15),third
    return 3


def depth(bench):
    bench.blocked()
    bench.action('microscope')
    bench.action('target')
    bench.action('water')
    bench.blocked()
    bench.action('water')
    bench.handle.press('Home')
    bench.action('zero')
    bench.check('above')
    bench.blocked()
    bench.set('trackTicks',1)
    bench.action('read')
    expect(bench.shell.locator('[data-rail-dry]')).to_be_visible()
    expect(bench.record).to_be_disabled()
    bench.action('water')
    bench.check('below')
    bench.blocked()

    bench.drag(492,100+202*75/145)
    assert abs(bench.actual()-.75) <= .04,bench.actual()
    bench.set('trackTicks',.75)
    bench.handle.press('ArrowUp')
    bench.blocked()
    bench.handle.press('ArrowDown')
    first=bench.save(1)
    assert (first['depthM'],first['apparentM'],first['riseM'],first['ratio']) == (1,.75,.25,1.3333),first
    bench.set('indexHundredths',1.6)
    bench.blocked()
    bench.set('trackTicks',.63)
    second=bench.save(2)
    assert (second['depthM'],second['apparentM'],second['riseM'],second['ratio']) == (1,.63,.37,1.5873),second

    bench.set('depthTicks',.02)
    bench.check('drain')
    bench.blocked()
    bench.action('water')
    bench.set('trackTicks',.02)
    bench.action('read')
    bench.action('water')
    bench.set('trackTicks',.01)
    third=bench.save(3)
    assert (third['depthM'],third['apparentM'],third['riseM']) == (.02,.01,.01),third
    return 3


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=[1280,390,320])
    args=parser.parse_args()
    widths=[args.width] if args.width else [1280,390,320]
    with sync_playwright() as playwright:
        chromium=playwright.chromium.launch(executable_path=args.chromium, headless=True)
        try:
            for width in widths:
                for lab,column in CASES:
                    bench=Rail(chromium,args.url,lab,width)
                    try:
                        count=(slab if lab=='ray_slab' else depth)(bench)
                        bench.finish(count,column)
                        print(f'PASS {lab} {width}px: {count} measurements, wrong placement, drag, keyboard, reload and CSV/JSON',flush=True)
                    finally:
                        bench.context.close()
        finally:
            chromium.close()


if __name__ == '__main__':
    main()
