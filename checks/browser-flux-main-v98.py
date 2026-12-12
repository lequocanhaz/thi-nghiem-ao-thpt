#!/usr/bin/env python3
"""Verify the flux angle experiment on its normal URL in Chromium."""

import argparse

from playwright.sync_api import expect, sync_playwright


def touch_drag_to_quarter_turn(context, page, stage, handle):
    stage.evaluate("node => node.scrollIntoView({block:'center',behavior:'instant'})")
    bounds = stage.bounding_box()
    start = handle.bounding_box()
    x = start['x'] + start['width'] / 2
    y = start['y'] + start['height'] / 2
    end_x = bounds['x'] + bounds['width'] / 2
    end_y = bounds['y'] + bounds['height'] * 212 / 306
    touch = context.new_cdp_session(page)
    touch.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
    for step in range(1, 11):
        point = {'x':x + (end_x - x) * step / 10, 'y':y + (end_y - y) * step / 10}
        touch.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[point]})
    touch.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
    touch.detach()


def verify(browser, base, mobile):
    width = 390 if mobile else 1160
    context = browser.new_context(viewport={'width':width,'height':900},has_touch=mobile,is_mobile=mobile)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(f'{base}/index.html#lab/flux_angle',wait_until='domcontentloaded')
    lab = page.locator('.lab-interactive[data-practice-id="flux_angle"]')
    expect(lab).to_be_visible(timeout=30000)
    lab.locator('[data-practice-view="2d"]').press('Enter')
    assert not lab.locator('a[href*="practice=1"]').count()
    action = lambda name: lab.locator(f'[data-flux-action="{name}"]')
    record = lab.locator('[data-practice-action=record]')
    handle = lab.locator('[data-flux-tool]')
    angle = lab.locator('[data-flux-angle-output]')
    status = lab.locator('#practiceStatus')
    rows = lab.locator('#practiceRows tr')

    def values():
        return page.evaluate("""() => JSON.parse(localStorage.getItem('quanh-practice-flux_angle-v1'))
            .runs.at(-1).readings.map(row => row.values)""")

    def capture(expected_angle, expected_flux, count):
        action('read-flux').click()
        expect(record).to_be_enabled()
        record.click()
        expect(rows).to_have_count(count)
        assert values()[-1]['angleDeg'] == expected_angle
        assert values()[-1]['fluxMicroWb'] == expected_flux

    action('read-flux').click()
    expect(status).to_have_attribute('data-error','true')
    expect(record).to_be_disabled()
    action('toggle-poles').click()
    action('read-flux').click()
    expect(status).to_have_attribute('data-error','true')
    expect(record).to_be_disabled()
    lab.locator('[data-flux-loop-choice]').select_option('100')
    expect(angle).to_have_text('45°')
    if mobile:
        expect(handle).to_be_visible()
        assert handle.bounding_box()['width'] >= 44
        capture(45,3536,1)
        touch_drag_to_quarter_turn(context,page,lab.locator('[data-flux-stage]'),handle)
        expect(angle).to_have_text('90°')
        expect(record).to_be_disabled()
        capture(90,0,2)
    else:
        handle.press('Home')
        expect(angle).to_have_text('0°')
        capture(0,5000,1)
        action('reverse-field').click()
        expect(angle).to_have_text('180°')
        expect(handle).to_have_attribute('aria-valuenow','0')
        expect(record).to_be_disabled()
        capture(180,-5000,2)

    before_reload = values()
    page.reload(wait_until='domcontentloaded')
    expect(rows).to_have_count(2,timeout=15000)
    assert values() == before_reload
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors,errors
    method = 'simulated touch turn' if mobile else 'keyboard turn and mouse controls'
    print(f'PASS primary flux angle {width}px, {method}: invalid setup, two readings and persistence',flush=True)
    context.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    args = parser.parse_args()
    with sync_playwright() as tools:
        browser = tools.chromium.launch(executable_path=args.chromium)
        for mobile in [False,True]:
            verify(browser,args.url.rstrip('/'),mobile)
        browser.close()


if __name__ == '__main__':
    main()
