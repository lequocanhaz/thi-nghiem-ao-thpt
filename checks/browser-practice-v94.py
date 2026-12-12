#!/usr/bin/env python3
"""Exercise the integrated practice routes with browser input and inspect saved readings."""
import argparse
import hashlib
import json
import math
from pathlib import Path
from urllib.parse import quote, parse_qs, urlparse
from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--url', default='http://127.0.0.1:4200')
parser.add_argument('--out', default='work/practice-v94/accepted')
parser.add_argument('--only', default='')
parser.add_argument('--chromium', default='/usr/bin/chromium')
args = parser.parse_args()
out = Path(args.out)
out.mkdir(parents=True, exist_ok=True)
files = [Path('dist/app.js'),Path('dist/index.html'),Path('dist/boot.js'),*Path('dist/l3').glob('*practice*'),Path(__file__)]
fingerprint = lambda: {str(f):hashlib.sha256(f.read_bytes()).hexdigest() for f in files}
before = fingerprint()


class Bench:
    def __init__(self, browser, lab, width, entry=False):
        self.lab = lab
        self.width = width
        self.context = browser.new_context(viewport={'width':width,'height':900},has_touch=width<600,accept_downloads=True)
        if entry:
            # A prior simulation session can already exist on a student's device.
            self.context.add_init_script("""(() => {
                const key = 'thpt-lab-v1';
                if (!localStorage.getItem(key)) {
                    const state = {u:7.5,r:15,t:0};
                    const prior = {state,config:{viewMode:'3d'},notes:'Earlier report',
                                   rows:[{s:state,values:[7.5,0.5,15,3.75]}]};
                    localStorage.setItem(key,JSON.stringify({ohm:prior}));
                }
            })()""")
        self.page = self.context.new_page()
        self.errors = []
        self.page.on('pageerror', lambda error: self.errors.append(str(error)))
        self.page.on('dialog', lambda dialog: dialog.accept())
        base = args.url.rstrip('/')
        if entry:
            self.page.goto(base + '/index.html#library', wait_until='domcontentloaded')
            self.page.locator('#search').fill('ohm')
            self.activate('#cards a[href="#lab/ohm"]')
            assert self.page.url == base + '/index.html?q=ohm#lab/ohm'
        else:
            self.page.goto(base + '/#lab/' + lab, wait_until='domcontentloaded')
        apparatus = self.page.locator('[data-practice-id='+lab+'] #practiceApparatus')
        apparatus.wait_for()
        # All nine now start in WebGL. This suite uses the schematic's
        # keyboard, angular-drag and piston controls explicitly.
        self.page.locator('[data-practice-canvas]').wait_for(timeout=24000)
        expect(self.page.locator('[data-practice-view="3d"]')).to_have_attribute('aria-pressed','true')
        self.activate('[data-practice-view="2d"]')
        expect(apparatus).to_have_attribute('data-practice-shown','2d')

    def activate(self, selector):
        target = self.page.locator(selector)
        if self.width < 600:
            target.tap()
        else:
            target.click()

    def drag(self, selector, dx, dy=0):
        target = self.page.locator(selector)
        target.scroll_into_view_if_needed()
        box = target.bounding_box()
        x, y = box['x']+box['width']/2, box['y']+box['height']/2
        self.page.mouse.move(x,y)
        self.page.mouse.down()
        self.page.mouse.move(x+dx,y+dy,steps=12)
        self.page.mouse.up()

    def saved(self):
        return self.page.evaluate('(id) => JSON.parse(localStorage.getItem("quanh-practice-"+id+"-v1"))',self.lab)

    def record(self, expected_count):
        self.activate('[data-practice-action=record]')
        expect(self.page.locator('#practiceRows tr')).to_have_count(expected_count)
        return self.saved()['runs'][-1]['readings'][-1]['values']

    def layout(self):
        assert self.page.evaluate('() => document.documentElement.scrollWidth <= innerWidth+1')
        assert not self.errors
        self.page.evaluate('() => window.scrollTo(0,0)')
        self.page.screenshot(path=str(out/f'{self.lab}-{self.width}.png'),full_page=True)


