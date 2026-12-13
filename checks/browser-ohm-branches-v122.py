#!/usr/bin/env python3
"""Check the real two-branch Ohm page with keyboard, touch and mouse controls."""

import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def check(browser, url, width, locale):
    touch = width < 600
    context = browser.new_context(viewport={'width': width, 'height': 900},
                                  is_mobile=touch, has_touch=touch)
    context.add_init_script(f"localStorage.setItem('quanh.locale.v1','{locale}')")
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    q = page.locator
    canvas = q('[data-practice-canvas]')
    k1, k2 = q('[data-ohm-k1]'), q('[data-ohm-switch]')
    status, record = q('.ohm-circuit-status'), q('[data-practice-action=record]')
    guidance = q('[data-ohm-guidance]')
    current = q('[data-ohm-display=ammeter]')
    voltage = q('[data-ohm-display=voltmeter]')
    separator = ',' if locale == 'vi-VN' else '.'
    connections = dict(source='ammeterP', ammeter='resistorP', voltageP='resistorP',
                       voltageN='resistorN')
    connections['return'] = 'sourceN'

    def activate(locator):
        if touch:
            locator.tap()
        else:
            locator.click()

    def setting(name, value):
        field = q(f'[data-ohm-setting={name}]')
        field.fill(str(value))
        field.press('Tab')

    def circuit():
        return page.evaluate('JSON.parse(localStorage.getItem("quanh-practice-ohm-v1")).runs[0]')

    def verify(amps, volts):
        expect(current).to_have_text(f'{amps:.3f} A'.replace('.', separator))
        expect(voltage).to_have_text(f'{volts} V')

    def flip(key):
        canvas.scroll_into_view_if_needed()
        # Use the 3D registration only for picking. The browser sends real
        # pointer events and all values come from the page and its notebook.
        p = canvas.evaluate("""async (canvas, key) => {
            const resource = performance.getEntriesByType('resource')
                .find(r => new URL(r.name).pathname.endsWith('/l3/practice-three.js'));
            const module = await import(resource.name);
            const {x,y} = module.projectPracticeInstrument(canvas,key);
            return {x,y};
        }""", key)
        (page.touchscreen.tap if touch else page.mouse.click)(p['x'], p['y'])

    try:
        page.goto(url.rstrip('/') + '/index.html#lab/ohm', wait_until='domcontentloaded')
        expect(canvas).to_be_visible(timeout=30000)
        expect(record).to_be_disabled()
        expect(status).to_contain_text('0/5')
        guidance.select_option('independent')
        expect(status).not_to_contain_text('→')
        guidance.select_option('challenge')
        expect(status).to_contain_text('K1')
        guidance.select_option('guided')

        for lead, target in connections.items():
            q(f'[data-ohm-lead="{lead}"]').press('Enter')
            expect(q('[data-ohm-target]')).to_be_focused()
            q('[data-ohm-target]').select_option(target)
            q('[data-ohm-connect]').press('Enter')
        expect(status).to_contain_text('5/5')
        expect(record).to_be_disabled()
        verify(0, 6)
        canvas.press('Control+z')
        assert circuit()['state']['connections']['return'] is None
        canvas.press('Control+y')
        assert circuit()['state']['connections'] == connections
        flip('switch')
        expect(k2).to_have_attribute('aria-pressed', 'true')
        verify(.6, 6)
        activate(record)
        flip('switch-k1')
        expect(k1).to_have_attribute('aria-pressed', 'true')
        verify(1.8, 6)
        activate(q('[data-ohm-undo]'))
        verify(.6, 6)
        activate(q('[data-ohm-redo]'))
        verify(1.8, 6)
        activate(record)
        activate(q('[data-practice-view="2d"]'))
        expect(current).to_be_visible()
        activate(k2)
        verify(1.2, 6)
        setting('supplyV', 9)
        verify(1.8, 9)
        activate(k2)
        verify(2.7, 9)
        activate(record)
        activate(q('[data-practice-view="3d"]'))
        expect(canvas).to_be_visible(timeout=30000)
        verify(2.7, 9)
        setting('supplyV', 12)
        setting('resistance', 2)
        expect(record).to_be_disabled()
        expect(status).to_have_attribute('data-level', 'danger')
        activate(k1)
        verify(6, 12)
        q('[data-ohm-range]').select_option('3')
        expect(record).to_be_disabled()
        expect(status).to_have_attribute('data-level', 'danger')
        q('[data-ohm-range]').select_option('6')
        verify(6, 12)
        activate(record)
        activate(record)
        saved = circuit()
        rows = saved['readings']
        assert [row['values']['current'] for row in rows] == [.6, 1.8, 2.7, 6, 6]
        assert rows[1]['values']['resistance'] == 10 / 3
        assert rows[2]['state']['k1'] and rows[2]['state']['k2']
        assert rows[3]['state']['rangeA'] == 6
        assert all(row['state']['connections'] == connections for row in rows)
        page.reload(wait_until='domcontentloaded')
        expect(canvas).to_be_visible(timeout=30000)
        expect(q('#practiceRows tr')).to_have_count(5)
        verify(6, 12)
        expect(q('[data-ohm-range]')).to_have_value('6')
        assert circuit() == saved
        for mode in ('csv', 'json'):
            with page.expect_download() as download:
                activate(q(f'[data-practice-action={mode}]'))
            text = Path(download.value.path()).read_text('utf-8-sig')
            if mode == 'json':
                assert json.loads(text)['runs'][0] == saved
            else:
                table = list(csv.DictReader(text.splitlines()))
                assert [float(row['current (A)']) for row in table] == [.6, 1.8, 2.7, 6, 6]
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        assert not errors, errors
        print('PASS Ohm branches', width, locale, 'K1/K2, both views, 5 keyboard leads, guidance, undo/redo, overload, repeat, reload, CSV, JSON', flush=True)
    finally:
        context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--chromium', required=True)
    parser.add_argument('--angle', default='d3d11')
    parser.add_argument('--url', default='http://127.0.0.1:4194')
    parser.add_argument('--width', type=int)
    parser.add_argument('--locale', choices=['vi-VN', 'en-US'])
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium, args=[
            '--use-angle=' + args.angle, '--enable-unsafe-swiftshader'])
        try:
            for width in [args.width] if args.width else [1440, 390, 320]:
                check(browser, args.url, width, args.locale or ('en-US' if width == 390 else 'vi-VN'))
        finally:
            browser.close()
