#!/usr/bin/env python3
"""Measure with interactive fluid equipment in the default 3D lesson view."""
import argparse
import csv
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Bench:
    def __init__(self, browser, base, lab, width):
        self.touch = width < 600
        self.width = width
        self.lab = lab
        self.context = browser.new_context(
            viewport={'width':width,'height':920},has_touch=self.touch,is_mobile=self.touch,
            locale='vi-VN',accept_downloads=True)
        self.page = self.context.new_page()
        self.errors = []
        self.page.on('pageerror',lambda error:self.errors.append(str(error)))
        self.page.goto(base.rstrip('/')+'/index.html#lab/'+lab,wait_until='commit',timeout=60000)
        self.shell = self.page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
        self.canvas = self.shell.locator('[data-practice-canvas]')
        self.record = self.shell.locator('[data-practice-action=record]')
        self.status = self.shell.locator('#practiceStatus')
        self.prefix = 'rise' if lab == 'capillary_rise' else 'pipe'
        self.cdp = self.context.new_cdp_session(self.page) if self.touch else None
        self.wait_3d()
        expect(self.shell.locator('#labSelect')).to_have_value(lab)
        expect(self.record).to_be_disabled()

    def wait_3d(self):
        expect(self.canvas).to_be_visible(timeout=24000)
        assert self.canvas.evaluate("canvas => !!canvas.getContext('webgl2')")
        expect(self.shell.locator('[data-practice-view="3d"]')).to_have_attribute('aria-pressed','true')
        selector = '[data-rise-stage]' if self.prefix == 'rise' else '[data-pipe-stage]'
        expect(self.shell.locator(selector)).to_be_hidden()

    def action(self, name):
        self.shell.locator(f'[data-{self.prefix}-action={name}]').press('Enter')

    def state(self):
        return self.session()['runs'][0]['state']

    def session(self):
        return self.page.evaluate(
            "(lab) => JSON.parse(localStorage.getItem('quanh-practice-'+lab+'-v1'))",self.lab)

    def point(self, name):
        self.canvas.scroll_into_view_if_needed()
        point = self.canvas.evaluate("""async (canvas, name) => {
            const asset = performance.getEntriesByType('resource')
                .find(entry => new URL(entry.name).pathname.endsWith('/l3/practice-three.js'));
            if (!asset) return null;
            const {projectPracticeInstrument} = await import(asset.name);
            const p = projectPracticeInstrument(canvas,name);
            return p && {x:p.x,y:p.y};
        }""", name)
        assert point and self.canvas.evaluate("(canvas,p) => document.elementFromPoint(p.x,p.y) === canvas",point),(
            name,point,self.width,self.lab)
        return point

    def tap(self, name):
        point = self.point(name)
        pointer = self.page.touchscreen.tap if self.touch else self.page.mouse.click
        pointer(point['x'],point['y'])

    def drag(self, name, destination):
        start = self.point(name)
        end = self.point(destination) if isinstance(destination,str) else (
            {'x':start['x']+destination[0],'y':start['y']+destination[1]})
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for step in range(1,13):
                point = {key:start[key]+(end[key]-start[key])*step/12 for key in ('x','y')}
                self.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'],end['y'],steps=12)
            self.page.mouse.up()

    def save(self, count, action):
        self.action(action)
        if action == 'collect':
            expect(self.record).to_be_disabled()
        expect(self.record).to_be_enabled(timeout=4000)
        self.record.press('Enter')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        return self.session()['runs'][0]['readings'][-1]['values']

    def verify(self, count, csv_column):
        stored = self.session()
        self.shell.locator('[data-practice-view="2d"]').press('Enter')
        selector = '[data-rise-stage]' if self.prefix == 'rise' else '[data-pipe-stage]'
        expect(self.shell.locator(selector)).to_be_visible()
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        assert stored == self.session()
        self.shell.locator('[data-practice-view="3d"]').press('Enter')
        self.wait_3d()
        self.page.reload(wait_until='commit',timeout=60000)
        self.wait_3d()
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        assert stored == self.session()
        assert self.page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1')
        with self.page.expect_download() as export:
            self.shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(export.value.path()).read_text(encoding='utf-8')) == stored
        with self.page.expect_download() as export:
            self.shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(export.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            rows = list(csv.reader(stream))
        assert len(rows) == count+1 and csv_column in rows[0]
        assert not self.errors,self.errors

    def close(self):
        if self.cdp:
            self.cdp.detach()
        self.context.close()


def venturi(b):
    b.tap('pump')
    expect(b.status).to_contain_text('Lắp ống')
    b.tap('tube:fit')
    assert b.state()['installed'],b.state()
    b.tap('prime')
    assert b.state()['primed'],b.state()
    b.drag('hose:high','tap:inlet')
    assert b.state()['high'] == 'inlet',b.state()
    b.drag('hose:low','tap:throat')
    assert b.state()['low'] == 'throat',b.state()
    b.tap('zero')
    b.tap('pump')
    reading = b.save(1,'read')
    assert reading['pressureDropKPa'] == 1.5 and reading['throatSpeedMS'] == 2,reading
    source = b.shell.locator('.pipe-spatial-keys [data-pipe-hose=low]')
    expect(source).to_be_visible()
    if source.get_attribute('aria-pressed') != 'true':
        source.press('Enter')
    b.shell.locator('.pipe-spatial-keys [data-pipe-tap=outlet]').press('Enter')
    b.action('read')
    expect(b.status).to_contain_text('Chọn một cửa')
    expect(b.record).to_be_disabled()
    b.drag('hose:high','tap:throat')
    assert b.state()['high'] == 'throat'
    reversed_row = b.save(2,'read')
    assert reversed_row['pressureDropKPa'] == -1.5
    b.verify(2,'pressureDropKPa (kPa)')


def poiseuille(b):
    b.tap('tube:fit')
    assert b.state()['installed'],b.state()
    b.tap('prime')
    assert b.state()['primed'],b.state()
    b.tap('pump')
    b.tap('cup')
    assert b.state()['cup'],b.state()
    b.action('collect')
    expect(b.status).to_contain_text('Dịch cốc')
    b.drag('cup','outlet')
    assert abs(b.state()['position']-54) <= 5,b.state()
    row = b.save(1,'collect')
    assert math.isclose(row['flowUlS'],math.pi*.0003**4*30/(8*.002)*1e9,rel_tol=1e-7),row
    assert math.isclose(row['collectedUl'],row['flowUlS']*2,rel_tol=1e-7)
    cup = b.shell.locator('.pipe-spatial-keys [data-pipe-cup]')
    expect(cup).to_be_visible()
    cup.press('Home')
    expect(b.record).to_be_disabled()
    assert b.state()['position'] == 12
    b.drag('cup','outlet')
    repeated = b.save(2,'collect')
    assert repeated['flowUlS'] == row['flowUlS'] and repeated['collectedUl'] == row['collectedUl']
    b.verify(2,'flowUlS (µL/s)')


def capillary(b):
    b.tap('tube')
    assert b.state()['tube'],b.state()
    b.tap('fill')
    assert b.state()['filled'],b.state()
    b.tap('ruler:fit')
    assert b.state()['ruler'],b.state()
    b.tap('tube')
    expect(b.shell.locator('[data-rise-status]')).to_have_attribute('data-condition','zero',timeout=4000)
    b.action('read')
    expect(b.record).to_be_disabled()
    b.drag('ruler:zero',(0,12))
    assert b.state()['zero'] < 8,b.state()
    zero = b.shell.locator('.rise-spatial-keys [data-rise-handle=zero]')
    expect(zero).to_be_visible()
    zero.press('Home')
    zero.press('PageUp')
    zero.press('PageUp')
    b.drag('ruler:cursor',(0,-24))
    assert b.state()['cursor'] > 0,b.state()
    cursor = b.shell.locator('.rise-spatial-keys [data-rise-handle=cursor]')
    expect(cursor).to_be_visible()
    value = b.state()['cursor']
    for _ in range(abs(value-25)):
        cursor.press('ArrowUp' if value < 25 else 'ArrowDown')
    row = b.save(1,'read')
    assert row['measuredHeightMm'] == 25 and math.isclose(
        row['predictedHeightMm'],2*.072*math.cos(math.pi/6)/(1000*9.81*.0005)*1000,abs_tol=5.1e-6),row
    cursor.press('ArrowUp')
    cursor.press('ArrowDown')
    repeated = b.save(2,'read')
    assert repeated['measuredHeightMm'] == row['measuredHeightMm']
    b.verify(2,'measuredHeightMm (mm)')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int)
    parser.add_argument('--only',choices=('venturi','poiseuille','capillary_rise'))
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium,args=[
            '--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        try:
            for lab,test in [('venturi',venturi),('poiseuille',poiseuille),('capillary_rise',capillary)]:
                if args.only and args.only != lab:
                    continue
                for width in (args.width,) if args.width else (1280,390,320):
                    bench = Bench(browser,args.url,lab,width)
                    try:
                        test(bench)
                        print(f'PASS {lab} {width}px: default interactive WebGL, canvas manipulation, keyboard, reload, exports',
                              flush=True)
                    finally:
                        bench.close()
        finally:
            browser.close()
