#!/usr/bin/env python3
"""Browser QA for the five v194 precision/measurement benches.

This test intentionally uses public controls and projected 3D instrument
targets. It is safe to run against a local static server and keeps each lab's
session isolated by browser context.
"""
import argparse
import csv
import io
import json
import math
import os
import struct
import sys
import traceback
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

LABS = ["laser_time", "spectrometer", "rutherford", "surface_tension", "reynolds"]
PARTS = {lab: [] for lab in LABS}
PARTS.update({
    "laser_time": ["source", "mirror", "scope"],
    "spectrometer": ["lamp", "spectrometer", "fibre"],
    "rutherford": ["source", "foil", "detector"],
    "surface_tension": ["gauge", "ring", "dish"],
    "reynolds": ["pipe", "dye", "cylinder"],
})
SEARCH = {
    "laser_time": "tốc độ ánh sáng",
    "spectrometer": "quang phổ hydrogen",
    "rutherford": "Rutherford alpha",
    "surface_tension": "sức căng bề mặt",
    "reynolds": "Reynolds dòng chảy",
}
STUDY_HEADINGS = ("Mục tiêu học tập", "Learning objective")
ENGLISH_SEARCH = {
    "laser_time": "time of flight",
    "spectrometer": "emission spectrum",
    "rutherford": "gold foil",
    "surface_tension": "surface tension",
    "reynolds": "laminar turbulent",
}


