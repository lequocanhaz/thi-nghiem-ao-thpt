#!/usr/bin/env python3
"""Normal-motion WebGL regression check for the Hooke bench.

The check deliberately avoids reduced motion.  It projects the real 3D
instrument targets, exercises pointer movement, and verifies that the notebook
cannot record while an assembly is in flight.
"""

import argparse
import json
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class HookeBench:
    def __init__(self, page):
        self.page = page
        self.shell = page.locator('#main > .lab-interactive[data-experiment="hooke"]')
        self.canvas = self.shell.locator('canvas[data-practice-canvas]')
        self.record = self.shell.locator('[data-practice-action="record"]')

    def project(self, name):
        point = self.canvas.evaluate(
            """async (canvas, id) => {
                const source = performance.getEntriesByType('resource').find(item =>
                  new URL(item.name).pathname.endsWith('/l3/practice-three.js'));
                if (!source) return null;
                const {projectPracticeInstrument} = await import(source.name);
                const p = projectPracticeInstrument(canvas, id);
                return p ? {x:p.x, y:p.y} : null;
            }""",
            name,
        )
        assert point is not None, f"3D instrument target not found: {name}"
        return point

    def wait_idle(self):
        expect(self.canvas).to_have_attribute('data-hooke-busy', 'false', timeout=10000)

    def tap(self, name):
        p = self.project(name)
        self.page.mouse.click(p['x'], p['y'])

    def drag(self, source, target):
        start, end = self.project(source), self.project(target)
        self.page.mouse.move(start['x'], start['y'])
        self.page.mouse.down()
        self.page.mouse.move(end['x'], end['y'], steps=14)
        self.page.mouse.up()

    def count(self):
        value = self.canvas.get_attribute('data-hooke-count')
        assert value is not None, 'Hooke reading count is missing from the 3D canvas'
        return int(value)


def check(browser, base, output):
    context = browser.new_context(
        viewport={'width': 1366, 'height': 900},
        locale='vi-VN',
        accept_downloads=True,
        # Keep real animation timing so an in-flight lock can be observed.
        reduced_motion='no-preference',
    )
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    try:
        page.goto(base.rstrip('/') + '/index.html#lab/hooke', wait_until='domcontentloaded', timeout=60000)
        bench = HookeBench(page)
        expect(bench.canvas).to_be_visible(timeout=60000)
        expect(bench.shell.locator('[data-hooke-install]')).to_be_visible()
        bench.wait_idle()
        assert bench.count() == 0
        expect(bench.record).to_be_disabled()

        # Assemble through the actual 3D targets, including the zero snap.
        bench.tap('hooke-spring')
        bench.wait_idle()
        bench.tap('hooke-zero')
        bench.wait_idle()
        bench.tap('hooke-weight-50')
        bench.wait_idle()
        expect(bench.record).to_be_enabled(timeout=10000)
        bench.record.click()
        expect(bench.canvas).to_have_attribute('data-hooke-count', '1')
        bench.canvas.scroll_into_view_if_needed()

        # A moving 100 g load must not permit an early second record.
        start = bench.project('hooke-weight-100')
        end = bench.project('hooke-hanger')
        page.mouse.move(start['x'], start['y'])
        page.mouse.down()
        page.mouse.move((start['x'] + end['x']) / 2, (start['y'] + end['y']) / 2, steps=4)
        expect(bench.canvas).to_have_attribute('data-hooke-busy', 'true', timeout=3000)
        expect(bench.record).to_be_disabled()
        assert bench.count() == 1
        page.mouse.move(end['x'], end['y'], steps=10)
        page.mouse.up()
        bench.wait_idle()
        expect(bench.record).to_be_enabled(timeout=10000)
        assert bench.count() == 1
        bench.record.click()
        expect(bench.canvas).to_have_attribute('data-hooke-count', '2')
        bench.canvas.scroll_into_view_if_needed()

        # Overload is rejected, then removing the 450 g mass restores recording.
        bench.drag('hooke-weight-450', 'hooke-hanger')
        bench.wait_idle()
        expect(bench.shell.locator('[data-hooke-status]')).to_contain_text('chạm')
        expect(bench.record).to_be_disabled()
        bench.tap('hooke-weight-450')
        bench.wait_idle()
        expect(bench.record).to_be_enabled(timeout=10000)
        assert bench.count() == 2

        # Exercise inspection and camera zoom without changing the reading set.
        bench.tap('hooke-zero')
        bench.wait_idle()
        bench.drag('hooke-weight-200', 'hooke-spring')
        bench.wait_idle()
        assert bench.count() == 2
        for action in ('zoom-in', 'fit-view', 'zoom-out'):
            button = bench.shell.locator(f'[data-action="{action}"]')
            if button.count():
                button.first.click()
        assert bench.count() == 2
        point = bench.project('hooke-spring')
        assert 0 < point['x'] < 1366 and 0 < point['y'] < 900, point

        page.reload(wait_until='domcontentloaded', timeout=60000)
        bench = HookeBench(page)
        expect(bench.canvas).to_be_visible(timeout=60000)
        bench.wait_idle()
        expect(bench.canvas).to_have_attribute('data-hooke-count', '2', timeout=10000)
        saved = page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-hooke-v1'))")
        assert len(saved['runs'][0]['readings']) == 2, saved
        assert not errors, errors
        if output:
            output.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=output / 'hooke-1366.png', full_page=True)
        print('PASS hooke 1366px: 3D assembly, in-flight record lock, overload gate, zoom, reload', flush=True)
    finally:
        context.close()


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:8766')
    parser.add_argument('--chromium', required=True)
    parser.add_argument('--screenshots', type=Path, default=Path('review/hooke-display'))
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=args.chromium,
        )
        try:
            check(browser, args.url, args.screenshots)
        finally:
            browser.close()


if __name__ == '__main__':
    main()


