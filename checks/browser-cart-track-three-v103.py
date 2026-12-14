#!/usr/bin/env python3
"""Fit and move WebGL cart-track instruments on the four primary lab routes."""

import argparse
from runpy import run_path
import csv
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class SpatialCart:
    def __init__(self, browser, root, lab, width):
        self.lab = lab
        self.touch = width <= 390
        self.viewport_height = 940
        self.context = browser.new_context(
            viewport={"width": width, "height": self.viewport_height}, is_mobile=self.touch,
            has_touch=self.touch, accept_downloads=True, reduced_motion="reduce")
        self.page = self.context.new_page()
        self.cdp = self.context.new_cdp_session(self.page) if self.touch else None
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.url = root.rstrip("/") + "/index.html#lab/" + lab
        self.page.goto(self.url, wait_until="domcontentloaded")
        self.shell = self.page.locator("#main > .lab-interactive[data-experiment=" + lab + "]")
        self.canvas = self.shell.locator("canvas[data-practice-canvas]")
        self.record = self.shell.locator("[data-practice-action=record]")
        self.status = self.shell.locator("#practiceStatus")
        self.wait_for_3d()
        expect(self.shell.locator("#labSelect")).to_have_value(lab)
        assert not self.shell.locator("[data-practice-entry], a[href*='practice=1']").count()

    def wait_for_3d(self):
        expect(self.canvas).to_be_visible(timeout=25000)
        expect(self.shell.locator("[data-practice-fit]")).to_be_visible()
        expect(self.shell.locator("[data-cart-spatial-help]")).to_be_visible()

    def projections(self, tools):
        return self.canvas.evaluate("""async (canvas, names) => {
            const renderer = performance.getEntriesByType('resource')
                .find(entry => new URL(entry.name).pathname.endsWith('/l3/practice-three.js'));
            const {projectPracticeInstrument} = await import(renderer.name);
            const bounds = canvas.getBoundingClientRect();
            return names.map(name => {
                const {x,y,world} = projectPracticeInstrument(canvas, name);
                const onCanvas = x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
                return {x,y,onCanvas,world:world.toArray()};
            });
        }""", tools)

    def point(self, tool):
        result, = self.projections([tool])
        assert result["onCanvas"] and 0 < result["y"] < self.viewport_height, (self.lab, tool, result)
        return {axis: result[axis] for axis in ("x", "y")}

    def scene(self):
        return [item["world"] for item in self.projections(["cart", "gate-first", "gate-second"])]

    def tap(self, tool):
        self.canvas.scroll_into_view_if_needed()
        point = self.point(tool)
        if self.touch:
            self.page.touchscreen.tap(point["x"], point["y"])
        else:
            self.page.mouse.click(point["x"], point["y"])

    def drag(self, tool, target, on_tool=True):
        self.canvas.scroll_into_view_if_needed()
        start = self.point(tool)
        if on_tool:
            end = self.point(target)
        else:
            rect = self.canvas.bounding_box()
            end = {"x": rect["x"] + rect["width"] * .91, "y": rect["y"] + rect["height"] * .17}
        if self.cdp:
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [start]})
            for step in range(1, 9):
                movement = {axis: start[axis]+(end[axis]-start[axis])*step/8 for axis in ("x", "y")}
                self.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [movement]})
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            self.page.mouse.move(start["x"], start["y"])
            self.page.mouse.down()
            self.page.mouse.move(end["x"], end["y"], steps=9)
            self.page.mouse.up()

    def install(self, part, by_drag=True):
        if by_drag:
            self.drag(part, part + "-slot")
        else:
            self.shell.locator("[data-cart-install=" + part + "]").press("Enter")
        expect(self.shell.locator("[data-cart-install=" + part + "]")).to_be_disabled(timeout=2500)

    def gate(self, gate, tick, by_drag=True):
        field = self.shell.locator("[data-cart-gate=" + gate + "]")
        if by_drag:
            self.drag("gate-" + gate, "tick-" + str(tick))
        else:
            field.select_option(str(tick))
        expect(field).to_have_value(str(tick), timeout=2500)

    def settings(self, **params):
        for key, value in params.items():
            field = self.shell.locator("[data-cart-setting=" + key + "]")
            field.fill(str(value))
            field.press("Tab")
            assert math.isclose(float(field.input_value()), value, abs_tol=1e-9)

    def trigger(self, trigger, seconds):
        self.shell.locator("[data-cart-trigger]").select_option(trigger)
        self.shell.locator("[data-cart-limit]").select_option(str(seconds))

    def saved(self):
        return self.page.evaluate("(lab)=>JSON.parse(localStorage.getItem('quanh-practice-'+lab+'-v1'))", self.lab)

    def blocked(self, message):
        self.tap("release")
        expect(self.status).to_contain_text(message, timeout=4000)
        expect(self.record).to_be_disabled()

    def measure(self, row_count):
        self.tap("release")
        expect(self.record).to_be_disabled(timeout=500)
        expect(self.record).to_be_enabled(timeout=5500)
        self.record.press("Enter")
        expect(self.shell.locator("#practiceRows tr")).to_have_count(row_count)
        return self.saved()["runs"][0]["readings"][-1]["values"]

    def switch_view(self, mode):
        self.shell.locator('[data-practice-view="' + mode + '"]').press("Enter")
        if mode == "3d":
            self.wait_for_3d()
        else:
            expect(self.canvas).to_have_count(0)
            expect(self.shell.locator("[data-cart-board]")).to_be_visible()

    def camera(self):
        self.canvas.scroll_into_view_if_needed()
        before = self.point("release")
        self.shell.locator("[data-practice-options]").press("Enter")
        self.shell.locator("[data-practice-zoom=in]").press("Enter")
        self.shell.locator("[data-practice-options]").press("Enter")
        self.canvas.scroll_into_view_if_needed()
        after = self.point("release")
        assert math.dist(tuple(before.values()), tuple(after.values())) > 2
        self.shell.locator("[data-practice-orbit]").press("Enter")
        expect(self.canvas).to_have_attribute("data-orbit", "true")
        self.canvas.scroll_into_view_if_needed()
        before = self.point("release")
        rect = self.canvas.bounding_box()
        x, y = rect["x"] + rect["width"] / 2, rect["y"] + rect["height"] / 2
        if self.touch:
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
            for step in range(1, 7):
                self.cdp.send("Input.dispatchTouchEvent", {
                    "type": "touchMove", "touchPoints": [{"x": x + step * 6, "y": y + step * 2}]})
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            self.page.mouse.move(x, y)
            self.page.mouse.down()
            self.page.mouse.move(x + 42, y + 12, steps=6)
            self.page.mouse.up()
        after = self.point("release")
        assert math.dist(tuple(before.values()), tuple(after.values())) > 2
        self.shell.locator("[data-practice-orbit]").press("Enter")
        self.shell.locator("[data-practice-fit]").press("Enter")
        self.canvas.scroll_into_view_if_needed()
        for tool in ("tick--9", "tick-9", "gate-first", "gate-second", "release"):
            self.point(tool)

    def persist(self, row_count):
        readings = self.saved()
        final_positions = self.scene()
        self.switch_view("2d")
        expect(self.shell.locator("#practiceRows tr")).to_have_count(row_count)
        run = readings["runs"][0]
        state = run["state"]
        final = run["readings"][-1]["values"]
        cart_offset = self.shell.locator("[data-cart-vehicle]").evaluate("node=>node.transform.baseVal.getItem(0).matrix.e")
        assert math.isclose(cart_offset / 42, final["positionM"], abs_tol=.0051)
        for gate in ("first", "second"):
            expect(self.shell.locator("[data-cart-gate=" + gate + "]")).to_have_value(str(state[gate]))
            gate_offset = self.shell.locator("[data-cart-gate-line=" + gate + "]").evaluate(
                "node=>node.transform.baseVal.getItem(0).matrix.e")
            assert gate_offset / 42 == state[gate] / 2
        assert self.saved() == readings
        self.switch_view("3d")
        assert self.saved() == readings
        assert self.scene() == final_positions
        self.page.reload(wait_until="domcontentloaded")
        self.wait_for_3d()
        expect(self.shell.locator("#practiceRows tr")).to_have_count(row_count)
        assert self.saved() == readings
        assert self.scene() == final_positions
        assert self.page.url == self.url
        assert self.page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        assert not self.errors, self.errors

    def downloads(self):
        saved = self.saved()
        exported_rows = [(index, row) for index, run in enumerate(saved["runs"], start=1) for row in run["readings"]]
        with self.page.expect_download() as json_download:
            self.shell.locator("[data-practice-action=json]").press("Enter")
        assert json_download.value.suggested_filename == self.lab + "-practice.json"
        assert json.loads(Path(json_download.value.path()).read_text(encoding="utf-8")) == saved
        with self.page.expect_download() as csv_download:
            self.shell.locator("[data-practice-action=csv]").press("Enter")
        assert csv_download.value.suggested_filename == self.lab + "-readings.csv"
        with Path(csv_download.value.path()).open(encoding="utf-8-sig", newline="") as raw:
            header, *csv_rows = csv.reader(raw)
        assert header[:3] == ["lab_id", "run", "recorded_at"] and "positionM (m)" in header
        assert len(csv_rows) == len(exported_rows)
        for entry, (trial, reading) in zip(csv_rows, exported_rows):
            assert entry[:3] == [self.lab, str(trial), reading["recordedAt"]]
            values = dict(zip((column.split(" ", 1)[0] for column in header[3:]), map(float, entry[3:])))
            assert values == reading["values"]


