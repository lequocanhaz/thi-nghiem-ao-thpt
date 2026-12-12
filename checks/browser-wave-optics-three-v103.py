#!/usr/bin/env python3
"""Check the four primary WebGL wave optics benches in Chromium."""

import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


LABS = ('young', 'diffraction', 'polarization', 'mirror_rotation')


class Bench:
    navigation_wait = 'domcontentloaded'

    def __init__(self, browser, url, lab, width):
        self.lab = lab
        self.touch = width < 600
        self.context = browser.new_context(viewport={'width': width, 'height': 940},
                                           is_mobile=self.touch, has_touch=self.touch,
                                           accept_downloads=True)
        if self.touch:
            self.context.add_init_script("localStorage.setItem('quanh.locale.v1','en-US')")
        self.page = self.context.new_page()
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.cdp = self.context.new_cdp_session(self.page) if self.touch else None
        self.page.goto(f'{url.rstrip("/")}/index.html#lab/{lab}', wait_until=self.navigation_wait)
        self.shell = self.page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
        self.canvas = self.shell.locator('canvas[data-practice-canvas]')
        self.record = self.shell.locator('[data-practice-action=record]')
        self.report = self.shell.locator('#practiceStatus')
        self.wait_for_3d()
        expect(self.record).to_be_disabled()
        assert self.shell.locator('h1').count() == self.shell.locator('#practiceNotebook').count() == 1
        assert not self.shell.locator('a[href*="practice=1"]').count()

    def wait_for_3d(self):
        expect(self.shell.locator('[data-practice-fit]')).to_be_visible(timeout=25000)
        expect(self.canvas).to_be_visible()
        assert self.canvas.evaluate('node => !!node.getContext("webgl2")')
        rect = self.canvas.bounding_box()
        assert rect['width'] >= (260 if self.touch else 530) and rect['height'] >= 260, rect

    def stored(self):
        return self.page.evaluate('''lab => JSON.parse(localStorage.getItem('quanh-practice-'+lab+'-v1'))''', self.lab)

    def state(self):
        return self.stored()['runs'][0]['state']

    def point(self, name):
        point = self.canvas.evaluate('''async (canvas, id) => {
            const renderer = performance.getEntriesByType('resource').find(entry => entry.name.includes('/l3/practice-three.js?'));
            const {projectPracticeInstrument} = await import(renderer.name);
            const point = projectPracticeInstrument(canvas,id);
            return point && {x:point.x,y:point.y};
        }''', name)
        assert point and 0 < point['x'] < self.page.viewport_size['width'] and 0 < point['y'] < 940, (name,point)
        return point

    def prepare(self):
        self.canvas.evaluate("node => node.scrollIntoView({block:'center',behavior:'instant'})")

    def tool(self, name):
        self.prepare()
        p = self.point(name)
        if self.touch:
            self.page.touchscreen.tap(p['x'],p['y'])
        else:
            self.page.mouse.click(p['x'],p['y'])

    def drag(self, name, destination):
        self.prepare()
        start,end = self.point(name),self.point(destination)
        if self.touch:
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for i in range(1,11):
                p={key:start[key]+(end[key]-start[key])*i/10 for key in ('x','y')}
                self.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[p]})
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'],end['y'],steps=10)
            self.page.mouse.up()

    def field(self, selector, num):
        field=self.shell.locator(selector)
        field.fill(str(num))
        field.press('Tab')
        assert float(field.input_value())==num,(selector,num,field.input_value())

    def knob(self, tool, anchor, field, target):
        original=self.state()[field]
        self.drag(tool,anchor)
        actual=self.state()[field]
        assert actual!=original and abs(actual-target)<=3,(tool,original,actual,target)
        kind='detector' if field=='detectorDeg' else 'turn'
        while actual!=target:
            direction=1 if actual<target else -1
            self.angle_step(kind,direction)
            actual+=direction
        assert self.state()[field]==target

    def angle_step(self, kind, direction):
        key='detectorDeg' if kind=='detector' else 'angleDeg'
        before=self.state()[key]
        self.shell.locator(f'[data-optics-step={kind}][data-direction="{direction}"]').press('Enter')
        assert self.state()[key]==before+direction

    def blocked(self, tool):
        self.tool(tool)
        expect(self.report).to_have_attribute('data-error','true')
        expect(self.record).to_be_disabled()

    def save(self, count):
        expect(self.record).to_be_enabled()
        self.record.press('Enter')
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        return self.stored()['runs'][0]['readings'][-1]['values']

    def finish(self, count, key, evidence):
        before=self.stored()
        if evidence:
            self.prepare()
            self.canvas.screenshot(path=str(evidence))
        self.page.reload(wait_until='domcontentloaded')
        self.wait_for_3d()
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        assert self.stored()==before
        self.shell.locator('[data-practice-view="2d"]').press('Enter')
        expect(self.canvas).to_have_count(0)
        expect(self.shell.locator('#practiceRows tr')).to_have_count(count)
        if self.lab in ('young','diffraction'):
            assert float(self.shell.locator('[data-slit-distance-input]').input_value())==before['runs'][0]['state']['distanceCm']/100
        else:
            expect(self.shell.locator('[data-optics-readout=turn]')).to_have_text(str(before['runs'][0]['state']['angleDeg'])+'°')
        assert self.stored()==before
        self.shell.locator('[data-practice-view="3d"]').press('Enter')
        self.wait_for_3d()
        assert self.stored()==before
        with self.page.expect_download() as export:
            self.shell.locator('[data-practice-action=json]').press('Enter')
        assert json.loads(Path(export.value.path()).read_text(encoding='utf-8'))==before
        with self.page.expect_download() as export:
            self.shell.locator('[data-practice-action=csv]').press('Enter')
        with Path(export.value.path()).open(encoding='utf-8-sig',newline='') as stream:
            header,*rows=csv.reader(stream)
        assert key in header and len(rows)==count,(header,len(rows))
        assert not self.errors,self.errors
        assert self.page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')


