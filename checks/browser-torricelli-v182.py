#!/usr/bin/env python3
"""Check the Torricelli 3D bench, touch assembly and responsive controls."""
import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def project(canvas, name):
    return canvas.evaluate("""async (canvas, name) => {
      const asset = performance.getEntriesByType('resource')
        .find(entry => new URL(entry.name).pathname.endsWith('/l3/practice-three.js'));
      const {projectPracticeInstrument} = await import(asset.name);
      const tool = projectPracticeInstrument(canvas, name);
      return tool && {x: tool.x, y: tool.y};
    }""", name)


def drag(canvas, page, context, name, dx, dy=0):
    start = project(canvas, name)
    assert start, name
    end = {'x': start['x'] + dx, 'y': start['y'] + dy}
    if context is not None:
        context.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [start]})
        for step in range(1, 13):
            point = {key: start[key] + (end[key] - start[key]) * step / 12 for key in ('x', 'y')}
            context.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [point]})
        context.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    else:
        page.mouse.move(start['x'], start['y'])
        page.mouse.down()
        page.mouse.move(end['x'], end['y'], steps=12)
        page.mouse.up()


def check(browser, base, width):
    touch = width < 600
    context = browser.new_context(viewport={'width': width, 'height': 920}, has_touch=touch,
                                  is_mobile=touch, locale='vi-VN', accept_downloads=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    try:
        page.goto(base.rstrip('/') + '/index.html#lab/torricelli', wait_until='commit', timeout=60000)
        shell = page.locator('#main > .lab-interactive[data-experiment=torricelli]')
        canvas = shell.locator('[data-practice-canvas]')
        expect(canvas).to_be_visible(timeout=60000)
        expect(shell.locator('[data-jet-action=nozzle]')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        for action in ('nozzle', 'fill', 'valve', 'cup'):
            shell.locator(f'[data-jet-action={action}]').press('Enter' if touch else 'Space')
        expect(shell.locator('.jet-feedback')).to_contain_text('Dịch cốc')
        drag(canvas, page, context.new_cdp_session(page) if touch else None, 'jet:cup',
             -round(canvas.bounding_box()['width'] * .23))
        state = page.evaluate("lab => JSON.parse(localStorage.getItem('quanh-practice-' + lab + '-v1'))",
                              'torricelli')['runs'][0]['state']
        assert state['cup'] and state['position'] < 40, state
        handle = shell.locator('[data-jet-handle]')
        handle.press('Home')
        for key in ('PageUp', 'PageUp', 'ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowRight'):
            handle.press(key)
        assert handle.get_attribute('aria-valuenow') == '1.4'
        shell.locator('[data-jet-action=collect]').press('Enter')
        expect(shell.locator('[data-practice-action=record]')).to_be_enabled(timeout=3500)
        shell.locator('[data-practice-action=record]').press('Enter')
        expect(shell.locator('#practiceRows tr')).to_have_count(1)
        stored = page.evaluate("lab => JSON.parse(localStorage.getItem('quanh-practice-' + lab + '-v1'))",
                               'torricelli')
        values = stored['runs'][0]['readings'][-1]['values']
        assert (values['speedMS'], values['flowLS'], values['collectedMl']) == (4.4294, .221472, 221.472), values
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8')) == stored
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig', newline='') as stream:
            rows = list(csv.reader(stream))
        assert len(rows) == 2 and any(header.endswith('speedMS (m/s)') for header in rows[0]), rows
        assert not errors, errors
        print(f'PASS Torricelli 3D {width}px: assembly, touch/drag, measurement, notebook and exports', flush=True)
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
