#!/usr/bin/env python3
"""Exercise paired 3D mounts, measurement conditions and notebook persistence."""
import argparse
import math
from pathlib import Path
import runpy
from playwright.sync_api import expect,sync_playwright

Bench=runpy.run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
cases={
    'decay':('t',0,'N',500,1000),
    'binding_energy':('defect',.001,'energy',46.5747051,.931494102),
    'decay_chain':('t',0,'daughter',250,0),
    'alpha_recoil':('energy',10,'daughter',20/210,40/210),
    'reaction_threshold':('incident',20,'available',4.274023592,16.274023592),
    'gamma_attenuation':('thickness',0,'fraction',100/math.e,100),
    'poisson_counting':('seed',100,'count',3,4)
}

def run(b,folder):
    key,edge,metric,initial,final=cases[b.name]
    record=b.page.locator('[data-practice-action=record]')
    def dial(field,v):
        control=b.apparatus.locator('[data-station-setting='+field+']')
        control.fill(str(v))
        control.press('Tab')
        assert b.state()['settings'][field]==v,b.state()
        expect(record).to_be_disabled()
    def sample(n):
        b.click('start')
        assert b.state()['mode']=='running',b.state()
        expect(record).to_be_disabled()
        b.page.wait_for_function("""id=>JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))
            .runs[0].state.mode==='complete'""",arg=b.name,timeout=15000)
        return b.record(n)
    b.invalid_record()
    b.drag('part-left',b.projected('slot-right'))
    expect(b.page.locator('#practiceStatus')).to_have_attribute('data-error','true')
    assert not b.state()['left']
    for k in ['left','right']:
        b.drag('part-'+k,b.projected('slot-'+k))
        assert b.state()[k],(k,b.state())
    setting=b.state()['settings'][key]
    first=sample(1)
    assert math.isclose(first[metric],initial,rel_tol=2e-8,abs_tol=1e-11),first
    p=b.projected('adjust')
    b.drag('adjust',{'x':p['x']+b.canvas.bounding_box()['width']*.092,'y':p['y']})
    assert b.state()['settings'][key]!=setting,b.state()
    if b.name=='reaction_threshold':
        dial('incident',4)
        b.click('start')
        expect(b.page.locator('#practiceStatus')).to_contain_text('ngưỡng')
        b.invalid_record()
    dial(key,edge)
    second=sample(2)
    assert second[key]==edge and math.isfinite(second[metric]),second
    if b.name=='poisson_counting':
        assert second[metric]==final and second['expected']==5 and second['sigma']==round(math.sqrt(5),9)
    else:
        assert math.isclose(second[metric],final,rel_tol=2e-8,abs_tol=1e-11),second
    dial(key,setting)
    assert sample(3)==first
    if b.touch:
        label=b.apparatus.locator('.practice-screen-label:visible .practice-screen-value').first
        expect(label).to_be_visible()
        assert label.evaluate('el=>parseFloat(getComputedStyle(el).fontSize)>=13&&el.offsetWidth>0&&el.parentElement.scrollWidth<=el.parentElement.offsetWidth+1')
    if folder:
        folder.mkdir(exist_ok=True,parents=True)
        b.apparatus.locator('.practice-three-stage').screenshot(path=folder/f'{b.name}-{b.page.viewport_size["width"]}.png')
    b.verify_notebook(3)
    return first[metric],second[metric]

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4192')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--angle',default='d3d11')
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--labs',nargs='+',choices=cases)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    failed=[]
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,
            args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (320,390,1280):
                for lab in args.labs or cases:
                    bench=None
                    try:
                        bench=Bench(browser,args.url,lab,width,warm_catalog=True)
                        values=run(bench,args.screenshots)
                        print('PASS',lab,width,values,'drag, invalid, timed sample, boundary, repeat, exports and reload',flush=True)
                    except Exception as error:
                        print('FAIL',lab,width,repr(error),flush=True)
                        failed.append((lab,width))
                    finally:
                        if bench:bench.context.close()
        finally:
            browser.close()
    assert not failed,failed
