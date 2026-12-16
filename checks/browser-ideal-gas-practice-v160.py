"""python -B checks/browser-ideal-gas-practice-v160.py local|BASE_URL CHROME_PATH [WIDTH ...]"""
import json
import runpy
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
PARTS = 'cylinder piston gauge heater hose'.split()


def test(page, base, width):
    lab = 'gas'
    KEY = 'quanh-practice-gas-v1'
    q = page.locator
    mobile, english = width < 600, width == 390
    if english:
        page.add_init_script("localStorage.setItem('quanh.locale.v1','en-US')")
    touch = page.context.new_cdp_session(page) if mobile else None
    root, canvas = q('#practiceApparatus'), q('.gas-stage canvas')
    rows, record = q('#practiceRows tr'), q('[data-practice-action=record]')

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
    query = 'ideal gas' if english else 'khi li tuong' if mobile else 'khí lí tưởng'
    q('#search').fill(query)
    link = q(f'.card-open[href="#lab/{lab}"]')
    expect(link).to_be_visible(timeout=20000)
    press(link)
    expect(root).to_have_attribute('data-practice-shown', '3d', timeout=60000)
    expect(canvas).to_be_visible()
    expect(q('[data-gas-next]')).to_be_enabled(timeout=60000)
    expect(q('#lessonTitle')).to_contain_text('deal gas' if english else 'Khí lí tưởng')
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
        q('#practicePrediction').fill('pV = const')

    def control(name):
        return q(f'[data-gas-{name}]')

    def state():
        return run()['state']

    def move(key, dy):
        x,y=points()[key]
        drag((x,y),(x,y+dy))
        page.wait_for_timeout(180)

    def steer(name,dx,dy):
        # Moving away from the target must move the actual 3D grip, not just
        # advance or rewind an automated assembly animation.
        x,y=points()[name]
        r=canvas.bounding_box()
        def point(a,b):
            return dict(x=r['x']+a,y=r['y']+b)
        first=point(x,y)
        if touch:
            touch.send('Input.dispatchTouchEvent',dict(type='touchStart',touchPoints=[first]))
        else:
            page.mouse.move(first['x'],first['y'])
            page.mouse.down()
        for ratio in (1,.55,1):
            end=point(x+dx*ratio,y+dy*ratio)
            if touch:
                touch.send('Input.dispatchTouchEvent',dict(type='touchMove',touchPoints=[end]))
            else:
                page.mouse.move(end['x'],end['y'],steps=3)
            px,py=points()[name]
            assert abs(px-x-dx*ratio)<3 and abs(py-y-dy*ratio)<3,(width,name,x,y,px,py,dx,dy,ratio)
            assert float(canvas.get_attribute('data-gas-lift'))>=0
        if touch:
            touch.send('Input.dispatchTouchEvent',dict(type='touchCancel',touchPoints=[]))
        else:
            page.mouse.up()
        page.wait_for_timeout(460)
        px,py=points()[name]
        assert abs(px-x)<1.5 and abs(py-y)<1.5,(name,x,y,px,py)

    def frames():
        canvas.scroll_into_view_if_needed()
        return canvas.evaluate("""c=>new Promise(done=>{
            const g=document.createElement('canvas').getContext('2d')
            g.canvas.width=220;g.canvas.height=160
            const imgs=[]
            function sample(){
                document.querySelector('[data-practice-quality]').dispatchEvent(new Event('change'))
                requestAnimationFrame(()=>{
                    g.drawImage(c,c.width*.38,c.height*.38,c.width*.22,c.height*.27,0,0,220,160)
                    imgs.push(g.canvas.toDataURL())
                    if(imgs.length<2)setTimeout(sample,280)
                    else done(imgs[0]!=imgs[1])
                })
            }
            sample()
        })""")

    def view(name):
        button=control('camera='+name)
        press(button)
        expect(button).to_have_attribute('aria-pressed','true')
        expect(canvas).to_have_attribute('data-camera',name)
        fits()
        # Camera buttons must not intercept gestures on the lid or the graph.
        assert canvas.evaluate("""c=>{
            const box=c.getBoundingClientRect()
            return Array.from(document.querySelectorAll('[data-gas-camera]')).every(b=>{
                const r=b.getBoundingClientRect()
                return r.bottom<=box.top+1||r.top>=box.bottom-1
            })
        }""")

    view('room')
    view('bench')
    expect(canvas).to_have_attribute('data-graph','p–V')
    assert canvas.get_attribute('data-cursor') is None
    press(control('part=gauge'))
    expect(control('count')).to_have_text('0 / 5')
    expect(control('note')).to_contain_text('cylinder' if english else 'xi lanh')
    expect(record).not_to_be_visible()
    for i, name in enumerate(PARTS):
        start=points()[name]
        drop=json.loads(canvas.get_attribute('data-drop'))
        if i==0:
            steer(name,-11 if mobile else -25,-18)
            drag(start, (start[0],start[1]-47))
            expect(control('count')).to_have_text('0 / 5')
        if i==2:
            # The gauge must not follow the pointer through the worktop.
            view('room')
            steer(name,-10 if mobile else -18,-17 if mobile else -20)
            origin=points()[name]
            drag(origin,(origin[0],canvas.bounding_box()['height']-3))
            page.wait_for_timeout(540)
            expect(control('count')).to_have_text('2 / 5')
            assert abs(points()[name][1]-origin[1])<1.5
            view('bench')
            steer(name,-10 if mobile else -18,-17 if mobile else -20)
            start=points()[name]
            drop=json.loads(canvas.get_attribute('data-drop'))
            if not mobile:
                rect=canvas.bounding_box()
                x,y=start
                page.mouse.move(rect['x']+x,rect['y']+y)
                page.mouse.down()
                for a,b in [(x,rect['height']-4),((x+drop[0])/2,(y+drop[1])/2),(x,rect['height']-4)]:
                    page.mouse.move(rect['x']+a,rect['y']+b,steps=6)
                    lift=float(canvas.get_attribute('data-gas-lift'))
                    assert lift>=0
                    if a!=x:assert lift>=1.10
                page.mouse.up()
                page.wait_for_timeout(460)
                expect(control('count')).to_have_text('2 / 5')
        if i==2 and width==1440:
            # Grab the dial. Drop it at its installed height above the foot.
            x,y=points()[name]
            h=canvas.bounding_box()['height']
            scale=min(h/14.6,canvas.bounding_box()['width']/34.79)
            drag((x,y),(drop[0],drop[1]-3.2*scale))
        elif i==2 and not mobile:
            page.mouse.move(rect['x']+x,rect['y']+y)
            page.mouse.down()
            page.mouse.move(rect['x']+x,rect['y']+rect['height']-4,steps=4)
            page.keyboard.press('Space')
            expect(control('count')).to_have_text('3 / 5')
            page.wait_for_timeout(530)
            seated=points()[name]
            page.mouse.up()
            page.wait_for_timeout(510)
            assert abs(points()[name][1]-seated[1])<1.5
            assert abs(seated[1]-start[1])>4
        elif i in (0,2,4):
            drag(start,drop)
        elif english and i==1:
            canvas.press('Space')
        elif i==3 and mobile:
            press(control('next'))
        else:
            tap(name)
        expect(control('count')).to_have_text(f'{i+1} / 5')
        page.wait_for_timeout(480)
    fits()
    expect(record).to_be_enabled()
    expect(control('rms')).to_have_text('433')
    assert state()['kit']==5
    expect(control('id=T')).to_be_disabled()
    expect(control('pump')).to_be_disabled()
    baseline=state()
    view('room')
    view('kit')
    view('chart')
    view('bench')
    tap('chart')
    expect(canvas).to_have_attribute('data-camera','chart')
    press(q('[data-practice-fit]'))
    expect(canvas).to_have_attribute('data-camera','bench')
    assert state()==baseline
    if not mobile:
        view('kit')
        assert frames(), 'atoms frozen'
        press(control('play'))
        assert not frames(), 'pause failed'
        press(control('trails'))
        expect(control('trails')).to_have_attribute('aria-pressed','false')
        press(control('impacts'))
        control('rate').select_option('0.25')
        press(control('play'))
        view('bench')
        old=points()['gauge']
        rect=canvas.bounding_box()
        drag((72,rect['height']*.88),(rect['width']*.52,rect['height']*.87))
        assert abs(points()['gauge'][0]-old[0])>8
        press(q('[data-practice-fit]'))
        assert abs(points()['gauge'][0]-old[0])<2
    press(record)
    expect(record).to_be_disabled()
    assert run()['readings'][0]['values']==dict(volumeL=6,pressureKPa=99.8,temperatureK=300,amountMol=.24)
    before=len(run()['events'])
    move('piston',38)
    assert state()['V']<6 and state()['P']>99.8, state()
    assert len(run()['events'])==before+1
    if not mobile:
        # Native range gesture with one committed measurement condition per drag.
        slider=control('id=V')
        slider.scroll_into_view_if_needed()
        rect=slider.bounding_box()
        page.mouse.click(rect['x']+rect['width']*.68,rect['y']+rect['height']*.5)
        assert state()['V']>6
    control('id=V').press('Home')
    assert state()['V']==2 and state()['T']==300
    control('id=V').press('Shift+ArrowRight')
    assert state()['V']==3
    press(record)
    expect(rows).to_have_count(2)
    assert run()['readings'][1]['values']==dict(volumeL=3,pressureKPa=199.5,temperatureK=300,amountMol=.24)
    expect(canvas).to_have_attribute('data-samples','2')
    assert json.loads(canvas.get_attribute('data-cursor'))==[3,state()['P']]
    press(control('lock=V'))
    expect(canvas).to_have_attribute('data-graph','p–T')
    expect(canvas).to_have_attribute('data-samples','1')
    move('thermometer',-30)
    assert state()['T']>300 and state()['V']==3
    before=state()['P']
    move('gauge',20)
    assert state()['V']==3 and state()['P']<before
    press(control('lock=P'))
    expect(canvas).to_have_attribute('data-graph','V–T')
    hold, temp=state()['P'],state()['T']
    control('id=T').press('Shift+ArrowUp')
    assert state()['P']==hold and state()['T']>temp
    assert json.loads(canvas.get_attribute('data-cursor'))==[state()['T'],state()['V']]
    tap('lever')
    assert canvas.get_attribute('data-cursor') is None
    expect(record).to_be_disabled()
    expect(control('pump')).to_be_enabled()
    press(control('pump'))
    assert state()['n']==.28
    press(control('vent'))
    assert state()['n']==.24
    press(control('valve'))
    expect(record).to_be_enabled()
    previous=run()
    page.reload(wait_until='domcontentloaded')
    expect(root).to_have_attribute('data-practice-shown','3d',timeout=60000)
    expect(rows).to_have_count(2)
    expect(control('play')).to_be_visible()
    assert run()['readings']==previous['readings']
    assert state()==previous['state']
    expect(canvas).to_have_attribute('data-graph','V–T')
    view('chart')
    view('bench')
    fits()
    if not mobile:
        expect(q('#practicePrediction')).to_have_value('pV = const')
        press(control('reset'))
        press(control('valve'))
        for _ in range(6):
            press(control('pump'))
        expect(control('pump')).to_be_disabled()
        press(control('valve'))
        control('id=V').press('Home')
        press(control('lock=V'))
        control('id=T').press('End')
        assert abs(state()['P']-997.7355)<.0001
        expect(control('value=P')).to_contain_text('997,7')
        press(control('clear'))
        expect(control('count')).to_have_text('0 / 5')
        expect(rows).to_have_count(2)

    page.goto(base+'/index.html?qa=v161&q=gas#main', wait_until='domcontentloaded')
    q('#search').fill(query)
    for selector in (f'[data-thumb={lab}] img', '#dialog .preview-image img'):
        if selector.startswith('#dialog'):
            press(q(f'button[data-preview={lab}]'))
        picture = q(selector)
        expect(picture).to_have_attribute('src', f'previews/v161/{lab}.webp')
        picture.scroll_into_view_if_needed()
        expect(picture).to_have_js_property('naturalWidth', 640, timeout=30000)
        assert picture.evaluate('img=>img.naturalHeight') == 400
    print('PASS', lab, width, 'search, 3D drag and assembly, four views, p–V/p–T/V–T plots, P/V/T, particles, gas valve, notebook, reload, previews', flush=True)


if __name__ == '__main__':
    address, chrome, *sizes = sys.argv[1:]
    with serve(address) as base, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=chrome, args=['--use-angle=d3d11', '--mute-audio'])
        for width in map(int, sizes or [1366,320,390]):
            errors = []
            page = browser.new_page(viewport=dict(width=width, height=820),
                                    has_touch=width<600, is_mobile=width<600, locale='vi-VN')
            page.set_default_timeout(30000)
            page.set_default_navigation_timeout(90000)
            page.on('pageerror', lambda e: errors.append(str(e)))
            page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
            try:
                test(page, base, width)
                assert not errors, errors
            except Exception:
                print('FAILED', width, errors, page.locator('[data-gas-note],#practiceStatus').all_inner_texts(), flush=True)
                raise
            finally:
                page.context.close()
        browser.close()
