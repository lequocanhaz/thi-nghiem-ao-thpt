"""Run python -B checks/browser-readability-v174.py local|BASE_URL CHROME [WIDTH ...]."""
import os
import runpy
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
sizes = {1366: 768, 1024: 768, 768: 1024, 390: 844, 320: 640}
out = os.environ.get('LAB_SCREENSHOTS')


def check(page, base, width):
    page.goto(base + '/index.html', wait_until='domcontentloaded', timeout=90000)
    q = page.locator
    expect(q('header.shared-header-v80')).to_be_visible()
    expect(q('#cards .experiment-card').first).to_be_visible()
    page.evaluate('document.fonts.ready.then(()=>true)')
    for selector in ('.header .brand', '[data-header-item=library]', '[data-header-item=books]',
                     '#openAssistant', '#openAccount', '#headerUtilities summary',
                     '.banner-actions a.primary', '.banner-resume', '.banner-expand'):
        expect(q(selector)).to_be_in_viewport(ratio=0.99)

    if out:
        page.screenshot(path=str(Path(out) / f'{width}-hero.png'))
    q('.banner-actions a.primary').click()
    expect(q('#search')).to_be_in_viewport()
    limits = {'#search': 16, '.banner-actions a': 16, '.card-purpose': 16,
              '.card-body h3': 23, '.card-open > span': 15, '.preview-button > span': 15,
              '.card-topic': 14}
    check_type = """limits=>{
        const errors=[], fonts={}, cards=document.querySelectorAll('#cards .experiment-card');
        if(document.documentElement.scrollWidth>innerWidth+1)errors.push('page overflow');
        for(const [selector,min] of Object.entries(limits)){
            const els=[...document.querySelectorAll(selector)];
            const count=selector==='#search'?1:selector==='.banner-actions a'?2:cards.length;
            if(els.length!==count)errors.push(selector+' count '+els.length);
            fonts[selector]=Math.min(...els.map(el=>parseFloat(getComputedStyle(el).fontSize)));
            if(fonts[selector]<min)errors.push(selector+' below '+min+'px');
            for(const el of els){
                const box=el.getBoundingClientRect();
                if(!box.width||!box.height||box.left < -1||box.right>innerWidth+1 ||
                   getComputedStyle(el).visibility!=='visible')errors.push(selector+' hidden or off screen');
            }
        }
        for(const card of cards){
            const bounds=card.getBoundingClientRect();
            for(const btn of card.querySelectorAll('.card-open,.preview-button,.favorite-button')){
                const b=btn.getBoundingClientRect();
                if(!b.width||!b.height||b.left<bounds.left-1||b.right>bounds.right+1||
                   b.top<bounds.top-1||b.bottom>bounds.bottom+1||btn.scrollHeight>btn.clientHeight+1||
                   btn.scrollWidth>btn.clientWidth+1)
                    errors.push(btn.className+' clipped');
            }
        }
        return {fonts,errors};
    }"""
    report = page.evaluate(check_type, limits)
    assert not report['errors'], (width, report)
    if out:
        q('#library').evaluate("el=>el.scrollIntoView({behavior:'instant',block:'start'})")
        q('.card-image img').first.evaluate('el=>el.decode()')
        page.screenshot(path=str(Path(out) / f'{width}-library.png'))
        q('.experiment-card').first.evaluate("el=>el.scrollIntoView({behavior:'instant',block:'center'})")
        page.screenshot(path=str(Path(out) / f'{width}-cards.png'))

    def controls():
        problems = page.evaluate("""()=> {
            const errors=[];
            if (document.documentElement.scrollWidth>innerWidth+1)errors.push('page overflow');
            const min=innerWidth>900?16:14;
            for (const [selector,size] of Object.entries({
                'header nav>a, #openAssistant span':min, '#gradeFilter, #search':16,
                '.filters button, .catalog-refine summary, #resultCount':15,
                '.topic-chips button, .card-badges span, .interaction-tag':14
            })) {
                const els=[...document.querySelectorAll(selector)].filter(el=>el.offsetWidth);
                if(!els.length)errors.push('missing '+selector);
                for(const el of els) {
                    if(parseFloat(getComputedStyle(el).fontSize)<size)errors.push(selector+' too small');
                    if(el.scrollWidth>el.clientWidth+1||el.scrollHeight>el.clientHeight+1)
                        errors.push(selector+' clipped');
                }
            }
            return [...new Set(errors)];
        }""")
        assert not problems, (width, problems)

    controls()
    q('#headerUtilities summary').click()
    q('#appearanceToggle').click()
    expect(q('html')).to_have_attribute('data-appearance', 'dark')
    page.keyboard.press('Escape')
    q('#headerUtilities summary').click()
    q('#headerUtilities [data-locale="en-US"]').click()
    expect(q('#gradeFilter option[value="10"]')).to_have_text('Grade 10')
    controls()
    q('#search').fill('ohm')
    expect(q('.card-open[href="#lab/ohm"]')).to_be_visible()
    expect(q('#cards .experiment-card')).to_have_count(1)
    english = page.evaluate(check_type, limits)
    assert not english['errors'], (width, english)
    print('PASS readability', width, 'VI/light + EN/dark', report['fonts'], flush=True)


if __name__ == '__main__':
    where, chrome, *widths = sys.argv[1:]
    expect.set_options(timeout=20000)
    if where == 'local':
        from http.server import SimpleHTTPRequestHandler
        SimpleHTTPRequestHandler.protocol_version = 'HTTP/1.1'
    with serve(where) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--mute-audio'])
        for width in map(int, widths or sizes):
            page = browser.new_page(viewport=dict(width=width, height=sizes.get(width, 900)),
                                    is_mobile=width < 600, has_touch=width < 600, locale='vi-VN')
            try:
                check(page, base, width)
            finally:
                page.context.close()
        browser.close()
