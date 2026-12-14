#!/usr/bin/env python3
"""Check physical cart instruments on the four canonical experiment pages."""

import argparse
from runpy import run_path
from pathlib import Path
from playwright.sync_api import TimeoutError as PlaywrightTimeoutError, expect, sync_playwright


class Bench:
    def __init__(self, browser, url, lab, width, touch=False):
        self.lab = lab
        self.width = width
        self.touch = touch
        self.context = browser.new_context(viewport={"width": width, "height": 950},
                                           is_mobile=touch, has_touch=touch)
        self.context.add_init_script(
            "(lab => localStorage.setItem('quanh-practice-view-'+lab+'-v2','2d'))(" + repr(lab) + ")")
        self.page = self.context.new_page()
        self.cdp = self.context.new_cdp_session(self.page) if touch else None
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.url = url.rstrip("/") + "/#lab/" + lab
        self.page.goto(self.url, wait_until="domcontentloaded")
        self.shell = self.page.locator("#main > .lab-interactive[data-experiment=" + lab + "]")
        expect(self.shell.locator("#practiceApparatus")).to_be_visible(timeout=25000)
        expect(self.shell.locator("#labSelect")).to_have_value(lab)
        self.record = self.shell.locator("[data-practice-action=record]")

    def activate(self, selector):
        button = self.shell.locator(selector)
        if not self.touch:
            button.click()
            return
        button.evaluate("""button => {
            button.scrollIntoView({behavior:'instant',block:'center'});
            window.cartTestTapped = false;
            button.addEventListener('click', () => { window.cartTestTapped = true; }, {once:true});
        }""")
        for _ in range(2):
            self.page.wait_for_timeout(350)
            bounds = button.bounding_box()
            position = {"x": bounds["x"] + bounds["width"] / 2, "y": bounds["y"] + bounds["height"] / 2}
            self.touch_event("touchStart", [position])
            self.page.wait_for_timeout(75)
            self.touch_event("touchEnd", [])
            try:
                self.page.wait_for_function("window.cartTestTapped", timeout=400)
                return
            except PlaywrightTimeoutError:
                # Chromium can swallow a tap immediately after an emulated drag.
                # Retap only if no click was dispatched.
                pass
        raise AssertionError("No click arrived for " + selector)

    def touch_event(self, phase, points):
        self.cdp.send("Input.dispatchTouchEvent", {"type": phase, "touchPoints": points})

    def install(self, part):
        target = "[data-cart-install=" + part + "]"
        self.activate(target)
        expect(self.shell.locator(target)).to_be_disabled()

    def setup_gates(self, a, b):
        self.shell.locator("[data-cart-gate=first]").select_option(str(a))
        self.shell.locator("[data-cart-gate=second]").select_option(str(b))

    def settings(self, **fields):
        for key, value in fields.items():
            field = self.shell.locator("[data-cart-setting=" + key + "]")
            field.fill(str(value))
            field.press("Tab")

    def trigger(self, kind, time):
        self.shell.locator("[data-cart-trigger]").select_option(kind)
        self.shell.locator("[data-cart-limit]").select_option(str(time))

    def saved(self):
        return self.page.evaluate("(id)=>JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))", self.lab)

    def drag(self, selector, rail_metres):
        origin = self.shell.locator(selector)
        origin.scroll_into_view_if_needed()
        board = self.shell.locator("[data-cart-board]").bounding_box()
        source = origin.bounding_box()
        start_x = source["x"] + source["width"] / 2
        start_y = source["y"] + source["height"] / 2
        end_x = board["x"] + (280 + 42 * rail_metres) / 560 * board["width"]
        end_y = board["y"] + 156 / 345 * board["height"]
        if selector.startswith("[data-cart-marker"):
            end_y = start_y
        if self.touch:
            self.touch_event("touchStart", [{"x": start_x, "y": start_y}])
            for step in range(1, 9):
                self.touch_event("touchMove", [
                    {"x": start_x + (end_x - start_x) * step / 8, "y": start_y + (end_y - start_y) * step / 8}])
            self.touch_event("touchEnd", [])
        else:
            self.page.mouse.move(start_x, start_y)
            self.page.mouse.down()
            self.page.mouse.move(end_x, end_y, steps=10)
            self.page.mouse.up()

    def measure(self, row_count):
        self.activate("[data-cart-release]")
        expect(self.record).to_be_disabled(timeout=500)
        expect(self.record).to_be_enabled(timeout=4500)
        # Focus the native button directly from the keyboard once each run has latched.
        self.record.press("Enter")
        expect(self.shell.locator("#practiceRows tr")).to_have_count(row_count)
        return self.saved()["runs"][0]["readings"][-1]["values"]

    def check_reload(self, rows):
        saved_before = self.saved()
        self.page.reload(wait_until="domcontentloaded")
        expect(self.shell.locator("#practiceRows tr")).to_have_count(rows)
        assert self.saved() == saved_before
        assert self.page.url == self.url
        assert self.page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        assert not self.errors, self.errors

    def close(self):
        if self.cdp:
            self.cdp.detach()
        self.context.close()


