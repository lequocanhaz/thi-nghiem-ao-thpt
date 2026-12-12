#!/usr/bin/env python3
"""Verify both main magnetic-field experiments with real Chromium input."""

import argparse

from playwright.sync_api import expect, sync_playwright


def center(element):
    pos = element.bounding_box()
    return pos['x'] + pos['width'] / 2, pos['y'] + pos['height'] / 2


def touch(cdp, kind, x=0, y=0):
    points = [] if kind == 'touchEnd' else [{'x': x, 'y': y}]
    cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': points})


def visit(browser, base, lab_id, mobile):
    width = 390 if mobile else 1100
    context = browser.new_context(viewport={'width': width, 'height': 900}, has_touch=mobile, is_mobile=mobile)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(f'{base}/index.html#lab/{lab_id}', wait_until='domcontentloaded')
    lab = page.locator(f'.lab-interactive[data-practice-id="{lab_id}"]')
    expect(lab).to_be_visible(timeout=30000)
    lab.locator('[data-practice-view="2d"]').press('Enter')
    expect(lab.locator('[data-magnetic-board]')).to_be_visible()
    assert page.locator('a[href*="practice=1"], a[data-practice-entry]').count() == 0
    cdp = context.new_cdp_session(page) if mobile else None
    return context, page, lab, errors, cdp


def drag(page, cdp, start, destination):
    start.evaluate("node => node.scrollIntoView({block:'center',behavior:'instant'})")
    x, y = center(start)
    a, b = destination()
    if not cdp:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(a, b, steps=12)
        page.mouse.up()
        return
    touch(cdp, 'touchStart', x, y)
    for step in range(1, 11):
        touch(cdp, 'touchMove', x + (a - x) * step / 10, y + (b - y) * step / 10)
    touch(cdp, 'touchEnd')


def tap(page, cdp, target):
    if not cdp:
        target.click()
        return
    target.evaluate("""node => {
      node.scrollIntoView({block:'center',behavior:'instant'});
      window.magneticTap = false;
      node.addEventListener('click',() => {window.magneticTap = true}, {once:true})
    }""")
    for _ in range(2):
        page.wait_for_timeout(200)
        x, y = center(target)
        touch(cdp, 'touchStart', x, y)
        page.wait_for_timeout(60)
        touch(cdp, 'touchEnd')
        page.wait_for_timeout(100)
        if page.evaluate('window.magneticTap'):
            return
    raise AssertionError(f'Touch click was not delivered to {target}')


def state(page, lab_id):
    return page.evaluate("""id => JSON.parse(localStorage.getItem('quanh-practice-' + id + '-v1'))?.runs.at(-1)""", lab_id)


def verify_bench(browser, base, lab_id, mobile):
    context, page, lab, errors, cdp = visit(browser, base, lab_id, mobile)
    button = lambda name: lab.locator(f'[data-magnetic-{name}]')
    select = lambda name, value: button(name).select_option(str(value))
    terminal = lambda name: lab.locator(f'[data-magnetic-terminal="{name}"]')
    lead = lambda name: lab.locator(f'[data-magnetic-lead="{name}"]')
    record = lab.locator('[data-practice-action="record"]')
    hint = lab.locator('#practiceStatus')
    expect(record).to_be_disabled()
    tap(page, cdp, button('power'))
    expect(hint).to_have_attribute('data-error','true')
    drag(page, cdp, lead('positive'), lambda: center(terminal('A')))
    assert state(page, lab_id)['state']['positive'] == 'A'
    tap(page, cdp, lead('negative'))
    tap(page, cdp, terminal('A'))
    tap(page, cdp, button('power'))
    expect(hint).to_have_attribute('data-error','true')
    assert state(page, lab_id)['state']['closed'] is False
    tap(page, cdp, lead('negative'))
    tap(page, cdp, terminal('B'))
    tap(page, cdp, button('power'))
    expect(button('power')).to_have_attribute('aria-pressed', 'true')
    probe = button('probe')
    if lab_id == 'wire_field':
        fraction = .20
        expected = 10
        orientation = 180
        second = -10
        probe.press('Home')
    else:
        fraction = .6
        expected = 2513.3
        orientation = 90
        second = 0
        probe.press('End')
    tap(page, cdp, button('read'))
    expect(record).to_be_disabled()
    expect(hint).to_have_attribute('data-error','true')

    def rail_point():
        box = button('rail').bounding_box()
        return box['x'] + fraction * box['width'], box['y'] + box['height'] / 2

    drag(page, cdp, probe, rail_point)
    assert state(page, lab_id)['state']['positionCm'] == (4 if lab_id == 'wire_field' else 6)
    tap(page, cdp, button('read'))
    expect(record).to_be_enabled()
    tap(page, cdp, record)
    assert state(page, lab_id)['readings'][0]['values']['fieldMicroT'] == expected
    select('orientation', orientation)
    expect(record).to_be_disabled()
    tap(page, cdp, button('read'))
    tap(page, cdp, record)
    assert state(page, lab_id)['readings'][1]['values']['fieldMicroT'] == second
    page.reload(wait_until='domcontentloaded')
    expect(lab.locator('#practiceRows tr')).to_have_count(2, timeout=15000)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    print(f'PASS {lab_id} {"touch 390 px" if mobile else "mouse 1100 px"}: wiring, short, probe bounds, drag, orientation, persistence: {expected}, {second} uT', flush=True)
    context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    args = parser.parse_args()
    base = args.url.rstrip('/')
    with sync_playwright() as tools:
        browser = tools.chromium.launch(executable_path=args.chromium)
        verify_bench(browser, base, 'wire_field', False)
        verify_bench(browser, base, 'solenoid', True)
        browser.close()


if __name__ == '__main__':
    main()
