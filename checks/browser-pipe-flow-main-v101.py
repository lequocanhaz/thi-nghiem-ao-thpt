#!/usr/bin/env python3
"""Use the Venturi manometer and capillary cup on the original lesson routes."""
import argparse
import csv
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def center(locator):
    box = locator.bounding_box()
    return {'x': box['x'] + box['width']/2, 'y': box['y'] + box['height']/2}


def drag(page, context, source, start, end, touch):
    assert page.evaluate("""({x,y,source}) =>
        !!document.elementFromPoint(x,y)?.closest(source)""", {**start, 'source':source})
    if not touch:
        page.mouse.move(start['x'],start['y'])
        page.mouse.down()
        page.mouse.move(end['x'],end['y'],steps=10)
        page.mouse.up()
        return
    cdp = context.new_cdp_session(page)
    try:
        cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
        for step in range(1,11):
            point = {axis:start[axis]+(end[axis]-start[axis])*step/10 for axis in ('x','y')}
            cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
        cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    finally:
        cdp.detach()


def check(browser, base, lab, width):
    touch = width < 600
    context = browser.new_context(viewport={'width':width,'height':920},has_touch=touch,is_mobile=touch,
                                  locale='vi-VN',accept_downloads=True)
    try:
        page = context.new_page()
        errors = []
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.goto(base.rstrip('/')+'/index.html#lab/'+lab,wait_until='domcontentloaded')
        shell = page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
        stage = shell.locator('[data-pipe-stage]')
        expect(stage).to_be_attached(timeout=22000)
        plan_view = shell.locator('[data-practice-view="2d"]')
        if plan_view.count():
            plan_view.press('Enter')
        expect(stage).to_be_visible(timeout=22000)
        expect(shell.locator('#labSelect')).to_have_value(lab)
        assert shell.locator("[data-practice-entry], a[href*='practice=1'], a[href*='view=model']").count()==0
        record = shell.locator('[data-practice-action=record]')
        status = shell.locator('#practiceStatus')

        def stored():
            return page.evaluate("(id)=>JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))",lab)

        def action(name):
            control = shell.locator(f'[data-pipe-action={name}]')
            if touch:
                control.press('Enter')
            else:
                control.click()

        def setting(name,value):
            field = shell.locator(f'[data-pipe-setting={name}]')
            field.fill(value)
            field.press('Tab')

        def attach(hose,tap):
            lead = shell.locator(f'[data-pipe-hose={hose}]')
            if lead.get_attribute('aria-pressed')!='true':
                lead.press('Enter')
            shell.locator(f'[data-pipe-tap={tap}]').press('Enter')
            expect(lead).to_have_attribute('data-connected',tap)

        def save(count, action_name):
            action(action_name)
            if action_name=='collect':
                expect(record).to_be_disabled()
            expect(record).to_be_enabled(timeout=3500)
            record.press('Enter')
            expect(shell.locator('#practiceRows tr')).to_have_count(count)
            return stored()['runs'][0]['readings'][-1]['values']

        action('power')
        expect(status).to_contain_text('Lắp ống')
        expect(record).to_be_disabled()
        action('fit')
        action('prime')
        if lab=='venturi':
            action('zero')
            expect(status).to_contain_text('Gắn cả hai dây')
            stage.scroll_into_view_if_needed()
            source = '[data-pipe-hose=high]'
            drag(page,context,source,center(shell.locator(source)),center(shell.locator('[data-pipe-tap=inlet]')),touch)
            expect(shell.locator(source)).to_have_attribute('data-connected','inlet')
            attach('low','outlet')
            action('zero')
            action('power')
            action('read')
            expect(status).to_contain_text('Chọn một cửa ở đoạn rộng')
            expect(record).to_be_disabled()
            attach('low','throat')
            first = save(1,'read')
            assert first['inletSpeedMS']==1 and first['throatSpeedMS']==2 and first['pressureDropKPa']==1.5,first
            attach('high','throat')
            attach('low','inlet')
            second = save(2,'read')
            assert second['pressureDropKPa']==-1.5 and second['waterHeadM']==-first['waterHeadM'],second
            setting('speed','2')
            expect(record).to_be_disabled()
            third = save(3,'read')
            assert third['pressureDropKPa']==-6 and third['throatSpeedMS']==4,third
            csv_column = 'pressureDropKPa (kPa)'
        else:
            action('power')
            action('cup')
            action('collect')
            expect(status).to_contain_text('Dịch cốc')
            expect(record).to_be_disabled()
            cup = shell.locator('[data-pipe-cup]')
            stage.scroll_into_view_if_needed()
            point = center(cup)
            box = stage.bounding_box()
            end = {'x':box['x']+box['width']*.54,'y':point['y']}
            drag(page,context,'[data-pipe-cup]',point,end,touch)
            expect(cup).to_have_attribute('aria-valuenow','54')
            first = save(1,'collect')
            flow = math.pi*(.0003**4)*30/(8*.002)*1e9
            assert math.isclose(first['flowUlS'],flow,rel_tol=1e-7),first
            assert math.isclose(first['collectedUl'],2*flow,rel_tol=1e-7),first
            action('collect')
            cup.press('Home')
            assert not stored()['runs'][0]['state']['collecting']
            expect(record).to_be_disabled()
            setting('radius','0.6')
            action('power')
            expect(status).to_contain_text('Mồi đầy ống')
            action('prime')
            action('power')
            for _ in range(8):
                cup.press('PageUp')
            expect(cup).to_have_attribute('aria-valuenow','52')
            second = save(2,'collect')
            assert math.isclose(second['flowUlS']/first['flowUlS'],16,rel_tol=1e-7),second
            setting('length','2')
            action('prime')
            action('power')
            action('collect')
            expect(status).to_contain_text('Dịch cốc')
            for _ in range(3):
                cup.press('PageUp')
            third = save(3,'collect')
            assert math.isclose(third['flowUlS']*2,second['flowUlS'],rel_tol=1e-7),third
            csv_column = 'flowUlS (µL/s)'

        session = stored()
        page.reload(wait_until='domcontentloaded')
        expect(shell.locator('#practiceRows tr')).to_have_count(3,timeout=22000)
        assert session==stored() and not errors,errors
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(exported.value.path()).read_text(encoding='utf-8'))==session
        with page.expect_download() as exported:
            shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(exported.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            rows = list(csv.reader(stream))
        assert len(rows)==4 and csv_column in rows[0],rows
        print(f'PASS {lab} {width}px: direct route, drag and keyboard, three measurements, export and reload',flush=True)
    finally:
        context.close()


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--lab',choices=('venturi','poiseuille'))
    parser.add_argument('--width',type=int)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for lab in (args.lab,) if args.lab else ('venturi','poiseuille'):
                for width in (args.width,) if args.width else (1280,390,320):
                    check(browser,args.url,lab,width)
        finally:
            browser.close()
