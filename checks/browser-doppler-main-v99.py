#!/usr/bin/env python3
"""Use the microphone and pulse timer on both main Doppler experiment pages."""

import argparse
import csv
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def move_microphone(page, context, mic, touch):
    mic.scroll_into_view_if_needed()
    box = mic.bounding_box()
    stage = page.locator('.doppler-stage').bounding_box()
    start = {'x': box['x'] + box['width'] / 2, 'y': box['y'] + box['height'] / 2}
    target = {'x': stage['x'] + stage['width'] * (34 + (626 - 34) * (22 + 16) / 100) / 660, 'y': start['y']}
    if touch:
        cdp = context.new_cdp_session(page)
        try:
            cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[start]})
            for step in range(1,10):
                point = {k:start[k] + (target[k] - start[k]) * step / 9 for k in ('x','y')}
                cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[point]})
            cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
        finally:
            cdp.detach()
    else:
        page.mouse.move(start['x'],start['y'])
        page.mouse.down()
        page.mouse.move(target['x'],target['y'],steps=10)
        page.mouse.up()
    expect(mic).to_have_attribute('aria-valuenow','22')


def verify(browser, root, lab, width):
    touch = width < 600
    context = browser.new_context(viewport={'width':width,'height':914},is_mobile=touch,has_touch=touch,accept_downloads=True)
    page = context.new_page()
    errors = []
    page.on('pageerror',lambda error: errors.append(str(error)))
    page.goto(root.rstrip('/') + '/#lab/' + lab,wait_until='domcontentloaded')
    shell = page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
    expect(shell.locator('#practiceApparatus')).to_be_visible(timeout=22000)
    shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(shell.locator('#labSelect')).to_have_value(lab)
    assert not shell.locator('[data-practice-entry]').count()
    record = shell.locator('[data-practice-action=record]')
    start = shell.locator('[data-doppler-action=start]')
    pulses = shell.locator('[data-doppler-pulses]')
    mic = shell.locator('[data-doppler-mic]')

    def stored():
        return page.evaluate('id => JSON.parse(localStorage.getItem("quanh-practice-"+id+"-v1"))',lab)

    start.press('Enter')
    expect(shell.locator('#practiceStatus')).to_contain_text('Đặt cả loa và micrô')
    expect(record).to_be_disabled()
    for part in ('speaker','receiver'):
        install = shell.locator(f'[data-doppler-install={part}]')
        (install.tap if touch else install.click)()
    move_microphone(page,context,mic,touch)
    mic.press('ArrowRight')
    expect(mic).to_have_attribute('aria-valuenow','23')

    def record_at(speed, count):
        input_speed = shell.locator('[data-doppler-setting=speed]')
        input_speed.fill(str(speed))
        input_speed.press('Tab')
        start.press('Enter')
        expect(record).to_be_disabled()
        expect(pulses).to_have_text('6/6',timeout=12000)
        record.press('Enter')
        expect(shell.locator('#practiceRows tr')).to_have_count(count)
        return stored()['runs'][0]['readings'][-1]['values']

    source_moves = lab == 'doppler_source'
    first_speed = 30 if source_moves else -30
    first = record_at(first_speed,1)
    assert first['gapM'] == 23 and first['sourceHz'] == 440
    expected = 440 * (343 / (343 - first_speed) if source_moves else (343 + first_speed)/343)
    assert abs(first['receivedHz'] - expected) <= .05
    if source_moves:
        assert first['frontM'] < first['rearM']
    shell.locator('[data-doppler-action=reset]').press('Enter')
    second_speed = 0 if source_moves else 30
    second = record_at(second_speed,2)
    expected = 440 if source_moves else 440 * (343 + second_speed)/343
    assert abs(second['receivedHz'] - expected) <= .05
    if not source_moves:
        assert first['wavelengthM'] == second['wavelengthM']
        shell.locator('[data-doppler-action=reset]').press('Enter')
        mic.press('End')
        expect(mic).to_have_attribute('aria-valuenow','48')
        dial = shell.locator('[data-doppler-setting=frequency]')
        dial.fill('100')
        dial.press('Tab')
        extreme = record_at(-100,3)
        assert extreme['receivedHz'] == 70.8
        mic_bounds = mic.bounding_box()
        stage_bounds = shell.locator('.doppler-stage').bounding_box()
        assert mic_bounds['x'] + mic_bounds['width'] < stage_bounds['x'] + stage_bounds['width']

    before = stored()
    with page.expect_download() as download:
        shell.locator('[data-practice-action=json]').click()
    assert json.loads(Path(download.value.path()).read_text(encoding='utf-8')) == before
    with page.expect_download() as download:
        shell.locator('[data-practice-action=csv]').click()
    with Path(download.value.path()).open(encoding='utf-8-sig',newline='') as stream:
        rows = list(csv.reader(stream))
    assert 'receivedHz (Hz)' in rows[0] and len(rows) == (3 if source_moves else 4), rows
    page.reload(wait_until='domcontentloaded')
    expect(shell.locator('#practiceRows tr')).to_have_count(2 if source_moves else 3)
    assert stored() == before
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    assert not errors, errors
    context.close()
    print(f'PASS {lab} {width}px: {first["receivedHz"]} and {second["receivedHz"]} Hz, pulse gating, export and reload',flush=True)


if __name__ == '__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    args=parser.parse_args()
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium)
        try:
            for lab in ('doppler_source','doppler_observer'):
                for width in (1280,390,320):
                    verify(browser,args.url,lab,width)
        finally:
            browser.close()
