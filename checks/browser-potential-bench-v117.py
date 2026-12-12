#!/usr/bin/env python3
"""Test direct charge placement, coordinate probes and actual A-to-B gestures."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
PARTS={
    'potential_point':['source'],'potential_pair':['positive','negative'],
    'equipotential_map':['positive','negative'],'three_charge_energy':['one','two','third'],
    'electric_work_paths':['source'],
}


def drag_via(b,part,targets):
    start=b.projected(part)
    if b.cdp:
        b.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
        for end in targets:
            for step in range(1,10):
                point={k:start[k]+(end[k]-start[k])*step/9 for k in ('x','y')}
                b.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
            start=end
        b.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
    else:
        b.page.mouse.move(start['x'],start['y'])
        b.page.mouse.down()
        for point in targets:
            b.page.mouse.move(point['x'],point['y'],steps=10)
        b.page.mouse.up()


def run(b,screenshots):
    lab=b.name
    status=b.page.locator('#practiceStatus')
    record=b.page.locator('[data-practice-action=record]')
    read=lambda:b.click('potential-read')
    K=8.9875517923
    def setting(key,value):
        node=b.apparatus.locator(f'[data-potential-setting={key}]')
        node.fill(str(value))
        node.press('Tab')
    def set_part(part):
        b.drag('potential-part-'+part,b.projected('potential-slot-'+part))
    def capture(i):
        read()
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(i)
        return b.stored()['runs'][0]['readings'][-1]['values']
    read()
    expect(record).to_be_disabled()
    expect(status).to_contain_text('Đưa đủ')
    if lab=='three_charge_energy':
        set_part('third')
        expect(status).to_contain_text('hai nguồn đầu')
    for part in PARTS[lab]:
        set_part(part)
        assert b.state()['fitted'][part],(part,b.state())
    if lab in ('potential_point','potential_pair','equipotential_map'):
        read()
        expect(status).to_contain_text('Đặt đầu dò')
        b.drag('potential-probe',b.projected('potential-probe-first'))
        assert b.state()['x'] is not None,b.state()
    if lab=='potential_point':
        first=capture(1)
        assert math.isclose(first['potential'],K*4/first['distance'],rel_tol=1e-7),first
        setting('x',.5)
        second=capture(2)
        assert math.isclose(second['field'],16*K,rel_tol=1e-7),second
        setting('charge',0)
        setting('x',3)
        third=capture(3)
        assert third['potential']==third['field']==0,third
    elif lab=='potential_pair':
        first=capture(1)
        assert first['potential']>0
        setting('x',.15)
        read()
        expect(record).to_be_disabled()
        expect(status).to_contain_text('trùng điện tích điểm')
        setting('x',-first['distance'])
        second=capture(2)
        assert math.isclose(second['potential'],-first['potential'],rel_tol=1e-7)
        setting('x',0)
        third=capture(3)
        assert third['potential']==0 and third['near']>0,third
    elif lab=='equipotential_map':
        first=capture(1)
        assert first['potential']<0 and first['ey']<0,first
        setting('x',0)
        second=capture(2)
        assert second['potential']==second['ey']==0 and second['ex']>0,second
        setting('x',-2)
        setting('y',2)
        third=capture(3)
        assert third['potential']>0 and third['ey']>0,third
    elif lab=='three_charge_energy':
        first=capture(1)
        assert first['energy']==0 and first['workThird']<0,first
        setting('third',4)
        second=capture(2)
        assert math.isclose(second['energy'],K*50,rel_tol=1e-7),second
        setting('third',-4)
        third=capture(3)
        assert math.isclose(third['energy'],-K*30,rel_tol=1e-7),third
    else:
        def walk(route):
            end=b.projected('potential-b')
            via=[b.projected('potential-turn'),end] if route=='detourDone' else [end]
            drag_via(b,'potential-path-charge',via)
            assert b.state()[route],(route,b.state())
        read()
        expect(status).to_contain_text('cả hai đường')
        walk('straight')
        read()
        expect(record).to_be_disabled()
        walk('detourDone')
        first=capture(1)
        assert math.isclose(first['straightWork'],K*4,rel_tol=1e-7) and first['straightWork']==first['detourWork']
        setting('detour',1)
        walk('detourDone')
        walk('straight')
        second=capture(2)
        assert second['straightWork']==first['straightWork'] and second['pathLength']>first['pathLength']
        setting('end',.6)
        walk('straight')
        walk('detourDone')
        third=capture(3)
        assert third['straightWork']<second['straightWork'] and third['straightWork']==third['detourWork']
    if b.touch:
        label=b.apparatus.locator('.practice-screen-label:visible .practice-screen-value').filter(
            has_text='nJ' if lab in ('three_charge_energy','electric_work_paths') else 'V').first
        expect(label).to_be_visible()
        assert label.evaluate('node=>node.offsetWidth>0&&parseFloat(getComputedStyle(node).fontSize)>=13')
        if screenshots:
            screenshots.mkdir(exist_ok=True,parents=True)
            b.apparatus.locator('.practice-three-stage').screenshot(path=screenshots/f'{lab}-{b.page.viewport_size["width"]}.png')
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4179')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--angle',default='d3d11')
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=PARTS)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,
            args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else PARTS:
                    bench=Bench(browser,args.url,lab,width,warm_catalog=True)
                    try:
                        run(bench,args.screenshots)
                        print(f'PASS {lab} {width}px direct gestures, guards, numbers, notes and archive',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
