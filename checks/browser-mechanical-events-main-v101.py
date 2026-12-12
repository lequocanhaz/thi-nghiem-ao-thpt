#!/usr/bin/env python3
"""Exercise the two mechanical-event benches on their original catalogue URLs."""

import argparse
import csv
import io
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Bench:
    def __init__(self, browser, base, lab, width):
        self.lab = lab
        self.touch = width <= 390
        self.context = browser.new_context(viewport={"width": width, "height": 920},
                                           has_touch=self.touch, is_mobile=self.touch,
                                           locale="vi-VN", accept_downloads=True)
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.url = base.rstrip("/") + "/index.html#lab/" + lab
        self.page.goto(self.url, wait_until="domcontentloaded")
        self.shell = self.page.locator(f"#main > .lab-interactive[data-experiment={lab}]")
        self.shell.locator('[data-practice-view="2d"]').click(timeout=22000)
        self.board = self.shell.locator("[data-mech-board]")
        expect(self.board).to_be_visible(timeout=22000)
        expect(self.shell.locator("#labSelect")).to_have_value(lab)
        assert self.page.url == self.url
        assert self.shell.locator("[data-practice-entry],a[href*='practice=1'],a[href*='view=model']").count() == 0
        self.release = self.shell.locator("[data-mech-release]")
        self.record = self.shell.locator("[data-practice-action=record]")
        self.cdp = self.context.new_cdp_session(self.page) if self.touch else None

    def activate(self, button):
        if self.touch:
            button.press("Enter")
        else:
            button.click()

    def setting(self, field, value):
        control = self.shell.locator(f"[data-mech-setting={field}]")
        control.fill(str(value))
        control.press("Tab")

    def fit(self, items, markers):
        for item in items:
            self.activate(self.shell.locator(f"[data-mech-fit={item}]"))
        for item in markers:
            self.activate(self.shell.locator(f"[data-mech-mount={item}]"))

    def drag(self, key, world):
        handle = self.shell.locator(f"[data-mech-marker={key}]")
        handle.evaluate("(node) => node.scrollIntoView({behavior:'instant',block:'center'})")
        box = self.board.bounding_box()
        marker = handle.bounding_box()
        start = {"x": marker["x"] + marker["width"]/2, "y": marker["y"] + marker["height"]/2}
        if self.lab == "energy":
            destination = {"x": start["x"], "y": box["y"] + (248-210*world/10)/300*box["height"]}
        else:
            destination = {"x": box["x"]+(280+44*world)/560*box["width"], "y": start["y"]}
        assert handle.evaluate("(node, p) => node.contains(document.elementFromPoint(p.x,p.y))",start)
        if self.touch:
            self.cdp.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[start]})
            for index in range(1,9):
                point={axis:start[axis]+(destination[axis]-start[axis])*index/8 for axis in ("x","y")}
                self.cdp.send("Input.dispatchTouchEvent",{"type":"touchMove","touchPoints":[point]})
            self.cdp.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        else:
            self.page.mouse.move(start["x"],start["y"])
            self.page.mouse.down()
            self.page.mouse.move(destination["x"],destination["y"],steps=8)
            self.page.mouse.up()
        observed=float(handle.get_attribute("aria-valuenow"))
        assert abs(observed-world) <= .151, (observed,world)
        return observed

    def saved(self):
        return self.page.evaluate("(id) => JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))",self.lab)

    def collect(self, count):
        self.activate(self.release)
        expect(self.record).to_be_enabled(timeout=5000)
        self.activate(self.record)
        expect(self.shell.locator("#practiceRows tr")).to_have_count(count)
        return self.saved()["runs"][0]["readings"][-1]["values"]

    def prove_exports_and_reload(self, count):
        before=self.saved()
        for kind in ("csv","json"):
            with self.page.expect_download() as download:
                self.activate(self.shell.locator(f"[data-practice-action={kind}]"))
            raw=Path(download.value.path()).read_text(encoding="utf-8-sig")
            if kind=="json":
                assert json.loads(raw)==before
            else:
                rows=list(csv.reader(io.StringIO(raw)))
                assert rows[0][:3]==["lab_id","run","recorded_at"]
                assert len(rows)==count+1 and all(row[0]==self.lab for row in rows[1:])
        self.page.reload(wait_until="domcontentloaded")
        expect(self.board).to_be_visible(timeout=22000)
        expect(self.shell.locator("#practiceRows tr")).to_have_count(count)
        assert self.saved()==before
        assert self.page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        assert not self.errors,self.errors


