#!/usr/bin/env python3
"""Scoped Chrome checks for the precision Venturi bench."""
import argparse, json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

def main():
    ap=argparse.ArgumentParser()
    ap.add_argument('base',nargs='?',default='http://127.0.0.1:4177')
    ap.add_argument('--chrome',required=True)
    ap.add_argument('--widths',default='1366,390,320')
    ap.add_argument('--quick',action='store_true')
    ap.add_argument('--covers',action='store_true')
    ap.add_argument('--output',default='output/playwright/venturi-v198')
    args=ap.parse_args(); widths=[int(x) for x in args.widths.split(',') if x]
    Path(args.output).mkdir(parents=True,exist_ok=True)
    with sync_playwright() as p:
        for width in widths:
            # SwiftShader keeps a 3840×2160 WebGL target alive briefly after a
            # context closes. Use one browser per viewport so the phone pass
            # cannot inherit a starved GPU context from the desktop pass.
            browser=p.chromium.launch(executable_path=args.chrome,args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            ctx=browser.new_context(viewport={'width':width,'height':1080 if args.covers else 900},
                device_scale_factor=2 if args.covers else 1,has_touch=width<600,is_mobile=width<600,
                locale='vi-VN',accept_downloads=True)
            page=ctx.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(args.base.rstrip('/')+'/#lab/venturi',wait_until='commit',timeout=60000)
            shell=page.locator('#main > .lab-interactive[data-experiment=venturi]')
            canvas=shell.locator('[data-practice-canvas]'); expect(canvas).to_be_visible(timeout=30000)
            page.wait_for_timeout(800)
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
            def wait():
                page.wait_for_timeout(180)
                expect(canvas).not_to_have_attribute('data-bench-busy','true',timeout=10000)
            def op(name): shell.locator(f'[data-op="{name}"]').press('Enter'); wait()
            def state(): return page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-venturi-v1')).runs[0].state")
            op('power'); assert not state()['powered']
            # The responsive lesson deliberately scrolls the bench into view
            # after a control-button press. Re-centre it before projecting a
            # 3D touch target so the test uses the same visible coordinates a
            # student sees on a phone.
            canvas.scroll_into_view_if_needed(); page.wait_for_timeout(120)
            point=canvas.evaluate("""async c=>{const a=performance.getEntriesByType('resource').find(e=>e.name.includes('/l3/practice-three.js'));const m=await import(a.name);return m.projectPracticeInstrument(c,'tube:fit')}""")
            if width<600: page.touchscreen.tap(point['x'],point['y'])
            else: page.mouse.click(point['x'],point['y'])
            wait(); assert state()['installed']
            op('prime'); assert state()['primed']
            shell.locator('[data-port="high"]').select_option('inlet')
            shell.locator('[data-port="low"]').select_option('inlet')
            op('zero'); assert not state()['zeroed']
            shell.locator('[data-port="low"]').select_option('throat'); wait()
            op('zero'); assert state()['zeroed']
            op('power'); assert state()['powered']
            op('read'); current=state(); assert current['sampled']
            record=shell.locator('[data-practice-action=record]'); expect(record).to_be_enabled(timeout=5000); record.press('Enter'); wait()
            stored=page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-venturi-v1'))")
            assert stored['runs'][0]['readings']
            reading=stored['runs'][0]['readings'][-1].get('values')
            page.screenshot(path=str(Path(args.output)/f'venturi-{width}.png'),timeout=120000)
            page.reload(wait_until='commit',timeout=60000); expect(canvas).to_be_visible(timeout=30000); wait()
            assert page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-venturi-v1'))") == stored
            assert not errors,errors
            print(f'PASS Venturi {width}px · reading={reading} · reload/record/overflow/page-errors')
            ctx.close()
            browser.close()

if __name__=='__main__': main()
