#!/usr/bin/env python3
"""Operate the circular-motion turntable in WebGL on its main lab route."""

import argparse
import json
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion = runpy.run_path(str(Path(__file__).with_name("browser-motion-benches-three-v104.py")))["Motion"]
LEGACY = {"state": {"radius": 1.5, "v": 3, "m": .5, "t": 0},
          "config": {"viewMode": "3d"}, "rows": [{"values": [0, 1.5, 3, 6, 3, 3.142]}],
          "notes": "Số đo cũ", "prediction": "Bình phương tốc độ"}


def probe(bench):
    with bench.page.expect_download() as backup:
        bench.key("[data-practice-action=legacy]")
    restored = json.loads(Path(backup.value.path()).read_text(encoding="utf-8"))
    assert restored["schema"] == "thpt.session.v1" and restored["id"] == "circular"
    assert all(restored[key] == value for key, value in LEGACY.items())

    bench.tap("circular-start")
    bench.check_gate("Gắn tay quay")
    bench.tap("circular-mass")
    bench.check_gate("Gắn tay quay")

    bench.drag("circular-arm", "circular-arm-slot")
    assert bench.state()["arm"]
    bench.drag("circular-mass", "circular-mass-slot")
    assert bench.state()["locked"]
    bench.tap("circular-start")
    bench.check_gate("Gắn cổng quang")
    bench.tap("circular-gate")
    bench.tap("circular-start")
    bench.check_gate("lệch quỹ đạo", "[data-circular-status]")

    bench.drag("circular-radius", "circular-radius-2")
    assert 1.9 <= bench.state()["radius"] <= 2.1, bench.state()
    bench.field("[data-circular-setting=radius]", 1.5)
    bench.drag("circular-gate", "circular-gate-1.5")
    assert 1.4 <= bench.state()["gate"] <= 1.6, bench.state()
    bench.field("[data-circular-gate-field]", 1.5)
    bench.tap("circular-start")
    first = bench.measure(1)
    assert first["forceN"] == 3 and first["accelerationMs2"] == 6 and first["periodS"] == 3.142
    expect(bench.shell.locator("[data-circular-readout=pulse]")).to_have_text("2 / 2")

    bench.drag("circular-speed", "circular-speed-fast")
    assert bench.state()["v"] > 20, bench.state()
    bench.field("[data-circular-setting=v]", 6)
    bench.tap("circular-start")
    second = bench.measure(2)
    assert second["forceN"] == 4*first["forceN"] and second["accelerationMs2"] == 24 and second["periodS"] == 1.571

    bench.field("[data-circular-setting=radius]", .05)
    bench.field("[data-circular-gate-field]", .05)
    bench.select("[data-circular-span]", .5)
    bench.field("[data-circular-setting=v]", 30)
    bench.tap("circular-start")
    third = bench.measure(3)
    assert third["periodS"] == .010 and third["forceN"] == 9000 and third["accelerationMs2"] == 18000
    bench.roundtrip(3, ["circular-mass", "circular-gate", "circular-radius"])
    assert bench.page.evaluate("()=>JSON.parse(localStorage.getItem('thpt-lab-v1')).circular") == LEGACY


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url", default="http://127.0.0.1:4176")
    parser.add_argument("--chromium", required=True)
    parser.add_argument("--width", type=int, choices=[1280, 390, 320])
    parser.add_argument("--screenshots", type=Path)
    args = parser.parse_args()
    with sync_playwright() as play:
        browser = play.chromium.launch(executable_path=args.chromium, headless=True,
                                       args=["--use-angle=d3d11", "--enable-unsafe-swiftshader"])
        try:
            for width in [args.width] if args.width else [1280, 390, 320]:
                bench = Motion(browser, args.url, "circular", width, {"thpt-lab-v1": {"circular": LEGACY}})
                try:
                    probe(bench)
                    if args.screenshots:
                        args.screenshots.mkdir(parents=True, exist_ok=True)
                        bench.canvas.screenshot(path=args.screenshots / ("circular-" + str(width) + ".png"))
                    print("PASS circular", width, "WebGL, assembly, measurement, reload, CSV/JSON", flush=True)
                finally:
                    bench.context.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
