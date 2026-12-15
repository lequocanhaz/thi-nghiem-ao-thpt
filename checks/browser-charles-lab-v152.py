"""python -B checks/browser-charles-lab-v152.py local|BASE_URL CHROME_PATH [WIDTH ...]"""
import json
from pathlib import Path
import runpy
import sys

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
KEY = 'quanh-practice-charles-lab-v1'
OLD = 'quanh-practice-isobaric-v1'
PARTS = 'base bath cylinder piston meter hose probe water valve'.split()


def test(page, base, width):
    q = page.locator
    mobile, english = width < 600, width == 390
    sep = '.' if english else ','
    if english:
        page.add_init_script("localStorage.setItem('quanh.locale.v1','en-US')")
    root, canvas = q('#practiceApparatus'), q('.ch-stage canvas')
    record, rows = q('[data-practice-action=record]'), q('#practiceRows tr')
    note = q('[data-ch-note]')
    touch = page.context.new_cdp_session(page) if mobile else None

    def press(button):
        button.tap() if mobile else button.click()

    def saved(key=KEY):
        return page.evaluate('key=>localStorage.getItem(key)',key)

    def run():
        return json.loads(saved())['runs'][-1]

    def phase(name):
        expect(root).to_have_attribute('data-ch-phase',name,timeout=10000)

    def step(n):
        expect(root).to_have_attribute('data-ch-step',str(n))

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
        elif target == 'raise':
            drag(rect,(x,y),(x+rect['width']*.105,y))
        else:
            (canvas.tap if mobile else canvas.click)(position={'x':x,'y':y})

    def collect(n,temp):
        phase('ready')
        kelvin = temp + 273.15
        expected_ticks = round((43*kelvin/300.15-43)*16/.825)
        true_volume = 43 + expected_ticks*.825/16
        true_pressure = 100*43*kelvin/(300.15*true_volume)
        assert abs(true_pressure-100) <= .1
        v = 43 + (expected_ticks*825+8)//16/1000
        p = round(true_pressure,2)
        expect(root).to_have_attribute('data-ch-ticks',str(expected_ticks))
        for key,value,digits in [('p',p,2),('v',v,3),('k',kelvin,2),('t',temp,1),
                                 ('cylinder',v-3,3),('ratio',v/kelvin,5)]:
            expect(q('[data-ch-'+key+']')).to_have_text(f'{value:.{digits}f}'.replace('.',sep))
        expect(record).to_be_enabled()
        press(record)
        phase('recorded')
        expect(rows).to_have_count(n)
        expect(record).to_be_disabled()
        values=run()['readings'][-1]['values']
        expected=dict(pressureKPa=p,volumeMl=v,tempC=temp,kelvin=kelvin,ratio=v/kelvin,
                      cylinderMl=v-3,ticks=expected_ticks)
        assert values.keys()==expected.keys() and all(abs(values[k]-expected[k])<1e-9 for k in expected),values
        fits()

    page.goto(base+'/index.html',wait_until='domcontentloaded')
    q('#search').fill('charles')
    entry=q('[data-thumb=isobaric] img')
    expect(entry).to_be_visible(timeout=20000)
    entry.scroll_into_view_if_needed()
    expect(entry).to_have_js_property('naturalWidth',640,timeout=15000)
    entry.evaluate('img=>img.decode()')
    assert entry.evaluate('img=>[img.naturalWidth,img.naturalHeight]') == [640,400]
    link=q('.experiment-card .card-open').first
    expect(link).to_have_attribute('href','#lab/isobaric')
    press(link)
    expect(root).to_have_attribute('data-practice-shown','3d',timeout=48000)
    expect(q('#lessonTitle')).to_contain_text('Charles')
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
    press(q('[data-ch-part=meter]'))
    step(0)
    expect(note).to_have_class('ch-warning')
    for i,part in enumerate(PARTS):
        expect(record).to_be_disabled()
        if part=='hose':
            point(part,'wrong')
            step(i)
            expect(note).to_have_class('ch-warning')
            point(part,'drop')
        elif part=='cylinder':
            point(part,'drop')
        elif part=='meter' and not mobile:
            canvas.press('Space')
        elif part=='probe':
            press(q('[data-ch-pin]'))
        else:
            point(part)
        step(i+1)
    collect(1,27)
    point('bath65')
    phase('settling')
    expect(record).to_be_disabled()
    expect(q('[data-ch-balance]')).to_be_disabled()
    phase('adjust')
    expect(root).to_have_attribute('data-ch-bath','65')
    expect(record).to_be_disabled()
    expect(rows).to_have_count(1)
    point('crank','raise')
    phase('adjust')
    ticks=run()['state']['ticks']
    assert 10<ticks<100,ticks
    expect(record).to_be_disabled()
    press(q('[data-ch-balance]'))
    collect(2,65)
    for i,temp in enumerate([0,90,27],3):
        if temp==90:
            # On a small screen the last temperature pad is close to the knob.
            point('bath90')
        else:
            press(q(f'[data-ch-set="{temp}"]'))
        phase('settling')
        expect(record).to_be_disabled()
        phase('adjust')
        press(q('[data-ch-balance]'))
        collect(i,temp)
    assert run()['readings'][0]['values']==run()['readings'][4]['values']
    press(q('#practiceGraph > summary'))
    expect(q('#practiceAxisX')).to_have_value('kelvin')
    expect(q('#practiceAxisY')).to_have_value('volumeMl')
    expect(q('#practicePlot circle')).to_have_count(5)
    previous=run()
    page.reload(wait_until='domcontentloaded')
    expect(root).to_have_attribute('data-practice-shown','3d',timeout=48000)
    expect(rows).to_have_count(5)
    assert run()==previous
    phase('recorded')
    expect(record).to_be_disabled()
    if not mobile:
        press(q('[data-ch-reset]'))
        phase('ready')
        rect=position()
        x,y=json.loads(canvas.get_attribute('data-points'))['crank']
        end=(x-rect['width']*.09,y)
        drag(rect,(x,y),end,cancel=True)
        phase('ready')
        expect(root).to_have_attribute('data-ch-ticks','0')
        canvas.press('Shift+ArrowUp')
        phase('adjust')
        expect(root).to_have_attribute('data-ch-ticks','16')
        press(q('[data-ch-nudge="-16"]'))
        phase('ready')
        q('[data-ch-slider]').press('End')
        expect(root).to_have_attribute('data-ch-ticks','224')
        expect(q('[data-ch-nudge="1"]')).to_be_disabled()
        expect(record).to_be_disabled()
        q('[data-ch-slider]').press('Home')
        expect(root).to_have_attribute('data-ch-ticks','-96')
        expect(q('[data-ch-nudge="-1"]')).to_be_disabled()
        expect(record).to_be_disabled()
        q('[data-ch-temperature]').press('End')
        phase('adjust')
        press(q('[data-ch-balance]'))
        collect(6,95)
        rect=position()
        drag(rect,(40,35),(40+rect['height']*.5/.70,35))
        position()
        reverse=json.loads(canvas.get_attribute('data-points'))
        assert reverse['meter'][0]>reverse['piston'][0]
        press(q('[data-practice-fit]'))
    rect=position()
    x,y=json.loads(canvas.get_attribute('data-points'))['knob']
    old_bath=run()['state']['bath']
    drag(rect,(x,y),(x-rect['width']*.094,y))
    phase('settling')
    assert run()['state']['bath']<old_bath
    expect(record).to_be_disabled()
    phase('adjust')
    press(q('[data-ch-clear]'))
    step(0)
    count=5 if mobile else 6
    expect(rows).to_have_count(count)
    fits()
    if not mobile:
        press(q('#practiceStudy > summary'))
        press(q('#practiceStudy a[href="#lab/isobaric?measure=weights"]'))
        expect(q('[data-isobaric-charge]')).to_be_visible()
        expect(rows).to_have_count(0)
        press(q('[data-isobaric-action=piston]'))
        old=saved(OLD)
        assert json.loads(old)['runs'][-1]['state']['piston']
        page.goto(base+'/index.html#lab/charles',wait_until='domcontentloaded')
        expect(root).to_have_attribute('data-practice-shown','3d',timeout=48000)
        assert page.url.endswith('#lab/isobaric')
        expect(rows).to_have_count(count)
        with page.expect_download() as download:
            press(q('[data-practice-action=previous-practice]'))
        assert download.value.path().read_text(encoding='utf8')==old==saved(OLD)
    print('PASS',width,'Charles, search, orbit, assembly, bath, crank, equilibrium, graph, repeat, reload',flush=True)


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
                print('FAILED',width,errors,page.locator('[data-ch-note],#practiceStatus').all_inner_texts(),flush=True)
                raise
            finally:
                page.context.close()
        browser.close()
