#!/usr/bin/env python3
"""Browser smoke/interaction check for the Hooke law bench.

This intentionally exercises the public interaction surface instead of relying
on the implementation of the 3D picking layer.  The mobile widths use
Playwright's touch emulation.  They are responsive-browser checks, not tests on
physical phones or Safari.
"""
import argparse
import csv
import json
import sys
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def check(browser, base, width, height, output):
    touch = width <= 390
    context = browser.new_context(
        viewport={"width": width, "height": height},
        is_mobile=touch,
        has_touch=touch,
        locale="vi-VN",
        accept_downloads=True,
        reduced_motion="reduce",
    )
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    try:
        page.goto(base.rstrip("/") + "/index.html#lab/hooke", wait_until="commit", timeout=60000)
        shell = page.locator('#main > .lab-interactive[data-experiment="hooke"]')
        canvas = shell.locator("[data-practice-canvas]")
        expect(canvas).to_be_visible(timeout=60000)
        expect(shell.locator("[data-hooke-install]")).to_be_visible()
        assert page.evaluate("document.documentElement.scrollWidth") <= width + 1
        assert shell.locator('[data-hooke-panel-weight="50"]:visible').count() == 1
        assert shell.locator('[data-hooke-spatial-weight="50"]:visible').count() == 1

        # A load cannot be recorded before the rig is assembled.
        record = shell.locator('[data-practice-action="record"]')
        expect(record).to_be_disabled()
        shell.locator('[data-hooke-panel-weight="50"]:visible').click()
        expect(shell.locator("[data-hooke-status]")).to_contain_text("Lắp lò xo")

        shell.locator("[data-hooke-install]").click()
        expect(shell.locator("[data-hooke-status]")).to_contain_text("Căn vạch 0")
        shell.locator("[data-hooke-zero-reset]").click()
        expect(shell.locator("[data-hooke-status]")).to_contain_text("Treo ít nhất")

        # The panel shortcut performs the same hang action as choosing a 3D
        # puck and tapping the hanger.
        shell.locator('[data-hooke-panel-weight="50"]:visible').click()
        expect(shell.locator("[data-hooke-status]")).to_contain_text("cân bằng")
        expect(record).to_be_enabled(timeout=10000)
        assert shell.locator("[data-hooke-reading]").inner_text().strip() != "—"

        record.click()
        expect(shell.locator("#practiceRows tr")).to_have_count(1)
        saved = page.evaluate("JSON.parse(localStorage.getItem('quanh-practice-hooke-v1'))")
        values = saved["runs"][0]["readings"][0]["values"]
        assert values["addedMassKg"] == 0.05, values
        assert values["forceN"] == 0.4905, values
        assert values["extensionM"] == 0.02, values

        with page.expect_download() as download:
            shell.locator('[data-practice-action="json"]').click()
        assert json.loads(Path(download.value.path()).read_text(encoding="utf-8")) == saved
        with page.expect_download() as download:
            shell.locator('[data-practice-action="csv"]').click()
        with Path(download.value.path()).open(encoding="utf-8-sig", newline="") as stream:
            rows = list(csv.reader(stream))
        assert rows and rows[0][0] == "lab_id" and rows[1][0] == "hooke"

        page.reload(wait_until="commit", timeout=60000)
        expect(shell.locator("#practiceRows tr")).to_have_count(1, timeout=60000)
        assert page.evaluate("document.documentElement.scrollWidth") <= width + 1
        assert not errors, errors
        if output:
            output.mkdir(parents=True, exist_ok=True)
            page.screenshot(path=output / f"hooke-{width}.png", full_page=True)
        print(f"PASS hooke {width}px: assembly, zero, load, reading, localStorage, CSV/JSON and reload", flush=True)
    finally:
        context.close()


def main():
    sys.stdout.reconfigure(encoding="utf-8")
    parser = argparse.ArgumentParser()
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--screenshots", type=Path)
    parser.add_argument("--uhd", action="store_true", help="also capture a 3840x2160 browser frame")
    parser.add_argument("--width", type=int, choices=[320, 390, 1366, 3840])
    args = parser.parse_args()
    widths = [(1366, 900), (390, 920), (320, 920)]
    if args.width:
        widths = [(args.width, 2160 if args.width == 3840 else (920 if args.width <= 390 else 900))]
    if args.uhd:
        widths.append((3840, 2160))
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=args.chromium,
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        try:
            for width, height in widths:
                check(browser, args.url, width, height, args.screenshots)
        finally:
            browser.close()


if __name__ == "__main__":
    main()
