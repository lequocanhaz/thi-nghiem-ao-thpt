#!/usr/bin/env python3
"""Use the ball-catching pendulum apparatus on its catalogue URL."""

import argparse
import csv
import io
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def check(browser,base,width):
    lab="ballistic_pendulum"
    touch=width<=390
    context=browser.new_context(viewport={"width":width,"height":920},has_touch=touch,is_mobile=touch,
                                locale="vi-VN",accept_downloads=True)
    try:
        page=context.new_page()
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        url=base.rstrip("/")+"/index.html#lab/"+lab
        page.goto(url,wait_until="domcontentloaded")
        shell=page.locator(f"#main > .lab-interactive[data-experiment={lab}]")
        shell.locator('[data-practice-view="2d"]').click(timeout=22000)
        board=shell.locator("[data-catch-board]")
        expect(board).to_be_visible(timeout=22000)
        assert page.url==url
        expect(shell.locator("#labSelect")).to_have_value(lab)
        assert shell.locator("[data-practice-entry],a[href*='practice=1'],a[href*='view=model']").count()==0
        release=shell.locator("[data-catch-release]")
        record=shell.locator("[data-practice-action=record]")
        marker=shell.locator("[data-catch-handle]")

        def press(button):
            if touch:
                button.press("Enter")
            else:
                button.click()

        def save():
            return page.evaluate("(id) => JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))",lab)

        press(release)
        expect(shell.locator("#practiceStatus")).to_contain_text("Gắn cốc")
        for part in ("pendulum","ramp","ball","gate","ruler"):
            press(shell.locator(f"[data-catch-fit={part}]"))
        press(release)
        expect(shell.locator("#practiceStatus")).to_contain_text("vạch 0")
        press(shell.locator("[data-catch-zero-button]"))
        press(release)
        expect(shell.locator("[data-catch-status]")).to_contain_text("không lọt",timeout=4000)
        expect(record).to_be_disabled()

        marker.evaluate("(node) => node.scrollIntoView({behavior:'instant',block:'center'})")
        box=board.bounding_box()
        control=marker.bounding_box()
        start={"x":control["x"]+control["width"]/2,"y":control["y"]+control["height"]/2}
        end={"x":start["x"],"y":box["y"]+(220-18)/300*box["height"]}
        assert marker.evaluate("(node,p) => node.contains(document.elementFromPoint(p.x,p.y))",start)
        if touch:
            cdp=context.new_cdp_session(page)
            try:
                cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[start]})
                for index in range(1,9):
                    point={axis:start[axis]+(end[axis]-start[axis])*index/8 for axis in ("x","y")}
                    cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[point]})
                cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
            finally:
                cdp.detach()
        else:
            page.mouse.move(start["x"],start["y"])
            page.mouse.down()
            page.mouse.move(end["x"],end["y"],steps=8)
            page.mouse.up()
        mark=int(marker.get_attribute("aria-valuenow"))
        assert abs(mark)<=2,mark
        marker.press("ArrowUp")
        expect(marker).to_have_attribute("aria-valuenow",str(mark+1))
        press(release)
        expect(record).to_be_disabled()
        expect(record).to_be_enabled(timeout=4000)
        expect(shell.locator("[data-catch-held]")).to_be_visible()
        assert shell.locator("[data-catch-cup]").get_attribute("transform")!="rotate(0 365 45)"
        press(record)
        first=save()["runs"][0]["readings"][0]["values"]
        assert (first["incomingMs"],first["riseMm"],first["commonMs"])==(1.534,4.8,.307)
        assert (first["beforeMomentum"],first["afterMomentum"],first["lostJ"])==(.0767,.0767,.0471)
        height=shell.locator("[data-catch-setting=dropCm]")
        height.fill("24")
        height.press("Tab")
        expect(record).to_be_disabled()
        press(release)
        expect(record).to_be_enabled(timeout=4000)
        press(record)
        second=save()["runs"][0]["readings"][1]["values"]
        assert second["riseMm"]==9.6 and second["lostJ"]==.0942

        previous=save()
        for kind in ("json","csv"):
            with page.expect_download() as download:
                press(shell.locator(f"[data-practice-action={kind}]"))
            data=Path(download.value.path()).read_text(encoding="utf-8-sig")
            if kind=="json":
                assert json.loads(data)==previous
            else:
                rows=list(csv.reader(io.StringIO(data)))
                assert len(rows)==3 and all(row[0]==lab for row in rows[1:])
        page.reload(wait_until="domcontentloaded")
        expect(board).to_be_visible(timeout=22000)
        expect(shell.locator("#practiceRows tr")).to_have_count(2)
        assert save()==previous
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        if width==390:
            page.locator("#headerUtilities > summary").click()
            page.locator('[data-locale=en-US]').click()
            expect(shell).to_have_attribute("lang","en")
            expect(release).to_have_text("Release ball")
        assert not errors,errors
        print(f"PASS {lab} {width}px: 4.8/9.6 mm, equal momentum, misalignment blocked, CSV/JSON and reload",flush=True)
    finally:
        context.close()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url",default="http://127.0.0.1:4176")
    parser.add_argument("--chromium",required=True)
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium)
        try:
            for width in (1280,390,320):
                check(browser,args.url,width)
        finally:
            browser.close()


if __name__=="__main__":
    main()
