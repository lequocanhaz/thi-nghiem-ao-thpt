#!/usr/bin/env python3
"""Wire and operate three capacitor experiments on their main pages."""
import argparse
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
CASES=('capacitor_series','capacitor_parallel','charge_sharing')


def exercise(b, screenshots=None):
    series=b.name=='capacitor_series'
    sharing=b.name=='charge_sharing'
    record=b.page.locator('[data-practice-action=record]')
    status=b.page.locator('#practiceStatus')
    def push(key):
        b.click('cap-board-'+key)
    def wire(key,port):
        b.drag('lead-'+key,b.projected('terminal-'+port))
    def setting(key,value):
        field=b.apparatus.locator(f'[data-cap-board-field={key}]')
        field.fill(str(value))
        field.press('Tab')
    def save(index):
        push('read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(index)
        return b.stored()['runs'][0]['readings'][-1]['values']
    colors={'c1p':'P','c1n':'M' if series else 'N','c2p':'M' if series else 'P','c2n':'N'}
    push('charge' if sharing else 'power')
    expect(status).to_contain_text('Lắp cả hai tụ')
    expect(record).to_be_disabled()
    for piece in ('first','second'):
        b.click('cap-fit-'+piece)
    assert b.state()['first'] and b.state()['second'],b.state()
    if sharing:
        push('charge')
        assert b.state()['phase']=='charged',b.state()
        wire('c1p','P')
        expect(status).to_contain_text('Ngắt cả hai')
        assert b.state()['wiring']['c1p']=='out',b.state()
        push('isolate')
    for lead,port in colors.items():
        wire(lead,port)
        assert b.state()['wiring'][lead]==port,(lead,port,b.state())
    if not sharing:
        wire('c1n','P')
        push('power')
        expect(status).to_contain_text('nối tắt')
        expect(record).to_be_disabled()
        wire('c1n',colors['c1n'])
    push('equalize' if sharing else 'power')
    first=save(1)
    if screenshots:
        b.apparatus.locator('.practice-three-stage').screenshot(path=screenshots/f'{b.name}-{b.width}.png')
    if sharing:
        assert (first['finalV'],first['lostUJ'],first['chargeUC'])==(5,1200,1500),first
        for index,pair in enumerate(((9,0),(5,5)),start=2):
            push('reset')
            setting('u1',pair[0])
            setting('u2',pair[1])
            push('charge')
            push('isolate')
            for lead,port in colors.items():
                b.apparatus.locator(f'[data-cap-board-wire={lead}]').select_option(port)
            push('equalize')
            row=save(index)
            assert (row['finalV'],row['lostUJ'])==((3,2700) if index==2 else (5,0)),row
    elif series:
        assert (first['capacityUF'],first['u1'],first['u2'])==(12,7.2,4.8),first
        push('power')
        setting('c2',20)
        push('power')
        second=save(2)
        assert (second['capacityUF'],second['u1'],second['u2'])==(10,6,6),second
        setting('voltage',0)
        third=save(3)
        assert (third['capacityUF'],third['u1'],third['u2'])==(10,0,0),third
    else:
        assert (first['capacityUF'],first['q1'],first['q2'])==(50,240,360),first
        setting('voltage',24)
        second=save(2)
        assert (second['q1'],second['q2'])==(480,720),second
        setting('voltage',0)
        third=save(3)
        assert (third['capacityUF'],third['q1'],third['q2'])==(50,0,0),third
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=CASES)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else CASES:
                    b=Bench(browser,args.url,lab,width)
                    try:
                        exercise(b,args.screenshots)
                        print(f'PASS {lab} {width}px direct leads, circuit guards, capture and notebook',flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()