class Bench:
    def __init__(self, browser, args, lab, width):
        self.args, self.lab, self.width = args, lab, width
        self.touch = width <= 600
        locale = "en-US" if args.english else "vi-VN"
        height = 1080 if args.covers else 844 if self.touch else 900
        self.ctx = browser.new_context(
            viewport={"width": width, "height": height},
            device_scale_factor=2 if args.covers else 1,
            has_touch=self.touch, locale=locale, accept_downloads=True,
            reduced_motion="reduce" if args.covers or args.reduced else "no-preference",
        )
        self.page = self.ctx.new_page()
        self.cdp = self.ctx.new_cdp_session(self.page) if self.touch else None
        self.page.set_default_timeout(16000)
        self.errors = []
        self.page.on("pageerror", lambda e: self.errors.append(str(e)))
        self.page.on("console", lambda m: self.errors.append(m.text[:300])
                     if "Could not open the experiment" in m.text else None)
        self.page.add_init_script(
            "localStorage.setItem('quanh.locale.v1', %r);" % locale
        )
        self.log = []
        self.key = f"quanh-practice-{lab}-v1"

    def q(self, css):
        return self.page.locator(css)

    @property
    def canvas(self):
        return self.q("[data-practice-canvas]")

    @property
    def record_button(self):
        return self.q('[data-practice-action="record"]')

    def wait_idle(self):
        expect(self.canvas).to_have_attribute("data-bench-busy", "false", timeout=25000)

    def project(self, target):
        point = self.canvas.evaluate("""
          async (canvas, id) => {
            const r = performance.getEntriesByType('resource').find(item =>
              new URL(item.name).pathname.endsWith('/l3/practice-three.js'));
            if (!r) return null;
            const mod = await import(r.name);
            if (!mod.practiceInstrumentIds(canvas).includes(id)) return null;
            const p = mod.projectPracticeInstrument(canvas, id);
            return p && {x:p.x, y:p.y, world:p.world.toArray()};
          }
        """, target)
        assert point, f"Missing 3D target {target}"
        return point

    def tap_target(self, target):
        self.log.append("tap:" + target)
        self.canvas.scroll_into_view_if_needed()
        p = self.project(target)
        if self.touch:
            self.page.touchscreen.tap(p["x"], p["y"])
        else:
            self.page.mouse.click(p["x"], p["y"])
        self.wait_idle()

    def drag_target(self, source, target):
        self.log.append(f"drag:{source} → {target}")
        self.canvas.evaluate("(canvas) => canvas.scrollIntoView({block:'center',behavior:'instant'})")
        a = self.project(source)
        b = self.project(target) if isinstance(target, str) else {
            "x": a["x"] + target[0], "y": a["y"] + target[1],
        }
        origin = {key: a[key] for key in ("x", "y")}
        if self.cdp:
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [origin]})
        else:
            self.page.mouse.move(a["x"], a["y"])
            self.page.mouse.down()
        try:
            for i in range(1, 9):
                point = {key: a[key] + (b[key] - a[key]) * i / 8 for key in ("x", "y")}
                if self.cdp:
                    self.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [point]})
                else:
                    self.page.mouse.move(point["x"], point["y"])
                if i == 4:
                    expect(self.canvas).to_have_attribute("data-bench-busy", "true")
                    expect(self.record_button).to_be_disabled()
        finally:
            if self.cdp:
                self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
            else:
                self.page.mouse.up()
        self.wait_idle()

    def field(self, key, value):
        node = self.q(f'[data-field="{key}"]')
        if not node.is_visible():
            node.locator("xpath=ancestor::details[1]/summary").click()
        expect(node).to_be_visible()
        if node.evaluate("el => el.tagName") == "SELECT":
            node.select_option(str(value))
        else:
            node.fill(str(value))
            node.press("Tab")
        self.wait_idle()

    def op(self, name):
        self.log.append("op:" + name)
        button = self.q(f'[data-op="{name}"]')
        expect(button).to_be_visible()
        button.tap() if self.touch else button.click()
        if name != "start":
            self.wait_idle()

    def setup(self):
        self.page.goto(self.args.base.rstrip("/") + "/index.html#lab/" + self.lab,
                       wait_until="domcontentloaded", timeout=60000)
        self.ready()

    def ready(self):
        expect(self.q(f'[data-tabletop="{self.lab}"]')).to_be_visible(timeout=60000)
        expect(self.q('[data-practice-shown="3d"]')).to_be_visible(timeout=60000)
        expect(self.canvas).to_be_visible(timeout=60000)
        self.wait_idle()
        size = self.page.evaluate("() => [document.documentElement.scrollWidth, innerWidth]")
        assert size[0] <= size[1] + 1, size
        assert self.q("[data-practice-canvas]").count() == 1

    def fit_parts(self):
        for index, part in enumerate(PARTS[self.lab]):
            if index == 0 and self.args.keyboard:
                self.canvas.press("Enter")
                self.wait_idle()
            elif index == 0 and not (self.args.quick or self.args.covers):
                self.drag_target("part-" + part, "dock-" + part)
            else:
                self.tap_target("part-" + part)
            expect(self.q(f'[data-part="{part}"]')).to_have_attribute("aria-pressed", "true")
        if self.args.keyboard:
            slider = self.q('[data-slide]:enabled').first
            if slider.count():
                original = slider.input_value()
                slider.press("ArrowRight")
                self.wait_idle()
                assert slider.input_value() != original
                slider.press("ArrowLeft")
                self.wait_idle()
                assert slider.input_value() == original

    def _phase(self, value):
        self.page.wait_for_function(
            """([key, value]) => JSON.parse(localStorage.getItem(key))
              ?.runs.at(-1).state.phase === value""",
            arg=[self.key, value], timeout=35000)

    def _start_read(self):
        self._acquire()
        self.op("read")

    def _acquire(self):
        self.op("start")
        self._phase("running")
        expect(self.record_button).to_be_disabled()
        if self.args.challenge:
            pause = self.q("[data-practice-pause]")
            pause.click()
            expect(pause).to_have_attribute("aria-pressed", "true")
            self._phase("running")
            pause.click()
            expect(pause).to_have_attribute("aria-pressed", "false")
        self._phase("complete")
        expect(self.record_button).to_be_disabled()

    def saved(self):
        return self.page.evaluate("key => JSON.parse(localStorage.getItem(key))", self.key)

    def _record(self, attempt):
        expect(self.record_button).to_be_enabled()
        self.record_button.click()
        expect(self.q("#practiceRows tr")).to_have_count(attempt)
        expect(self.canvas).to_have_attribute("data-bench-count", str(attempt))
        row = self.saved()["runs"][-1]["readings"][-1]
        state, values = row["state"], row["values"]
        if self.lab == "laser_time":
            distance = 150 if attempt == 1 else 180
            def ticks(cm):
                return round(100 * (1.50 + .02 * cm * 1.00027 * 1e9 / 299792458))
            dt = (ticks(distance) - ticks(30)) / 100
            assert values["delayNs"] == dt and values["distanceCm"] == distance, row
            assert values["speedKmS"] == round(2 * (distance - 30) / 100 * 1e6 / dt), row
        elif self.lab == "spectrometer":
            wavelength = 656 if attempt == 1 else 486
            assert values["wavelengthNm"] == wavelength, row
            assert math.isclose(values["energyEv"], 1239.841984 / wavelength, abs_tol=.000501), row
        elif self.lab == "rutherford":
            assert values["angleDeg"] == (60 if attempt == 1 else 90), row
            assert values["material"] == (13 if self.args.challenge and attempt == 2 else 79), row
            assert isinstance(values["count"], int) and values["count"] >= 0, row
            assert math.isclose(values["rate"], values["count"] / state["countTime"], abs_tol=.00501), row
        elif self.lab == "surface_tension":
            diameter = 40 if attempt == 1 or self.args.challenge else 30
            assert values["diameterMm"] == diameter, row
            gamma = values["forceMn"] / (2 * math.pi * diameter / 1000)
            assert math.isclose(values["gammaMnM"], gamma, abs_tol=.00501), row
            if self.args.challenge:
                assert values["liquid"] == attempt and values["temperatureC"] == 20, row
                t = 1 - 293.15 / 647.096
                tension = 235.8 * t**1.256 * (1 - .625 * t) if attempt == 1 else 22.39
                assert values["forceMn"] == round(tension * 2 * math.pi * diameter / 1000, 2), row
        else:
            expected_flow = (20, 40, 10)[attempt-1]
            assert values["volumeMl"] == expected_flow * 5, row
            flow = values["volumeMl"] / state["collectTime"] * 1e-6
            reynolds = 4 * flow / (math.pi * state["diameterMm"] / 1000 * 1.004e-6)
            assert math.isclose(values["re"], reynolds, abs_tol=.5), row
            assert values["regime"] == (2, 3, 1)[attempt-1], row
        return values

    def _stop_trial(self):
        self.op("start")
        self._phase("running")
        expect(self.record_button).to_be_disabled()
        button = self.q('[data-op="start"]')
        button.tap() if self.touch else button.click()
        self.wait_idle()
        self._phase("idle")
        expect(self.record_button).to_be_disabled()

    def _extras(self, before):
        loop = self.q("[data-practice-loop]")
        loop.click()
        expect(loop).to_have_attribute("data-replay-status", "preview", timeout=20000)
        expect(self.record_button).to_be_disabled()
        assert self.saved() == before
        loop.click()
        expect(loop).to_have_attribute("data-replay-status", "off")
        assert self.saved() == before

    def _lesson_and_graph(self):
        study = self.q("#practiceStudy")
        study.locator("summary").click()
        content = study.locator(".practice-study-content")
        expect(content.get_by_role("heading", name=STUDY_HEADINGS[int(self.args.english)])).to_be_visible()
        expect(content.locator(".math-formula math").first).to_be_attached()
        graph = self.q("#practiceGraph")
        graph.locator("summary").click()
        expect(graph.locator("#practicePlot svg")).to_be_visible()
        expect(graph.locator("#practicePlot svg circle")).to_have_count(3 if self.lab == "reynolds" else 2)

    def _state(self):
        return self.saved()["runs"][-1]["state"]

    def _bench_acquire(self, start):
        self.tap_target(start)
        self._phase("running")
        expect(self.record_button).to_be_disabled()
        self._phase("complete")
        expect(self.record_button).to_be_disabled()

    def hands_on(self):
        self.fit_parts()
        step = min(52, max(24, self.canvas.bounding_box()["width"] * .07))
        if self.lab == "laser_time":
            self.tap_target("lead-red")
            self.tap_target("lead-black")
            self.tap_target("reference")
            assert self._state()["refCm"] == 30
            self.tap_target("slider")
            before = self._state()["distanceCm"]
            assert before == 150
            self.drag_target("slider", (step, 0))
            assert self._state()["distanceCm"] > before, self._state()
            self._bench_acquire("pulse")
            self.tap_target("peak")
            self.tap_target("read")
        elif self.lab == "spectrometer":
            self.tap_target("dark")
            assert self._state()["dark"] is True
            self.tap_target("power")
            assert self._state()["powered"] is True
            self._bench_acquire("scan")
            self.tap_target("next")
            wavelength = self._state()["wavelengthNm"]
            assert wavelength == 656, self._state()
            self.drag_target("wavelength", (-step, 0))
            assert self._state()["wavelengthNm"] < wavelength, self._state()
            self.tap_target("next")
            self.tap_target("read")
        elif self.lab == "rutherford":
            before = self._state()["angleDeg"]
            first = self.project("angle")["world"]
            self.drag_target("angle", (-step, -step * .25))
            after = self._state()["angleDeg"]
            self.page.evaluate("() => new Promise(resolve => requestAnimationFrame(resolve))")
            last = self.project("angle")["world"]
            assert before < after <= 150, (before, after)
            assert last[0] < first[0] - .02, (first, last)
            assert math.dist(first, last) > .05, (first, last)
            assert math.isclose(last[2], first[2], abs_tol=.05), (first, last)
            self.tap_target("lid-switch")
            assert self._state()["lid"] is True
            self._bench_acquire("count")
            self.tap_target("read")
        elif self.lab == "surface_tension":
            self.tap_target("tare")
            assert self._state()["tare"] is True
            self.tap_target("dip")
            assert self._state()["dipped"] is True
            self._bench_acquire("lift")
            self.tap_target("read")
        else:
            self.tap_target("key-water")
            self.tap_target("key-inject")
            assert self._state()["water"] and self._state()["inject"], self._state()
            before = self._state()["flowMlS"]
            self.drag_target("valve", (step, 0))
            assert before < self._state()["flowMlS"] <= 80, self._state()
            self._bench_acquire("key-collect")
            self.tap_target("key-read")
        expect(self.record_button).to_be_enabled()
        assert self._state()["read"] is True, self._state()
        self.record_button.click()
        expect(self.q("#practiceRows tr")).to_have_count(1)
        expect(self.canvas).to_have_attribute("data-bench-count", "1")
        row = self.saved()["runs"][-1]["readings"][0]
        assert row["state"] == self._state() and row["values"], row
        values = row["values"]
        if self.lab == "laser_time":
            assert values["distanceCm"] == row["state"]["distanceCm"], row
        elif self.lab == "spectrometer":
            assert values["wavelengthNm"] == row["state"]["wavelengthNm"], row
        elif self.lab == "rutherford":
            assert values["angleDeg"] == after, row
        elif self.lab == "surface_tension":
            assert values["forceMn"] == row["state"]["peakMn"], row
        else:
            assert values["flowMlS"] == row["state"]["flowMlS"], row
        if self.args.covers:
            self.cover()
        return values

    def _standalone(self):
        page = self.ctx.new_page()
        try:
            response = page.goto(self.args.base.rstrip("/") + f"/experiments/{self.lab}.html",
                                 wait_until="domcontentloaded")
            assert response and response.ok, page.url
            titles = page.locator("#content h1, #content .english-title[lang=en]").all_text_contents()
            assert len(titles) == 2 and all(text.strip() for text in titles) and titles[0] != titles[1], titles
            expect(page.locator('#content .formula .katex math')).to_be_attached()
            expect(page.locator(f'#content a[href="../#lab/{self.lab}"]')).to_be_visible()
            expect(page.locator('section[aria-labelledby="procedure"] li')).to_have_count(3)
        finally:
            page.close()

    def run_v194(self):
        self.fit_parts()
        expect(self.record_button).to_be_disabled()
        if self.lab == "laser_time":
            self.tap_target("lead-red"); self.tap_target("lead-black")
            self.tap_target("reference"); self.field("distanceCm", 49)
            if self.args.challenge:
                self.op("start")
                expect(self.q("[data-lab-guide]")).to_have_attribute("data-status", "error")
            expect(self.record_button).to_be_disabled()
            self.field("distanceCm", 150); self.field("offsetMm", 3)
            self.op("start")
            expect(self.q("[data-lab-guide]")).to_have_attribute("data-status", "error")
            self.field("offsetMm", 2)
            if self.args.extras:
                self._stop_trial()
            self._acquire(); self.op("peak"); self.op("read")
        elif self.lab == "spectrometer":
            if self.args.challenge:
                self.field("integrationMs", 200)
                self.op("dark"); self.op("lamp"); self.op("start")
                self._phase("complete")
                self.op("read")
                expect(self.q("[data-lab-guide]")).to_have_attribute("data-status", "error")
                expect(self.record_button).to_be_disabled()
                self.op("lamp"); self.field("integrationMs", 50)
            self.op("dark"); self.op("lamp")
            if self.args.extras:
                self._stop_trial()
            self._acquire()
            self.op("next")
            self.op("read")
        elif self.lab == "rutherford":
            self.op("lid"); self.field("angleDeg", 60)
            if self.args.challenge:
                self.op("read")
                expect(self.q("[data-lab-guide]")).to_have_attribute("data-status", "error")
            if self.args.extras:
                self._stop_trial()
            self._start_read()
        elif self.lab == "surface_tension":
            self.field("liquid", 1)
            self.field("diameterMm", 40); self.field("tempC", 20)
            if self.args.challenge:
                self.op("start")
                expect(self.q("[data-lab-guide]")).to_have_attribute("data-status", "error")
            self.op("tare"); self.op("dip")
            if self.args.extras:
                self._stop_trial()
                self.op("dip")
            self._start_read()
        else:
            self.op("water")
            self.field("flowMlS", 20)
            self.field("collectTime", 5)
            if self.args.challenge:
                self.op("start")
                expect(self.q("[data-lab-guide]")).to_have_attribute("data-status", "error")
            self.op("inject")
            if self.args.challenge:
                self.field("flowMlS", 80); self.field("collectTime", 20)
                self.op("start")
                expect(self.q("[data-lab-guide]")).to_have_attribute("data-status", "error")
                self.field("flowMlS", 20); self.field("collectTime", 5)
            if self.args.extras:
                self._stop_trial()
            self._start_read()
        first = self._record(1)
        if self.args.covers:
            self.cover()
            return [first, "3840×2160"]
        if self.lab == "laser_time":
            self.field("distanceCm", 180)
        elif self.lab == "spectrometer":
            self.field("wavelengthNm", 486)
        elif self.lab == "rutherford":
            self.op("lid")
            if self.args.challenge:
                self.field("material", 13)
            self.field("angleDeg", 90); self.op("lid")
        elif self.lab == "surface_tension":
            if self.args.challenge:
                self.field("liquid", 2)
            else:
                self.field("diameterMm", 30)
            self.op("tare"); self.op("dip")
        else:
            self.field("flowMlS", 40)
        if self.lab == "laser_time":
            self._acquire()
            self.op("peak"); self.op("read")
        elif self.lab == "spectrometer":
            self.op("read")
        else:
            self._start_read()
        second = self._record(2)
        readings = [first, second]
        if self.args.challenge and self.lab == "reynolds":
            self.field("flowMlS", 10)
            self._start_read()
            readings.append(self._record(3))
        if self.args.challenge:
            self._lesson_and_graph()
            self._standalone()
        before = self.saved()
        if self.args.extras or self.args.live or self.args.challenge:
            self._extras(before)
        with self.page.expect_download() as event:
            self.q('[data-practice-action="json"]').click()
        raw = event.value.path().read_bytes()
        assert json.loads(raw) == before
        with self.page.expect_download() as event:
            self.q('[data-practice-action="csv"]').click()
        assert len(list(csv.reader(io.StringIO(event.value.path().read_text(encoding="utf-8-sig"))))) == len(readings)+1
        self.page.reload(wait_until="domcontentloaded", timeout=60000); self.ready()
        expect(self.q("#practiceRows tr")).to_have_count(len(readings))
        assert self.saved() == before
        if self.args.challenge:
            for key in ("prediction", "analysis", "conclusion"):
                field = self.q(f'[data-practice-note="{key}"]')
                if not field.is_visible():
                    field.locator("xpath=ancestor::details[1]/summary").click()
            self.q("#practicePrediction").fill("Dự đoán giữ biến kiểm soát.")
            self.q("#practiceAnalysis").fill("Đối chiếu số đo.")
            self.q("#practiceConclusion").fill("Kết luận theo mô hình.")
            self.page.wait_for_timeout(350)
            self.page.reload(wait_until="domcontentloaded", timeout=60000); self.ready()
            for key, expected in {
                "prediction": "Dự đoán giữ biến kiểm soát.",
                "analysis": "Đối chiếu số đo.",
                "conclusion": "Kết luận theo mô hình.",
            }.items():
                assert self.q(f'[data-practice-note="{key}"]').input_value() == expected
        if self.args.extras or self.args.challenge:
            if self.args.challenge:
                # Export the newly saved notes too before replacing the notebook.
                before = self.saved()
                raw = json.dumps(before, ensure_ascii=False).encode()
            self.q('[data-practice-action="new"]').click()
            self.ready()
            expect(self.canvas).to_have_attribute("data-bench-count", "0")
            self.page.once("dialog", lambda dialog: dialog.accept())
            self.q("#practiceImport").set_input_files({
                "name": "roundtrip.json", "mimeType": "application/json", "buffer": raw,
            })
            expect(self.canvas).to_have_attribute("data-bench-count", str(len(readings)), timeout=30000)
            assert self.saved() == before
        return readings

    def cover(self):
        self.q('[data-practice-quality]').select_option("4k")
        self.page.mouse.move(1, 1)
        self.page.evaluate("""() => {
          const a=document.querySelector('.practice-three-stage');
          const stage={position:'fixed',inset:'0',width:'1920px',height:'1080px',
            maxWidth:'none',maxHeight:'none',margin:'0',padding:'0',border:'0',
            borderRadius:'0',zIndex:'999999'};
          const c=document.querySelector('[data-practice-canvas]');
          for(const [node,styles] of [[a,stage],[c,{border:'0',borderRadius:'0',outline:'0'}]]){
            for(const [key,value] of Object.entries(styles)) {
              node.style.setProperty(key.replace(/[A-Z]/g, ch=>'-'+ch.toLowerCase()), value, 'important');
            }
          }
          c.dispatchEvent(new PointerEvent('pointerleave',{bubbles:true}));
          scrollTo(0,0);
        }""")
        expect(self.canvas).to_have_attribute("data-buffer", "3840×2160", timeout=45000)
        assert self.canvas.bounding_box() == {"x": 0, "y": 0, "width": 1920, "height": 1080}
        self.page.wait_for_timeout(1200)
        data = self.canvas.screenshot(path=self.args.output / f"{self.lab}-4k.png", timeout=60000)
        assert struct.unpack(">II", data[16:24]) == (3840, 2160)

    def search(self):
        self.page.goto(self.args.base.rstrip("/") + "/index.html#library", wait_until="domcontentloaded")
        search = self.q("#search")
        search.fill((ENGLISH_SEARCH if self.args.english else SEARCH)[self.lab])
        tile = self.q(f'[data-thumb="{self.lab}"]')
        expect(tile).to_be_visible(timeout=30000)
        cover = tile.locator("img")
        cover.scroll_into_view_if_needed()
        assert cover.get_attribute("src").endswith(f"/v194/{self.lab}.webp")
        expect(cover).to_have_js_property("naturalWidth", 640)
        tile.locator("xpath=ancestor::article").locator("a.card-open").click()
        self.ready()

    def close(self):
        self.ctx.close()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("base")
    parser.add_argument("--chrome", default=os.environ.get("CHROME_PATH"))
    parser.add_argument("--output", type=Path)
    parser.add_argument("--covers", action="store_true")
    parser.add_argument("--search", action="store_true")
    parser.add_argument("--live", action="store_true")
    parser.add_argument("--reduced", action="store_true")
    parser.add_argument("--english", action="store_true")
    parser.add_argument("--keyboard", action="store_true")
    parser.add_argument("--quick", action="store_true")
    parser.add_argument("--extras", action="store_true")
    parser.add_argument("--challenge", action="store_true")
    parser.add_argument("--hands-on", action="store_true", help="run independent 3D instrument gestures and record a reading")
    parser.add_argument("--lab", choices=LABS)
    parser.add_argument("--labs", nargs="+", choices=LABS)
    parser.add_argument("--widths", nargs="+", type=int, default=[1366, 390, 320])
    args = parser.parse_args()
    if args.covers and not args.output: parser.error("--covers requires --output")
    if args.covers: args.widths = [1920]
    if args.output: args.output.mkdir(parents=True, exist_ok=True)
    labs = [args.lab] if args.lab else args.labs or LABS
    failures = 0
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=args.chrome,
                                              args=["--enable-unsafe-swiftshader"])
        for width in args.widths:
            for lab in labs:
                check = Bench(browser, args, lab, width)
                try:
                    check.search() if args.search else check.setup()
                    values = check.hands_on() if args.hands_on else check.run_v194()
                    if check.errors: raise AssertionError(check.errors)
                    print("PASS", lab, width, json.dumps(values, ensure_ascii=False), flush=True)
                except Exception:
                    failures += 1
                    print("FAIL", lab, width, check.log, check.errors, flush=True)
                    traceback.print_exc()
                finally: check.close()
        browser.close()
    return 1 if failures else 0


if __name__ == "__main__": sys.exit(main())
