"""Run python -B checks/browser-library-v172.py local|BASE_URL CHROME [WIDTH ...]."""
import os
import re
import runpy
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
out = os.environ.get('LAB_SCREENSHOTS')
grades = {10: 47, 11: 61, 12: 23}
total = sum(grades.values())


def screenshot(page, width, name):
    if out:
        page.screenshot(path=str(Path(out) / f'{width}{name}.png'))


def library(page, base, width):
    q = page.locator

    def press(selector):
        target = q(selector)
        target.tap() if width < 600 else target.click()

    def fits():
        overflow = page.evaluate('document.documentElement.scrollWidth - innerWidth')
        assert overflow <= 1, (width, 'horizontal overflow', overflow)

    def count(n):
        expect(q('#resultCount')).to_have_text(re.compile(rf'^\s*{n}\b'))
        expect(q('#cards .card-open').first).to_be_visible()
        fits()

    def unified():
        count(total)
        expect(q('#collectionCount')).to_have_text(str(total))
        expect(q('#collectionCount')).to_be_hidden()
        expect(q('.home-purpose,.path-section,[data-path],.collection-switch,[data-collection]')).to_have_count(0)
        expect(q('.class-entry,.start-here,.grade-filters [data-grade]')).to_have_count(0)
        expect(q('#library select#gradeFilter')).to_have_value('all')
        expect(q('.home-screen')).not_to_contain_text(re.compile(
            r'Quan sát hiện tượng\. Đo đạc và giải thích\.|Tuyến khảo sát|thí nghiệm chính|'
            r'Thư viện chính|Kho bổ trợ|Bài bổ trợ|Bài chính', re.I))

    url = base + '/index.html'
    page.goto(url, wait_until='domcontentloaded')
    expect(q('#bannerTitle')).to_be_visible()
    page.evaluate('document.fonts.ready.then(() => true)')
    q('.home-screen').evaluate('el => Promise.allSettled(el.getAnimations().map(a => a.finished)).then(() => true)')
    unified()
    q('.main-banner .cinematic-poster').evaluate('img => img.decode()')
    for selector in ('.main-banner', '.main-banner .banner-art'):
        box = q(selector).bounding_box()
        assert box and abs(box['x']) <= 1 and abs(box['y']) <= 1, (selector, box)
        assert abs(box['width'] - width) <= 1, (selector, box)
        assert abs(box['height'] - page.viewport_size['height']) <= 1, (selector, box)
    cta = '.main-banner a[href="#library"]'
    expect(q(cta)).to_be_in_viewport(ratio=0.99)
    screenshot(page, width, 'home')
    if width >= 1000:
        press('.banner-expand')
        page.wait_for_function('!!document.fullscreenElement')
        press('.banner-expand')
        page.wait_for_function('!document.fullscreenElement')
    press(cta)
    expect(q('#search')).to_be_in_viewport()
    page.wait_for_function("() => document.querySelector('#library').getBoundingClientRect().top < innerHeight / 3")
    screenshot(page, width, 'library')

    for selector in ('.recent-entry', '.home-books', '#cards .experiment-card'):
        expect(q(selector).first).to_be_visible()
        assert q(selector).evaluate_all("""nodes => nodes.every(el =>
            ['Top','Right','Bottom','Left'].every(edge =>
                getComputedStyle(el)['border'+edge+'Width'] === '1px'))"""), selector
    expect(q('.home-books .home-book img')).to_have_count(3)
    for grade in grades:
        expect(q(f'.home-books a.home-book[href="books.html?grade={grade}"]')).to_be_visible()
    # Grade filtering should update the cards without restarting the film.
    grade_filter = q('#library select#gradeFilter')
    expect(grade_filter).to_be_visible()
    assert grade_filter.locator('option').evaluate_all('nodes => nodes.map(n => n.value)') == ['all', '10', '11', '12']
    video = q('.banner-video').element_handle()
    for grade, n in grades.items():
        grade_filter.select_option(str(grade))
        count(n)
        expect(grade_filter).to_have_value(str(grade))
    assert video.evaluate('el => el.isConnected')
    grade_filter.select_option('all')
    unified()

    press('#pagination button[aria-label="Trang sau"]')
    expect(q('#resultCount')).to_contain_text('25–48')
    press('#pagination button[aria-label="Trang trước"]')
    press('.topic-chips [data-topic="Chất lưu"]')
    expect(q('#cards .card-topic').first).to_have_text('Chất lưu')
    selected = q('.topic-chips [data-topic="Chất lưu"]')
    expect(selected).to_have_attribute('aria-pressed','true')
    page.emulate_media(reduced_motion='reduce')
    assert selected.evaluate("""el=>{
      const line=getComputedStyle(el,'::after');
      return line.transitionDuration==='0s' && parseFloat(line.height)>=2;
    }""")
    page.emulate_media(reduced_motion='no-preference')
    press('#library .catalog-results [data-action="clear-filters"]')
    unified()
    # Previously supplementary investigations share the same search.
    q('#search').fill('can trong thang may')
    expect(q('#cards [data-preview=elevator]')).to_be_visible()
    expect(q('#cards')).not_to_contain_text('Bài bổ trợ')
    q('#search').fill('dinh luat ohm')
    favorite = '#cards [data-favorite=ohm]'
    expect(q(favorite)).to_have_attribute('aria-pressed', 'false')
    press(favorite)
    expect(q(favorite)).to_have_attribute('aria-pressed', 'true')
    assert q(favorite+' svg').first.evaluate("e=>getComputedStyle(e).fill===getComputedStyle(e).color")
    press('#cards [data-preview=ohm]')
    photo = q('#dialog .preview-image img')
    expect(photo).to_be_visible()
    photo.evaluate('img => img.decode()')
    page.keyboard.press('Escape')
    expect(q('#dialog')).to_be_hidden()
    fits()

    page.goto(url + '?collection=archive#library', wait_until='domcontentloaded')
    unified()
    press('#library [data-action=favorites-home]')
    count(1)
    expect(q(favorite)).to_have_attribute('aria-pressed', 'true')
    press('#cards .card-open[href="#lab/ohm"]')
    expect(q('#lessonTitle')).to_contain_text('Ohm')
    expect(q('#labSelect')).to_have_value('ohm')
    options = q('#labSelect option').evaluate_all('nodes => nodes.map(n => n.value)')
    assert len(options) == len(set(options)) == total, options
    assert {'ohm', 'elevator', 'atwood', 'pulley'} <= set(options)
    expect(q('#labSelect optgroup[label="Thư viện chính"],#labSelect optgroup[label="Kho bổ trợ"]')).to_have_count(0)
    # Visits are recorded only once the equipment has actually loaded.
    expect(q('#interactiveLabBody')).not_to_have_attribute('aria-busy', 'true', timeout=45000)
    expect(q('#interactiveLabBody .l3-loading')).to_have_count(0)
    press('.lab-breadcrumb a[href="#library"]')
    expect(q('.recent-entry')).to_have_attribute('href', '#lab/ohm')
    page.goto(url + '?collection=main#library', wait_until='domcontentloaded')
    unified()
    expect(q('.recent-entry')).to_have_attribute('href', '#lab/ohm')
    expect(q('.continue-entry h2')).to_have_text('Bài gần nhất')
    expect(q('.banner-resume')).to_have_attribute('href', '#lab/ohm')
    press('#library [data-action=recent-home]')
    count(1)
    expect(q('#cards .card-open')).to_have_attribute('href', '#lab/ohm')
    q('.entry-grid').evaluate("""el => window.scrollTo({
        top: window.scrollY + el.getBoundingClientRect().top - 36, behavior: 'instant'
    })""")
    q('.recent-entry img').evaluate('img => img.decode()')
    q('.home-books img').evaluate_all('images => Promise.all(images.map(img => img.decode()))')
    screenshot(page, width, 'recent')
    press('#headerUtilities summary')
    press('#headerUtilities [data-locale="en-US"]')
    expect(q('.continue-entry h2')).to_have_text('Recently viewed')
    expect(grade_filter.locator('option[value="10"]')).to_have_text('Grade 10')
    expect(q('.home-screen')).not_to_contain_text('Investigation pathways')
    fits()
    press('.recent-entry')
    expect(q('#labSelect')).to_have_value('ohm')
    expect(q('#interactiveLabBody')).not_to_have_attribute('aria-busy', 'true', timeout=45000)
    saved = '.lab-header-actions [data-favorite=ohm]'
    expect(q(saved)).to_have_attribute('aria-pressed', 'true')
    for state in ('false', 'true'):
        press(saved)
        expect(q(saved)).to_have_attribute('aria-pressed', state)
    print('PASS library', width, 'hero, grade selector, unified catalog, search, preview, favorites, navigation, recent', flush=True)


if __name__ == '__main__':
    where, chrome, *sizes = sys.argv[1:]
    expect.set_options(timeout=15000)
    if where == 'local':
        # Reuse localhost connections across the site's ES modules.
        from http.server import SimpleHTTPRequestHandler
        SimpleHTTPRequestHandler.protocol_version = 'HTTP/1.1'
    with serve(where) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11', '--mute-audio'])
        for width in map(int, sizes or [1366, 390, 320]):
            height = {390: 844, 320: 640}.get(width, 900)
            page = browser.new_page(viewport=dict(width=width, height=height),
                                    is_mobile=width < 600, has_touch=width < 600, locale='vi-VN')
            page.set_default_timeout(15000)
            page.set_default_navigation_timeout(90000)
            errors = []
            page.on('pageerror', lambda e: (errors.append(str(e)), print('PAGEERROR', e, flush=True)))
            try:
                library(page, base, width)
                assert not errors, errors
            except Exception:
                try:
                    screenshot(page, width, 'fail')
                except Exception as error:
                    print('Failure screenshot unavailable', error, flush=True)
                raise
            finally:
                page.context.close()
        browser.close()
