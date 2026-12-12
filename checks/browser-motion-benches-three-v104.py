#!/usr/bin/env python3
"""Exercise six physical mechanics benches through their primary WebGL views."""

import argparse
import csv
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class Motion:
    navigation_wait = "domcontentloaded"

    def __init__(self, browser, base, lab, width, initial_storage=None):
        self.lab = lab
        self.touch = width <= 390
        self.context = browser.new_context(viewport={"width": width, "height": 970},
                                           is_mobile=self.touch, has_touch=self.touch,
                                           accept_downloads=True, reduced_motion="reduce")
        if initial_storage is not None:
            self.context.add_init_script("""
                (data => {
                    const key = 'quanh-test-seeded';
                    if (sessionStorage.getItem(key)) return;
                    for (const [name,value] of Object.entries(data)) localStorage.setItem(name,JSON.stringify(value));
                    sessionStorage.setItem(key,'1');
                })(""" + json.dumps(initial_storage) + ")")
        self.page = self.context.new_page()
        self.cdp = self.context.new_cdp_session(self.page) if self.touch else None
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.url = base.rstrip("/") + "/index.html#lab/" + lab
        self.page.goto(self.url, wait_until=self.navigation_wait, timeout=60000)
        self.shell = self.page.locator("#main > .lab-interactive[data-experiment=" + lab + "]")
        self.canvas = self.shell.locator("canvas[data-practice-canvas]")
        self.record = self.shell.locator("[data-practice-action=record]")
        self.status = self.shell.locator("#practiceStatus")
        self.ready()
        expect(self.shell.locator("#labSelect")).to_have_value(lab)

    def ready(self):
        expect(self.canvas).to_be_visible(timeout=20000)
        expect(self.shell.locator("[data-practice-fit]")).to_be_visible()

    def project(self, name):
        point = self.canvas.evaluate("""async (canvas, name) => {
            const source=performance.getEntriesByType('resource').find(
                item=>new URL(item.name).pathname.endsWith('/l3/practice-three.js'));
            const {projectPracticeInstrument}=await import(source.name);
            const point=projectPracticeInstrument(canvas,name);
            if(!point) return null;
            return {x:point.x,y:point.y,world:point.world.toArray()};
        }""", name)
        assert point is not None, name
        return point

    def point(self, name):
        self.canvas.scroll_into_view_if_needed()
        point = self.project(name)
        assert 0 < point["y"] < 970, (name, point)
        return {key: point[key] for key in ("x", "y")}

    def tap(self, name):
        point = self.point(name)
        if self.touch:
            self.page.touchscreen.tap(point["x"], point["y"])
        else:
            self.page.mouse.click(point["x"], point["y"])

    def drag(self, name, target):
        start, end = self.point(name), self.point(target)
        if self.cdp:
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [start]})
            for step in range(1, 9):
                v = {k: start[k]+(end[k]-start[k])*step/8 for k in ("x", "y")}
                self.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [v]})
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            self.page.mouse.move(start["x"], start["y"])
            self.page.mouse.down()
            self.page.mouse.move(end["x"], end["y"], steps=9)
            self.page.mouse.up()

    def state(self):
        return self.saved()["runs"][0]["state"]

    def saved(self):
        return self.page.evaluate("(lab)=>JSON.parse(localStorage.getItem('quanh-practice-'+lab+'-v1'))", self.lab)

    def select(self, selector, value):
        self.shell.locator(selector).select_option(str(value))

    def field(self, selector, value):
        node = self.shell.locator(selector)
        node.fill(str(value))
        node.press("Tab")

    def key(self, selector):
        self.shell.locator(selector).press("Enter")

    def check_gate(self, copy, selector="#practiceStatus"):
        expect(self.shell.locator(selector)).to_contain_text(copy, timeout=6000)
        expect(self.record).to_be_disabled()

    def measure(self, count):
        expect(self.record).to_be_enabled(timeout=14500)
        self.record.press("Enter")
        expect(self.shell.locator("#practiceRows tr")).to_have_count(count)
        return self.saved()["runs"][0]["readings"][-1]["values"]

    def roundtrip(self, rows, instruments):
        before = self.saved()
        original = [self.project(name)["world"] for name in instruments]
        self.key('[data-practice-view="2d"]')
        expect(self.canvas).to_have_count(0)
        expect(self.shell.locator("#practiceRows tr")).to_have_count(rows)
        self.key('[data-practice-view="3d"]')
        self.ready()
        assert before == self.saved()
        assert [self.project(name)["world"] for name in instruments] == original
        self.page.reload(wait_until=self.navigation_wait)
        self.ready()
        expect(self.shell.locator("#practiceRows tr")).to_have_count(rows)
        assert before == self.saved()
        assert [self.project(name)["world"] for name in instruments] == original
        assert self.page.url == self.url
        assert self.page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        assert not self.errors, self.errors
        with self.page.expect_download() as json_file:
            self.key("[data-practice-action=json]")
        assert json.loads(Path(json_file.value.path()).read_text(encoding="utf-8")) == before
        with self.page.expect_download() as csv_file:
            self.key("[data-practice-action=csv]")
        with Path(csv_file.value.path()).open(encoding="utf-8-sig", newline="") as stream:
            header, *csv_rows = csv.reader(stream)
        assert len(csv_rows) == rows
        for data, reading in zip(csv_rows, before["runs"][0]["readings"]):
            columns = [key.split(" ", 1)[0] for key in header[3:]]
            assert dict(zip(columns, map(float, data[3:]))) == reading["values"]


