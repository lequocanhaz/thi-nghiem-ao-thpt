#!/usr/bin/env python3
"""Exercise the primary 3D hydrostatics benches and their shared notebooks."""
import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


DIAGRAMS = {
    'pressure':'[data-pressure-stage]',
    'buoyancy':'.buoyancy-stage',
    'hydraulic_press':'[data-press-stage]',
    'communicating':'[data-vessels-stage]',
}


class Bench:
    def __init__(self,browser,base,lab,width):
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
        self.diagram = self.shell.locator(DIAGRAMS[lab])
        self.cdp = self.context.new_cdp_session(self.page) if self.touch else None
        self.wait_3d()
        expect(self.shell.locator('#labSelect')).to_have_value(lab)

    def wait_3d(self):
        expect(self.canvas).to_be_visible(timeout=65000)
        expect(self.shell.locator('[data-practice-view="3d"]')).to_have_attribute('aria-pressed','true')
        expect(self.diagram).to_be_hidden()
        assert self.canvas.evaluate("canvas => !!canvas.getContext('webgl2')")

    def control(self,selector):
        control = self.shell.locator(selector)
        expect(control).to_be_visible()
        return control

    def state(self):
        return self.session()['runs'][0]['state']

    def session(self):
        return self.page.evaluate(
            "(lab) => JSON.parse(localStorage.getItem('quanh-practice-'+lab+'-v1'))",self.lab)

    def point(self,name):
        self.canvas.scroll_into_view_if_needed()
        point = self.canvas.evaluate("""async (canvas, name) => {
            const asset = performance.getEntriesByType('resource')
                .find(entry => new URL(entry.name).pathname.endsWith('/l3/practice-three.js'));
            const {projectPracticeInstrument} = await import(asset.name);
            const tool = projectPracticeInstrument(canvas,name);
            return tool && {x:tool.x,y:tool.y};
        }""",name)
        assert point and self.canvas.evaluate("(canvas,p) => document.elementFromPoint(p.x,p.y) === canvas",point),(
            name,point,self.width,self.lab)
        return point

    def tap(self,name):
        point = self.point(name)
        pointer = self.page.touchscreen.tap if self.touch else self.page.mouse.click
        pointer(point['x'],point['y'])

    def drag(self,name,destination):
        start = self.point(name)
        end = self.point(destination)
        # The probe and piston are held on a vertical rail.
        end['x'] = start['x']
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

    def save(self,count,action=None):
        if action:
            self.tap(action)
        expect(self.record).to_be_enabled()
        self.record.press('Enter')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        return self.session()['runs'][0]['readings'][-1]['values']

    def verify(self,count,csv_column):
        stored = self.session()
        self.shell.locator('[data-practice-view="2d"]').press('Enter')
        expect(self.diagram).to_be_visible()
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


def pressure(b):
    b.tap('pressure:read')
    expect(b.status).to_contain_text('Đặt bể')
    b.tap('pressure:tank')
    assert b.state()['vessel'],b.state()
    b.tap('pressure:probe:fit')
    assert b.state()['probe'],b.state()
    b.tap('pressure:pour')
    assert b.state()['filled'],b.state()
    b.tap('pressure:zero')
    expect(b.status).to_contain_text('đúng mặt thoáng')
    expect(b.record).to_be_disabled()
    b.drag('pressure:probe','pressure:surface')
    assert abs(b.state()['depthTicks']) <= 3,b.state()
    keys = b.control('.pressure-spatial-keys [data-pressure-probe]')
    keys.press('Home')
    keys.press('PageDown')
    b.tap('pressure:zero')
    surface = b.save(1,'pressure:read')
    assert surface['gaugeKPa']==0 and surface['pressureKPa']==101.3,surface
    keys.press('End')
    keys.press('ArrowDown')
    deep = b.save(2,'pressure:read')
    assert deep['depthM']==5 and deep['gaugeKPa']==49.05 and deep['pressureKPa']==150.35,deep
    keys.press('Home')
    b.tap('pressure:read')
    expect(b.status).to_contain_text('trên mặt thoáng')
    expect(b.record).to_be_disabled()
    keys.press('End')
    assert b.save(3,'pressure:read')==deep
    b.verify(3,'gaugeKPa (kPa)')


