#!/usr/bin/env python3
"""Measure real and virtual images and trace both colors on their primary routes."""
import argparse
import csv
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Bench:
    def __init__(self, browser, base, lab, width):
        self.lab = lab
        self.touch = width < 600
        self.context = browser.new_context(viewport={'width': width, 'height': 900},
                                           has_touch=self.touch, is_mobile=self.touch,
                                           locale='vi-VN', accept_downloads=True)
        self.page = self.context.new_page()
        self.cdp = self.context.new_cdp_session(self.page) if self.touch else None
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.goto(base.rstrip('/') + '/#lab/' + lab, wait_until='domcontentloaded')
        self.shell = self.page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
        self.stage = self.shell.locator('.image-stage canvas')
        self.status = self.shell.locator('#practiceStatus')
        self.record = self.shell.locator('[data-practice-action=record]')
        self.shell.locator('[data-practice-view="2d"]').press('Enter',timeout=22000)
        expect(self.stage).to_be_visible(timeout=22000)
        expect(self.shell.locator('#labSelect')).to_have_value(lab)
        assert self.shell.locator('a[href*="practice=1"], [data-practice-entry]').count() == 0

    def action(self, kind, value='x'):
        button = self.shell.locator(f'[data-image-action={kind}][data-value="{value}"]')
        if self.touch:
            button.press('Enter')
        else:
            button.click()

    def setup(self):
        self.action('read')
        expect(self.status).to_contain_text('nguồn sáng')
        expect(self.record).to_be_disabled()
        for part in ('source', 'optic', 'detector'):
            self.action('fit', part)
        self.action('read')
        expect(self.status).to_contain_text('Bật nguồn sáng')
        self.action('power')

    def handle(self, name):
        return self.shell.locator(f'[data-image-handle={name}]')

    def target(self, name, value):
        handle = self.handle(name)
        target = round(value * 10)
        current = round(float(handle.get_attribute('aria-valuenow')) * 10)
        remaining = target - current
        direction = 'Up' if remaining > 0 else 'Down'
        keys = ['Shift+Page' + direction, 'Page' + direction, 'Arrow' + direction]
        for step, key in zip((100, 10, 1), keys):
            repeats, remaining = divmod(abs(remaining), step)
            for _ in range(repeats):
                handle.press(key)
        assert round(float(handle.get_attribute('aria-valuenow')) * 10) == target

    def drag(self, name, px, py):
        handle = self.handle(name)
        handle.scroll_into_view_if_needed()
        box = self.stage.bounding_box()
        anchor = handle.bounding_box()
        start = {'x': anchor['x'] + anchor['width']/2, 'y': anchor['y'] + anchor['height']/2}
        end = {'x': box['x'] + px * box['width']/560, 'y': box['y'] + py * box['height']/362}
        if self.touch:
            self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [start]})
            for step in range(1, 10):
                point = {axis: start[axis] + (end[axis] - start[axis])*step/9 for axis in ('x', 'y')}
                self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [point]})
            self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else:
            self.page.mouse.move(start['x'], start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'], end['y'], steps=10)
            self.page.mouse.up()

    def setting(self, name, value):
        self.shell.locator(f'[data-image-setting={name}]').select_option(str(value))

    def stored(self):
        return self.page.evaluate(
            "(id) => JSON.parse(localStorage.getItem('quanh-practice-' + id + '-v1'))", self.lab)

    def save(self, count):
        expect(self.record).to_be_enabled()
        self.record.press('Enter')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        return self.stored()['runs'][0]['readings'][-1]['values']

    def persist(self, count, column):
        old = self.stored()
        self.page.reload(wait_until='domcontentloaded')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count, timeout=22000)
        assert old == self.stored() and not self.errors, self.errors
        assert self.page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with self.page.expect_download() as exported:
            self.shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8')) == old
        with self.page.expect_download() as exported:
            self.shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig', newline='') as stream:
            rows = list(csv.reader(stream))
        assert column in rows[0] and len(rows) == count + 1, rows


