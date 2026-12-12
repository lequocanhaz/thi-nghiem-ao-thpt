#!/usr/bin/env python3
"""Run the three orbit mechanics experiments from their regular WebGL pages."""
import argparse
import json
import math
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion = runpy.run_path(str(Path(__file__).with_name("browser-motion-benches-three-v104.py")))["Motion"]
PARTS = {
    "gyroscope": ("arm", "disk", "encoder"),
    "rotating_planet": ("globe", "motor", "scale"),
    "banked_turn": ("track", "car", "probe"),
}
LEGACY = {
    lab: {"state": state, "config": {"viewMode": "3d"}, "rows": [{"values": list(state.values())}],
          "notes": "Số đo cũ", "prediction": "Dự đoán"}
    for lab, state in zip(PARTS, ({"omega": 80, "radius": .15, "arm": .05},
                                {"latitude": 0, "period": 24}, {"radius": 30, "angle": 30}))
}


def setup(b):
    old_entry = LEGACY[b.lab]
    with b.page.expect_download() as backup:
        b.key("[data-practice-action=legacy]")
    old_file = json.loads(Path(backup.value.path()).read_text(encoding="utf-8"))
    assert old_file["schema"] == "thpt.session.v1" and old_file["id"] == b.lab
    assert all(old_file[key] == value for key, value in old_entry.items())
    b.tap("orbit-start")
    b.check_gate({"gyroscope": "Gắn tay đòn", "rotating_planet": "Đặt quả cầu",
                  "banked_turn": "Đặt tấm đường"}[b.lab])
    for i, part in enumerate(PARTS[b.lab]):
        name = "orbit-" + part
        if i == 2:
            b.drag(name, name + "-slot")
        else:
            b.tap(name)
        assert b.state()["fitted"][part], (part, b.state())
    b.tap("orbit-start")
    b.check_gate("Chỉnh điểm không")
    b.tap("orbit-zero")
    assert b.state()["zero"]


def near(actual, expected, tolerance=5.1e-9):
    assert abs(actual - expected) <= tolerance, (actual, expected)


def gyro(b):
    b.field("[data-orbit-setting=omega]", 10)
    b.tap("orbit-start")
    b.check_gate("Ngoài miền tiến động chậm")
    b.drag("orbit-setting", "orbit-setting-max")
    assert b.state()["params"]["omega"] >= 180, b.state()
    b.field("[data-orbit-setting=omega]", 80)
    b.tap("orbit-start")
    first = b.measure(1)
    near(first["precession"], .545)
    near(first["gyroPeriod"], 2 * math.pi / .545)
    b.field("[data-orbit-setting=omega]", 160)
    b.tap("orbit-start")
    second = b.measure(2)
    near(second["precession"], first["precession"] / 2)
    near(second["gyroPeriod"], 2 * first["gyroPeriod"], 2e-8)
    b.key('[data-practice-view="2d"]')
    b.field("[data-orbit-setting=omega]", 200)
    b.field("[data-orbit-setting=radius]", .30)
    b.field("[data-orbit-setting=arm]", .02)
    b.key("[data-orbit-action=start]")
    row = b.measure(3)
    near(row["precession"], 2 * 9.81 * .02 / (.30 ** 2 * 200))
    return "rad/s"


def planet(b):
    b.tap("orbit-start")
    first = b.measure(1)
    gravity = 6.67430e-11 * 5.972e24 / 6371000 ** 2
    centrifugal = (2 * math.pi / 86400) ** 2 * 6371000
    near(first["effective"], gravity - centrifugal)
    near(first["scaleForce"], first["effective"])
    b.drag("orbit-setting", "orbit-setting-max")
    latitude = b.state()["params"]["latitude"]
    assert latitude >= 82
    b.tap("orbit-start")
    second = b.measure(2)
    near(second["effective"], gravity - centrifugal * math.cos(math.radians(latitude)) ** 2)
    assert first["effective"] < second["effective"]
    b.key('[data-practice-view="2d"]')
    b.field("[data-orbit-setting=latitude]", 90)
    b.field("[data-orbit-setting=period]", 4)
    b.key("[data-orbit-action=start]")
    third = b.measure(3)
    assert third["effective"] == third["gravity"] and third["centrifugal"] == 0
    return "N"


def banked(b):
    b.field("[data-orbit-setting=trial]", 0)
    b.tap("orbit-start")
    b.check_gate("Xe trượt xuống mép thấp")
    assert b.state()["phase"] == "slipped"
    b.drag("orbit-setting", "orbit-setting-max")
    assert b.state()["params"]["trial"] > 105
    b.tap("orbit-start")
    b.check_gate("Xe trượt ra mép cao")
    b.field("[data-orbit-setting=trial]", 13.035)
    b.tap("orbit-start")
    first = b.measure(1)
    near(first["speed"], math.sqrt(30 * 9.81 * math.tan(math.radians(30))))
    assert abs(first["latAccel"]) < .001
    b.field("[data-orbit-setting=angle]", 45)
    b.field("[data-orbit-setting=radius]", 20)
    b.field("[data-orbit-setting=trial]", 14.007)
    b.tap("orbit-start")
    second = b.measure(2)
    near(second["speed"], math.sqrt(196.2))
    assert abs(second["latAccel"]) < .001
    b.key('[data-practice-view="2d"]')
    b.field("[data-orbit-setting=angle]", 0)
    b.field("[data-orbit-setting=radius]", 5)
    b.field("[data-orbit-setting=trial]", 0)
    b.key("[data-orbit-action=start]")
    third = b.measure(3)
    assert third["latAccel"] == third["speed"] == 0 and third["normal"] == 1
    return "m/s²"


def exercise(b):
    setup(b)
    unit = {"gyroscope": gyro, "rotating_planet": planet, "banked_turn": banked}[b.lab](b)
    b.key('[data-practice-view="3d"]')
    b.ready()
    if b.touch:
        number = b.shell.locator(".practice-screen-label:visible .practice-screen-value").filter(has_text=unit)
        expect(number.first).to_be_visible()
        assert number.first.evaluate("(element)=>element.scrollWidth<=element.clientWidth+1")
    b.roundtrip(3, ["orbit-" + part for part in PARTS[b.lab]])
    assert b.page.evaluate("(id)=>JSON.parse(localStorage.getItem('thpt-lab-v1'))[id]", b.lab) == LEGACY[b.lab]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--lab", choices=PARTS)
    parser.add_argument("--width", type=int, choices=(1280, 390, 320))
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.chromium, args=["--use-angle=d3d11"])
        try:
            for width in (args.width,) if args.width else (1280, 390, 320):
                for lab in (args.lab,) if args.lab else PARTS:
                    bench = Motion(browser, args.url, lab, width, {"thpt-lab-v1": {lab: LEGACY[lab]}})
                    try:
                        exercise(bench)
                        if args.screenshots:
                            args.screenshots.mkdir(parents=True, exist_ok=True)
                            bench.canvas.screenshot(path=args.screenshots / f"{lab}-{width}.png")
                        print(f"PASS {lab} {width}px assembly drag, 3D adjustment, invalid setup and CSV/JSON", flush=True)
                    finally:
                        bench.context.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