def freefall(b):
    b.tap("fall-release")
    b.check_gate("Gắn bi")
    b.drag("fall-magnet", "fall-height-50")
    assert .45 <= b.state()["heightCm"]/100 <= .55
    b.field("[data-freefall-height-input]", .2)
    b.tap("fall-ball")
    b.tap("fall-release")
    first = b.measure(1)
    assert first["heightM"] == .2 and first["timeS"] == .202
    b.field("[data-freefall-height-input]", 2)
    b.tap("fall-ball")
    b.tap("fall-release")
    second = b.measure(2)
    assert second["heightM"] == 2 and second["timeS"] == .639
    b.roundtrip(2, ["fall-ball", "fall-magnet"])


def pendulum(b):
    b.tap("pendulum-release")
    b.check_gate("Treo quả nặng và gắn cổng quang")
    b.tap("pendulum-loose")
    b.tap("pendulum-gate")
    assert b.state()["massG"] == 250 and b.state()["gateDeg"] == 12
    b.drag("pendulum-bob", "pendulum-angle-10")
    assert 5 <= b.state()["angleDeg"] <= 12
    b.tap("pendulum-release")
    b.check_gate("không cắt tia", ".pendulum-status")
    b.tap("pendulum-hold")
    b.drag("pendulum-gate", "pendulum-gate-angle-0")
    assert abs(b.state()["gateDeg"]) <= 2
    b.select("[data-pendulum-length]", 50)
    b.field("[data-pendulum-degree=pull]", 15)
    b.tap("pendulum-release")
    first = b.measure(1)
    assert math.isclose(first["periodS"], 2*math.pi*math.sqrt(.5/9.81), abs_tol=.0006)
    b.tap("pendulum-hold")
    b.select("[data-pendulum-length]", 100)
    b.field("[data-pendulum-degree=pull]", 10)
    b.tap("pendulum-release")
    second = b.measure(2)
    assert math.isclose(second["periodS"], 2*math.pi*math.sqrt(1/9.81), abs_tol=.0006)
    b.roundtrip(2, ["pendulum-bob", "pendulum-gate"])


def hooke(b):
    b.key("[data-hooke-spatial-weight='50']")
    b.check_gate("Lắp lò xo")
    b.tap("hooke-install")
    b.drag("hooke-zero", "hooke-zero-true")
    assert abs(b.state()["zeroMm"]) <= 3
    b.field("[data-hooke-offset]", 0)
    b.drag("hooke-weight-50", "hooke-hanger")
    first = b.measure(1)
    assert first["addedMassKg"] == .05 and first["extensionM"] == .02
    b.key("[data-hooke-spatial-weight='450']")
    b.check_gate("Móc đã chạm", "[data-hooke-status]")
    b.tap("hooke-weight-450")
    b.key("[data-hooke-spatial-weight='100']")
    second = b.measure(2)
    assert second["addedMassKg"] == .15 and second["extensionM"] == .061
    b.roundtrip(2, ["hooke-hanger", "hooke-weight-50"])


