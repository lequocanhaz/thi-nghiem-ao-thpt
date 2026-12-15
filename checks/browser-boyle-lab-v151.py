"""python -B checks/browser-boyle-lab-v151.py local|BASE_URL CHROME_PATH [WIDTH ...]"""
import json
from pathlib import Path
import runpy
import sys

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
KEY = 'quanh-practice-boyle-lab-v1'
OLD = 'quanh-practice-boyle-v1'
PARTS = 'base cylinder piston gauge tube probe valve'.split()


def test(page, base, width):
    q = page.locator
    mobile, english = width < 600, width == 390
    sep = '.' if english else ','
    if english:
        page.add_init_script("localStorage.setItem('quanh.locale.v1','en-US')")
    root, canvas = q('#practiceApparatus'), q('.by-stage canvas')
    record, rows = q('[data-practice-action=record]'), q('#practiceRows tr')
    note = q('[data-by-note]')
    touch = page.context.new_cdp_session(page) if mobile else None

    def press(button):
        button.tap() if mobile else button.click()

    def saved(key=KEY):
        return page.evaluate('key=>localStorage.getItem(key)',key)

    def run():
        return json.loads(saved())['runs'][-1]

    def phase(name):
        expect(root).to_have_attribute('data-by-phase',name,timeout=10000)

    def step(n):
        expect(root).to_have_attribute('data-by-step',str(n))

    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert root.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert canvas.evaluate("c=>c.getContext('webgl2')?.isContextLost()===false")

    def position():
        canvas.scroll_into_view_if_needed()
        canvas.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
        return canvas.bounding_box()

    def drag(rect,start,end,cancel=False):
        x,y = start
        dx,dy = end
        if touch:
            def send(name,pts):
                touch.send('Input.dispatchTouchEvent',{'type':name,'touchPoints':pts})
            for i in range(7):
                point = {'x':rect['x']+x+i*(dx-x)/6,'y':rect['y']+y+i*(dy-y)/6}
                send('touchMove' if i else 'touchStart',[point])
            # Lift after stopping over the target. Separate the drag from the next tap.
            page.wait_for_timeout(140)
            send('touchEnd',[])
            page.wait_for_timeout(280)
        else:
            page.mouse.move(rect['x']+x,rect['y']+y)
            page.mouse.down()
            page.mouse.move(rect['x']+dx,rect['y']+dy,steps=6)
            if cancel:
                canvas.evaluate("c=>c.dispatchEvent(new PointerEvent('pointercancel',{pointerId:1}))")
            page.mouse.up()

    def point(part,target=None):
        rect = position()
        x,y = json.loads(canvas.get_attribute('data-points'))[part]
        assert 0<x<rect['width'] and 0<y<rect['height'], (part,x,y,rect)
        if target == 'drop':
            drag(rect,(x,y),json.loads(canvas.get_attribute('data-drop')))
        elif target == 'wrong':
            drag(rect,(x,y),(rect['width']*.72,rect['height']*.12))
        elif part == 'piston' and target:
            a,b = json.loads(canvas.get_attribute('data-range'))
            fraction = (target-60)/45
            drag(rect,(x,y),(x+(b[0]-a[0])*fraction,y+(b[1]-a[1])*fraction))
        else:
            (canvas.tap if mobile else canvas.click)(position={'x':x,'y':y})

    def collect(n,volume,reference=60):
        phase('ready')
        p = round(100*reference/volume,1)
        pv = round(p*volume,1)
        expect(q('[data-by-v]')).to_have_text(str(volume))
        for key,value in [('p',p),('pv',pv),('t',27)]:
            expect(q('[data-by-'+key+']')).to_have_text(f'{value:.1f}'.replace('.',sep))
        expect(record).to_be_enabled()
        press(record)
        phase('recorded')
        expect(rows).to_have_count(n)
        expect(record).to_be_disabled()
        values=run()['readings'][-1]['values']
        assert values==dict(pressureKPa=p,volumeMl=volume,tempC=27,inverseVolume=1/volume,
                            product=pv,referenceMl=reference),values
        fits()

    page.goto(base+'/index.html',wait_until='domcontentloaded')
    q('#search').fill('pressure gauge' if english else 'boi lo')
    entry=q('[data-thumb=boyle] img')
    expect(entry).to_be_visible(timeout=20000)
    entry.scroll_into_view_if_needed()
    expect(entry).to_have_js_property('naturalWidth',640,timeout=15000)
    entry.evaluate('img=>img.decode()')
    assert entry.evaluate('img=>[img.naturalWidth,img.naturalHeight]') == [640,400]
    link=q('.experiment-card .card-open').first
    expect(link).to_have_attribute('href','#lab/boyle')
    press(link)
    expect(root).to_have_attribute('data-practice-shown','3d',timeout=48000)
    expect(q('#lessonTitle')).to_contain_text('Boyle')
    fits()
    step(0)
    if not mobile:
        for value,dim in [('4k',[3840,2160]),('fhd',[1920,1080])]:
            q('[data-practice-quality]').select_option(value)
            assert canvas.evaluate('e=>[e.width,e.height]') == dim
            fits()
        q('[data-practice-quality]').select_option('auto')
    rect=position()
    before=canvas.get_attribute('data-points')
    drag(rect,(40,35),(rect['width']*.67,35))
    expect(canvas).not_to_have_attribute('data-points',before)
    press(q('[data-practice-fit]'))
    position()
    fitted=json.loads(canvas.get_attribute('data-points'))['base']
    assert all(abs(a-b)<2 for a,b in zip(fitted,json.loads(before)['base'])),fitted
    press(q('[data-by-part=gauge]'))
    step(0)
    expect(note).to_have_class('by-warning')
    for i,part in enumerate(PARTS):
        expect(record).to_be_disabled()
        if part=='tube':
            point(part,'wrong')
            step(i)
            expect(note).to_have_class('by-warning')
            point(part,'drop')
        elif part=='cylinder':
            point(part,'drop')
        elif part=='gauge' and not mobile:
            canvas.press('Space')
        elif part=='probe':
            press(q('[data-by-pin]'))
        else:
            point(part)
        step(i+1)
    collect(1,60)
    point('piston',30)
    phase('settling')
    expect(record).to_be_disabled()
    expect(rows).to_have_count(1)
    collect(2,30)
    for i,v in enumerate([40,20,60],3):
        press(q(f'[data-by-set="{v}"]'))
        collect(i,v)
    assert run()['readings'][0]['values']==run()['readings'][4]['values']
    point('valve')
    phase('open')
    expect(record).to_be_disabled()
    if mobile:
        press(q('[data-by-set="50"]'))
    else:
        q('[data-by-slider]').press('End')
        expect(q('[data-by-v]')).to_have_text('65')
        expect(q('[data-by-nudge="1"]')).to_be_disabled()
        press(q('[data-by-set="50"]'))
    expect(q('[data-by-p]')).to_have_text('100'+sep+'0')
    press(q('[data-by-valve]'))
    press(q('[data-by-set="20"]'))
    collect(6,20,50)
    press(q('#practiceGraph > summary'))
    expect(q('#practiceAxisX')).to_have_value('inverseVolume')
    expect(q('#practiceAxisY')).to_have_value('pressureKPa')
    expect(q('#practicePlot circle')).to_have_count(6)
    previous=run()
    page.reload(wait_until='domcontentloaded')
    expect(root).to_have_attribute('data-practice-shown','3d',timeout=48000)
    expect(rows).to_have_count(6)
    assert run()==previous
    phase('recorded')
    expect(record).to_be_disabled()
    if not mobile:
        # Exercise the rotating grip, a cancelled drag and a stroke from the back.
        press(q('[data-by-reset]'))
        phase('ready')
        rect=position()
        x,y=json.loads(canvas.get_attribute('data-points'))['grip']
        end=(x-rect['width']*.09,y)
        drag(rect,(x,y),end,cancel=True)
        phase('ready')
        expect(q('[data-by-v]')).to_have_text('60')
        drag(rect,(x,y),end)
        phase('ready')
        v=run()['state']['volume']
        assert 44<=v<=50,v
        expect(q('[data-by-p]')).to_have_text(f'{6000/v:.1f}'.replace('.',sep))
        press(q('[data-by-reset]'))
        rect=position()
        drag(rect,(40,35),(40+rect['height']*.5/.70,35))
        position()
        reverse=json.loads(canvas.get_attribute('data-points'))
        assert reverse['gauge'][0]>reverse['piston'][0]
        point('piston',30)
        phase('ready')
        expect(q('[data-by-p]')).to_have_text('200'+sep+'0')
        press(q('[data-practice-fit]'))
        press(q('[data-by-valve]'))
        phase('open')
        q('[data-by-slider]').press('End')
        press(q('[data-by-valve]'))
        press(q('[data-by-set="20"]'))
        phase('ready')
        expect(q('[data-by-p]')).to_have_text('325'+sep+'0')
    press(q('[data-by-clear]'))
    step(0)
    expect(rows).to_have_count(6)
    fits()
    if not mobile:
        press(q('#practiceStudy > summary'))
        press(q('#practiceStudy a[href="#lab/boyle?measure=litre"]'))
        expect(q('[data-gas-volume]')).to_be_visible()
        expect(rows).to_have_count(0)
        press(record)
        expect(rows).to_have_count(1)
        old=saved(OLD)
        assert json.loads(old)['runs'][-1]['readings'][-1]['values']['volumeL']==6
        press(q('#practiceStudy > summary'))
        press(q('#practiceStudy a[href="#lab/boyle"]'))
        expect(root).to_have_attribute('data-practice-shown','3d',timeout=48000)
        expect(rows).to_have_count(6)
        with page.expect_download() as download:
            press(q('[data-practice-action=previous-practice]'))
        assert download.value.path().read_text(encoding='utf8')==old==saved(OLD)
    print('PASS',width,'Boyle, search, orbit, assembly, piston, valve, six readings, graph, repeat, reload',flush=True)


if __name__=='__main__':
    address, chrome, *sizes = sys.argv[1:]
    with serve(address) as base,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=['--use-angle=d3d11'])
        for width in map(int,sizes or [1366,320,390]):
            errors=[]
            page=browser.new_page(viewport=dict(width=width,height=820),has_touch=width<600,is_mobile=width<600,locale='vi-VN')
            page.set_default_timeout(22000)
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
            try:
                test(page,base,width)
                assert not errors,errors
            except Exception:
                print('FAILED',width,errors,page.locator('[data-by-note],#practiceStatus').all_inner_texts(),flush=True)
                raise
            finally:
                page.context.close()
        browser.close()
