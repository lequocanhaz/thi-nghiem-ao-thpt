#!/usr/bin/env python3
"""Check the normal experiment page and measure Ohm's law in its primary 3D workspace."""

import argparse
import re
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright


LEGACY_ENTRY = re.compile(r"^(Thực hành trực tiếp|Hands-on practice)$", re.IGNORECASE)
CORRECT_WIRING = {
    "source": "ammeterP",
    "ammeter": "resistorP",
    "return": "sourceN",
    "voltageP": "resistorP",
    "voltageN": "resistorN",
}


def assert_main_experiment(page, lab_id, title):
    main = page.locator("main#main")
    shell = main.locator(f".lab.lab-interactive[data-experiment='{lab_id}']")
    expect(shell).to_be_visible(timeout=24000)
    expect(main.locator(".lab")).to_have_count(1)
    expect(main.locator("h1")).to_have_count(1)
    expect(shell.locator(".lab-heading #lessonTitle")).to_contain_text(title)
    body = shell.locator("#interactiveLabBody")
    apparatus = body.locator("#practiceApparatus")
    expect(apparatus).to_be_visible()
    expect(body.locator(".practice-workspace .practice-side #practiceReadout")).to_be_visible()
    expect(body.locator("#practiceNotebook")).to_be_attached()
    assert body.evaluate("""body => {
        const apparatus = body.querySelector('#practiceApparatus');
        const notebook = body.querySelector('#practiceNotebook');
        return Boolean(apparatus.compareDocumentPosition(notebook) & Node.DOCUMENT_POSITION_FOLLOWING);
    }"""), "The apparatus must precede the notebook on the experiment page"
    assert apparatus.evaluate("""apparatus => {
        const visual = apparatus.closest('.lab').querySelector('#visual');
        return !visual || visual.contains(apparatus) || apparatus.contains(visual);
    }"""), "The page must show a single workspace for the apparatus"
    if page.viewport_size["width"] < 600:
        sections = body.locator(".lab-section-nav")
        expect(sections).to_be_visible()
        assert sections.evaluate("""nav => {
            const apparatus = nav.parentElement.querySelector('#practiceApparatus');
            return getComputedStyle(nav).position !== 'fixed' &&
                nav.getBoundingClientRect().bottom <= apparatus.getBoundingClientRect().top + 1;
        }"""), "The section controls must not cover the apparatus at narrow widths"
    expect(main.locator("[data-practice-entry], a[href*='practice=1'], a[href*='view=model']")).to_have_count(0)
    for role in ("link", "button", "heading"):
        expect(main.get_by_role(role, name=LEGACY_ENTRY)).to_have_count(0)
    assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth + 1")
    return shell, apparatus


def ohm_3d_measurement(page, context, apparatus, touch, screenshot=None):
    canvas = apparatus.locator("[data-practice-canvas]")
    expect(canvas).to_be_visible(timeout=24000)
    expect(apparatus.locator("[data-practice-view='3d']")).to_have_attribute("aria-pressed", "true")
    assert canvas.evaluate("canvas => !!canvas.getContext('webgl2')")
    record = page.locator("[data-practice-action='record']")
    expect(record).to_be_disabled()
    cdp = context.new_cdp_session(page) if touch else None

    def position(instrument):
        point = canvas.evaluate("""async (canvas, instrument) => {
            const resource = performance.getEntriesByType('resource')
                .find(entry => new URL(entry.name).pathname.endsWith('/l3/practice-three.js'));
            const {projectPracticeInstrument} = await import(resource.name);
            const point = projectPracticeInstrument(canvas, instrument);
            return point && {x: point.x, y: point.y};
        }""", instrument)
        assert point is not None, instrument
        return point

    def drag(lead, terminal):
        canvas.scroll_into_view_if_needed()
        start = position(f"lead:{lead}")
        end = position(f"socket:{terminal}")
        if cdp:
            cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [start]})
            for step in range(1, 9):
                point = {key: start[key] + (end[key] - start[key]) * step / 8 for key in ("x", "y")}
                cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [point]})
            cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            page.mouse.move(start["x"], start["y"])
            page.mouse.down()
            page.mouse.move(end["x"], end["y"], steps=10)
            page.mouse.up()

    def flip():
        canvas.scroll_into_view_if_needed()
        point = position("switch")
        pointer = page.touchscreen.tap if touch else page.mouse.click
        pointer(point["x"], point["y"])

    try:
        flip()
        expect(page.locator(".ohm-circuit-status")).to_contain_text("Chưa có vòng kín")
        expect(record).to_be_disabled()
        flip()
        drag("source", "sourceN")
        flip()
        expect(page.locator(".ohm-circuit-status")).to_have_attribute("data-level", "danger")
        expect(record).to_be_disabled()
        flip()
        for lead, terminal in CORRECT_WIRING.items():
            drag(lead, terminal)
        flip()
        expect(record).to_be_enabled()
        record.click()
        expect(page.locator("#practiceRows tr")).to_have_count(1)
        flip()
        voltage = apparatus.locator("[data-ohm-setting='supplyV']")
        voltage.fill("9")
        voltage.press("Tab")
        flip()
        expect(record).to_be_enabled()
        record.click()
        expect(page.locator("#practiceRows tr")).to_have_count(2)
        values = page.evaluate("""() => JSON.parse(localStorage.getItem('quanh-practice-ohm-v1'))
            .runs[0].readings.map(reading => reading.values)""")
        assert values == [
            {"voltage": 6, "current": 0.6, "resistance": 10},
            {"voltage": 9, "current": 0.9, "resistance": 10},
        ], values
        if screenshot:
            apparatus.locator(".practice-three-stage").screenshot(path=screenshot)
    finally:
        if cdp:
            cdp.detach()


