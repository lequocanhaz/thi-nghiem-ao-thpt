#!/usr/bin/env python3
"""Assemble and read four network benches through primary laboratory routes."""
import argparse
import json
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect, sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
CASES=('kirchhoff_loop','two_meshes','thevenin_norton','resistor_ladder')
PARTS={
    'kirchhoff_loop':('E1','E2','R'),
    'two_meshes':('E1','E2','R1','RC','R2'),
    'thevenin_norton':('E1','E2','R1','R2'),
    'resistor_ladder':('E1','S1'),
}
PORT_TEXT={'kirchhoff_loop':('R+','E₁+','COM'),'two_meshes':('I₁','I₁−I₂','I₂','COM'),
           'thevenin_norton':('Ra +','E₁+','COM'),'resistor_ladder':('Nút cuối','Đầu vào','COM')}


def close(actual,expected):
    assert abs(actual-expected)<1e-6,(actual,expected)


def exercise(bench,screenshots):
    name=bench.name
    button=bench.page.locator('[data-practice-action=record]')
    status=bench.page.locator('#practiceStatus')

    def tap(key):
        bench.click('network-'+key)

    def wire(key,port):
        bench.drag('lead-'+key,bench.projected('terminal-'+port))
        assert bench.state()[key]==port,bench.state()

    def field(key,value):
        control=bench.apparatus.locator(f'[data-network-field={key}]')
        control.fill(str(value))
        control.press('Tab')
        assert bench.state()[key]==value,bench.state()

    def read(index):
        tap('read')
        expect(button).to_be_enabled()
        button.press('Enter')
        expect(bench.page.locator('#practiceRows tr')).to_have_count(index)
        return bench.stored()['runs'][0]['readings'][-1]['values']

    tap('switch')
    expect(status).to_contain_text('Lắp đủ')
    expect(button).to_be_disabled()
    if name=='resistor_ladder':
        tap('part-S4')
        expect(status).to_contain_text('Lắp tầng kế tiếp')
    for index,key in enumerate(PARTS[name]):
        tap('part-'+key)
        assert bench.state()['components']==(1<<(index+1))-1,bench.state()
    tap('switch')
    expect(status).to_contain_text('chưa nối')
    if bench.touch:
        captions=bench.apparatus.locator('.practice-screen-label:visible .practice-screen-caption')
        for text in PORT_TEXT[name]:
            comb=bench.apparatus.get_by_text(text,exact=True).and_(captions)
            expect(comb).to_be_visible()
    wire('red','A')
    wire('black','A')
    tap('switch')
    expect(status).to_contain_text('cùng một cổng')
    expect(button).to_be_disabled()
    wire('black','COM')
    if name!='two_meshes':
        wire('red','X')
        tap('switch')
        expect(status).to_contain_text('đúng cổng')
        wire('red','A')
    tap('switch')
    assert bench.state()['power'],bench.state()
    tap('part-E1')
    expect(status).to_contain_text('Ngắt nguồn')
    first=read(1)
    if bench.touch:
        label=bench.apparatus.locator('.practice-screen-label:visible').filter(has_text='Số đo').first
        expect(label).to_be_visible()
        assert label.evaluate(r'''el=>{
            const {fontSize,color,backgroundColor}=getComputedStyle(el);
            const luminance=value=>value.match(/\d+/g).slice(0,3).map(Number).map(channel=>{
                const fraction=channel/255;
                return fraction<=.04045?fraction/12.92:((fraction+.055)/1.055)**2.4;
            }).reduce((value,channel,i)=>value+channel*[.2126,.7152,.0722][i],0);
            const contrast=(luminance(color)+.05)/(luminance(backgroundColor)+.05);
            const frame=el.closest('.practice-three-stage').getBoundingClientRect();
            const marker=el.getBoundingClientRect();
            return Number.parseFloat(fontSize)>=12 && contrast>=4.5 && el.scrollWidth<=el.clientWidth+1
                && marker.left>=frame.left && marker.right<=frame.right;
        }''')
    if screenshots:
        bench.apparatus.locator('.practice-three-stage').screenshot(
            path=screenshots/f'{name}-{bench.page.viewport_size["width"]}.png')
    if name=='kirchhoff_loop':
        close(first['reading'],.3)
        close(first['power'],1.8)
        field('source2',9)
        expect(button).to_be_disabled()
        close(read(2)['reading'],0)
        tap('switch')
        field('resistance',2)
        field('source2',12)
        tap('switch')
        third=read(3)
        close(third['reading'],-1.5)
        close(third['power'],4.5)
    elif name=='two_meshes':
        shared=(12/30-6/40)/(1/30+1/40+1/20)
        close(first['reading'],(12-shared)/30)
        tap('switch')
        wire('red','B')
        tap('switch')
        close(read(2)['reading'],shared/20)
        tap('switch')
        wire('red','C')
        tap('switch')
        close(read(3)['reading'],(6+shared)/40)
        field('source2',12)
        close(read(4)['reading'],(12+(12/30-12/40)/(1/30+1/40+1/20))/40)
    elif name=='thevenin_norton':
        close(first['voltage'],6.75)
        close(first['milliamps'],67.5)
        for index,model in enumerate(('thevenin','norton'),2):
            tap('switch')
            tap('model')
            assert bench.state()['model']==model,bench.state()
            tap('switch')
            close(read(index)['voltage'],first['voltage'])
        field('load',500)
        close(read(4)['voltage'],.27/(.03+.002))
        tap('switch')
        tap('mode')
        assert bench.state()['mode']=='open',bench.state()
        tap('switch')
        opened=read(5)
        close(opened['voltage'],9)
        close(opened['milliamps'],0)
        tap('switch')
        tap('mode')
        assert bench.state()['mode']=='short',bench.state()
        tap('switch')
        short=read(6)
        close(short['milliamps'],270)
        close(short['voltage'],0)
    else:
        close(first['voltage'],7.5)
        close(first['equivalent'],80)
        tap('switch')
        tap('part-S2')
        tap('switch')
        close(read(2)['voltage'],300/79)
        tap('switch')
        for stage in range(3,7):
            tap('part-S'+str(stage))
        assert bench.state()['components']==127,bench.state()
        tap('switch')
        third=read(3)
        assert third['stages']==6
        previous,coefficient=1,1.6
        for _ in range(5):
            previous,coefficient=coefficient,2.6*coefficient-previous
        close(third['voltage'],12/coefficient)
    bench.verify_notebook({'two_meshes':4,'thevenin_norton':6}.get(name,3))


