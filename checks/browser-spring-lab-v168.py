"""Run python -B checks/browser-spring-lab-v168.py local|BASE_URL CHROME [WIDTH ...]."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import json,sys,runpy,os,math
serve=runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
out=os.environ.get('LAB_SCREENSHOTS')
def lab(page,base,w):
    q=page.locator
    host=q('#practiceApparatus')
    c=host.locator('canvas[data-practice-canvas]')
    def control(k):return host.locator('[data-cm-'+k+']')
    touch=w<600
    def tap(el,**kw):
        (el.tap if touch else el.click)(**kw)
    def wait(ms):page.wait_for_timeout(ms)
    def snap(name):
        if out:host.screenshot(path=str(Path(out)/(str(w)+name+'.png')))
    def point(name):
        c.scroll_into_view_if_needed()
        wait(140)
        return json.loads(c.get_attribute('data-points'))[name]
    def click(name):
        x,y=point(name)
        tap(c,position=dict(x=x,y=y))
    def ready():
        expect(host).to_have_attribute('data-practice-shown','3d',timeout=32000)
        expect(c).to_be_visible()
        wait(380)
    def rows():
        return json.loads(page.evaluate("localStorage.getItem('quanh-practice-spring_period-v1')"))['runs'][-1]['readings']
    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert host.evaluate('h=>h.scrollWidth<=h.clientWidth+1')
    def drag(start,end):
        r=c.bounding_box()
        x,y=r['x']+start[0],r['y']+start[1]
        dx,dy=end[0]-start[0],end[1]-start[1]
        if touch:
            session=page.context.new_cdp_session(page)
            for step in range(10):
                event='touchStart' if not step else 'touchMove' if step<9 else 'touchEnd'
                xy=[dict(x=x+dx*step/8,y=y+dy*step/8)] if step<9 else []
                session.send('Input.dispatchTouchEvent',dict(type=event,touchPoints=xy))
            session.detach()
        else:
            page.mouse.move(x,y)
            page.mouse.down()
            page.mouse.move(x+dx,y+dy,steps=8)
            page.mouse.up()
    def phase(value):
        expect(host).to_have_attribute('data-cm-phase',value,timeout=12000)
    def arm(index):
        expect(host).to_have_attribute('data-cm-step',str(index))
    # An unrelated kit's saved preference must not suppress this animation.
    page.add_init_script("localStorage.setItem('quanh-guided-motion-v1','off')")
    page.goto(base+'/index.html#lab/spring_period',wait_until='domcontentloaded',timeout=45000)
    ready()
    arm(0)
    animation=host.locator('[data-assembly-animation]')
    expect(animation).to_be_checked()
    snap('initial')
    fits()
    record=q('[data-practice-action=record]')
    expect(record).to_be_disabled()
    tap(q('[data-cm-part="2"]'))
    arm(0)
    expect(q('.cm-error')).to_be_visible()
    def field(k):return host.locator('[data-setting="'+k+'"]')
    def finish():
        control('time').fill(control('time').get_attribute('max'))
        phase('done')
        expect(record).to_be_enabled()
        tap(record)
        expect(record).to_be_disabled()
        return rows()[-1]['values']
    def build(start):
        for i in range(start,6):
            if i==1 and not touch:
                drag(point('part'),point('drop'))
            elif i==4 and not touch and start==0:c.press('Space')
            elif i==0 and host.get_attribute('data-spring')=='horizontal':
                # Pick the rail beyond the badge, not the badge hit box.
                x,y=point('part')
                tap(c,position=dict(x=x+.14*c.bounding_box()['width'],y=y))
            elif i==3:click('drop')
            else:click('part')
            arm(i+1)
            if i!=1:
                expect(control('count')).to_have_text(str(i)+' / 6')
                expect(control('run')).to_be_disabled()
                n=c.evaluate("""c=>new Promise(resolve=>{
                  const results=new Set(),heights=[];
                  function next(){
                    const pt=JSON.parse(c.dataset.points).flying;
                    if(pt){results.add(pt.join(','));heights.push(pt[1])}
                    if(c.hasAttribute('data-flying'))requestAnimationFrame(next);
                    else resolve([results.size,Math.max(...heights)-Math.min(...heights)]);
                  }
                  next()
                })""")
                assert n[0]>=3,(w,i,n)
                if i==0:
                    assert n[1]>c.bounding_box()['width']*.051,(w,n)
                    print('Base in motion',w,host.get_attribute('data-spring'),n,flush=True)
            expect(host).not_to_have_attribute('data-assembling','')
            expect(control('count')).to_have_text(str(i+1)+' / 6')
            wait(130)
        wait(430)
        fits()
        expect(control('run')).to_be_disabled()
        if touch:expect(c).to_have_attribute('data-view','close')
    def pull(vertical):
        wait(260)
        start=point('mass')
        span=c.bounding_box()['width']*(.058 if touch else .032)
        drag(start,(start[0] if vertical else start[0]-span,start[1]+span if vertical else start[1]))
        phase('running')
        a=int(field('pull').input_value())
        assert 5<=a*(1 if vertical else -1)<=9,(w,a,span,vertical)
        return a
    def gate(vertical):
        wait(250)
        start=point('gate')
        span=c.bounding_box()['width']*(.042 if touch else .025)
        drag(start,(start[0] if vertical else start[0]+span,start[1]+span if vertical else start[1]))
        phase('ready')
        pos=int(field('gate').input_value())
        assert 3<=pos<=9,(w,vertical,pos)
        tap(control('center'))
        expect(field('gate')).to_have_value('0')
    build(0)
    snap('ready')
    if not touch:
        quality=q('[data-practice-quality]')
        for name,dims in [('4k',[3840,2160]),('fhd',[1920,1080])]:
            quality.select_option(name)
            wait(420)
            assert c.evaluate('c=>[c.getContext("webgl2").drawingBufferWidth,c.getContext("webgl2").drawingBufferHeight]')==dims
        quality.select_option('auto')
        for tab in ['room','close','meter','desk']:
            tap(q('[data-cm-view='+tab+']'))
            expect(c).to_have_attribute('data-view',tab)
        wait(300)
        c.scroll_into_view_if_needed()
        size=c.bounding_box()
        drag((.19*size['width'],.39*size['height']),(.19*size['width']+.50*size['height'],.39*size['height']))
        expect(c).to_have_attribute('data-view','free')
        wait(240)
        snap('rear')
        tap(q('[data-cm-view=desk]'))
        c.press('ArrowRight')
        expect(field('pull')).to_have_value('1')
        tap(control('defaults'))
    tap(control('small'))
    field('gate').fill('10')
    expect(control('run')).to_be_disabled()
    expect(record).to_be_disabled()
    expect(q('.cm-error')).to_be_visible()
    tap(control('defaults'))
    gate(False)
    pull(False)
    expect(record).to_be_disabled()
    tap(control('contact'))
    expect(control('run')).to_have_text('Tiếp tục')
    t=float(control('clock').inner_text().split()[0].replace(',','.'))
    assert min(abs(t-(i+.25)*math.pi/5) for i in range(4))<.00051,t
    tap(control('run'))
    phase('done')
    first=finish()
    assert first['mode']==1 and first['elapsed']==1.885 and first['cycles']==3
    assert abs(first['period']-2*math.pi*math.sqrt(.25/25))<.00034
    expect(q('#practiceAxisY')).to_have_value('periodSquared')
    print('horizontal',w,first['period'],flush=True)
    field('massG').fill('500')
    tap(control('run'))
    second=finish()
    assert abs(second['period']-2*math.pi*math.sqrt(.5/25))<.00034
    tap(host.locator('[data-mode="vertical"]'))
    arm(0)
    wait(300)
    build(0)
    expect(field('massG')).to_have_value('500')
    field('k').fill('15')
    field('pull').fill('12')
    wait(340)
    snap('limit')
    tap(control('run'))
    third=finish()
    assert third['mode']==2 and abs(third['extension']-.327)<1e-8
    assert abs(third['period']-2*math.pi*math.sqrt(.5/15))<.00034
    field('massG').fill('100')
    field('k').fill('60')
    expect(q('.cm-error')).to_contain_text('chùng')
    expect(control('run')).to_be_disabled()
    expect(record).to_be_disabled()
    tap(control('defaults'))
    gate(True)
    pull(True)
    tap(control('contact'))
    t=float(control('clock').inner_text().split()[0].replace(',','.'))
    assert min(abs(t-(i+.25)*math.pi/5) for i in range(4))<.00051,t
    control('time').fill('1.825')
    snap('motion')
    fourth=finish()
    assert fourth['period']==first['period'] and fourth['mode']==2
    assert abs(fourth['extension']-.0981)<1e-8
    print('vertical',w,third['period'],fourth['period'],flush=True)
    before=rows()
    expect(q('#practiceAxisY')).to_have_value('periodSquared')
    assert q('#practicePlot svg').count()==1
    assert len(before)==4
    page.reload(wait_until='domcontentloaded')
    ready()
    assert before==rows()
    arm(6)
    expect(host).to_have_attribute('data-spring','vertical')
    expect(record).to_be_disabled()
    fits()
    expect(control('clear')).to_have_text('Lắp lại từ đầu')
    tap(control('clear'))
    arm(0)
    assert rows()==before
    expect(animation).to_be_checked()
    tap(q('[data-cm-part="0"]'))
    arm(1)
    expect(host).to_have_attribute('data-assembling','')
    expect(c).to_be_in_viewport(ratio=.8)
    expect(host).not_to_have_attribute('data-assembling','')
    tap(animation)
    expect(control('note')).to_contain_text('tức thì')
    click('part')
    arm(2)
    expect(host).not_to_have_attribute('data-assembling','')
    tap(animation)
    tap(host.locator('[data-mode="horizontal"]'))
    arm(0)
    tap(control('run'))
    arm(1)
    expect(host).not_to_have_attribute('data-assembling','')
    tap(control('clear'))
    arm(0)
    assert before==rows()
    page.goto(base+'/index.html?q=con%20lac#main',wait_until='domcontentloaded')
    q('#search').fill('con lac lo xo')
    for selector in ('[data-thumb=spring_period] img','#dialog .preview-image img'):
        if selector.startswith('#dialog'):tap(q('[data-preview=spring_period]'))
        photo=q(selector)
        expect(photo).to_have_attribute('src','previews/v168/spring_period.webp')
        photo.scroll_into_view_if_needed()
        photo.evaluate('p=>p.decode()')
        assert photo.evaluate('p=>p.naturalWidth')==640
    print('PASS spring_period',w,'assembly, views, horizontal and vertical drag, gate miss, repeat, notebook, reload, preview',flush=True)

if __name__=='__main__':
    where,chrome,*sizes=sys.argv[1:]
    with serve(where) as base,sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=['--use-angle=d3d11','--mute-audio'])
        for w in map(int,sizes or [1366,390,320]):
            p=browser.new_page(viewport=dict(width=w,height=900),is_mobile=w<600,has_touch=w<600,locale='vi-VN')
            p.set_default_timeout(7500)
            errors=[]
            p.on('pageerror',lambda e:(errors.append(str(e)),print('PAGEERROR',e,flush=True)))
            p.on('console',lambda m:print(m.text[:170],flush=True) if m.type=='error' else None)
            try:
                lab(p,base,w)
                assert not errors,errors
            except Exception:
                if out:p.screenshot(path=str(Path(out)/(str(w)+'fail.png')))
                raise
            finally:p.context.close()
        browser.close()
