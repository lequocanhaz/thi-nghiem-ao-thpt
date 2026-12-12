#!/usr/bin/env python3
"""Check the calorimetry route, related thermal investigations and classic export in Chromium."""

import argparse
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://127.0.0.1:4176')
parser.add_argument('--chromium', required=True)
args = parser.parse_args()

classic = {
    'state': {'hot': 80, 'cold': 20, 'mHot': .3, 'mCold': .5},
    'config': {'viewMode': '2d'},
    'rows': [{'values': [80, 20, 42.5, 47025, 47025, .3, .5]}],
    'notes': 'Ghi chú trước đây',
    'prediction': 'Dự đoán trước đây',
}


def download_json(page, action):
    with page.expect_download() as pending:
        page.locator(f'[data-l3-action="{action}"]').click()
    return json.loads(Path(pending.value.path()).read_text(encoding='utf-8'))


with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path=args.chromium, headless=True)
    for locale, width, label in (
        ('vi-VN', 1280, 'Tải phiên mô phỏng trước đây'),
        ('en-US', 390, 'Download previous simulation session'),
    ):
        context = browser.new_context(viewport={'width': width, 'height': 900}, accept_downloads=True)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        prefs = {'progress': {'calorimetry': [True, False, False]}}
        storage = {
            'quanh.locale.v1': locale, 'quanh-l3-view-v1': '2d',
            'thpt-lab-v1': json.dumps({'calorimetry': classic}),
            'thpt-ui-v3': json.dumps(prefs),
        }
        page.add_init_script(f'for (const [key, value] of Object.entries({json.dumps(storage)})) {{'
                             'if (!localStorage.getItem(key)) localStorage.setItem(key, value)}')
        page.goto(args.url.rstrip('/') + '/#lab/calorimetry')
        expect(page.locator('[data-practice-id=calorimetry]')).to_be_visible(timeout=24000)
        page.locator('[data-practice-id=calorimetry] a[href="#lab/calorimetry?l3=ice"]').click()
        expect(page.locator('.l3-pilot')).to_have_attribute('data-l3-activity', 'ice', timeout=24000)
        expect(page.locator('.l3-pilot a[href="books.html?grade=12&page=26"]')).to_be_visible()
        expect(page.locator('.l3-pilot a[href="#lab/calorimetry"]')).to_have_count(0)
        expect(page.get_by_role('button', name=label, exact=True)).to_have_count(1)

        before = download_json(page, 'export-json')
        archived = download_json(page, 'export-legacy-session')
        assert archived == {
            'schema': 'thpt.session.v1', 'id': 'calorimetry',
            **classic, 'progress': prefs['progress']['calorimetry'],
        }
        assert download_json(page, 'export-json') == before
        assert page.evaluate("JSON.parse(localStorage.getItem('thpt-lab-v1')).calorimetry") == classic

        page.locator('.l3-pilot a[href="#lab/specific-heat"]').click()
        expect(page.locator('.l3-pilot')).to_have_attribute('data-l3-activity', 'solid')
        expect(page.locator('.l3-pilot a[href="books.html?grade=12&page=22"]')).to_be_visible()
        page.locator('.l3-pilot a[href="#lab/calorimetry?l3=ice"]').click()
        expect(page.locator('.l3-pilot')).to_have_attribute('data-l3-activity', 'ice')
        assert not errors, errors
        context.close()
        print(f'PASS {locale} · {width}px · primary routes, book links and exact JSON export')

    context = browser.new_context()
    page = context.new_page()
    page.add_init_script("localStorage.setItem('quanh-l3-view-v1', '2d')")
    page.goto(args.url.rstrip('/') + '/#lab/calorimetry?l3=ice')
    expect(page.locator('.l3-pilot')).to_have_attribute('data-l3-activity', 'ice', timeout=24000)
    expect(page.locator('[data-l3-action="export-legacy-session"]')).to_have_count(0)
    context.close()
    browser.close()
    print('PASS fresh session · no archived download action')
