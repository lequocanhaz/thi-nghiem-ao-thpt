#!/usr/bin/env python3
"""Verify direct entry and narrow layouts for every apparatus route in the catalogue."""

import argparse
import re
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def check(browser, url, ids, width, english=False):
    touch = width <= 390
    context = browser.new_context(viewport={'width':width,'height':900}, locale='vi-VN', is_mobile=touch, has_touch=touch)
    try:
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        index = url.rstrip('/') + '/index.html'
        page.goto(index + '#lab/' + ids[0], wait_until='domcontentloaded')
        if english:
            expect(page.locator('#practiceApparatus')).to_be_visible(timeout=22000)
            page.locator('#headerUtilities > summary').click()
            page.locator('[data-locale=en-US]').click()
        catalogue = page.evaluate("""async english => {
          const {experiments} = await import(new URL('experiments.js', document.baseURI));
          const {englishTitle} = await import(new URL('language-ui.js', document.baseURI));
          return Object.fromEntries(experiments.map(({id, shortTitle}) => [id, english ? englishTitle(id) : shortTitle]));
        }""",english)
        for lab in ids:
            try:
                page.evaluate("(id) => location.hash = '#lab/' + id",lab)
                shell = page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
                expect(shell.locator('#practiceApparatus')).to_be_visible(timeout=22000)
                expect(shell.locator('#labSelect')).to_have_value(lab)
                expect(shell).to_have_attribute('lang','en' if english else 'vi')
                if english:
                    expect(shell.locator('#practiceNotebook')).to_have_text('Experiment notebook')
                heading = shell.locator('#lessonTitle')
                expect(heading).to_contain_text(catalogue[lab])
                bounds = heading.bounding_box()
                assert bounds and bounds['width'] > 50 and bounds['height'] < 175
                assert shell.locator('h1').count() == shell.locator('#practiceNotebook').count() == 1
                assert shell.locator("[data-practice-entry], a[href*='practice=1'], a[href*='view=model']").count() == 0
                navigation = shell.locator('.lab-section-nav').bounding_box()
                apparatus = shell.locator('#practiceApparatus').bounding_box()
                assert navigation['y'] + navigation['height'] <= apparatus['y'] + 1
                assert page.evaluate('document.documentElement.scrollWidth <= window.innerWidth + 1')
                if width == 390 and not english:
                    legacy = '#lab/' + lab + '?practice=1&view=model&source=classroom'
                    page.evaluate('(link) => location.hash = link',legacy)
                    page.wait_for_function('(hash) => location.hash === hash',
                                           arg='#lab/' + lab + '?source=classroom',timeout=15000)
                    expect(shell.locator('#practiceApparatus')).to_be_visible(timeout=22000)
                    assert page.locator('#main #visual').count() == 0
            except Exception as problem:
                raise AssertionError(f'{lab} at {width}px: {problem}') from problem
        assert not errors, errors
        language = 'EN' if english else 'VI'
        print(f'PASS {len(ids)} original catalogue URLs at {width}px ({language}), one experiment workspace and no viewport overflow',flush=True)
        if width == 390 and not english:
            print(f'PASS {len(ids)} legacy practice and model links resolve to the primary bench at {width}px',flush=True)
    finally:
        context.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--english',action='store_true',help='Check English titles and notebooks at 390px')
    args = parser.parse_args()
    repo = Path(__file__).resolve().parent.parent
    source = (repo / 'dist/app.js').read_text(encoding='utf-8')
    declarations = source.split('const practiceLoaders = {',1)[1].split('};',1)[0]
    ids = re.findall(r'^\s+([a-z][a-z0-9_-]*):',declarations,re.M)
    assert ids and len(ids) == len(set(ids))
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium,
                                             args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        try:
            for width in (390,) if args.english else (1280,390,320):
                check(browser,args.url,ids,width,args.english)
        finally:
            browser.close()
