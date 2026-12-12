#!/usr/bin/env python3
"""Take calibrated readings with the WebGL optics equipment on the catalogue routes."""
import argparse
import csv
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class OpticsBench:
    def __init__(self, browser, base, lab, width):
        self.lab = lab
        self.touch = width < 600
        self.context = browser.new_context(
            viewport={'width': width, 'height': 940}, has_touch=self.touch,
            is_mobile=self.touch, locale='en-US' if width == 390 else 'vi-VN', accept_downloads=True)
        locale = 'en-US' if width == 390 else 'vi-VN'
        self.context.add_init_script(f"localStorage.setItem('quanh.locale.v1', '{locale}')")
        self.page = self.context.new_page()
        self.cdp = self.context.new_cdp_session(self.page) if self.touch else None
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.goto(base.rstrip('/') + '/index.html#lab/' + lab, wait_until='domcontentloaded', timeout=60000)
        self.shell = self.page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
        self.canvas = self.shell.locator('canvas[data-practice-canvas]')
        self.report = self.shell.locator('#practiceStatus')
        self.record = self.shell.locator('[data-practice-action=record]')
        self.wait_for_3d()
        expect(self.shell.locator('#labSelect')).to_have_value(lab)
        assert self.shell.locator('a[href*="practice=1"], [data-practice-entry]').count() == 0

    def wait_for_3d(self):
        expect(self.canvas).to_be_visible(timeout=22000)
        expect(self.shell.locator('[data-practice-fit]')).to_be_visible()

    def point(self, name):
        point = self.canvas.evaluate('''async (canvas, name) => {
            const renderer = performance.getEntriesByType('resource').find(entry =>
                new URL(entry.name).pathname.endsWith('/l3/practice-three.js'));
            const {projectPracticeInstrument} = await import(renderer.name);
            const point = projectPracticeInstrument(canvas, name);
            return point && {x: point.x, y: point.y};
        }''', name)
        assert point and 0 < point['y'] < 940, (name, point)
        return point

    def tool(self, name):
        self.canvas.scroll_into_view_if_needed()
        point = self.point(name)
        if self.touch:
            self.page.touchscreen.tap(point['x'], point['y'])
        else:
            self.page.mouse.click(point['x'], point['y'])

    def drag(self, name, destination):
        self.canvas.scroll_into_view_if_needed()
        start, end = self.point(name), self.point(destination)
        if not self.touch:
            self.page.mouse.move(start['x'], start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'], end['y'], steps=8)
            self.page.mouse.up()
            return
        self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [start]})
        for index in range(1, 9):
            point = {axis: start[axis]+(end[axis]-start[axis])*index/8 for axis in ('x', 'y')}
            self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [point]})
        self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})

    def field(self, key):
        group = 'brewster' if self.lab == 'brewster' else 'rail'
        return self.shell.locator(f'[data-{group}-field={key}]')

    def tune(self, key, value):
        setting = self.field(key)
        setting.fill(str(value))
        setting.press('Tab')
        assert math.isclose(self.actual(key), value, abs_tol=1e-9)

    def actual(self, key):
        return float(self.field(key).input_value())

    def stored(self):
        return self.page.evaluate('''lab =>
            JSON.parse(localStorage.getItem('quanh-practice-' + lab + '-v1'))''', self.lab)

    def blocked(self, tool):
        self.tool(tool)
        expect(self.report).to_have_attribute('data-error', 'true')
        expect(self.record).to_be_disabled()

    def save(self, tool, count):
        self.tool(tool)
        expect(self.record).to_be_enabled()
        self.record.press('Enter')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        return self.stored()['runs'][0]['readings'][-1]['values']

    def finish(self, count):
        before = self.stored()
        self.page.reload(wait_until='domcontentloaded')
        self.wait_for_3d()
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        assert self.stored() == before
        self.shell.locator('[data-practice-view="2d"]').press('Enter')
        expect(self.canvas).to_have_count(0)
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        self.shell.locator('[data-practice-view="3d"]').press('Enter')
        self.wait_for_3d()
        assert self.stored() == before
        with self.page.expect_download() as export:
            self.shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(export.value.path()).read_text(encoding='utf-8')) == before
        with self.page.expect_download() as export:
            self.shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(export.value.path()).open(encoding='utf-8-sig', newline='') as stream:
            header, *rows = csv.reader(stream)
        measurement = {'ray_slab': 'shiftCm (cm)', 'apparent_depth': 'apparentM (m)',
                       'brewster': 'reflectedPercent (%)'}
        assert measurement[self.lab] in header and len(rows) == count
        assert not self.errors, self.errors
        assert self.page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')


