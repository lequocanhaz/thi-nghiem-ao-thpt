#!/usr/bin/env python3
"""Operate the primary WebGL routes for orbital, transfer and tidal labs."""
import argparse
import json
import math
import re
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion = runpy.run_path(str(Path(__file__).with_name('browser-motion-benches-three-v104.py')))['Motion']
DEFAULTS = {
    'elliptic_orbit': {'angle':60,'eccentricity':.3,'axis':12000},
    'binary_orbit': {'massRatio':.5,'separation':2},
    'hohmann': {'target':14000,'start':7000},
    'tidal_gradient': {'distance':3.84,'halfSize':6.371},
}
FIRST = {'elliptic_orbit':'Lắp Trái Đất','binary_orbit':'Đặt thiên thể 1',
         'hohmann':'Lắp Trái Đất','tidal_gradient':'Đặt thiên thể gây triều'}
ARM = {'elliptic_orbit':'Căn cổng theo dõi','binary_orbit':'Căn mốc khối tâm',
       'hohmann':'Căn cổng đích','tidal_gradient':'Lấy mốc đầu dò giữa'}
METER = {'elliptic_orbit':'Tốc độ','binary_orbit':'Chu kì','hohmann':'Giờ chuyển','tidal_gradient':'Đầu gần'}
PARTS = ('host','body','probe')
EARTH = 6.6743e-11*5.972e24
MOON = 6.6743e-11*7.342e22


class Survey(Motion):
    navigation_wait = "commit"

    def ready(self):
        expect(self.canvas).to_be_visible(timeout=50000)
        expect(self.shell.locator('[data-practice-fit]')).to_be_visible()


def close(actual,expected,tol=5.02e-9):
    assert abs(actual-expected)<tol,(actual,expected)


def tap(b,key):
    b.tap('survey-'+key)


def action(b,key):
    b.key('[data-orbital-action='+key+']')


def field(b,key,value):
    b.field('[data-orbital-field='+key+']',value)


def trial(b,count,keyboard=False,arm=True):
    control=action if keyboard else tap
    if arm:
        control(b,'arm')
    control(b,'start')
    if b.lab=='hohmann':
        expect(b.status).to_contain_text('Đã đến viễn điểm',timeout=12000)
        expect(b.record).to_be_disabled()
        control(b,'second')
    return b.measure(count)


def setup(b,legacy):
    with b.page.expect_download() as file:
        b.key('[data-practice-action=legacy]')
    classic=json.loads(Path(file.value.path()).read_text(encoding='utf-8'))
    assert classic['schema']=='thpt.session.v1' and classic['id']==b.lab
    assert all(classic[key]==val for key,val in legacy.items())
    tap(b,'start')
    b.check_gate(FIRST[b.lab])
    b.drag('survey-host','survey-start')
    b.check_gate('Sai vị trí lắp')
    assert not b.state()['fitted']['host']
    for key in PARTS:
        if key=='body':
            b.drag('survey-body','survey-body-slot')
        else:
            tap(b,key)
        assert b.state()['fitted'][key],(b.lab,key,b.state())
    tap(b,'start')
    b.check_gate(ARM[b.lab])


def ellipse(b):
    first=trial(b,1)
    radius=12000*(1-.3**2)/(1+.3*math.cos(math.pi/3))
    close(first['radius'],radius)
    close(first['speed'],math.sqrt(EARTH*(2/(radius*1000)-1/12000000))/1000)
    gate_before=b.project('survey-probe')['world'][0]
    b.drag('survey-probe','survey-angle-apogee')
    assert abs(b.state()['params']['angle']-180)<=5
    second=trial(b,2)
    assert second['speed']<first['speed'] and second['radius']>first['radius']
    assert b.project('survey-probe')['world'][0]<gate_before-.8
    assert second['areaRate']==first['areaRate']
    assert trial(b,3,True,False)==second
    field(b,'axis',8000)
    field(b,'eccentricity',.7)
    tap(b,'arm')
    b.check_gate('Quỹ đạo đi vào Trái Đất')
    tap(b,'start')
    b.check_gate('Quỹ đạo đi vào Trái Đất')
    return {'angle':360,'eccentricity':.7,'axis':30000},lambda row: close(row['radius'],9000)


def binary(b):
    pos=b.project('survey-host')['world'][0]
    first=trial(b,1)
    close(first['r1'],2/3)
    close(first['r2'],4/3)
    close(first['period'],2*math.pi*math.sqrt((2e8)**3/(EARTH*1.5))/3600)
    b.drag('survey-adjust','survey-adjust-max')
    assert b.state()['params']['massRatio']>=1.85
    second=trial(b,2)
    assert second['period']<first['period'] and second['r1']>second['r2']
    assert b.project('survey-host')['world'][0]<pos-.3
    assert trial(b,3,True,False)==second
    return {'massRatio':.1,'separation':5},lambda row: close(row['period'],2*math.pi*math.sqrt((5e8)**3/(EARTH*1.1))/3600)


