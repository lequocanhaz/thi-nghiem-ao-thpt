"""python checks/browser-newton-dynamics-v147.py local|BASE_URL CHROME_PATH [WIDTH ...]"""
import json
import math
from pathlib import Path
import runpy
import sys
from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
OLD = 'quanh-practice-newton-v1'
KEY = 'quanh-practice-newton-dynamics-v1'
PARTS = ('cart', 'A', 'B', 'pulley', 'line', 'plugA', 'plugB')


def test(p, base, width):
    q, mobile = p.locator, width < 600
    h, c = q('#practiceApparatus'), q('.nd-stage canvas')
    record, rows = q('[data-practice-action=record]'), q('#practiceRows tr')
    run, speed = q('[data-nd-run]'), q('[data-nd-speed]')
    legacy = '{"schema":"quanh.practice.v1","labId":"newton","old":"original"}'
    p.add_init_script(f"""if(location.protocol.startsWith('http')&&!sessionStorage.getItem('seeded')){{
      sessionStorage.setItem('seeded','1');
      localStorage.setItem('quanh-practice-view-newton-v2','2d');
      localStorage.setItem('{OLD}',{json.dumps(legacy)});
      if({json.dumps(width==390)})localStorage.setItem('quanh.locale.v1','en-US');
    }}""")
    p.goto(base+'/index.html#lab/newton', wait_until='domcontentloaded')

    def saved():
        return json.loads(p.evaluate('key=>localStorage.getItem(key)', KEY))['runs'][-1]

    def press(btn):
        btn.tap() if mobile else btn.click()

    def view():
        expect(h).to_have_attribute('data-practice-shown', '3d', timeout=45000)
        expect(q('[data-practice-view],[data-projection]')).to_have_count(0)
        expect(c).to_be_visible()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert h.evaluate('h=>h.scrollWidth<=h.clientWidth+1')
        assert c.evaluate("c=>c.getContext('webgl2')?.isContextLost()===false")

    def camera(mode):
        q('[data-nd-camera]').select_option(mode)
        c.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
        expect(q('[data-nd-camera]')).to_have_value(mode)
        view()

    def step(i):
        expect(h).to_have_attribute('data-nd-step', str(i))

    def point(k, dest=None):
        c.scroll_into_view_if_needed()
        c.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
        rect = c.bounding_box()
        pts = json.loads(c.get_attribute('data-points'))
        x,y = pts[k]
        assert 0<x<rect['width'] and 0<y<rect['height'], (k,x,y,rect)
        if dest:
            dx,dy = pts[dest] if dest in ('load','hung','bank') else json.loads(c.get_attribute('data-drop'))[dest]
            p.mouse.move(rect['x']+x,rect['y']+y)
            p.mouse.down()
            p.mouse.move(rect['x']+dx,rect['y']+dy,steps=6)
            p.mouse.up()
        else:
            (c.tap if mobile else c.click)(position=dict(x=x,y=y))

    def assemble(drag):
        for i,key in enumerate(PARTS):
            step(i)
            expect(record).to_be_disabled()
            if drag and key=='plugA':
                point('plugA','plugB')
                step(5)
            point(key,key if drag else None)
            step(i+1)

    def finish(n,m,total,b):
        expect(h).to_have_attribute('data-nd-phase','done',timeout=16000)
        expect(rows).to_have_count(n-1)
        if b>=63:
            expect(record).to_be_disabled()
            expect(q('.nd-meters b').last).to_have_text('—')
            expect(q('[data-nd-loop]')).to_be_disabled()
            return
        expect(record).to_be_enabled()
        press(record)
        expect(record).to_be_disabled()
        expect(rows).to_have_count(n)
        data=saved()['readings'][-1]['values']
        a=9.81*m/total
        assert data['acceleration']==round(a,3) and data['gateBCm']==b, data
        assert data['totalMassG']==total and data['hangingMassG']==m
        for suffix,at in [('A',.18),('B',b/100)]:
            delta=math.sqrt(2*(at+.05)/a)-math.sqrt(2*at/a)
            assert data['speed'+suffix]==round(.05/delta,3)
            assert data['blocked'+suffix+'Ms']==round(1000*delta,3)

    view()
    expect(h.locator('.bench-views button')).to_have_count(2)
    expect(q('[data-practice-action=csv],[data-practice-action=json],[data-practice-action=import]')).to_have_count(0)
    if width==390:
        expect(q('[data-nd-status]')).to_have_text('Assembling')
    if not mobile:
        for key, dimensions in [('4k',[3840,2160]), ('fhd',[1920,1080])]:
            q('[data-practice-quality]').select_option(key)
            assert c.evaluate('c=>[c.width,c.height]')==dimensions
        q('[data-practice-quality]').select_option('auto')
    def rear():
        positions=json.loads(c.get_attribute('data-points'))
        return positions['cart'][0]>positions['pulley'][0]

    camera('rear')
    assert rear()
    press(q('[data-practice-fit]'))
    expect(q('[data-nd-camera]')).to_have_value('all')
    camera('all')
    assert not rear()
    if not mobile:
        c.scroll_into_view_if_needed()
        rect=c.bounding_box()
        x,y=rect['x']+rect['width']*.78,rect['y']+rect['height']*.12
        p.mouse.move(x,y)
        p.mouse.down()
        p.mouse.move(x-rect['height']/(2*.7),y,steps=12)
        p.mouse.up()
        expect(q('[data-nd-camera]')).to_have_value('manual')
        c.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(1))))')
        assert rear()
        camera('all')
    press(q('[data-nd-part=plugB]'))
    step(0)
    assemble(not mobile)
    print(width,'assembled 3D',flush=True)
    speed.select_option('0.125')
    press(run)
    q('[data-nd-time]').fill('710')
    expect(q('#nd-gate')).to_be_disabled()
    expect(record).to_be_disabled()
    frozen=q('.nd-meters').inner_text()
    assert '0,708' in frozen or '0.708' in frozen
    camera('rear')
    assert q('.nd-meters').inner_text()==frozen
    camera('all')
    assert q('.nd-meters').inner_text()==frozen
    speed.select_option('1')
    press(run)
    finish(1,40,320,54)
    press(q('[data-nd-reset]'))
    if not mobile:
        point('load','hung')
    else:
        point('load')
        point('hung')
    q('#nd-gate').fill('63')
    press(run)
    finish(2,50,320,63)
    q('#nd-gate').fill('62')
    press(run)
    finish(2,50,320,62)
    camera('rear')
    press(q('[data-nd-clear]'))
    for i,key in enumerate(PARTS):
        step(i)
        press(q(f'[data-nd-part="{key}"]'))
        step(i+1)
        expect(q('[data-nd-camera]')).to_have_value('rear')
    camera('all')
    print(width,'assembled from rear',flush=True)
    point('bank')
    point('load')
    q('#nd-gate').fill('25')
    for n in (3,4):
        press(run)
        finish(n,40,330,25)
    press(q('#practiceGraph > summary'))
    expect(q('#practicePlot circle')).to_have_count(4)
    before=saved()
    p.reload(wait_until='domcontentloaded')
    view()
    expect(record).to_be_disabled()
    expect(rows).to_have_count(4)
    assert saved()==before
    assert p.evaluate('key=>localStorage.getItem(key)', OLD)==legacy
    with p.expect_download() as download:
        press(q('[data-practice-action=previous-practice]'))
    assert download.value.path().read_text(encoding='utf-8-sig')==legacy
    camera('all')
    press(q('[data-nd-clear]'))
    step(0)
    expect(rows).to_have_count(4)
    print('PASS',width,'7 parts, front/rear 3D, pause, masses, invalid gate, 4 readings, reload and legacy',flush=True)


if __name__=='__main__':
    url,chrome,*sizes=sys.argv[1:]
    with serve(url) as base, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=['--use-angle=d3d11'])
        for w in map(int,sizes or [1366,320,390]):
            page=browser.new_page(viewport=dict(width=w,height=820),has_touch=w<600,is_mobile=w<600,locale='vi-VN')
            page.set_default_timeout(22000)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            try:
                test(page,base,w)
                assert not errors, errors
            except Exception:
                print('FAILED',w,errors,page.locator('.nd-note,#practiceStatus').all_inner_texts(),flush=True)
                raise
            finally:
                page.context.close()
        browser.close()
