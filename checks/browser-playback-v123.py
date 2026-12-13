"""Use visible controls and projected 3D handles. Run on localhost or Pages."""
import argparse
import math
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

CANVAS = '[data-practice-canvas]'
PROJECT = """async id=>{
  const src=performance.getEntriesByType("resource").find(e=>e.name.includes('/l3/practice-three.js?')).name;
  const {projectPracticeInstrument}=await import(src);
  const c=document.querySelector('[data-practice-canvas]');
  const {x,y}=projectPracticeInstrument(c,id);
  if(document.elementFromPoint(x,y)!==c)throw Error(id+' is out of reach: '+[x,y]);
  return {x,y};
}"""
READ = """id=>JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))?.runs.at(-1)"""


def open_lab(browser, args, width, lab):
    touch = width < 600
    height = {320:568, 390:844, 1366:768}[width]
    page = browser.new_page(viewport={'width':width,'height':height}, has_touch=touch, is_mobile=touch)
    errors = []
    page.on('pageerror', lambda e:errors.append(str(e)))
    lang='en-US' if width==390 else 'vi-VN'
    page.add_init_script(f"localStorage.setItem('quanh.locale.v1','{lang}');performance.setResourceTimingBufferSize(5000)")
    page.goto(args.url.rstrip('/')+'/index.html#lab/'+lab,wait_until='commit',timeout=60000)
    expect(page.locator(CANVAS)).to_be_visible(timeout=60000)
    page.wait_for_function("()=>document.querySelector('[data-practice-orbit]')?.offsetWidth>0")
    page.wait_for_timeout(280)
    assert page.locator('[data-capture]').count()==0
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
    page.screenshot(path=args.out/f'{lab}-{width}-initial.png')
    return page, errors


def fall(browser, args, width):
    p, errors=open_lab(browser,args,width,'freefall')
    click = p.mouse.click if width==1366 else p.touchscreen.tap
    loop=p.locator('[data-practice-loop]')
    pause=p.locator('[data-practice-pause]')
    speed=p.locator('[data-practice-speed]')
    graph=p.locator('[data-practice-graph]')
    live=p.locator('output.practice-live-reading')
    record=p.locator('[data-practice-action=record]')
    expect(speed).to_have_value('0.125')
    expect(graph).to_have_attribute('aria-pressed','true')
    click(**p.evaluate(PROJECT,'fall-release'))
    expect(record).to_be_disabled()
    click(**p.evaluate(PROJECT,'fall-ball'))
    assert p.evaluate(READ,'freefall')['state']['phase']=='armed'
    loop.click()
    click(**p.evaluate(PROJECT,'fall-release'))
    expect(live).to_be_visible()
    p.wait_for_timeout(780)
    pause.click()
    expect(pause).to_have_attribute('aria-pressed','true')
    p.wait_for_timeout(160)
    time=p.locator('[data-freefall-time]')
    frozen=time.text_content()
    label=live.text_content()
    assert 0<float(frozen.replace(',','.').split()[0])<.452, frozen
    assert '(s)' in label and '(m)' in label,label
    p.screenshot(path=args.out/f'fall-{width}-paused.png')
    p.wait_for_timeout(470)
    assert (frozen,label)==(time.text_content(),live.text_content()), (frozen,time.text_content(),label,live.text_content())
    expect(record).to_be_disabled()
    speed.select_option('0.5')
    pause.press('Enter')
    expect(p.locator('[data-freefall-plate]')).to_have_attribute('data-impact','true',timeout=12000)
    expect(loop).to_have_attribute('data-replay-status','preview', timeout=11000)
    expect(record).to_be_disabled()
    snapshot=p.evaluate(READ,'freefall')
    assert snapshot['state']['phase']=='landed' and not snapshot['readings']
    expect(loop).to_have_attribute('data-replay-status','armed',timeout=9000)
    expect(loop).to_have_attribute('data-replay-status','preview',timeout=9000)
    loop.click()
    expect(record).to_be_enabled()
    p.wait_for_timeout(1100)
    assert snapshot==p.evaluate(READ,'freefall'), 'replay wrote a measurement or event'
    p.screenshot(path=args.out/f'fall-{width}-end.png')
    record.click()
    stored=p.evaluate(READ,'freefall')
    assert len(stored['readings'])==1
    values=stored['readings'][0]['values']
    assert values['heightM']==1 and values['timeS']==round(math.sqrt(2/9.81),3)
    p.locator('[data-practice-options]').click()
    wide=p.locator('[data-practice-wide]')
    wide.check()
    p.locator('[data-practice-view="2d"]').press('Enter')
    flat=p.locator('canvas.practice-flat-plot')
    expect(flat).to_be_visible()
    before=flat.evaluate("node=>node.toDataURL()")
    wide.uncheck()
    assert before!=flat.evaluate("node=>node.toDataURL()")
    graph.click()
    expect(flat).to_be_hidden()
    graph.click()
    p.locator('[data-practice-view="3d"]').click()
    expect(p.locator(CANVAS)).to_be_visible(timeout=15000)
    expect(speed).to_have_value('0.5')
    p.reload(wait_until='domcontentloaded')
    expect(p.locator('#practiceRows tr')).to_have_count(1,timeout=30000)
    assert p.evaluate(READ,'freefall')==stored
    assert not errors,errors
    print('PASS freefall',width, label, values,flush=True)
    p.close()


def ohm(browser,args):
    p, errors=open_lab(browser,args,1366,'ohm')
    cue=p.locator('.ohm-next-ring')
    for _ in range(11):
        # The hit marker is a ring drawn by ::before on a zero-sized anchor.
        p.wait_for_function("()=>document.querySelector('.ohm-next-ring')?.hidden===false")
        point=cue.evaluate('el=>{const {x,y}=el.getBoundingClientRect();return {x,y}}')
        assert 0 < point['x'] < 1366 and 0 < point['y'] < 768,point
        p.mouse.click(**point)
        p.wait_for_timeout(160)
    record=p.locator('[data-practice-action=record]')
    expect(record).to_be_enabled()
    record.click()
    snapshot=p.evaluate(READ,'ohm')
    assert snapshot['readings'][0]['values']=={'voltage':6,'current':.6,'resistance':10}
    loop=p.locator('[data-practice-loop]')
    loop.press('Enter')
    expect(loop).to_have_attribute('data-replay-status','preview')
    expect(record).to_be_disabled()
    loop.press('Enter')
    expect(record).to_be_enabled()
    p.locator('[data-practice-graph]').click()
    expect(p.locator('output.practice-live-reading')).to_be_visible()
    p.wait_for_timeout(300)
    p.screenshot(path=args.out/'ohm-graph.png')
    assert snapshot==p.evaluate(READ,'ohm')
    assert not errors,errors
    print('PASS Ohm 11 clicks, 6 V / 10 Ω and keyboard replay',flush=True)
    p.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--url',default='http://127.0.0.1:4195')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--out',required=True,type=Path)
    parser.add_argument('--widths',type=int,nargs='+',default=[1366,320,390])
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11'])
        try:
            for width in args.widths:
                fall(browser,args,width)
            ohm(browser,args)
        finally:
            browser.close()
