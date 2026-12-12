#!/usr/bin/env python3
"""Check the main RC experiment with physical connections and persisted samples."""

import argparse
import math
from playwright.sync_api import expect, sync_playwright


def verify(browser, url, width):
    touch = width < 600
    context = browser.new_context(viewport={'width': width, 'height': 950}, has_touch=touch, is_mobile=touch)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(url.rstrip('/') + '/#lab/capacitor', wait_until='domcontentloaded')
    shell = page.locator('#main > .lab-interactive[data-experiment=capacitor]')
    expect(shell.locator('#practiceApparatus')).to_be_visible(timeout=22000)
    shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(shell.locator('#labSelect')).to_have_value('capacitor')
    status = shell.locator('#practiceStatus')
    record = shell.locator('[data-practice-action=record]')

    def activate(selector):
        target = shell.locator(selector)
        if touch:
            target.tap()
        else:
            target.click()

    def connect(lead, terminal):
        activate(f'[data-rc-lead={lead}]')
        activate(f'[data-rc-terminal={terminal}]')

    def saved():
        return page.evaluate('JSON.parse(localStorage.getItem("quanh-practice-capacitor-v1"))')

    def sample(count):
        activate('[data-rc-sample]')
        expect(record).to_be_enabled()
        activate('[data-practice-action=record]')
        expect(shell.locator('#practiceRows tr')).to_have_count(count)
        return saved()['runs'][0]['readings'][-1]['values']

    expect(record).to_be_disabled()
    activate('[data-rc-switch=charge]')
    expect(status).to_contain_text('mạch đang hở', ignore_case=True)
    expect(record).to_be_disabled()

    connect('blue', 'input')
    activate('[data-rc-switch=charge]')
    expect(status).to_contain_text('nối tắt điện trở')
    expect(record).to_be_disabled()
    connect('orange', 'common')
    connect('blue', 'positive')
    activate('[data-rc-switch=charge]')
    activate('[data-rc-sample]')
    expect(status).to_contain_text('que đo')
    expect(record).to_be_disabled()

    activate('[data-rc-switch=off]')
    connect('probe', 'positive')
    activate('[data-rc-switch=charge]')
    activate('[data-rc-step="4"]')
    charged = sample(1)
    expected_voltage = 6 * (1 - math.exp(-1))
    assert charged['mode'] == 1 and charged['timeS'] == 2
    assert abs(charged['voltageV'] - expected_voltage) < .0005 and charged['currentMa'] > 0

    activate('[data-rc-switch=discharge]')
    expect(record).to_be_disabled()
    immediate = sample(2)
    assert immediate['timeS'] == 0 and immediate['voltageV'] == charged['voltageV']
    activate('[data-rc-step="4"]')
    discharged = sample(3)
    assert discharged['mode'] == -1 and discharged['timeS'] == 2
    assert abs(discharged['voltageV'] - expected_voltage * math.exp(-1)) < .0005
    assert discharged['currentMa'] < 0 and discharged['energyMj'] < charged['energyMj']

    stored = saved()
    page.reload(wait_until='domcontentloaded')
    expect(shell.locator('#practiceRows tr')).to_have_count(3)
    assert saved() == stored and not errors, errors
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    context.close()
    print(f'PASS capacitor {width}px, charge and discharge at time constant, invalid wiring, sample continuity and reload', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for width in (1280, 390):
                verify(browser, args.url, width)
        finally:
            browser.close()
