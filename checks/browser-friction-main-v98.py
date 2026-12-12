import argparse
import json
from playwright.sync_api import expect, sync_playwright


def point(page, selector, fx=.5, fy=.5):
    box = page.locator(selector).bounding_box()
    return box['x'] + box['width'] * fx, box['y'] + box['height'] * fy


def drag(page, selector, target, mobile, fx=.5, fy=.5):
    page.locator(selector).scroll_into_view_if_needed()
    start_x, start_y = point(page, selector)
    end_x, end_y = point(page, target, fx, fy)
    if not mobile:
        page.mouse.move(start_x, start_y)
        page.mouse.down()
        page.mouse.move(end_x, end_y, steps=10)
        page.mouse.up()
        return
    cdp = page.context.new_cdp_session(page)
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': start_x, 'y': start_y}]})
    for i in range(1, 11):
        cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [
            {'x': start_x + (end_x - start_x) * i / 10, 'y': start_y + (end_y - start_y) * i / 10}]})
    cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
    cdp.detach()


def input_value(page, selector, value):
    field = page.locator(selector)
    field.fill(value)
    field.press('Tab')


def check(browser, origin, mobile):
    context = browser.new_context(viewport={'width': 390 if mobile else 1280, 'height': 900},
                                  has_touch=mobile, is_mobile=mobile)
    with context:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(f'{origin}/index.html?q=ma+sat#lab/friction', wait_until='domcontentloaded')
        expect(page.locator('.lab.lab-interactive [data-friction-rig]')).to_be_visible(timeout=24000)
        expect(page.locator('#labSelect')).to_have_value('friction')
        expect(page.locator('#lessonTitle')).to_be_visible()
        record = page.locator('[data-practice-action=record]')
        status = page.locator('#practiceStatus')
        pull = page.locator('[data-friction-action=pull]')
        expect(record).to_be_disabled()
        pull.press('Enter')
        expect(status).to_have_attribute('data-error', 'true')
        page.locator('[data-friction-surface]').select_option('rough')
        input_value(page, '[data-friction-mass]', '5.1')
        expect(status).to_contain_text('5,0 kg')
        drag(page, '[data-friction-piece=block]', '[data-friction-rig]', mobile, .23, .53)
        expect(page.locator('[data-friction-rig]')).to_have_attribute('data-placed', 'true')
        drag(page, '[data-friction-piece=gauge]', '[data-friction-hook]', mobile)
        expect(page.locator('[data-friction-piece=gauge]')).to_have_attribute('aria-pressed', 'true')
        input_value(page, '[data-friction-force]', '31')
        expect(status).to_contain_text('30 N')
        expect(record).to_be_disabled()

        for i, force in enumerate([3.5, 7], start=1):
            drag(page, '[data-friction-handle]', '[data-friction-force-track]', mobile, .08 + .84 * force / 30, .34)
            expect(page.locator('[data-friction-handle]')).to_have_attribute('aria-valuenow', str(force))
            expect(record).to_be_enabled(timeout=4000)
            record.press('Enter')
            expect(page.locator('#practiceRows tr')).to_have_count(i)

        page.locator('[data-friction-surface]').select_option('custom')
        page.locator('[data-friction-mu]').select_option('40')
        input_value(page, '[data-friction-mass]', '5')
        page.locator('[data-friction-handle]').press('End')
        page.locator('[data-friction-handle]').press('Enter')
        expect(page.locator('[data-friction-feedback]')).to_contain_text('giới hạn 30 N', timeout=4000)
        record.press('Enter')
        expect(page.locator('#practiceRows tr')).to_have_count(3)
        page.reload(wait_until='domcontentloaded')
        expect(page.locator('#practiceRows tr')).to_have_count(3, timeout=24000)
        saved = page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-friction-v1'))")
        values = [item['values'] for item in saved['runs'][0]['readings']]
        assert values[0]['acceleration'] == 0 and values[0]['frictionN'] == 3.5
        assert values[1]['acceleration'] == .557 and values[1]['frictionN'] == 5.886 and values[1]['distanceM'] == .2785
        assert values[2]['forceN'] == 30 and values[2]['acceleration'] == 0 and values[2]['massKg'] == 5
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, errors
        print(f'PASS friction {"390 px CDP touch" if mobile else "1280 px mouse"}: correct static/sliding/limit samples and reload {json.dumps(values)}', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium)
        for mobile in (False, True):
            check(browser, args.url.rstrip('/'), mobile)
        browser.close()
