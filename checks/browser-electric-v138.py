#!/usr/bin/env python3
"""Python Playwright: browser-electric-v138.py BASE_URL CHROME_PATH"""
import csv
import json
import math
import re
import sys

from playwright.sync_api import expect, sync_playwright


def reference(state):
    """Independent SI calculation, including the signed vector components."""
    x, y = state['probe']['xM'], state['probe']['yM']
    ex = ey = potential = 0.0
    distances = []
    charges = {}
    for piece, prefix in [('sourceA', 'a'), ('sourceB', 'b')]:
        charge = state[piece]
        charges[prefix] = 0 if charge is None else state[prefix + 'Sign'] * state.get(prefix + 'NC', 2)
        if charge is None:
            continue
        dx, dy = x - charge['xM'], y - charge['yM']
        r = math.hypot(dx, dy)
        assert r >= .012, state
        distances.append(r)
        q = charges[prefix] * 1e-9
        potential += 8.9875517923e9 * q / r
        field = 8.9875517923e9 * q / r**2
        ex += field * dx / r
        ey += field * dy / r
    return dict(nearestDistanceM=round(min(distances), 3), fieldNPerC=round(math.hypot(ex, ey)),
                exNPerC=round(ex), eyNPerC=round(ey), probeXM=x, probeYM=y, sourceCount=len(distances),
                qA=charges['a'], qB=charges['b'], potential=round(potential, 1))


