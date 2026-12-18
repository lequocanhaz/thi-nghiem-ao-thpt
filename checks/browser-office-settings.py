"""Chrome parity with Quanh Lab and cross-tab Office settings. No user profile required."""
from pathlib import Path
import runpy
import sys

from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
serve = runpy.run_path(str(root / 'checks/browser-horizontal-v144.py'))['serve']


def style(page, selector, attrs):
    return page.locator(selector).first.evaluate(
        "(e,keys)=>keys.map(k=>getComputedStyle(e)[k])", attrs.split())


with serve('local') as base, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=sys.argv[1], args=['--mute-audio'])
    ctx = browser.new_context(viewport={'width':1366,'height':850})
    errors = []
    ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
    office=ctx.new_page()
    office.on('pageerror',lambda err:errors.append(str(err)))
    office.set_default_timeout(9000)
    office.goto(base+'/office/')
    sel=office.locator
    sel('.tile.docx').wait_for()
    office.evaluate("""()=>{
      localStorage.setItem('thpt-ui-v3',JSON.stringify({favorites:['ohm'],recent:[],progress:{ohm:[true,false,false]},quality:'low',textSize:1}));
    }""")
    lab=ctx.new_page()
    for theme,scale in [('light','1'),('dark','1.15')]:
        sel('#top .settings-button').click()
        for key,value in [('theme',theme),('scale',scale)]:
            option=sel(f'button[data-pref={key}][value="{value}"]')
            option.click()
            expect(option).to_have_attribute('aria-pressed','true')
        office.keyboard.press('Escape')
        assert office.evaluate("JSON.parse(localStorage.getItem('thpt-ui-v3')).favorites[0]")=='ohm'
        assert office.evaluate("JSON.parse(localStorage.getItem('thpt-ui-v3')).progress.ohm")==[True,False,False]
        if lab.url.startswith(base):lab.reload(wait_until='domcontentloaded')
        else:lab.goto(base+'/index.html#library',wait_until='domcontentloaded')
        lab.locator('#search').wait_for()
        lab.evaluate('document.fonts.ready')
        office.reload()
        sel('.tile.docx').wait_for()
        office.evaluate('document.fonts.ready')
        expect(sel('html')).to_have_attribute('data-theme',theme)
        for target,reference,keys in [
            ('body','body','fontFamily fontSize lineHeight color backgroundColor'),
            ('.brand-wordmark','.brand-wordmark','fontFamily fontWeight fontSize letterSpacing'),
            ('.area h1','.library-heading h2','fontFamily fontSize fontWeight lineHeight'),
            ('.tile strong','.card-body h3','fontFamily fontSize fontWeight lineHeight'),
            ('.tile small','.card-body p','fontFamily fontSize fontWeight lineHeight'),
            ('.search','#library .search','backgroundColor borderRadius borderColor'),
            ('.tile','.experiment-card','borderRadius backgroundColor')
        ]:
            a,b=style(office,target,keys),style(lab,reference,keys)
            assert a==b,(target,reference,keys,a,b)
        assert office.evaluate("""() => ['Manrope','QuanhWordmark'].every(f=>
          [...document.fonts].some(s=>s.family.includes(f)&&s.status==='loaded'))""")
        print('PASS shared library theme and type',theme,scale,flush=True)
    lab.locator('#search').fill('dinh luat ohm')
    favorite=lab.locator('#cards [data-favorite=ohm]')
    expect(favorite).to_have_attribute('aria-pressed','true')
    video=lab.locator('.banner-video').element_handle()
    sel('#top .settings-button').click()
    sel('[data-pref=theme][value=light]').click()
    sel('[data-pref=scale][value="1"]').click()
    office.keyboard.press('Escape')
    expect(lab.locator('html')).to_have_attribute('data-appearance','light')
    expect(lab.locator('body')).to_have_css('font-size','16px')
    expect(lab.locator('#appearanceToggle')).to_have_attribute('data-menu-label','Chế độ ban đêm')
    expect(lab.locator('#search')).to_have_value('dinh luat ohm')
    favorite.click()
    expect(favorite).to_have_attribute('aria-pressed','false')
    assert lab.evaluate("JSON.parse(localStorage.getItem('thpt-ui-v3')).textSize")==1
    favorite.click()
    expect(favorite).to_have_attribute('aria-pressed','true')
    assert video.evaluate('v=>v.isConnected')
    lab.locator('#headerUtilities summary').click()
    lab.locator('#appearanceToggle').click()
    expect(sel('html')).to_have_attribute('data-theme','dark')
    sel('#top .settings-button').click()
    sel('[data-pref=scale][value="1.15"]').click()
    office.keyboard.press('Escape')
    expect(lab.locator('body')).to_have_css('font-size','18.4px')
    assert lab.evaluate("JSON.parse(localStorage.getItem('thpt-ui-v3')).progress.ohm")==[True,False,False]
    for enabled in [False,True]:
        lab.evaluate("""v=>{
          const data=JSON.parse(localStorage.getItem('thpt-ui-v3'));
          localStorage.setItem('thpt-ui-v3',JSON.stringify({...data,motion:v}));
        }""",enabled)
        expect(sel('html.qo-still')).to_have_count(0 if enabled else 1)
        if not enabled:
            sel('.tile.docx').hover()
            expect(sel('.tile.lit')).to_have_count(0)
            assert sel('#top .theme').evaluate("""b=>{
              b.click();b.click();return !document.documentElement.classList.contains('qo-reveal')
            }""")
    print('PASS live theme and text size in both directions, search, favorite, progress and banner retained',flush=True)
    # A change made in another tab should be visible inside Office without resetting an editor.
    sel('.tile.docx').click()
    office.get_by_role('button',name='Lưu',exact=True).click()
    sel('#paper').press('Control+Home')
    office.keyboard.insert_text('Giữ nguyên nội dung khi đổi giao diện')
    before=style(office,'#paper','color fontSize backgroundColor fontFamily')
    lab.evaluate("""()=>{
      localStorage.setItem('quanh-appearance-v1','light');
      localStorage.setItem('thpt-ui-v3',JSON.stringify({textSize:1,favorites:['ohm']}));
    }""")
    expect(sel('html')).to_have_attribute('data-theme','light')
    expect(sel('body')).to_have_css('font-size','16px')
    sel('#top .settings-button').click()
    sel('[data-pref=theme][value=dark]').click()
    sel('[data-pref=scale][value="1.15"]').click()
    assert style(office,'#paper','color fontSize backgroundColor fontFamily')==before
    sel('[data-pref=language][value=en]').click()
    expect(sel('html')).to_have_attribute('lang','en')
    expect(sel('#paper')).to_contain_text('Giữ nguyên nội dung')
    assert style(office,'#paper','color fontSize backgroundColor fontFamily')==before
    for lang in ['en','vi']:
        if lang=='vi':
            sel('#top .settings-button').click()
            sel('[data-pref=language][value=vi]').click()
            expect(sel('html')).to_have_attribute('lang','vi')
        for w in [320,390,768,1366]:
            office.set_viewport_size({'width':w,'height':790})
            sel('#paper').wait_for()
            assert office.evaluate('document.documentElement.scrollWidth<=innerWidth'),('editor',w)
            sel('#top .settings-button').click()
            assert sel('dialog').evaluate('e=>e.scrollWidth<=e.clientWidth'),('dialog',w)
            assert sel('dialog .choice').evaluate_all('els=>els.every(e=>e.scrollWidth<=e.clientWidth)'),('choices',w)
            office.keyboard.press('Escape')
        sel('#top .back').click()
        sel('.tile.docx').wait_for()
        for w in [320,390,768,1366]:
            office.set_viewport_size({'width':w,'height':790})
            assert office.evaluate('document.documentElement.scrollWidth<=innerWidth'),('home',w)
            if w<900:
                sel('aside .browse').click()
                expect(sel('aside a[href="#templates"]')).to_be_visible()
                office.keyboard.press('Escape')
                expect(sel('aside a[href="#templates"]')).to_be_hidden()
        sel('.entry .file').first.click()
        sel('#paper').wait_for()
    assert not errors,errors
    print('PASS live updates, document colors, Vietnamese/English, menu and dialog at 320/390/768/1366')
    browser.close()
