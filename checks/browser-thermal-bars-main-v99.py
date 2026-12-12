#!/usr/bin/env python3
"""Verify assembled thermal equipment on the primary experiment pages."""

import argparse
import json
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


def check(browser, url, lab, width, touch):
    context = browser.new_context(
        viewport={"width": width, "height": 920}, is_mobile=touch,
        has_touch=touch, accept_downloads=True,
    )
    page = context.new_page()
    cdp = context.new_cdp_session(page) if touch else None
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url.rstrip("/") + "/#lab/" + lab, wait_until="domcontentloaded")
    root = page.locator(f"#main .lab-interactive[data-experiment={lab}]")
    apparatus = root.locator("#practiceApparatus")
    expect(apparatus).to_be_visible(timeout=22000)
    root.locator('[data-practice-view="2d"]').press('Enter')
    expect(root.locator("#labSelect")).to_have_value(lab)
    assert root.locator("[data-practice-entry],a[href*='practice=1']").count() == 0
    status = root.locator("#practiceStatus")
    bench_status = apparatus.locator("[data-tb-status]")
    record = root.locator("[data-practice-action=record]")
    expect(record).to_be_disabled()

    def activate(selector):
        button = root.locator(selector)
        if touch:
            button.evaluate("""control => {
                window.thermalFixtureClick = false;
                control.addEventListener('click', e => {
                    if (e.isTrusted) window.thermalFixtureClick = true;
                }, {once:true});
            }""")
            button.evaluate("(control) => control.scrollIntoView({behavior:'instant',block:'center'})")
            page.wait_for_timeout(125)
            for _ in range(2):
                bounds = button.bounding_box()
                point = {"x": bounds["x"] + bounds["width"] / 2, "y": bounds["y"] + bounds["height"] / 2}
                assert button.evaluate("(control,p) => control.contains(document.elementFromPoint(p.x,p.y))", point)
                cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [point]})
                page.wait_for_timeout(75)
                cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
                page.wait_for_timeout(110)
                if page.evaluate("window.thermalFixtureClick"):
                    break
                # Some CDP taps after scrolling emit touch events without a click.
            assert page.evaluate("window.thermalFixtureClick"), selector
        else:
            button.click()

    def action(name):
        activate(f"[data-tb-action={name}]")

    def install(tool):
        button = apparatus.locator(f"[data-tb-tool={tool}]")
        if touch:
            drag(tool, tool)
        else:
            button.press("Enter")
        expect(button).to_have_attribute("aria-pressed", "true")
        expect(apparatus.locator(f"[data-tb-slot={tool}]")).to_have_attribute("aria-pressed", "true")

    def drag(tool, slot):
        source = apparatus.locator(f"[data-tb-tool={tool}]")
        target = apparatus.locator(f"[data-tb-slot={slot}]")
        source.scroll_into_view_if_needed()
        src, dest = source.bounding_box(), target.bounding_box()
        mid_y = (src["y"] + dest["y"] + (src["height"] + dest["height"]) / 2) / 2
        page.evaluate("(mid) => scrollBy(0, mid - (innerHeight + 92) / 2)", mid_y)
        src, dest = source.bounding_box(), target.bounding_box()
        x = src["x"] + src["width"] / 2
        y = src["y"] + src["height"] / 2
        end_x = dest["x"] + dest["width"] / 2
        end_y = dest["y"] + dest["height"] / 2
        assert min(y, end_y) > 82 and max(y, end_y) < 918, (y, end_y)
        if touch:
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [{"x": x, "y": y}]})
            for index in range(1, 9):
                fraction = index / 8
                point = {"x": x + (end_x - x) * fraction, "y": y + (end_y - y) * fraction}
                cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [point]})
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            page.mouse.move(x, y)
            page.mouse.down()
            page.mouse.move(end_x, end_y, steps=10)
            page.mouse.up()
        page.wait_for_timeout(380)

    def store():
        return page.evaluate("(id) => JSON.parse(localStorage.getItem('quanh-practice-' + id + '-v1'))", lab)

    def sample(count):
        action("sample")
        expect(record).to_be_enabled()
        activate("[data-practice-action=record]")
        expect(root.locator("#practiceRows tr")).to_have_count(count)
        return store()["runs"][0]["readings"][-1]["values"]

    action("power")
    expect(status).to_contain_text("lắp đủ", ignore_case=True)
    if lab == "thermalexpansion":
        drag("thermometer", "gauge")
        expect(status).to_contain_text("đúng cổng")
    drag("bar", "bar")
    expect(apparatus.locator("[data-tb-slot=bar]")).to_have_attribute("aria-pressed", "true")

    if lab == "thermalexpansion":
        for tool in ("jacket", "thermometer", "gauge"):
            install(tool)
        action("power")
        expect(status).to_contain_text("chỉnh đồng hồ")
        action("zero")
        action("power")
        expect(record).to_be_disabled()
        expect(bench_status).to_contain_text("Có thể lấy mẫu", timeout=8000)
        first = sample(1)
        assert (first["temperatureC"], first["extensionMm"]) == (100, .96), first
        target = apparatus.locator("[data-tb-setting=targetC]")
        target.fill("150")
        target.press("Tab")
        expect(record).to_be_disabled()
        expect(bench_status).to_contain_text("Có thể lấy mẫu", timeout=8000)
        second = sample(2)
        assert (second["temperatureC"], second["extensionMm"]) == (150, 1.56), second
    else:
        for tool in ("hotPlate", "coldPlate", "hotProbe", "coldProbe", "heatMeter"):
            install(tool)
        action("power")
        expect(record).to_be_disabled()
        expect(bench_status).to_contain_text("Bấm giờ", timeout=8000)
        action("sample")
        expect(status).to_contain_text("ít nhất 5 giây")
        action("start-window")
        page.wait_for_function("Number(document.querySelector('[data-tb-clock]').textContent.split(' ')[0]) >= 10")
        first = sample(1)
        assert first["powerW"] == 12.8
        assert abs(first["energyJ"] - 12.8 * first["timeS"]) < .051
        target = apparatus.locator("[data-tb-setting=hotC]")
        target.fill("120")
        target.press("Tab")
        expect(record).to_be_disabled()
        expect(bench_status).to_contain_text("Bấm giờ", timeout=8000)
        action("start-window")
        page.wait_for_function("Number(document.querySelector('[data-tb-clock]').textContent.split(' ')[0]) >= 10")
        second = sample(2)
        assert second["hotC"] == 120 and second["powerW"] == 16
        assert abs(second["energyJ"] - 16 * second["timeS"]) < .051

    previous = store()
    page.reload(wait_until="domcontentloaded")
    expect(root.locator("#practiceRows tr")).to_have_count(2, timeout=22000)
    assert store() == previous and not errors, errors
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    with page.expect_download() as exported:
        activate("[data-practice-action=json]")
    assert json.loads(Path(exported.value.path()).read_text(encoding="utf-8")) == previous
    with page.expect_download() as exported:
        activate("[data-practice-action=csv]")
    assert lab in Path(exported.value.path()).read_text(encoding="utf-8-sig")
    context.close()
    print(f"PASS {lab} {width}px {'CDP touch' if touch else 'mouse and keyboard'}: "
          f"{first} then {second}, invalid setup, reload, JSON/CSV", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for current_lab in ("thermalexpansion", "heattransfer"):
                for width, simulated_touch in ((1120, False), (390, True), (320, True)):
                    check(browser, args.url, current_lab, width, simulated_touch)
        finally:
            browser.close()
