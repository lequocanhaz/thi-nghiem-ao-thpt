#!/usr/bin/env python3
"""Check the individually redesigned falling-mass bench."""
import argparse
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def point(canvas, name):
    return canvas.evaluate("""async (canvas, name) => {
      const asset = performance.getEntriesByType('resource')
        .find(entry => new URL(entry.name).pathname.endsWith('/l3/practice-three.js'));
      const {projectPracticeInstrument} = await import(asset.name);
      const tool = projectPracticeInstrument(canvas, name);
      return tool && {x: tool.x, y: tool.y};
    }""", name)


def tap(page, canvas, name, touch):
    p = point(canvas, name)
    assert p, name
    if touch:
        page.touchscreen.tap(p['x'], p['y'])
    else:
        page.mouse.click(p['x'], p['y'])


def check(browser, base, width):
    touch = width < 600
    context = browser.new_context(viewport={'width': width, 'height': 920}, has_touch=touch,
                                  is_mobile=touch, locale='vi-VN', accept_downloads=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    try:
        page.goto(base.rstrip('/') + '/index.html#lab/drag_fall', wait_until='commit', timeout=60000)
        shell = page.locator('#main > .lab-interactive[data-experiment=drag_fall]')
        canvas = shell.locator('[data-practice-canvas]')
        expect(canvas).to_be_visible(timeout=60000)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        for name in ('cart', 'brake', 'receiver'):
            tap(page, canvas, 'observatory-' + name, touch)
        expect(shell.locator('[data-observatory-action=zero]')).to_be_visible()
        tap(page, canvas, 'observatory-zero', touch)
        tap(page, canvas, 'observatory-start', touch)
        record = shell.locator('[data-practice-action=record]')
        expect(record).to_be_enabled(timeout=5000)
        record.press('Enter')
        expect(shell.locator('#practiceRows tr')).to_have_count(1)
        values = page.evaluate("lab => JSON.parse(localStorage.getItem('quanh-practice-' + lab + '-v1')).runs[0].readings[0].values", 'drag_fall')
        assert abs(values['terminal'] - 16.35) < 1e-6 and values['v'] > 0 and values['net'] >= 0, values
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=json]').press('Enter')
        payload = json.loads(Path(exported.value.path()).read_text(encoding='utf-8'))
        assert payload['runs'][0]['readings'][0]['values'] == values
        page.reload(wait_until='commit', timeout=60000)
        expect(page.locator('#practiceRows tr')).to_have_count(1, timeout=60000)
        assert not errors, errors
        print(f'PASS drag_fall 3D {width}px: touch assembly, release, terminal-speed measurement, export and reload', flush=True)
    finally:
        context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium,
                                             args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        try:
            for viewport in (1366, 390, 320):
                check(browser, args.url, viewport)
        finally:
            browser.close()