def circuit(bench):
    p = bench.page
    for lead, target in [('source','sourceN')]:
        bench.activate('[data-ohm-lead='+lead+']')
        bench.activate('[data-ohm-terminal='+target+']')
    bench.activate('[data-ohm-switch]')
    expect(p.locator('[data-practice-action=record]')).to_be_disabled()
    bench.activate('[data-ohm-switch]')
    for lead, target in [('source','ammeterP'),('ammeter','resistorP'),('return','sourceN'),('voltageP','resistorP'),('voltageN','resistorN')]:
        bench.activate('[data-ohm-lead='+lead+']')
        bench.activate('[data-ohm-terminal='+target+']')
    bench.activate('[data-ohm-switch]')
    assert bench.record(1) == {'voltage':6,'current':.6,'resistance':10}
    bench.activate('[data-ohm-switch]')
    p.locator('[data-ohm-setting=supplyV]').fill('9')
    p.locator('[data-ohm-setting=supplyV]').press('Tab')
    bench.activate('[data-ohm-switch]')
    assert bench.record(2) == {'voltage':9,'current':.9,'resistance':10}
    return {'shortBlocksRecord':True,'currentsA':[.6,.9]}


def optics(bench):
    p = bench.page
    expect(p.locator('[data-practice-action=record]')).to_be_disabled()
    screen = p.locator('[data-lens-tool=screenM]')
    for _ in range(5): screen.press('Shift+ArrowLeft')
    first = bench.record(1)
    assert first['objectDistanceM']==.24 and first['screenDistanceM']==.24
    obj = p.locator('[data-lens-tool=objectM]')
    for _ in range(3): obj.press('Shift+ArrowLeft')
    for _ in range(2): screen.press('Shift+ArrowLeft')
    second = bench.record(2)
    assert second['objectDistanceM']==.30 and second['screenDistanceM']==.20
    assert abs((1/.24+1/.24)-(1/.30+1/.20)) < 1e-10
    return {'unfocusedBlocksRecord':True,'focusDistancesM':[[.24,.24],[.30,.20]]}


def angular_drag(bench, tool, angle, radius, horizontal, vertical):
    p = bench.page
    handle = p.locator('[data-snell-tool=' + tool + ']')
    handle.scroll_into_view_if_needed()
    box = p.locator('.snell-stage').bounding_box()
    x = box['x'] + (320 + horizontal * radius * math.sin(math.radians(angle))) / 640 * box['width']
    y = box['y'] + (235 + vertical * radius * math.cos(math.radians(angle))) / 470 * box['height']
    handle_box = handle.bounding_box()
    sx = handle_box['x'] + handle_box['width'] / 2
    sy = handle_box['y'] + handle_box['height'] / 2
    if bench.width < 600:
        cdp = bench.context.new_cdp_session(p)
        cdp.send('Input.dispatchTouchEvent', {'type':'touchStart','touchPoints':[{'x':sx,'y':sy}]})
        for step in range(1,9):
            cdp.send('Input.dispatchTouchEvent', {'type':'touchMove','touchPoints':[{'x':sx+(x-sx)*step/8,'y':sy+(y-sy)*step/8}]})
        cdp.send('Input.dispatchTouchEvent', {'type':'touchEnd','touchPoints':[]})
        cdp.detach()
    else:
        p.mouse.move(sx, sy)
        p.mouse.down()
        p.mouse.move(x, y, steps=10)
        p.mouse.up()


def refraction(bench):
    p = bench.page
    record = p.locator('[data-practice-action=record]')
    for action in ['mount-source','mount-detector','light']:
        bench.activate('[data-snell-action=' + action + ']')
    expect(record).to_be_disabled()
    angular_drag(bench,'transmittedDeg',22,172,1,1)
    row = bench.record(1)
    assert row == {'incidenceDeg':30,'refractionDeg':22,'fromIndex':1,'toIndex':1.33}
    p.locator('[data-snell-side=from]').select_option('glass')
    p.locator('[data-snell-side=to]').select_option('air')
    angular_drag(bench,'sourceDeg',50,194,-1,-1)
    expect(record).to_be_disabled()
    expect(p.locator('.snell-status')).to_contain_text('không nhận được công suất')
    return {'incidenceDeg':30,'refractionDeg':22,'totalReflectionBlocksRefractionReading':True}


