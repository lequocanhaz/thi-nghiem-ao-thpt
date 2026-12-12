#!/usr/bin/env python3
"""Take ideal-gas and Boyle readings from their catalogue WebGL benches."""
import argparse
import csv
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Cylinder:
    def __init__(self, browser, url, lab, width):
        self.lab = lab
        self.touch = width < 600
        locale = 'en-US' if width == 390 else 'vi-VN'
        self.context = browser.new_context(viewport={'width': width, 'height': 940},
                                           has_touch=self.touch, is_mobile=self.touch,
                                           locale=locale, reduced_motion='reduce', accept_downloads=True)
        self.context.add_init_script(f"localStorage.setItem('quanh.locale.v1', '{locale}')")
        self.page = self.context.new_page()
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.goto(url.rstrip('/') + '/index.html#lab/' + lab, wait_until='domcontentloaded', timeout=60000)
        self.shell = self.page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
        self.canvas = self.shell.locator('[data-practice-canvas]')
        self.report = self.shell.locator('#practiceStatus')
        self.record = self.shell.locator('[data-practice-action=record]')
        self.expect_3d()
        expect(self.shell.locator('#labSelect')).to_have_value(lab)
        assert self.shell.locator('a[href*="practice=1"], [data-practice-entry]').count() == 0

    def expect_3d(self):
        expect(self.canvas).to_be_visible(timeout=22000)
        expect(self.shell.locator('[data-practice-fit]')).to_be_visible()

    def point(self, tool):
        self.canvas.scroll_into_view_if_needed()
        point = self.canvas.evaluate('''async (canvas, tool) => {
            const moduleURL = performance.getEntriesByType('resource').find(resource =>
                new URL(resource.name).pathname.endsWith('/l3/practice-three.js')).name;
            const {projectPracticeInstrument} = await import(moduleURL);
            const point = projectPracticeInstrument(canvas, tool);
            return point && {x: point.x, y: point.y};
        }''', tool)
        assert point, tool
        return point

    def tool(self, name):
        point = self.point(name)
        if self.touch:
            self.page.touchscreen.tap(point['x'], point['y'])
        else:
            self.page.mouse.click(point['x'], point['y'])

    def drag(self):
        start = self.point('piston')
        shift = self.canvas.bounding_box()['width'] * .15
        if not self.touch:
            self.page.mouse.move(start['x'], start['y'])
            self.page.mouse.down()
            self.page.mouse.move(start['x']-shift, start['y'], steps=10)
            self.page.mouse.up()
            return
        cdp = self.context.new_cdp_session(self.page)
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [start]})
        for index in range(1, 9):
            point = {'x': start['x']-shift*index/8, 'y': start['y']}
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [point]})
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        cdp.detach()

    def stored(self):
        return self.page.evaluate('''lab =>
            JSON.parse(localStorage.getItem('quanh-practice-' + lab + '-v1'))''', self.lab)

    def state(self):
        return self.stored()['runs'][-1]['state']

    def blocked(self, tool):
        self.tool(tool)
        expect(self.report).to_have_attribute('data-error', 'true')
        expect(self.record).to_be_disabled()

    def save(self, number, volume, temperature, amount):
        if self.lab == 'gas':
            self.tool('gas-sample')
        expect(self.record).to_be_enabled()
        self.record.press('Enter')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(number)
        reading = self.stored()['runs'][-1]['readings'][-1]['values']
        pressure = round(amount*8.314462618*temperature/volume, 1)
        if self.lab == 'boyle':
            assert (reading['volumeL'], reading['pressureKPa']) == (volume, pressure), reading
            assert math.isclose(reading['inverseVolume'], 1/volume, abs_tol=1e-10), reading
            return
        assert reading == {'volumeL': volume, 'pressureKPa': pressure, 'temperatureK': temperature,
                           'amountMol': amount}, reading

    def finish(self, count):
        before = self.stored()
        self.page.reload(wait_until='domcontentloaded')
        self.expect_3d()
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        self.shell.locator('[data-practice-view="2d"]').press('Enter')
        expect(self.canvas).to_have_count(0)
        self.shell.locator('[data-practice-view="3d"]').press('Enter')
        self.expect_3d()
        assert self.stored() == before and not self.errors, self.errors
        assert self.page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with self.page.expect_download() as actual:
            self.shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(actual.value.path()).read_text(encoding='utf-8')) == before
        with self.page.expect_download() as actual:
            self.shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(actual.value.path()).open(encoding='utf-8-sig', newline='') as stream:
            header, *rows = csv.reader(stream)
        assert 'pressureKPa (kPa)' in header and len(rows) == count, header


def ideal_gas(bench):
    bench.blocked('gas-pump')
    bench.blocked('gas-vent')
    bench.save(1, 6, 300, .24)
    bench.tool('gas-valve')
    bench.blocked('gas-sample')
    for tool, doses in [('gas-pump', 7), ('gas-vent', 6), ('gas-pump', 7)]:
        bench.tool(tool)
        assert bench.state()['doses'] == doses
    bench.tool('gas-valve')
    bench.drag()
    assert .002 < bench.state()['volumeM3'] < .0055, bench.state()
    bench.save(2, round(bench.state()['volumeM3']*1000, 2), 300, .28)
    keys = bench.shell.locator('[data-ideal-spatial-volume]')
    keys.press('Home')
    expect(keys).to_have_value('2')
    bench.shell.locator('[data-ideal-bath="450"]').press('Enter')
    feedback = bench.shell.locator('[data-ideal-feedback]')
    expect(feedback).to_have_attribute('data-ideal-state', 'settling')
    bench.blocked('gas-sample')
    expect(feedback).to_have_attribute('data-ideal-state', 'ready', timeout=10000)
    bench.save(3, 2, 450, .28)
    keys.press('End')
    expect(keys).to_have_value('10')
    bench.save(4, 10, 450, .28)
    return 4


def boyle(bench):
    bench.save(1, 6, 300, .24)
    bench.drag()
    volume = round(bench.state()['volumeM3']*1000, 2)
    assert 2 <= volume < 5.5, volume
    bench.save(2, volume, 300, .24)
    return 2


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    parser.add_argument('--width', type=int, choices=(1280, 390, 320))
    parser.add_argument('--lab', choices=('gas', 'boyle'))
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, headless=True,
                                             args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        for width in (args.width,) if args.width else (1280, 390, 320):
            for lab, exercise in [('gas', ideal_gas), ('boyle', boyle)]:
                if args.lab and args.lab != lab:
                    continue
                bench = Cylinder(browser, args.url, lab, width)
                try:
                    count = exercise(bench)
                    bench.finish(count)
                    print(f'PASS {lab} {width}px WebGL piston drag, {count} independent pV=nRT readings, '
                          'shared 2D/3D state, reload and CSV/JSON', flush=True)
                finally:
                    bench.context.close()
