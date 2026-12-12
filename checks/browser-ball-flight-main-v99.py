#!/usr/bin/env python3
"""Exercise the horizontal and angled ball benches on their primary lesson routes."""

import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


class BallBench:
    def __init__(self, browser, url, lab, width, touch):
        self.lab, self.touch = lab, touch
        self.context = browser.new_context(viewport={"width": width, "height": 950},
                                           is_mobile=touch, has_touch=touch, accept_downloads=True)
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.url = url.rstrip("/") + "/#lab/" + lab
        self.page.goto(self.url, wait_until="domcontentloaded")
        self.shell = self.page.locator("#main > .lab-interactive[data-experiment=" + lab + "]")
        expect(self.shell.locator("#practiceApparatus")).to_be_visible(timeout=25000)
        expect(self.shell.locator("#labSelect")).to_have_value(lab)
        self.record = self.shell.locator("[data-practice-action=record]")
        self.tray = self.shell.locator("[data-ball-tray]")
        self.position = self.shell.locator("[data-ball-tray-position]")
        self.cdp = self.context.new_cdp_session(self.page) if touch else None

    def activate(self, selector):
        button = self.shell.locator(selector)
        if self.touch:
            button.press("Enter")
        else:
            button.click()

    def setup(self):
        self.activate("[data-ball-release]")
        expect(self.shell.locator("#practiceStatus")).to_contain_text("Lắp giá")
        self.activate("[data-ball-install=source]")
        self.activate("[data-ball-load]")
        self.activate("[data-ball-release]")
        expect(self.shell.locator("#practiceStatus")).to_contain_text("Lắp khay")
        expect(self.record).to_be_disabled()
        self.activate("[data-ball-install=tray]")
        expect(self.tray).to_be_visible()
        expect(self.position).to_have_value("3")

    def setting(self, key, value):
        field = self.shell.locator("[data-ball-setting=" + key + "]")
        field.fill(str(value))
        field.press("Tab")

    def drag_tray(self, metres):
        self.tray.scroll_into_view_if_needed()
        board = self.shell.locator("[data-ball-board]").bounding_box()
        control = self.tray.bounding_box()
        start_x = control["x"] + control["width"] / 2
        y = control["y"] + control["height"] / 2
        end_x = board["x"] + board["width"] * (49 + (480 * metres / 12)) / 560
        if self.cdp:
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": start_x, "y": y}]})
            for step in range(1, 9):
                x = start_x + (end_x - start_x) * step / 8
                self.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [{"x": x, "y": y}]})
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            self.page.mouse.move(start_x, y)
            self.page.mouse.down()
            self.page.mouse.move(end_x, y, steps=10)
            self.page.mouse.up()
        assert abs(float(self.position.input_value()) - metres) <= .11

    def read(self, row_count):
        self.activate("[data-ball-release]")
        expect(self.record).to_be_disabled(timeout=500)
        expect(self.record).to_be_enabled(timeout=4500)
        self.record.press("Enter")
        expect(self.shell.locator("#practiceRows tr")).to_have_count(row_count)
        return self.saved()["runs"][0]["readings"][-1]["values"]

    def saved(self):
        return self.page.evaluate("(lab)=>JSON.parse(localStorage.getItem('quanh-practice-'+lab+'-v1'))", self.lab)

    def reload(self, rows):
        before = self.saved()
        self.page.reload(wait_until="domcontentloaded")
        expect(self.shell.locator("#practiceRows tr")).to_have_count(rows)
        assert self.saved() == before
        assert self.page.url == self.url
        assert self.page.evaluate("document.documentElement.scrollWidth <= innerWidth+1")
        assert not self.errors, self.errors

    def exports(self, reading_count):
        with self.page.expect_download() as json_download:
            self.activate("[data-practice-action=json]")
        result = json_download.value
        assert result.suggested_filename == self.lab + "-practice.json"
        assert json.loads(Path(result.path()).read_text(encoding="utf-8-sig")) == self.saved()
        with self.page.expect_download() as csv_download:
            self.activate("[data-practice-action=csv]")
        result = csv_download.value
        assert result.suggested_filename == self.lab + "-readings.csv"
        with Path(result.path()).open(encoding="utf-8-sig", newline="") as file:
            exported = list(csv.reader(file))
        assert len(exported) == reading_count + 1
        assert all(len(row) == len(exported[0]) for row in exported)

    def close(self):
        if self.cdp:
            self.cdp.detach()
        self.context.close()


