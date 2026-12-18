"""Local interaction checks. Run python -B checks/browser-office-motion.py CHROMIUM_PATH."""
import os
from pathlib import Path
import runpy
import sys

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']


def exercise(ctx, base, language):
    p = ctx.new_page()
    p.set_default_timeout(10000)
    p.goto(base + '/office/')
    q = p.locator
    q('.tile.docx').wait_for()
    p.evaluate("""async lang=>{
        localStorage.setItem('qo-lang',lang);
        const {create}=await import('./storage.js'),{plain}=await import('./document.js');
        for(let i=0;i<9;i++)await create('Sóng '+i+' · '+(i===8?'Á'.repeat(110):'Vật lí'),'docx',plain('Quanh '+i));
    }""", language)
    p.reload()
    files = q('.entry')
    expect(files).to_have_count(9)
    expect(q('html')).to_have_attribute('lang', language)
    p.evaluate('document.fonts.ready')
    search = q('.search input')
    undo = q('#notice .notice-undo')
    notice = q('#notice')

    def snap(name):
        if os.getenv('OFFICE_OUT') and language == 'vi':
            dest = Path(os.environ['OFFICE_OUT'])
            dest.mkdir(exist_ok=True, parents=True)
            p.screenshot(animations='disabled', path=dest / (name + '.png'))

    def size(width, height=820):
        p.set_viewport_size(dict(width=width, height=height))
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth'), width

    theme = q('#top .theme')
    dark = lambda: p.evaluate("document.documentElement.dataset.theme==='dark'")
    theme.click()
    expect(q('html')).to_have_attribute('data-theme','dark')
    expect(q('html.qo-reveal')).to_have_count(0)
    assert dark() and theme.get_attribute('aria-pressed') == 'true'
    theme.evaluate('b=>{b.click();b.click()}')
    expect(q('html.qo-reveal')).to_have_count(0)
    assert dark() and p.evaluate("localStorage.getItem('quanh-appearance-v1')==='dark'")
    for mode in ['reduce', 'forced']:
        p.emulate_media(reduced_motion='reduce' if mode == 'reduce' else 'no-preference',
                        forced_colors='active' if mode == 'forced' else 'none')
        assert theme.evaluate("""b=>{
            const old=b.getAttribute('aria-pressed');b.click();
            return !document.documentElement.classList.contains('qo-reveal')&&old!==b.getAttribute('aria-pressed')
        }""")
        assert not p.evaluate("""()=>{
            for(const b of document.querySelectorAll('.view-switch button'))b.click();
            return document.getAnimations().some(a=>a.id==='qo-layout')
        }""")
    p.emulate_media(reduced_motion='no-preference', forced_colors='none')
    if p.evaluate("matchMedia('(hover:hover) and (pointer:fine)').matches"):
        q('.tile.docx').hover()
        expect(q('.tile.docx.lit')).to_be_visible()
        p.emulate_media(reduced_motion='reduce')
        expect(q('.tile.lit')).to_have_count(0)
        p.emulate_media(reduced_motion='no-preference')

    for width in (1366, 768, 390, 320):
        size(width)
        q('.view-switch').scroll_into_view_if_needed()
        # Sample each frame including the start. Exercise an interrupted switch
        # and assert that a file's actual interactive nodes were never replaced.
        result = p.evaluate("""async ()=>{
            const find=s=>document.querySelector(s), link=find('.entry a.file'), fav=find('.fav');
            const select=mode=>find('[data-layout='+mode+']').click();
            const frame=()=>new Promise(r=>requestAnimationFrame(r));
            select('list');await frame();select('grid');select('list');select('grid');
            let frames=0,overflow=0;
            while(document.getAnimations().some(a=>a.id==='qo-layout')&&frames++<160){
                overflow=Math.max(overflow,document.documentElement.scrollWidth-innerWidth);
                await frame();
            }
            return [frames,overflow,link===find('.entry a.file'),fav===find('.fav')];
        }""")
        assert 0 < result[0] < 160 and result[1:] == [0, True, True], (width, result)
        expect(q('.file-preview')).to_have_count(9)
        expect(q('.file-paper').first).to_contain_text('Quanh')
        if width == 1366:
            snap('06-grid')
        q('button[data-layout=list]').click()
        expect(q('.file-preview')).to_have_count(0)
    print('PASS', language, 'theme, interrupted layout, node identity, forced colors, reduced motion')

    p.keyboard.press('Control+k')
    expect(search).to_be_focused()
    search.fill('song')
    search.press('ArrowDown')
    links = q('.entry a.file')
    expect(links.first).to_be_focused()
    p.keyboard.press('ArrowDown')
    expect(links.nth(1)).to_be_focused()
    p.keyboard.press('Escape')
    expect(search).to_be_focused()
    expect(search).to_have_value('song')
    search.press('ArrowUp')
    expect(links.last).to_be_focused()
    p.keyboard.press('ArrowDown')
    expect(search).to_be_focused()
    search.press('Escape')
    expect(search).to_have_value('')
    search.fill('song 8')
    search.press('ArrowDown')
    p.keyboard.press('Enter')
    expect(q('#paper')).to_contain_text('Quanh 8')
    q('#top .back').click()
    expect(files).to_have_count(9)
    long = files.filter(has_text='Sóng 8')

    def trash():
        long.locator('.more').click()
        assert q('#popup').evaluate('d=>d.scrollWidth<=d.clientWidth+1')
        q('#popup .danger').click()
        expect(undo).to_be_visible()
        expect(files).to_have_count(8)
        expect(undo).to_have_text('Hoàn tác' if language == 'vi' else 'Undo')
        assert notice.evaluate('e=>e.getBoundingClientRect().left>=0&&e.getBoundingClientRect().right<=innerWidth')

    trash()
    undo.focus()
    expect(q('.notice-time')).to_have_css('animation-play-state', 'paused')
    snap('07-undo')
    p.keyboard.press('Enter')
    expect(long).to_have_count(1)
    expect(undo).to_have_count(0)
    q('.notice-close').press('Escape')
    expect(notice).to_be_hidden()
    expect(search).to_be_focused()
    trash()
    p.keyboard.press('Control+z')
    expect(files).to_have_count(9)
    expect(undo).to_have_count(0)
    p.keyboard.press('Escape')
    expect(notice).to_be_hidden()
    trash()
    # A restore in another tab and subsequent rename must survive stale Undo.
    other = ctx.new_page()
    other.goto(base + '/office/#trash')
    other.locator('.entry .more').click()
    other.locator('.file-options button').first.click()
    expect(other.locator('.entry')).to_have_count(0)
    other.goto(base + '/office/#drive')
    other.locator('.entry').filter(has_text='Sóng 8').locator('.more').click()
    other.locator('.file-options button').first.click()
    other.locator('#popup input').fill('Updated elsewhere')
    other.locator('#popup .primary').click()
    expect(other.locator('.entry').filter(has_text='Updated elsewhere')).to_have_count(1)
    undo.click()
    expect(q('#notice.bad')).to_contain_text('thẻ khác' if language == 'vi' else 'another tab')
    expect(files.filter(has_text='Updated elsewhere')).to_have_count(1)
    other.close()
    p.reload()
    expect(files.filter(has_text='Updated elsewhere')).to_have_count(1)
    expect(files).to_have_count(9)
    print('PASS', language, 'keyboard search, long file name, undo, focus, Escape, cross-tab conflict')