def hohmann(b):
    tap(b,'second')
    b.check_gate('Chỉ bật xung 2 khi vệ tinh đến viễn điểm')
    ini=b.project('survey-body')['world'][0]
    first=trial(b,1)
    a,b_radius=7e6,14e6
    close(first['transferTime'],math.pi*math.sqrt(((a+b_radius)/2)**3/EARTH)/3600)
    close(first['firstBurn'],math.sqrt(EARTH/a)*(math.sqrt(2*b_radius/(a+b_radius))-1)/1000)
    assert first['secondBurn']>0
    assert b.project('survey-body')['world'][0]<ini-1.9
    b.drag('survey-adjust','survey-adjust-max')
    assert b.state()['params']['target']>=40000
    second=trial(b,2)
    assert second['transferTime']>first['transferTime'] and second['deltaV']>first['deltaV']
    assert trial(b,3,True,False)==second
    return {'target':8000,'start':7500},lambda row: close(row['transferTime'],math.pi*math.sqrt((7.75e6)**3/EARTH)/3600)


def expected_tide(distance,half):
    d,L=distance*1e8,half*1e6
    return MOON*L*(2*d-L)/(d*d*(d-L)**2)*1e6


def tidal(b):
    pos=b.project('survey-host')['world'][0]
    first=trial(b,1)
    close(first['near'],expected_tide(3.84,6.371))
    assert first['near']>first['linear']>-first['far']>0
    b.drag('survey-adjust','survey-adjust-max')
    assert b.state()['params']['distance']>=9.65
    second=trial(b,2)
    assert second['near']<first['near'] and second['far']>first['far']
    assert b.project('survey-host')['world'][0]>pos+.75
    assert trial(b,3,True,False)==second
    return {'distance':2,'halfSize':10},lambda row: close(row['near'],expected_tide(2,10))


def exercise(b,legacy):
    setup(b,legacy)
    fields,boundary={'elliptic_orbit':ellipse,'binary_orbit':binary,'hohmann':hohmann,'tidal_gradient':tidal}[b.lab](b)
    b.key('[data-practice-view="2d"]')
    for key,value in fields.items():
        field(b,key,value)
    boundary(trial(b,4,True))
    b.key('[data-practice-view="3d"]')
    b.ready()
    if b.touch:
        label=b.shell.locator('.practice-screen-label:visible').filter(has_text=METER[b.lab])
        reading=label.locator('.practice-screen-value')
        expect(reading).to_have_text(re.compile(r'\d+,\d{3}'))
        assert reading.evaluate('element=>element.scrollWidth<=element.clientWidth+1')
    notes={'prediction':'Dự đoán trước khi quan sát','conclusion':'So sánh số đo quỹ đạo'}
    b.shell.locator('details:has(#practicePrediction) > summary').click()
    b.shell.locator('details:has(#practiceConclusion) > summary').click()
    for key,value in notes.items():
        b.shell.locator('[data-practice-note='+key+']').fill(value)
    b.shell.locator('#practiceGraph > summary').click()
    expect(b.shell.locator('#practicePlot circle')).to_have_count(4)
    b.page.wait_for_function("""({lab,notes})=>{
      const run=JSON.parse(localStorage.getItem('quanh-practice-'+lab+'-v1')).runs[0];
      return Object.entries(notes).every(([key,value])=>run.notes[key]===value);
    }""",arg={'lab':b.lab,'notes':notes})
    b.roundtrip(4,['survey-'+part for part in PARTS])
    for key,value in notes.items():
        expect(b.shell.locator('[data-practice-note='+key+']')).to_have_value(value)
    assert b.page.evaluate("(id)=>JSON.parse(localStorage.getItem('thpt-lab-v1'))[id]",b.lab)==legacy


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4179')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--lab',choices=DEFAULTS)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else DEFAULTS:
                    legacy={'state':DEFAULTS[lab],'config':{'viewMode':'3d'},'rows':[{'values':list(DEFAULTS[lab].values())}],
                            'notes':'Sổ tay cũ','prediction':'Dự đoán cũ'}
                    print(f'RUN {lab} {width}px',flush=True)
                    b=Survey(browser,args.url,lab,width,{'thpt-lab-v1':{lab:legacy}})
                    try:
                        exercise(b,legacy)
                        if args.screenshots:
                            args.screenshots.mkdir(parents=True,exist_ok=True)
                            b.canvas.screenshot(path=args.screenshots/f'{lab}-{width}.png')
                        print(f'PASS {lab} {width}px instrument fit, direct observations, boundary, repeat, notebook and reload',flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()