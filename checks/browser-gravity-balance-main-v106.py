#!/usr/bin/env python3
"""Operate the torsion balance in WebGL on its canonical experiment page."""

import argparse
import json
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion = runpy.run_path(str(Path(__file__).with_name("browser-motion-benches-three-v104.py")))["Motion"]
ID = "gravitational_force"
LEGACY = {"state": {"m1": 20, "m2": 30, "distance": 1, "t": 0},
          "config": {"viewMode": "3d"}, "rows": [{"values": [20, 30, 1, .0400458, 1.33486, .0400458]}],
          "notes": "Cân xoắn cũ", "prediction": "Kiểm tra r bình phương"}


def observe(bench):
    with bench.page.expect_download() as backup:
        bench.key("[data-practice-action=legacy]")
    previous = json.loads(Path(backup.value.path()).read_text(encoding="utf-8"))
    assert previous["schema"] == "thpt.session.v1" and previous["id"] == ID
    assert all(previous[key] == value for key, value in LEGACY.items())

    bench.tap("gravity-sample")
    bench.check_gate("Treo cầu thử")
    bench.drag("gravity-test", "gravity-test-slot")
    assert bench.state()["test"], bench.state()
    bench.tap("gravity-sample")
    bench.check_gate("Đặt cầu nguồn")
    bench.drag("gravity-source", "gravity-source-slot")
    assert bench.state()["source"], bench.state()
    bench.tap("gravity-engage")
    bench.tap("gravity-zero")
    bench.check_gate("ra khỏi ray")
    bench.tap("gravity-engage")
    bench.tap("gravity-stray")
    bench.tap("gravity-zero")
    bench.check_gate("khối lượng ngoài phép đo")
    bench.tap("gravity-stray")
    bench.tap("gravity-zero")
    bench.tap("gravity-engage")
    assert bench.state()["zero"] and bench.state()["engaged"], bench.state()

    bench.tap("gravity-sample")
    first = bench.measure(1)
    assert first["forceUN"] == .04005 and first["inverseSquare"] == 1 and first["distance"] == 1
    bench.drag("gravity-distance","gravity-distance-2")
    assert 1.8 <= bench.state()["distance"]/200 <= 2.2,bench.state()
    bench.field("[data-gravity-setting=distance]",2)
    bench.tap("gravity-sample")
    second = bench.measure(2)
    assert second["forceUN"] == .01001 and second["inverseSquare"] == .25 and second["distance"] == 2
    assert abs(first["forceUN"]/second["forceUN"]-4) < .002

    bench.field("[data-gravity-setting=distance]",.05)
    bench.tap("gravity-sample")
    bench.check_gate("Hai quả cầu chạm nhau")
    bench.field("[data-gravity-setting=distance]",1)
    bench.select("[data-gravity-range]",0)
    bench.tap("gravity-sample")
    bench.check_gate("vượt giới hạn")
    bench.select("[data-gravity-range]",5)
    bench.field("[data-gravity-setting=distance]",10)
    bench.tap("gravity-sample")
    bench.check_gate("nhỏ hơn một độ chia")
    bench.tap("gravity-range")
    assert bench.state()["range"] == 0

    bench.key('[data-practice-view="2d"]')
    expect(bench.canvas).to_have_count(0)
    bench.key("[data-gravity-action=move]")
    bench.field("[data-gravity-setting=m1]",.1)
    bench.field("[data-gravity-setting=m2]",.1)
    bench.field("[data-gravity-setting=distance]",15)
    bench.key("[data-gravity-action=zero]")
    bench.key("[data-gravity-action=move]")
    bench.key("[data-gravity-action=sample]")
    third=bench.measure(3)
    assert third["distance"] == 15 and third["forceUN"] == 3e-9 and third["resolutionUN"] == 1e-9
    bench.key('[data-practice-view="3d"]')
    bench.ready()
    bench.roundtrip(3, ["gravity-test", "gravity-source", "gravity-distance"])
    assert bench.page.evaluate("()=>JSON.parse(localStorage.getItem('thpt-lab-v1')).gravitational_force") == LEGACY


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url",default="http://127.0.0.1:4176")
    parser.add_argument("--chromium",required=True)
    parser.add_argument("--width",type=int,choices=[1280,390,320])
    parser.add_argument("--screenshots",type=Path)
    args=parser.parse_args()
    with sync_playwright() as tool:
        browser=tool.chromium.launch(executable_path=args.chromium,headless=True,
                                     args=["--use-angle=d3d11","--enable-unsafe-swiftshader"])
        try:
            for width in [args.width] if args.width else [1280,390,320]:
                bench=Motion(browser,args.url,ID,width,{"thpt-lab-v1":{ID:LEGACY}})
                try:
                    observe(bench)
                    if args.screenshots:
                        args.screenshots.mkdir(parents=True,exist_ok=True)
                        bench.canvas.screenshot(path=args.screenshots/f"gravity-balance-{width}.png")
                    print(f"PASS gravity balance {width}px, 3D assembly and distance, force division, invalid setups, notebook and exports",flush=True)
                finally:
                    bench.context.close()
        finally:
            browser.close()


if __name__=="__main__":
    main()
