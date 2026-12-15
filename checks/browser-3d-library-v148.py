"""python checks/browser-3d-library-v148.py local|BASE_URL CHROME_PATH [--all|--archive]"""
from pathlib import Path
import runpy
import sys
import json
from playwright.sync_api import expect, sync_playwright

serve = runpy.run_path(str(Path(__file__).with_name('browser-horizontal-v144.py')))['serve']
TARGETS = ['newton','freefall','horizontal','projectile','electric','uniform','acceleration',
           'ohm','standing','oscillation','interference','energy','calorimetry','bridge',
           'collision_2d','loop_axis','photoelectric','ray_slab','doppler_source','doppler_observer']
OLD = '[data-practice-view],[data-projection="2d"],[data-practice-shown="2d"]'


def check_library(page, base):
    page.goto(base+'/index.html#library', wait_until='domcontentloaded')
    q = page.locator
    for collection, total in [('main',70),('archive',54),('all',124)]:
        q('[data-collection='+collection+']').click()
        expect(q('#collectionCount')).to_have_text(str(total))
    assert not q('#levelFilter').count()
    q('[data-action=clear-filters]').first.evaluate('n=>n.click()')
    for term, lab in [('nem xien','projectile'),('tâm vòng tròn','loop_axis'),
                      ('nguyen li 1','firstlaw'),('phan tich vecto luc','vector_components'),
                      ('rơi tự do','freefall'),('ohm','ohm')]:
        q('#search').fill(term)
        expect(q('[data-thumb="'+lab+'"]')).to_have_count(1)
    q('#search').fill('duffing')
    expect(q('[data-thumb]')).to_have_count(0)
    q('#search').fill('ohm')
    q('.card-open[href="#lab/ohm"]').click()
    expect(q('#practiceApparatus')).to_have_attribute('data-practice-shown','3d',timeout=35000)
    labs=q('#labSelect option').evaluate_all('nodes=>nodes.map(n=>n.value)')
    assert len(labs)==len(set(labs))==124 and 'duffing' not in labs
    assert set(TARGETS) <= set(labs)
    return labs,q('#labSelect optgroup').last.locator('option').evaluate_all('nodes=>nodes.map(n=>n.value)')


def check_lab(page, base, lab):
    page.goto(base+'/index.html#lab/'+lab, wait_until='domcontentloaded')
    ident=lab.split('?')[0]
    if 'l3=' in lab or ident=='specific-heat':
        canvas=page.locator('#l3ThreeCanvas')
    else:
        host=page.locator('#practiceApparatus')
        expect(host).to_have_attribute('data-practice-shown','3d',timeout=35000)
        expect(page.locator('#labSelect')).to_have_value(ident)
        canvas=host.locator('canvas:visible').first
    expect(canvas).to_be_visible(timeout=30000)
    assert page.evaluate("""() => !!Array.from(document.querySelectorAll('canvas')).find(c=>
      c.clientWidth>0 && c.clientHeight>0 && c.getContext('webgl2')?.isContextLost()===false)"""),lab
    expect(page.locator(OLD)).to_have_count(0)
    assert not page.get_by_role('button',name='2D',exact=True).count()
    print('3D',lab,flush=True)


if __name__=='__main__':
    address,chrome,*args=sys.argv[1:]
    with serve(address) as base, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=chrome,args=['--use-angle=d3d11'])
        errors=[]
        def new_page():
            page=browser.new_page(viewport=dict(width=1366,height=810),locale='vi-VN')
            page.on('pageerror',lambda error: errors.append((page.url,str(error))))
            return page

        page=new_page()
        labs,archive=check_library(page,base)
        page.context.close()
        selection=labs if '--all' in args else archive if '--archive' in args else TARGETS
        to_test=selection+['specific-heat','calorimetry?l3=ice','acceleration?measure=instant',
                           'newton?view=model#anchor']
        assert not errors,errors
        # Bound GPU pressure and check cold starts as well as in-app navigation.
        for start in range(0,len(to_test),12):
            page=new_page()
            page.add_init_script('for(const id of '+json.dumps(labs)+
                                 ")localStorage.setItem('quanh-practice-view-'+id+'-v2','2d')")
            for lab in to_test[start:start+12]:
                check_lab(page,base,lab)
                assert not errors,errors
            page.context.close()
        browser.close()
        print('PASS search, collections, switcher, WebGL and no flat mode on',len(to_test),'routes')