def legacy_archive(bench):
    legacy={
        'state':{'source2':3,'r1':50,'r2':100,'series':30,'shunt':50,'stages':3,'resistance':20,'t':.5},
        'config':{'mode':2},'rows':[{'t':.5,'reading':.25}],
        'notes':'Kiểm tra bản cũ','prediction':'Dòng có dấu',
    }
    stored=json.dumps(json.dumps({bench.name:legacy},ensure_ascii=False))
    bench.context.add_init_script(f'localStorage.setItem("thpt-lab-v1",{stored});')
    bench.page.reload(wait_until='domcontentloaded')
    archive=bench.page.locator('[data-practice-action=legacy]')
    expect(archive).to_have_count(1,timeout=20000)
    with bench.page.expect_download() as downloaded:
        archive.press('Enter')
    data=json.loads(Path(downloaded.value.path()).read_text(encoding='utf-8'))
    assert data=={'schema':'thpt.session.v1','id':bench.name,**legacy,'progress':[False]*3},data
    assert bench.page.evaluate('(id)=>JSON.parse(localStorage.getItem("thpt-lab-v1"))[id]',bench.name)==legacy


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=CASES)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for name in (args.lab,) if args.lab else CASES:
                    bench=Bench(browser,args.url,name,width)
                    try:
                        exercise(bench,args.screenshots)
                        if width==1280:
                            legacy_archive(bench)
                        print(f'PASS {name} {width}px assembly, clip gates, repeat readings and notebook'
                              +(', prior-session archive' if width==1280 else ', compact meter label'),flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()
