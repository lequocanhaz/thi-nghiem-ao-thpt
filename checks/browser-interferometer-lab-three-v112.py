#!/usr/bin/env python3
"""Operate the Michelson, cavity and fringe visibility benches in WebGL."""
import argparse
import math
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Bench(runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']):
    def wait_for_3d(self):
        if not hasattr(self, 'failed_assets'):
            self.failed_assets = []
            self.page.on('requestfailed', lambda request: self.failed_assets.append((request.url, request.failure))
                         if '/l3/' in request.url else None)
        try:
            expect(self.canvas).to_be_visible(timeout=55000)
        except AssertionError as error:
            raise AssertionError(f'{error}\nFailed l3 assets: {self.failed_assets}. Page errors: {self.errors}') from error
        super().wait_for_3d()


CASES = ('michelson', 'fabry_perot', 'fringe_visibility')


def put(bench, key, value):
    bench.field(f'[data-ilo-setting={key}]', value)


def move(bench, key, target, tolerance):
    before = bench.state()[key]
    bench.drag('ilo-'+key, f'ilo-{key}-{target}')
    actual = bench.state()[key]
    assert actual != before and abs(actual-target) <= tolerance, (key, before, actual, target)


def fit(bench, cavity):
    bench.blocked('ilo-read')
    for part in ('source', *([] if cavity else ['splitter']), 'armA', 'armB', 'detector', 'power'):
        bench.tool('ilo-'+part)
        flag = 'lit' if part == 'power' else part
        assert bench.state()[flag], (flag, bench.state())
    bench.blocked('ilo-read')
    bench.tool('ilo-align')
    assert bench.state()['aligned'], bench.state()


def read_2d(bench, count, scan=False, **settings):
    bench.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(bench.canvas).to_have_count(0)
    for key, value in settings.items():
        put(bench, key, value)
    if scan:
        bench.shell.locator('[data-ilo-action=scan]').press('Enter')
        expect(bench.shell.locator('[data-ilo-action=read]')).to_be_enabled(timeout=6500)
    bench.shell.locator('[data-ilo-action=read]').press('Enter')
    row = bench.save(count)
    bench.shell.locator('[data-practice-view="3d"]').press('Enter')
    bench.wait_for_3d()
    return row


def michels(bench):
    fit(bench, False)
    bench.blocked('ilo-zero')
    bench.blocked('ilo-read')
    move(bench, 'mirror', 0, 14)
    put(bench, 'mirror', 0)
    bench.tool('ilo-zero')
    first = bench.click_read('ilo-read', 1)
    assert (first['fringes'], first['intensity'], first['pathUm']) == (0, 1, 0), first
    move(bench, 'mirror', 100, 18)
    put(bench, 'mirror', .25)
    put(bench, 'wavelength', 500)
    second = bench.click_read('ilo-read', 2)
    assert (second['fringes'], second['intensity'], second['pathUm']) == (1, 1, .5), second
    third = read_2d(bench, 3, mirror=.1, wavelength=400)
    assert (third['fringes'], third['intensity'], third['pathUm']) == (.5, 0, .2), third
    return 'pathUm (µm)'


def fabry(bench):
    fit(bench, True)
    move(bench, 'gap', 25, 18)
    put(bench, 'gap', .25)
    put(bench, 'wavelength', 500)
    first = bench.click_read('ilo-read', 1)
    assert (first['gapUm'], first['transmission'], first['freeRangeTHz']) == (.25, 1, 599.584916), first
    put(bench, 'gap', .3)
    put(bench, 'reflectivity', .1)
    put(bench, 'wavelength', 400)
    second = bench.click_read('ilo-read', 2)
    assert abs(second['transmission']-(.9/1.1)**2) < 5.1e-9, second
    third = read_2d(bench, 3, gap=3, reflectivity=.8, wavelength=600)
    assert (third['transmission'], third['minimumTransmission']) == (1, .01234568), third
    return 'freeRangeTHz (THz)'


def fringes(bench):
    fit(bench, False)
    bench.blocked('ilo-read')
    bench.tool('ilo-scan')
    expect(bench.record).to_be_disabled()
    expect(bench.shell.locator('[data-ilo-action=read]')).to_be_enabled(timeout=6500)
    first = bench.click_read('ilo-read', 1)
    assert abs(first['visibility']-math.exp(-1.125)) < 5.1e-9, first
    move(bench, 'path', 0, 8)
    put(bench, 'path', 0)
    bench.blocked('ilo-read')
    bench.tool('ilo-scan')
    expect(bench.shell.locator('[data-ilo-action=read]')).to_be_enabled(timeout=6500)
    second = bench.click_read('ilo-read', 2)
    assert (second['visibility'], second['minimum'], second['maximum']) == (1, 0, 2), second
    third = read_2d(bench, 3, scan=True, path=0, ratio=4)
    assert (third['visibility'], third['minimum'], third['maximum']) == (.8,.2,1.8), third
    return 'pathMM (mm)'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4178')
    parser.add_argument('--chromium', required=True)
    parser.add_argument('--angle', choices=('d3d11', 'swiftshader'), default='d3d11')
    parser.add_argument('--width', type=int, choices=(1280,390,320))
    parser.add_argument('--lab', choices=CASES)
    parser.add_argument('--evidence', type=Path)
    args = parser.parse_args()
    if args.evidence:
        args.evidence.mkdir(parents=True, exist_ok=True)
    actions = dict(zip(CASES, (michels, fabry, fringes)))
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium,
            args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else CASES:
                    bench = Bench(browser, args.url, lab, width)
                    try:
                        key = actions[lab](bench)
                        if width < 500:
                            expect(bench.shell.locator('.practice-screen-label').filter(
                                has_text={'michelson':'Fringe cycles','fabry_perot':'Transmission','fringe_visibility':'Visibility'}[lab])).to_be_visible()
                        bench.finish(3, key, args.evidence / f'{lab}-{width}.png' if args.evidence else None)
                        print(f'PASS {lab} {width}px: mounted optics, mirror adjustment, guarded capture, keyboard rerun and export', flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
