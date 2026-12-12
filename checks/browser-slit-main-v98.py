import argparse
import math

from playwright.sync_api import expect, sync_playwright


def drag(page, selector, area, fraction, touch=False):
    handle = page.locator(selector)
    handle.scroll_into_view_if_needed()
    anchor = handle.bounding_box()
    surface = page.locator(area).bounding_box()
    x = anchor['x'] + anchor['width'] / 2
    y = anchor['y'] + anchor['height'] / 2
    end = surface['x'] + surface['width'] * fraction
    if not touch:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(end, y, steps=8)
        page.mouse.up()
        return
    cdp = page.context.new_cdp_session(page)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    for i in range(1, 9):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x + (end - x) * i / 8, 'y': y}]})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    cdp.detach()


def coordinate(page, value):
    field = page.locator('[data-slit-coordinate]')
    field.fill(str(value))
    field.press('Tab')


def check(browser, origin, lab, touch):
    context = browser.new_context(viewport={'width': 390 if touch else 1280, 'height': 840},
                                  has_touch=touch, is_mobile=touch)
    with context:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'{origin}/index.html?q=quang#lab/{lab}', wait_until='domcontentloaded')
        expect(page.locator('.lab.lab-interactive [data-slit-plate]')).to_be_visible(timeout=24000)
        expect(page.locator('#lessonTitle')).to_be_visible()
        expect(page.locator('#labSelect')).to_have_value(lab)
        record = page.locator('[data-practice-action=record]')
        expect(record).to_be_disabled()
        page.locator('[data-slit-plate]').select_option('150' if touch else '400')
        page.locator('[data-slit-action=screen]').press('Enter')
        page.locator('[data-slit-action=lamp]').press('Enter')
        watch = page.locator('[data-slit-intensity]')
        expect(watch).to_have_text('1')

        if not touch:
            drag(page, '[data-slit-tool=distance]', '.slit-rail', .70)
            expect(page.locator('[data-slit-tool=distance]')).to_have_attribute('aria-valuenow', '2')
        mark = page.locator('[data-slit-action=mark]')
        coordinate(page, 0 if touch else 1.4)
        mark.press('Enter')
        expect(page.locator('#practiceStatus')).to_have_attribute('data-error', 'true')
        expect(record).to_be_disabled()

        coordinate(page, -5.5 if touch else 0)
        if touch:
            expect(watch).to_have_text('0')
        mark.press('Enter')
        expect(record).to_be_disabled()
        page.locator('[data-slit-zoom]').select_option('10' if touch else '3')
        destination = 5.5 if touch else 2.75
        span = 10 if touch else 3
        drag(page, '[data-slit-tool=probe]', '.slit-pattern', .5 + destination / (2 * span), touch=touch)
        actual = float(page.locator('[data-slit-tool=probe]').get_attribute('aria-valuenow'))
        assert math.isclose(actual, destination, abs_tol=.2), (lab, actual, destination)
        coordinate(page, destination)
        mark.press('Enter')
        expect(record).to_be_enabled()
        record.press('Enter')
        rows = page.locator('#practiceRows tr')
        expect(rows).to_have_count(1)
        expect(rows).to_contain_text('11' if touch else '2,75')
        page.reload(wait_until='domcontentloaded')
        expect(rows).to_have_count(1, timeout=24000)
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, (lab, errors)
        print(f'PASS {lab}: {"390 px CDP touch" if touch else "1280 px mouse"}, canonical shell, rejected invalid marks, correct measurement and reload', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        check(browser, args.url.rstrip('/'), 'young', False)
        check(browser, args.url.rstrip('/'), 'diffraction', True)
        browser.close()
