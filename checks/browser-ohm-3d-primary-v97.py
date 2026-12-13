#!/usr/bin/env python3
"""Wire and measure Ohm's law through the actual WebGL bench on its default route."""

import argparse
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def check(browser, base_url, width, touch, screenshots=None):
    context = browser.new_context(viewport={'width':width,'height':950}, has_touch=touch, is_mobile=touch)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    entry = base_url.rstrip('/') + '/index.html'
    page.goto(entry + '#library', wait_until='commit')
    original = json.dumps({'version':1,'experimentId':'ohm','prediction':'I tăng theo U','conclusion':'<b>U/I = R</b>'},ensure_ascii=False)
    page.evaluate("s=>localStorage.setItem('quanh-inquiry-v72:ohm',s)",original)
    search = page.locator('#search')
    if not touch:
        page.locator('.collection-switch [data-collection=archive]').click()
        expect(page.locator('[data-remove-filter=collection]')).to_be_visible()
        page.locator('[data-action=clear-filters]').click()
        expect(page.locator('[data-remove-filter=collection]')).to_have_count(0)
        search.fill('de broglie')
        expect(page.locator('#cards a[href="#lab/debroglie"]')).to_be_visible()
        expect(page.locator('#cards [data-selection=needs-work]')).to_have_count(0)
    expect(search).to_be_visible(timeout=35000)
    result = page.locator('#cards a[href="#lab/ohm"]').first
    for query in ('định luật Ohm', 'dinh luat ohm', 'ampe ke', 'ohm'):
        search.fill('zzNoExperiment9187')
        expect(result).to_be_hidden()
        search.fill(query)
        expect(result).to_be_visible()
    expect(page.locator('#cards a[href="#lab/hohmann"]')).to_have_count(0)
    result.click()
    expect(page).to_have_url(entry + '?q=ohm#lab/ohm')
    canvas = page.locator('[data-practice-canvas]')
    webgl = page.locator('[data-practice-view="3d"]')
    record = page.locator('[data-practice-action=record]')
    status = page.locator('.ohm-circuit-status')
    expect(webgl).to_have_attribute('aria-pressed','true',timeout=24000)
    expect(canvas).to_be_visible(timeout=24000)
    expect(page.locator('.ohm-bench')).to_be_hidden()
    expect(record).to_be_disabled()
    expect(status).to_have_attribute('data-level','open')
    assert page.evaluate('!!document.querySelector("[data-practice-canvas]").getContext("webgl2")')

    def coords(identifier):
        point = page.evaluate('''async id => {
          const resource=performance.getEntriesByType('resource').find(entry=>new URL(entry.name).pathname.endsWith('/l3/practice-three.js'));
          const module = await import(resource.name);
          const position = module.projectPracticeInstrument(document.querySelector('[data-practice-canvas]'), id);
          return position && {x:position.x,y:position.y};
        }''', identifier)
        assert point is not None, identifier
        return point

    def drag(lead, terminal, cancel=False):
        canvas.scroll_into_view_if_needed()
        start, end = coords('lead:' + lead), coords('socket:' + terminal)
        if touch:
            cdp = context.new_cdp_session(page)
            cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[start]})
            for i in range(1, 9):
                point = {k:start[k]+(end[k]-start[k])*i/8 for k in ('x','y')}
                cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[point]})
            cdp.send('Input.dispatchTouchEvent', {'type':'touchCancel' if cancel else 'touchEnd','touchPoints':[]})
            cdp.detach()
        else:
            page.mouse.move(start['x'], start['y'])
            page.mouse.down()
            page.mouse.move(end['x'], end['y'], steps=12)
            if cancel:
                page.keyboard.press('Escape')
            page.mouse.up()

    def flip():
        canvas.scroll_into_view_if_needed()
        point = coords('switch')
        pointer = page.touchscreen.tap if touch else page.mouse.click
        pointer(point['x'], point['y'])

    def stored():
        return page.evaluate('JSON.parse(localStorage.getItem("quanh-practice-ohm-v1"))')

    drag('source', 'sourceN', cancel=True)
    assert stored() is None
    flip()
    expect(status).to_contain_text('Chưa có vòng kín')
    expect(record).to_be_disabled()
    flip()
    drag('source', 'sourceN')
    assert stored()['runs'][0]['state']['connections']['source'] == 'sourceN'
    flip()
    expect(status).to_have_attribute('data-level','danger')
    expect(record).to_be_disabled()
    assert stored()['runs'][0]['state']['closed']
    flip()
    connections = {'source':'ammeterP','ammeter':'resistorP','return':'sourceN','voltageP':'resistorP','voltageN':'resistorN'}
    for lead, terminal in connections.items():
        drag(lead, terminal)
        assert stored()['runs'][0]['state']['connections'][lead] == terminal, (width, lead, terminal)
    flip()
    expect(webgl).to_have_attribute('aria-pressed','true')
    expect(record).to_be_enabled()
    if touch: expect(page.locator('.practice-screen-value').filter(has_text='0,600 A')).to_be_visible()
    record.click()
    assert stored()['runs'][0]['readings'][0]['values'] == {'voltage':6,'current':.6,'resistance':10}
    flip()
    page.locator('[data-ohm-setting=supplyV]').fill('9')
    page.locator('[data-ohm-setting=supplyV]').press('Tab')
    flip()
    expect(record).to_be_enabled()
    if touch: expect(page.locator('.practice-screen-value').filter(has_text='0,900 A')).to_be_visible()
    record.click()
    assert stored()['runs'][0]['readings'][1]['values'] == {'voltage':9,'current':.9,'resistance':10}
    if touch:
        shown = page.locator('.practice-screen-label:visible .practice-screen-value').filter(has_text='A').first
        expect(shown).to_be_visible()
        labels=page.locator('.practice-screen-label:visible')
        expect(labels).to_have_count(4)
        assert labels.evaluate_all('els=>els.every(el=>el.scrollHeight<=el.clientHeight+1&&el.scrollWidth<=el.clientWidth+1)')
        if screenshots:
            screenshots.mkdir(exist_ok=True,parents=True)
            page.locator('.practice-three-stage').screenshot(path=screenshots/f'ohm-{width}.png')
        assert shown.evaluate('node=>node.offsetWidth>0&&parseFloat(getComputedStyle(node).fontSize)>=13')
    page.reload(wait_until='commit')
    expect(webgl).to_have_attribute('aria-pressed','true',timeout=24000)
    expect(canvas).to_be_visible(timeout=24000)
    expect(page.locator('#practiceRows tr')).to_have_count(2)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    with page.expect_download() as saved:
        page.locator('[data-practice-action=legacy-inquiry]').press('Enter')
    assert Path(saved.value.path()).read_text(encoding='utf-8')==original
    assert page.evaluate("localStorage.getItem('quanh-inquiry-v72:ohm')")==original
    assert not errors, errors
    print('PASS Ohm 3D', width, 'simulated touch' if touch else 'mouse', 'search, open circuit, short, five leads, 6/9 V and reload', flush=True)
    context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    parser.add_argument('--width', type=int, choices=(1440,390,320))
    parser.add_argument('--angle', default='swiftshader')
    parser.add_argument('--screenshots',type=Path)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, headless=True,
                                             args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        for width in (args.width,) if args.width else (1440,390,320):
            touch = width < 600
            check(browser, args.url, width, touch, args.screenshots)
        browser.close()
