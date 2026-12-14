#!/usr/bin/env python3
"""Check the default 3D routes and the fallback on a browser without WebGL."""
import argparse
import json
import re
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def check_routes(browser,url,labs,width,locale='vi-VN'):
    phone=width<600
    context=browser.new_context(viewport={'width':width,'height':900},has_touch=phone,is_mobile=phone)
    try:
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        page.on('response',lambda res:errors.append(f'{res.status} {res.url}') if res.status>=400 and '/l3/' in res.url else None)
        page.on('requestfailed',lambda req:errors.append(f'{req.failure} {req.url}')
                if '/l3/' in req.url and req.failure!='net::ERR_ABORTED' else None)
        page.on('console',lambda message:errors.append(message.text)
                if message.type=='error' and 'practice' in message.text.lower() else None)
        # A preference saved by the old version should not hide the new starting view.
        context.add_init_script("localStorage.setItem('quanh-practice-view-ohm-v1','2d')")
        context.add_init_script(f"localStorage.setItem('quanh.locale.v1','{locale}')")
        page.goto(url.rstrip('/')+'/index.html#library',wait_until='commit')
        expect(page.locator('#cards a[href^="#lab/"]').first).to_be_visible(timeout=40000)
        for lab in labs:
            page.evaluate("(id)=>location.hash='#lab/'+id",lab)
            shell=page.locator(f'#main > .lab-interactive[data-experiment={lab}]')
            stage=shell.locator('.practice-three-stage')
            canvas=stage.locator('[data-practice-canvas]')
            try:
                expect(canvas).to_be_visible(timeout=40000)
            except AssertionError as problem:
                raise AssertionError(f'{lab} at {width}px failed to open; errors {errors}') from problem
            expect(shell.locator('#practiceApparatus')).to_have_attribute('data-practice-shown','3d')
            expect(shell.locator('[data-practice-orbit]')).to_be_visible()
            expect(shell).to_have_attribute('lang','en' if locale=='en-US' else 'vi')
            record=shell.locator('[data-practice-action=record]')
            label='Record reading' if locale=='en-US' else 'Ghi số đo'
            if lab=='energy' and phone:
                expect(record).to_have_text('Save' if locale=='en-US' else 'Ghi')
                expect(record).to_have_attribute('aria-label',label)
            else:
                assert record.inner_text().strip()==label,lab
            assert canvas.evaluate("canvas => Boolean(canvas.getContext('webgl2')) && canvas.width > 200 && canvas.height > 200"),lab
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),lab
        assert not errors,errors
        print(f'PASS all {len(labs)} primary spatial stages at {width}px ({locale})',flush=True)
    finally:
        context.close()


def check_fallback(browser,url):
    context=browser.new_context(viewport={'width':390,'height':900},has_touch=True,is_mobile=True)
    try:
        context.add_init_script("""(() => {
            const original=HTMLCanvasElement.prototype.getContext;
            HTMLCanvasElement.prototype.getContext=function(name,...options) {
                return name==='webgl2'||name==='webgl'?null:original.call(this,name,...options);
            };
        })()""")
        page=context.new_page()
        page.goto(url.rstrip('/')+'/index.html#lab/potentiometer',wait_until='commit')
        place=page.locator('#practiceApparatus')
        expect(place).to_have_attribute('data-practice-shown','2d',timeout=25000)
        expect(place.locator('.divider-surface')).to_be_visible()
        expect(place.locator('[data-divider-post=tap]')).to_be_visible()
        expect(place.locator('[data-divider-wiper]')).to_be_visible()
        expect(place.locator('.practice-view-status')).to_contain_text('WebGL')
        print('PASS unavailable WebGL restores the same primary schematic and keyboard controls',flush=True)
    finally:
        context.close()


def check_legacy(browser,url,lab):
    page=browser.new_page(viewport={'width':1280,'height':900})
    try:
        page.goto(url.rstrip('/')+'/index.html#lab/'+lab,wait_until='commit')
        canvas=page.locator('#visual canvas.scene-canvas')
        expect(canvas).to_be_visible(timeout=25000)
        assert canvas.evaluate("el=>Boolean(el.getContext('webgl2'))")
        print(f'PASS legacy {lab} experiment still opens in WebGL',flush=True)
    finally:
        page.close()