def mirror(bench):
    bench.setup()
    bench.action('read')
    expect(bench.status).to_contain_text('xa gương hơn')
    expect(bench.record).to_be_disabled()

    bench.drag('positionTenth', 300 - 2.05*40, 319)
    assert 38 < float(bench.handle('positionTenth').get_attribute('aria-valuenow')) < 42
    bench.target('positionTenth', 40)
    bench.action('read')
    first = bench.save(1)
    assert (first['objectCm'], first['imageCm'], first['magnification']) == (40, 40, -1), first

    bench.target('objectTenth', 20)
    bench.action('read')
    expect(bench.status).to_contain_text('vô cực')
    expect(bench.record).to_be_disabled()

    bench.target('objectTenth', 10)
    bench.action('read')
    expect(bench.status).to_contain_text('Ảnh ảo')
    bench.action('instrument', -1)
    bench.target('positionTenth', -20)
    bench.action('read')
    second = bench.save(2)
    assert (second['objectCm'], second['imageCm'], second['magnification']) == (10, -20, 2), second

    bench.setting('focalCm', -20)
    bench.target('objectTenth', 20)
    bench.target('positionTenth', -10)
    bench.action('read')
    third = bench.save(3)
    assert (third['focalCm'], third['imageCm'], third['magnification']) == (-20, -10, .5), third
    bench.persist(3, 'imageCm (cm)')


def prism(bench):
    bench.setup()
    bench.action('read')
    expect(bench.status).to_contain_text('Xoay đầu dò')
    expect(bench.record).to_be_disabled()

    new_angle = math.radians(62)
    bench.drag('incidenceTenth', 203 + 52*math.cos(new_angle), 241 - 52*math.sin(new_angle))
    rotated = float(bench.handle('incidenceTenth').get_attribute('aria-valuenow'))
    assert 59 < rotated < 65, rotated

    def observe(apex, mean_index, dispersion, color):
        bench.action('color', color)
        index = mean_index + (-1 if color == 'red' else 1)*dispersion/2
        angle = math.degrees(math.asin(index*math.sin(math.radians(apex/2))))
        deviation = 2*angle - apex
        bench.target('incidenceTenth', round(angle, 1))
        bench.target('detectorTenth', round(deviation, 1))
        bench.action('read')
        return deviation

    for turn, dispersion in enumerate((.04, 0), 1):
        if turn > 1:
            bench.setting('dispersionMils', 0)
            expect(bench.record).to_be_disabled()
        red = observe(50, 1.5, dispersion, 'red')
        expect(bench.status).to_contain_text('Đã đọc tia đỏ')
        expect(bench.record).to_be_disabled()
        violet = observe(50, 1.5, dispersion, 'violet')
        row = bench.save(turn)
        assert abs(row['redDeg'] - red) < .051 and abs(row['violetDeg'] - violet) < .051, row
        assert abs(row['spreadDeg'] - (violet-red)) < .101 and row['dispersion'] == dispersion, row
        bench.handle('detectorTenth').press('Home')
        expect(bench.record).to_be_disabled()
        bench.action('read')
        expect(bench.status).to_contain_text('Xoay đầu dò')

    bench.setting('apexDeg', 70)
    bench.handle('incidenceTenth').press('Home')
    bench.action('read')
    expect(bench.status).to_contain_text('phản xạ toàn phần')
    expect(bench.record).to_be_disabled()
    bench.persist(2, 'spreadDeg (°)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    parser.add_argument('--lab', choices=('mirror', 'prism'))
    parser.add_argument('--width', choices=(1280, 390, 320), type=int)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for scenario in (mirror, prism):
                if args.lab and args.lab != scenario.__name__:
                    continue
                for width in (args.width,) if args.width else (1280, 390, 320):
                    bench = Bench(browser, args.url, scenario.__name__, width)
                    try:
                        scenario(bench)
                    finally:
                        bench.context.close()
                    print(f'PASS {scenario.__name__} {width}px drag, invalid setup, readings, CSV/JSON and reload', flush=True)
        finally:
            browser.close()
