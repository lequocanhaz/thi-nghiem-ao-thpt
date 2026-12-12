#!/usr/bin/env python3
"""Verify the primary wave, free-fall and Hooke benches in Chromium."""

import argparse

from playwright.sync_api import TimeoutError as PlaywrightTimeoutError, expect, sync_playwright


def number(text):
    return float(text.strip().split()[0].replace(',', '.'))


def center(locator):
    box = locator.bounding_box()
    return box['x'] + box['width'] / 2, box['y'] + box['height'] / 2


class Bench:
    def __init__(self, browser, base, lab_id, method, width):
        self.method = method
        touch = method == 'touch'
        self.context = browser.new_context(viewport={'width': width, 'height': 900},
                                           locale='vi-VN', has_touch=touch, is_mobile=touch)
        self.page = self.context.new_page()
        self.touch = self.context.new_cdp_session(self.page) if touch else None
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.goto(f'{base}/#lab/{lab_id}', wait_until='commit')
        self.lab = self.page.locator(f'[data-practice-id="{lab_id}"]')
        expect(self.lab).to_be_visible(timeout=30000)
        self.record = self.lab.locator('[data-practice-action="record"]')
        self.rows = self.lab.locator('#practiceRows tr')

    def element(self, name):
        return self.lab.locator(f'[data-{name}]')

    def activate(self, target):
        if self.method == 'keyboard':
            target.press('Enter')
        elif self.method == 'touch':
            self.tap(target)
        else:
            target.click()

    def tap(self, target):
        target.evaluate('''node => {
            node.scrollIntoView({behavior: 'instant', block: 'center'});
            window.mechanicsTapReceived = false;
            node.addEventListener('click', () => { window.mechanicsTapReceived = true; }, {once: true});
        }''')
        for _ in range(2):
            self.page.wait_for_timeout(350)
            x, y = center(target)
            self.touch_event('touchStart', [{'x': x, 'y': y}])
            self.page.wait_for_timeout(75)
            self.touch_event('touchEnd', [])
            try:
                self.page.wait_for_function('window.mechanicsTapReceived', timeout=400)
                return
            except PlaywrightTimeoutError:
                # Chromium can suppress the click following a CDP drag and scroll.
                # Retap only when no click arrived. The caller still asserts the result.
                pass
        raise AssertionError(f'Chromium delivered no click for {target}')

    def drag(self, stage, source, destination):
        stage.scroll_into_view_if_needed()
        source.scroll_into_view_if_needed()
        x, y = center(source)
        end_x, end_y = destination()
        if self.method == 'mouse':
            self.page.mouse.move(x, y)
            self.page.mouse.down()
            self.page.mouse.move(end_x, end_y, steps=10)
            self.page.mouse.up()
            return
        self.touch_event('touchStart', [{'x': x, 'y': y}])
        for i in range(1, 11):
            point = {'x': x + (end_x - x) * i / 10, 'y': y + (end_y - y) * i / 10}
            self.touch_event('touchMove', [point])
        self.touch_event('touchEnd', [])

    def touch_event(self, phase, points):
        self.touch.send('Input.dispatchTouchEvent', {'type': phase, 'touchPoints': points})

    def svg_point(self, stage, x, y):
        return stage.locator('svg').evaluate('''(svg, [x, y]) => {
            const point = new DOMPoint(x, y).matrixTransform(svg.getScreenCTM());
            return [point.x, point.y];
        }''', [x, y])

    def read_rows(self):
        return [[number(cell) for cell in row.locator('td').all_text_contents()[2:]] for row in self.rows.all()]

    def capture(self, expected):
        count = self.rows.count()
        expect(self.record).to_be_enabled()
        self.activate(self.record)
        expect(self.rows).to_have_count(count + 1)
        assert self.read_rows()[-1] == expected

    def reload(self):
        readings = self.read_rows()
        self.page.reload(wait_until='commit')
        expect(self.rows).to_have_count(len(readings), timeout=30000)
        assert self.read_rows() == readings
        assert self.page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not self.errors, self.errors