def check_context_loss(browser,url):
    page=browser.new_page(viewport={'width':1280,'height':900})
    try:
        page.goto(url.rstrip('/')+'/index.html#lab/energy',wait_until='commit')
        place=page.locator('#practiceApparatus')
        canvas=place.locator('[data-practice-canvas]')
        retry=place.locator('[data-practice-view="3d"]')
        expect(canvas).to_be_visible(timeout=25000)
        canvas.focus()
        canvas.evaluate("el=>el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext()")
        expect(place).to_have_attribute('data-practice-shown','2d')
        expect(retry).to_be_focused()
        retry.press('Enter')
        expect(canvas).to_be_visible(timeout=25000)
        expect(place).to_have_attribute('data-practice-shown','3d')
        print('PASS context loss preserves keyboard access and can reopen WebGL',flush=True)
    finally:
        page.close()

def check_navigation(browser,url,ids):
    page=browser.new_page(viewport={'width':1280,'height':900})
    try:
        page.goto(url.rstrip('/')+'/index.html#library',wait_until='commit')
        expect(page.locator('#cards a[href^="#lab/"]').first).to_be_visible(timeout=40000)
        titles=page.evaluate("""async () => {
            const {experiments} = await import(new URL('experiments.js',document.baseURI));
            return Object.fromEntries(experiments.map(e=>[e.id,e.shortTitle]));
        }""")
        assert set(titles)==set(ids)
        for lab in ids:
            page.evaluate("(id)=>location.hash='#lab/'+id",lab)
            page.wait_for_function("""([id,title]) => {
                const heading=document.querySelector('#main #lessonTitle');
                if (!heading || location.hash!=='#lab/'+id) return false;
                const text=[...heading.childNodes].filter(node=>node.nodeType===Node.TEXT_NODE)
                    .map(node=>node.textContent).join('').trim();
                return text===title;
            }""",arg=[lab,titles[lab]],timeout=15000)
        print(f'PASS navigation for all {len(ids)} original lesson URLs (titles and IDs only)',flush=True)
    finally:
        page.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--width',type=int,choices=(1280,390,320))
    parser.add_argument('--angle',default='swiftshader')
    parser.add_argument('--locale',default='vi-VN',choices=('vi-VN','en-US'))
    parser.add_argument('--require-all',action='store_true',help='Require one primary 3D route per original catalogue ID before starting the browser.')
    parser.add_argument('--navigation',action='store_true',help='Check all original lesson URLs and titles without running interaction or WebGL assertions.')
    args=parser.parse_args()
    repo=Path(__file__).resolve().parent.parent
    source=(repo/'dist/l3/practice-view.js').read_text(encoding='utf-8')
    entries=source.split('const models = {',1)[1].split('};',1)[0]
    labs=re.findall(r'^  ([a-z][a-z0-9_-]*):',entries,re.M)
    assert labs and len(labs)==len(set(labs))
    audit=json.loads((repo/'docs/level3-v84/catalog-audit.json').read_text(encoding='utf-8'))
    original={record['id'] for record in audit['records']}
    assert len(original)==300
    missing=sorted(original-set(labs))
    extras=sorted(set(labs)-original)
    if args.require_all:
        assert not missing and not extras, (f'{len(original.intersection(labs))}/300 primary 3D routes. '
            f'{len(missing)} missing, first entries {missing[:12]}. Additional IDs {extras}. '
            'See docs/level3-v84/catalog-audit.csv for the catalogue.')
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium,
                                          args=['--use-angle='+args.angle,'--enable-unsafe-swiftshader'])
        try:
            if args.navigation:
                check_navigation(browser,args.url,[record['id'] for record in audit['records']])
            else:
                for width in (args.width,) if args.width else (1280,390,320):
                    check_routes(browser,args.url,labs,width,args.locale)
                if args.locale=='vi-VN':
                    check_fallback(browser,args.url)
                    check_context_loss(browser,args.url)
                    if missing:
                        check_legacy(browser,args.url,'average_speed' if 'average_speed' in missing else missing[0])
        finally:
            browser.close()
