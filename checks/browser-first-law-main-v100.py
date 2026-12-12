#!/usr/bin/env python3
"""Drive heat and piston work from the primary first-law lab page."""

import argparse
import csv
import json
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def drag_piston(page, context, handle, touch):
    handle.scroll_into_view_if_needed()
    box = handle.bounding_box()
    x, y = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    stop = x - 30
    if not touch:
        page.mouse.move(x, y)
        page.mouse.down()
        page.mouse.move(stop, y, steps=10)
        page.mouse.up()
        return
    cdp = context.new_cdp_session(page)
    try:
        cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
        for index in range(1, 11):
            cdp.send("Input.dispatchTouchEvent", {
                "type": "touchMove",
                "touchPoints": [{"x": x + (stop-x)*index/10, "y": y}],
            })
        cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
    finally:
        cdp.detach()


def check(browser, url, width):
    touch = width < 600
    context = browser.new_context(viewport={"width":width,"height":920}, locale="vi-VN", has_touch=touch,
                                  is_mobile=touch, accept_downloads=True)
    try:
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(url.rstrip("/") + "/index.html#lab/firstlaw", wait_until="domcontentloaded")
        shell = page.locator("#main > .lab-interactive[data-experiment=firstlaw]")
        bench = shell.locator(".first-law-bench")
        expect(bench).to_be_visible(timeout=22000)
        shell.locator('[data-practice-view="2d"]').press('Enter')
        expect(shell.locator("#labSelect")).to_have_value("firstlaw")
        assert shell.locator("[data-practice-entry],a[href*='practice=1'],a[href*='view=model']").count() == 0
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")

        charge = bench.locator("[data-first-law-setting=charge]")
        pulse = bench.locator("[data-first-law-setting=pulse]")
        handle = bench.locator("[data-first-law-handle]")
        status = shell.locator("#practiceStatus")
        record = shell.locator("[data-practice-action=record]")
        rows = shell.locator("#practiceRows tr")

        def action(name, value=None):
            attr = f'[data-value="{value}"]' if value is not None else ""
            button = bench.locator(f"[data-first-law-action={name}]{attr}")
            if touch:
                button.press("Enter")
            else:
                button.click()

        def reading(name):
            return bench.locator(f"[data-first-law-value={name}]")

        def stored():
            return page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-firstlaw-v1'))")

        def save(count):
            action("sample")
            expect(record).to_be_enabled()
            record.press("Enter")
            expect(rows).to_have_count(count)
            return stored()["runs"][0]["readings"][-1]["values"]

        action("sample")
        expect(status).to_contain_text("Lắp pít-tông")
        expect(record).to_be_disabled()
        action("piston")
        action("charge")
        action("sample")
        expect(status).to_contain_text("Lắp nhiệt kế")
        action("probe")
        action("jacket", "hot")
        pulse.select_option("100")
        action("heat")
        expect(status).to_contain_text("Khóa pít-tông")
        action("latch")
        action("heat")
        expect(reading("volumeL")).to_have_text("4,00")
        expect(reading("heatJ")).to_have_text("100")
        expect(record).to_be_disabled()
        action("compress")
        expect(status).to_contain_text("Mở chốt")
        action("jacket", "")
        action("latch")
        pulse.select_option("50")
        left = handle.evaluate("(el) => parseFloat(getComputedStyle(el).left)")
        drag_piston(page, context, handle, touch)
        expect(reading("workOnJ")).to_have_text("50")
        first = save(1)
        assert (first["heatJ"],first["workOnJ"],first["deltaUJ"],first["temperatureK"]) == (100,50,150,360.1)
        assert first["volumeL"] < 4
        assert handle.evaluate("(el) => parseFloat(getComputedStyle(el).left)") < left-2

        action("charge")
        action("jacket", "hot")
        action("latch")
        pulse.select_option("100")
        action("heat")
        pulse.select_option("50")
        action("heat")
        second = save(2)
        assert (second["heatJ"],second["workOnJ"],second["deltaUJ"],second["temperatureK"]) == (150,0,150,360.1)
        assert second["volumeL"] == 4 and second["internalJ"] == first["internalJ"]

        charge.select_option("10")
        action("charge")
        pulse.select_option("100")
        action("expand")
        pulse.select_option("50")
        handle.press("ArrowRight")
        expect(reading("workOnJ")).to_have_text("-150")
        action("jacket", "cold")
        action("latch")
        pulse.select_option("100")
        action("heat")
        action("heat")
        pulse.select_option("50")
        action("heat")
        expect(status).to_contain_text("dưới 0 K")
        expect(record).to_be_disabled()
        expect(reading("heatJ")).to_have_text("-200")
        third = save(3)
        assert (third["heatJ"],third["workOnJ"],third["deltaUJ"],third["temperatureK"]) == (-200,-150,-350,19.4)

        data = stored()
        with page.expect_download() as exported:
            shell.locator("[data-practice-action=json]").press("Enter")
        assert json.loads(Path(exported.value.path()).read_text(encoding="utf-8")) == data
        with page.expect_download() as exported:
            shell.locator("[data-practice-action=csv]").press("Enter")
        with Path(exported.value.path()).open(encoding="utf-8-sig", newline="") as stream:
            table = list(csv.reader(stream))
        assert "deltaUJ (J)" in table[0] and len(table)==4
        page.reload(wait_until="domcontentloaded")
        expect(rows).to_have_count(3,timeout=22000)
        assert data == stored() and not errors, errors
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
        print(f"PASS firstlaw {width}px: piston drag, paired 150 J paths, 0 K boundary, notebook and exports", flush=True)
    finally:
        context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--width", type=int, choices=(1280,390,320))
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for width in (args.width,) if args.width else (1280,390,320):
                check(browser,args.url,width)
        finally:
            browser.close()