def uniform(bench):
    bench.blocked("vạch 0")
    bench.drag("cart", "", on_tool=False)
    expect(bench.status).to_contain_text("Thả bộ phận")
    bench.install("cart")
    bench.install("launcher")
    bench.blocked("Lắp hai cổng")
    bench.gate("first", 1)
    bench.gate("second", 4)
    bench.trigger("gate", 2)
    first = bench.measure(1)
    assert first["positionM"] == first["velocityMs"] == 2 and first["timeS"] == 1
    bench.gate("second", 7)
    second = bench.measure(2)
    assert second["positionM"] == 3.5 and second["velocityMs"] == 2 and second["timeS"] == 1.75
    bench.camera()
    bench.persist(2)


def acceleration(bench):
    bench.install("cart")
    bench.install("launcher", by_drag=False)
    bench.install("drive")
    bench.gate("first", 1)
    bench.gate("second", 3)
    bench.settings(accelerationMs2=-2)
    bench.trigger("gate", 1.5)
    bench.blocked("chưa đi qua A rồi B")
    bench.trigger("clock", 3)
    first = bench.measure(1)
    assert first["positionM"] == -3 and first["velocityMs"] == -4 and first["timeS"] == 3
    bench.trigger("clock", .5)
    second = bench.measure(2)
    assert second["positionM"] == .75 and second["velocityMs"] == 1 and second["timeS"] == .5
    bench.camera()
    bench.persist(2)


