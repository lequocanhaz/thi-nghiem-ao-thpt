#!/usr/bin/env python3
"""Use real mouse or CDP touch to manipulate the primary mechanics 3D benches."""
import argparse
import csv
import io
import json
import math

from playwright.sync_api import expect, sync_playwright


class Rig:
    def __init__(self, browser, base, lab, width):
        self.lab = lab
        self.touch = width <= 390
        self.context = browser.new_context(viewport={"width": width, "height": 920},
                                           has_touch=self.touch, is_mobile=self.touch,
                                           locale="vi-VN", accept_downloads=True)
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.url = base.rstrip("/") + "/index.html#lab/" + lab
        self.page.goto(self.url, wait_until="domcontentloaded")
        self.main = self.page.locator(f"#main > .lab-interactive[data-experiment={lab}]")
        self.webgl = self.main.locator("[data-practice-canvas]")
        self.record = self.main.locator('[data-practice-action="record"]')
        self.cdp = self.context.new_cdp_session(self.page) if self.touch else None
        expect(self.webgl).to_be_visible(timeout=22000)
        expect(self.main.locator("#practiceApparatus")).to_have_attribute("data-practice-shown", "3d")
        assert self.page.url == self.url
        assert self.main.locator("[data-practice-entry], a[href*='practice=1'], a[href*='view=model']").count() == 0
        assert self.webgl.evaluate("canvas => Boolean(canvas.getContext('webgl2'))")
        # Use the exact loaded module. Re-importing with another cache URL would create a
        # separate WeakMap with no instrument registrations.
        self.page.evaluate("""async () => {
            const renderer = performance.getEntriesByType('resource')
                .find(entry => new URL(entry.name).pathname.endsWith('/l3/practice-three.js'));
            window.projectMechanicalInstrument = (await import(renderer.name)).projectPracticeInstrument;
        }""")

    def point(self, instrument):
        self.webgl.evaluate("""async (canvas) => {
            canvas.scrollIntoView({behavior:'instant',block:'center'});
            await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        }""")
        point = self.webgl.evaluate("""(canvas,id) => {
            const p = window.projectMechanicalInstrument(canvas,id);
            return p && {x:p.x,y:p.y};
        }""", instrument)
        assert point is not None, instrument
        assert self.webgl.evaluate("(canvas, p) => document.elementFromPoint(p.x,p.y) === canvas", point), (instrument, point)
        return point

    def perform(self, source, target=None):
        if self.touch:
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchStart", "touchPoints": [source]})
            if target:
                for i in range(1, 10):
                    point = {axis: source[axis] + (target[axis] - source[axis]) * i/9 for axis in ("x", "y")}
                    self.cdp.send("Input.dispatchTouchEvent", {"type": "touchMove", "touchPoints": [point]})
            self.cdp.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        elif target:
            self.page.mouse.move(source["x"], source["y"])
            self.page.mouse.down()
            self.page.mouse.move(target["x"], target["y"], steps=9)
            self.page.mouse.up()
        else:
            self.page.mouse.click(source["x"], source["y"])

    def touch_object(self, instrument):
        self.perform(self.point(instrument))

    def action(self, selector):
        self.main.locator(selector).press("Enter")

    def setting(self, instrument, value):
        control = self.main.locator(instrument)
        control.fill(str(value))
        control.press("Tab")

    def saved(self):
        return self.page.evaluate("(id) => JSON.parse(localStorage.getItem('quanh-practice-'+id+'-v1'))", self.lab)

    def state(self):
        return self.saved()["runs"][-1]["state"]

    def record_only(self):
        expect(self.record).to_be_enabled(timeout=8000)
        self.record.press("Enter")
        captured = self.saved()["runs"][-1]["readings"]
        assert len(captured) == 1
        return captured[0]["values"]

    def downloads_reload(self):
        captured = self.saved()["runs"][-1]["readings"]
        assert len(captured) == 1
        for name, mime in (("json", "application/json"), ("csv", "text/csv")):
            with self.page.expect_download() as exported:
                self.action(f'[data-practice-action="{name}"]')
            filename = exported.value.path()
            content = filename.read_text(encoding="utf-8-sig")
            if mime == "application/json":
                assert json.loads(content)["runs"][-1]["readings"] == captured
            else:
                parsed = list(csv.reader(io.StringIO(content)))
                assert len(parsed) == 2 and parsed[1][0] == self.lab
        self.page.reload(wait_until="domcontentloaded")
        expect(self.webgl).to_be_visible(timeout=22000)
        assert self.saved()["runs"][-1]["readings"] == captured
        assert not self.errors, self.errors

    def close(self):
        if self.cdp:
            self.cdp.detach()
        self.context.close()


