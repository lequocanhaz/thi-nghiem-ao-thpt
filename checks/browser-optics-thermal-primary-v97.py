#!/usr/bin/env python3
"""Exercise the default reflection, buoyancy, and two-water labs in Chromium."""
import argparse
import json
import math
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Bench:
    def __init__(self, browser, url, lab, width, height, touch):
        self.lab = lab
        self.width = width
        self.height = height
        self.touch = touch
        self.context = browser.new_context(
            viewport={'width': width, 'height': height},
            has_touch=touch,
            is_mobile=touch,
        )
        self.page = self.context.new_page()
        self.cdp = self.context.new_cdp_session(self.page) if touch else None
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.goto(url.rstrip('/') + '/index.html#lab/' + lab, wait_until='networkidle')
        self.root = self.page.locator('[data-practice-id=' + lab + ']')
        expect(self.root).to_be_visible()
        if lab in ('reflection','buoyancy','refraction','tir','calorimetry'):
            self.root.locator('[data-practice-view="2d"]').press('Enter', timeout=22000)
        if touch:
            language = self.page.locator('[data-locale=en-US]')
            if not language.is_visible():
                self.tap(self.page.locator('#headerUtilities > summary'))
            self.tap(language)
        expect(self.root).to_have_attribute('lang', 'en' if touch else 'vi')
        self.record_button = self.page.locator('[data-practice-action=record]')
        self.rows = self.page.locator('#practiceRows tr')

    def tap(self, target):
        if self.touch:
            target.scroll_into_view_if_needed()
            # Chromium can suppress a tap immediately after a drag or scroll.
            self.page.wait_for_timeout(325)
            target.tap()
        else:
            target.click()

    def action(self, action, qualifier=''):
        return self.page.locator('[data-' + self.lab + '-action=' + action + ']' + qualifier)

    def local_copy(self, vi, en):
        return en if self.touch else vi

    def drag(self, handle, find_target):
        handle.scroll_into_view_if_needed()
        grip = handle.bounding_box()
        x = grip['x'] + grip['width'] / 2
        y = grip['y'] + grip['height'] / 2
        end_x, end_y = find_target(x, y)
        if self.touch:
            self.cdp.send('Input.dispatchTouchEvent', {
                'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}],
            })
            for step in range(1, 11):
                self.cdp.send('Input.dispatchTouchEvent', {
                    'type': 'touchMove',
                    'touchPoints': [{
                        'x': x + (end_x - x) * step / 10, 'y': y + (end_y - y) * step / 10,
                    }],
                })
            self.cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else:
            self.page.mouse.move(x, y)
            self.page.mouse.down()
            self.page.mouse.move(end_x, end_y, steps=10)
            self.page.mouse.up()

    def vertical_drag(self, handle, stage, distance_mm, stage_rate):
        def destination(x, y):
            height = self.page.locator(stage).bounding_box()['height']
            return x, y + distance_mm * stage_rate * height

        self.drag(handle, destination)

    def saved(self):
        key = 'quanh-practice-' + self.lab + '-v1'
        return self.page.evaluate('(key) => JSON.parse(localStorage.getItem(key))', key)

    def check_blocked(self, count):
        expect(self.record_button).to_be_disabled()
        self.record_button.dispatch_event('click')
        expect(self.rows).to_have_count(count)

    def record(self, count, values):
        expect(self.record_button).to_be_enabled()
        if self.touch:
            self.record_button.press('Enter')
        else:
            self.tap(self.record_button)
        expect(self.rows).to_have_count(count)
        assert self.saved()['runs'][0]['readings'][count - 1]['values'] == values

    def write_conclusion(self, conclusion):
        self.tap(self.page.locator('#practiceGraph > summary'))
        expect(self.page.locator('#practicePlot svg')).to_be_visible()
        self.tap(self.page.locator('details:has(#practiceConclusion) > summary'))
        self.page.locator('#practiceConclusion').fill(conclusion)
        self.page.wait_for_function(
            '([key, conclusion]) => JSON.parse(localStorage.getItem(key))'
            '.runs[0].notes.conclusion === conclusion',
            arg=['quanh-practice-' + self.lab + '-v1', conclusion],
        )

    def verify_reload(self, count):
        before = self.saved()
        self.page.reload(wait_until='networkidle')
        expect(self.root).to_be_visible()
        expect(self.rows).to_have_count(count)
        assert self.saved() == before
        assert self.page.evaluate('document.documentElement.scrollWidth') <= self.width
        assert not self.errors, self.errors