def total_reflection(bench):
    p = bench.page
    record = p.locator('[data-practice-action=record]')
    for action in ['mount-source','mount-detector','light']:
        bench.activate('[data-snell-action=' + action + ']')
    angular_drag(bench,'reflectedDeg',35,89,1,-1)
    expect(record).to_be_disabled()
    bench.activate('[data-snell-action=mount-collector]')
    angular_drag(bench,'sourceDeg',41,194,-1,-1)
    angular_drag(bench,'reflectedDeg',41,89,1,-1)
    before = bench.record(1)
    assert before['incidenceDeg'] == 41 and 0 < before['transmittedPct'] < 100
    p.locator('[data-snell-tool=sourceDeg]').press('ArrowUp')
    p.locator('[data-snell-tool=reflectedDeg]').press('ArrowUp')
    after = bench.record(2)
    assert after['incidenceDeg'] == 42 and after['transmittedPct'] == 0 and after['reflectedPct'] == 100
    return {'criticalBracketDeg':[41,42],'transmittedPowerPercent':[before['transmittedPct'],0],'collectorRequired':True}


def pendulum(bench):
    p = bench.page
    record = p.locator('[data-practice-action=record]')
    release = p.locator('[data-pendulum-action=release]')
    bob = p.locator('[data-pendulum-tool=bob]')
    expect(release).to_be_disabled()
    p.locator('[data-pendulum-mass]').select_option('500')
    bench.activate('[data-pendulum-action=mount]')
    for _ in range(8): bob.press('ArrowRight')
    bench.activate('[data-pendulum-action=release]')
    expect(record).to_be_disabled()
    expect(p.locator('.pendulum-status')).to_contain_text('không cắt tia')
    bench.activate('[data-pendulum-action=hold]')
    p.locator('[data-pendulum-tool=gate]').press('Home')
    for _ in range(8): bob.press('ArrowLeft')
    bench.activate('[data-pendulum-action=release]')
    expect(record).to_be_disabled()
    expect(p.locator('[data-pendulum-passes]')).to_have_text('3/3',timeout=10000)
    row = bench.record(1)
    assert row['lengthM'] == 1 and row['massKg'] == .5 and row['launchDeg'] == 8
    assert abs(row['periodS'] - 2 * math.pi * math.sqrt(1 / 9.81)) <= .0005
    return {'periodS':row['periodS'],'missedGateBlocksReading':True}


def spring(bench):
    p = bench.page
    rail = p.locator('[data-osc-rail]').bounding_box()
    bench.drag('[data-osc-mass]',rail['width']*.19)
    if p.locator('[data-osc-release]').is_visible():
        bench.activate('[data-osc-release]')
    bench.activate('[data-osc-start]')
    expect(p.locator('[data-practice-action=record]')).to_be_disabled()
    p.wait_for_function("() => Number(document.querySelector('[data-osc-cycles]').textContent)>=2")
    bench.activate('[data-osc-stop]')
    row = bench.record(1)
    assert row['cycles'] >= 2
    theoretical = 2*math.pi*math.sqrt(row['massKg']/row['stiffnessNPerM'])
    assert abs(row['meanPeriodS'] - theoretical) <= .0051 / row['cycles']
    assert row['amplitudeCm']>0
    return {'elapsedS':row['durationS'],'cycles':row['cycles'],'measuredPeriodS':row['meanPeriodS'],'referencePeriodS':theoretical}


def piston(bench):
    p = bench.page
    first = bench.record(1)
    box = p.locator('[data-gas-track]').bounding_box()
    bench.drag('[data-gas-piston]',-box['width']*.24)
    second = bench.record(2)
    assert second['volumeL'] < first['volumeL'] and second['pressureKPa'] > first['pressureKPa']
    assert abs(second['volumeL']*second['pressureKPa']-first['volumeL']*first['pressureKPa']) < 1.0
    return {'volumesL':[first['volumeL'],second['volumeL']],'pressuresKPa':[first['pressureKPa'],second['pressureKPa']]}


