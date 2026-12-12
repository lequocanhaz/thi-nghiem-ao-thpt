#!/usr/bin/env python3
"""Exercise the braking track through its canonical WebGL lesson."""

import argparse
import json
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion = runpy.run_path(str(Path(__file__).with_name("browser-motion-benches-three-v104.py")))["Motion"]
LEGACY = {"state": {"speed": 10, "deceleration": 5, "t": 2}, "config": {"viewMode": "3d"},
          "rows": [{"values": [10, 5, 2, 10, 2, 0]}], "notes": "Số đo cũ", "prediction": "Tốc độ tăng gấp đôi"}


def observe(bench):
    with bench.page.expect_download() as backup:
        bench.key("[data-practice-action=legacy]")
    previous = json.loads(Path(backup.value.path()).read_text(encoding="utf-8"))
    assert previous["schema"] == "thpt.session.v1" and previous["id"] == "braking"
    assert all(previous[key] == value for key, value in LEGACY.items())

    bench.tap("braking-start")
    bench.check_gate("Đặt xe tại vạch")
    bench.drag("braking-cart", "braking-gate-slot")
    bench.check_gate("đúng ngàm")
    bench.drag("braking-cart", "braking-cart-slot")
    assert bench.state()["cart"]
    bench.tap("braking-start")
    bench.check_gate("Lắp bộ phanh")
    bench.drag("braking-brake", "braking-brake-slot")
    assert bench.state()["brake"]
    bench.tap("braking-start")
    bench.check_gate("Lắp cổng quang")
    bench.tap("braking-gate")
    assert bench.state()["gate"] == 750
    bench.field("[data-braking-setting=speed]", 10)
    bench.tap("braking-start")
    bench.check_gate("dừng trước cổng", "[data-braking-status]")

    bench.drag("braking-gate", "braking-gate-0.1")
    assert 80 <= bench.state()["gate"] <= 120, bench.state()
    bench.field("[data-braking-position]", 2.5)
    bench.tap("braking-start")
    first = bench.measure(1)
    assert first["distanceM"] == 10 and first["timeS"] == 2 and first["gateTimeS"] == .268
    expect(bench.shell.locator("[data-braking-reading=gate]")).to_have_text("Đã nhận")

    bench.field("[data-braking-setting=speed]", 20)
    bench.tap("braking-start")
    bench.check_gate("chạm cuối đường thử", "[data-braking-status]")
    bench.select("[data-braking-span]", 250)
    bench.key("[data-braking-install=gate]")
    bench.field("[data-braking-position]", 10)
    bench.key("[data-braking-start]")
    second = bench.measure(2)
    assert second["distanceM"] == 4*first["distanceM"] and second["timeS"] == 4 and second["gateTimeS"] == .536

    bench.drag("braking-control", "braking-brake-hard")
    assert bench.state()["deceleration"] > 40, bench.state()
    bench.field("[data-braking-setting=deceleration]", 50)
    bench.field("[data-braking-setting=speed]", .1)
    bench.select("[data-braking-span]", .01)
    bench.key("[data-braking-install=gate]")
    bench.field("[data-braking-position]", .00005)
    bench.tap("braking-start")
    third = bench.measure(3)
    assert third["distanceM"] == .0001 and third["timeS"] == .002 and third["gateTimeS"] == .001
    bench.roundtrip(3, ["braking-cart", "braking-gate", "braking-brake"])
    assert bench.page.evaluate("()=>JSON.parse(localStorage.getItem('thpt-lab-v1')).braking") == LEGACY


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
                bench = Motion(browser, args.url, "braking", width, {"thpt-lab-v1": {"braking":LEGACY}})
                try:
                    observe(bench)
                    if args.screenshots:
                        args.screenshots.mkdir(parents=True, exist_ok=True)
                        bench.canvas.screenshot(path=args.screenshots / ("braking-" + str(width) + ".png"))
                    print("PASS braking", width, "WebGL assembly, invalid runs, measurement, reload and exports", flush=True)
                finally:
                    bench.context.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
