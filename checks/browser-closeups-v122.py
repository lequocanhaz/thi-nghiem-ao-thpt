"""Verify that a close-up is reversible and never activates a lab control."""
import argparse
import runpy
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

audit = runpy.run_path(str(Path(__file__).with_name('browser-workbench-audit-v122.py')))


def exercise(page, lab, folder):
    page.evaluate("id => location.hash='#lab/'+id", lab)
    page.wait_for_function(audit['READY'], arg=lab, timeout=50000)
    canvas = page.locator('[data-practice-canvas]')
    inspect = page.locator('[data-practice-inspect]')
    fit = page.locator('[data-practice-fit]')
    def stage():
        canvas.evaluate("c=>c.scrollIntoView({behavior:'instant',block:'center'})")
        return page.evaluate(audit['STAGE'], False)
    def state():
        return page.evaluate(audit['READ'],lab)

    initial = stage()
    assert initial['points']
    if folder:
        canvas.screenshot(path=folder/f'{lab}.png')
    inspect.press('Enter')
    expect(canvas).to_be_focused()
    canvas.press('ArrowRight')
    canvas.press('Enter')
    expect(inspect).to_have_attribute('aria-pressed','false')
    assert state() is None
    fit.press('Enter')
    points=stage()['points']
    if lab=='young':
        name=next(key for key in points if key.startswith('tray-'))
    else:
        name='energy:rider'
    inspect.tap()
    expect(inspect).to_have_attribute('aria-pressed','true')
    point=stage()['points'][name]
    page.touchscreen.tap(**point)
    expect(inspect).to_have_attribute('aria-pressed','false')
    assert state() is None, state()
    close=stage()['points']
    assert any(abs(p['x']-close[k]['x'])>3 or abs(p['y']-close[k]['y'])>3
               for k,p in points.items() if k in close), 'camera stayed still'
    if folder:
        canvas.screenshot(path=folder/f'{lab}-closeup.png')
    fit.tap()
    page.locator('[data-practice-assist]').select_option('guided')
    expect(page.locator('[data-practice-hint]')).to_be_visible()
    point=stage()['points'][name]
    page.touchscreen.tap(**point)
    if lab=='energy':
        expect(page.locator('[data-skate-play]')).to_have_attribute('aria-pressed','true')
        page.locator('[data-skate-play]').tap()
        expect(page.locator('[data-practice-action=record]')).to_be_enabled()
    fitted=state()
    assert fitted and fitted['event']['accepted'], fitted
    assert page.locator('#practiceRows tr').count()==0
    if lab=='young':
        assert name not in stage()['points']
    page.locator('[data-history=undo]').click()
    page.wait_for_function(audit['READY'], arg=lab)
    assert state()['state'] != fitted['state']
    assert name in stage()['points']
    canvas.focus()
    page.keyboard.press('Control+y')
    page.wait_for_function(audit['READY'], arg=lab)
    assert state()['state']==fitted['state']
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function(audit['READY'], arg=lab)
    assert state()['state']==fitted['state']
    expect(page.locator('[data-history=undo]')).to_be_disabled()
    print('PASS',lab,'inspect, frame, guided setup, undo, redo, reload',flush=True)


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4194')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--screenshots', type=Path)
    args=parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            page=browser.new_page(viewport={'width':320,'height':900},has_touch=True,is_mobile=True)
            errors=[]
            page.on('pageerror',lambda exc:errors.append(str(exc)))
            page.goto(args.url.rstrip('/')+'/index.html#library',wait_until='domcontentloaded')
            for lab in ('energy','young'):
                exercise(page,lab,args.screenshots)
            assert not errors, errors
        finally:
            browser.close()
