"""Run python -B checks/browser-cradle-v166.py local|BASE_URL CHROME [WIDTH ...]."""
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
        return json.loads(page.evaluate("localStorage.getItem('quanh-practice-newton_cradle-v1')"))['runs'][-1]['readings']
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
    page.goto(base+'/index.html#lab/newton_cradle',wait_until='domcontentloaded',timeout=45000)
    ready()
    arm(0)
    snap('initial')
    fits()
    record=q('[data-practice-action=record]')
    expect(record).to_be_disabled()
    tap(q('[data-cm-part="2"]'))
    arm(0)
    expect(q('.cm-error')).to_be_visible()
    if not touch:
        a=point('part')
        drag(a,(a[0]+110,a[1]-85))
        expect(c).not_to_have_attribute("data-flying","0")
        wait(120)
        arm(0)
    for i in range(8):
        if i==1 and not touch:
            drag(point('part'),point('drop'))
        elif i==3 and not touch:
            c.press('Space')
        else:click('part')
        arm(i+1)
        if i in (0,4,7):
            expect(host).to_have_attribute('data-assembling','')
            expect(control('run')).to_be_disabled()
            if i==7:expect(control('reset')).to_be_disabled()
            count=c.evaluate("""c=>new Promise(resolve=>{
              const samples=new Set();
              function next(){
                const p=JSON.parse(c.dataset.points).flying;
                if(p)samples.add(p.join(','));
                if(c.hasAttribute('data-flying'))requestAnimationFrame(next);
                else resolve(samples.size)
              }
              next();
            })""")
            assert count>=3,(w,i,count)
            print('flight',w,i,count,flush=True)
        expect(c).not_to_have_attribute('data-flying',str(i))
        wait(100)
        if i==0 and not touch:
            quality=q('[data-practice-quality]')
            for name,dims in [('4k',[3840,2160]),('fhd',[1920,1080])]:
                quality.select_option(name)
                wait(230)
                assert c.evaluate('c=>[c.getContext("webgl2").drawingBufferWidth,c.getContext("webgl2").drawingBufferHeight]')==dims
            quality.select_option('auto')
            wait(150)
    snap('ready')
    expect(record).to_be_disabled()
    fits()
    expect(control('run')).to_be_disabled()
    for tab in ['room','meter','close','desk']:
        tap(q('[data-cm-view='+tab+']'))
        expect(c).to_have_attribute('data-view',tab)
        wait(140)
    if not touch:
        c.scroll_into_view_if_needed()
        size=c.bounding_box()
        drag((.24*size['width'],.37*size['height']),(.24*size['width']+.50*size['height'],.37*size['height']))
        expect(c).to_have_attribute('data-view','free')
        wait(250)
        assert point('ball0')[0]>point('ball4')[0]
        snap('rear')
        tap(q('[data-cm-view=desk]'))
        wait(200)
        assert point('ball0')[0]<point('ball4')[0]
        c.press('ArrowRight')
        c.press('ArrowUp')
        expect(control('angle')).to_have_value('31')
        tap(control('defaults'))
    control('speed').select_option('1')
    for index,side in [(0,-1),(4,1),(1,-1),(3,1),(2,-1)]:
        tap(control('defaults'))
        wait(200)
        start=point('ball'+str(index))
        span=abs(point('pivot'+str(index))[1]-start[1])
        drag(start,(start[0]+side*span*.58,start[1]-span*.18))
        phase('running')
        expect(record).to_be_disabled()
        n=index+1 if side<0 else 5-index
        expect(host.locator('[data-balls="'+str(n)+'"]')).to_have_attribute('aria-pressed','true')
        angle=int(control('angle').input_value())
        assert 25<angle<48,(index,angle,span)
        tap(control('contact'))
        expect(control('out')).to_have_text(str(n))
        expect(control('run')).to_have_text('Tiếp tục')
        tap(control('run'))
        if index in (0,3):
            phase('done')
            expect(record).to_be_enabled()
            if not index:
                snap('done')
                control('time').fill('0')
                expect(record).to_be_hidden()
                tap(control('contact'))
            tap(record)
            expect(record).to_be_disabled()
            result=rows()[-1]['values']
            h=.18*(1-math.cos(math.radians(angle)))
            v=(2*9.81*h)**.5
            assert result['input']==result['output']==n,result
            assert abs(result['speed']-v)<1e-6 and abs(result['momentum']+side*.0456*n*v)<1e-6
            assert abs(result['energy']-.0456*n*9.81*h)<1e-6
            print('measurement',w,index,angle,result,flush=True)
        else:tap(control('reset'))
    tap(host.locator('[data-balls="5"]'))
    tap(host.locator('[data-angle="60"]'))
    expect(control('height')).to_have_text('9,00 cm')
    tap(control('run'))
    phase('done')
    expect(record).to_be_disabled()
    expect(control('out')).to_have_text('—')
    before=rows()
    assert len(before)==2
    page.reload(wait_until='domcontentloaded')
    ready()
    assert before==rows()
    arm(8)
    expect(record).to_be_disabled()
    fits()
    tap(control('clear'))
    arm(0)
    assert before==rows()
    page.goto(base+'/index.html?q=day%20bi#main',wait_until='domcontentloaded')
    q('#search').fill('day bi newton')
    for selector in ('[data-thumb=newton_cradle] img','#dialog .preview-image img'):
        if selector.startswith('#dialog'):tap(q('[data-preview=newton_cradle]'))
        photo=q(selector)
        expect(photo).to_have_attribute('src','previews/v166/newton_cradle.webp')
        photo.scroll_into_view_if_needed()
        photo.evaluate('p=>p.decode()')
        assert photo.evaluate('p=>p.naturalWidth')==640
    print('PASS newton_cradle',w,'assembly, views, drag all balls, impact, repeat, notebook, reload, preview',flush=True)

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
