#!/usr/bin/env python3
"""Place wire fixtures and test direct load, current and drawing measurements."""
import argparse
import math
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
LABS=('elastic_modulus','resistivity','wire_stretch')


def run(b,screenshots):
    lab=b.name
    load=lab=='elastic_modulus'
    power=lab=='resistivity'
    stretch=lab=='wire_stretch'
    activation='zero' if load else 'power' if power else 'lock'
    record=b.page.locator('[data-practice-action=record]')
    status=b.page.locator('#practiceStatus')
    def act(action):
        b.click('specimen-'+action)
    def setting(key,value):
        item=b.apparatus.locator(f'[data-wire-specimen-setting={key}]')
        item.fill(str(value))
        item.press('Tab')
    def capture(n):
        act('read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(n)
        return b.stored()['runs'][0]['readings'][-1]['values']
    def lead(n,destination):
        b.drag('lead-'+n,b.projected('terminal-'+destination))
        assert b.state()[n]==destination,(n,destination,b.state())
    act('read')
    expect(record).to_be_disabled()
    expect(status).to_contain_text('Gắn đủ mẫu dây')
    for part in ('wire','die' if stretch else 'frame','source','sensor'):
        b.drag('specimen-part-'+part,b.projected('specimen-slot-'+part))
        assert b.state()['parts'][part],(part,b.state())
    if not load:
        lead('lead1','A')
        lead('lead2','A')
        act('read')
        expect(status).to_contain_text('hai đầu khác nhau')
        expect(record).to_be_disabled()
        lead('lead2','B')
    else:
        act('read')
        expect(status).to_contain_text('Đặt mốc')
    act(activation)
    first=capture(1)
    if load:
        assert first['force']==first['extension']==0,first
        point=b.projected('specimen-dial')
        b.drag('specimen-dial',{'x':point['x']+b.canvas.bounding_box()['width']*.14,'y':point['y']})
        assert b.state()['force']>0
        second=capture(2)
        assert math.isclose(second['extension'],.02*second['force'],rel_tol=1e-7),second
        act('zero')
        expect(status).to_contain_text('Hạ tải')
        setting('force',30)
        third=capture(3)
        assert third['extension']==.60 and third['stress']==60,third
    elif power:
        assert first['resistance']==.425 and math.isclose(first['i'],1/.425,rel_tol=1e-7),first
        setting('u',0)
        act('read')
        expect(record).to_be_disabled()
        expect(status).to_contain_text('khác 0')
        point=b.projected('specimen-dial')
        b.drag('specimen-dial',{'x':point['x']+b.canvas.bounding_box()['width']*.13,'y':point['y']})
        assert b.state()['u']>0
        second=capture(2)
        assert second['resistance']==first['resistance'] and second['i']>first['i'],second
        act('power')
        setting('length',20)
        act('power')
        third=capture(3)
        assert third['resistance']==1.7,third
    else:
        assert first['resistance']==5 and first['area']==1,first
        point=b.projected('specimen-draw-handle')
        b.drag('specimen-draw-handle',{'x':point['x']+b.canvas.bounding_box()['width']*.12,'y':point['y']})
        assert b.state()['factor']>10
        act('read')
        expect(status).to_contain_text('Giữ kẹp dây')
        expect(record).to_be_disabled()
        act('lock')
        second=capture(2)
        assert second['resistance']>first['resistance'] and second['area']<first['area'],second
        setting('factor',4)
        act('lock')
        third=capture(3)
        assert third['resistance']==80 and third['area']==.25 and third['ratio']==16,third
    if b.touch:
        label=b.apparatus.locator('.practice-screen-label:visible .practice-screen-value').filter(has_text='mm' if load else 'Ω').first
        expect(label).to_be_visible()
        assert label.evaluate('node=>node.offsetWidth>0&&parseFloat(getComputedStyle(node).fontSize)>=13')
        if screenshots:
            screenshots.mkdir(exist_ok=True,parents=True)
            b.apparatus.locator('.practice-three-stage').screenshot(path=screenshots/f'{lab}-{b.page.viewport_size["width"]}.png')
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4189')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--angle',default='d3d11')
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=LABS)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,
            args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else LABS:
                    bench=Bench(browser,args.url,lab,width,warm_catalog=True)
                    try:
                        run(bench,args.screenshots)
                        print(f'PASS {lab} {width}px direct fit, instrument use, model guards, repeat and live notebook',flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
