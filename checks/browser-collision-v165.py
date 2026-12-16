"""Run python -B checks/browser-collision-v165.py local|BASE_URL CHROME [WIDTH ...]."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import json,sys,runpy,os,base64
serve=runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
out=os.environ.get('LAB_SCREENSHOTS')
def lab(page,base,w):
    q=page.locator
    host=q('#practiceApparatus')
    c=host.locator('canvas[data-practice-canvas]')
    def control(k):return host.locator('[data-cm-'+k+']')
    def field(k):return q('[data-setting='+k+']')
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
        return json.loads(page.evaluate("localStorage.getItem('quanh-practice-collision-v1')"))['runs'][-1]['readings']
    def fits():
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        assert host.evaluate('h=>h.scrollWidth<=h.clientWidth+1')
    def drag(start,end):
        r=c.bounding_box()
        page.mouse.move(r['x']+start[0],r['y']+start[1])
        page.mouse.down()
        page.mouse.move(r['x']+end[0],r['y']+end[1],steps=8)
        page.mouse.up()
    def arm(index):
        expect(host).to_have_attribute('data-cm-step',str(index))
    page.goto(base+'/index.html#lab/collision',wait_until='domcontentloaded',timeout=45000)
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
        wait(650)
        arm(0)
    for i in range(5):
        if i==1 and not touch:
            drag(point('part'),point('drop'))
        elif i==3 and not touch:
            c.press('Space')
        else:click('part')
        arm(i+1)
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
    for tab in ['room','close','graph','desk']:
        tap(q('[data-cm-view='+tab+']'))
        expect(c).to_have_attribute('data-view',tab)
    if not touch:
        start=point('A')
        drag(start,(start[0]+65,start[1]))
        assert float(field('x1').input_value())>.51
        tap(control('defaults'))
        wait(150)
        click('key0')
        expect(field('m1')).to_have_value('0.5')
        tap(control('defaults'))
        field('u1').fill('-0.8')
        expect(control('run')).to_be_disabled()
        expect(record).to_be_disabled()
        expect(q('.cm-error')).to_be_visible()
        tap(control('defaults'))
    control('speed').select_option('1')
    tap(control('run'))
    expect(host).to_have_attribute('data-cm-phase','running')
    expect(record).to_be_disabled()
    tap(control('contact'))
    expect(control('clock')).to_have_text('0,94 s')
    expect(control('phase')).to_have_text('Sau va chạm')
    expect(record).to_be_disabled()
    assert control('results').inner_text().count('+0,100')==2
    tap(control('run'))
    expect(host).to_have_attribute('data-cm-phase','done',timeout=14000)
    snap('done')
    expect(record).to_be_enabled()
    control('time').fill('0')
    expect(record).to_be_hidden()
    tap(control('contact'))
    tap(record)
    expect(record).to_be_disabled()
    first=rows()[0]['values']
    assert first['pBefore']==first['pAfter']==.1 and first['kBeforeJ']==first['kAfterJ']==.09,first
    assert first['timeS']==.94 and first['after1Ms']==-.533 and first['after2Ms']==.467
    field('e').select_option('0')
    tap(control('run'))
    expect(host).to_have_attribute('data-cm-phase','done',timeout=13000)
    tap(record)
    second=rows()[1]['values']
    assert second['after1Ms']==second['after2Ms']==.133 and second['lostJ']>0,second
    if not touch:
        field('e').select_option('0.55')
        tap(control('run'))
        expect(host).to_have_attribute('data-cm-phase','done',timeout=14000)
        tap(record)
        assert 0<rows()[2]['values']['lostJ']<second['lostJ']
    before=rows()
    page.reload(wait_until='domcontentloaded')
    ready()
    assert before==rows()
    arm(5)
    expect(record).to_be_disabled()
    fits()
    tap(control('clear'))
    arm(0)
    assert before==rows()
    page.goto(base+'/index.html?q=dong%20luong#main',wait_until='domcontentloaded')
    q('#search').fill('do dong luong truoc va sau va cham')
    for selector in ('[data-thumb=collision] img','#dialog .preview-image img'):
        if selector.startswith('#dialog'):tap(q('[data-preview=collision]'))
        photo=q(selector)
        expect(photo).to_have_attribute('src','previews/v165/collision.webp')
        photo.scroll_into_view_if_needed()
        photo.evaluate('p=>p.decode()')
        assert photo.evaluate('p=>p.naturalWidth')==640
    print('PASS collision',w,'assembly, views, impact, repeat, notebook, reload, preview',flush=True)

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
