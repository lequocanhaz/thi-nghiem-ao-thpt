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
      localStorage.setItem('{OLD}',{json.dumps(legacy)});
      if({json.dumps(width==390)})localStorage.setItem('quanh.locale.v1','en-US');
    }}""")
    p.goto(base+'/index.html#lab/newton', wait_until='domcontentloaded')

    def saved():
        return json.loads(p.evaluate('key=>localStorage.getItem(key)', KEY))['runs'][-1]

    def press(btn):
        btn.tap() if mobile else btn.click()

    def view(mode):
        expect(h).to_have_attribute('data-practice-shown', mode, timeout=45000)
        expect(q(f'[data-practice-view="{mode}"]')).to_have_attribute('aria-pressed', 'true')
        expect(c).to_be_visible()
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert h.evaluate('h=>h.scrollWidth<=h.clientWidth+1')
        if mode == '3d':
            assert c.evaluate("c=>c.getContext('webgl2')?.isContextLost()===false")

    def switch(mode):
        press(q(f'[data-practice-view="{mode}"]'))
        view(mode)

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

    view('3d')
    expect(h.locator('.bench-views button')).to_have_count(4)
    expect(q('[data-practice-action=csv],[data-practice-action=json],[data-practice-action=import]')).to_have_count(0)
    if width==390:
        expect(q('[data-nd-status]')).to_have_text('Assembling')
    if not mobile:
        for key, dimensions in [('4k',[3840,2160]), ('fhd',[1920,1080])]:
            q('[data-practice-quality]').select_option(key)
            assert c.evaluate('c=>[c.width,c.height]')==dimensions
        q('[data-practice-quality]').select_option('auto')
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
    switch('2d')
    assert q('.nd-meters').inner_text()==frozen
    switch('3d')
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
    switch('2d')
    press(q('[data-nd-clear]'))
    assemble(not mobile)
    print(width,'assembled 2D',flush=True)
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
    view('2d')
    expect(record).to_be_disabled()
    expect(rows).to_have_count(4)
    assert saved()==before
    assert p.evaluate('key=>localStorage.getItem(key)', OLD)==legacy
    with p.expect_download() as download:
        press(q('[data-practice-action=previous-practice]'))
    assert download.value.path().read_text(encoding='utf-8-sig')==legacy
    switch('3d')
    press(q('[data-nd-clear]'))
    step(0)
    expect(rows).to_have_count(4)
    print('PASS',width,'7 parts, 3D/2D, pause, masses, invalid gate, 4 readings, reload and legacy',flush=True)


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
