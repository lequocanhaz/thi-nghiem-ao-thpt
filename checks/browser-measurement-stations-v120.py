"""Interact with the instrument mounts, leads, settings and notebook of each primary 3D station."""
import argparse
import math
import runpy
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

Bench=runpy.run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']

# Independent reference point plus a boundary on the front slider.
cases={
    'lorentz': ('charge',-5,'radius',8),
    'velocity_selector': ('speed',.05,'selected',400),
    'mass_spectrometer': ('massNumber',2,'radius',11.1521852492),
    'cyclotron': ('magnetic',.01,'frequency',7.6225932277),
    'magnetic_helix': ('angle',90,'radius',14.7639439962),
    'magnetic': ('angle',0,'fy',.5),
    'induction': ('t',0,'emf',2*math.pi),
    'wire_pair': ('distance',.2,'force',.1),
    'ampere_loop': ('radius',.3,'circulation',2*math.pi),
    'hall_voltage': ('magnetic',-2.5,'voltage',-.2e9/(1e24*1.602176634e-19)),
    'sliding_rod': ('speed',-5,'emf',.5),
    'magnetic_braking': ('t',0,'speed',3*math.exp(-1/3.6)),
    'coil_entering_field': ('t',4,'emf',-5),
    'mutual_induction': ('coupling',0,'emf',.12*math.pi),
    'faraday_disk': ('omega',1,'emf',.45),
    'connected_spheres': ('radius1',10,'charge1',2/3),
    'conducting_shell': ('distance',.05,'field',0),
    'coaxial_capacitor': ('outer',10,'capacity',2*math.pi*8.8541878128/math.log(4)),
    'spherical_capacitor': ('outer',.3,'capacity',4*math.pi*8.8541878128*.003/.07),
    'uniform_field': ('field',0,'force',.6),
    'dipole_torque': ('angle',180,'torque',1.5*math.sin(math.pi/3)),
    'electric_turning': ('speed',3,'turning',1/(2+.5e-6/(2e-18*8.9875517923e9))),
    'charge_quantization': ('electrons',0,'charge',-.1602176634),
    'drift': ('current',.1,'drift',2e9/(8.5e28*1.602176634e-19)),
}

def run(b,folder):
    key,edge,quantity,value=cases[b.name]
    record=b.page.locator('[data-practice-action=record]')
    status=b.page.locator('#practiceStatus')
    def adjust(field,v):
        control=b.apparatus.locator('[data-station-setting='+field+']')
        control.fill(str(v))
        control.press('Tab')
        assert math.isclose(b.state()['settings'][field],v),b.state()
        expect(record).to_be_disabled()
    def sample(n):
        b.click('start')
        assert b.state()['mode']=='running',b.state()
        expect(record).to_be_disabled()
        b.page.wait_for_function("""id=>JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))
            .runs[0].state.mode==='complete'""",arg=b.name,timeout=12000)
        return b.record(n)
    b.invalid_record()
    initial=b.state()['settings']
    b.drag('part-left',b.projected('slot-right'))
    expect(status).to_contain_text('đúng đế')
    assert not b.state()['left']
    for side in ['left','right']:
        b.drag('part-'+side,b.projected('slot-'+side))
        assert b.state()[side],(side,b.state())
    if b.apparatus.locator('[data-lead=red]').count():
        b.drag('lead-red',b.projected('terminal-A'))
        b.drag('lead-black',b.projected('terminal-A'))
        b.click('start')
        expect(status).to_contain_text('cùng cọc')
        expect(record).to_be_disabled()
        b.drag('lead-black',b.projected('terminal-B'))
        assert b.state()['black']=='B' and b.state()['red']=='A',b.state()
    first=sample(1)
    assert math.isclose(first[quantity],value,rel_tol=2e-7,abs_tol=1e-11),(b.name,first,value)
    point=b.projected('adjust')
    direction=-1 if initial[key]==edge or key in ('angle','ratio') and initial[key]>90 else 1
    b.drag('adjust',{'x':point['x']+direction*b.canvas.bounding_box()['width']*.093,'y':point['y']})
    assert b.state()['settings'][key]!=initial[key],b.state()
    expect(record).to_be_disabled()
    if b.name=='coaxial_capacitor':
        adjust('outer',1)
        b.click('start')
        expect(status).to_contain_text('chạm nhau')
        b.invalid_record()
    if b.name=='spherical_capacitor':
        adjust('outer',.05)
        adjust('inner',.05)
        b.click('start')
        expect(status).to_contain_text('chạm nhau')
        adjust('inner',initial['inner'])
    if b.name=='lorentz':
        adjust('charge',0)
        b.click('start')
        expect(status).to_contain_text('trung hòa')
        b.invalid_record()
    if b.name=='cyclotron':
        adjust('magnetic',2)
        adjust('radius',50)
        b.click('start')
        expect(status).to_contain_text('0,1c')
        b.invalid_record()
        adjust('radius',initial['radius'])
    if b.name=='velocity_selector':
        adjust('speed',.4)
        balanced=sample(2)
        assert balanced['force']==0 and balanced['balance']==1
    adjust(key,edge)
    offset=int(b.name=='velocity_selector')
    second=sample(2+offset)
    assert second[key]==edge and math.isfinite(second[quantity])
    adjust(key,initial[key])
    third=sample(3+offset)
    assert third==first,(third,first)
    if b.touch:
        label=b.apparatus.locator('.practice-screen-label:visible .practice-screen-value').first
        expect(label).to_be_visible()
        assert label.evaluate("el=>parseFloat(getComputedStyle(el).fontSize)>=13&&el.offsetWidth>0")
    if folder:
        folder.mkdir(exist_ok=True,parents=True)
        b.apparatus.locator('.practice-three-stage').screenshot(path=folder/f'{b.name}-{b.page.viewport_size["width"]}.png')
    b.verify_notebook(3+offset)

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4189')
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
                        run(bench,args.screenshots)
                        print('PASS',lab,width,'direct mount, measurement, boundary, repeat, reload and export',flush=True)
                    except Exception as error:
                        print('FAIL',lab,width,repr(error),flush=True)
                        failed.append((lab,width))
                    finally:
                        if bench: bench.context.close()
        finally:
            browser.close()
    assert not failed,failed
