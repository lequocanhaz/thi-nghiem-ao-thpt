"""Run python -B checks/browser-incline-lab-v170.py local|BASE_URL CHROME [WIDTH ...]."""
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
        return json.loads(page.evaluate("localStorage.getItem('quanh-practice-incline-v1')"))['runs'][-1]['readings']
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
    page.emulate_media(reduced_motion='no-preference')
    page.add_init_script("localStorage.setItem('quanh-guided-motion-v1','off')")
    page.goto(base+'/index.html#lab/incline',wait_until='domcontentloaded',timeout=45000)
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
    flights=[]
    for i in range(6):
        # Track the projected component in the real 3D view, not just its step label.
        c.scroll_into_view_if_needed()
        c.evaluate("""c=>{
          const path=new Set();
          const observer=new MutationObserver(()=>{
             const pt=JSON.parse(c.dataset.points).flying;
             if(pt)path.add(pt.map(Math.round).join(','));
          });
          observer.observe(c,{attributes:true,attributeFilter:['data-points']});
          c.finishSampling=()=>{observer.disconnect();return path.size};
        }""")
        if i==2:click('drop')
        elif i==3 and not touch:c.press('Space')
        else:click('part')
        arm(i+1)
        expect(host).not_to_have_attribute('data-assembling','',timeout=12000)
        expect(control('count')).to_have_text(str(i+1)+' / 6')
        n=c.evaluate('c=>c.finishSampling()')
        assert n>=3,('missing flight',w,i+1,n)
        flights.append(n)
        wait(140)
    print('Flight positions',w,flights,flush=True)
    wait(480)
    fits()
    expect(control('run')).to_be_enabled()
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
        drag((.21*size['width'],.12*size['height']),(.21*size['width']+.50*size['height'],.12*size['height']))
        expect(c).to_have_attribute('data-view','free')
        wait(240)
        snap('rear')
        tap(q('[data-cm-view=desk]'))
    def shift(name,dx,dy):
        wait(250)
        x,y=point(name)
        drag((x,y),(x+dx,y+dy))
        phase('ready')
        wait(220)
    def value(k):
        return int(field(k).input_value())
    # Use spacing on the actual screen. This works in the phone close-up too.
    ax,ay=point('gateA')
    bx,by=point('gateB')
    for key in ['gateA','gateB']:
        before=value(key)
        shift(key,(bx-ax)*.12,(by-ay)*.12)
        assert 3<=value(key)-before<=9,(w,key,before,value(key))
    before=value('angle')
    shift('handle',0,-.12*math.hypot(bx-ax,by-ay))
    assert before<value('angle')<=45,(w,before,value('angle'))
    tap(control('defaults'))
    def blocked(key,new,reason):
        field(key).fill(str(new))
        expect(control('run')).to_be_disabled()
        expect(record).to_be_disabled()
        expect(control('note')).to_contain_text(reason)
        phase('ready')
        tap(control('defaults'))
    blocked('muK',55,'μ')
    blocked('gateA',71,'10 cm')
    blocked('angle',10,'nghỉ')
    blocked('angle',0,'nằm ngang')
    blocked('gateA',80,'10 cm')
    field('angle').fill('19')
    expect(control('run')).to_be_disabled()
    field('angle').fill('20')
    expect(control('run')).to_be_enabled()
    tap(control('smooth'))
    assert value('muK')==value('muS')==0
    tap(control('rough'))
    assert value('muK')==25 and value('muS')==35
    tap(control('defaults'))
    assert not rows()
    def save():
        phase('done')
        expect(record).to_be_enabled()
        count=len(rows())
        tap(record)
        expect(record).to_be_disabled()
        assert len(rows())==count+1
        return rows()[-1]['values']
    def verify(row,angle,mass):
        assert row['angleDeg']==angle and row['massKg']==mass
        assert row['staticMu']==.35 and row['frictionMu']==.25
        assert (row['gateACm'],row['gateBCm'])==(30,80)
        # Resolve forces independently, then quantize each timestamp at 1 ms.
        theta=math.radians(angle)
        normal=mass*9.81*math.cos(theta)
        friction=.25*normal
        a=(mass*9.81*math.sin(theta)-friction)/mass
        ta,tb=[round(math.sqrt(2*d/a),3) for d in (.18,.68)]
        assert (row['timeAS'],row['timeBS'])==(ta,tb),row
        assert abs(row['elapsedS']-(tb-ta))<1e-9,row
        assert abs(row['accelerationMs2']-2*.5/(tb*tb-ta*ta))<1e-9,row
        assert abs(row['theoryMs2']-a)<1e-9,row
        assert abs(row['frictionN']-friction)<1e-9,row
    control('speed').select_option('0.25')
    click('block')
    phase('running')
    expect(record).to_be_disabled()
    tap(control('contact'))
    expect(control('run')).to_have_text('Tiếp tục')
    t=float(control('clock').inner_text().split()[0].replace(',','.'))
    assert t in (.433,.841),t
    expect(record).to_be_disabled()
    snap('motion')
    tap(control('run'))
    first=save()
    verify(first,25,.25)
    tap(control('run'))
    phase('running')
    control('time').fill(control('time').get_attribute('max'))
    assert save()==first
    field('massG').fill('500')
    tap(control('run'))
    phase('running')
    control('time').fill(control('time').get_attribute('max'))
    heavy=save()
    verify(heavy,25,.50)
    assert heavy['accelerationMs2']==first['accelerationMs2']
    field('angle').fill('45')
    wait(320)
    snap('limit')
    tap(control('run'))
    phase('running')
    control('time').fill(control('time').get_attribute('max'))
    verify(save(),45,.50)
    print('Gate A, gate B, measured acceleration',w,first['timeAS'],first['timeBS'],first['accelerationMs2'],flush=True)
    before=rows()
    assert len(before)==4
    expect(q('#practiceAxisY')).to_have_value('accelerationMs2')
    assert q('#practicePlot svg').count()==1
    page.reload(wait_until='domcontentloaded')
    ready()
    assert before==rows()
    arm(6)
    expect(record).to_be_disabled()
    fits()
    tap(control('clear'))
    arm(0)
    assert rows()==before
    expect(animation).to_be_checked()
    tap(q('[data-cm-part="0"]'))
    arm(1)
    expect(host).not_to_have_attribute('data-assembling','',timeout=12000)
    tap(control('clear'))
    arm(0)
    assert before==rows()
    page.goto(base+'/index.html?q=mat%20phang#main',wait_until='domcontentloaded')
    q('#search').fill('mat phang nghieng')
    for selector in ('[data-thumb=incline] img','#dialog .preview-image img'):
        if selector.startswith('#dialog'):tap(q('[data-preview=incline]'))
        photo=q(selector)
        expect(photo).to_have_attribute('src','previews/v170/incline.webp')
        photo.scroll_into_view_if_needed()
        photo.evaluate('p=>p.decode()')
        assert photo.evaluate('p=>p.naturalWidth')==640
    print('PASS incline',w,'assembly, views, angle and gate dragging, friction, photogates, repeat, notebook, reload, preview',flush=True)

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