def reflection(bench):
    page = bench.page
    mirror = page.locator('[data-reflection-tool=mirror]')
    detector = page.locator('[data-reflection-tool=detector]')
    stage = page.locator('.reflection-stage')
    indicator = page.locator('[data-reflection-status]')
    light = bench.action('switch-light')
    bench.check_blocked(0)
    bench.tap(bench.action('mount-mirror'))
    bench.tap(bench.action('mount-detector'))
    expect(mirror).to_have_attribute('aria-label', re.compile(r', 15°$'))
    expect(detector).to_have_attribute('aria-label', re.compile(r', -45°$'))
    bench.tap(light)
    expect(light).to_have_attribute('aria-pressed', 'true')
    expect(indicator).to_contain_text(bench.local_copy('Màn chưa hứng được tia phản xạ', 'has missed the reflected ray'))
    bench.check_blocked(0)

    def reflected_point(_x, _y):
        box = stage.bounding_box()
        angle = math.radians(30)
        return (
            box['x'] + (425 - 178 * math.cos(angle)) * box['width'] / 640,
            box['y'] + (200 - 178 * math.sin(angle)) * box['height'] / 400,
        )

    bench.drag(detector, reflected_point)
    expect(detector).to_have_attribute('aria-label', re.compile(r', 30°$'))
    expect(indicator).to_contain_text(bench.local_copy('Màn đã hứng tia phản xạ', 'has caught the reflected ray'))
    values = {'incidenceDeg': 15, 'reflectionDeg': 15}
    bench.record(1, values)
    bench.verify_reload(1)
    return {'unalignedBlocked': True, 'detectorDeg': 30, **values}


def buoyancy(bench):
    page = bench.page
    gauge = page.locator('[data-buoyancy-gauge]')
    grip = page.locator('[data-buoyancy-handle]')
    water = bench.action('fill-bath', '[data-liquid=water]')
    brine = bench.action('fill-bath', '[data-liquid=brine]')
    bench.check_blocked(0)
    expect(gauge).to_be_hidden()
    bench.tap(bench.action('mount-scale'))
    expect(gauge).to_have_text(re.compile(r'0[,.]08 N'))
    bench.tap(bench.action('zero-scale'))
    expect(gauge).to_have_text(re.compile(r'0[,.]00 N'))
    bench.tap(bench.action('hang-sample', '[data-sample=dense]'))
    expect(gauge).to_have_text(re.compile(r'1[,.]77 N'))
    bench.tap(water)
    grip.press('End')
    expect(grip).to_have_attribute('aria-valuenow', '-45')
    expect(page.locator('#practiceStatus')).to_have_attribute('data-error', 'true')
    bench.check_blocked(0)

    bench.tap(bench.action('air-reference'))
    bench.record(1, {'displacedCm3': 0, 'buoyancyN': 0, 'airN': 1.77, 'scaleN': 1.77, 'densityKgM3': 1000})

    def immerse_half():
        bench.vertical_drag(grip, '.buoyancy-stage', 85, .0021)
        expect(grip).to_have_attribute('aria-valuenow', '40')

    immerse_half()
    expect(gauge).to_have_text(re.compile(r'1[,.]28 N'))
    expect(page.locator('.buoyancy-meniscus')).to_be_visible()
    bench.record(2, {'displacedCm3': 50, 'buoyancyN': .49, 'airN': 1.77, 'scaleN': 1.28, 'densityKgM3': 1000})
    bench.tap(brine)
    expect(page.locator('#practiceStatus')).to_have_attribute('data-error', 'true')
    expect(water).to_have_attribute('aria-pressed', 'true')
    grip.press('Home')
    bench.tap(brine)
    expect(brine).to_have_attribute('aria-pressed', 'true')
    immerse_half()
    bench.record(3, {'displacedCm3': 50, 'buoyancyN': .59, 'airN': 1.77, 'scaleN': 1.18, 'densityKgM3': 1200})

    grip.press('Home')
    bench.tap(bench.action('unhook-sample'))
    bench.tap(bench.action('hang-sample', '[data-sample=light]'))
    bench.check_blocked(3)
    bench.tap(bench.action('air-reference'))
    grip.press('End')
    expect(grip).to_have_attribute('aria-valuenow', '105')
    expect(gauge).to_have_text(re.compile(r'0[,.]00 N'))
    expect(page.locator('.buoyancy-tether')).to_have_class(re.compile('is-slack'))
    expect(page.locator('[data-buoyancy-status]')).to_contain_text(bench.local_copy('Dây chùng', 'tether is slack'))
    bench.check_blocked(3)
    bench.write_conclusion('Larger density produces more buoyancy.')
    bench.verify_reload(3)
    bench.check_blocked(3)
    return {'airN': 1.77, 'displacedCm3': 50, 'waterN': .49, 'brineN': .59, 'slackBlocked': True}


