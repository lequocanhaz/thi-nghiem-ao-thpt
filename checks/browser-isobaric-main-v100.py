#!/usr/bin/env python3
"""Exercise the pressure-loaded piston directly on the isobaric experiment page."""

import argparse
import csv
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def midpoint(box):
    return {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2}


def drag_weight(page, context, weight, tray, touch):
    weight.scroll_into_view_if_needed()
    tray.evaluate("(element) => Promise.allSettled(element.getAnimations().map(animation => animation.finished))")
    start = midpoint(weight.bounding_box())
    stop = midpoint(tray.bounding_box())
    if not all(80 < point["y"] < 880 for point in (start, stop)):
        page.evaluate("(y) => scrollBy(0,y - innerHeight/2)", (start["y"] + stop["y"]) / 2)
        start = midpoint(weight.bounding_box())
        stop = midpoint(tray.bounding_box())
    assert all(75 < point["y"] < 900 for point in (start, stop)), (start, stop)
    if not touch:
        page.mouse.move(start["x"], start["y"])
        page.mouse.down()
        page.mouse.move(stop["x"], stop["y"], steps=12)
        page.mouse.up()
        return
    cdp = context.new_cdp_session(page)
    try:
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [start]})
        for index in range(1, 13):
            point = {axis: start[axis] + (stop[axis] - start[axis]) * index / 12 for axis in ("x", "y")}
            cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [point]})
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    finally:
        cdp.detach()


def check(browser, url, width):
    touch = width < 600
    context = browser.new_context(viewport={"width": width, "height": 920}, locale="vi-VN",
                                  is_mobile=touch, has_touch=touch, accept_downloads=True)
    try:
        page = context.new_page()
        issues = []
        page.on("pageerror", lambda error: issues.append(str(error)))
        page.goto(url.rstrip("/") + "/index.html#lab/isobaric", wait_until="domcontentloaded")
        shell = page.locator("#main > .lab-interactive[data-experiment=isobaric]")
        bench = shell.locator(".isobaric-bench")
        expect(bench).to_be_visible(timeout=22000)
        shell.locator('[data-practice-view="2d"]').press('Enter')
        expect(shell.locator("#labSelect")).to_have_value("isobaric")
        expect(shell.locator("#lessonTitle")).to_contain_text("Quá trình đẳng áp")
        assert shell.locator("[data-practice-entry],a[href*='practice=1'],a[href*='view=model']").count() == 0
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")

        tray = bench.locator("[data-isobaric-drop]")
        piston = bench.locator(".isobaric-plate")
        distance = bench.locator("[data-isobaric-display=volume]")
        pressure = bench.locator("[data-isobaric-display=pressure]")
        status = bench.locator(".isobaric-feedback")
        record = shell.locator("[data-practice-action=record]")
        history = shell.locator("#practiceRows tr")
        jacket = bench.locator("[data-isobaric-setpoint]")

        def action(name):
            button = bench.locator(f"[data-isobaric-action={name}]")
            if touch:
                button.press("Enter")
            else:
                button.click()

        def stored():
            return page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-isobaric-v1'))")

        def save(count):
            action("sample")
            expect(record).to_be_enabled()
            record.press("Enter")
            expect(history).to_have_count(count)
            return stored()["runs"][0]["readings"][-1]["values"]

        action("sample")
        expect(shell.locator("#practiceStatus")).to_contain_text("Lắp pít-tông")
        expect(record).to_be_disabled()
        action("piston")
        action("charge")
        action("thermometer")
        expect(pressure).to_have_text("80,0")
        expect(distance).to_have_text("3,12")

        weight = bench.locator("[data-isobaric-weight='4']")
        drag_weight(page, context, weight, tray, touch)
        expect(tray.locator("strong")).to_have_text("200 N")
        expect(pressure).to_have_text("100,0")
        expect(distance).to_have_text("2,49")
        action("jacket")
        first = save(1)
        assert (first["temperatureK"], first["pressureKPa"], first["volumeL"]) == (300, 100, 2.49)
        plate300 = piston.evaluate("(el) => parseFloat(getComputedStyle(el).bottom)")

        jacket.select_option("400")
        action("jacket")
        expect(status).to_have_attribute("data-isobaric-state", "settling")
        expect(record).to_be_disabled()
        action("sample")
        expect(record).to_be_disabled()
        expect(status).to_have_attribute("data-isobaric-state", "ready", timeout=8000)
        second = save(2)
        assert (second["temperatureK"], second["pressureKPa"], second["volumeL"]) == (400, 100, 3.33)
        assert abs(second["expansionWorkJ"] - .1 * 8.314462618 * 100) < .005
        assert abs(second["ratioLPerK"] - first["ratioLPerK"]) < .00003
        plate400 = piston.evaluate("(el) => parseFloat(getComputedStyle(el).bottom)")
        assert plate400 > plate300 + 3

        action("latch")
        jacket.select_option("600")
        action("jacket")
        expect(record).to_be_disabled()
        expect(status).to_have_attribute("data-isobaric-state", "locked")
        expect(distance).to_have_text("3,33")
        expect(bench.locator("[data-isobaric-display=temperature]")).to_have_text("600,0", timeout=8000)
        expect(pressure).to_have_text("150,0")
        assert abs(piston.evaluate("(el) => parseFloat(getComputedStyle(el).bottom)") - plate400) < 0.4
        action("sample")
        expect(shell.locator("#practiceStatus")).to_contain_text("đang bị khóa")
        expect(record).to_be_disabled()
        action("latch")
        expect(pressure).to_have_text("100,0")
        third = save(3)
        assert (third["volumeL"], third["temperatureK"]) == (4.99, 600)

        if touch:
            tray.press("Enter")
        else:
            tray.click()
        expect(pressure).to_have_text("120,0")
        fourth = save(4)
        assert fourth["volumeL"] == round(.1 * 8.314462618 * 600 / 120, 2)
        assert math.isclose(fourth["expansionWorkJ"], third["expansionWorkJ"])

        data = stored()
        with page.expect_download() as exported:
            shell.locator("[data-practice-action=json]").press("Enter")
        assert json.loads(Path(exported.value.path()).read_text(encoding="utf-8")) == data
        with page.expect_download() as exported:
            shell.locator("[data-practice-action=csv]").press("Enter")
        with Path(exported.value.path()).open(encoding="utf-8-sig", newline="") as stream:
            rows = list(csv.reader(stream))
        assert "volumeL (L)" in rows[0] and len(rows) == 5
        page.reload(wait_until="domcontentloaded")
        expect(history).to_have_count(4, timeout=22000)
        assert stored() == data and not issues, issues
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        print(f"PASS isobaric {width}px: drag load, thermal and latch gates, four settings, CSV/JSON and reload", flush=True)
    finally:
        context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--width", type=int, choices=(1280, 390, 320))
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for width in (args.width,) if args.width else (1280, 390, 320):
                check(browser, args.url, width)
        finally:
            browser.close()
