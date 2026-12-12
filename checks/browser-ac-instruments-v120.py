#!/usr/bin/env python3
"""Operate six AC, transformer and voltmeter primary benches through their physical targets."""
from pathlib import Path
from runpy import run_path
from math import hypot, pi

from playwright.sync_api import expect

base=run_path(str(Path(__file__).with_name('browser-electric-measurement-v119.py')))
near=base['near']
PARTS={
    'ac':('source','resistance','sense','scope'),
    'rlc_resonance':('source','inductance','capacity','resistance','sense','analyzer'),
    'rlc_bandwidth':('source','inductance','capacity','resistance','analyzer'),
    'ac_capacitance_bridge':('source','r1','r2','reference','sample','null'),
    'transformer':('source','n1','n2','core','load','meter'),
    'meter_loading':('source','r1','r2','meter'),
}
ACQUIRE={'ac':'Chụp sóng','rlc_bandwidth':'Quét dải','meter_loading':'bộ đệm'}


class Instrument(base['Instrument']):
    prefix='ai'


def assemble(b):
    b.apparatus.locator('[data-ai-action=read]').press('Enter')
    b.gate('Lắp đủ')
    if b.name=='transformer':
        b.tap('part-core')
        b.gate('hai cuộn')
    for index,key in enumerate(PARTS[b.name]):
        b.tap('part-'+key)
        assert b.state()['mounted']==(1<<(index+1))-1,(key,b.state())
    b.tap('power')
    b.gate('chưa nối')
    b.wire('red','sense')
    b.wire('blue','sense')
    b.tap('power')
    b.gate('cùng cổng')
    b.wire('blue','COM')
    b.wire('red','power')
    b.tap('power')
    b.gate('sai vị trí')
    b.wire('red','sense')
    b.tap('power')
    assert b.state()['powered'],b.state()
    b.tap('part-source')
    b.gate('Ngắt nguồn')
    if b.name in ACQUIRE:
        b.tap('read')
        b.gate(ACQUIRE[b.name])
        b.tap('acquire')
        assert b.state()['acquired'],b.state()


def exercise(b,shots):
    assemble(b)
    dial=b.apparatus.locator('[data-ai-dial]')
    if b.name=='ac_capacitance_bridge':
        b.tap('read')
        b.gate('chưa cân bằng')
        b.drag_dial(.06)
        assert b.state()['r1']>500,b.state()
        b.set_field('r1',1000)
        near(b.record_result(1)['unknown'],.1)
        b.tap('power')
        b.set_field('frequency',1000)
        b.tap('power')
        near(b.record_result(2)['reactance'],1e4/(2*pi))
        b.tap('power')
        b.set_field('sample',3)
        dial.press('End')
        b.tap('power')
        near(b.record_result(3)['unknown'],.2)
        b.capture(shots,'Cₓ')
        return
    first=b.record_result(1)
    if b.name=='transformer':
        assert first['u2']==6 and first['i2']==.3,first
        b.tap('power')
        b.tap('part-n2')
        b.gate('Mở gông')
        b.drag_dial(.06)
        assert b.state()['n2']>100,b.state()
        b.set_field('n2',200)
        b.tap('power')
        near(b.record_result(2)['u2'],12)
        b.tap('power')
        dial.press('End')
        b.tap('power')
        third=b.record_result(3)
        assert third['u2']==30 and third['power']==45,third
        b.capture(shots,'U₂ RMS')
        return
    key='t' if b.name=='ac' else 'meter' if b.name=='meter_loading' else 'frequency'
    old=b.state()[key]
    b.drag_dial(.065)
    assert b.state()[key]>old,b.state()
    expect(b.page.locator('[data-practice-action=record]')).to_be_disabled()
    if b.name=='ac':
        assert first['voltage']==12 and first['i']==.6
        b.set_field('t',.25)
        near(b.record_result(2)['voltage'],0)
        dial.press('End')
        q=b.record_result(3)
        assert q['t']==6 and q['voltage']==12
        b.capture(shots,'u(t)')
    elif b.name=='rlc_resonance':
        near(first['current'],12/hypot(20,20*pi-200/pi))
        b.set_field('frequency',52)
        assert b.record_result(2)['phase']>0>first['phase']
        dial.press('End')
        assert b.record_result(3)['current']<first['current']
        b.capture(shots,'Dòng RMS')
    elif b.name=='rlc_bandwidth':
        near(first['bandwidth'],100/pi)
        near(first['upper']-first['lower'],first['bandwidth'])
        b.set_field('frequency',70)
        assert b.record_result(2)['gain']>first['gain']
        dial.press('Home')
        assert b.record_result(3)['gain']<first['gain']
        b.capture(shots,'Độ lợi')
    else:
        assert first['trueValue']==8 and first['measured']==7.5,first
        dial.press('Home')
        assert b.record_result(2)['measured']==4.8
        dial.press('End')
        assert b.record_result(3)['measured']>7.5
        b.capture(shots,'Áp đo')


if __name__=='__main__':
    base['browser_suite'](PARTS,exercise,Instrument)
