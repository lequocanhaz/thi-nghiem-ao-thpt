#!/usr/bin/env python3
"""Test the primary oscillator lesson in Chromium, including emulated touch."""
import argparse
import base64
import csv
import io
import json
import math
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


SIZES = {1366: (768, 'vi-VN'), 320: (568, 'vi-VN'), 390: (844, 'en-US'),
         3840: (2160, 'vi-VN')}
KEY = 'quanh-practice-oscillation-v1'
PHASE = '[data-osc-phase]'
ANGLE = '[data-phase-angle]'
BOARD = '[data-osc-board]'
TRACE = '[data-phase-trace="{}"]'
VALUES = '[data-osc-values] [data-value="{}"]'
RECORD = '[data-practice-action=record]'


class Bench:
    def __init__(self, browser, args, width):
        self.width = width
        self.height, self.lang = SIZES[width]
        self.touch = width < 600
        self.errors = []
        self.prefix = args.out / f'oscillation-{width}'
        self.url = args.url.rstrip('/') + '/index.html#lab/oscillation'
        self.page = p = browser.new_page(
            viewport={'width': width, 'height': self.height}, device_scale_factor=1,
            locale=self.lang, has_touch=self.touch, is_mobile=self.touch,
            accept_downloads=True)
        p.add_init_script(f"localStorage.setItem('quanh.locale.v1','{self.lang}');")
        p.on('pageerror', lambda error: self.errors.append(str(error)))
        self.canvas = p.locator('[data-practice-canvas]')
        self.board = p.locator(BOARD)
        self.seek = p.locator(PHASE)
        self.rows = p.locator('#practiceRows tr')
        self.record = p.locator(RECORD)

    def press(self, selector):
        button = self.page.locator(selector)
        if self.touch:
            button.tap()
        else:
            button.click()

    def run(self):
        return self.page.evaluate("k=>JSON.parse(localStorage.getItem(k)).runs.at(-1)", KEY)

    def shot(self, name):
        self.page.screenshot(path=f'{self.prefix}-{name}.png')

    def layout(self):
        assert self.page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        # The phase controls and number labels must fit their allotted width.
        cropped = self.page.locator(','.join([ANGLE, '[data-phase-trace]',
                    '[data-osc-values] [data-value]'])).evaluate_all("""nodes => nodes
            .filter(n=>n.clientWidth && n.scrollWidth>n.clientWidth+2)
            .map(n=>[n.outerHTML.slice(0,180),n.clientWidth,n.scrollWidth])""")
        assert not cropped, cropped
        box = self.board.bounding_box()
        assert box['x'] >= -1 and box['x'] + box['width'] <= self.width + 1, box

    def ready(self):
        p = self.page
        expect(self.board).to_be_visible(timeout=60000)
        expect(self.canvas).to_be_visible(timeout=30000)
        expect(p.locator('#practiceApparatus')).to_have_attribute('data-practice-shown', '3d')
        expect(p.locator('[data-practice-entry], [data-capture]')).to_have_count(0)
        assert p.locator('html').get_attribute('lang').split('-')[0] == self.lang[:2]
        p.wait_for_function("""()=> {
            const c=document.querySelector('[data-practice-canvas]');
            const gl=c?.getContext('webgl2');
            return gl && !gl.isContextLost() && gl.drawingBufferWidth>300;
        }""")
        self.layout()

    def check_phase(self, turn, label, amplitude=8):
        expect(self.seek).to_have_value(str(round(3600 * turn)))
        expect(self.page.locator(ANGLE)).to_contain_text(label)
        assert '°' not in self.board.text_content()
        omega = math.sqrt(10 / .5)
        theta = math.tau * turn
        x = amplitude * math.sin(theta)
        for key, expected in zip('xva', [x, amplitude * omega * math.cos(theta), -omega**2 * x]):
            readout = self.page.locator(VALUES.format(key))
            expect(readout).to_be_visible()
            raw = readout.text_content().replace('−', '-').replace(',', '.')
            number = float(re.search(r'[+-]?\d+(?:\.\d+)?', raw).group())
            assert abs(number - expected) < .011, (key, raw, expected, turn)

    def blue_span(self):
        # Inspect the pixels sent to the screen. A ±1 axis alone cannot prove
        # that the normalized displacement curve uses the full plotting area.
        plot = self.canvas
        if self.touch:
            plot = self.board.locator('canvas:not([data-practice-canvas]):visible')
            expect(plot).to_have_count(1)
        png = base64.b64encode(plot.screenshot()).decode()
        return self.page.evaluate("""async ([png,mobile]) => {
            const img = new Image();
            img.src = 'data:image/png;base64,' + png;
            await img.decode();
            const {width:w,height:h} = img;
            const canvas = document.createElement('canvas');
            canvas.width=w; canvas.height=h;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img,0,0);
            // Exclude the paper header, numbers, period and roller.
            // Same 4.082-unit band on the paper. The classroom adds
            // headroom above it, with equilibrium 6.62 units from the top.
            const [left,top,width,height] = mobile
                ? [.19,.01,.74,.85] : [(11.7-7.416)/23.4,(6.62-2.041)/11.85,6.798/23.4,4.082/11.85];
            const {data, width:stride} = ctx.getImageData(w*left,h*top,w*width,h*height);
            let min=h, max=0;
            for(let i=0;i<data.length;i+=4){
                if(data[i+2]-data[i]>105 && data[i+2]-data[i+1]>65 && data[i+2]>150){
                    const y=Math.floor(i/(4*stride));
                    min=Math.min(min,y); max=Math.max(max,y);
                }
            }
            return (max-min)/(height*h);
        }""", [png, self.touch])

    def compare(self):
        self.page.goto(self.url, wait_until='domcontentloaded', timeout=60000)
        self.ready()
        expect(self.record).to_be_disabled()
        expect(self.rows).to_have_count(0)
        expect(self.board).to_have_attribute('data-normalized', 'false')
        self.check_phase(.25, 'π/2')
        self.shot('start')
        if self.width == 3840:
            self.press('[data-practice-options]')
            self.page.locator('[data-practice-quality]').select_option('4k')
            self.press('[data-practice-options]')
            self.page.wait_for_function("()=>document.querySelector('[data-practice-canvas]').width>=3840")
        self.seek.fill('450')
        self.check_phase(.125, 'π/4')
        for key, other, normalized in [('v', False, True), ('a', True, True),
                                      ('v', True, True), ('a', False, False)]:
            target = self.page.locator(TRACE.format(key))
            before = target.get_attribute('aria-pressed')
            self.press(TRACE.format(key))
            expect(target).to_have_attribute('aria-pressed', str(before == 'false').lower())
            expect(self.page.locator(TRACE.format('a' if key == 'v' else 'v'))).to_have_attribute(
                'aria-pressed', str(other).lower())
            expect(self.board).to_have_attribute('data-normalized', str(normalized).lower())
            self.check_phase(.125, 'π/4')
            self.layout()
            if key == 'a' and other:
                for name, phase in zip('xva', ('π/4', '3π/4', '5π/4')):
                    angle = self.board.locator(f'[data-angle="{name}"]')
                    expect(angle).to_be_visible()
                    expect(angle).to_have_text(phase)
                self.board.evaluate("n=>n.scrollIntoView({block:'center',behavior:'instant'})")
                self.shot('compare')
                full = self.blue_span()
                assert full > .78, full
        tenth = '0,628' if self.lang == 'vi-VN' else '0.628'
        for tick, label in [(300, 'π/6'), (360, tenth), (600, 'π/3'), (1800, 'π'), (2700, '3π/2')]:
            self.seek.fill(str(tick))
            self.check_phase(tick / 3600, label)
        self.seek.press('End')
        self.check_phase(1, '2π')
        self.seek.press('Home')
        self.check_phase(0, '0')
        expect(self.record).to_be_disabled()

    def drag_dial(self):
        # Drag M on the actual projection, independent of any scene test hooks.
        self.canvas.evaluate("n=>n.scrollIntoView({block:'center',behavior:'instant'})")
        rect = self.canvas.bounding_box()
        span = 12 if self.touch else 23.4
        scale = rect['width'] / span
        cx = rect['x'] + rect['width']/2 + scale * (5.48 - (4.92 if self.touch else 0))
        cy = rect['y'] + (6.62 + .023) * scale
        points = [dict(x=cx + 1.504 * scale * math.cos(i*math.pi/16),
                       y=cy - 1.504 * scale * math.sin(i*math.pi/16)) for i in range(9)]
        if self.touch:
            cdp = self.page.context.new_cdp_session(self.page)
            try:
                for i, point in enumerate(points):
                    cdp.send('Input.dispatchTouchEvent', {
                        'type': 'touchStart' if not i else 'touchMove', 'touchPoints': [point]})
                cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            finally:
                cdp.detach()
        else:
            mouse = self.page.mouse
            mouse.move(**points[0])
            mouse.down()
            for point in points[1:]:
                mouse.move(**point)
            mouse.up()
        self.check_phase(.25, 'π/2')

    def trace_controls(self):
        # One tap after a dial drag must toggle exactly once. A swipe beginning
        # on the same control should still scroll the document, without a toggle.
        for key in ('v', 'a'):
            target = self.page.locator(TRACE.format(key))
            for expected in ('true', 'false'):
                if self.touch:
                    target.tap()
                else:
                    target.press('Space' if expected == 'true' else 'Enter')
                expect(target).to_have_attribute('aria-pressed', expected)
                expect(self.board).to_have_attribute('data-normalized', expected)
        if not self.touch:
            return
        target.evaluate("b => b.scrollIntoView({block:'center',behavior:'instant'})")
        old_y = self.page.evaluate('scrollY')
        box = target.bounding_box()
        cdp = self.page.context.new_cdp_session(self.page)
        try:
            for dy in (0, 12, 38, 62, 90):
                point = {'x':box['x']+box['width']/2, 'y':box['y']+box['height']/2-dy}
                cdp.send('Input.dispatchTouchEvent', {
                    'type':'touchMove' if dy else 'touchStart', 'touchPoints':[point]})
                self.page.wait_for_timeout(25)
            self.page.wait_for_timeout(120)
            cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd', 'touchPoints':[]})
        finally:
            cdp.detach()
        self.page.wait_for_function('y => scrollY > y + 12', arg=old_y, timeout=3000)
        expect(target).to_have_attribute('aria-pressed', 'false')
        expect(self.board).to_have_attribute('data-normalized', 'false')

    def trial(self, index, pull):
        p = self.page
        if index == 1:
            p.locator('[data-osc-pull]').fill('0')
            expect(self.seek).to_be_disabled()
            expect(self.board).to_have_attribute('data-normalized', 'false')
            expect(self.record).to_be_disabled()
        p.locator('[data-osc-pull]').fill(str(pull))
        expect(self.record).to_be_disabled()
        if pull == 2:
            original = self.blue_span()
            self.press(TRACE.format('v'))
            expect(self.board).to_have_attribute('data-normalized', 'true')
            expanded = self.blue_span()
            assert .08 < original < .33 and expanded > .78, (original, expanded)
            self.press(TRACE.format('v'))
            expect(self.board).to_have_attribute('data-normalized', 'false')
            self.trace_controls()
        # Slow playback prevents scrolling the controls into view from completing
        # a cycle between genuine start and stop taps on small emulated phones.
        speed = p.locator('[data-practice-speed]')
        speed.select_option('0.125')
        self.press('[data-osc-release]')
        self.press('[data-osc-start]')
        expect(self.seek).to_be_disabled()
        self.press('[data-osc-stop]')
        expect(self.record).to_be_disabled()
        assert self.run()['state']['startS'] is not None
        assert self.run()['state']['result'] is None
        self.press('[data-practice-pause]')
        expect(self.seek).to_be_disabled()
        expect(p.locator('[data-osc-pull]')).to_be_disabled()
        expect(p.locator('[data-osc-release]')).to_be_hidden()
        assert self.run()['state']['startS'] is not None
        self.press('[data-practice-pause]')
        speed.select_option('1')
        p.wait_for_function("()=>Number(document.querySelector('[data-osc-cycles]').textContent)>=1",
                            timeout=15000)
        self.press('[data-osc-stop]')
        expect(self.record).to_be_enabled()
        if p.locator('[data-osc-pause]').is_visible() and p.locator('[data-osc-release]').is_hidden():
            self.press('[data-osc-pause]')
        expect(self.rows).to_have_count(index-1)
        self.press(RECORD)
        expect(self.rows).to_have_count(index)
        row = self.run()['readings'][-1]
        measured = row['values']
        assert measured['cycles'] >= 1 and measured['massKg'] == .5 and measured['stiffnessNPerM'] == 10
        assert math.isclose(measured['amplitudeCm'], abs(pull)), row
        exact = math.tau * math.sqrt(.5/10)
        count = measured['cycles']
        assert abs(measured['durationS'] - count * exact) <= .005001, row
        assert math.isclose(measured['meanPeriodS'], measured['durationS']/count)

    def export(self, kind):
        with self.page.expect_download() as download:
            self.press(f'[data-practice-action={kind}]')
        return download.value.path().read_text(encoding='utf-8-sig')

    def persistence(self):
        p = self.page
        saved = self.run()
        frozen_phase = self.seek.input_value()
        p.locator('[data-practice-view="2d"]').press('Enter')
        expect(p.locator('#practiceApparatus')).to_have_attribute('data-practice-shown', '2d')
        expect(p.locator('[data-osc-rail]')).to_be_visible()
        expect(self.rows).to_have_count(len(saved['readings']))
        assert self.run() == saved
        self.press('[data-practice-view="3d"]')
        self.ready()
        assert self.run() == saved
        p.reload(wait_until='domcontentloaded')
        self.ready()
        expect(self.rows).to_have_count(len(saved['readings']))
        expect(p.locator('[data-practice-action=backup]')).to_be_hidden()
        assert self.run() == saved
        expect(self.seek).to_have_value(frozen_phase)
        assert json.loads(self.export('json'))['runs'] == [saved]
        header, *rows = csv.reader(io.StringIO(self.export('csv')))
        assert len(rows) == len(saved['readings'])
        keys = [cell.split(' ')[0] for cell in header[3:]]
        for row, original in zip(rows, saved['readings']):
            assert row[:3] == ['oscillation', '1', original['recordedAt']]
            assert dict(zip(keys, map(float, row[3:]))) == original['values']


def check(browser, args, width):
    bench = Bench(browser, args, width)
    try:
        bench.compare()
        bench.drag_dial()
        bench.trial(1, 2)
        bench.trial(2, -10)
        bench.persistence()
        assert not bench.errors, bench.errors
        print(f'PASS oscillation {width} {bench.lang}: WebGL2, radians, normalization, '
              'dial drag, early stop blocked, repeat, 2D/3D, reload and CSV/JSON', flush=True)
    except Exception:
        bench.shot('error')
        print(width, bench.errors, flush=True)
        raise
    finally:
        bench.page.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--url', default='http://127.0.0.1:4196')
    parser.add_argument('--chromium', required=True)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--widths', nargs='+', type=int, choices=SIZES, default=list(SIZES))
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chromium, args=['--use-angle=d3d11'])
        try:
            for width in args.widths:
                check(browser, args, width)
        finally:
            browser.close()