def calorimetry(bench):
    page = bench.page
    probe = page.locator('[data-calorimetry-probe]')
    thermometer = page.locator('[data-calorimetry-temperature]')
    elapsed = page.locator('[data-calorimetry-elapsed]')
    wait = bench.action('wait')
    stir = bench.action('stir')

    def field(key):
        return page.locator('[data-calorimetry-input=' + key + ']')

    bench.check_blocked(0)
    expect(thermometer).to_have_text('—')
    expect(wait).to_be_disabled()
    expect(stir).to_be_disabled()
    for key, value in [('coolMl', 50), ('warmMl', 150), ('coolC', 15), ('warmC', 70)]:
        field(key).select_option(str(value))
    bench.tap(bench.action('pour', '[data-source=warm]'))
    expect(field('warmC')).to_be_disabled()
    expect(field('coolC')).to_be_enabled()
    bench.check_blocked(0)
    bench.tap(bench.action('pour', '[data-source=cool]'))
    expect(field('coolC')).to_be_disabled()

    bench.vertical_drag(probe, '.calorimetry-stage', 115, .0041875)
    expect(probe).to_have_attribute('aria-valuenow', '115')
    expect(thermometer).to_have_text(re.compile(r'70[,.]0 °C'))
    probe.press('End')
    expect(thermometer).to_have_text(re.compile(r'15[,.]0 °C'))
    bench.check_blocked(0)
    bench.tap(wait)
    expect(elapsed).to_contain_text('10 s')
    for _ in range(3):
        bench.tap(stir)
    expect(elapsed).to_contain_text('40 s')
    expect(bench.record_button).to_be_enabled()
    probe.press('Home')
    expect(thermometer).to_have_text('—')
    bench.check_blocked(0)
    probe.press('End')
    values = {
        'predictedC': 56.3, 'observedC': 56.2, 'coolMl': 50, 'warmMl': 150,
        'coolC': 15, 'warmC': 70, 'elapsedS': 40,
    }
    bench.record(1, values)
    bench.write_conclusion('Different masses change the equilibrium temperature.')
    bench.verify_reload(1)
    expect(probe).to_have_attribute('aria-valuenow', '152')
    expect(bench.root.locator('#practiceApparatus .calorimetry-related')).to_have_count(0)
    bench.tap(page.locator('#practiceStudy > summary'))
    expect(page.locator('#practiceStudy [data-lesson=calorimetry]')).to_be_visible()
    bench.tap(page.locator('.calorimetry-related [href="#lab/calorimetry?l3=ice"]'))
    expect(page.locator('.l3-pilot')).to_have_attribute('data-l3-activity', 'ice')
    page.go_back(wait_until='networkidle')
    expect(bench.root).to_be_visible()
    if not page.locator('#practiceStudy').evaluate('(details) => details.open'):
        bench.tap(page.locator('#practiceStudy > summary'))
    bench.tap(page.locator('.calorimetry-related [href="#lab/specific-heat"]'))
    expect(page.locator('.l3-pilot')).to_have_attribute('data-l3-activity', 'solid')
    assert not bench.errors, bench.errors
    return {'dryAndUnevenBlocked': True, 'relatedRoutesPassed': True, **values}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True, help='Path to a Chromium or Google Chrome executable')
    parser.add_argument('--report', type=Path, help='Optional JSON report path')
    args = parser.parse_args()
    results = []
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, headless=True)
        try:
            for width, height, touch in [(1280, 960, False), (390, 844, True)]:
                for lab, check in [('reflection', reflection), ('buoyancy', buoyancy), ('calorimetry', calorimetry)]:
                    bench = Bench(browser, args.url, lab, width, height, touch)
                    try:
                        result = {
                            'lab': lab, 'viewport': [width, height], 'locale': 'en' if touch else 'vi',
                            'input': 'CDP emulated touch and keyboard' if touch else 'mouse and keyboard',
                            'persistedAfterReload': True, **check(bench), 'pageErrors': bench.errors,
                        }
                        results.append(result)
                        print(json.dumps(result), flush=True)
                    finally:
                        bench.context.close()
            report = {'status': 'PASS', 'browser': browser.version, 'results': results}
        finally:
            browser.close()
    if args.report:
        args.report.write_text(json.dumps(report, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
