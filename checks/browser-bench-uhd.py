"""Render a single assembled WebGL apparatus at native UHD; leave the user's profile untouched."""
from pathlib import Path
import argparse
from playwright.sync_api import sync_playwright, expect

def capture(browser, base, lab, parts, output):
    context = browser.new_context(viewport={'width': 3840, 'height': 2160},
                                  locale='vi-VN', reduced_motion='reduce')
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    try:
        page.goto(base.rstrip('/')+'/#lab/'+lab, wait_until='commit', timeout=60000)
        host = page.locator('#practiceApparatus')
        canvas = host.locator('canvas[data-practice-canvas]')
        expect(canvas).to_be_visible(timeout=60000)
        assert page.evaluate('document.documentElement.scrollWidth <= 3841')
        for selector in parts:
            host.locator('['+selector+']').first.press('Enter')
        if parts:
            expect(page.locator('[data-practice-action=record]')).to_be_enabled(timeout=20000)
        quality = host.locator('[data-practice-quality]')
        if not quality.is_visible():
            host.locator('.practice-view-options summary').click()
        quality.select_option('4k')
        expect(canvas).to_have_attribute('data-quality','4k',timeout=20000)
        print(lab,'normal layout',canvas.get_attribute('data-buffer'), flush=True)
        # Match the native display aspect for the export. No resampling of the pixels.
        canvas.evaluate("""el=>{
            const stage=el.parentElement;
            stage.style.cssText='position:fixed!important;inset:0!important;width:100vw!important;height:100vh!important;border:0!important;border-radius:0!important;z-index:9000!important;';
            for(let n=stage.parentElement;n;n=n.parentElement){
              n.style.setProperty('container-type','normal','important');
              n.style.setProperty('transform','none','important');
              n.style.setProperty('contain','none','important');
            }
            scrollTo(0,0)
        }""")
        expect(canvas).to_have_attribute('data-buffer','3840×2160',timeout=20000)
        assert canvas.evaluate('e=>e.width===3840&&e.height===2160')
        page.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))')
        output.mkdir(parents=True,exist_ok=True)
        target = output / (lab+'-4k.png')
        page.screenshot(path=target,timeout=60000)
        assert target.stat().st_size > 100000
        assert not errors,errors
        print('PASS',lab,'3840×2160 WebGL',target,flush=True)
    finally:
        context.close()

if __name__ == '__main__':
    arg = argparse.ArgumentParser()
    arg.add_argument('--chromium',required=True)
    arg.add_argument('--url',default='http://127.0.0.1:4176')
    arg.add_argument('--out',type=Path,required=True)
    arg.add_argument('lab')
    arg.add_argument('parts',nargs='*')
    args = arg.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.chromium,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        try:
            capture(browser,args.url,args.lab,args.parts,args.out)
        finally:
            browser.close()
