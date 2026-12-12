#!/usr/bin/env python3
"""Use five real capacitor plate rigs through their canonical routes."""
import argparse
from pathlib import Path
from runpy import run_path

from playwright.sync_api import expect,sync_playwright

Bench=run_path(str(Path(__file__).with_name('browser-electrical-three-v102.py')))['Bench']
CASES=('capacitor_plate','capacitor_force','dielectric','isolated_dielectric','layered_dielectric')


def exercise(b):
    chamber=b.name
    isolated=chamber=='isolated_dielectric'
    force=chamber=='capacitor_force'
    layers=chamber=='layered_dielectric'
    status=b.page.locator('#practiceStatus')
    record=b.page.locator('[data-practice-action=record]')
    def click(name):
        b.click('plate-'+name)
    def setting(key,value):
        field=b.apparatus.locator(f'[data-plate-field={key}]')
        field.fill(str(value))
        field.press('Tab')
    def save(i):
        click('read')
        expect(record).to_be_enabled()
        record.press('Enter')
        expect(b.page.locator('#practiceRows tr')).to_have_count(i)
        return b.stored()['runs'][0]['readings'][-1]['values']

    click('power')
    expect(status).to_contain_text('hai bản')
    expect(record).to_be_disabled()
    for part in ('first','second','sensor'):
        click(part)
    assert all(b.state()[key] for key in ('first','second','sensor')),b.state()
    if layers:
        click('power')
        expect(status).to_contain_text('hai lớp')
        click('sheet')
        click('extra')
    if force:
        click('power')
        expect(status).to_contain_text('Đặt mốc')
        click('zero')
    click('power')
    if isolated:
        click('sheet')
        expect(status).to_contain_text('Ngắt nguồn nạp')
        click('isolate')
    first=save(1)
    if chamber in ('capacitor_plate','capacitor_force','layered_dielectric'):
        start=b.projected('plate-second')
        b.drag('plate-second',{'x':start['x']+b.canvas.bounding_box()['width']*.06,'y':start['y']})
        assert b.state()['gap']>(20 if layers else 10),b.state()
        expect(record).to_be_disabled()
    if chamber=='capacitor_plate':
        assert first['capacityPF']==88.541878,first
        setting('gap',.5)
        second=save(2)
        assert second['capacityPF']==177.083756,second
        setting('gap',.2)
        setting('voltage',0)
        third=save(3)
        assert third['capacityPF']==442.709391 and third['chargeNC']==0,third
    elif force:
        assert first['forceUN']==6.375015,first
        setting('gap',.5)
        second=save(2)
        assert abs(second['forceUN']-4*first['forceUN'])<.000002,second
        setting('gap',.2)
        setting('voltage',0)
        third=save(3)
        assert third['fieldKV']==third['forceUN']==0,third
    elif chamber=='dielectric':
        assert first['chargeNC']==1.2 and first['permittivity']==1,first
        click('sheet')
        second=save(2)
        assert second['chargeNC']==3.6 and second['voltageV']==12,second
        setting('dielectric',8)
        third=save(3)
        assert third['chargeNC']==9.6 and third['capacityPF']==800,third
    elif isolated:
        assert first['voltageV']==20 and first['releasedNJ']==0,first
        click('sheet')
        second=save(2)
        assert second['voltageV']==6.666667 and second['chargeNC']==1,second
        setting('dielectric',6)
        third=save(3)
        assert third['chargeNC']==1 and third['voltageV']==3.333333,third
    else:
        assert (first['field1'],first['field2'])==(8,4),first
        setting('gap',2)
        setting('fraction',.9)
        second=save(2)
        assert abs(second['field1']*1.8 + second['field2']*.2 - 12)<.000002,second
        setting('fraction',.1)
        setting('dielectric',1)
        setting('gap',.5)
        setting('voltage',1)
        third=save(3)
        assert abs(third['field2']-2*third['field1'])<.000002,third
        assert abs(third['field1']*.05+third['field2']*.45-1)<.000002,third
    b.verify_notebook(3)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=CASES)
    args=parser.parse_args()
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                for lab in (args.lab,) if args.lab else CASES:
                    b=Bench(browser,args.url,lab,width)
                    try:
                        exercise(b)
                        print(f'PASS {lab} {width}px direct plates, gates, repeat and archive',flush=True)
                    finally:
                        b.context.close()
        finally:
            browser.close()
