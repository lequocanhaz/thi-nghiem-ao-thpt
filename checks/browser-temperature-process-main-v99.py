#!/usr/bin/env python3
"""Manipulate the phase-change and cooling apparatus on the original lab routes."""

import argparse
import json
import math
from pathlib import Path

from playwright.sync_api import expect, sync_playwright


def midpoint(box):
    return {"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2}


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
    bench = root.locator(".temperature-process")
    expect(bench).to_be_visible(timeout=22000)
    root.locator('[data-practice-view="2d"]').press('Enter')
    expect(root.locator("#labSelect")).to_have_value(lab)
    assert root.locator("[data-practice-entry],a[href*='practice=1']").count() == 0
    status = root.locator("#practiceStatus")
    record = root.locator("[data-practice-action=record]")
    expect(record).to_be_disabled()

    def activate(selector):
        button = root.locator(selector)
        if not touch:
            button.click()
            return
        button.evaluate("""control => {
            window.tpFixtureClick = false;
            control.addEventListener('click', event => {
                if (event.isTrusted) window.tpFixtureClick = true;
            }, {once:true});
            control.scrollIntoView({behavior:'instant',block:'center'});
        }""")
        page.wait_for_timeout(125)
        for _ in range(2):
            point = midpoint(button.bounding_box())
            assert button.evaluate("(control,p) => control.contains(document.elementFromPoint(p.x,p.y))", point)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [point]})
            page.wait_for_timeout(75)
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            page.wait_for_timeout(110)
            if page.evaluate("window.tpFixtureClick"):
                break
            # Some CDP taps after scrolling emit touch events without a click.
        assert page.evaluate("window.tpFixtureClick"), selector

    def action(name):
        activate(f"[data-tp-action={name}]")

    def drag(source_selector, target_selector):
        source = bench.locator(source_selector)
        target = bench.locator(target_selector)
        source.scroll_into_view_if_needed()
        a, b = midpoint(source.bounding_box()), midpoint(target.bounding_box())
        page.evaluate("(mid) => scrollBy(0, mid - (innerHeight + 92) / 2)", (a["y"] + b["y"]) / 2)
        a, b = midpoint(source.bounding_box()), midpoint(target.bounding_box())
        assert min(a["y"], b["y"]) > 82 and max(a["y"], b["y"]) < 918, (a, b)
        if touch:
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [a]})
            for index in range(1, 9):
                fraction = index / 8
                point = {axis: a[axis] + fraction * (b[axis] - a[axis]) for axis in ("x", "y")}
                cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [point]})
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            page.mouse.move(a["x"], a["y"])
            page.mouse.down()
            page.mouse.move(b["x"], b["y"], steps=10)
            page.mouse.up()
        page.wait_for_timeout(380)

    def fit(tool):
        tool_selector = f"[data-tp-tool={tool}]"
        slot_selector = f"[data-tp-slot={tool}]"
        if touch or tool == "vessel":
            drag(tool_selector, slot_selector)
        else:
            bench.locator(tool_selector).press("Enter")
        expect(bench.locator(slot_selector)).to_have_attribute("aria-pressed", "true")

    def store():
        return page.evaluate("(id) => JSON.parse(localStorage.getItem('quanh-practice-' + id + '-v1'))", lab)

    def sample(count):
        action("sample")
        expect(record).to_be_enabled()
        activate("[data-practice-action=record]")
        expect(root.locator("#practiceRows tr")).to_have_count(count)
        return [reading for run in store()["runs"] for reading in run["readings"]][-1]["values"]

    def advance(steps):
        for _ in range(steps):
            activate("[data-tp-action=advance][data-tp-step=coarse]")
        expect(record).to_be_disabled()

    def setting(key, number):
        control = bench.locator(f"[data-tp-setting={key}]")
        control.fill(number)
        control.press("Tab")
        expect(control).to_have_value(number)

    ice = lab == "phasechange"
    action("start")
    expect(status).to_contain_text("Lắp cốc")
    fit("vessel")
    action("sample")
    expect(status).to_contain_text("Lắp cốc")
    for tool in ("sample", "lid", "heater" if ice else "ambientBath"):
        fit(tool)

    prediction = "Nhiệt độ giữ ở 0 °C khi đá tan." if ice else "Chênh lệch sẽ giảm theo hàm mũ."
    root.get_by_text("Ghi dự đoán", exact=True).press("Enter")
    root.locator("#practicePrediction").fill(prediction)
    if ice:
        setting("massG", "0.02")
        setting("powerW", "500")
        action("start")
    else:
        drag("[data-tp-transfer]", "[data-tp-action=start]")
    expect(bench).to_have_attribute("data-active", "true")
    expect(bench.locator("[data-tp-time]")).to_have_text("0 s")

    action("sample")
    expect(status).to_contain_text("ngoài cốc")
    expect(record).to_be_disabled()
    drag("[data-tp-tool=probe]", "[data-tp-probe-slot=wall]")
    expect(bench.locator("[data-tp-probe-slot=wall]")).to_have_attribute("aria-pressed", "true")
    action("sample")
    expect(status).to_contain_text("chạm thành cốc")
    expect(record).to_be_disabled()
    expect(bench.locator("[data-tp-temperature]")).to_have_text("—")
    drag("[data-tp-tool=probe]", "[data-tp-probe-slot=sample]")
    expect(bench.locator("[data-tp-probe-slot=sample]")).to_have_attribute("aria-pressed", "true")

    first = sample(1)
    assert (first["timeS"], first["temperatureC"]) == (0, -10 if ice else 80), first
    advance(1 if ice else 2)
    second = sample(2)
    advance(2)
    third = sample(3)
    if ice:
        assert (second["timeS"], second["temperatureC"], second["energyJ"], second["meltedPercent"]) == (5, 0, 2500, 31.1), second
        assert (third["timeS"], third["temperatureC"], third["energyJ"], third["meltedPercent"]) == (15, 4.78, 7500, 100), third
    else:
        for result, time in ((second, 2), (third, 4)):
            expected_difference = 55 * math.exp(-.1 * time)
            assert result["timeS"] == time and result["ratePerS"] == .1 and result["roomC"] == 25, result
            assert abs(result["temperatureC"] - (25 + expected_difference)) < .0051, result
            assert abs(result["differenceC"] - expected_difference) < .0051, result

    conclusion = "Đã đọc và so sánh ba nhiệt độ."
    root.get_by_text("Phân tích và kết luận", exact=True).press("Enter")
    root.locator("#practiceConclusion").fill(conclusion)
    root.locator("#practiceConclusion").press("Tab")
    page.wait_for_function("""([id, conclusion]) => {
        const session = JSON.parse(localStorage.getItem('quanh-practice-' + id + '-v1'));
        return session.runs[0].notes.conclusion === conclusion;
    }""", arg=[lab, conclusion])
    previous = store()
    page.reload(wait_until="domcontentloaded")
    expect(root.locator("#practiceRows tr")).to_have_count(3, timeout=22000)
    expect(root.locator("#practicePrediction")).to_have_value(prediction)
    expect(root.locator("#practiceConclusion")).to_have_value(conclusion)
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1")
    assert store() == previous and not errors, errors
    with page.expect_download() as exported:
        activate("[data-practice-action=json]")
    assert json.loads(Path(exported.value.path()).read_text(encoding="utf-8")) == previous
    with page.expect_download() as exported:
        activate("[data-practice-action=csv]")
    csv = Path(exported.value.path()).read_text(encoding="utf-8-sig")
    assert "temperatureC (°C)" in csv and lab in csv, csv
    context.close()
    print(f"PASS {lab} {width}px {'CDP touch' if touch else 'mouse and keyboard'}: "
          f"{first} then {second} then {third}; rejected outside/wall probe; notebook and downloads", flush=True)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--lab", choices=("phasechange", "newton_cooling"))
    parser.add_argument("--width", type=int, choices=(1120, 390, 320))
    args = parser.parse_args()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chromium)
        try:
            for experiment in (args.lab,) if args.lab else ("phasechange", "newton_cooling"):
                for width in (args.width,) if args.width else (1120, 390, 320):
                    check(browser, args.url, experiment, width, width < 1120)
        finally:
            browser.close()