def buoyancy(b):
    b.tap('buoyancy:sample:dense')
    expect(b.status).to_contain_text('Lắp lực kế')
    b.tap('buoyancy:gauge')
    assert b.state()['scaleMounted'],b.state()
    b.tap('buoyancy:zero')
    b.tap('buoyancy:sample:dense')
    b.tap('buoyancy:bath:water')
    assert b.state()['liquid']=='water' and b.state()['sample']=='dense',b.state()
    expect(b.record).to_be_disabled()
    b.tap('buoyancy:reference')
    dry = b.save(1)
    assert dry['airN']==1.77 and dry['buoyancyN']==0,dry
    b.drag('buoyancy:hook','buoyancy:half')
    assert 25 <= b.state()['positionMm'] <= 53,b.state()
    keys = b.control('.buoyancy-spatial-keys [data-buoyancy-handle]')
    keys.press('Home')
    for _ in range(8):
        keys.press('Shift+ArrowDown')
    keys.press('ArrowDown')
    half = b.save(2)
    assert half['displacedCm3']==50 and half['buoyancyN']==.49,half
    keys.press('End')
    deep = b.save(3)
    assert deep['displacedCm3']==100 and deep['buoyancyN']==.99,deep
    b.tap('buoyancy:bath:brine')
    expect(b.status).to_contain_text('Nâng mẫu')
    assert b.state()['liquid']=='water'
    keys.press('Home')
    b.tap('buoyancy:sample:remove')
    b.tap('buoyancy:sample:light')
    b.tap('buoyancy:bath:brine')
    b.tap('buoyancy:reference')
    keys.press('End')
    expect(b.record).to_be_disabled()
    expect(b.shell.locator('[data-buoyancy-status]')).to_contain_text('Dây chùng')
    keys.press('Home')
    dry_light = b.save(4)
    assert dry_light['airN']==.93 and dry_light['densityKgM3']==1200,dry_light
    b.verify(4,'buoyancyN (N)')


def hydraulic_press(b):
    b.tap('press:fill')
    expect(b.status).to_contain_text('Lắp cả hai')
    b.tap('press:input')
    b.tap('press:output')
    assert b.state()['input'] and b.state()['output'],b.state()
    b.tap('press:fill')
    assert b.state()['filled'],b.state()
    b.drag('press:handle','press:half')
    expect(b.status).to_contain_text('Mở van')
    assert b.state()['stroke']==0
    b.tap('press:valve')
    b.drag('press:handle','press:half')
    assert 33 <= b.state()['stroke'] <= 55,b.state()
    b.tap('press:read')
    expect(b.status).to_contain_text('Lắp cảm biến')
    b.tap('press:gauge')
    assert b.state()['gauge']
    keys = b.control('.press-spatial-keys [data-press-stroke]')
    keys.press('End')
    keys.press('ArrowDown')
    reading = b.save(1,'press:read')
    assert reading['inputStrokeMm']==90 and reading['outputStrokeMm']==6,reading
    assert reading['outputForceN']==150 and reading['pressureKPa']==50,reading
    b.tap('press:release')
    assert b.state()['stroke']==0
    expect(b.record).to_be_disabled()
    keys.press('End')
    assert b.save(2,'press:read')==reading
    b.verify(2,'outputForceN (N)')


def communicating(b):
    b.tap('vessels:read')
    expect(b.status).to_contain_text('Đặt bình')
    b.tap('vessels:fit')
    b.tap('vessels:pour:left')
    b.tap('vessels:valve')
    expect(b.status).to_contain_text('cả hai')
    b.tap('vessels:pour:right')
    b.tap('vessels:ruler:fit')
    assert b.state()['rightFilled'] and b.state()['ruler'],b.state()
    b.tap('vessels:valve')
    expect(b.shell.locator('.vessels-feedback')).to_have_attribute('data-condition','zero',timeout=4000)
    b.tap('vessels:read')
    expect(b.status).to_contain_text('vạch 0')
    b.drag('vessels:ruler','vessels:datum')
    assert abs(b.state()['zeroCm'])<=3,b.state()
    keys = b.control('.vessels-spatial-keys [data-vessels-ruler]')
    keys.press('Home')
    expect(keys).to_have_attribute('aria-valuenow','-10')
    keys.press('PageUp')
    keys.press('PageUp')
    first = b.save(1,'vessels:read')
    assert (first['leftHeightM'],first['rightHeightM'],first['gaugeLeftKPa'],first['gaugeRightKPa'])==(
        .5,.4,3.924,3.924),first
    b.tap('vessels:reset')
    expect(b.record).to_be_disabled()
    field = b.control('[data-vessels-setting=density2]')
    field.fill('1600')
    field.press('Tab')
    for tool in ('pour:left','pour:right','ruler:fit','valve'):
        b.tap('vessels:'+tool)
    keys.press('Home')
    keys.press('PageUp')
    keys.press('PageUp')
    expect(b.shell.locator('.vessels-feedback')).to_have_attribute('data-condition','ready',timeout=4000)
    second = b.save(2,'vessels:read')
    assert (second['leftHeightM'],second['rightHeightM'],second['gaugeLeftKPa'],second['gaugeRightKPa'])==(
        .6,.3,4.7088,4.7088),second
    b.verify(2,'leftHeightM (m)')


if __name__=='__main__':
    tests = {fn.__name__:fn for fn in (pressure,buoyancy,hydraulic_press,communicating)}
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--lab',choices=tuple(tests))
    parser.add_argument('--width',type=int)
    parser.add_argument('--angle',default='swiftshader',choices=('d3d11','swiftshader'))
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium,args=[
            '--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            for lab in (args.lab,) if args.lab else tuple(tests):
                for width in (args.width,) if args.width else (1280,390,320):
                    bench = Bench(browser,args.url,lab,width)
                    try:
                        tests[lab](bench)
                        print(f'PASS {lab} 3D {width}px: instruments, drag, keys, notebook, export and reload',flush=True)
                    finally:
                        bench.close()
        finally:
            browser.close()
