import argparse, json, time
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
LABS=['photoelectric','planck_led','torricelli','pressure','wire_field']
def click_part(page,key):
    b=page.locator(f'[data-part="{key}"]'); expect(b).to_be_visible(timeout=30000); b.click(); expect(b).to_have_attribute('aria-pressed','true')
def click_op(page,key):
    b=page.locator(f'[data-op="{key}"]'); expect(b).to_be_visible(timeout=30000); b.click()
def wait_read(page):
    b=page.locator('[data-op="read"]');
    deadline=time.monotonic()+15
    while time.monotonic()<deadline:
        phase=page.evaluate("() => { const e=Object.values(localStorage).map(k=>{try{return JSON.parse(k)}catch{return null}}).find(v=>v?.labId===document.querySelector('[data-experiment]')?.dataset.experiment); return e?.runs?.[0]?.state?.phase || '' }")
        if phase=='complete': break
        page.wait_for_timeout(100)
    assert phase=='complete',phase
    expect(b).to_be_enabled(timeout=5000); b.click()
def state(page,key): return page.evaluate('k => JSON.parse(localStorage.getItem(k))',key)
def set_field(page,key,value):
    n=page.locator(f'[data-field="{key}"]'); expect(n).to_be_visible(timeout=30000); n.fill(str(value)); n.press('Tab')
def run_lab(page,lab):
    page.goto(f'http://127.0.0.1:4196/index.html#lab/{lab}',wait_until='domcontentloaded',timeout=60000)
    expect(page.locator(f'[data-tabletop="{lab}"]')).to_be_visible(timeout=60000); expect(page.locator('[data-practice-shown="3d"]')).to_be_visible(timeout=60000); expect(page.locator('[data-practice-canvas]')).to_be_visible(timeout=60000); page.wait_for_timeout(1200)
    overflow=page.evaluate('() => [document.documentElement.scrollWidth,innerWidth]'); assert overflow[0] <= overflow[1]+1,overflow
    if lab in ('photoelectric','planck_led','wire_field'):
        for part in {'photoelectric':['lamp','cell','meter'],'planck_led':['led','supply','meter'],'wire_field':['supply','wire','probe','meter']}[lab]: click_part(page,part)
        page.wait_for_timeout(900)  # let the 3D assembly flights settle before wiring/measurement
        for lead,post in [('red','P' if lab!='wire_field' else 'A'),('black','N' if lab!='wire_field' else 'B')]: page.locator(f'[data-port="{lead}"]').select_option(post)
        page.wait_for_timeout(900)
        if lab=='photoelectric': set_field(page,'wavelengthNm',400); set_field(page,'workFunction',2); set_field(page,'stoppingV',1.10)
        if lab=='planck_led': set_field(page,'wavelengthNm',590); set_field(page,'voltageV',2.10)
        if lab=='wire_field': set_field(page,'currentA',5); set_field(page,'distanceCm',5); set_field(page,'orientationDeg',0)
        click_op(page,'start'); wait_read(page); expect(page.locator('[data-practice-action="record"]')).to_be_enabled(timeout=5000); page.locator('[data-practice-action="record"]').click()
    elif lab=='pressure':
        for part in ['tank','probe','gauge']: click_part(page,part)
        page.wait_for_timeout(900)
        click_op(page,'fill'); set_field(page,'depthCm',0); click_op(page,'zero'); set_field(page,'depthCm',20); page.wait_for_timeout(2000); click_op(page,'start'); wait_read(page); expect(page.locator('[data-practice-action="record"]')).to_be_enabled(timeout=5000); page.locator('[data-practice-action="record"]').click()
    elif lab=='torricelli':
        for part in ['tap','cup','ruler']: click_part(page,part)
        page.wait_for_timeout(900)
        set_field(page,'hCm',30); set_field(page,'areaMm2',10); set_field(page,'cupXcm',60); click_op(page,'water'); click_op(page,'open'); click_op(page,'start'); wait_read(page); expect(page.locator('[data-practice-action="record"]')).to_be_enabled(timeout=5000); page.locator('[data-practice-action="record"]').click()
    precision_keys={'photoelectric':'quanh-practice-photoelectric-precision-v1','wire_field':'quanh-practice-wire_field-precision-v1','pressure':'quanh-practice-pressure-precision-v1','torricelli':'quanh-practice-torricelli-precision-v1'}
    k=precision_keys.get(lab,f'quanh-practice-{lab}-v1'); s=state(page,k); assert s and s['runs'][-1]['readings'],(lab,k,s)
    page.reload(wait_until='domcontentloaded'); expect(page.locator('[data-practice-canvas]')).to_be_visible(timeout=60000); assert state(page,k)['runs'][-1]['readings'],lab
    return {'lab':lab,'reading':s['runs'][-1]['readings'][-1]['values'],'width':page.viewport_size['width']}
def main():
    ap=argparse.ArgumentParser(); ap.add_argument('--widths',nargs='+',type=int,default=[1366,390,320]); ap.add_argument('--screens',type=Path); args=ap.parse_args(); args.screens and args.screens.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',args=['--enable-unsafe-swiftshader'])
        for w in args.widths:
            for lab in LABS:
                page=browser.new_page(viewport={'width':w,'height':900 if w>600 else 844},has_touch=w<=600,locale='vi-VN')
                try:
                    out=run_lab(page,lab)
                    if args.screens: page.locator('[data-practice-canvas]').screenshot(path=str(args.screens/f'{lab}-{w}.png'))
                    print('PASS',json.dumps(out,ensure_ascii=False),flush=True)
                finally: page.close()
        browser.close()
if __name__=='__main__': main()
