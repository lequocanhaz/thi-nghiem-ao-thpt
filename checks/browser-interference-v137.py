#!/usr/bin/env python3
"""Python Playwright: browser-interference-v137.py BASE_URL CHROME_PATH"""
import cmath
import csv
import json
import math
import re
import sys

from playwright.sync_api import expect, sync_playwright


def reference(layout, phase, x, z):
    # Sum the two complex amplitudes independently at the probe, in metres.
    half, origin = (2.65, 1.6) if layout else (.6, 0)
    da, db = (math.hypot(x - source, z - origin) for source in (-half, half))
    wavelength, phi = .75 / 1.25, math.radians(phase)
    k = math.tau / wavelength
    amplitude = abs(cmath.rect(.5, -k*da) + cmath.rect(.5, phi - k*db))
    return dict(layout=layout, separation=2*half, phase=phase, phaseRad=phi,
                wavelength=wavelength, x=x, z=z, delta=db-da, amplitude=amplitude)


def trial(browser, base, width):
    touch = width < 600
    page = browser.new_page(viewport=dict(width=width, height=640 if touch else 768),
                            is_mobile=touch, has_touch=touch, locale='vi-VN')
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    q = page.locator
    rig, rows = q('#practiceApparatus'), q('#practiceRows tr')
    power, read = (q(f'[data-wave-field-action={key}]') for key in ('power', 'read'))
    record = q('[data-practice-action=record]')
    amplitude = q('[data-ripple-amplitude]')

    def press(item):
        item.tap() if touch else item.click()

    def session():
        return page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-interference-v1'))")

    def view(mode, switch=True):
        if switch:
            press(q(f'[data-practice-view="{mode}"]'))
        expect(rig).to_have_attribute('data-practice-shown', mode, timeout=30000)
        if mode == '3d':
            canvas = rig.locator('[data-practice-canvas]')
            expect(canvas).to_be_visible(timeout=30000)
            assert canvas.evaluate("c=>!!c.getContext('webgl2') && !c.getContext('webgl2').isContextLost()")
        else:
            expect(rig.locator('.wave-field-stage canvas')).to_be_visible()
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (width, mode)

    def select(kind, value):
        option = q(f'[data-ripple-{kind}="{value}"]')
        press(option)
        expect(option).to_have_attribute('aria-pressed', 'true')
        expect(q(f'[data-ripple-{kind}][aria-pressed=true]')).to_have_count(1)

    def position(x, z):
        for key, value in [('x', x), ('z', z)]:
            field = q(f'[data-wave-field-setting={key}]')
            field.fill(str(value))
            field.press('Tab')
            assert float(field.input_value()) == value

    def check_live(expected):
        expect(amplitude).to_be_visible()
        text = amplitude.inner_text()
        match = re.search(r'\d+(?:[.,]\d+)?', text)
        assert match, text
        value = match.group().replace(',', '.')
        tolerance = .5 * 10**-max(2, len(value.partition('.')[2]))
        assert abs(float(value) - expected) <= tolerance + 1e-7, (width, text, expected)

    try:
        page.goto(f"{base.rstrip('/')}/index.html#lab/interference", wait_until='domcontentloaded')
        view('3d', switch=False)
        if touch:
            press(q('[data-ripple-assemble]'))
        else:
            for key in ('driver', 'part', 'probe'):
                press(q(f'[data-wave-field-part={key}]'))
        expect(q('[data-wave-field-part][aria-pressed=true]')).to_have_count(3)
        expect(power).to_have_attribute('aria-pressed', 'false')
        if read.is_enabled():
            press(read)
            event = session()['runs'][-1]['events'][-1]
            assert event['type'] == 'read' and not event['accepted'], event
        expect(record).to_be_disabled()
        expect(rows).to_have_count(0)
        press(power)
        expect(power).to_have_attribute('aria-pressed', 'true')

        # Keep the probe fixed for each sweep of the six presets. Changing
        # views cannot change the measured amplitude or generate a reading.
        for mode in ('3d','2d'):
            if mode == '2d':
                view(mode)
            for layout in (0, 1):
                select('layout', layout)
                for phase in (0, 180, 90):
                    select('phase', phase)
                    check_live(reference(layout, phase, 0, 1.2)['amplitude'])
                    expect(record).to_be_disabled()
            press(q('[data-ripple-lines]'))
            expect(rows).to_have_count(0)
        view('3d')
        count = 0
        for layout in (0, 1):
            select('layout', layout)
            position(0, 1.2)
            for phase in (0, 180, 90):
                select('phase', phase)
                expect(q('[data-wave-field-setting=phase]')).to_have_value(str(phase))
                expect(record).to_be_disabled()
                check_live(reference(layout, phase, 0, 1.2)['amplitude'])
                # Preserve the symmetry checks, then sample off axis to reveal
                # incorrect source spacing, longitudinal origin or phase sign.
                x, z = (.23, 1.31) if phase == 90 else (0, 1.2)
                expected = reference(layout, phase, x, z)
                if x:
                    position(x, z)
                    check_live(expected['amplitude'])
                press(read)
                expect(record).to_be_enabled()
                press(record)
                count += 1
                expect(rows).to_have_count(count)
                row = session()['runs'][-1]['readings'][-1]
                state, values = row['state'], row['values']
                assert (state['layout'], state['x'], state['z']) == (layout, round(x*100), round(z*100))
                assert values.keys() == expected.keys(), values
                for key, want in expected.items():
                    assert abs(values[key] - want) <= 5.1e-8, (width, layout, phase, key, values[key], want)
            before = session()
            view('2d' if not layout else '3d')
            assert session() == before
            expect(rows).to_have_count(count)

        expect(q('[data-ripple-count]')).to_have_text('2/6')
        page.reload(wait_until='domcontentloaded')
        view('3d', switch=False)
        expect(rows).to_have_count(6)
        expect(q('[data-practice-action=backup]')).to_be_hidden()
        assert session() == before
        expect(q('[data-ripple-count]')).to_have_text('2/6')
        for kind in ('json', 'csv'):
            with page.expect_download() as download:
                press(q(f'[data-practice-action={kind}]'))
            raw = download.value.path().read_text(encoding='utf-8-sig')
            if kind == 'json':
                assert json.loads(raw) == before
            else:
                table = list(csv.DictReader(raw.splitlines()))
                assert len(table) == 6
                for exported, row in zip(table, before['runs'][-1]['readings']):
                    assert exported['lab_id'] == 'interference'
                    values = {k.split(' (')[0]: float(v) for k, v in exported.items()
                              if k not in ('lab_id', 'run', 'recorded_at')}
                    assert values == row['values'], values
        assert not errors, errors
        print(f'PASS interference {width}px: 2 layouts x 3 phases, probe, 3D/2D, reload, JSON/CSV', flush=True)
    except Exception:
        print('interference', width, errors, q('#practiceStatus').all_inner_texts(), flush=True)
        raise
    finally:
        page.context.close()


if __name__ == '__main__':
    base_url, chrome = sys.argv[1:]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11'])
        for size in (1366, 390, 320):
            trial(browser, base_url, size)
        browser.close()