def uniform(bench):
    bench.activate("[data-cart-release]")
    expect(bench.shell.locator("#practiceStatus")).to_contain_text("vạch 0")
    expect(bench.record).to_be_disabled()
    bench.drag("[data-cart-install=cart]", 0)
    expect(bench.shell.locator("[data-cart-install=cart]")).to_be_disabled()
    bench.install("launcher")
    bench.setup_gates(1, 4)
    bench.trigger("gate", 2)
    first = bench.measure(1)
    assert first["timeS"] == 1 and first["positionM"] == first["velocityMs"] == 2
    bench.shell.locator("[data-cart-marker=second]").press("ArrowRight")
    expect(bench.shell.locator("[data-cart-gate=second]")).to_have_value("5")
    bench.drag("[data-cart-marker=second]", 3.5)
    expect(bench.shell.locator("[data-cart-gate=second]")).to_have_value("7")
    second = bench.measure(2)
    assert second["timeS"] == 1.75 and second["positionM"] == 3.5 and second["velocityMs"] == 2
    bench.check_reload(2)


def acceleration(bench):
    bench.drag("[data-cart-install=cart]", 0)
    expect(bench.shell.locator("[data-cart-install=cart]")).to_be_disabled()
    bench.install("launcher")
    bench.install("drive")
    bench.settings(accelerationMs2=-2)
    bench.setup_gates(1, 3)
    bench.trigger("gate", 1.5)
    bench.activate("[data-cart-release]")
    expect(bench.shell.locator("[data-cart-message]")).to_contain_text("chưa đi qua A rồi B", timeout=4500)
    expect(bench.record).to_be_disabled()
    bench.trigger("clock", 3)
    result = bench.measure(1)
    assert result["positionM"] == -3 and result["velocityMs"] == -4 and result["timeS"] == 3
    bench.trigger("clock", .5)
    earlier = bench.measure(2)
    assert earlier["velocityMs"] == 1 and earlier["positionM"] == .75
    bench.check_reload(2)


def newton(bench):
    bench.install("cart")
    bench.install("drive")
    bench.setup_gates(-1, -4)
    bench.settings(forceN=-4, massKg=2)
    bench.trigger("clock", 4)
    result = bench.measure(1)
    assert result["accelerationMs2"] == -2 and result["positionM"] == -5 and result["timeS"] == 2.236
    expect(bench.shell.locator("[data-cart-message]")).to_contain_text("đã đến chốt")
    bench.settings(forceN=0)
    bench.trigger("clock", 1)
    rest = bench.measure(2)
    assert rest["timeS"] == 1 and rest["positionM"] == rest["velocityMs"] == rest["accelerationMs2"] == 0
    bench.check_reload(2)


def incline(bench):
    bench.activate("[data-cart-install=cart]")
    expect(bench.shell.locator("#practiceStatus")).to_contain_text("trước khi thả")
    bench.install("surface")
    bench.install("cart")
    bench.setup_gates(1, 4)
    bench.settings(angleDeg=5, frictionMu=.7)
    still = bench.measure(1)
    assert still["angleDeg"] == 5 and still["accelerationMs2"] == still["positionM"] == 0
    assert still["frictionN"] == .855 and still["normalN"] == 9.773
    bench.settings(angleDeg=40, frictionMu=0)
    bench.trigger("clock", .5)
    slide = bench.measure(2)
    assert slide["accelerationMs2"] == 6.31 and slide["positionM"] == .79 and slide["timeS"] == .5
    bench.check_reload(2)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--only", choices=["uniform", "acceleration", "newton", "incline"])
    args = parser.parse_args()
    examples = [(uniform, 1280, False), (acceleration, 390, True), (newton, 320, True), (incline, 390, True)]
    with sync_playwright() as play:
        browser = play.chromium.launch(executable_path=args.chromium, headless=True)
        try:
            for scenario, width, touch in examples:
                if args.only and scenario.__name__ != args.only:
                    continue
                if scenario in (uniform, acceleration):
                    rail = run_path(str(Path(__file__).with_name('browser-rail-v135.py')))
                    rail['trial'](browser, args.url, scenario.__name__, width, 844 if width < 600 else 950,
                                  view='2d')
                    continue
                bench = Bench(browser, args.url, scenario.__name__, width, touch)
                try:
                    scenario(bench)
                    print("PASS", scenario.__name__, str(width) + "px",
                          "touch emulation" if touch else "mouse and keyboard", flush=True)
                finally:
                    bench.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