def wave(bench):
    rail = bench.element('wave-rail')
    detector = bench.element('wave-detector')
    source = bench.element('wave-emit')
    trace = bench.element('wave-string')
    crests = bench.element('wave-count')
    bench.activate(source)
    expect(detector).to_have_attribute('data-attached', 'false')
    expect(bench.record).to_be_disabled()
    if bench.method == 'keyboard':
        bench.activate(detector)
        detector.press('ArrowRight')
        distance_m = 1.55
    else:
        distance_m = 1.20
        bench.drag(rail, detector, lambda: bench.svg_point(rail, 66 + 528 * distance_m / 3, 99))
    expect(detector).to_have_attribute('data-attached', 'true')
    assert number(bench.element('wave-distance').inner_text()) == distance_m
    before = trace.get_attribute('d')
    crests.evaluate('''node => {
        window.waveChecks = [];
        new MutationObserver(() => waveChecks.push([
            node.textContent, document.querySelector('[data-practice-action="record"]').disabled
        ])).observe(node, {childList: true});
        const trace = document.querySelector('[data-wave-string]');
        window.waveFrames = [];
        new MutationObserver(() => waveFrames.push(trace.getAttribute('d')))
            .observe(trace, {attributes: true, attributeFilter: ['d']});
    }''')
    bench.activate(source)
    expect(crests).to_have_text('2 / 2', timeout=5000)
    assert bench.page.evaluate('waveChecks') == [['1 / 2', True], ['2 / 2', False]]
    assert any(path != before and path.rsplit('L', 1)[-1] == before.rsplit('L', 1)[-1]
               for path in bench.page.evaluate('waveFrames'))
    bench.capture([distance_m, round(distance_m / 1.5, 3), 1.50, .333, .50, .09])
    bench.reload()
    expect(crests).to_have_text('2 / 2')


def freefall(bench):
    stage = bench.element('freefall-tower')
    clamp = bench.element('freefall-clamp')
    load = bench.element('freefall-load')
    release = bench.element('freefall-release')
    plate = bench.element('freefall-plate')
    ball = bench.element('freefall-ball')
    bench.activate(release)
    expect(plate).to_have_attribute('data-impact', 'false')
    expect(bench.record).to_be_disabled()
    expect(bench.lab.locator('#practiceAxisX')).to_have_value('timeSquaredS2')
    expect(bench.lab.locator('#practiceAxisY')).to_have_value('heightM')
    bench.activate(load)
    if bench.method == 'keyboard':
        clamp.press('Home')
        clamp.press('ArrowDown')
        expect(clamp).to_have_attribute('aria-valuenow', '0.2')
        clamp.press('End')
        clamp.press('ArrowUp')
        expect(clamp).to_have_attribute('aria-valuenow', '2')
        height_m, time_s = 2.00, .639
    else:
        def raise_half_meter():
            x, y = center(clamp)
            dy = .5 * 129 * stage.bounding_box()['height'] / 342
            return x, y - dy

        bench.drag(stage, clamp, raise_half_meter)
        expect(clamp).to_have_attribute('aria-valuenow', '1.5')
        height_m, time_s = 1.50, .553
    ball.evaluate('''ball => {
        window.fallFrames = [];
        new MutationObserver(() => fallFrames.push([
            Number(ball.getAttribute('cy')), document.querySelector('[data-practice-action="record"]').disabled
        ])).observe(ball, {attributes: true, attributeFilter: ['cy']});
    }''')
    start_y = float(ball.get_attribute('cy'))
    bench.activate(release)
    expect(plate).to_have_attribute('data-impact', 'true', timeout=4000)
    end_y = float(ball.get_attribute('cy'))
    assert end_y + float(ball.get_attribute('r')) == float(plate.get_attribute('y'))
    assert any(start_y < y < end_y and disabled for y, disabled in bench.page.evaluate('fallFrames'))
    positions = bench.element('freefall-trail').locator('circle').evaluate_all('marks => marks.map(mark => +mark.getAttribute("cy"))')
    gaps = [later - earlier for earlier, later in zip(positions, positions[1:])]
    assert len(gaps) >= 4 and all(a < b for a, b in zip(gaps, gaps[1:]))
    assert number(bench.element('freefall-time').inner_text()) == time_s
    bench.capture([height_m, time_s, round(time_s ** 2, 6)])
    if bench.method == 'keyboard':
        clamp.press('Home')
        expect(bench.record).to_be_disabled()
        bench.activate(load)
        bench.activate(release)
        bench.capture([.20, .202, .040804])
    bench.reload()
    expect(plate).to_have_attribute('data-impact', 'true')


