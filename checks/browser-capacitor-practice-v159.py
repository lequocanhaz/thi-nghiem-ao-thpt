"""python -B checks/browser-capacitor-practice-v159.py local|BASE_URL CHROME_PATH [WIDTH ...]"""
import json
import runpy
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
PARTS = 'selector resistor capacitor meter'.split()


def test(page, base, width):
    lab = 'capacitor'
    KEY = 'quanh-practice-capacitor-v1'
    q = page.locator
    mobile, english = width < 600, width == 390
    if english:
        page.add_init_script("localStorage.setItem('quanh.locale.v1','en-US')")
    touch = page.context.new_cdp_session(page) if mobile else None
    root, canvas = q('#practiceApparatus'), q('.tw-stage canvas')
    rows, record = q('#practiceRows tr'), q('[data-practice-action=record]')

    play = q('[data-tw-play]')
    led = q('[data-tw-led]')

    def signal(direction):
        expect(led).to_have_attribute('data-signal', direction)
        return float(led.evaluate("e=>e.style.getPropertyValue('--light')"))

    def lens_colour():
        # Read the actual WebGL frame at the projected LED, before buffer swap.
        canvas.scroll_into_view_if_needed()
        page.wait_for_timeout(650)
        return canvas.evaluate("""c=>new Promise(done=>{
            document.querySelector('[data-practice-quality]').dispatchEvent(new Event('change'))
            requestAnimationFrame(()=>{
                const [x,y]=JSON.parse(c.dataset.points).led
                const scale=c.width/c.clientWidth
                const ctx=document.createElement('canvas').getContext('2d')
                const d=c.width*.045
                ctx.imageSmoothingQuality='high'
                ctx.drawImage(c,x*scale-d/2,y*c.height/c.clientHeight-d/2,d,d,1,1,1,1)
                done([...ctx.getImageData(1,1,1,1).data].slice(0,3))
            })
        })""")

    def mode(name):
        press(q('[data-rc-mode='+name+']'))

    def at(n):
        press(q(f'[data-rc-at="{n}"]'))

    def press(button):
        button.tap() if mobile else button.click()

    def run():
        return json.loads(page.evaluate('key=>localStorage.getItem(key)', KEY))['runs'][-1]

    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert root.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert canvas.evaluate("c=>c.getContext('webgl2')?.isContextLost()===false")

    def points():
        canvas.scroll_into_view_if_needed()
        canvas.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
        return json.loads(canvas.get_attribute('data-points'))

    def tap(key):
        x, y = points()[key]
        (canvas.tap if mobile else canvas.click)(position={'x': x, 'y': y})

    def drag(start, end):
        rect = canvas.bounding_box()
        x, y = start
        dx, dy = end
        if touch:
            for i in range(7):
                point = {'x': rect['x'] + x + i*(dx-x)/6, 'y': rect['y'] + y + i*(dy-y)/6}
                touch.send('Input.dispatchTouchEvent', {
                    'type': 'touchMove' if i else 'touchStart', 'touchPoints': [point]})
            page.wait_for_timeout(140)
            touch.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            page.wait_for_timeout(280)
        else:
            page.mouse.move(rect['x']+x, rect['y']+y)
            page.mouse.down()
            page.mouse.move(rect['x']+dx, rect['y']+dy, steps=6)
            page.mouse.up()

    page.goto(base+'/index.html#main', wait_until='domcontentloaded')
    query = 'charging capacitor' if english else 'nap va phong tu dien' if mobile else 'nạp và phóng tụ điện'
    q('#search').fill(query)
    link = q(f'.card-open[href="#lab/{lab}"]')
    expect(link).to_be_visible(timeout=20000)
    press(link)
    expect(root).to_have_attribute('data-practice-shown', '3d', timeout=60000)
    expect(canvas).to_be_visible()
    expect(q('#lessonTitle')).to_contain_text('apacitor' if english else 'tụ điện')
    expect(q('[data-practice-action=csv],[data-practice-action=json],[data-practice-action=import]')).to_have_count(0)
    fits()
    if not mobile:
        quality = q('[data-practice-quality]')
        for value, size in [('4k', [3840, 2160]), ('fhd', [1920, 1080])]:
            quality.select_option(value)
            assert canvas.evaluate('c=>[c.width,c.height]') == size
            fits()
        quality.select_option('auto')
        press(q('details:has(#practicePrediction) > summary'))
        q('#practicePrediction').fill('τ = 2 s')

    before = points()['selector']
    rect = canvas.bounding_box()
    drag((35, 25), (rect['width']*.63, 25))
    assert points()['selector'] != before
    press(q('[data-practice-fit]'))
    assert all(abs(a-b) < 2 for a, b in zip(points()['selector'], before))
    press(q('[data-tw-part=meter]'))
    expect(q('[data-tw-count]')).to_have_text('0 / 4')
    for i,key in enumerate(PARTS):
        if i==0:
            start = points()[key]
            drag(start, json.loads(canvas.get_attribute('data-drop')))
        elif i==1:
            press(q('[data-tw-pin]'))
        elif i==2 and not mobile:
            canvas.press('Space')
        else:
            press(q('[data-tw-next]'))
        expect(q('[data-tw-count]')).to_have_text(f'{i+1} / 4', timeout=3000)
    page.wait_for_timeout(600)
    fits()
    assert run()['state']['kit']==4
    assert signal('off')==0
    mode('charge')
    assert run()['state']['switchMode']=='off'
    expect(record).to_be_disabled()
    def wire(lead,terminal):
        pts=points()
        drag(pts[lead],pts[terminal])
        assert run()['state']['links'][lead] == terminal,(lead, terminal,run()['state'],pts)
    wire('orange','output')
    mode('charge')
    expect(record).to_be_disabled()
    assert run()['state']['switchMode']=='off'
    assert signal('off')==0
    wire('orange','common')
    wire('blue','positive')
    wire('probe','ground')
    mode('charge')
    at(1)
    expect(record).to_be_disabled()
    expect(q('[data-tw-voltage]')).to_have_text('—')
    assert signal('off')==0
    press(q('[data-tw-reset]'))
    wire('probe','positive')
    expect(q('[data-tw-loop]')).to_be_disabled()
    wire('red','cathode')
    mode('discharge')
    assert run()['state']['switchMode']=='off'
    expect(record).to_be_disabled()
    wire('black','anode')
    mode('discharge')
    assert run()['state']['switchMode']=='off'
    assert signal('off')==0
    expect(q('[data-tw-note]')).to_contain_text('Reversed' if english else 'ngược cực')
    # Repair the reversed pair, temporarily sharing LED+.
    wire('red','anode')
    mode('discharge')
    assert run()['state']['switchMode']=='off'
    wire('black','cathode')
    expect(q('[data-tw-loop]')).to_be_enabled()
    fits()
    press(q('[data-tw-focus]'))
    page.wait_for_timeout(600)
    expect(q('[data-tw-focus]')).to_have_attribute('aria-pressed','true')
    press(q('[data-practice-fit]'))
    page.wait_for_timeout(280)
    tap('lever')
    assert run()['state']['switchMode']=='charge'
    page.wait_for_timeout(320)
    press(play)
    assert run()['state']['quarters']>0
    at(0)
    assert signal('off')==0
    at(1)
    assert signal('off')==0
    expect(record).to_be_enabled()
    expect(q('[data-tw-voltage]')).to_have_text('3.793' if english else '3,793')
    tap('led')
    expect(led).to_have_attribute('aria-pressed','true')
    dark = lens_colour()
    if not mobile:
        x,y=points()['led']
        canvas.click(position={'x':x,'y':y-canvas.bounding_box()['width']*.048})
    else:
        press(led)
    expect(led).to_have_attribute('aria-pressed','false')
    press(record)
    expect(rows).to_have_count(1)
    expect(record).to_be_disabled()
    assert run()['readings'][0]['values']==dict(mode=1,timeS=2,voltageV=3.793,currentMa=1.104,
        energyMj=7.192,supplyV=6,resistanceOhm=2000,capacitanceUf=1000)
    mode('off')
    assert signal('off')==0
    expect(q('[data-tw-voltage]')).to_have_text('3.793' if english else '3,793')
    mode('discharge')
    at(0)
    reverse = signal('discharge')
    assert abs(run()['state']['startV']-3.792723352971346)<1.e-10
    expect(q('[data-tw-current]')).to_have_text('-0.946' if english else '-0,946')
    press(led)
    bright=lens_colour()
    assert bright[0] > dark[0]+35 and bright[0]>bright[1]+45,(dark,bright)
    at(5)
    faint=signal('discharge')
    assert faint > 0
    dim=lens_colour()
    assert bright[0]>dim[0]+20,(bright,dim)
    at(10)
    assert signal('off')==0
    expect(q('[data-tw-voltage]')).to_have_text('1.900' if english else '1,900')
    at(1)
    assert reverse > signal('discharge') > faint
    press(led)
    press(q('[data-tw-i]'))
    press(record)
    assert run()['readings'][1]['values']==dict(mode=-2,timeS=2,voltageV=2.596,currentMa=-.348,
        energyMj=3.370,supplyV=6,resistanceOhm=2000,capacitanceUf=1000)
    previous=run()
    page.reload(wait_until='domcontentloaded')
    expect(root).to_have_attribute('data-practice-shown', '3d', timeout=60000)
    expect(rows).to_have_count(2)
    assert run()['readings']==previous['readings']
    assert run()['state']==previous['state']
    assert signal('discharge')>0
    expect(record).to_be_disabled()
    fits()
    if not mobile:
        expect(q('#practicePrediction')).to_have_value('τ = 2 s')
        mode('off')
        q('[data-tw-capacitanceUf]').press('Home')
        assert run()['state']['capacitanceUf']==1000
        press(q('[data-rc-lead=red]'))
        press(q('[data-rc-port=ground]'))
        assert run()['state']['links']['red']=='ground'
        mode('discharge')
        at(10)
        mode('off')
        q('[data-tw-capacitanceUf]').press('Home')
        assert run()['state']['capacitanceUf']==100
        q('[data-tw-resistanceOhm]').press('Home')
        q('[data-tw-rate]').select_option('1')
        press(q('[data-tw-loop]'))
        mode('charge')
        before_count=len(run()['events'])
        expect(q('[data-rc-mode=discharge]')).to_have_attribute('aria-pressed','true')
        expect(q('[data-rc-mode=charge]')).to_have_attribute('aria-pressed','true')
        press(play)
        assert len(run()['events'])==before_count+1
        assert run()['state']['startV']>0
        mode('off')
        press(q('[data-rc-lead=probe]'))
        press(q('[data-tw-detach]'))
        assert run()['state']['links']['probe'] is None
        press(q('[data-rc-lead=probe]'))
        press(q('[data-rc-port=output]'))
        assert run()['state']['links']['probe']=='output'
        canvas.press('n')
        at(1)
        expect(record).to_be_enabled()
        press(q('[data-tw-clear]'))
        expect(q('[data-tw-count]')).to_have_text('0 / 4')
        expect(rows).to_have_count(2)

    page.goto(base+'/index.html?qa=v159&q=capacitor#main', wait_until='domcontentloaded')
    q('#search').fill(query)
    for selector in (f'[data-thumb={lab}] img', '#dialog .preview-image img'):
        if selector.startswith('#dialog'):
            press(q(f'button[data-preview={lab}]'))
        picture = q(selector)
        expect(picture).to_have_attribute('src', f'previews/v159/{lab}.webp')
        picture.scroll_into_view_if_needed()
        expect(picture).to_have_js_property('naturalWidth', 640, timeout=30000)
        assert picture.evaluate('img=>img.naturalHeight') == 400
    print('PASS', lab, width, 'search, 3D assembly, wiring, reversal, open path, LED zoom and fading, charge, open, discharge, reload, previews', flush=True)


if __name__ == '__main__':
    address, chrome, *sizes = sys.argv[1:]
    with serve(address) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11', '--mute-audio'])
        for width in map(int, sizes or [1366,320,390]):
            errors = []
            page = browser.new_page(viewport=dict(width=width, height=820),
                                    has_touch=width<600, is_mobile=width<600, locale='vi-VN')
            page.set_default_timeout(20000)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            try:
                test(page, base, width)
                assert not errors, errors
            except Exception:
                print('FAILED', width, errors, page.locator('[data-tw-note],#practiceStatus').all_inner_texts(), flush=True)
                raise
            finally:
                page.context.close()
        browser.close()
