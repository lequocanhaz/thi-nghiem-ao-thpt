#!/usr/bin/env python3
"""Perform each four-stroke cycle through the canonical lesson, including a repeat via 2D controls."""
import argparse
from importlib.util import module_from_spec, spec_from_file_location
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


CYCLES = {
    'otto_cycle': [('insulated','compress'),('hot','transfer'),('insulated','expand'),('cold','transfer')],
    'diesel_cycle': [('insulated','compress'),('hot','expand'),('insulated','expand'),('cold','transfer')],
    'stirling_regenerator': [('hot','expand'),('regenerator','transfer'),('cold','compress'),('regenerator','transfer')]
}


def fixture():
    path = Path(__file__).with_name('browser-hydrostatics-three-v103.py')
    spec = spec_from_file_location('practice_browser_fixture',path)
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    module.DIAGRAMS.update(dict.fromkeys(CYCLES,'[data-engine-cycle-stage]'))
    return module.Bench


class Bench(fixture()):
    def stroke(self, direction):
        if direction == 'transfer':
            self.tap('engine:transfer')
            return
        start = self.point('engine:piston')
        shift = self.canvas.bounding_box()['width']*(.10 if direction=='expand' else -.10)
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for step in range(1,13):
                point = {'x':start['x']+shift*step/12,'y':start['y']}
                self.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(start['x']+shift,start['y'],steps=12)
            self.page.mouse.up()

    def control_key(self, action, value=None):
        selector = f'[data-engine-action={action}]'
        if value is not None:
            selector += f'[data-engine-value={value}]'
        self.control(selector).press('Enter')

    def setting(self, key, value):
        control = self.control(f'[data-engine-setting={key}]')
        control.fill(str(value))
        control.press('Tab')
        expect(control).to_have_value(str(value))

    def run_cycle(self, keyboard=False):
        diesel = self.lab == 'diesel_cycle'
        for index,(link,direction) in enumerate(CYCLES[self.lab]):
            state = self.state()
            if state['link'] != link:
                if keyboard:
                    self.control_key('link',link)
                else:
                    self.tap('engine:'+link)
                assert self.state()['link'] == link, self.state()
            lock = direction == 'transfer'
            if state['locked'] != lock:
                if not keyboard and lock:
                    self.stroke(direction)
                    expect(self.status).to_contain_text('Khóa chốt')
                    assert self.state()['step'] == index, self.state()
                if keyboard:
                    self.control_key('lock')
                else:
                    self.tap('engine:lock')
                assert self.state()['locked'] == lock, self.state()
            loaded = diesel and index==1
            if state['loaded'] != loaded:
                if not keyboard and loaded:
                    self.stroke(direction)
                    expect(self.status).to_contain_text('Đặt tải')
                    assert self.state()['step'] == index, self.state()
                if keyboard:
                    self.control_key('load')
                else:
                    self.tap('engine:load')
                assert self.state()['loaded'] == loaded, self.state()
            pressure = self.control('[data-engine-display=pressureKPa]').inner_text()
            if keyboard:
                self.control_key('stroke',direction)
            else:
                self.stroke(direction)
            assert self.state()['step'] == index+1, self.state()
            if loaded:
                expect(self.control('[data-engine-display=pressureKPa]')).to_have_text(pressure)
        expect(self.control('[data-engine-progress]')).to_contain_text('4/4')


def assert_energies(bench, row):
    rgas = .1*8.314462618
    state = bench.state()
    if bench.lab == 'stirling_regenerator':
        hot, cold, ratio = state['hotK'],state['coldK'],state['ratio']
        extra = (1-state['regeneration']/100)*1.5*rgas*(hot-cold)
        qin = rgas*hot*math.log(ratio)+extra
        qout = rgas*cold*math.log(ratio)+extra
        assert abs(row['extraHeatJ']-extra) <= .00501, row
        assert abs(row['endVolumeL']-3/ratio) <= .000501, row
    else:
        compression = state['compression']
        compressed = 300*compression**.4
        if bench.lab == 'otto_cycle':
            peak = state['peakK']
            qin = rgas/.4*(peak-compressed)
            qout = rgas/.4*(peak/compression**.4-300)
            assert abs(row['afterCompressionK']-compressed) <= .05001, row
        else:
            cutoff = state['cutoff']
            peak = compressed*cutoff
            qin = rgas*1.4/.4*(peak-compressed)
            qout = rgas/.4*(peak*(cutoff/compression)**.4-300)
            assert abs(row['holdPressureKPa']-rgas*compressed*compression/3) <= .00501, row
            assert abs(row['cutoffVolumeL']-3*cutoff/compression) <= .000501, row
        assert row['endVolumeL'] == 3, row
    work = qin-qout
    assert abs(row['workJ']-work) <= .00501, row
    assert abs(row['heatInJ']-qin) <= .00501 and abs(row['heatOutJ']-qout) <= .00501, row
    assert abs(row['efficiencyPercent']-100*work/qin) <= .00501, row


def check(bench,screenshots):
    bench.tap('engine:read')
    expect(bench.status).to_contain_text('Thực hiện đủ bốn')
    expect(bench.record).to_be_disabled()
    bench.tap('engine:piston')
    assert bench.state()['piston'], bench.state()
    bench.tap('engine:probes')
    assert bench.state()['probes'], bench.state()
    link,direction = CYCLES[bench.lab][0]
    bench.stroke(direction)
    expect(bench.status).to_contain_text('Gắn áo' if link=='insulated' else 'Gắn nguồn')
    bench.tap('engine:'+link)
    bench.stroke('expand' if direction=='compress' else 'compress')
    expect(bench.status).to_contain_text('Đẩy pít-tông' if direction=='compress' else 'Kéo pít-tông')
    bench.run_cycle()
    first = bench.save(1,'engine:read')
    assert_energies(bench,first)
    if bench.touch:
        labels = bench.shell.locator('.practice-screen-label:visible')
        expect(labels.filter(has_text='kPa')).to_be_visible()
        expect(labels.filter(has_text='4/4')).to_be_visible()
    if screenshots:
        bench.shell.locator('.practice-three-stage').screenshot(path=screenshots/f'{bench.lab}-{bench.width}.png')
    bench.tap('engine:reset')
    expect(bench.record).to_be_disabled()
    bench.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(bench.diagram).to_be_visible()
    second_settings = {
        'otto_cycle': [('compression',12),('peakK',900)],
        'diesel_cycle': [('compression',20),('cutoff',1.1)],
        'stirling_regenerator': [('regeneration',100)]
    }
    for key,value in second_settings[bench.lab]:
        bench.setting(key,value)
    bench.run_cycle(keyboard=True)
    bench.control_key('sample')
    second = bench.save(2)
    assert_energies(bench,second)
    if bench.lab=='stirling_regenerator':
        assert second['extraHeatJ']==0 and second['efficiencyPercent']==50 and first['extraHeatJ']>0,second
        assert first['workJ']==second['workJ'],(first,second)
    bench.shell.locator('[data-practice-view="3d"]').press('Enter')
    bench.wait_3d()
    bench.verify(2,'efficiencyPercent (%)')


if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--lab',choices=tuple(CYCLES))
    parser.add_argument('--screenshots',type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as tool:
        browser = tool.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            for lab in (args.lab,) if args.lab else CYCLES:
                for width in (args.width,) if args.width else (1280,390,320):
                    bench = Bench(browser,args.url,lab,width)
                    try:
                        check(bench,args.screenshots)
                        print(f'PASS {lab} {width}px physical cycle, invalid setup, limit, repeat, labels, reload and export',flush=True)
                    finally:
                        bench.close()
        finally:
            browser.close()