def hooke(bench):
    stage = bench.element('hooke-rig')
    hanger = bench.element('hooke-hook')
    zero = bench.element('hooke-zero')
    install = bench.element('hooke-install')
    status = bench.element('hooke-status')
    reading = bench.element('hooke-reading')
    spring = bench.element('hooke-spring')

    def move_weight(grams, hang):
        weight = bench.lab.locator(f'[data-hooke-weight="{grams}"]')
        if bench.method == 'keyboard':
            bench.activate(weight)
            if hang:
                bench.activate(hanger)
        elif hang:
            bench.drag(stage, weight, lambda: center(hanger))
        else:
            bench.drag(stage, weight, lambda: bench.svg_point(stage, 210, 359))
        expect(weight).to_have_attribute('data-attached', str(hang).lower())

    expect(hanger).to_be_disabled()
    expect(bench.record).to_be_disabled()
    expect(bench.lab.locator('#practiceAxisX')).to_have_value('extensionM')
    expect(bench.lab.locator('#practiceAxisY')).to_have_value('forceN')
    bench.activate(install)
    assert number(reading.inner_text()) == -1.2
    move_weight(50, True)
    expect(status).to_have_attribute('data-level', 'misaligned')
    expect(zero).to_be_disabled()
    expect(bench.record).to_be_disabled()
    move_weight(50, False)
    if bench.method == 'keyboard':
        for key in ['PageUp', 'PageUp', 'ArrowUp', 'ArrowUp']:
            zero.press(key)
    else:
        def align_zero():
            x, y = center(zero)
            dy = 12 * .95 * stage.bounding_box()['height'] / 390
            return x, y - dy

        bench.drag(stage, zero, align_zero)
    expect(zero).to_have_attribute('aria-valuenow', '0')
    expect(status).to_have_attribute('data-level', 'empty')
    expect(bench.record).to_be_disabled()
    unloaded = spring.get_attribute('d')
    for grams, expected in [(50, [.4905, .020, .050]), (100, [1.4715, .061, .150]), (200, [3.4335, .143, .350])]:
        move_weight(grams, True)
        expect(status).to_have_attribute('data-level', 'ready')
        assert spring.get_attribute('d') != unloaded
        assert number(reading.inner_text()) == round(expected[1] * 100, 1)
        assert number(bench.element('hooke-force').inner_text()) == expected[0]
        bench.capture(expected)
    move_weight(450, True)
    expect(status).to_have_attribute('data-level', 'overload')
    expect(bench.record).to_be_disabled()
    assert number(reading.inner_text()) == 17
    move_weight(450, False)
    expect(status).to_have_attribute('data-level', 'ready')
    expect(bench.record).to_be_enabled()
    assert number(reading.inner_text()) == 14.3
    bench.reload()
    expect(status).to_have_attribute('data-level', 'ready')
    expect(zero).to_have_attribute('aria-valuenow', '0')


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium, headless=True)
        for experiment in (wave, freefall, hooke):
            for method, width in [('keyboard', 1280), ('mouse', 1024), ('touch', 390)]:
                bench = Bench(browser, args.url.rstrip('/'), experiment.__name__, method, width)
                try:
                    experiment(bench)
                finally:
                    bench.context.close()
                print(f'PASS {experiment.__name__} · {method} · {width}px · primary route and notebook reload', flush=True)
        browser.close()


if __name__ == '__main__':
    main()
