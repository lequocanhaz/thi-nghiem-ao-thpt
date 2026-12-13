#!/usr/bin/env python3
"""Check 3D instrument labels on narrow screens, their updates, and cleanup."""
import argparse
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def labels_inside(stage):
    return stage.evaluate("""stage => {
      const border = stage.getBoundingClientRect();
      const nodes = [...stage.querySelectorAll('.practice-screen-label:not([hidden])')];
      const boxes = nodes.map(node=>node.getBoundingClientRect());
      return nodes.length===4 && nodes.every(node=>parseFloat(getComputedStyle(node).fontSize)>=13 &&
        node.querySelector('.practice-screen-value').getBoundingClientRect().right<=node.getBoundingClientRect().right) &&
        boxes.every((box,i)=>box.left>=border.left&&box.top>=border.top&&box.right<=border.right&&box.bottom<=border.bottom&&
          boxes.slice(i+1).every(other=>box.right<=other.left||other.right<=box.left||box.top>=other.bottom||other.top>=box.bottom));
    }""")


def check(browser,base,width,screenshots):
    touch=width<600
    context=browser.new_context(viewport={'width':width,'height':880},is_mobile=touch,has_touch=touch)
    try:
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda problem:errors.append(str(problem)))
        page.goto(base.rstrip('/')+'/index.html#lab/ohm',wait_until='domcontentloaded')
        apparatus=page.locator('#practiceApparatus')
        stage=apparatus.locator('.practice-three-stage')
        canvas=stage.locator('[data-practice-canvas]')
        expect(canvas).to_be_visible(timeout=24000)
        tags=stage.locator('.practice-screen-label:visible')
        if not touch:
            expect(tags).to_have_count(0)
        else:
            expect(tags).to_have_count(4)
            assert labels_inside(stage)
            assert stage.locator('.practice-screen-labels').evaluate("layer=>getComputedStyle(layer).pointerEvents")== 'none'
            source=tags.filter(has_text='Nguồn DC')
            expect(source).to_contain_text('6 V')
            knob=apparatus.locator('[data-ohm-setting=supplyV]')
            knob.fill('9'); knob.press('Tab')
            expect(source).to_contain_text('9 V')
            project="""async c=>{
                const src=performance.getEntriesByType('resource').find(r=>new URL(r.name).pathname.endsWith('/l3/practice-three.js'));
                const mod=await import(src.name);
                return mod.projectPracticeInstrument(c,'switch').x-c.getBoundingClientRect().left;
            }"""
            before=canvas.evaluate(project)
            apparatus.locator('[data-practice-options]').press('Enter')
            apparatus.locator('[data-practice-zoom=in]').press('Enter')
            apparatus.locator('[data-practice-options]').press('Enter')
            assert abs(canvas.evaluate(project)-before)>1
            assert labels_inside(stage)
            rect=canvas.bounding_box()
            assert source.bounding_box()['y']>=rect['y']+rect['height']-1
            apparatus.locator('[data-practice-fit]').press('Enter')
            apparatus.locator('[data-practice-view="2d"]').press('Enter')
            expect(stage.locator('.practice-screen-label')).to_have_count(0)
            apparatus.locator('[data-practice-view="3d"]').press('Enter')
            expect(source).to_contain_text('9 V')
            assert labels_inside(stage)
            if screenshots:
                stage.screenshot(path=screenshots/f'ohm-instrument-labels-v104-{width}.png')
        assert not errors,errors
        print(f'PASS Ohm {width}px label visibility, layout and cleanup',flush=True)
    finally:
        context.close()


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--url',default='http://127.0.0.1:4176')
    parser.add_argument('--chromium',required=True)
    parser.add_argument('--screenshots',type=Path)
    args=parser.parse_args()
    with sync_playwright() as tool:
        browser=tool.chromium.launch(executable_path=args.chromium,args=['--use-angle=d3d11','--enable-unsafe-swiftshader'])
        try:
            for width in (1280,390,320):
                check(browser,args.url,width,args.screenshots)
        finally:
            browser.close()
