#!/usr/bin/env python3
"""Run with Python Playwright: browser-electric-v139.py BASE_URL CHROME_PATH [WIDTH ...]."""
import csv
import json
import math
import re
import sys

from playwright.sync_api import expect, sync_playwright


KEYS = ['source' + letter for letter in 'ABCDEFGHIJKL']


def charges(state):
    return {k: state[k] for k in KEYS if state.get(k)}


def reference(state):
    """Independent superposition, positions in metres and charges in nC."""
    x, y = state['probe']['xM'], state['probe']['yM']
    values = {}
    for key, prefix in [('sourceA', 'a'), ('sourceB', 'b')]:
        values[key] = state[prefix + 'Sign'] * state.get(prefix + 'NC', 2) if state[key] else 0
    ex = ey = potential = 0.
    distances = []
    for k, point in charges(state).items():
        q = point.get('q', values.get(k))
        assert 1 <= abs(q) <= 5
        dx, dy = x - point['xM'], y - point['yM']
        distance = math.hypot(dx, dy)
        assert distance >= .012 - 1e-10
        distances.append(distance)
        potential += 8.9875517923 * q / distance
        ex += 8.9875517923 * q * dx / distance ** 3
        ey += 8.9875517923 * q * dy / distance ** 3
    return dict(nearestDistanceM=round(min(distances), 3),
                fieldNPerC=round(math.hypot(ex, ey)), exNPerC=round(ex), eyNPerC=round(ey),
                probeXM=x, probeYM=y, sourceCount=len(distances), qA=values['sourceA'],
                qB=values['sourceB'], potential=round(potential, 1))


def screen_mapping(canvas, mode, state, palette=False):
    """Project cm positions to client pixels without assuming a front-facing TV."""
    if palette:
        canvas.evaluate("e=>e.closest('.et-main').scrollIntoView({block:'start',behavior:'instant'})")
    else:
        canvas.evaluate("e=>e.scrollIntoView({block:'center',behavior:'instant'})")
    if mode == '3d':
        corners = canvas.evaluate("""async canvas=>{
            const url=performance.getEntriesByType('resource')
                .find(e=>new URL(e.name).pathname.endsWith('/l3/practice-three.js')).name;
            const {projectPracticeInstrument:project}=await import(url);
            return ['top-left','top-right','bottom-right','bottom-left'].map(
                name=>project(canvas,'field-'+name));
        }""")
        a, b, c, d = corners
        def distance(i, j):
            return math.dist([i['world'][ax] for ax in 'xyz'], [j['world'][ax] for ax in 'xyz'])
        aspect = distance(a, b) / distance(a, d)
        # Unit-square to quadrilateral perspective transform.
        dx1, dy1 = b['x'] - c['x'], b['y'] - c['y']
        dx2, dy2 = d['x'] - c['x'], d['y'] - c['y']
        dx3, dy3 = a['x'] - b['x'] + c['x'] - d['x'], a['y'] - b['y'] + c['y'] - d['y']
        det = dx1 * dy2 - dx2 * dy1
        g, h = (dx3 * dy2 - dx2 * dy3) / det, (dx1 * dy3 - dx3 * dy1) / det

        def project(u, v):
            return tuple(((1-u-v)*a[i]+(1+g)*u*b[i]+(1+h)*v*d[i]) /
                         (1+g*u+h*v) for i in ('x', 'y'))
    else:
        box = canvas.bounding_box()
        aspect = box['width'] / box['height']

        def project(u, v):
            return box['x']+u*box['width'], box['y']+v*box['height']

    far = max(abs(p['xM']) * 100 for p in [*charges(state).values(), state['probe']])
    half_width = max(11.5 * aspect, 11.5, far + 1.45)
    return lambda point: project(.5 + 50 * point['xM'] / half_width,
                                 .5 - 50 * point['yM'] * aspect / half_width)


