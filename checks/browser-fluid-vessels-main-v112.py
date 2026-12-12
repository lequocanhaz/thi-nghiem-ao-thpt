#!/usr/bin/env python3
"""Operate the three canonical fluid vessel benches through the 3D canvas."""
import argparse
from importlib.util import module_from_spec,spec_from_file_location
import math
from pathlib import Path

from playwright.sync_api import expect,sync_playwright


IDS=('siphon','stokes_settling','metacentric')


def fixture():
    path=Path(__file__).with_name('browser-hydrostatics-three-v103.py')
    spec=spec_from_file_location('fluid_vessels_fixture',path)
    module=module_from_spec(spec)
    spec.loader.exec_module(module)
    module.DIAGRAMS.update(dict.fromkeys(IDS,'[data-fluid-vessels-stage]'))
    return module.Bench


class Bench(fixture()):
    def slide(self,tool,axis,fraction):
        start=self.point(tool)
        end=dict(start)
        size=self.canvas.bounding_box()['width' if axis=='x' else 'height']
        end[axis]+=size*fraction
        if self.cdp:
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[start]})
            for i in range(1,15):
                point={key:start[key]+(end[key]-start[key])*i/14 for key in ('x','y')}
                self.cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[point]})
            self.cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            self.page.mouse.move(start['x'],start['y'])
            self.page.mouse.down()
            self.page.mouse.move(end['x'],end['y'],steps=14)
            self.page.mouse.up()

    def setting(self,key,value):
        field=self.control(f'[data-vessel-field={key}]')
        field.fill(str(value))
        field.press('Tab')
        assert float(field.input_value())==value

    def keyboard(self,key):
        self.control(f'[data-vessel-action={key}]').press('Enter')

    def settle(self):
        self.page.wait_for_function("""(id)=>JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))
            .runs[0].state.phase==='complete'""",arg=self.lab,timeout=10000)
        expect(self.record).to_be_disabled()


def model(row,experiment):
    if experiment=='siphon':
        assert abs(row['velocity']-math.sqrt(2*9.81*row['dropM']))<.000051,row
        assert abs(row['pressureKPa']+9.81*(row['dropM']+row['topM'])-101.325)<.000051,row
        assert abs(row['pressureKPa']-row['marginKPa']-2.34)<.000051,row
        return
    if experiment=='stokes_settling':
        radius=row['radiusMM']*.001
        fluid_viscosity=row['viscosity']*.001
        bead_volume=4*math.pi*radius**3/3
        v=(row['density']-1000)*9.81*bead_volume/(6*math.pi*fluid_viscosity*radius)
        assert abs(row['speed']-v*1000)<.0000051,row
        assert abs(row['timeS']-row['spacingMM']/(v*1000))<.000051,row
        return
    displacement=row['widthM']*row['draftM']
    gm=(row['widthM']**3/12)/displacement-row['bgM']
    torque=-1000*9.81*displacement*gm*math.sin(math.radians(row['angleDeg']))
    assert abs(row['torqueNM']-torque)<.0000051,row
    assert abs(row['gmM']-gm)<.00000051,row


def check(bench,screenshots):
    name=bench.lab
    siphon=name=='siphon'
    settling=name=='stokes_settling'
    bench.tap('fluid:start')
    expect(bench.status).to_contain_text('Lắp đủ dụng cụ')
    expect(bench.record).to_be_disabled()
    for part in ('base','device','meter'):
        bench.tap('fluid:'+part)
        assert bench.state()['fitted'][part],(part,bench.state())
    if siphon:
        bench.tap('fluid:start')
        expect(bench.status).to_contain_text('Mồi đầy nước')
        bench.tap('fluid:prime')
        assert bench.state()['primed']

    def take(count):
        bench.tap('fluid:start')
        bench.settle()
        measured=bench.save(count,'fluid:read')
        model(measured,name)
        return measured

    first=take(1)
    if siphon:
        assert first['pressureKPa']==81.705 and first['velocity']==4.4294,first
        tool,direction,delta,tick='top','y',-.105,'top'
        key,unit='pressureKPa','kPa'
    elif settling:
        assert first['speed']==.1635 and first['spacingMM']==40,first
        tool,direction,delta,tick='spacing','y',.10,'spacing'
        key,unit='speed','mm/s'
    else:
        assert first['stable']==1 and first['torqueNM']==-2.99082,first
        tool,direction,delta,tick='bg','y',-.10,'bg'
        key,unit='torqueNM','N·m'
    if bench.touch:
        value=bench.page.evaluate("(v)=>v.toLocaleString('vi-VN',{maximumSignificantDigits:10})",first[key])
        expect(bench.shell.locator('.practice-screen-label:visible').filter(has_text=f'{value} {unit}')).to_be_visible()
    if screenshots:
        bench.shell.locator('.practice-three-stage').screenshot(path=screenshots/f'{name}-{bench.width}.png')

    previous=bench.state()[tick]
    bench.slide('fluid:'+tool,direction,delta)
    assert bench.state()[tick]>previous,bench.state()
    expect(bench.record).to_be_disabled()
    repeated=take(2)
    if siphon:
        assert repeated['velocity']==first['velocity'] and repeated['pressureKPa']<first['pressureKPa'],repeated
    elif settling:
        assert repeated['speed']==first['speed'] and repeated['timeS']>first['timeS'],repeated
    else:
        assert repeated['stable']==-1 and repeated['torqueNM']>0,repeated

    bench.shell.locator('[data-practice-view="2d"]').press('Enter')
    expect(bench.diagram).to_be_visible()
    if siphon:
        bench.setting('top',5)
        bench.setting('drop',3)
    elif settling:
        bench.setting('radius',.15)
        bench.setting('density',8000)
        bench.setting('viscosity',10)
        bench.keyboard('start')
        expect(bench.status).to_contain_text('Reynolds thử vượt 0,1')
        expect(bench.record).to_be_disabled()
        bench.setting('viscosity',100)
        bench.setting('spacing',20)
    else:
        bench.setting('width',.60)
        bench.setting('draft',.30)
        bench.setting('bg',.10)
    bench.keyboard('start')
    bench.settle()
    bench.keyboard('read')
    boundary=bench.save(3)
    model(boundary,name)
    if siphon:
        assert boundary['pressureKPa']==22.845,boundary
    elif settling:
        assert boundary['speed']==3.4335 and boundary['reynolds']<.1,boundary
    else:
        assert boundary['stable']==0 and boundary['torqueNM']==0,boundary
    bench.shell.locator('[data-practice-view="3d"]').press('Enter')
    bench.wait_3d()
    bench.verify(3,f'{key} ({unit})')


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4178')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--lab',choices=IDS)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as tool:
        browser=tool.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            for lab in (args.lab,) if args.lab else IDS:
                for width in (args.width,) if args.width else (1280,390,320):
                    bench=Bench(browser,args.url,lab,width)
                    try:
                        check(bench,args.screenshots)
                        print(f'PASS {lab} {width}px direct setup, movement, measurement, limits and notebook',flush=True)
                    finally:
                        bench.close()
        finally:
            browser.close()
