#!/usr/bin/env python3
"""Operate the WebGL elevator cabin in its canonical lab and check its notebooks."""

import argparse
import json
import runpy
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

Motion=runpy.run_path(str(Path(__file__).with_name("browser-motion-benches-three-v104.py")))["Motion"]
LEGACY={"state": {"mass": 2, "acc": 3}, "config": {"viewMode": "3d"}, "rows": [{"values": [25.62,19.62,1.3058]}],
        "notes": "Số chỉ cân cũ", "prediction": "N > mg"}


def observe(bench):
    with bench.page.expect_download() as backup:
        bench.key("[data-practice-action=legacy]")
    previous=json.loads(Path(backup.value.path()).read_text(encoding="utf-8"))
    assert previous["schema"] == "thpt.session.v1" and previous["id"] == "elevator"
    assert all(previous[key] == value for key, value in LEGACY.items())

    bench.tap("elevator-start")
    bench.check_gate("Đặt tải lên cân")
    bench.tap("elevator-mass")
    bench.check_gate("Mở cửa trước")
    bench.field("[data-elevator-setting=mass]", 2)
    bench.tap("elevator-door")
    bench.drag("elevator-mass", "elevator-scale")
    assert bench.state()["loaded"] and bench.state()["open"], bench.state()
    bench.tap("elevator-start")
    bench.check_gate("Đóng cửa buồng")
    bench.tap("elevator-door")
    bench.tap("elevator-start")
    bench.check_gate("Bật bộ điều khiển")

    bench.tap("elevator-power")
    bench.tap("elevator-acc-up")
    bench.select("[data-elevator-entry]", "down")
    bench.tap("elevator-start")
    first=bench.measure(1)
    assert first["normalN"] == 23.62 and first["weightN"] == 19.62 and first["differenceN"] == 4
    assert first["entryVelocityMs"] == -1.2 and first["sampleVelocityMs"] == -.7
    bench.tap("elevator-door")
    expect(bench.status).to_contain_text("Đưa buồng về vị trí")

    bench.tap("elevator-dock")
    bench.tap("elevator-acc-down")
    bench.select("[data-elevator-entry]", "up")
    bench.tap("elevator-start")
    second=bench.measure(2)
    assert second["normalN"] == 15.62 and second["weightN"] == 19.62 and second["differenceN"] == -4
    assert second["entryVelocityMs"] == 1.2 and second["sampleVelocityMs"] == .7

    bench.tap("elevator-dock")
    bench.tap("elevator-acc-zero")
    bench.tap("elevator-start")
    cruising=bench.measure(3)
    assert cruising["normalN"] == cruising["weightN"] == 19.62 and cruising["sampleVelocityMs"] == 1.2

    bench.tap("elevator-dock")
    bench.tap("elevator-acc-freefall")
    bench.select("[data-elevator-entry]", "rest")
    bench.tap("elevator-start")
    extreme=bench.measure(4)
    assert extreme["normalN"] == 0 and extreme["weightN"] == 19.62 and extreme["accelerationMs2"] == -9.81
    expect(bench.shell.locator("[data-elevator-readout=normal]")).to_have_text("0 N")
    bench.roundtrip(4, ["elevator-mass", "elevator-door"])
    assert bench.page.evaluate("()=>JSON.parse(localStorage.getItem('thpt-lab-v1')).elevator") == LEGACY

    bench.tap("elevator-dock")
    bench.tap("elevator-door")
    bench.drag("elevator-mass", "elevator-tray")
    assert not bench.state()["loaded"] and bench.state()["open"]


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
                bench=Motion(browser,args.url,"elevator",width,{"thpt-lab-v1":{"elevator":LEGACY}})
                try:
                    observe(bench)
                    if args.screenshots:
                        args.screenshots.mkdir(parents=True,exist_ok=True)
                        bench.canvas.screenshot(path=args.screenshots/("elevator-"+str(width)+".png"))
                    print("PASS elevator",width,"WebGL cabin, validated measurements, persistence, exports and legacy backup",flush=True)
                finally:
                    bench.context.close()
        finally:
            browser.close()


if __name__=="__main__":
    main()