def exercise(page, touch):
    q = page.locator
    cdp = page.context.new_cdp_session(page) if touch else None
    rig = q('#practiceApparatus')
    live, record = q('[data-electric-e]'), q('[data-practice-action=record]')
    plus, minus = q('[data-add-charge=positive]'), q('[data-add-charge=negative]')
    pair, room = q('[data-et-mode] option[value=pair]'), q('[data-et-room]')
    records = []

    def press(item):
        item.tap() if touch else item.click()

    def session():
        return page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-electric-v1'))")

    def current():
        return session()['runs'][-1]['state']

    def view(mode, switch=False):
        if switch:
            before = session()
            press(q(f'[data-practice-view="{mode}"]'))
        expect(rig).to_have_attribute('data-practice-shown', mode, timeout=30000)
        canvas = rig.locator('[data-practice-canvas]' if mode == '3d' else '[data-electric-screen]')
        expect(canvas).to_be_visible(timeout=30000)
        if mode == '3d':
            assert canvas.evaluate("c=>!!c.getContext('webgl2') && !c.getContext('webgl2').isContextLost()")
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
        if switch:
            assert session() == before
        expect(q('#practiceRows tr')).to_have_count(len(records))
        return canvas

    def sample():
        if not touch:
            page.mouse.move(1, 1)
        before = current()
        expected = reference(before)
        expect(live).to_have_text(re.compile(r'^\D*' + r'[\s.,]*'.join(str(expected['fieldNPerC'])) + r'\D*$'))
        expect(record).to_be_enabled()
        press(record)
        records.append(expected)
        expect(q('#practiceRows tr')).to_have_count(len(records))
        saved = session()['runs'][-1]['readings'][-1]
        assert saved['state'] == before and saved['values'] == expected, (saved, expected)

    def pointer_drag(start, end):
        if touch:
            def send(phase, points):
                cdp.send('Input.dispatchTouchEvent', {'type': phase, 'touchPoints': points})
            send('touchStart', [dict(x=start[0], y=start[1])])
            for i in range(1, 9):
                u, v = (a + (b-a)*i/8 for a, b in zip(start, end))
                send('touchMove', [dict(x=u, y=v)])
            # Settle at the destination before lifting, avoiding a synthetic high-speed fling.
            page.wait_for_timeout(180)
            send('touchEnd', [])
            page.wait_for_timeout(420)  # Chrome suppresses taps immediately after a drag.
        else:
            page.mouse.move(*start)
            page.mouse.down()
            page.mouse.move(*end, steps=10)
            page.mouse.up()

    def drag(mode, key, x, y):
        canvas = view(mode)
        before = current()
        project = screen_mapping(canvas, mode, before)
        pointer_drag(project(before[key]), project(dict(xM=x, yM=y)))
        after = current()
        assert after[key] != before[key] and after[key]['q'] == before[key]['q'], (mode, key, before, after)
        assert {**before, key: after[key]} == after, (key, before, after)
        assert math.hypot(after[key]['xM']-x, after[key]['yM']-y) < .005, (key, x, y, after)

    def move_free(mode, key):
        state = current()
        occupied = [*charges(state).values(), state['probe']]
        for x, y in [(.055,.05), (-.05,.05), (.05,-.05), (-.05,-.05), (0,.07), (0,-.07)]:
            if all(math.hypot(x-p['xM'], y-p['yM']) > .038 for p in occupied):
                drag(mode, key, x, y)
                return
        raise AssertionError('No free drop target')

    view('3d')
    q('[data-et-mode]').select_option('pair')
    press(plus)
    expect(pair).to_be_disabled()
    assert q('[data-et-mode]').input_value() != 'pair'
    assert current()['sourceC']['q'] > 0
    sample()
    move_free('3d', 'sourceC')
    sample()
    press(minus)
    assert current()['sourceD']['q'] < 0
    sample()
    before = session()
    original_project = screen_mapping(view('3d'), '3d', current())
    press(room)
    expect(room).to_have_attribute('aria-pressed', 'true')
    page.wait_for_timeout(950)  # Wait for the viewpoint animation, not just the button state.
    assert session() == before
    side_project = screen_mapping(view('3d'), '3d', current())
    assert any(math.dist(original_project(p), side_project(p)) > 5 for p in charges(current()).values())
    move_free('3d', 'sourceD')
    sample()
    press(room)
    expect(room).to_have_attribute('aria-pressed', 'false')
    page.wait_for_timeout(950)
    press(q('[data-et-select=sourceC]'))
    q('[data-field-sign=sourceC]').select_option('-1')
    q('[data-field-strength=sourceC]').select_option('5')
    assert current()['sourceC']['q'] == -5
    sample()
    view('2d', switch=True)
    move_free('2d', 'sourceC')
    sample()

    # P remains fixed while moving any source. Dropping on it invalidates the reading.
    drag('2d', 'sourceD', 0, 0)
    expect(record).to_be_disabled()
    move_free('2d', 'sourceD')
    sample()
    before = current()
    press(q('[data-et-select=sourceC]'))
    press(q('[data-toggle-charge=sourceC]'))
    after = current()
    assert not after.get('sourceC') and after['sourceD'] == before['sourceD']
    sample()
    for step, expected in [('undo', before), ('redo', after), ('undo', before)]:
        press(q(f'[data-history={step}]'))
        assert current() == expected
        view('2d')
    # Restore equal magnitudes to catch line counts rounding to the same
    # number for every source on small screens.
    press(q('[data-et-select=sourceC]'))
    q('[data-field-strength=sourceC]').select_option('2')
    for number in range(5, 13):
        press(plus if number % 2 else minus)
        state = current()
        assert len(charges(state)) == number
        assert (state[KEYS[number-1]]['q'] > 0) == bool(number % 2)
    expect(plus).to_be_disabled()
    expect(minus).to_be_disabled()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
    sample()
    sample()
    assert records[-1] == records[-2]

    # Compare the rendered field map, not a particular GPU's pixel values.
    # Changing only density must redraw the paths without affecting the notebook.
    before = session()
    canvas = q('[data-electric-screen]')
    signatures = set()
    for level in ('0.65', '1.4', '1'):
        q('[data-et-density]').select_option(level)
        signatures.add(canvas.evaluate("""c=>{
            const ctx=c.getContext('2d'), pixels=ctx.getImageData(0,0,c.width,c.height).data;
            let hash=0;
            for(let i=0;i<pixels.length;i+=28)hash=Math.imul(hash,31)+pixels[i];
            return hash;
        }"""))
    assert len(signatures) == 3, 'Line density controls produced indistinguishable field maps'
    assert session() == before
    view('3d', switch=True)
    before = session()
    page.reload(wait_until='domcontentloaded')
    view('3d')
    assert session() == before
    expect(q('[data-practice-action=backup]')).to_be_hidden()
    for kind in ('json', 'csv'):
        with page.expect_download() as download:
            press(q(f'[data-practice-action={kind}]'))
        raw = download.value.path().read_text(encoding='utf-8-sig')
        if kind == 'json':
            assert json.loads(raw) == before
        else:
            table = list(csv.DictReader(raw.splitlines()))
            assert len(table) == len(records)
            for row, expected, saved in zip(table, records, before['runs'][-1]['readings']):
                fields = {key.split(' (')[0]: v for key, v in row.items()}
                assert row['lab_id'] == 'electric'
                for key, value in expected.items():
                    assert float(fields[key]) == value, (key, fields, expected)
                for key, point in charges(saved['state']).items():
                    letter = key[-1]
                    for axis in ('x', 'y'):
                        assert float(fields[axis + letter]) == point[axis + 'M'], (fields, point)
                    if 'q' in point:
                        assert float(fields['q' + letter]) == point['q'], (fields, point)

    press(q('[data-et-clear]'))
    assert not charges(current())
    expect(record).to_be_disabled()
    press(q('[data-history=undo]'))
    view('3d')
    assert current() == before['runs'][-1]['state']
    assert session()['runs'][-1]['readings'] == before['runs'][-1]['readings']
    # Compose a fresh configuration by dragging directly from each palette button.
    press(q('[data-et-clear]'))
    for mode, button, x, y, key, sign in [('3d', plus, -.045, .04, 'sourceA', 1),
                                          ('2d', minus, .045, -.04, 'sourceB', -1)]:
        canvas = view(mode, switch=mode == '2d')
        project = screen_mapping(canvas, mode, current(), palette=True)
        rect = button.bounding_box()
        start = rect['x']+rect['width']/2, rect['y']+rect['height']/2
        assert 0 < start[1] < page.viewport_size['height'], (start, mode)
        end = project(dict(xM=x, yM=y))
        pointer_drag(start, end)
        state = current()
        assert state[key] and state[key[-1].lower()+'Sign'] == sign
        assert math.hypot(state[key]['xM']-x, state[key]['yM']-y) < .005, (mode, x, y, state)
        before = session()
        pointer_drag(start, end)
        assert session() == before, 'An occupied drop changed the saved session'
        pointer_drag(start, (3, start[1]))
        assert session() == before, 'An off-screen drop changed the saved session'
    expect(pair).to_be_enabled()
    sample()
    return len(records)


def trial(browser, base_url, width):
    touch = width < 600
    page = browser.new_page(viewport=dict(width=width, height=680 if touch else 768),
                            is_mobile=touch, has_touch=touch, locale='vi-VN')
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    try:
        page.goto(f"{base_url.rstrip('/')}/index.html#lab/electric", wait_until='domcontentloaded')
        count = exercise(page, touch)
        assert not errors, errors
        print(f'PASS electric {width}px: 12 charges, room and TV drags, 2D, undo/redo, '
              f'{count} E/V readings, reload, CSV/JSON', flush=True)
    except Exception:
        print(width, errors, page.locator('#practiceStatus').all_inner_texts(), flush=True)
        raise
    finally:
        page.context.close()


if __name__ == '__main__':
    url, chrome, *sizes = sys.argv[1:]
    with sync_playwright() as pw:
        app = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11'])
        for size in sizes or (1366, 390, 320):
            trial(app, url, int(size))
        app.close()