def ray_slab(bench):
    bench.blocked('slab-read')
    for tool in ('slab-source-mount', 'slab-detector-mount', 'ray-box'):
        bench.tool(tool)
    bench.blocked('slab-zero')
    bench.drag('slab-detector', 'slab-zero-mark')
    assert abs(bench.actual('trackTicks')) < .28, bench.actual('trackTicks')
    bench.tune('trackTicks', 0)
    bench.tool('slab-zero')
    bench.tool('slab-seat')
    bench.blocked('slab-read')
    i = math.radians(30)
    r = math.asin(math.sin(i)/1.5)
    for count, thickness in enumerate((1, 2), 1):
        bench.tune('thicknessTicks', thickness)
        shift = round(thickness*math.sin(i-r)/math.cos(r), 2)
        bench.tune('trackTicks', shift)
        row = bench.save('slab-read', count)
        assert (row['shiftCm'], row['bentDeg'], row['emergentDeg']) == (shift, round(math.degrees(r), 2), 30)
    bench.tool('slab-seat')
    bench.tune('angleDeg', 65)
    bench.tune('trackTicks', 0)
    bench.tool('slab-zero')
    bench.tune('indexHundredths', 1)
    bench.tune('thicknessTicks', 15)
    bench.tool('slab-seat')
    row = bench.save('slab-read', 3)
    assert (row['shiftCm'], row['bentDeg'], row['emergentDeg'], row['thicknessCm']) == (0, 65, 65, 15)
    return 3


def apparent_depth(bench):
    bench.blocked('depth-read')
    bench.tool('microscope')
    bench.tool('tank-target')
    bench.drag('focus-carriage', 'depth-zero-mark')
    assert abs(bench.actual('trackTicks')) < .32, bench.actual('trackTicks')
    bench.tune('trackTicks', 0)
    bench.tool('depth-zero')
    bench.tune('trackTicks', 1)
    bench.tool('depth-read')
    expect(bench.record).to_be_disabled()
    bench.tool('tank-fill')
    bench.blocked('depth-read')
    for count, index in enumerate((1.33, 1.6), 1):
        bench.tune('indexHundredths', index)
        focus = math.floor(100/index+.5)/100
        bench.tune('trackTicks', focus)
        row = bench.save('depth-read', count)
        assert (row['depthM'], row['apparentM'], row['riseM']) == (1, focus, round(1-focus, 2))
    bench.tune('depthTicks', .02)
    bench.blocked('depth-read')
    bench.tool('tank-fill')
    bench.tune('trackTicks', .02)
    bench.tool('depth-read')
    bench.tool('tank-fill')
    bench.tune('trackTicks', .01)
    row = bench.save('depth-read', 3)
    assert (row['depthM'], row['apparentM'], row['riseM']) == (.02, .01, .01)
    return 3


def brewster(bench):
    bench.blocked('brewster-read')
    for tool in ('brewster-source-mount', 'brewster-detector-mount', 'brewster-interface',
                 'brewster-p', 'brewster-zero', 'brewster-power'):
        bench.tool(tool)
    bench.blocked('brewster-read')
    bench.drag('brewster-detector', 'brewster-reflection-mark')
    assert abs(bench.actual('meter10')-45) < 8, bench.actual('meter10')
    bench.tune('source10', 56.3)
    bench.tune('meter10', 56.3)
    row = bench.save('brewster-read', 1)
    assert (row['incidentDeg'], row['reflectedPercent'], row['refractedDeg']) == (56.3, 0, 33.69)
    bench.tool('brewster-s')
    row = bench.save('brewster-read', 2)
    incident = math.radians(56.3)
    refracted = math.asin(math.sin(incident)/1.5)
    expected = 100*((math.cos(incident)-1.5*math.cos(refracted))/(math.cos(incident)+1.5*math.cos(refracted)))**2
    assert (row['reflectedPercent'], row['pPolarized']) == (round(expected, 3), 0)
    bench.tune('n1Hundredths', 1.5)
    bench.tune('n2Hundredths', 1)
    bench.blocked('brewster-read')
    bench.tune('source10', 0)
    bench.tune('meter10', 0)
    row = bench.save('brewster-read', 3)
    assert (row['reflectedPercent'], row['incidentDeg'], row['refractedDeg']) == (4, 0, 0)
    return 3


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    parser.add_argument('--width', type=int, choices=(1280, 390, 320))
    parser.add_argument('--lab', choices=('ray_slab', 'apparent_depth', 'brewster'))
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, headless=True,
                                             args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for width in (args.width,) if args.width else (1280, 390, 320):
            for exercise in (ray_slab, apparent_depth, brewster):
                lab = exercise.__name__
                if args.lab and args.lab != lab:
                    continue
                bench = OpticsBench(browser, args.url, lab, width)
                try:
                    bench.finish(exercise(bench))
                    print(f'PASS {lab} {width}px WebGL drag, invalid and boundary readings, keyboard, reload, CSV/JSON and 2D switching',
                          flush=True)
                finally:
                    bench.context.close()
