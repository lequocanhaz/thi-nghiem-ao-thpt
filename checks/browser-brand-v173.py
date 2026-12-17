"""Run python -B checks/browser-brand-v173.py local|BASE_URL CHROME [WIDTH ...]."""
import base64
import os
import re
import runpy
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
out = os.environ.get('LAB_SCREENSHOTS')


def inspect_brand(page, base, width):
    q = page.locator

    def visit(path):
        page.goto(base + '/' + path, wait_until='domcontentloaded')
        expect(q('link[rel="icon"]').first).to_have_attribute('href', re.compile(r'brand/quanh-mark\.svg(?:\?v=173)?$'))
        page.evaluate("""async () => {
          const icon = new Image();
          icon.src = document.querySelector('link[rel="icon"]').href;
          await icon.decode();
        }""")
        if path.startswith(('index','books')):
            expect(q('header.shared-header-v80')).to_be_visible()
            expect(q('.brand-wordmark')).to_have_css('font-weight', '800')
            expect(q('.brand-wordmark b')).to_have_css('font-weight', '450')
        page.evaluate('document.fonts.ready.then(()=>true)')

    def toggle(mode):
        q('#headerUtilities summary').click()
        q('#appearanceToggle').click()
        expect(q('html')).to_have_attribute('data-appearance', mode)
        page.keyboard.press('Escape')

    def mark(name, dark, selector='.brand'):
        image = q(selector + '>img')
        expect(image).to_have_attribute('src', re.compile(r'quanh-(?:mark|logo)\.svg'))
        image.evaluate('img=>img.decode()')
        # Inspect the rendered pixels, including CSS overrides. Use the browser's
        # PNG decoder so the same checks run without a local Pillow installation.
        png = image.screenshot(animations='disabled')
        pixels = page.evaluate("""async ([png,dark])=>{
            const img=new Image();
            img.src='data:image/png;base64,'+png;
            await img.decode();
            const c=document.createElement('canvas');
            c.width=img.width; c.height=img.height;
            const ctx=c.getContext('2d');
            ctx.drawImage(img,0,0);
            const p=ctx.getImageData(0,0,c.width,c.height).data;
            return (dark?[[251,251,249],[255,120,54]]:[[18,21,28],[242,88,19]]).map(rgb=>{
                let hits=0;
                for(let i=0;i<p.length;i+=4)if(rgb.every((v,j)=>Math.abs(p[i+j]-v)<6))hits++;
                return hits;
            });
        }""", [base64.b64encode(png).decode(), dark])
        if out:
            q(selector).screenshot(path=str(Path(out) / f'{width}-{name}.png'), animations='disabled')
        assert min(pixels) >= 3, (width, name, 'Q and orange disk pixel counts', pixels)
        assert q(selector).evaluate('a=>a.getBoundingClientRect().right<=innerWidth+1'), name

    visit('index.html')
    expect(q('#bannerTitle')).to_be_visible()
    mark('home', True)
    if out:
        page.screenshot(path=str(Path(out) / f'{width}-homepage.png'))
    mark('footer', False, '.footer-brand')
    toggle('dark')
    mark('home-night', True)
    mark('footer-night', True, '.footer-brand')
    if width >= 1000:
        q('#openAssistant').click()
        expect(q('.ai-assistant')).to_be_visible()
        mark('assistant', True, '.ai-avatar')
        q('.ai-assistant [data-ai="close"]').click()
    page.goto(base + '/index.html#lab/ohm')
    expect(q('#labSelect')).to_have_value('ohm')
    expect(q('#interactiveLabBody')).not_to_have_attribute('aria-busy', 'true', timeout=45000)
    page.evaluate("window.scrollTo({top:0,behavior:'instant'})")
    mark('lab-night', True)
    toggle('light')
    mark('lab', False)
    if width >= 1000:
        q('#openAssistant').click()
        expect(q('.ai-assistant')).to_be_visible()
        mark('assistant-day', False, '.ai-avatar')
        q('.ai-assistant [data-ai="close"]').click()
    visit('books.html?grade=10&page=4')
    mark('books', False)
    toggle('dark')
    mark('books-night', True)
    q('.reading-header .brand').click()
    expect(q('#bannerTitle')).to_be_visible()
    visit('about.html')
    mark('about', False, '.wordmark')
    if width >= 1000:
        visit('privacy.html')
        mark('privacy', False, '.privacy-header>a')
        visit('experiments/')
        mark('directory', False, '.wordmark')
        visit('experiments/ohm.html')
        mark('static-lab', False, '.wordmark')
    print('PASS logo', width, 'home, footer, lab, books, home link, about and favicon links', flush=True)


if __name__ == '__main__':
    where, chrome, *sizes = sys.argv[1:]
    expect.set_options(timeout=20000)
    if where == 'local':
        from http.server import SimpleHTTPRequestHandler
        SimpleHTTPRequestHandler.protocol_version = 'HTTP/1.1'
    with serve(where) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11', '--mute-audio'])
        for width in map(int, sizes or [1366, 390, 320]):
            page = browser.new_page(viewport=dict(width=width, height={390: 844, 320: 640}.get(width, 900)),
                                    is_mobile=width < 600, has_touch=width < 600, locale='vi-VN')
            page.set_default_timeout(20000)
            page.set_default_navigation_timeout(90000)
            try:
                inspect_brand(page, base, width)
            finally:
                page.context.close()
        browser.close()