def ideal_gas(bench):
    p = bench.page
    sample = p.locator('[data-ideal-sample]')
    record = p.locator('[data-practice-action=record]')
    expect(record).to_be_disabled()
    sample.press('Enter')
    first = bench.record(1)
    assert first == {'volumeL':6,'pressureKPa':99.8,'temperatureK':300,'amountMol':.24}
    p.locator('[data-ideal-piston]').press('Home')
    p.locator('[data-ideal-valve]').press('Enter')
    p.locator('[data-ideal-pump]').press('Enter')
    sample.press('Enter')
    expect(record).to_be_disabled()
    p.locator('[data-ideal-valve]').press('Enter')
    p.locator('[data-ideal-bath="350"]').press('Enter')
    expect(p.locator('[data-ideal-feedback]')).to_have_attribute('data-ideal-state','settling')
    expect(record).to_be_disabled()
    expect(p.locator('[data-ideal-feedback]')).to_have_attribute('data-ideal-state','ready',timeout=10000)
    sample.press('Enter')
    second = bench.record(2)
    assert second['volumeL'] == 2 and second['temperatureK'] == 350 and second['amountMol'] == .28
    assert abs(second['pressureKPa'] - 0.28 * 8.314462618 * 350 / 2) < .1
    return {'volumesL':[first['volumeL'],second['volumeL']],'pressuresKPa':[first['pressureKPa'],second['pressureKPa']],
            'bathK':350,'amountMol':.28,'earlySampleBlocked':True}


def lever(bench):
    p = bench.page
    expect(p.locator('[data-practice-action=record]')).to_be_disabled()
    for load, hook in [(0,0),(1,4)]:
        bench.activate(f'[data-lever-load="{load}"]')
        bench.activate(f'[data-lever-hook="{hook}"]')
    row = bench.record(1)
    assert abs(row['netNm'])<1e-8 and abs(row['leftNm'])>1
    bench.activate('[data-lever-load="2"]')
    bench.activate('[data-lever-hook="4"]')
    assert bench.saved()['runs'][0]['events'][-1]['accepted'] is False
    bench.activate('[data-lever-hook="5"]')
    tilted = bench.record(2)
    assert tilted['netNm']<0
    return {'netNm':[row['netNm'],tilted['netNm']],'occupiedHookRejected':True}


