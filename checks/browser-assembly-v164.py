"""Run python -B checks/browser-assembly-v164.py local|BASE_URL CHROME_PATH WIDTH [LAB ...]."""
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
import json,sys,runpy
serve=runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
doppler='tw rail cart speaker mic gate red teal signal'
rail='rail stand rail a b timer wa wb ball'
kits={
    'ohm':'bench ammeterP resistorP sourceN resistorP resistorN',
    'standing':'bench red black','interference':'bench driver part probe',
    'wave':'tw rail driver absorber medium cable a b',
    'doppler_source':doppler,'doppler_observer':doppler,
    'closed_pipe':'tw stand tube piston pulley speaker generator red black',
    'capacitor':'tw selector resistor capacitor meter',
    'boyle':'by base cylinder piston gauge tube probe valve',
    'isobaric':'ch base bath cylinder piston meter hose probe water valve',
    'gas':'gas cylinder piston gauge heater hose',
    'calorimetry':'hl vessel tare water heater probe stir red black outRed outBlack',
    'vaporization':'hl vessel heater probe tare water red black outRed outBlack',
    'phasechange':'hl cups tare funnels ice heater red black outRed outBlack align',
    'uniform':rail,'acceleration':rail,
    'freefall':'nt tube heavy light lid hose',
    'newton':'nd cart A B pulley line plugA plugB'
}

def check(p,base,lab,touch):
    kind,*seq=kits[lab].split()
    q=p.locator
    host=q('#practiceApparatus')
    p.goto(base+'/index.html#lab/'+lab,wait_until='domcontentloaded',timeout=50000)
    expect(host).to_have_attribute('data-practice-shown','3d',timeout=60000)
    c=host.locator({'bench':'[data-practice-canvas]','nt':'[data-practice-canvas]','rail':'canvas[data-rail-parts]'}.get(kind,f'.{kind}-stage canvas'))
    expect(c).to_be_visible(timeout=20000)
    key={'nt':'targets','rail':'rail-parts'}.get(kind,'points')
    def points():
        c.scroll_into_view_if_needed()
        c.evaluate('c=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve(1))))')
        return json.loads(c.get_attribute('data-'+key))
    def press(b):
        if touch:b.tap()
        else:b.click()
    p.wait_for_timeout(500)
    for i,name in enumerate(seq):
        if kind!='bench':
            pt=points()[name]
            if isinstance(pt,dict):pt=[pt['x'],pt['y']]
            x,y=pt
            r=c.bounding_box()
            assert 0<=x<r['width'] and 0<=y<r['height'],(name,x,y,r)
        elif lab=='ohm':
            press(q('[data-ohm-lead][data-ohm-next]'))
            q('[data-ohm-target]').select_option(name)
        elif lab=='standing':
            press(q(f'[data-sw-jack=source-{name}]'))
        if not touch and lab=='freefall' and name=='heavy':
            # Drag over the bottom instead of the opening of the tube.
            p.mouse.move(r['x']+x,r['y']+y)
            p.mouse.down()
            p.mouse.move(r['x']+r['width']*.5,r['y']+y,steps=8)
            p.mouse.up()
            expect(host).to_have_attribute('data-nt-step','1')
        if not i:
            c.evaluate("""c=>{
              const g=c.getContext('webgl2');
              const times=new Set();
              const draw=g.drawElements;
              let last=-1;
              // Collect distinct rendered frames without reading back the framebuffer.
              c.frames=times;
              g.drawElements=function(...args){
                const stamp=document.timeline.currentTime;
                if(last!==stamp){last=stamp;times.add(stamp)}
                return draw.apply(this,args)
              };
              c.stopCounting=()=>{g.drawElements=draw};
            }""")
        # Exercise a second input switching the step while a drag still owns
        # pointer capture. A stale release must not undo the new placement.
        if not touch and (lab=='wave' and name=='b' or lab=='newton' and name in ('plugA','plugB')):
            c.evaluate("""c=>window.addEventListener('pointerdown',e=>c.held=e.pointerId,{capture:true,once:true})""")
            p.mouse.move(r['x']+x,r['y']+y)
            p.mouse.down()
            p.mouse.move(r['x']+x+10,r['y']+y-16,steps=3)
            assert c.evaluate('c=>c.hasPointerCapture(c.held)'),(lab,name,'no capture')
            q(f'[data-{kind}-part="{name}"]').press('Enter')
            assert not c.evaluate('c=>c.hasPointerCapture(c.held)'),(lab,name,'stale capture')
            p.mouse.move(r['x']+x+52,r['y']+y-40)
            p.mouse.up()
        elif lab=='ohm':press(q('[data-ohm-connect]'))
        elif lab=='standing':press(q(f'[data-sw-jack=driver-{name}]'))
        elif lab=='interference':press(q(f'[data-wave-field-part={name}]'))
        else:(c.tap if touch else c.click)(position=dict(x=x,y=y))
        if kind=='rail' and name in ('wa','wb'):
            press(q('#rail-port'+name[1].upper()))
        p.wait_for_timeout(960 if not i else 790 if name!='water' else 1520)
        if kind=='rail':
            expect(c).not_to_have_attribute('data-rail-flying',name)
            expect(q(f'[data-part="{name}"]')).to_have_attribute('aria-pressed','true',timeout=1200)
            if name=='ball':expect(q('#rail-play')).to_be_enabled()
        elif kind=='bench':
            key,total={'ohm':('ohm',7),'standing':('sw',5),'interference':('ripple',6)}[lab]
            expect(q(f'[data-{key}-step]')).to_have_text(f'Bước {i+2}/{total}')
        elif lab in ('capacitor','closed_pipe','gas'):
            expect(q(f'[data-{kind}-count]')).to_have_text(f'{i+1} / {len(seq)}',timeout=2700)
        else:
            expect(host).to_have_attribute('data-'+kind+'-step',str(i+1),timeout=2700)
        if i==0:
            frames=c.evaluate('c=>{c.stopCounting();return c.frames.size}')
            assert frames>=3,(lab,'no transition',frames)
    if lab=='ohm':
        press(q('[data-ohm-switch]'))
        expect(q('[data-ohm-display=ammeter]')).to_have_text('0,600 A')
    print('PASS',lab,len(seq),'parts, first action frames',frames,flush=True)

if __name__=='__main__':
    where,chrome,w,*ids=sys.argv[1:]
    failures=[]
    w=int(w)
    with serve(where) as base,sync_playwright() as pw:
        b=pw.chromium.launch(executable_path=chrome,args=['--use-angle=d3d11','--mute-audio'])
        for lab in ids or kits:
            p=b.new_page(viewport=dict(width=w,height=880),is_mobile=w<600,has_touch=w<600,locale='vi-VN')
            p.set_default_timeout(6000)
            errors=[]
            p.on('pageerror',lambda e:errors.append(str(e)))
            try:
                check(p,base,lab,w<600)
                assert not errors,errors
            except Exception as e:
                failures.append(lab)
                print('FAIL',lab,repr(e)[:390],errors[:2],flush=True)
            finally:p.context.close()
        b.close()
    if failures:sys.exit('FAILED '+','.join(failures))
