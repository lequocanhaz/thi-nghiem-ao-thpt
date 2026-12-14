#!/usr/bin/env python3
"""Open the first library card and test the U-ramp on Chrome and emulated touch."""
import argparse
import csv
import io
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


SIZES = {1366: (768, 'vi-VN'), 320: (568, 'vi-VN'), 390: (844, 'en-US')}
KEY = 'quanh-practice-energy-v1'
PLAY = '[data-skate-play]'
SEEK = '[data-skate-seek]'
MARK = '[data-skate-mark="{}"]'
FIELD = '[data-skate-field="{}"]'
STAT = '[data-skate-stat="{}"]'
FLAT_POSITION = """rider => {
    const box = rider.ownerSVGElement.getBoundingClientRect();
    const contact = new DOMPoint(0,0).matrixTransform(rider.getScreenCTM());
    return (contact.x - box.left) / box.width;
}"""
PROJECT = """async canvas => {
    // Read the hit points from the exact mounted module. All input below
    // still goes through Chrome's mouse or touch dispatch.
    const renderer = performance.getEntriesByType('resource')
        .find(e => new URL(e.name).pathname.endsWith('/l3/practice-three.js'));
    const {projectPracticeInstrument} = await import(renderer.name);
    return ['rider','3'].map(name => {
        const {x,y} = projectPracticeInstrument(canvas, 'energy:' + name);
        const target = document.elementFromPoint(x,y);
        if (target !== canvas && !(name === '3' && target?.closest('[data-skate-mark="3"]')))
            throw Error(name + ' is obscured');
        return {x,y};
    });
}"""


def travel_time(progress, height):
    # Independent midpoint integral of ds/v on the elliptical rail.
    # sin(theta) = sin(phi)^2 removes the endpoint singularity at rest.
    def half(p):
        a = math.asin(math.sqrt(math.sin(math.pi * p)))
        step = a / 4096
        total = 0
        for i in range(4096):
            s = math.sin((i + .5) * step)**2
            total += math.sqrt((1 + 3*s*s) / (1 + s))
        return math.sqrt(2 * height / 9.81) * step * total

    return half(progress) if progress <= .5 else 2*half(.5) - half(1-progress)


def reference(progress, mass=40, release=5):
    h = release * (1 - math.sin(math.pi * progress))
    speed = math.sqrt(2 * 9.81 * (release - h))
    return dict(massKg=mass, releaseM=release, heightM=h, timeS=travel_time(progress, release),
                speedMs=speed, kineticJ=mass * speed**2 / 2,
                potentialJ=mass * 9.81 * h, totalJ=mass * 9.81 * release)


def legacy_session():
    # Sampled on the v123 drop tower. Retain the original gate setting on export.
    state = dict(fitted=dict(mass=True, latch=True), markerSet=dict(releaseM=True, gateM=True),
                 settings=dict(massKg=1, releaseM=10, gateM=4), phase='sampled')
    row = dict(recordedAt='2026-12-13T17:51:17.725Z', state=state,
               values=dict(heightM=4, kineticJ=58.86, potentialJ=39.24, totalJ=98.1,
                           timeS=1.106, speedMs=10.85, releaseM=10, massKg=1))
    notes = dict(prediction='E = mgh₀', analysis='', conclusion='98,1 J')
    return dict(schema='quanh.practice.v1', labId='energy',
                runs=[dict(state=state, notes=notes, events=[], readings=[row])])