def newton(bench):
    bench.blocked("vạch 0")
    bench.install("cart")
    bench.install("drive", by_drag=False)
    bench.gate("first", -2)
    bench.gate("second", -8)
    bench.settings(forceN=-4, massKg=2)
    bench.trigger("clock", 4)
    first = bench.measure(1)
    assert first["accelerationMs2"] == -2 and first["positionM"] == -5 and first["timeS"] == 2.236
    bench.settings(forceN=0)
    bench.trigger("clock", 1)
    second = bench.measure(2)
    assert second["accelerationMs2"] == second["positionM"] == second["velocityMs"] == 0
    bench.camera()
    bench.persist(2)


def incline(bench):
    bench.tap("cart")
    expect(bench.status).to_contain_text("Gắn bộ phận")
    bench.install("surface")
    bench.install("cart")
    bench.gate("first", 1)
    bench.gate("second", 4)
    bench.settings(angleDeg=5, frictionMu=.7)
    first = bench.measure(1)
    assert first["positionM"] == first["accelerationMs2"] == 0 and first["frictionN"] == .855
    bench.settings(angleDeg=40, frictionMu=0)
    bench.trigger("clock", .5)
    second = bench.measure(2)
    assert second["positionM"] == .79 and second["accelerationMs2"] == 6.31 and second["timeS"] == .5
    bench.camera()
    bench.persist(2)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--only", choices=["uniform", "acceleration", "newton", "incline"])
    parser.add_argument("--width", type=int, choices=[1280, 390, 320])
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    if args.screenshots:
        args.screenshots.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as play:
        browser = play.chromium.launch(executable_path=args.chromium, headless=True,
                                       args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        try:
            widths = [args.width] if args.width else [1280, 390, 320]
            scenarios = [uniform, acceleration, newton, incline]
            for width in widths:
                for scenario in scenarios:
                    if args.only and scenario.__name__ != args.only:
                        continue
                    if scenario in (uniform, acceleration):
                        rail = run_path(str(Path(__file__).with_name('browser-rail-v135.py')))
                        rail['trial'](browser, args.url, scenario.__name__, width, 844 if width < 600 else 950,
                                      screenshots=args.screenshots)
                        continue
                    bench = SpatialCart(browser, args.url, scenario.__name__, width)
                    try:
                        scenario(bench)
                        bench.downloads()
                        if args.screenshots:
                            screenshot = args.screenshots / (scenario.__name__ + "-" + str(width) + ".png")
                            bench.canvas.screenshot(path=screenshot, animations="disabled")
                        pointer = "touch" if bench.touch else "mouse"
                        print("PASS", scenario.__name__, str(width) + "px",
                              pointer + ", keyboard, shared scene, CSV/JSON", flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