def slits(bench):
    young=bench.lab=='young'
    bench.blocked('slit-mark')
    bench.tool('slit-plate')
    bench.tool('slit-screen')
    bench.blocked('slit-mark')
    bench.tool('slit-lamp')
    expected=400 if young else 150
    assert (bench.state()['apertureUm'],bench.state()['distanceCm'],bench.state()['lamp'])==(expected,150,True)
    bench.drag('screen-distance','slit-distance-200')
    assert abs(bench.state()['distanceCm']-200)<=10,bench.state()
    bench.field('[data-slit-distance-input]',2)
    bench.drag('screen-probe','slit-probe-right')
    assert abs(bench.state()['probeUm']-(6000 if young else 10000))<=250,bench.state()
    bench.blocked('slit-mark')
    key='spacingMm' if young else 'halfWidthMm'
    for count,distance in enumerate((2,3,3),1):
        if count==2:
            bench.drag('screen-distance','slit-distance-300')
            assert bench.state()['distanceCm']>=290,bench.state()
        bench.field('[data-slit-distance-input]',distance)
        if count==3:
            bench.tool('slit-clear')
        scale=550*distance/expected
        calibrated=int(scale*100+.50000001)/100
        left=0 if young else -calibrated
        bench.field('[data-slit-coordinate]',left)
        bench.tool('slit-mark')
        expect(bench.record).to_be_disabled()
        bench.field('[data-slit-coordinate]',calibrated)
        bench.tool('slit-mark')
        row=bench.save(count)
        assert row[key]==calibrated and row['distanceM']==distance and row['leftMm']==left,row
        if not young:
            assert row['centralWidthMm']==2*calibrated,row
    return count,key+' (mm)'


def polarization(bench):
    bench.blocked('optics-read')
    for part in ('source','piece','receiver'):
        bench.tool('optics-'+part)
    bench.blocked('optics-read')
    bench.tool('optics-power')
    for count,angle,expected in [(1,0,80),(2,45,40),(3,90,0),(4,90,0)]:
        if count in (2,3):
            bench.knob('polarization-angle','polarization-angle-'+str(angle),'angleDeg',angle)
            expect(bench.record).to_be_disabled()
        if count==2:
            bench.angle_step('turn',1)
            bench.angle_step('turn',-1)
        if count==4:
            bench.field('[data-optics-intensity]',100)
        bench.tool('optics-read')
        row=bench.save(count)
        assert row['transmittedWm2']==expected and row['angleDeg']==angle,row
    return count,'transmittedWm2 (W/m²)'


def mirror(bench):
    bench.blocked('optics-read')
    for part in ('source','piece','receiver','power'):
        bench.tool('optics-'+part)
    bench.blocked('optics-read')
    bench.tool('mirror-zero')
    for count,angle,deviation in [(1,0,0),(2,15,30),(3,30,60),(4,30,60)]:
        if count in (2,3):
            bench.knob('mirror-angle','mirror-angle-'+str(angle),'angleDeg',angle)
            bench.blocked('optics-read')
            bench.knob('mirror-detector','mirror-detector-'+str(deviation),'detectorDeg',deviation)
        if count==2:
            bench.angle_step('turn',1)
            bench.blocked('optics-read')
            bench.angle_step('turn',-1)
        if count==4:
            bench.tool('optics-power')
            bench.blocked('optics-read')
            bench.tool('optics-power')
        bench.tool('optics-read')
        assert bench.save(count)=={'mirrorDeg':angle,'deviationDeg':deviation}
    return count,'deviationDeg (°)'


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=LABS)
    parser.add_argument('--evidence',type=Path)
    args=parser.parse_args()
    if args.evidence:
        args.evidence.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--enable-unsafe-swiftshader'])
        try:
            for lab in (args.lab,) if args.lab else LABS:
                for width in (args.width,) if args.width else (1280,390,320):
                    bench=Bench(browser,args.url,lab,width)
                    try:
                        count,key=(slits if lab in ('young','diffraction') else polarization if lab=='polarization' else mirror)(bench)
                        bench.finish(count,key,args.evidence / f'{lab}-{width}.png' if args.evidence else None)
                        print(f'PASS {lab} at {width}px via {"touch" if bench.touch else "mouse"} and keyboard, {count} readings, 2D/3D, reload and exports',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
