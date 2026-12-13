"""Exercise the actual primary page, including the PNG exporter, on Chromium."""
import argparse
import math
from pathlib import Path
import struct
from playwright.sync_api import sync_playwright, expect

sizes = [(320,568),(360,800),(390,844),(430,932),(768,1024),(1366,768),
         (1440,900),(1920,1080),(2560,1440),(3840,2160)]


def check(browser, args):
    context = browser.new_context(viewport={'width':1440,'height':900},accept_downloads=True)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda problem: errors.append(str(problem)))
    page.goto(args.url.rstrip('/')+'/index.html?q=ohm#lab/ohm', wait_until='commit')
    canvas = page.locator('[data-practice-canvas]')
    quality = page.locator('[data-practice-quality]')
    expect(quality).to_be_visible(timeout=50000)
    expect(canvas).to_be_visible()
    assert page.evaluate("""async () => {
      await document.fonts.ready;
      return [400,600,700].every(weight=>[...document.fonts].some(f=>f.family.includes('Be Vietnam Pro')
        && Number(f.weight)===weight && f.status==='loaded'));
    }""")
    for w,h in sizes:
        page.set_viewport_size({'width':w,'height':h})
        page.wait_for_function("() => document.documentElement.scrollWidth <= innerWidth+1")
        page.evaluate('() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
        rect = canvas.bounding_box()
        assert min(rect['width'],rect['height'])>200,rect
        if w<600:
            expect(page.locator('.practice-screen-label:visible')).to_have_count(4)
        print('PASS layout',w,h,flush=True)
    page.set_viewport_size({'width':1440,'height':900})
    for mode,cap in [('eco',960),('hd',1280),('fhd',1920),('qhd',2560),('4k',3840)]:
        quality.select_option(mode)
        dims=canvas.evaluate("""c=>{const g=c.getContext('webgl2');return [g.drawingBufferWidth,g.drawingBufferHeight]}""")
        assert .91*cap<=max(dims)<=cap+1,(mode,dims)
        print('PASS native WebGL buffer',mode,dims,flush=True)
    quality.select_option('auto')
    for lead,terminal in [('source','ammeterP'),('ammeter','resistorP'),('return','sourceN'),
                          ('voltageP','resistorP'),('voltageN','resistorN')]:
        page.locator('[data-ohm-lead="'+lead+'"]').click()
        page.locator('[data-ohm-target]').select_option(terminal)
        page.locator('[data-ohm-connect]').click()
    page.locator('[data-ohm-switch]').click()
    expect(page.locator('[data-practice-action=record]')).to_be_enabled()
    page.locator('[data-practice-fit]').click()
    page.wait_for_timeout(700)
    with page.expect_download(timeout=35000) as download:
        page.locator('[data-capture]').click()
    png=args.out/'ohm-4k.png'
    download.value.save_as(png)
    data=png.read_bytes()
    assert data[:8]==bytes.fromhex('89504e470d0a1a0a') and struct.unpack('>II',data[16:24])==(3840,2160)
    assert len(data)>150000
    print('PASS 4K PNG',len(data),flush=True)
    expect(page.locator('[data-practice-action=record]')).to_be_enabled()
    page.locator('[data-expand]').click()
    expect(page.locator('[data-expand]')).to_have_attribute('aria-pressed','true')
    page.locator('[data-expand]').click()
    expect(page.locator('[data-expand]')).to_have_attribute('aria-pressed','false')
    canvas.focus()
    for i in range(27):
        canvas.press('ArrowRight')
    canvas.screenshot(path=args.out/'rear.png')
    canvas.press('Home')
    for tool in ['A','V','board']:
        page.locator('[data-closeup="'+tool+'"]').click()
        canvas.screenshot(path=args.out/(tool+'.png'))
    page.locator('[data-practice-fit]').click()
    canvas.screenshot(path=args.out/'complete.png')
    if not args.skip_timing:
        dt=canvas.evaluate("""c=>new Promise(resolve=>{
           let start,previous;const frames=[];
           function sample(now){
             if(start==null)start=now;else frames.push(now-previous);
             previous=now;
             c.dispatchEvent(new KeyboardEvent('keydown',{key:frames.length%26<13?'ArrowLeft':'ArrowRight'}));
             if(now-start<10000)requestAnimationFrame(sample);else resolve(frames);
           }
           requestAnimationFrame(sample);
        })""")
        print('10 s orbit, browser',browser.version,'frames',len(dt),'FPS',round(1000*len(dt)/sum(dt),2),
              'p95 interval ms', round(sorted(dt)[math.ceil(len(dt)*.95)-1],2),flush=True)
    assert not errors,errors
    context.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4194')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--angle',default='d3d11')
    parser.add_argument('--skip-timing',action='store_true')
    args=parser.parse_args()
    args.out.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium,args=['--use-angle='+args.angle])
        try:
            check(browser,args)
        finally:
            browser.close()
