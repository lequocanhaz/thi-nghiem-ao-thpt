#!/usr/bin/env python3
"""Exercise both media at the public standing-wave route in isolated Chrome contexts."""
import argparse
import csv
import io
import json
import math
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


SIZES = {1366: (768, 'vi-VN'), 320: (568, 'vi-VN'), 390: (844, 'en-US'),
         3840: (2160, 'vi-VN')}
KEY = 'quanh-practice-standing-v1'
MEDIUM = '[data-sw-medium="{}"]'
MODE = '[data-sw-mode="{}"]'
JACK = '[data-sw-jack="{}"]'
TERMINALS = ('source-red', 'driver-red', 'source-black', 'driver-black')
PROBE = '[data-sw-probe]'
LENGTH = '[data-sw-length]'
READ = '[data-sw-read]'
PLAY = '[data-practice-pause]'
RECORD = '[data-practice-action=record]'
APP = '#practiceApparatus'
AT_REST = re.compile(r'^(?:—|0(?:[,.]0+)?\s*cm)$')
ANTINODE = re.compile(r'^1[,.]20*\s*cm$')


class Bench:
    def __init__(self, browser, args, width):
        self.width = width
        height, self.lang = SIZES[width]
        self.touch = width < 600
        self.errors = []
        self.prefix = args.out / f'standing-{width}'
        self.url = args.url.rstrip('/') + '/index.html#lab/standing'
        self.page = p = browser.new_page(
            viewport={'width': width, 'height': height}, device_scale_factor=1,
            locale=self.lang, is_mobile=self.touch, has_touch=self.touch, accept_downloads=True)
        p.add_init_script(f"localStorage.setItem('quanh.locale.v1','{self.lang}');")
        p.on('pageerror', lambda error: self.errors.append(str(error)))
        # WebGL shader compilation failures commonly appear only in the console.
        p.on('console', lambda msg: self.errors.append(msg.text)
             if msg.type == 'error' and re.search(r'shader|webgl', msg.text, re.I) else None)
        self.canvas = p.locator('[data-practice-canvas]')
        self.rows = p.locator('#practiceRows tr')
        self.record = p.locator(RECORD)
        self.saved = []

    def press(self, selector):
        control = self.page.locator(selector)
        if self.touch:
            control.tap()
        else:
            control.click()

    def run(self):
        return self.page.evaluate("k=>JSON.parse(localStorage.getItem(k)).runs.at(-1)", KEY)

    def layout(self):
        p = self.page
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        cropped = p.locator('[data-sw-medium],[data-sw-mode],[data-sw-read],[data-sw-jack]').evaluate_all("""
            buttons => buttons.filter(b=>b.clientWidth && b.scrollWidth>b.clientWidth+2)
               .map(b=>b.outerHTML.slice(0,180))""")
        assert not cropped, cropped
        box = self.canvas.bounding_box()
        assert box['x'] >= -1 and box['x'] + box['width'] <= self.width + 1, box

    def ready(self):
        p = self.page
        expect(self.canvas).to_be_visible(timeout=60000)
        expect(p.locator(APP)).to_have_attribute('data-practice-shown', '3d')
        expect(p.locator('[data-practice-entry], [data-capture]')).to_have_count(0)
        p.wait_for_function("""()=> {
            const gl=document.querySelector('[data-practice-canvas]')?.getContext('webgl2');
            return gl && !gl.isContextLost() && gl.drawingBufferHeight>100;
        }""")
        assert p.locator('html').get_attribute('lang').split('-')[0] == self.lang[:2]
        self.layout()

    def selected(self, medium):
        for key in ('string', 'spring'):
            control = self.page.locator(MEDIUM.format(key))
            expect(control).to_be_visible()
            expect(control).to_have_attribute('aria-pressed', str(key == medium).lower())

    def photo(self, name):
        self.canvas.evaluate("n=>n.scrollIntoView({block:'center',behavior:'instant'})")
        self.page.mouse.move(0, 0)
        self.page.screenshot(path=f'{self.prefix}-{name}.png')

    def project(self, names):
        # Use the same module instance as the current page (its WeakMap owns
        # the live object projections). All inputs below are real pointer events.
        self.canvas.evaluate("c=>c.scrollIntoView({block:'center',behavior:'instant'})")
        return self.canvas.evaluate("""async (c, names) => {
            const url = performance.getEntriesByType('resource').find(
                e => new URL(e.name).pathname.endsWith('/l3/practice-three.js')).name;
            const {practiceInstrumentIds, projectPracticeInstrument} = await import(url);
            await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
            const ids = practiceInstrumentIds(c), points = {};
            for (const name of names) {
                if (!ids.includes(name)) throw Error('Missing 3D control ' + name + ': ' + ids);
                const {x, y} = projectPracticeInstrument(c, name);
                if (document.elementFromPoint(x, y) !== c) throw Error('Covered 3D control ' + name);
                points[name] = {x, y};
            }
            return points;
        }""", list(names))

    def drag(self, start, end):
        if not self.touch:
            mouse = self.page.mouse
            mouse.move(**start)
            mouse.down()
            mouse.move(**end, steps=8)
            mouse.up()
            return
        cdp = self.page.context.new_cdp_session(self.page)
        try:
            for i in range(7):
                point = {k: start[k] + (end[k]-start[k])*i/6 for k in ('x', 'y')}
                cdp.send('Input.dispatchTouchEvent', {
                    'type': 'touchMove' if i else 'touchStart', 'touchPoints': [point]})
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        finally:
            cdp.detach()

    def pair(self, source, driver, drag=False):
        if self.width == 1366:
            points = self.project(TERMINALS)
            if drag:
                self.drag(points[source], points[driver])
            else:
                self.page.mouse.click(**points[source])
                self.page.mouse.click(**points[driver])
        else:
            self.press(JACK.format(source))
            self.press(JACK.format(driver))

    def at_rest(self):
        expect(self.page.locator('[data-sw-u]')).to_have_text(AT_REST)
        expect(self.page.locator('[data-sw-amp]')).to_have_text(AT_REST)
        expect(self.page.locator('[data-sw-rate]')).to_be_hidden()

    def check_wires(self, red, black):
        run = self.run()
        s = run['state']
        assert (s['red'], s['black']) == (red, black), (s, run['events'][-1:])
        assert not s['running'] and not s['read'], s
        self.at_rest()
        expect(self.record).to_be_disabled()
        assert run['readings'] == self.saved

    def wire(self):
        for terminal in TERMINALS:
            expect(self.page.locator(JACK.format(terminal))).to_be_visible()
        # Both missing and only one lead must block power.
        if self.page.locator(PLAY).is_enabled():
            self.press(PLAY)
            self.check_wires(False, False)
        self.pair('source-red', 'driver-black')
        self.check_wires(False, False)
        event = self.run()['events'][-1]
        assert event['type'] == 'wire' and not event['accepted'], event
        self.pair('source-red', 'driver-red', drag=True)
        self.check_wires(True, False)
        if self.page.locator(PLAY).is_enabled():
            self.press(PLAY)
            self.check_wires(True, False)
        self.pair('source-black', 'driver-black')
        self.check_wires(True, True)

    def reconnect(self):
        # Disconnect under power with a previous reading still selected.
        # The existing notebook must survive, but the live reading is stale.
        self.press(JACK.format('driver-black'))
        self.check_wires(True, False)
        for key in ('source-black', 'driver-black'):
            if self.touch:
                self.press(JACK.format(key))
            else:
                self.page.locator(JACK.format(key)).press('Enter')
        self.check_wires(True, True)
        self.press(PLAY)
        assert self.run()['state']['running']
        expect(self.record).to_be_disabled()

    def rotated_controls(self):
        p = self.page
        initial = self.run()['state']

        def gesture(name, dx=0, dy=0):
            point = self.project([name])[name]
            if dx or dy:
                self.drag(point, dict(x=point['x']+dx, y=point['y']+dy))
            elif self.touch:
                p.touchscreen.tap(**point)
            else:
                p.mouse.click(**point)
            return self.run()['state']

        orbit = '[data-practice-orbit]'
        before = self.project(['sw-plot'])['sw-plot']
        self.press(orbit)
        self.canvas.evaluate("c=>c.scrollIntoView({block:'center',behavior:'instant'})")
        box = self.canvas.bounding_box()
        x = box['x'] + .55 * box['width']
        y = box['y'] + .41 * box['height']
        self.drag(dict(x=x, y=y), dict(x=x+(11 if self.touch else 19), y=y+5))
        self.press(orbit)
        after = self.project(['sw-plot'])['sw-plot']
        assert math.hypot(after['x']-before['x'], after['y']-before['y']) > 1

        # Clicking the centre of the orange ring must not select the scale
        # behind it, even when the spring moves away from the rest position.
        assert gesture('sw-probe')['probeX'] == initial['probeX']
        assert gesture('sw-power')['running']
        self.press(PLAY)
        assert self.run()['state']['running']  # pausing motion leaves power on
        expect(p.locator('[data-sw-amp]')).to_have_text(ANTINODE)
        assert gesture('sw-probe')['probeX'] == initial['probeX']
        # A display-speed change and the two travelling components must
        # never advance a paused trial or overwrite any recorded values.
        paused = self.run()
        u = p.locator('[data-sw-u]').inner_text()
        speed = p.locator('[data-practice-speed]')
        factor = 100 if initial['medium'] == 'string' else 12
        for option in ['1', '0.5']:
            speed.select_option(option)
            expect(p.locator('[data-sw-rate]')).to_contain_text(f'{int(factor / float(option))}×')
        self.press('[data-practice-graph]')
        expect(p.locator('[data-practice-graph]')).to_have_attribute('aria-pressed', 'false')
        self.press('[data-sw-components]')
        expect(p.locator('[data-sw-components]')).to_be_checked()
        expect(p.locator('[data-practice-graph]')).to_have_attribute('aria-pressed', 'true')
        self.photo(initial['medium'] + '-components')
        self.press('[data-sw-components]')
        expect(p.locator('[data-sw-u]')).to_have_text(u)
        assert self.run() == paused
        self.press(READ)
        expect(self.record).to_be_enabled()
        gesture('sw-power')
        self.check_wires(True, True)  # the physical switch invalidates the reading
        tuned = gesture('sw-knob', 17 if self.touch else 24, -3)
        assert (50 if initial['medium'] == 'string' else 12) < tuned['frequency'] <= 1000
        self.press(MODE.format(initial['mode']))
        assert 'frequency' not in self.run()['state']
        assert gesture('sw-probe', 0, 26 if self.touch else 43)['probeX'] > initial['probeX']+30
        assert abs(gesture('sw-ruler')['probeX']-500) < 12
        assert gesture('sw-ruler', 0, -36 if self.touch else -52)['probeX'] < 450
        centre = gesture('sw-plot')['probeX']
        assert 431 <= centre <= 503
        assert gesture('sw-plot', 31 if self.touch else 55)['probeX'] > centre+45
        assert not self.errors, self.errors
        self.press('[data-practice-fit]')
        self.press(MODE.format(initial['mode']))
        p.locator(PROBE).fill(str(initial['probeX']))
        assert self.run()['state'] == initial

    def diagram_controls(self):
        self.press('[data-practice-view="2d"]')
        expect(self.canvas).to_have_count(0)
        guide = self.page.locator('.sw-guide')
        guide.evaluate("c=>c.scrollIntoView({block:'center',behavior:'instant'})")
        box = guide.bounding_box()

        def point(x, y):
            return dict(x=box['x'] + x*box['width']/540, y=box['y'] + y*box['height']/778)

        tap = self.page.touchscreen.tap if self.touch else self.page.mouse.click
        # The first antinode is one eighth of the spring length from the top.
        # At rest the probe must be on that coordinate, not displaced.
        self.check_wires(False, False)
        tap(**point(266, 158))
        expect(self.page.locator(PROBE)).to_have_value('125')
        self.drag(point(98, 655), point(244, 603))
        self.check_wires(True, False)
        tap(**point(183, 655))
        tap(**point(288, 603))
        self.check_wires(True, True)
        tap(**point(76, 702))
        expect(self.page.locator('[data-sw-amp]')).to_have_text(ANTINODE)
        self.press(PLAY)
        assert self.run()['state']['running']
        guide.evaluate("c=>c.scrollIntoView({block:'center',behavior:'instant'})")
        box = guide.bounding_box()
        # Tap the actual displaced ring, not a fixed pixel from a prior phase.
        u = self.page.locator('[data-sw-u]').inner_text().replace(',', '.').replace('−', '-')
        displacement = float(u.split()[0])
        tap(**point(266, 158.26 + displacement * 19.2 * math.cos(math.radians(8))))
        expect(self.page.locator(PROBE)).to_have_value('125')
        # The nearest node at n = 3 is exactly L/3, not 333/1000 L.
        self.press(MODE.format(3))
        chart = self.page.locator('.sw-graph canvas')
        chart.evaluate("c=>c.scrollIntoView({block:'center',behavior:'instant'})")
        rect = chart.bounding_box()
        tap(rect['x'] + 188/480 * rect['width'], rect['y'] + rect['height']/2)
        assert self.run()['state']['probeX'] == 1000*(1/3)
        expect(self.page.locator('[data-sw-amp]')).to_have_text('0 cm')
        self.press(MODE.format(4))
        self.page.locator(PROBE).fill('125')
        guide.evaluate("c=>c.scrollIntoView({block:'center',behavior:'instant'})")
        box = guide.bounding_box()
        tap(**point(244, 603))
        self.check_wires(False, True)
        tap(**point(183, 655))
        self.check_wires(False, False)
        self.press('[data-practice-view="3d"]')
        self.ready()

    def preview(self, medium, probe):
        self.selected(medium)
        self.at_rest()
        expect(self.page.locator(PROBE)).to_have_value(str(probe))
        expect(self.page.locator(LENGTH)).to_have_value('100')
        expect(self.record).to_be_disabled()
        self.layout()
        if medium == 'spring' and self.width in (1366, 390):
            self.diagram_controls()
        self.wire()
        self.photo(medium)
        if self.width in (1366, 390):
            self.rotated_controls()
        # Read before power-on must be blocked, either by a disabled control
        # or by rejecting the attempted measurement without changing the notebook.
        if self.page.locator(READ).is_enabled():
            self.press(READ)
        expect(self.record).to_be_disabled()
        expect(self.rows).to_have_count(len(self.saved))
        self.press(PLAY)
        assert self.run()['state']['running']
        expect(self.page.locator('[data-sw-amp]')).to_have_text(ANTINODE)
        if self.width == 1366:
            # Compare two powered frames. The power LED alone must not pass.
            first = self.canvas.screenshot()
            start = self.project(['sw-probe'])['sw-probe']
            axis = 'x' if medium == 'string' else 'y'
            for _ in range(30):
                point = self.project(['sw-probe'])['sw-probe']
                if abs(point[axis] - start[axis]) > 3:
                    break
            else:
                raise AssertionError(('stationary 3D probe', medium, start, point))
            assert self.canvas.screenshot() != first, ('static waveform', medium)
        expect(self.record).to_be_disabled()

    def measure(self, medium, mode, probe, length_cm=100):
        expected_count = len(self.saved)
        expect(self.rows).to_have_count(expected_count)
        self.press(READ)
        expect(self.record).to_be_enabled()
        expect(self.rows).to_have_count(expected_count)
        self.press(RECORD)
        expect(self.rows).to_have_count(expected_count + 1)
        records = self.run()['readings']
        assert records[:-1] == self.saved
        row = records[-1]
        state = row['state']
        assert state['medium'] == medium and state['read'] and state['running'], state
        assert state['red'] and state['black'], state
        assert (state['mode'], state['probeX'], state['length']) == (mode, probe, length_cm), state
        # Independent fixed-end solution in SI, amplitude in centimetres.
        speed = 50 if medium == 'string' else 6
        length = length_cm / 100
        position = length * probe / 1000
        wavelength = 2 * length / mode
        expected = dict(position=position, amplitude=1.2 * abs(math.sin(math.tau * position / wavelength)),
                        frequency=speed / wavelength, wavelength=wavelength, nodes=mode + 1,
                        antinodes=mode, length=length, mode=mode, speed=speed)
        values = row['values']
        for key, value in expected.items():
            assert math.isclose(values[key], value, abs_tol=5.1e-8), (medium, key, values[key], value)
        self.saved.append(row)
        return values

    def exercise(self, medium, mode, probe):
        p = self.page
        self.preview(medium, probe)
        first = self.measure(medium, mode, probe)
        self.reconnect()
        # Take a reading at a node, then repeat the original antinode reading.
        p.locator(PROBE).fill('500')
        expect(self.record).to_be_disabled()
        node = self.measure(medium, mode, 500)
        assert node['amplitude'] == 0
        p.locator(PROBE).fill(str(probe))
        expect(self.record).to_be_disabled()
        assert self.measure(medium, mode, probe) == first
        # Highest mode, both length limits, both fixed endpoints.
        self.press(MODE.format(6))
        expect(self.record).to_be_disabled()
        short = medium == 'string'
        p.locator(LENGTH).press('Home' if short else 'End')
        p.locator(PROBE).press('End' if short else 'Home')
        expect(self.record).to_be_disabled()
        self.measure(medium, 6, 1000 if short else 0, 50 if short else 200)
        slider, hz = p.locator('[data-sw-frequency]'), p.locator('[data-sw-hz]')
        slider.press('Home')
        expect(hz).to_have_value('1')
        expect(self.record).to_be_disabled()
        hz.fill('997')
        hz.press('Enter')
        assert self.run()['state']['frequency'] == 997
        expect(slider).to_have_value('997')
        self.press(MODE.format(6))
        assert 'frequency' not in self.run()['state']
        expect(hz).to_have_value('300' if short else '9')
        slider.press('End')
        expect(hz).to_have_value('1000')
        expect(p.locator('.sw-metrics strong').first).to_have_text('1000 Hz' if self.lang == 'en-US' else '1.000 Hz')
        # A manual drive retains Hz as the length changes. The spring's
        # driven end need not be a node, even though the top is always fixed.
        p.locator(LENGTH).fill('100')
        assert self.run()['state']['frequency'] == 1000
        expect(p.locator('.sw-metrics strong').last).to_have_text('41 · 40' if short else '334 · 333')
        self.layout()
        p.locator(LENGTH).fill('50' if short else '200')
        self.press(READ)
        self.press(RECORD)
        row = self.run()['readings'][-1]
        assert row['state']['frequency'] == row['values']['frequency'] == 1000
        assert row['values']['wavelength'] == (.05 if short else .006)
        assert row['values']['nodes'] == (21 if short else 667)
        self.saved.append(row)
        expect(self.rows).to_have_count(len(self.saved))
        self.layout()

    def export(self, kind):
        with self.page.expect_download() as download:
            self.press(f'[data-practice-action={kind}]')
        return download.value.path().read_text(encoding='utf-8-sig')

    def persistence(self):
        p = self.page
        saved = self.run()
        assert saved['readings'] == self.saved
        p.locator('[data-practice-view="2d"]').press('Enter')
        expect(p.locator(APP)).to_have_attribute('data-practice-shown', '2d')
        expect(self.canvas).to_have_count(0)
        self.selected('spring')
        for terminal in TERMINALS:
            expect(p.locator(JACK.format(terminal))).to_be_visible()
        expect(self.rows).to_have_count(len(self.saved))
        assert self.run() == saved
        self.press('[data-practice-view="3d"]')
        self.ready()
        assert self.run() == saved
        p.reload(wait_until='domcontentloaded')
        self.ready()
        self.selected('spring')
        expect(p.locator('[data-practice-action=backup]')).to_be_hidden()
        expect(self.rows).to_have_count(len(self.saved))
        expect(p.locator(LENGTH)).to_have_value('200')
        expect(p.locator(PROBE)).to_have_value('0')
        assert self.run() == saved
        expect(p.locator('[data-sw-hz]')).to_have_value('1000')
        self.photo('reload')
        assert json.loads(self.export('json'))['runs'] == [saved]
        header, *rows = csv.reader(io.StringIO(self.export('csv')))
        keys = [cell.split(' ')[0] for cell in header[3:]]
        assert len(rows) == len(self.saved)
        for row, original in zip(rows, self.saved):
            assert row[:3] == ['standing', '1', original['recordedAt']]
            assert len(row) == len(header)
            assert dict(zip(keys, map(float, row[3:]))) == original['values']

    def resize_trial(self):
        # Folding the table must not start a new experiment or discard a wire.
        saved = self.run()
        for width in (390, 1366):
            old = self.canvas.element_handle()
            self.page.set_viewport_size({'width': width, 'height': SIZES[width][0]})
            old.wait_for_element_state('hidden')
            self.ready()
            points = self.project(('sw-plot', 'sw-knob'))
            plot, knob = points['sw-plot'], points['sw-knob']
            if width == 390:
                assert plot['y'] > knob['y'] + 40
            else:
                assert plot['x'] > knob['x'] + 200
            self.selected('spring')
            assert self.run() == saved
            expect(self.rows).to_have_count(len(self.saved))
            self.photo(f'resize-{width}')

    def import_old_trial(self):
        # Import a known v114 eight-column row after the new trial has been exported.
        # This replaces data only in our disposable browser context.
        state = dict(driver=True, part=True, probe=True, running=True, read=True,
                     length=120, mode=2, probeX=250)
        values = dict(position=.3, amplitude=1.2, frequency=1, wavelength=1.2,
                      nodes=3, antinodes=2, length=1.2, mode=2)
        row = dict(state=state, values=values, recordedAt='2026-11-14T05:00:00.000Z')
        notes = dict(prediction='v114', analysis='', conclusion='')
        trial = dict(state=state, readings=[row], notes=notes, events=[])
        document = dict(schema='quanh.practice.v1', labId='standing', runs=[trial])
        self.page.once('dialog', lambda dialog: dialog.accept())
        self.page.locator('#practiceImport').set_input_files({
            'name': 'standing-v114.json', 'mimeType': 'application/json',
            'buffer': json.dumps(document).encode()
        })
        expect(self.rows).to_have_count(1)
        self.ready()
        self.selected('string')
        values['speed'] = 1.2
        assert self.run() == trial
        assert json.loads(self.export('json')) == document

    def check(self):
        self.page.goto(self.url, wait_until='domcontentloaded', timeout=60000)
        self.ready()
        if self.width == 3840:
            self.press('[data-practice-options]')
            self.page.locator('[data-practice-quality]').select_option('4k')
            self.press('[data-practice-options]')
            # 4K follows a 3840 × 2160 pixel budget for non-16:9 WebGL stages.
            self.page.wait_for_function("""()=> {
                const gl=document.querySelector('[data-practice-canvas]').getContext('webgl2');
                return Math.max(gl.drawingBufferWidth,gl.drawingBufferHeight)>=
                   Math.floor(Math.sqrt(3840*2160));
            }""")
        buffer = self.canvas.evaluate('c=>[c.width,c.height]')
        self.exercise('string', 2, 250)
        self.press(MEDIUM.format('spring'))
        self.exercise('spring', 4, 125)
        self.persistence()
        if self.width == 1366:
            self.resize_trial()
            self.import_old_trial()
        assert not self.errors, self.errors
        print(f'PASS standing {self.width} {self.lang}: WebGL2 {buffer}, string and spring, '
              'open circuit, color mismatch, wiring, disconnect and reconnect, '
              'blocked reads, nodes, repeated antinodes, 1–1000 Hz, 2D/3D, reload, CSV/JSON', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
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
                bench = Bench(browser, args, width)
                try:
                    bench.check()
                except Exception:
                    print(width, bench.errors, flush=True)
                    bench.page.screenshot(path=f'{bench.prefix}-error.png')
                    raise
                finally:
                    bench.page.context.close()
        finally:
            browser.close()