def persistence(bench):
    p = bench.page
    previous = bench.saved()
    p.locator('#practiceGraph > summary').click()
    expect(p.locator('#practicePlot svg')).to_be_visible()
    p.locator('details:has(#practicePrediction) > summary').click()
    p.locator('#practicePrediction').fill('Giữ sơ đồ và số đo để so sánh.')
    p.wait_for_function('(id) => JSON.parse(localStorage.getItem("quanh-practice-"+id+"-v1")).runs[0].notes.prediction.length>0',arg=bench.lab)
    saved = bench.saved()
    assert saved['runs'][0]['readings']==previous['runs'][0]['readings']
    if bench.lab=='gas':
        with p.expect_download() as exported:
            bench.activate('[data-practice-action=json]')
        path = out/'exported-gas.json'
        exported.value.save_as(str(path))
        assert json.loads(path.read_text(encoding='utf-8'))==saved
        with p.expect_download() as exported:
            bench.activate('[data-practice-action=csv]')
        csv = out/'exported-gas.csv'
        exported.value.save_as(str(csv))
        assert 'pressureKPa (kPa)' in csv.read_text(encoding='utf-8-sig')
        p.locator('#practiceImport').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':b'{"labId":"lens"}'})
        expect(p.locator('#practiceStatus')).to_have_attribute('data-error','true')
        assert bench.saved()==saved
        bench.activate('[data-practice-action=new]')
        assert len(bench.saved()['runs'])==2
        p.locator('#practiceImport').set_input_files(str(path))
        expect(p.locator('#practiceRun')).to_contain_text('Lượt 1')
        assert bench.saved()==saved
    p.reload(wait_until='domcontentloaded')
    p.locator('.lab-interactive #practiceApparatus').wait_for()
    assert bench.saved()==saved
    expect(p.locator('#practiceRows tr')).to_have_count(len(saved['runs'][0]['readings']))
    if bench.lab=='ohm':
        expect(p.locator('[data-practice-view="2d"]')).to_have_attribute('aria-pressed','true')
        assert not p.locator('.practice-lab a[href*="view=model"]').count()
        bench.activate('#practiceStudy > summary')
        expect(p.locator('#practiceStudy [data-lesson=ohm]')).to_be_visible(timeout=15000)
        expect(p.locator('[data-practice-action=read-study]')).to_be_visible()
        expect(p.locator('[data-practice-action=stop-study]')).to_be_visible()
        main_url = p.url
        p.goto(main_url + '?view=model', wait_until='domcontentloaded')
        expect(p.locator('[data-practice-id=ohm] #practiceApparatus')).to_be_visible()
        assert p.url == main_url
        assert bench.saved()==saved
        shared = quote(json.dumps({'state':{'u':12,'r':20}}),safe='')
        p.goto(main_url + '?view=model&practice=1&source=classroom&s=' + shared, wait_until='domcontentloaded')
        expect(p.locator('[data-practice-id=ohm] #practiceApparatus')).to_be_visible()
        fragment = urlparse(p.url).fragment
        assert fragment.split('?')[0] == 'lab/ohm'
        assert parse_qs(fragment.split('?')[1]) == {'source':['classroom'],'s':[json.dumps({'state':{'u':12,'r':20}})]}
        assert not p.locator('[data-practice-entry], #visual[data-model]').count()
        with p.expect_download() as shared_export:
            bench.activate('[data-practice-action=legacy-link]')
        shared_setup = json.loads(Path(shared_export.value.path()).read_text(encoding='utf-8'))
        assert shared_setup['schema']=='thpt.session.v1' and shared_setup['id']=='ohm'
        assert shared_setup['state']['u']==12 and shared_setup['state']['r']==20 and shared_setup['rows']==[]
        assert bench.saved()==saved
        p.goto(main_url, wait_until='domcontentloaded')
        expect(p.locator('[data-practice-id=ohm] #practiceApparatus')).to_be_visible()
        with p.expect_download() as archived:
            bench.activate('[data-practice-action=legacy]')
        archived_path = out/'archived-ohm-model.json'
        archived.value.save_as(str(archived_path))
        archived_session = json.loads(archived_path.read_text(encoding='utf-8'))
        assert archived_session['schema']=='thpt.session.v1' and archived_session['id']=='ohm'
        assert archived_session['state']['u']==7.5 and archived_session['state']['r']==15
        assert archived_session['notes']=='Earlier report' and len(archived_session['rows'])==1
        expect(p.locator('[data-practice-view="2d"]')).to_have_attribute('aria-pressed','true')
        assert bench.saved()==saved
        expect(p.locator('#practiceRows tr')).to_have_count(len(saved['runs'][0]['readings']))
    if bench.lab=='gas':
        p.locator('#headerUtilities > summary').click()
        p.locator('[data-locale=en-US]').click()
        expect(p.locator('.practice-lab')).to_have_attribute('lang','en')
        assert bench.saved()==saved
        if not p.locator('[data-locale=vi-VN]').is_visible():
            p.locator('#headerUtilities > summary').click()
        p.locator('[data-locale=vi-VN]').click()
        expect(p.locator('.practice-lab')).to_have_attribute('lang','vi')


cases = [('ohm',390,circuit),('lens',1440,optics),('oscillation',768,spring),('gas',390,ideal_gas),('lever',320,lever),('boyle',390,piston),
         ('refraction',1280,refraction),('tir',390,total_reflection),('pendulum',390,pendulum)]
results = []
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=args.chromium,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for lab, width, check in cases:
        if args.only and lab not in args.only.split(','):
            continue
        bench = Bench(browser, lab, width, entry=lab=='ohm')
        try:
            result = check(bench)
            persistence(bench)
            bench.layout()
            item = {'lab':lab,'width':width,'retainedReading':True,'pageErrors':bench.errors,**result}
            results.append(item)
            print(json.dumps(item,ensure_ascii=False),flush=True)
        finally:
            bench.context.close()
    version = browser.version
    browser.close()
after = fingerprint()
assert before==after and results
(out/'report.json').write_text(json.dumps({'status':'PASS','browserVersion':version,'results':results,'sourceBefore':before,'sourceAfter':after},ensure_ascii=False,indent=2)+'\n')
