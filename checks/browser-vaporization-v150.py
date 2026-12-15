"""python checks/browser-vaporization-v150.py local|BASE_URL CHROME_PATH [WIDTH ...]"""
import json
from pathlib import Path
import runpy
import sys

from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
STEPS = 'vessel heater probe tare water red black outRed outBlack'.split()
KEY = 'quanh-practice-vaporization-heat-v1'


def test(page, base, width):
    q = page.locator
    mobile, english = width < 600, width == 390
    if english:
        page.add_init_script("localStorage.setItem('quanh.locale.v1','en-US')")
    page.goto(base+'/index.html', wait_until='domcontentloaded')
    search = 'latent heat of vaporization' if english else 'do nhiet hoa hoi rieng cua nuoc'
    q('#search').fill(search)
    entry = q('[data-thumb="vaporization"] img')
    expect(entry).to_be_visible(timeout=20000)
    entry.evaluate('img=>img.decode()')
    assert entry.evaluate('img=>[img.naturalWidth,img.naturalHeight]') == [640,400]
    link = q('.experiment-card .card-open').first
    expect(link).to_have_attribute('href','#lab/vaporization')
    if not mobile:
        q('[data-preview=vaporization]').click()
        expect(q('.quick-preview')).to_be_visible()
        page.keyboard.press('Escape')
    link.click()
    root, canvas = q('#practiceApparatus'), q('.hl-stage canvas')
    expect(root).to_have_attribute('data-practice-shown','3d',timeout=48000)
    expect(root).to_have_attribute('data-hl-mode','vapor')
    title = 'Measuring the specific latent heat of vaporization of water' if english else 'Đo nhiệt hóa hơi riêng của nước'
    expect(page).to_have_title(title+' · Quanh Lab')
    expect(q('#lessonTitle')).to_contain_text(title)
    record, checkpoint = q('[data-practice-action=record]'), q('[data-hl-checkpoint]')
    rows = q('#practiceRows tr')

    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert root.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        assert canvas.evaluate("c=>c.getContext('webgl2')?.isContextLost()===false")

    def phase(name):
        expect(root).to_have_attribute('data-hl-phase', name)

    def step(i):
        expect(root).to_have_attribute('data-hl-step', str(i))

    def press(btn):
        btn.tap() if mobile else btn.click()

    def point(name, target=None):
        canvas.scroll_into_view_if_needed()
        canvas.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
        pos = canvas.bounding_box()
        x,y = json.loads(canvas.get_attribute('data-points'))[name]
        assert 0<x<pos['width'] and 0<y<pos['height'], (name,x,y,pos)
        if target:
            dx,dy = json.loads(canvas.get_attribute('data-ports'))[target]
            page.mouse.move(pos['x']+x,pos['y']+y)
            page.mouse.down()
            page.mouse.move(pos['x']+dx,pos['y']+dy,steps=4)
            page.mouse.up()
        else:
            (canvas.tap if mobile else canvas.click)(position={'x':x,'y':y})

    def saved():
        return json.loads(page.evaluate('key=>localStorage.getItem(key)',KEY))['runs'][-1]

    def collect(n, t):
        expect(record).to_be_enabled()
        press(record)
        expect(rows).to_have_count(n)
        expect(record).to_be_disabled()
        values=saved()['readings'][-1]['values']
        rem=round(200-48*t/2260,1)
        assert values['timeS']==t and values['powerW']==48 and values['tempC']==100,values
        assert values['initialG']==200 and values['remainingG']==rem
        assert values['energyJ']==48*t and values['lossG']==round(200-rem,1)
        assert values['latentHeat']==round(48*t*1000/(200-rem)),values
        fits()

    fits()
    if not mobile:
        for value,dim in [('4k',[3840,2160]),('fhd',[1920,1080])]:
            q('[data-practice-quality]').select_option(value)
            assert canvas.evaluate('e=>[e.width,e.height]')==dim
        q('[data-practice-quality]').select_option('auto')
        canvas.scroll_into_view_if_needed()
        rect=canvas.bounding_box()
        before=canvas.get_attribute('data-points')
        page.mouse.move(rect['x']+60,rect['y']+55)
        page.mouse.down()
        page.mouse.move(rect['x']+rect['width']*.75,rect['y']+55,steps=6)
        page.mouse.up()
        expect(canvas).not_to_have_attribute('data-points',before)
        press(q('[data-practice-fit]'))
    press(q('[data-hl-part=water]'))
    step(0)
    expect(q('[data-hl-note]')).to_have_class('hl-warning')
    for i,key in enumerate(STEPS):
        expect(record).to_be_disabled()
        if key in ('red','outRed'):
            point(key,'black' if key=='red' else 'outBlack')
            step(i)
            expect(q('[data-hl-note]')).to_have_class('hl-warning')
        if key in STEPS[5:] and not mobile:
            point(key,key)
        elif key=='probe':
            canvas.press('Space')
        elif key=='heater':
            press(q('[data-hl-pin]'))
        else:
            point(key)
        step(i+1)
    phase('ready')
    sep='.' if english else ','
    expect(q('[data-hl-first]')).to_have_text('80'+sep+'00')
    q('[data-hl-speed]').select_option('120')
    if mobile:
        press(checkpoint)
    else:
        point('run')
        phase('running')
        expect(record).to_be_disabled()
        expect(q('[data-hl-set=power]')).to_be_disabled()
    expect(root).to_have_attribute('data-hl-stage','boil',timeout=20000)
    phase('paused')
    expect(q('[data-hl-initial]')).to_have_text('200'+sep+'0')
    expect(q('[data-hl-first]')).to_have_text('100'+sep+'00')
    expect(q('[data-hl-energy]')).to_have_text('0'+sep+'0')
    expect(record).to_be_disabled()
    for n in range(1,6):
        press(checkpoint)
        collect(n,n*120)
    phase('done')
    press(q('[data-hl-reset]'))
    press(checkpoint)
    press(checkpoint)
    collect(6,120)
    old=saved()
    assert old['readings'][0]['values']==old['readings'][5]['values']
    press(q('#practiceGraph > summary'))
    expect(q('#practicePlot circle')).to_have_count(6)
    page.reload(wait_until='domcontentloaded')
    expect(root).to_have_attribute('data-practice-shown','3d',timeout=48000)
    expect(rows).to_have_count(6)
    assert saved()==old
    expect(record).to_be_disabled()
    press(q('[data-hl-clear]'))
    step(0)
    expect(rows).to_have_count(6)
    fits()
    print('PASS',width,title,'search, assembly, polarity, timer, six readings, graph, repeat, reload',flush=True)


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
                print('FAILED',width,errors,page.locator('[data-hl-note],#practiceStatus').all_inner_texts(),flush=True)
                raise
            finally:
                page.context.close()
        browser.close()
