#!/usr/bin/env python3
"""Operate the film, Newton ring and Airy benches in the primary WebGL view."""

import argparse
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


Bench = runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']
CASES = ('thin_film', 'newton_rings', 'airy_pattern')


def put(bench, key, value):
    bench.field(f'[data-ring-setting={key}]', value)


def move(bench, key, mark, margin):
    before = bench.state()[key]
    bench.drag('rings-'+key, f'rings-{key}-{mark}')
    actual = bench.state()[key]
    assert actual != before and abs(actual-mark) <= margin, (key, before, actual, mark)


def setup(bench):
    bench.blocked('rings-read')
    for part in ('source', 'sample', 'receiver', 'power'):
        bench.tool('rings-'+part)
    bench.blocked('rings-read')
    bench.tool('rings-align')


def read_in_schematic(bench, count, **settings):
    bench.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(bench.canvas).to_have_count(0)
    for key, value in settings.items():
        put(bench, key, value)
    bench.shell.locator('[data-ring-action=read]').press('Enter')
    row = bench.save(count)
    bench.shell.locator('[data-practice-view="3d"]').press('Enter')
    bench.wait_for_3d()
    return row


def exercise(bench, lab):
    setup(bench)
    if lab == 'thin_film':
        move(bench, 'thickness', 100, 55)
        put(bench, 'wavelength', 560)
        put(bench, 'thickness', 100)
        first = bench.click_read('rings-read', 1)
        assert (first['intensity'], first['opticalPathNm']) == (1, 280), first
        put(bench, 'thickness', 200)
        second = bench.click_read('rings-read', 2)
        assert (second['intensity'], second['opticalPathNm']) == (0, 560), second
        third = read_in_schematic(bench, 3, thickness=0)
        assert (third['intensity'], third['opticalPathNm'], third['phaseRad']) == (0, 0, 3.1415927), third
        return 'opticalPathNm (nm)'
    if lab == 'newton_rings':
        move(bench, 'radius', 74, 14)
        put(bench, 'curvature', .5)
        put(bench, 'wavelength', 500)
        put(bench, 'radius', .5)
        first = bench.click_read('rings-read', 1)
        assert (first['intensity'], first['firstDarkMm'], first['order']) == (0, .5, 1), first
        put(bench, 'radius', 1)
        second = bench.click_read('rings-read', 2)
        assert (second['intensity'], second['radiusSquaredMm2'], second['order']) == (0, 1, 4), second
        third = read_in_schematic(bench, 3, radius=0)
        assert (third['intensity'], third['radiusSquaredMm2'], third['order']) == (0, 0, 0), third
        return 'firstDarkMm (mm)'
    move(bench, 'diameter', 20, 5)
    put(bench, 'diameter', 1)
    put(bench, 'radial', 0)
    first = bench.click_read('rings-read', 1)
    assert (first['intensity'], first['firstDarkMm'], first['argument']) == (1, .671, 0), first
    put(bench, 'radial', .67)
    second = bench.click_read('rings-read', 2)
    assert 0 < second['intensity'] < 4e-6, second
    third = read_in_schematic(bench, 3, diameter=2, radial=.34)
    assert third['firstDarkMm'] == .3355 and third['intensity'] < .0002, third
    return 'firstDarkMm (mm)'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url', default='http://127.0.0.1:4176')
    parser.add_argument('--chromium', required=True)
    parser.add_argument('--width', type=int, choices=(1280,390,320))
    parser.add_argument('--lab', choices=CASES)
    parser.add_argument('--evidence', type=Path)
    args = parser.parse_args()
    if args.evidence:
        args.evidence.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium,
            args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else CASES:
                    bench = Bench(browser, args.url, lab, width)
                    try:
                        key = exercise(bench, lab)
                        if width <= 390:
                            expect(bench.shell.locator('.practice-screen-label').filter(has_text='I / I₀')).to_be_visible()
                        bench.finish(3, key, args.evidence / f'{lab}-{width}.png' if args.evidence else None)
                        print(f'PASS {lab} {width}px: assembled and aligned WebGL, probe drag, invalid setup, limits, reload and CSV/JSON', flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