class Bench:
    def __init__(self, browser, args, width):
        height, lang = SIZES[width]
        self.lang, self.touch = lang, width < 600
        self.prefix = args.out / f'energy-{width}'
        self.url = args.url.rstrip('/') + '/index.html'
        self.errors = []
        self.page = p = browser.new_page(viewport={'width': width, 'height': height},
                                         locale=lang, has_touch=self.touch, is_mobile=self.touch,
                                         accept_downloads=True)
        p.on('pageerror', lambda error: self.errors.append(str(error)))
        p.add_init_script(f"localStorage.setItem('quanh.locale.v1','{lang}');"
                          "performance.setResourceTimingBufferSize(5000)")
        self.canvas = p.locator('[data-practice-canvas]')
        self.record = p.locator('[data-practice-action=record]')
        self.rows = p.locator('#practiceRows tr')

    def screenshot(self, stage):
        self.page.screenshot(path=f'{self.prefix}-{stage}.png')

    def press(self, selector):
        button = self.page.locator(selector)
        if self.touch:
            button.tap()
        else:
            button.click()

    def run(self):
        return self.page.evaluate("key => JSON.parse(localStorage.getItem(key)).runs.at(-1)", KEY)

    def open(self, old=None):
        p = self.page
        p.goto(self.url + '#library', wait_until='domcontentloaded', timeout=60000)
        first = '#cards a[href^="#lab/"]'
        expect(p.locator(first).first).to_have_attribute('href', '#lab/energy', timeout=30000)
        if old:
            p.evaluate("([key,data])=>localStorage.setItem(key,JSON.stringify(data))", [KEY, old])
        self.press(first + ' >> nth=0')
        expect(p).to_have_url(self.url + '#lab/energy')
        expect(self.canvas).to_be_visible(timeout=60000)
        assert p.locator('html').get_attribute('lang').split('-')[0] == self.lang[:2]
        expect(p.locator('#practiceApparatus')).to_have_attribute('data-practice-shown', '3d')
        expect(p.locator('[data-practice-entry],[data-capture],[data-mech-board]')).to_have_count(0)
        expect(p.locator('[data-skate-mark]:visible')).to_have_count(5)
        expect(p.locator(PLAY)).to_be_enabled()
        expect(p.locator(PLAY)).to_be_in_viewport(ratio=.95)
        expect(p.locator(PLAY)).to_contain_text('Trượt' if self.lang == 'vi-VN' else 'Ride')
        assert self.canvas.evaluate("c=>Boolean(c.getContext('webgl2'))")
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        if old:
            return
        expect(self.record).to_be_disabled()
        expect(self.rows).to_have_count(0)
        self.screenshot('start')
        scroll = p.evaluate('scrollY')
        field = p.locator(FIELD.format('massKg'))
        field.fill('101')
        field.press('Tab')
        expect(field).to_have_value('40')
        expect(self.record).to_be_disabled()
        p.evaluate("top=>scrollTo({top,behavior:'instant'})", scroll)

    def playback(self):
        p = self.page
        expect(p.locator('[data-practice-pause]')).to_be_hidden()
        live, seek = p.locator('.practice-live-reading'), p.locator(SEEK)
        potential = p.locator(STAT.format('potentialJ'))
        self.press(PLAY)
        expect(live).to_be_visible()
        expect(self.record).to_be_disabled()
        p.wait_for_function("()=>Number(document.querySelector('[data-skate-seek]').value)>65",
                            timeout=12000)
        self.press(PLAY)
        expect(p.locator(PLAY)).to_have_attribute('aria-pressed', 'false')
        expect(self.record).to_be_enabled()
        frozen = seek.input_value(), potential.get_attribute('data-value'), live.text_content()
        assert 0 < int(frozen[0]) < 1000 and 0 < float(frozen[1]) < 1962, frozen
        self.screenshot('paused')
        p.wait_for_timeout(350)
        assert frozen == (seek.input_value(), potential.get_attribute('data-value'), live.text_content())
        saved = self.run()
        assert 0 < saved['state']['progress'] < 1 and not saved['readings']
        expected = reference(saved['state']['progress'])
        assert abs(expected['potentialJ'] - float(frozen[1])) < .000501
        assert 'm/s' in frozen[2] and ' s' in frozen[2]
        p.locator('[data-practice-speed]').select_option('1')
        self.press(PLAY)
        # A single ride reaches the opposite lip and reverses without a click.
        p.wait_for_function("()=>+document.querySelector('[data-skate-seek]').value>965", timeout=10000)
        p.wait_for_function("()=>+document.querySelector('[data-skate-seek]').value<750", timeout=6000)
        assert 350 < int(seek.input_value()) <= 750, 'right lip teleported to left'
        expect(self.record).to_be_disabled()
        expect(p.locator(PLAY)).to_have_attribute('aria-pressed', 'false', timeout=7000)
        expect(seek).to_have_value('0')
        expect(self.record).to_be_enabled()
        assert not self.run()['readings']

    def loop(self):
        p = self.page
        loop = p.locator('[data-practice-loop]')
        seek = p.locator(SEEK)
        field = p.locator(FIELD.format('releaseM'))
        field.fill('0.5')
        field.press('Tab')
        leg_ms = 1000 * travel_time(1, .5)
        self.press('[data-practice-loop]')
        expect(loop).to_have_attribute('aria-pressed', 'true')
        self.press(PLAY)
        # Observe three successive turns via the UI, including the junction
        # between two round trips. Do not rely on a private replay flag.
        trace = seek.evaluate("""(slider, ms) => new Promise(resolve => {
            const samples = [], start = performance.now();
            function tick() {
                const elapsed = performance.now() - start;
                samples.push([elapsed, Number(slider.value)]);
                if (elapsed >= ms) resolve(samples);
                else requestAnimationFrame(tick);
            }
            tick();
        })""", 3.25 * leg_ms)
        turns = []
        for stamp, x in trace:
            distance_to_next_lip = x if len(turns) % 2 else 1000 - x
            if distance_to_next_lip < 30:
                turns.append(stamp)
        assert len(turns) >= 3, ('missing right, left, right reversals', turns)
        assert abs(turns[2] - turns[0] - 2*leg_ms) < 350, ('delay between rides', turns)
        assert max(abs(x-y) for (_, x), (_, y) in zip(trace, trace[1:])) < 500, 'jump during loop'
        expect(self.record).to_be_disabled()
        self.press('[data-practice-loop]')
        expect(loop).to_have_attribute('aria-pressed', 'false')
        expect(p.locator(PLAY)).to_have_attribute('aria-pressed', 'false', timeout=6000)
        expect(seek).to_have_value('0')
        expect(self.record).to_be_enabled()
        assert not self.run()['readings']
        field.fill('5')
        field.press('Tab')

    def drag(self, points):
        p = self.page
        if self.touch:
            cdp = p.context.new_cdp_session(p)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': points[:1]})
            for start, end in zip(points, points[1:]):
                for i in range(1, 9):
                    xy = {k: start[k] + (end[k] - start[k]) * i / 8 for k in ('x', 'y')}
                    cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [xy]})
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            cdp.detach()
            # Chromium suppresses synthetic clicks immediately after a fling.
            # Finish the CDP gesture before Playwright sends the next tap.
            p.wait_for_timeout(420)
        else:
            p.mouse.move(**points[0])
            p.mouse.down()
            for point in points[1:]:
                p.mouse.move(**point, steps=8)
            p.mouse.up()

    def scrub(self):
        self.press(MARK.format(1))
        self.canvas.scroll_into_view_if_needed()
        self.drag(self.canvas.evaluate(PROJECT))
        seek = self.page.locator(SEEK)
        expect(seek).to_have_value('500')
        assert self.run()['state']['progress'] == .5
        seek.scroll_into_view_if_needed()
        box = seek.bounding_box()
        self.drag([dict(x=box['x'] + f * box['width'], y=box['y'] + box['height']/2)
                   for f in (.5, .75)])
        progress = self.run()['state']['progress']
        assert .7 < progress < .81, progress
        assert abs(int(seek.input_value()) / 1000 - progress) < .001
        expect(self.rows).to_have_count(0)

    def record_mark(self, mark, n, mass=40, release=5, keyboard=False):
        p = self.page
        if keyboard:
            p.locator(MARK.format(mark)).press('Enter')
        else:
            self.press(MARK.format(mark))
        progress = (mark-1)/4
        expect(p.locator(SEEK)).to_have_value(str(int(progress*1000)))
        expect(self.record).to_be_enabled()
        expect(self.rows).to_have_count(n - 1)
        expected = reference(progress, mass, release)
        for key in ('potentialJ', 'kineticJ', 'totalJ'):
            stat = p.locator(STAT.format(key))
            expect(stat).to_be_visible()
            assert abs(float(stat.get_attribute('data-value')) - expected[key]) <= .000501, (key, mark)
        if n == 3:
            self.canvas.scroll_into_view_if_needed()
            self.screenshot('bottom')
        self.press('[data-practice-action=record]')
        expect(self.rows).to_have_count(n)
        row = self.run()['readings'][-1]
        assert row['state']['progress'] == progress
        assert row['values'].keys() == expected.keys()
        for key, number in expected.items():
            assert abs(row['values'][key] - number) <= .000501, (key, number, row)

    def measure(self):
        p = self.page
        for mark in range(1, 6):
            self.record_mark(mark, mark)
        snapshot = self.run()
        self.press('[data-practice-view="2d"]')
        expect(p.locator('#practiceApparatus')).to_have_attribute('data-practice-shown', '2d')
        expect(p.locator('[data-skate-board]')).to_be_visible()
        figure = p.locator('[data-skate-figure]')
        assert figure.evaluate(FLAT_POSITION) > .75, '2D did not restore mark 5'
        graph = p.locator('canvas.practice-flat-plot')
        expect(graph).to_be_visible()
        previous = graph.evaluate('c => c.toDataURL()')
        p.locator('[data-skate-board]').scroll_into_view_if_needed()
        self.screenshot('flat')
        expect(p.locator(SEEK)).to_have_value('1000')
        expect(self.rows).to_have_count(5)
        assert self.run() == snapshot
        p.locator(SEEK).press('Home')
        expect(p.locator(SEEK)).to_have_value('0')
        assert figure.evaluate(FLAT_POSITION) < .25
        assert graph.evaluate('c => c.toDataURL()') != previous, 'plot cursor did not move'
        track = p.locator('[data-skate-board] svg')
        track.scroll_into_view_if_needed()
        box = track.bounding_box()
        self.drag([dict(x=box['x'] + u*box['width'], y=box['y'] + v*box['height'])
                   for u, v in ((.17, .24), (.31, .57), (.5, .745))])
        expect(p.locator(SEEK)).to_have_value('500')
        assert self.run()['state']['progress'] == .5
        expect(self.rows).to_have_count(5)
        self.press('[data-practice-graph]')
        expect(graph).to_be_hidden()
        self.press('[data-practice-graph]')
        expect(graph).to_be_visible()
        self.record_mark(3, 6, keyboard=True)
        snapshot = self.run()
        assert snapshot['readings'][2]['values'] == snapshot['readings'][5]['values']
        self.press('[data-practice-view="3d"]')
        expect(self.canvas).to_be_visible(timeout=30000)
        expect(p.locator(SEEK)).to_have_value('500')
        assert self.run() == snapshot
        for n, mass, release in ((7, .01, .1), (8, 100, 20)):
            for key, value in [('massKg', mass), ('releaseM', release)]:
                field = p.locator(FIELD.format(key))
                field.fill(str(value))
                field.press('Tab')
                assert self.run()['state']['settings'][key] == value
                expect(self.record).to_be_disabled()
            self.record_mark(3, n, mass, release)

    def return_reading(self):
        # Start at the right lip with the upper limits from measure().
        p = self.page
        seek = p.locator(SEEK)
        self.press(MARK.format(5))
        self.press(PLAY)
        expect(self.record).to_be_disabled()
        assert int(seek.input_value()) > 800, 'mark 5 restarted on the left'
        p.wait_for_function("()=>+document.querySelector('[data-skate-seek]').value<800", timeout=8000)
        self.press(PLAY)
        expect(self.record).to_be_enabled()
        progress = self.run()['state']['progress']
        assert .3 < progress < .81, progress
        expected = reference(progress, 100, 20)
        expected['timeS'] = 2 * travel_time(1, 20) - expected['timeS']
        for key in ('potentialJ', 'kineticJ', 'totalJ'):
            displayed = float(p.locator(STAT.format(key)).get_attribute('data-value'))
            assert abs(displayed - expected[key]) <= .000501, (key, displayed, expected)
        self.press('[data-practice-action=record]')
        expect(self.rows).to_have_count(9)
        saved = self.run()['readings'][-1]
        for key, value in expected.items():
            assert abs(saved['values'][key] - value) <= .000501, (key, value, saved)
        self.press('[data-practice-view="2d"]')
        figure = p.locator('[data-skate-figure]')
        expect(figure).to_be_visible()
        x = .5 - .425 * math.cos(math.pi * progress)
        assert abs(figure.evaluate(FLAT_POSITION) - x) < .01, '2D lost the return position'
        self.press('[data-practice-view="3d"]')
        expect(self.canvas).to_be_visible(timeout=30000)
        assert self.run()['readings'][-1] == saved
        self.screenshot('return')

    def download(self, kind):
        with self.page.expect_download() as export:
            self.press(f'[data-practice-action={kind}]')
        return export.value.path().read_text(encoding='utf-8-sig')

    def persistence(self):
        p = self.page
        for key, text in [('prediction', 'E = mgh₀'), ('conclusion', 'K + U = 1962 J')]:
            field = p.locator(f'[data-practice-note={key}]')
            self.press(f'details:has([data-practice-note={key}]) > summary')
            field.fill(text)
            field.press('Tab')
            p.wait_for_function("""([storage,key,text])=>
                JSON.parse(localStorage.getItem(storage)).runs.at(-1).notes[key]===text""",
                arg=[KEY, key, text])
        snapshot = self.run()
        paused = p.locator(SEEK).input_value()
        p.reload(wait_until='domcontentloaded')
        expect(self.canvas).to_be_visible(timeout=60000)
        expect(self.rows).to_have_count(9)
        expect(p.locator(SEEK)).to_have_value(paused)
        expect(p.locator('#practicePrediction')).to_have_value(snapshot['notes']['prediction'])
        expect(p.locator('#practiceConclusion')).to_have_value(snapshot['notes']['conclusion'])
        assert self.run() == snapshot
        self.press('#practiceGraph > summary')
        p.locator('#practiceAxisY').select_option('totalJ')
        expect(p.locator('#practicePlot svg circle')).to_have_count(9)
        p.locator('#practicePlot').scroll_into_view_if_needed()
        self.screenshot('plot')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert json.loads(self.download('json'))['runs'] == [snapshot]
        header, *rows = csv.reader(io.StringIO(self.download('csv')))
        keys = [column.split(' ')[0] for column in header[3:]]
        assert len(rows) == 9 and set(keys) == set(snapshot['readings'][0]['values'])
        for row, saved in zip(rows, snapshot['readings']):
            assert row[:3] == ['energy', '1', saved['recordedAt']]
            assert dict(zip(keys, map(float, row[3:]))) == saved['values']
        # Restoring position alone is insufficient: continuing must go left.
        self.press(PLAY)
        p.wait_for_function("x=>Math.abs(+document.querySelector('[data-skate-seek]').value-x)>45",
                            arg=int(paused), timeout=6000)
        assert int(p.locator(SEEK).input_value()) < int(paused), 'reload reversed the return direction'
        self.press(PLAY)
        assert self.run()['readings'] == snapshot['readings']


def check(browser, args, width, old=None):
    bench = Bench(browser, args, width)
    try:
        bench.open(old)
        if old:
            expect(bench.rows).to_have_count(1)
            bench.record_mark(3, 2)
            bench.page.reload(wait_until='domcontentloaded')
            expect(bench.rows).to_have_count(2, timeout=30000)
            restored = json.loads(bench.download('json'))['runs'][0]
            assert restored['state']['previousDrop'] == old['runs'][0]['state']
            assert restored['readings'][0] == old['runs'][0]['readings'][0]
            assert restored['notes'] == old['runs'][0]['notes']
            print('PASS v123 drop tower reading and notes retained alongside a U-ramp reading', flush=True)
        else:
            bench.playback()
            bench.loop()
            bench.scrub()
            bench.measure()
            bench.return_reading()
            bench.persistence()
            print(f'PASS energy {width} {SIZES[width][1]}: reverse, loop, resume return, drag rider and slider, '
                  '5 marks, repeat, range limits, 2D/3D, notes, reload, plot, CSV/JSON', flush=True)
        assert not bench.errors, bench.errors
    except Exception:
        bench.screenshot('error')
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
            if 1366 in args.widths:
                check(browser, args, 1366, legacy_session())
        finally:
            browser.close()