def check_electric(page):
    width = page.viewport_size['width']
    touch = width < 600
    cdp = page.context.new_cdp_session(page) if touch else None
    q = page.locator
    rig, rows = q('#practiceApparatus'), q('#practiceRows tr')
    record, live = q('[data-practice-action=record]'), q('[data-electric-e]')
    count = 0

    def press(item):
        item.tap() if touch else item.click()

    def session():
        return page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-electric-v1'))")

    def run():
        return session()['runs'][-1]

    def view(mode, switch=True):
        if switch:
            before = session()
            press(q(f'[data-practice-view="{mode}"]'))
        expect(rig).to_have_attribute('data-practice-shown', mode, timeout=30000)
        canvas = rig.locator('[data-practice-canvas]' if mode == '3d' else '[data-electric-screen]')
        expect(canvas).to_be_visible(timeout=30000)
        if mode == '3d':
            assert canvas.evaluate("c=>!!c.getContext('webgl2') && !c.getContext('webgl2').isContextLost()")
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1'), (width, mode)
        if switch:
            assert session() == before
        expect(rows).to_have_count(count)
        return canvas

    def check_live(value):
        # The two UI locales use different thousands separators.
        pattern = r'\D*' + r'[\s.,]*'.join(str(value)) + r'\D*'
        expect(live).to_be_visible()
        expect(live).to_have_text(re.compile('^' + pattern + '$'))

    def sample():
        nonlocal count
        expect(record).to_be_enabled()
        press(record)
        count += 1
        expect(rows).to_have_count(count)
        row = run()['readings'][-1]
        expected = reference(row['state'])
        assert row['values'] == expected, (width, expected, row)
        return row

    def drag(start, end):
        if touch:
            def send(kind, points):
                cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': points})
            send('touchStart', [dict(x=start[0], y=start[1])])
            for i in range(1, 11):
                x, y = (a + (b-a)*i/10 for a, b in zip(start, end))
                send('touchMove', [dict(x=x, y=y)])
            send('touchEnd', [])
            # Allow Chrome's post-drag tap suppression period to expire.
            page.wait_for_timeout(420)
        else:
            page.mouse.move(*start)
            page.mouse.down()
            page.mouse.move(*end, steps=10)
            page.mouse.up()

    def positions(canvas, mode):
        # The single charge starts at the centre of the display. Project the
        # TV mesh, then use actual pointer events on the visible canvas.
        canvas.evaluate("el=>el.scrollIntoView({block:'center',behavior:'instant'})")
        box = canvas.bounding_box()
        if mode == '3d':
            point = canvas.evaluate("""async canvas => {
                const url = performance.getEntriesByType('resource')
                    .find(e=>new URL(e.name).pathname.endsWith('/l3/practice-three.js')).name;
                return (await import(url)).projectPracticeInstrument(canvas, 'field-grid');
            }""")
            origin = point['x'], point['y']
        else:
            origin = box['x'] + box['width']/2, box['y'] + box['height']/2
        span = min(box['width'], box['height']) * .16
        target = origin[0] + span, origin[1] - span
        return origin, target, (origin[0] - span, origin[1] + span)

    def interact(canvas, mode):
        _, target, _ = positions(canvas, mode)
        before = run()
        assert before['state']['sourceA'] == dict(xM=0, yM=0)
        if not touch:
            check_live(7190)
            previous = live.inner_text()
            page.mouse.move(*target)
            expect(live).not_to_have_text(previous)
            page.mouse.move(1, 1)
            check_live(7190)
            assert run() == before, 'Hover must not change the saved point or consume history'
        (page.touchscreen.tap if touch else page.mouse.click)(*target)
        selected = run()['state']
        assert selected['probe']['xM'] > 0 and selected['probe']['yM'] > 0, (mode, selected)
        check_live(reference(selected)['fieldNPerC'])
        assert sample()['state']['probe'] == selected['probe']

        # Move the charge onto the point, then recover by dragging it away.
        origin, target, away = positions(canvas, mode)
        drag(origin, target)
        near = run()['state']
        assert math.hypot(*(near['sourceA'][key] - near['probe'][key] for key in ('xM', 'yM'))) < .012, (mode, near)
        expect(record).to_be_disabled()
        expect(rows).to_have_count(count)
        drag(target, away)
        moved = run()['state']
        assert moved['sourceA']['xM'] < 0 and moved['sourceA']['yM'] < 0, (mode, moved)
        assert moved['probe'] == selected['probe']
        check_live(reference(moved)['fieldNPerC'])
        assert sample()['state']['sourceA'] == moved['sourceA']

    canvas = view('3d', switch=False)
    expect(q('.electric-tray')).to_be_hidden()
    check_live(14380)
    assert sample()['values']['exNPerC'] == 14380
    force = q('[data-et-force]')
    for mode, strength in [('positive', 14380), ('negative', 14380), ('pair', 3595)]:
        q('[data-et-mode]').select_option(mode)
        expect(force).to_be_visible()
        assert int(re.sub(r'\D', '', force.inner_text())) == strength, force.inner_text()
    q('[data-et-mode]').select_option('field')
    for layer in ('components', 'point', 'voltage', 'arrows', 'lines', 'grid'):
        toggle = q(f'[data-et-layer="{layer}"]')
        previous = toggle.is_checked()
        press(toggle)
        assert toggle.is_checked() != previous
        press(toggle)
        assert toggle.is_checked() == previous
    expect(rows).to_have_count(count)
    for mode in ('3d', '2d'):
        if mode == '2d':
            canvas = view(mode)
        for preset, ex in [('dipole', 14380), ('like', 0), ('negative', -7190), ('single', 7190)]:
            press(q(f'[data-electric-preset="{preset}"]'))
            check_live(abs(ex))
            row = sample()
            assert (row['values']['exNPerC'], row['values']['eyNPerC']) == (ex, 0)
        if not touch:
            canvas.press('a')
            canvas.press('ArrowRight')
            assert run()['state']['sourceA']['xM'] == .001
            canvas.press('ArrowLeft')
            canvas.press('p')
            canvas.press('Shift+ArrowRight')
            assert run()['state']['probe']['xM'] == .06
            check_live(4993)
            canvas.press('Shift+ArrowLeft')
        interact(canvas, mode)
        q('[data-field-sign=sourceA]').select_option('-1')
        q('[data-field-strength=sourceA]').select_option('5')
        state = run()['state']
        assert state['aSign'] == -1 and state['aNC'] == 5
        check_live(reference(state)['fieldNPerC'])
        first = sample()
        assert sample()['values'] == first['values']
    press(q('[data-electric-preset=single]'))
    press(q('.et-precise summary'))
    q('[data-et-x=probe]').fill('10')
    press(q('[data-et-put=probe]'))
    check_live(1798)
    assert sample()['values']['probeXM'] == .1
    view('3d')
    before = session()
    page.reload(wait_until='domcontentloaded')
    view('3d', switch=False)
    expect(q('[data-practice-action=backup]')).to_be_hidden()
    assert session() == before
    check_live(reference(run()['state'])['fieldNPerC'])
    for kind in ('json', 'csv'):
        with page.expect_download() as download:
            press(q(f'[data-practice-action={kind}]'))
        raw = download.value.path().read_text(encoding='utf-8-sig')
        if kind == 'json':
            assert json.loads(raw) == before
        else:
            table = list(csv.DictReader(raw.splitlines()))
            assert len(table) == count
            for exported, row in zip(table, before['runs'][-1]['readings']):
                assert exported['lab_id'] == 'electric'
                values = {k.split(' (')[0]: float(v) for k, v in exported.items()
                          if k not in ('lab_id', 'run', 'recorded_at')}
                assert values == reference(row['state']), values

    if not touch:
        # Import an old seven-column row, keeping its original physical setup.
        old = dict(sourceA=dict(xM=0, yM=0), sourceB=None, probe=dict(xM=.1, yM=0),
                   aSign=-1, bSign=-1, read=True)
        expected = reference(old)
        legacy_values = {k: v for k, v in expected.items() if k not in ('qA', 'qB', 'potential')}
        row = dict(state=old, values=legacy_values, recordedAt='2026-11-01T00:00:00.000Z')
        notes = dict(prediction='E giảm', analysis='', conclusion='')
        archive = dict(schema='quanh.practice.v1', labId='electric',
                       runs=[dict(state=old, readings=[row], notes=notes, events=[])])
        page.once('dialog', lambda dialog: dialog.accept())
        q('#practiceImport').set_input_files(dict(name='electric-v97.json', mimeType='application/json',
                                                  buffer=json.dumps(archive).encode()))
        expect(rows).to_have_count(1)
        assert run()['readings'][0]['values'] == expected and run()['notes'] == notes
        check_live(1798)


def trial(browser, base, width):
    touch = width < 600
    page = browser.new_page(viewport=dict(width=width, height=640 if touch else 768),
                            is_mobile=touch, has_touch=touch, locale='vi-VN')
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    try:
        page.goto(f"{base.rstrip('/')}/index.html#lab/electric", wait_until='domcontentloaded')
        check_electric(page)
        assert not errors, errors
        print(f'PASS electric {width}px: 4 presets, tap, charge drags, guards, 3D/2D, reload, JSON/CSV', flush=True)
    except Exception:
        print('electric', width, errors, page.locator('#practiceStatus').all_inner_texts(), flush=True)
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