def choose_locale(page, locale):
    option = page.locator(f"#quanhLanguage [data-locale='{locale}']")
    if not option.is_visible():
        page.locator("#headerUtilities > summary").click()
    option.click()


def check(browser, base_url, width, touch, screenshots=None):
    context = browser.new_context(
        viewport={"width": width, "height": 900}, locale="vi-VN", has_touch=touch, is_mobile=touch
    )
    try:
        page = context.new_page()
        page_errors, asset_errors = [], []
        host = urlsplit(base_url).netloc
        page.on("pageerror", lambda error: page_errors.append(str(error)))

        def inspect_response(response):
            url = urlsplit(response.url)
            if url.netloc == host and response.status >= 400 and response.request.resource_type in {"script", "stylesheet"}:
                asset_errors.append((response.status, url.path))

        page.on("response", inspect_response)
        page.goto(f"{base_url}#library", wait_until="domcontentloaded")
        search = page.locator("#search")
        for query in ("cân xoắn", "can xoan"):
            search.fill(query)
            expect(page.locator("#cards a[href='#lab/gravitational_force']")).to_have_count(1)
        result = page.locator("#cards a[href='#lab/ohm']")
        for query in ("định luật ohm", "dinh luat ohm", "ampe ke", "ohm"):
            search.fill(query)
            expect(result).to_have_count(1)
        expect(result).to_have_count(1)
        (result.tap if touch else result.click)()
        canonical_url = f"{base_url}?q=ohm#lab/ohm"
        expect(page).to_have_url(canonical_url)
        shell, apparatus = assert_main_experiment(page, "ohm", "Định luật Ohm")
        favorite = shell.locator("[data-favorite='ohm']")
        expect(favorite).to_have_attribute("aria-pressed", "false")
        favorite.click()
        expect(favorite).to_have_attribute("aria-pressed", "true")
        screenshot = screenshots / f"ohm-wired-{width}.png" if screenshots else None
        ohm_3d_measurement(page, context, apparatus, touch, screenshot)
        session = page.evaluate("localStorage.getItem('quanh-practice-ohm-v1')")
        apparatus.locator("[data-practice-view='2d']").click()
        expect(apparatus.locator("[data-practice-view='2d']")).to_have_attribute("aria-pressed", "true")
        expect(shell.locator("#practiceRows tr")).to_have_count(2)
        expect(shell.locator("[data-practice-action='record']")).to_be_enabled()
        apparatus.locator("[data-practice-view='3d']").click()
        expect(apparatus.locator("[data-practice-canvas]")).to_be_visible(timeout=24000)
        assert page.evaluate("localStorage.getItem('quanh-practice-ohm-v1')") == session

        shell.locator("[data-practice-jump='practiceNotebook']").click()
        expect(shell.locator("#practiceNotebook")).to_be_focused()
        notes = shell.locator("#practiceAnalysis")
        notes.locator("xpath=..").locator("summary").click()
        annotation = "6 V cho dòng điện 0,6 A."
        notes.fill(annotation)
        page.wait_for_function("""annotation => JSON.parse(localStorage.getItem('quanh-practice-ohm-v1'))
            .runs[0].notes.analysis === annotation""", arg=annotation)
        if not touch:
            choose_locale(page, "en-US")
            expect(shell).to_have_attribute("lang", "en")
            expect(shell.locator(".lab-heading #lessonTitle")).to_contain_text("Ohm")
            expect(shell.locator("[data-practice-action='record']")).to_have_text("Record reading")
            expect(notes).to_have_value(annotation)
            expect(page.locator("#practiceRows tr")).to_have_count(2)
            expect(page).to_have_url(canonical_url)
            choose_locale(page, "vi-VN")
            expect(shell.locator(".lab-heading #lessonTitle")).to_contain_text("Định luật Ohm")

        page.reload(wait_until="domcontentloaded")
        shell, _ = assert_main_experiment(page, "ohm", "Định luật Ohm")
        expect(shell.locator("[data-favorite='ohm']")).to_have_attribute("aria-pressed", "true")
        expect(shell.locator("#practiceAnalysis")).to_have_value(annotation)
        expect(page.locator("#practiceRows tr")).to_have_count(2)
        shell.locator("#labSelect").select_option("calorimetry")
        expect(page).to_have_url(re.compile(r"#lab/calorimetry$"))
        _, calorimeter = assert_main_experiment(page, "calorimetry", "Cân bằng nhiệt")
        expect(calorimeter.locator('[data-practice-canvas]')).to_be_visible(timeout=24000)
        for source in ('cool','warm'):
            calorimeter.locator(f"[data-calorimetry-action='pour'][data-source='{source}']").press('Enter')
        assert page.evaluate("""() => {
            const run=JSON.parse(localStorage.getItem('quanh-practice-calorimetry-v1')).runs[0];
            return run.state.coolPoured && run.state.warmPoured;
        }""")
        page.goto(f"{canonical_url}?practice=1", wait_until="domcontentloaded")
        expect(page).to_have_url(canonical_url)
        assert_main_experiment(page, "ohm", "Định luật Ohm")
        expect(page.locator("#practiceRows tr")).to_have_count(2)
        assert not page_errors, page_errors
        assert not asset_errors, asset_errors
        input_kind = "emulated touch" if touch else "mouse and bilingual UI"
        print(f"PASS {width}px {input_kind}: search, primary lab, 3D wiring, notebook, favorites, switcher and old link", flush=True)
    finally:
        context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    index = f"{args.url.rstrip('/')}/index.html"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=args.chromium, headless=True, args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
        )
        try:
            for width, touch in ((1440, False), (390, True), (320, True)):
                check(browser, index, width, touch, args.screenshots)
        finally:
            browser.close()
