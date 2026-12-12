#!/usr/bin/env python3
"""Exercise both optical benches on their original main URLs in Chromium."""

import argparse
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def drag_angle(page, context, lab, tool, pivot, radius, degrees, touch):
    handle = lab.locator(f'[data-optics-handle={tool}]')
    canvas = lab.locator('.oi-stage canvas')
    canvas.evaluate("node => node.scrollIntoView({block:'center', behavior:'instant'})")
    start = handle.bounding_box()
    viewport = canvas.bounding_box()
    a = math.radians(degrees)
    x = start['x'] + start['width'] / 2
    y = start['y'] + start['height'] / 2
    end_x = viewport['x'] + viewport['width'] * (pivot[0] + radius * math.cos(a)) / 540
    end_y = viewport['y'] + viewport['height'] * (pivot[1] - radius * math.sin(a)) / 270
    if touch:
        cdp = context.new_cdp_session(page)
        cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':x,'y':y}]})
        for step in range(1, 11):
            point = {'x':x + (end_x-x)*step/10, 'y':y + (end_y-y)*step/10}
            cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[point]})
        cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
        cdp.detach()
    else:
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(end_x,end_y,steps=10)
        page.mouse.up()


def verify(browser, base, experiment, width):
    mobile = width < 600
    context = browser.new_context(viewport={'width':width,'height':940},has_touch=mobile,is_mobile=mobile,accept_downloads=True)
    if mobile:
        context.add_init_script("localStorage.setItem('quanh.locale.v1','en-US')")
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(f'{base.rstrip("/")}/index.html#lab/{experiment}',wait_until='domcontentloaded')
    lab = page.locator(f'#main > .lab-interactive[data-experiment={experiment}]')
    expect(lab.locator('#practiceApparatus')).to_be_visible(timeout=22000)
    assert lab.locator('h1').count() == lab.locator('#practiceNotebook').count() == 1
    assert not lab.locator('a[href*="practice=1"]').count()
    if mobile:
        expect(lab.locator('[data-optics-action=power]')).to_have_text('Switch on')
    record = lab.locator('[data-practice-action=record]')
    status = lab.locator('#practiceStatus')

    def activate(selector):
        target = lab.locator(selector)
        if mobile:
            target.evaluate("node => node.scrollIntoView({block:'center', behavior:'instant'})")
            target.evaluate("""node => {
                window.opticsTapDelivered = false;
                node.addEventListener('click', () => {window.opticsTapDelivered = true}, {once:true});
            }""")
            target.tap()
            if not page.evaluate('window.opticsTapDelivered'):
                target.tap()
            assert page.evaluate('window.opticsTapDelivered'),selector
        else:
            target.click()

    def values():
        return page.evaluate("(id) => JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1')).runs[0].readings.map(row => row.values)",experiment)

    def sample(count):
        activate('[data-optics-action=read]')
        expect(record).to_be_enabled()
        activate('[data-practice-action=record]')
        expect(lab.locator('#practiceRows tr')).to_have_count(count)
        return values()[-1]

    def aimed(tool, pivot, radius, absolute, setting):
        target = lab.locator(f'[data-optics-handle={tool}]')
        before = int(target.get_attribute('aria-valuenow'))
        drag_angle(page,context,lab,tool,pivot,radius,absolute,mobile)
        difference = int(target.get_attribute('aria-valuenow'))-setting
        assert int(target.get_attribute('aria-valuenow')) != before
        assert abs(difference) <= 2,(tool,difference)
        for _ in range(abs(difference)):
            direction = 1 if difference < 0 else -1
            activate(f'[data-optics-step={tool}][data-direction="{direction}"]')
        expect(target).to_have_attribute('aria-valuenow',str(setting))

    expect(record).to_be_disabled()
    activate('[data-optics-action=read]')
    expect(status).to_have_attribute('data-error','true')
    for part in ('source','piece','receiver'):
        activate(f'[data-optics-action=fit][data-part={part}]')
    activate('[data-optics-action=read]')
    expect(status).to_have_attribute('data-error','true')
    activate('[data-optics-action=power]')

    if experiment == 'polarization':
        assert sample(1)['transmittedWm2'] == 80
        aimed('turn',(270,139),61,45,45)
        expect(record).to_be_disabled()
        assert sample(2)['transmittedWm2'] == 40
        handle = lab.locator('[data-optics-handle=turn]')
        if mobile:
            aimed('turn',(270,139),61,90,90)
        else:
            for _ in range(4):
                handle.press('PageUp')
            for _ in range(5):
                handle.press('ArrowRight')
        expect(handle).to_have_attribute('aria-valuenow','90')
        assert sample(3)['transmittedWm2'] == 0
        if not mobile:
            with page.expect_download() as json_export:
                activate('[data-practice-action=json]')
            exported = json.loads(Path(json_export.value.path()).read_text(encoding='utf8'))
            assert [row['values'] for row in exported['runs'][0]['readings']] == values()
            with page.expect_download() as csv_export:
                activate('[data-practice-action=csv]')
            csv_content = Path(csv_export.value.path()).read_text(encoding='utf-8-sig')
            assert '"transmittedWm2 (W/m²)"' in csv_content
    else:
        activate('[data-optics-action=read]')
        expect(status).to_have_attribute('data-error','true')
        activate('[data-optics-action=zero]')
        assert sample(1)['deviationDeg'] == 0
        aimed('turn',(254,194),62,15,15)
        activate('[data-optics-action=read]')
        expect(status).to_have_attribute('data-error','true')
        expect(record).to_be_disabled()
        aimed('detector',(254,194),146,60,30)
        assert sample(2) == {'mirrorDeg':15,'deviationDeg':30}
        if not mobile:
            handle = lab.locator('[data-optics-handle=turn]')
            handle.press('End')
            detector = lab.locator('[data-optics-handle=detector]')
            for _ in range(3):
                detector.press('PageUp')
            assert sample(3) == {'mirrorDeg':30,'deviationDeg':60}
        else:
            aimed('turn',(254,194),62,30,30)
            aimed('detector',(254,194),146,90,60)
            assert sample(3) == {'mirrorDeg':30,'deviationDeg':60}

    before_reload = values()
    page.reload(wait_until='domcontentloaded')
    expect(lab.locator('#practiceRows tr')).to_have_count(3,timeout=20000)
    assert values() == before_reload
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    assert not errors,errors
    context.close()
    print(f'PASS {experiment} {width}px, {"simulated touch and EN" if mobile else "mouse, keyboard and VI"}: setup, measurement and notebook reload',flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for experiment in ('polarization','mirror_rotation'):
                for width in (1152,390,320):
                    verify(browser,args.url,experiment,width)
        finally:
            browser.close()