def swipe(ctx, base):
    page = ctx.new_page()
    page.set_default_timeout(10000)
    page.goto(base + '/office/')
    q = page.locator
    q('.tile.docx').tap()
    q('#popup .primary').tap()
    q('#paper').wait_for()
    tabs = q('.ql-tab')
    strip = q('.ql-tabs')
    expect(q('.ql-tabs.fits')).to_be_visible()
    q('#paper').press('Control+F1')
    expect(q('.ql-pane:visible')).to_have_count(0)
    expect(q('#paper')).to_be_focused()
    page.keyboard.press('Control+F1')
    expect(q('.ql-pane:visible')).to_have_count(1)
    cdp = ctx.new_cdp_session(page)

    def touch(offsets, cancel=False):
        r = strip.bounding_box()
        x, y = r['x'] + r['width'] / 2, r['y'] + r['height'] / 2
        for i, delta in enumerate([0] + offsets):
            cdp.send('Input.dispatchTouchEvent', dict(type='touchStart' if not i else 'touchMove',
                                                     touchPoints=[dict(x=x+delta, y=y)]))
        cdp.send('Input.dispatchTouchEvent', dict(type='touchCancel' if cancel else 'touchEnd', touchPoints=[]))

    def active(index):
        expect(q('.ql-tab[aria-selected=true]')).to_have_count(1)
        expect(tabs.nth(index)).to_have_attribute('aria-selected', 'true')
        expect(tabs.nth(index)).to_have_attribute('tabindex', '0')
        assert page.evaluate("""async ()=>{
            await document.fonts.ready;
            await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
            const line=document.querySelector('.ql-line'), tab=document.querySelector('.ql-tab[aria-selected=true]');
            await Promise.allSettled(line.getAnimations().map(a=>a.finished));
            const a=line.getBoundingClientRect(),b=tab.getBoundingClientRect();
            return !line.getAnimations().length&&a.width>8&&Math.abs(a.left+a.width/2-b.left-b.width/2)<2;
        }""")

    active(0)
    touch([-35, -85, 12])
    active(0)
    touch([-35, -85], cancel=True)
    active(0)
    touch([-35, -85])
    active(1)
    touch([35, 85])
    active(0)
    tabs.first.press('End')
    active(tabs.count()-1)
    page.keyboard.press('Home')
    active(0)
    page.keyboard.press('ArrowRight')
    active(1)
    page.keyboard.press('Control+F1')
    expect(q('.ql-pane:visible')).to_have_count(0)
    page.keyboard.press('Control+F1')
    expect(q('.ql-pane:visible')).to_have_count(1)
    page.emulate_media(reduced_motion='reduce')
    page.set_viewport_size(dict(width=320, height=680))
    page.evaluate("document.documentElement.style.setProperty('--text-scale','1.45')")
    expect(q('.ql-tabs.fits')).to_have_count(0)
    page.keyboard.press('Home')
    active(0)
    touch([-35, -90])
    expect(q('.ql-track.more-left')).to_be_visible()
    active(0)
    page.keyboard.press('End')
    active(tabs.count()-1)
    assert not page.evaluate("document.getAnimations().some(a=>a.id==='qo-tabs')")
    assert strip.evaluate("e=>e.scrollLeft+e.clientWidth>=e.scrollWidth-2")
    print('PASS touch swipe, reversal, cancellation, keyboard tabs, reduced motion, native narrow scroll')


if __name__ == '__main__':
    with serve('local') as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=sys.argv[1], args=['--mute-audio'])
        errors = []
        for lang in ['vi', 'en', 'touch']:
            ctx = browser.new_context(viewport=dict(width=1366, height=820), has_touch=lang == 'touch',
                                      service_workers='block', reduced_motion='no-preference')
            ctx.on('page', lambda p: p.on('pageerror', lambda e: errors.append(str(e))))
            ctx.on('request', lambda r: errors.append(r.url) if r.url.startswith('http') and
                   not r.url.startswith(base+'/') else None)
            if lang == 'touch':
                swipe(ctx, base)
            else:
                exercise(ctx, base, lang)
            ctx.close()
            assert not errors, errors
        browser.close()
