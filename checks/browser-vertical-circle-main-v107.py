#!/usr/bin/env python3
"""Exercise threshold and slack cases from the canonical vertical-loop lab."""

import argparse
import json
import math
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion = runpy.run_path(str(Path(__file__).with_name("browser-motion-benches-three-v104.py")))["Motion"]
ID = "vertical_circle"
LEGACY = {"state": {"mass": 1, "radius": 1, "speed": 5, "t": 0}, "config": {"viewMode": "3d"},
          "rows": [{"values": [1, 1, 5, 15.19, 3.13209, 1]}],
          "notes": "Số đo vòng cũ", "prediction": "Ngưỡng lực bằng không"}


def observe(bench):
    with bench.page.expect_download() as backup:
        bench.key("[data-practice-action=legacy]")
    previous = json.loads(Path(backup.value.path()).read_text(encoding="utf-8"))
    assert previous["schema"] == "thpt.session.v1" and previous["id"] == ID
    assert all(previous[key] == value for key,value in LEGACY.items())

    bench.tap("vertical-start")
    bench.check_gate("Móc dây vào trục")
    bench.tap("vertical-load")
    bench.check_gate("Móc dây vào trục")
    bench.drag("vertical-cord","vertical-cord-slot")
    assert bench.state()["cord"],bench.state()
    bench.tap("vertical-start")
    bench.check_gate("Gắn quả nặng")
    bench.drag("vertical-load","vertical-load-slot")
    assert bench.state()["load"],bench.state()
    bench.tap("vertical-start")
    bench.check_gate("Gắn cảm biến")
    bench.drag("vertical-probe","vertical-probe-slot")
    assert bench.state()["probe"],bench.state()
    bench.tap("vertical-start")
    bench.check_gate("Chỉnh điểm không")
    bench.tap("vertical-zero")
    before = bench.project("vertical-load")["world"]
    bench.tap("vertical-start")
    taut = bench.measure(1)
    assert taut["tensionN"] == 15.19 and taut["radialDemand"] == 25 and taut["cordMode"] == 1
    assert bench.project("vertical-load")["world"][0] > before[0]+.5

    bench.drag("vertical-radius","vertical-radius-max")
    assert bench.state()["radius"] >= 125,bench.state()
    bench.field("[data-vc-setting=radius]",1)
    bench.drag("vertical-speed","vertical-speed-max")
    assert bench.state()["speed"]/50 >= 45,bench.state()
    bench.tap("vertical-start")
    bench.check_gate("Cảm biến quá tải")
    bench.field("[data-vc-setting=speed]",2)
    before = bench.project("vertical-load")["world"]
    bench.tap("vertical-start")
    slack = bench.measure(2)
    expect(bench.shell.locator("[data-vc-condition]")).to_have_text("Dây chùng")
    assert slack["tensionN"] == 0 and slack["radialDemand"] == 4 and slack["cordMode"] == -1
    ball=bench.project("vertical-load")["world"]
    assert math.hypot(ball[0]-before[0],ball[1]-1.98) < before[1]-1.98

    bench.key('[data-practice-view="2d"]')
    expect(bench.canvas).to_have_count(0)
    bench.select("[data-vc-span]",5)
    bench.field("[data-vc-setting=radius]",4.36)
    bench.field("[data-vc-setting=speed]",6.54)
    bench.key("[data-vc-action=start]")
    threshold = bench.measure(3)
    assert threshold["tensionN"] == 0 and threshold["radialDemand"] == 9.81 and threshold["cordMode"] == 0
    assert threshold["minimumMs"] == 6.54
    expect(bench.shell.locator("[data-vc-condition]")).to_have_text("Ngưỡng vừa căng")
    bench.key('[data-practice-view="3d"]')
    bench.ready()
    bench.roundtrip(3, ["vertical-load", "vertical-probe", "vertical-radius"])
    assert bench.page.evaluate("()=>JSON.parse(localStorage.getItem('thpt-lab-v1')).vertical_circle") == LEGACY


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--url",default="http://127.0.0.1:4176")
    parser.add_argument("--chromium",required=True)
    parser.add_argument("--width",type=int,choices=[1280,390,320])
    parser.add_argument("--screenshots",type=Path)
    args=parser.parse_args()
    with sync_playwright() as play:
        browser=play.chromium.launch(executable_path=args.chromium,headless=True,
                                     args=["--use-angle=d3d11","--enable-unsafe-swiftshader"])
        try:
            for width in [args.width] if args.width else [1280,390,320]:
                bench=Motion(browser,args.url,ID,width,{"thpt-lab-v1":{ID:LEGACY}})
                try:
                    observe(bench)
                    if args.screenshots:
                        args.screenshots.mkdir(parents=True,exist_ok=True)
                        bench.canvas.screenshot(path=args.screenshots/f"vertical-circle-{width}.png")
                    print(f"PASS vertical circle {width}px, actual assembly, slack and threshold, notebook and exports",flush=True)
                finally:
                    bench.context.close()
        finally:
            browser.close()


if __name__=="__main__":
    main()