def energy(rig):
    expect(rig.record).to_be_disabled()
    rig.touch_object("energy:mass")
    assert rig.state()["fitted"]["mass"]
    rig.touch_object("energy:latch")
    assert rig.state()["fitted"]["latch"]
    rig.touch_object("energy:gate")
    assert rig.state()["markerSet"]["gateM"]
    # Use the accessible numeric scale to locate the target screen coordinate, then
    # restore the starting height and commit the position solely by dragging 3D.
    rig.setting('[data-mech-setting="gateM"]', 6)
    target = rig.point("energy:gate")
    rig.setting('[data-mech-setting="gateM"]', 4)
    rig.perform(rig.point("energy:gate"), target)
    h = rig.state()["settings"]["gateM"]
    assert abs(h-6) <= .151, h
    rig.touch_object("energy:release")
    numbers = rig.record_only()
    assert abs(numbers["heightM"]-h) < .001
    assert abs(numbers["totalJ"]-98.1) < .001
    assert abs(numbers["kineticJ"]-9.81*(10-h)) < .001
    assert abs(numbers["speedMs"]-math.sqrt(2*9.81*(10-h))) < .001


def collision(rig):
    for part in ("cart1", "cart2", "launcher1", "launcher2", "buffers"):
        rig.action(f'[data-mech-fit="{part}"]')
    for instrument in ("gateA", "gateB"):
        rig.touch_object("collision:"+instrument)
        assert rig.state()["markerSet"][instrument]
    rig.touch_object("collision:release")
    rig.page.wait_for_function("JSON.parse(localStorage.getItem('quanh-practice-collision-v1')).runs.at(-1).state.phase === 'missed'")
    expect(rig.record).to_be_disabled()
    rig.setting('[data-mech-setting="gateB"]', 2.5)
    target = rig.point("collision:gateB")
    rig.setting('[data-mech-setting="gateB"]', 1)
    rig.perform(rig.point("collision:gateB"), target)
    assert abs(rig.state()["settings"]["gateB"]-2.5) <= .151, rig.state()
    rig.touch_object("collision:release")
    numbers = rig.record_only()
    assert numbers["pBefore"] == numbers["pAfter"] == 1
    assert numbers["after1Ms"] == -2.333
    assert numbers["after2Ms"] == 1.667
    assert numbers["impactM"] == 1.5


def pendulum(rig):
    for instrument, part in (("cup", "pendulum"), ("ramp", "ramp"), ("ball", "ball"),
                             ("photogate", "gate"), ("zero", "ruler")):
        rig.touch_object("catch:"+instrument)
        assert rig.state()["fitted"][part]
    rig.touch_object("catch:zero")
    assert rig.state()["zeroed"]
    rig.touch_object("catch:release")
    rig.page.wait_for_function("JSON.parse(localStorage.getItem('quanh-practice-ballistic_pendulum-v1')).runs.at(-1).state.phase === 'missed'")
    expect(rig.record).to_be_disabled()
    rig.setting('[data-catch-setting="offsetMm"]', 0)
    target = rig.point("catch:ramp-exit")
    rig.setting('[data-catch-setting="offsetMm"]', 25)
    rig.perform(rig.point("catch:ramp-exit"), target)
    assert abs(rig.state()["offsetMm"]) <= 2, rig.state()
    rig.touch_object("catch:release")
    numbers = rig.record_only()
    assert abs(numbers["incomingMs"]-math.sqrt(2*9.81*.12)) < .001
    assert numbers["riseMm"] == 4.8
    assert numbers["beforeMomentum"] == numbers["afterMomentum"] == .0767


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--only", choices=("energy", "collision", "ballistic_pendulum"))
    parser.add_argument("--width", type=int, choices=(1280, 390, 320))
    args = parser.parse_args()
    labs = {"energy": energy, "collision": collision, "ballistic_pendulum": pendulum}
    with sync_playwright() as p:
        chromium = p.chromium.launch(executable_path=args.chromium, headless=True,
            args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        try:
            for lab, scenario in labs.items():
                if args.only and lab != args.only:
                    continue
                for width in (args.width,) if args.width else (1280, 390, 320):
                    fixture = Rig(chromium, args.url, lab, width)
                    try:
                        scenario(fixture)
                        fixture.downloads_reload()
                        print(f"PASS {lab} {width}px: primary WebGL, mesh press/drag, physics, CSV/JSON and reload", flush=True)
                    finally:
                        fixture.close()
        finally:
            chromium.close()
