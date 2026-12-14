#!/usr/bin/env python3
"""Python Playwright smoke test: browser-guides-v136.py BASE_URL CHROME_PATH"""
import sys

from playwright.sync_api import expect, sync_playwright


# Manual wiring on desktop, quick assembly and touch on the narrow screen.
CIRCUITS = {
    'kelvin_four_wire': (9, ['FP', 'FN', 'SP', 'SN'], 'FP'),
    'star_delta': (8, ['A', 'B'], 'A'),
    'emf_compensation': (13, ['G', 'COM'], 'X'),
}


def trial(browser, base, lab, width):
    touch = width < 600
    page = browser.new_page(viewport=dict(width=width, height=640 if touch else 768),
                            is_mobile=touch, has_touch=touch, locale='vi-VN')
    page.set_default_timeout(16000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    q = page.locator
    record = q('[data-practice-action=record]')
    key, total, panel = {
        'ohm': ('ohm', 7, '.ohm-circuit-status'),
        'standing': ('sw', 5, '.sw-steps')
    }.get(lab, ('precision', CIRCUITS.get(lab, (0,))[0], '[data-precision-guide]'))
    assemble = q(f'[data-{key}-assemble]')

    def press(control):
        control.tap() if touch else control.click()

    def step(number):
        expect(q(f'[data-{key}-step]')).to_have_text(f'Bước {number}/{total}')
        expect(q(panel)).to_be_visible()
        assert q(panel).evaluate("""el => {
            const r=el.getBoundingClientRect();
            return r.left>=-1 && r.right<=innerWidth+1 &&
                document.documentElement.scrollWidth<=innerWidth+1 &&
                [el,...el.querySelectorAll('strong,span,button')].every(n =>
                    !n.clientWidth || n.scrollWidth<=n.clientWidth+1);
        }"""), (lab, width, number, q(panel).inner_text())
        if number < total:
            expect(record).to_be_disabled()
        if number > 1:
            expect(assemble).to_be_hidden()

    def ohm():
        if not touch:
            for i, port in enumerate(['ammeterP', 'resistorP', 'sourceN', 'resistorP', 'resistorN']):
                step(i+1)
                q('[data-ohm-lead][data-ohm-next]').press('Enter')
                expect(q('[data-ohm-instruction]')).to_contain_text('cọc đích')
                q('[data-ohm-target]').select_option(port)
                q('[data-ohm-connect]').press('Enter')
        step(6)
        expect(q('[data-ohm-count]')).to_have_text('5/5 dây')
        expect(q('[data-ohm-route]')).to_contain_text('K2')
        for switch in ['k1', 'switch']:
            expect(q(f'[data-ohm-{switch}]')).to_have_attribute('aria-pressed', 'false')
        press(q('[data-ohm-switch]'))
        expect(q('[data-ohm-display=ammeter]')).to_have_text('0,600 A')

    def standing():
        def jack(name):
            press(q(f'[data-sw-jack={name}]'))
        if not touch:
            jack('source-red')
            jack('driver-black')
            expect(q(panel)).to_have_attribute('data-error', 'true')
            for i, color in enumerate(['red', 'black']):
                step(i+1)
                jack('source-'+color)
                expect(q('[data-sw-hint]')).to_contain_text('bộ rung')
                jack('driver-'+color)
        step(3)
        expect(q('[data-sw-hint]')).to_contain_text('Chạy')
        press(q('[data-practice-pause]'))
        step(4)
        press(q('[data-sw-read]'))

    def precision():
        _, ports, wrong = CIRCUITS[lab]
        control = q('[data-precision-next]')
        powered = 6 if lab == 'emf_compensation' else total-2
        if not touch:
            first = powered-len(ports)
            for i in range(1, first):
                step(i)
                press(control)
            for i, port in enumerate(ports):
                step(first+i)
                if i == (0 if lab == 'emf_compensation' else len(ports)-1):
                    control.select_option(wrong)
                    expect(q(panel)).to_have_attribute('data-warning', 'true')
                    expect(record).to_be_disabled()
                control.select_option(port)
        step(powered)
        expect(control).to_have_text('Đóng nguồn')
        press(control)
        if lab == 'emf_compensation':
            step(7)
            control.fill('40')
            step(8)
            press(control)
            step(9)
            press(control)  # power off before swapping the cell
            expect(control).to_have_attribute('data-precision-action', 'model')
            press(control)
            step(10)
            press(control)
            step(11)
            control.fill('48')
        step(total-1)
        press(control)

    try:
        page.goto(f"{base.rstrip('/')}/index.html#lab/{lab}", wait_until='domcontentloaded')
        expect(q('#practiceApparatus [data-practice-canvas]')).to_be_visible(timeout=30000)
        step(1)
        expect(assemble).to_have_text('Lắp mẫu')
        if touch:
            press(assemble)
        {'ohm': ohm, 'standing': standing}.get(lab, precision)()
        step(total)
        expect(q(panel)).to_contain_text('ghi số đo' if lab == 'ohm' else 'Ghi số đo')
        expect(record).to_be_enabled()
        press(record)
        expect(q('#practiceRows tr')).to_have_count(1)
        assert not errors, errors
        print(f'PASS {lab} {width}px {total} steps, {"quick setup" if touch else "manual"}, record', flush=True)
    except Exception:
        print(lab, width, errors, q(panel).all_inner_texts(), flush=True)
        raise
    finally:
        page.context.close()


if __name__ == '__main__':
    base_url, chrome = sys.argv[1:]
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11'])
        for size in [1366, 320]:
            for lesson in ['ohm', 'standing', *CIRCUITS]:
                trial(browser, base_url, lesson, size)
        browser.close()
