"""Run python -B checks/browser-pendulum-v167.py local|BASE_URL CHROME [WIDTH ...]."""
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
        return json.loads(c.get_attribute('data-points'))[name]
    def click(name):
        x,y=point(name)
        tap(c,position=dict(x=x,y=y))
    def ready():
        expect(host).to_have_attribute('data-practice-shown','3d',timeout=32000)
        expect(c).to_be_visible()
        wait(380)
    def rows():
        return json.loads(page.evaluate("localStorage.getItem('quanh-practice-pendulum-v1')"))['runs'][-1]['readings']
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
    page.goto(base+'/index.html#lab/pendulum',wait_until='domcontentloaded',timeout=45000)
    ready()
    arm(0)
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
        for i in range(start,5):
            if i==1 and not touch:
                drag(point('part'),point('drop'))
            elif i==4 and not touch and start==0:c.press('Space')
            else:click('part')
            arm(i+1)
            if i==2:
                expect(control('run')).to_be_disabled()
                n=c.evaluate("""c=>new Promise(resolve=>{
                  const results=new Set();
                  function next(){
                    const pt=JSON.parse(c.dataset.points).flying;
                    if(pt)results.add(pt.join(','));
                    if(c.hasAttribute('data-flying'))requestAnimationFrame(next);
                    else resolve(results.size);
                  }
                  next()
                })""")
                assert n>=3,(w,n)
            expect(host).not_to_have_attribute('data-assembling','')
            wait(130)
        fits()
        expect(control('run')).to_be_disabled()
    def pull(index,side):
        wait(230)
        origin=point('pivot' if index==1 else 'ball1')
        start=point('ball'+str(index))
        span=abs(origin[1]-start[1])
        drag(start,(start[0]+side*span*.68,start[1]-span*.26))
        phase('running')
        a=int(field('a'+str(index)).input_value())
        assert 25<=a*side<=60,(index,a,span)
        return a
    build(0)
    snap('single')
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
        expect(field('a1')).to_have_value('1')
        tap(control('defaults'))
    tap(control('small'))
    field('gate').fill('10')
    expect(control('run')).to_be_disabled()
    expect(record).to_be_disabled()
    expect(q('.cm-error')).to_be_visible()
    tap(control('defaults'))
    a=pull(1,-1)
    expect(record).to_be_disabled()
    tap(control('contact'))
    expect(control('run')).to_have_text('Tiếp tục')
    tap(control('run'))
    phase('done')
    first=finish()
    k=math.sin(a*math.pi/360)
    integral=sum(1/math.sqrt(1-(k*math.sin(math.pi*(i+.5)/20000))**2) for i in range(10000))*math.pi/20000
    expected=4*math.sqrt(.8/9.81)*integral
    assert abs(first['periodS']-expected)<.00051,first
    assert first['speed2Max'] is None
    expect(q('#practiceAxisY')).to_have_value('periodSquaredS2')
    print('single',w,first['launchDeg'],first['periodS'],flush=True)
    field('m1').fill('300')
    tap(control('run'))
    second=finish()
    assert first['periodS']==second['periodS'] and second['massKg']==.3
    tap(host.locator('[data-mode="double"]'))
    arm(2)
    wait(300)
    build(2)
    snap('double')
    pull(1,1)
    tap(control('reset'))
    tap(control('defaults'))
    pull(2,-1)
    tap(control('contact'))
    expect(control('clock')).to_have_text('5,000 s')
    third=finish()
    assert third['mode']==2 and third['periodS'] is None and 0<third['speed2Max']<12,third
    assert third['energyDrift']<.00005
    tap(control('large'))
    tap(control('run'))
    wait(600)
    tap(control('run'))
    phase('running')
    snap('doubleMotion')
    fourth=finish()
    assert fourth['speed2Max']>third['speed2Max'] and fourth['durationS']==10
    print('double',w,third['speed2Max'],fourth['speed2Max'],flush=True)
    if not touch:
        # A new pull starts from the displayed pose, even after scrubbing.
        control('time').fill('4.02')
        wait(280)
        start=point('ball2')
        drag(start,(start[0]+40,start[1]+5))
        phase('running')
        assert -116<int(field('a1').input_value())<-110
        tap(control('reset'))
    before=rows()
    expect(q('#practiceAxisY')).to_have_value('speed2Max')
    assert q('#practicePlot svg').count()==1
    assert len(before)==4
    page.reload(wait_until='domcontentloaded')
    ready()
    assert before==rows()
    arm(5)
    expect(host).to_have_attribute('data-pendulum','double')
    expect(record).to_be_disabled()
    fits()
    tap(host.locator('[data-mode="single"]'))
    arm(2)
    tap(control('clear'))
    arm(0)
    assert before==rows()
    page.goto(base+'/index.html?q=con%20lac#main',wait_until='domcontentloaded')
    q('#search').fill('con lac kep')
    for selector in ('[data-thumb=pendulum] img','#dialog .preview-image img'):
        if selector.startswith('#dialog'):tap(q('[data-preview=pendulum]'))
        photo=q(selector)
        expect(photo).to_have_attribute('src','previews/v167/pendulum.webp')
        photo.scroll_into_view_if_needed()
        photo.evaluate('p=>p.decode()')
        assert photo.evaluate('p=>p.naturalWidth')==640
    print('PASS pendulum',w,'assembly, views, simple and double drag, gate miss, repeat, notebook, reload, preview',flush=True)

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
