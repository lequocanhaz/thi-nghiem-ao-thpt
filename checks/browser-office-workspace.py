"""Office workspace UI in a fresh Chrome profile. Run python -B checks/browser-office-workspace.py CHROME_PATH."""
from pathlib import Path
import re
import runpy
import sys

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
sizes = (320, 390, 768, 1366)


def exercise(page, base):
    page.set_default_timeout(9000)
    page.goto(base + '/office/')
    q = page.locator
    search = q('.search input[type=search]')
    kind = q('select.file-kind')
    order = q('select.file-order')
    names = q('.entry .file strong')
    cards = q('.template-card')
    grid = q('button[data-layout=grid]')
    listing = q('button[data-layout=list]')

    def fit(label, *controls):
        page.evaluate('document.fonts.ready')
        size = page.viewport_size['width']
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), (label, size)
        for control in controls:
            expect(control).to_be_visible()
            assert control.evaluate("""el => {
                const r = el.getBoundingClientRect();
                return r.left >= -1 && r.right <= innerWidth + 1 && r.width > 0;
            }"""), (label, size, control)

    def home():
        q('#top .back').click()
        expect(q('.tile.docx')).to_be_visible()

    def find(text):
        page.keyboard.press('Control+k')
        expect(search).to_be_focused()
        search.fill(text)

    def clear():
        search.press('Escape')
        expect(search).to_have_value('')

    def resize(width):
        page.set_viewport_size({'width': width, 'height': 800})

    def go(area):
        browse = q('aside .browse')
        if browse.is_visible() and browse.get_attribute('aria-expanded') == 'false':
            browse.tap()
        destination = q(f'aside a[href="#{area}"]')
        destination.click()
        expect(destination).to_have_attribute('aria-current','page')

    # Check that starting from a template creates a real, editable file.
    first = q('.picks .template-card').first
    expect(first).to_be_visible()
    for width in sizes:
        resize(width)
        fit('starter', first, search, q('.tile.docx'), q('.tile.image'))
    first.click()
    expect(q('#editor')).to_be_visible()
    outline = q('.doc-outline')
    expect(outline).to_be_visible()
    expect(q('.word-count')).to_have_text(re.compile(r'[1-9][0-9.]* từ'))
    q('.doc-outline .outline-item').nth(1).click()
    assert page.evaluate("getSelection().anchorNode === document.querySelector('#paper h2')")
    expect(q('.doc-outline .outline-item').nth(1)).to_have_attribute('aria-current','location')
    q('.outline-toggle').click()
    expect(outline).to_be_hidden()
    q('.outline-toggle').click()
    expect(outline).to_be_visible()
    paper = q('#paper')
    width = paper.bounding_box()['width']
    q('.zoom-in').click()
    expect(q('.zoom-value')).to_have_text('110%')
    assert paper.bounding_box()['width'] > width
    page.emulate_media(media='print')
    expect(q('.doc-status')).to_be_hidden()
    expect(outline).to_be_hidden()
    assert paper.evaluate("el=>getComputedStyle(el).zoom") == '1'
    page.emulate_media(media='screen')
    q('.zoom-out').click()
    expect(q('.zoom-value')).to_have_text('100%')
    q('.zoom-out').click()
    q('.zoom-value').click()
    assert paper.bounding_box()['width'] == width
    for width in sizes[:3]:
        resize(width)
        fit('doc controls', q('.outline-toggle'), q('.word-count'), q('.zoom-in'))
        expect(outline).to_be_hidden()
        q('.outline-toggle').tap()
        q('#popup .outline-item').first.tap()
        expect(q('#popup')).to_be_hidden()
        assert page.evaluate("getSelection().anchorNode === document.querySelector('#paper h1')")
    resize(1366)
    home()
    expect(names).to_have_count(1)

    title = 'A · Điện trường và điện thế'
    book = 'Z · Số liệu đo'
    for code, name in [('docx', title), ('xlsx', book)]:
        q('.tile.' + code).click()
        prompt = q('#popup input')
        prompt.fill(name)
        prompt.press('Control+k')
        expect(prompt).to_be_focused()
        expect(prompt).to_have_value(name)
        q('#popup .primary').click()
        expect(q('#editor')).to_be_visible()
        if code == 'docx':
            paper = q('#paper')
            paper.press('Control+Home')
            page.keyboard.insert_text('Ghi chép riêng')
            expect(q('.word-count')).to_have_text('3 từ')
            page.keyboard.press('Control+k')
            expect(q('#popup input[type=url]')).to_be_visible()
            page.keyboard.press('Escape')
            expect(q('#popup')).to_be_hidden()
        home()

    expect(names).to_have_count(3)
    order.select_option('name')
    expect(names.first).to_have_text(title)
    expect(names.last).to_have_text(book)
    order.select_option('updated')
    expect(names.first).to_have_text(book)
    order.select_option('opened')
    find('dien truong')
    expect(names).to_have_text([title])
    clear()
    expect(names).to_have_count(3)
    kind.select_option('xlsx')
    expect(names).to_contain_text([book])
    expect(names.filter(has_text=title)).to_have_count(0)
    find('dien truong')
    expect(names).to_have_count(0)
    q('.clear-filters').click()
    expect(kind).to_have_value('')
    expect(search).to_have_value('')
    expect(search).to_be_focused()
    expect(names).to_have_count(3)
    grid.click()
    expect(grid).to_have_attribute('aria-pressed', 'true')
    expect(q('.files.grid')).to_be_visible()
    page.reload()
    expect(q('.files.grid')).to_be_visible()
    expect(grid).to_have_attribute('aria-pressed', 'true')
    expect(listing).to_have_attribute('aria-pressed', 'false')
    preview = q('.file').filter(has_text=title).locator('.file-preview')
    preview.scroll_into_view_if_needed()
    expect(preview).to_contain_text('Ghi chép riêng')
    expect(q('.sheet-preview')).to_be_visible()
    print('PASS starter, editor and dialog focus, file sort, type filter, search, grid after reload', flush=True)

    for theme in ('light', 'dark'):
        if q('html').get_attribute('data-theme') != theme:
            q('#top .theme').click()
        expect(q('html')).to_have_attribute('data-theme', theme)
        for width in sizes:
            resize(width)
            for control in (grid, listing):
                control.tap()
                expect(control).to_have_attribute('aria-pressed', 'true')
                fit(theme, search, kind, order, grid, listing, q('.entry .more').first)
            q('.entry .more').first.tap()
            expect(q('#popup')).to_be_visible()
            page.keyboard.press('Escape')
        go('templates')
        expect(cards).to_have_count(18)
        for width in sizes:
            resize(width)
            fit('templates', search, cards.first, cards.last)
            find('bao cao thi nghiem')
            expect(cards).to_have_count(1)
            expect(cards.first).to_contain_text('Báo cáo thí nghiệm')
            clear()
            expect(cards).to_have_count(18)
        go('home')
        expect(names).to_have_count(3)
        print('PASS', theme, 'list/grid and 18 templates at', *sizes, flush=True)

    find('dien truong')
    expect(names).to_have_count(1)
    q('.entry .fav').click()
    expect(q('.entry .star')).to_be_visible()
    go('star')
    expect(names).to_have_text([title])
    resize(320)
    q('.entry .file').tap()
    expect(q('#paper')).to_contain_text('Ghi chép riêng')
    home()
    go('templates')
    expect(cards).to_have_count(18)
    find('bao cao thi nghiem')
    expect(cards).to_have_count(1)
    cards.first.tap()
    expect(q('#paper')).to_contain_text('Báo cáo thí nghiệm')
    home()
    expect(names).to_have_count(4)
    print('PASS touch, favorite, saved content and creating a filtered template', flush=True)

    # A synthetic browser file drop exercises the same importer without disk access.
    resize(1366)
    payload = page.evaluate_handle("""() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(['Mô tả chuyển động'], 'Vận tốc.txt', {type: 'text/plain'}));
      return transfer;
    }""")
    for event in ('dragenter', 'dragover', 'drop'):
        q('#app').dispatch_event(event, {'dataTransfer': payload})
    payload.dispose()
    expect(q('#paper')).to_contain_text('Mô tả chuyển động')
    home()
    find('van toc')
    expect(names).to_have_text(['Vận tốc'])
    q('.entry .file').click()
    expect(q('#paper')).to_contain_text('Mô tả chuyển động')
    home()
    q('aside .section-title button').click()
    q('#popup input').fill('Tư liệu Quang học')
    q('#popup .primary').click()
    expect(q('.area h1')).to_have_text('Tư liệu Quang học')
    go('home')
    expect(q('.area h1')).to_have_text('Bắt đầu nhanh')
    side = q('.sidebar-toggle')
    side.click()
    expect(side).to_have_attribute('aria-expanded', 'false')
    page.reload()
    expect(side).to_have_attribute('aria-expanded', 'false')
    fit('compact', search, q('aside .primary'), q('.tile.image'))
    resize(390)
    expect(side).to_be_hidden()
    go('drive')
    expect(names).to_have_count(5)
    resize(1366)
    side.click()
    expect(side).to_have_attribute('aria-expanded', 'true')
    go('home')
    find('van toc')
    q('.entry .more').click()
    move = q('#popup .destination button')
    expect(move).to_be_disabled()
    q('#popup select').select_option(label='Tư liệu Quang học')
    move.click()
    expect(q('.entry .file-parent')).to_have_text('Tư liệu Quang học')
    find('tu lieu quang hoc')
    expect(q('.folder-matches a')).to_have_count(1)
    search.press('Enter')
    expect(q('.area h1')).to_have_text('Tư liệu Quang học')
    print('PASS DataTransfer text import, reopen and folder search with Enter', flush=True)


if __name__ == '__main__':
    with serve('local') as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=sys.argv[1], args=['--mute-audio'])
        ctx = browser.new_context(viewport={'width': 1366, 'height': 800},
                                  has_touch=True, reduced_motion='reduce', service_workers='block')
        errors = []

        def intercept(route):
            if route.request.url.startswith(base + '/'):
                route.continue_()
            else:
                errors.append('Unexpected external request')
                route.abort()

        ctx.route('**/*', intercept)
        page = ctx.new_page()
        page.on('pageerror', lambda e: errors.append(str(e)))
        exercise(page, base)
        assert not errors, errors
        browser.close()