def friction(b):
    b.tap("friction-pull")
    b.check_gate("Đưa hộp lên")
    b.tap("friction-surface-rough")
    b.drag("friction-block", "friction-track")
    b.drag("friction-gauge", "friction-hook")
    assert b.state()["placed"] and b.state()["attached"]
    b.field("[data-friction-force]", 5)
    b.tap("friction-pull")
    first = b.measure(1)
    assert first["forceN"] == 5 and first["distanceM"] == 0 and first["frictionN"] == 5
    b.drag("friction-force", "friction-force-max")
    second = b.measure(2)
    assert second["forceN"] == 30 and second["distanceM"] == 5
    assert math.isclose(second["acceleration"], 15-.3*9.81, abs_tol=.0001)
    b.roundtrip(2, ["friction-block", "friction-gauge"])


def flight(b):
    b.tap("flight-release")
    b.check_gate("Lắp giá")
    b.tap("flight-source")
    if b.lab == "horizontal":
        b.drag("flight-source", "flight-height-1")
        assert .8 <= b.state()["heightM"] <= 1.2, b.state()
    else:
        b.drag("flight-source", "flight-angle-60")
        assert 54 <= b.state()["angleDeg"] <= 66, b.state()
    b.tap("flight-ball")
    b.tap("flight-release")
    b.check_gate("Lắp khay")
    b.tap("flight-tray")
    if b.lab == "horizontal":
        b.field("[data-ball-setting=heightM]", 10)
        b.tap("flight-release")
        b.check_gate("Thang đã chọn")
        b.field("[data-ball-setting=heightM]", 5)
    else:
        b.field("[data-ball-setting=speedMs]", 60)
        b.field("[data-ball-setting=angleDeg]", 80)
        b.tap("flight-release")
        b.check_gate("Thang đã chọn")
        b.field("[data-ball-setting=speedMs]", 8)
        b.field("[data-ball-setting=angleDeg]", 30)
    b.tap("flight-release")
    b.check_gate("ngoài khay", "[data-ball-status]")
    if b.lab == "horizontal":
        b.drag("flight-tray", "flight-metres-4")
        assert 38 <= b.state()["tray"] <= 42
        b.tap("flight-ball")
        b.tap("flight-release")
        first = b.measure(1)
        assert first["rangeM"] == 4.04 and first["timeS"] == 1.01
        b.field("[data-ball-setting=speedMs]", 8)
        b.field("[data-ball-tray-position]", 8.1)
        b.tap("flight-ball")
        b.tap("flight-release")
        second = b.measure(2)
        assert second["rangeM"] == 8.08 and second["timeS"] == 1.01
    else:
        b.drag("flight-tray", "flight-metres-5.6")
        assert 54 <= b.state()["tray"] <= 58
        b.tap("flight-ball")
        b.tap("flight-release")
        first = b.measure(1)
        assert first["rangeM"] == 5.65 and first["timeS"] == .815
        b.field("[data-ball-setting=angleDeg]", 60)
        b.tap("flight-ball")
        b.tap("flight-release")
        second = b.measure(2)
        assert second["rangeM"] == 5.65 and second["timeS"] == 1.412
    b.roundtrip(2, ["flight-ball", "flight-tray"])


def main():
    scenarios = {"freefall": freefall, "pendulum": pendulum, "hooke": hooke, "friction": friction,
                 "horizontal": flight, "projectile": flight}
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--only", choices=scenarios)
    parser.add_argument("--width", type=int, choices=[1280, 390, 320])
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    with sync_playwright() as play:
        browser = play.chromium.launch(executable_path=args.chromium, headless=True,
                                       args=["--use-angle=d3d11", "--enable-unsafe-swiftshader"])
        try:
            for index, (lab, scenario) in enumerate(scenarios.items()):
                if args.only and lab != args.only:
                    continue
                width = args.width or (1280, 390, 320)[index % 3]
                bench = Motion(browser, args.url, lab, width)
                try:
                    scenario(bench)
                    if args.screenshots:
                        args.screenshots.mkdir(parents=True, exist_ok=True)
                        bench.canvas.screenshot(path=args.screenshots / (lab + "-" + str(width) + ".png"))
                    print("PASS", lab, width, "WebGL, actions, reload and CSV/JSON", flush=True)
                finally:
                    bench.context.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
