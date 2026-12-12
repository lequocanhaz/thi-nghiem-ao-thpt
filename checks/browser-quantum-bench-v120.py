#!/usr/bin/env python3
"""Drive the eight quantum instruments on canonical lesson pages using WebGL."""
import argparse
import math
from pathlib import Path
import runpy

from playwright.sync_api import expect,sync_playwright

Bench=runpy.run_path(str(Path(__file__).with_name('browser-ray-source-wave-three-v104.py')))['Bench']
HC=1239.841984332
ME=510998.95
LABS={
    'photoelectric':('brake','stopping (V)',50,[{'wavelength':400},{'wavelength':200}]),
    'debroglie':('probePm','periodPm (pm)',75,[{'voltage':100},{'voltage':1000}]),
    'hydrogen_lines':('slitNm','lineNm (nm)',75,[{'initial':3,'final':2},{'initial':10,'final':1}]),
    'franck_hertz':('brake','remaining (eV)',50,[{'voltage':12},{'voltage':0}]),
    'compton_scattering':('angle','shift (pm)',75,[{'angle':90},{'angle':180}]),
    'electron_bragg':('angle','scattering (°)',25,[{'voltage':5000},{'voltage':20000}]),
    'quantum_box':('position','density (nm⁻¹)',75,[{'position':.3},{'position':1}]),
    'radiation_pressure':('tilt','force (µN)',50,[{'reflectivity':.5},{'reflectivity':1}])
}

def setup(b):
    def tool(k):
        b.tool('quantum-'+k)
    def dial(k,v):
        b.field('[data-quantum-setting='+k+']',v)
    b.blocked('quantum-power')
    tool('fit-source')
    assert b.state()['source'],b.state()
    for key in ['sample','receiver']:
        tool(key)
    b.blocked('quantum-read')
    field,_,stop,_=LABS[b.lab]
    previous=b.state()[field]
    b.drag('quantum-cursor','quantum-stop-'+str(stop))
    assert b.state()[field]!=previous,(b.lab,previous,b.state())
    if b.lab=='radiation_pressure':
        dial('tilt',0)
        tool('power')
        b.blocked('quantum-read')
        b.blocked('quantum-tare')
        tool('power')
    else:
        tool('power')
        if b.lab=='hydrogen_lines':
            dial('final',3)
        if b.lab=='electron_bragg':
            dial('spacing',.02)
            dial('order',3)
        if b.lab=='photoelectric':
            dial('wavelength',800)
        if b.lab in ('photoelectric','hydrogen_lines','electron_bragg','debroglie','franck_hertz'):
            b.blocked('quantum-read')
        if b.lab=='electron_bragg':
            dial('spacing',.1)
            dial('order',1)
    return tool,dial

def run(b):
    tool,dial=setup(b)
    field,key,stop,pairs=LABS[b.lab]
    rows=[]
    for count,settings in enumerate([*pairs,pairs[-1]],1):
        for k,v in settings.items():
            dial(k,v)
        s=b.state()
        if b.lab=='photoelectric':
            expected=round(HC/s['wavelength']-s['workFunction'],2)
        if b.lab=='debroglie':
            expected=round(1000*HC/math.sqrt(2*ME*s['voltage']))
        if b.lab=='hydrogen_lines':
            expected=round(HC/(13.605693*(1/s['final']**2-1/s['initial']**2)),1)
        if b.lab=='franck_hertz':
            expected=round(s['voltage']%s['excitation'],1)
        if b.lab=='compton_scattering':
            expected=1000*HC/ME*(1-math.cos(math.radians(s['angle'])))
        if b.lab=='electron_bragg':
            wavelength=HC/math.sqrt(s['voltage']*(s['voltage']+2*ME))
            expected=round(2*math.degrees(math.asin(s['order']*wavelength/(2*s['spacing']))),1)
        if b.lab=='quantum_box':
            expected=2/s['length']*math.sin(s['level']*math.pi*s['position'])**2
        if b.lab=='radiation_pressure':
            expected=round((1+s['reflectivity'])*s['intensity']*s['area']*1e6/299792458,3)
            if count<3:
                if count==2:
                    b.blocked('quantum-read')
                tool('tare')
                tool('power')
        elif b.lab not in ('compton_scattering','quantum_box'):
            dial(field,expected)
        if count==3:
            b.shell.locator('[data-quantum-action=read]').press('Enter')
            row=b.save(count)
        else:
            row=b.click_read('quantum-read',count)
        value=row[key.split()[0]]
        assert math.isclose(value,expected,abs_tol=1e-7,rel_tol=1e-7),(b.lab,row,expected)
        rows.append(row)
    assert rows[1]==rows[2] and rows[0]!=rows[1]
    if b.touch:
        label=b.shell.locator('.practice-screen-label:visible .practice-screen-value').first
        expect(label).to_be_visible()
        assert label.evaluate('el=>parseFloat(getComputedStyle(el).fontSize)>=13&&el.clientWidth>8&&el.parentNode.scrollWidth<=el.parentNode.offsetWidth+1&&el.textContent.length<22')
    return key,rows[1][key.split()[0]]

if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4192')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=LABS)
    parser.add_argument('--angle',default='d3d11')
    parser.add_argument('--evidence',type=Path)
    args=parser.parse_args()
    if args.evidence:
        args.evidence.mkdir(parents=True,exist_ok=True)
    failed=[]
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (320,390,1280):
                for lab in (args.lab,) if args.lab else LABS:
                    b=None
                    try:
                        b=Bench(browser,args.url,lab,width)
                        key,value=run(b)
                        image=args.evidence / f'{lab}-{width}.png' if args.evidence else None
                        b.finish(3,key,image)
                        print(f'PASS {lab} {width}px {key} {value} assembly, drag, guard, boundary, repeat, 2D/3D, reload, CSV/JSON',flush=True)
                    except Exception as e:
                        failed.append((lab,width))
                        print(f'FAIL {lab} {width}px {e}',flush=True)
                    finally:
                        if b:
                            b.context.close()
        finally:
            browser.close()
    assert not failed,failed