def energy(bench):
    bench.activate(bench.release)
    expect(bench.shell.locator("#practiceStatus")).to_contain_text("Gắn vật")
    expect(bench.record).to_be_disabled()
    bench.fit(["mass","latch"],["gateM"])
    bench.setting("gateM",11)
    bench.activate(bench.release)
    expect(bench.shell.locator("#practiceStatus")).to_contain_text("hoặc thấp hơn")
    expect(bench.record).to_be_disabled()
    bench.setting("gateM",4)
    mark=bench.drag("gateM",6)
    bench.shell.locator("[data-mech-marker=gateM]").press("ArrowDown")
    first=bench.collect(1)
    assert abs(first["heightM"]-(mark-.05))<1e-9
    assert math.isclose(first["speedMs"],math.sqrt(2*9.81*(10-first["heightM"])),abs_tol=.00051)
    assert abs(first["kineticJ"]+first["potentialJ"]-98.1)<.00101
    bench.setting("gateM",10)
    start=bench.collect(2)
    assert (start["kineticJ"],start["potentialJ"],start["timeS"])==(0,98.1,0)
    bench.setting("massKg",2)
    bench.setting("gateM",0)
    ground=bench.collect(3)
    assert (ground["kineticJ"],ground["potentialJ"],ground["totalJ"])==(196.2,0,196.2)
    bench.prove_exports_and_reload(3)
    return {"draggedHeightM":first["heightM"],"totalJ":first["totalJ"],"groundKineticJ":ground["kineticJ"]}


def collision(bench):
    bench.activate(bench.release)
    expect(bench.shell.locator("#practiceStatus")).to_contain_text("Đặt hai xe")
    expect(bench.record).to_be_disabled()
    bench.fit(["cart1","cart2","launcher1","launcher2","buffers"],["gateA","gateB"])
    bench.activate(bench.release)
    expect(bench.shell.locator("[data-mech-status]")).to_contain_text("ngoài vùng ghi",timeout=5000)
    expect(bench.record).to_be_disabled()
    expect(bench.shell.locator("[data-mech-contact]")).to_be_visible()
    marker=bench.drag("gateB",2.2)
    bench.shell.locator("[data-mech-marker=gateB]").press("ArrowLeft")
    expect(bench.shell.locator("[data-mech-marker=gateB]")).to_have_attribute("aria-valuenow",str(round(marker-.1,1)))
    elastic=bench.collect(1)
    assert (elastic["timeS"],elastic["impactM"],elastic["pBefore"],elastic["pAfter"])==(1.5,1.5,1,1)
    assert (elastic["after1Ms"],elastic["after2Ms"],elastic["lostJ"])==(-2.333,1.667,0)
    bench.setting("restitution",0)
    stick=bench.collect(2)
    assert (stick["after1Ms"],stick["after2Ms"],stick["lostJ"])==(.333,.333,5.333)
    bench.setting("before1Ms",20)
    bench.setting("before2Ms",5)
    bench.activate(bench.release)
    expect(bench.shell.locator("[data-mech-status]")).to_contain_text("chốt cuối ray",timeout=5000)
    expect(bench.record).to_be_disabled()
    bench.prove_exports_and_reload(2)
    return {"impactM":elastic["impactM"],"momentumKgMs":elastic["pAfter"],"lostJForE0":stick["lostJ"]}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url",default="http://127.0.0.1:4176")
    parser.add_argument("--chromium",required=True)
    parser.add_argument("--lab",choices=("energy","collision"))
    args=parser.parse_args()
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=args.chromium)
        try:
            for lab, scenario in (("energy",energy),("collision",collision)):
                if args.lab and lab!=args.lab:
                    continue
                for width in (1280,390,320):
                    bench=Bench(browser,args.url,lab,width)
                    try:
                        result=scenario(bench)
                        if width==390:
                            bench.page.locator("#headerUtilities > summary").click()
                            bench.page.locator('[data-locale=en-US]').click()
                            expect(bench.shell).to_have_attribute("lang","en")
                            expect(bench.release).to_have_text("Release mass" if lab=="energy" else "Release both carts")
                        print(f"PASS {lab} {width}px {result}",flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()


if __name__=="__main__":
    main()