def horizontal(bench):
    bench.setup()
    bench.setting("heightM", 10)
    bench.activate("[data-ball-release]")
    expect(bench.shell.locator("#practiceStatus")).to_contain_text("Thang đã chọn")
    expect(bench.record).to_be_disabled()
    bench.setting("heightM", 5)
    bench.activate("[data-ball-release]")
    expect(bench.shell.locator("[data-ball-status]")).to_contain_text("ngoài khay", timeout=4500)
    expect(bench.record).to_be_disabled()
    expect(bench.shell.locator("[data-ball-distance]")).to_have_text("—")
    bench.drag_tray(4)
    bench.activate("[data-ball-load]")
    first = bench.read(1)
    assert first["rangeM"] == 4.04 and first["timeS"] == 1.01 and first["heightM"] == 5
    bench.setting("speedMs", 8)
    bench.drag_tray(8)
    previous_tray = float(bench.position.input_value())
    bench.tray.press("ArrowRight")
    assert round(float(bench.position.input_value()) - previous_tray, 2) == .1
    bench.activate("[data-ball-load]")
    second = bench.read(2)
    assert second["rangeM"] == 8.08 and second["timeS"] == first["timeS"]
    bench.reload(2)
    bench.exports(2)


def projectile(bench):
    bench.setup()
    bench.setting("speedMs", 60)
    bench.setting("angleDeg", 80)
    bench.activate("[data-ball-release]")
    expect(bench.shell.locator("#practiceStatus")).to_contain_text("Thang đã chọn")
    expect(bench.record).to_be_disabled()
    bench.setting("speedMs", 8)
    bench.setting("angleDeg", 30)
    bench.activate("[data-ball-release]")
    expect(bench.shell.locator("[data-ball-status]")).to_contain_text("ngoài khay", timeout=4500)
    expect(bench.record).to_be_disabled()
    bench.drag_tray(5.6)
    bench.activate("[data-ball-load]")
    first = bench.read(1)
    assert first["rangeM"] == 5.65 and first["timeS"] == .815 and first["angleDeg"] == 30
    bench.setting("angleDeg", 60)
    bench.activate("[data-ball-load]")
    second = bench.read(2)
    assert second["rangeM"] == first["rangeM"] and second["timeS"] == 1.412 and second["angleDeg"] == 60
    bench.setting("angleDeg", 45)
    bench.drag_tray(6.5)
    bench.activate("[data-ball-load]")
    third = bench.read(3)
    assert third["rangeM"] == 6.52 and third["timeS"] == 1.153 and third["angleDeg"] == 45
    bench.reload(3)
    bench.exports(3)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--only", choices=["horizontal", "projectile"])
    arguments = parser.parse_args()
    scenarios = [(scenario, width, width < 600) for scenario in (horizontal, projectile)
                 for width in (1280, 390, 320)]
    with sync_playwright() as play:
        browser = play.chromium.launch(executable_path=arguments.chromium, headless=True)
        try:
            for scenario, width, touch in scenarios:
                if arguments.only and scenario.__name__ != arguments.only:
                    continue
                bench = BallBench(browser, arguments.url, scenario.__name__, width, touch)
                try:
                    scenario(bench)
                    print("PASS", scenario.__name__, str(width) + "px",
                          "touch drag and keyboard" if touch else "mouse and keyboard with CSV/JSON", flush=True)
                finally:
                    bench.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
